// 帳號系統（伺服器端）：帳號＋密碼、登入憑證、雲端存檔。
// 一個帳號一份儲存空間（Cloudflare 上是一個 Durable Object；本機測試伺服器是記憶體）。
// 密碼用 PBKDF2 加鹽雜湊後才存，伺服器上看不到原本的密碼。

import { applyGifts, inbox, GIFT_ADMIN, type OriginGrant } from './gifts';
import { META_KEY, newBayMon, type Meta } from '../src/game/meta';

export interface AcctStore {
  get<T>(key: string): Promise<T | undefined>;
  put<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<unknown>;
  transaction?<T>(fn: (store: AcctStore) => Promise<T>): Promise<T>;
}
interface AcctRecord { name: string; salt: string; hash: string; iter: number; created: number }
export interface CloudSave { rev: number; data: Record<string, string>; updated: number; companionGiftRev?: number; rewardRev?: number }
interface Fails { n: number; until: number }

export const ITERATIONS = 20000;
const MAX_SESSIONS = 8;
const MAX_SAVE_BYTES = 1_500_000;

/** 帳號名稱比對用：去掉前後空白、全形轉半形、英文不分大小寫 */
export const normName = (n: string) => String(n ?? '').trim().normalize('NFKC').toLowerCase();
export function checkName(n: string): string | null {
  const v = String(n ?? '').trim().normalize('NFKC');
  if (v.length < 2 || v.length > 16) return '帳號要 2～16 個字';
  if (!/^[\p{L}\p{N}_-]+$/u.test(v)) return '帳號只能用文字、數字、底線和減號';
  return null;
}
export function checkPassword(p: string): string | null {
  if (typeof p !== 'string' || p.length < 6) return '密碼至少要 6 個字';
  if (p.length > 64) return '密碼最多 64 個字';
  return null;
}

const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (h: string) => new Uint8Array((h.match(/../g) ?? []).map((x) => parseInt(x, 16)));
const randomHex = (n: number) => hex(crypto.getRandomValues(new Uint8Array(n)));
async function hashPassword(pass: string, salt: string, iter: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: iter }, key, 256);
  return hex(bits);
}

/** 為已驗證的指定帳號配發一次，保留棲息灣的原有夥伴與其他存檔資料。 */
function companionGift(save: CloudSave, now: number): CloudSave {
  if (save.companionGiftRev != null || !save.data[META_KEY]) return save;
  let meta: Meta;
  try { meta = JSON.parse(save.data[META_KEY]) as Meta; }
  catch { return save; }
  if (meta?.version !== 1 || !Array.isArray(meta.bay)) return save;
  const forms = ['godhand_companion', 'tide_moxu'];
  const bay = [...meta.bay, ...forms.filter((form) => !meta.bay.some((m) => m?.form === form)).map((form) => newBayMon(form))];
  const rev = save.rev + 1;
  const data = { ...save.data, [META_KEY]: JSON.stringify({ ...meta, bay }) };
  if (JSON.stringify(data).length > MAX_SAVE_BYTES) return save;
  return { rev, data, updated: now, companionGiftRev: rev };
}
/** 固定時間比較，避免從回應時間猜密碼 */
function same(a: string, b: string) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

/** 登入憑證：帳號（編碼過）＋隨機字串。伺服器用前半段找到帳號，再比對後半段 */
export const tokenOwner = (token: string) => { const i = token.lastIndexOf('.'); return i > 0 ? decodeURIComponent(token.slice(0, i)) : null; };

export type AcctResult = { status: number; body: Record<string, unknown> };
const ok = (body: Record<string, unknown>): AcctResult => ({ status: 200, body });
const fail = (status: number, error: string, extra: Record<string, unknown> = {}): AcctResult => ({ status, body: { error, ...extra } });

/** 處理一個帳號的請求（路由已經依帳號分好） */
export async function handleAccount(store: AcctStore, op: string, input: Record<string, unknown>, token: string | null, now = Date.now(), giftAccount?: string): Promise<AcctResult> {
  const acct = await store.get<AcctRecord>('acct');
  const sessions = (await store.get<string[]>('sessions')) ?? [];
  const newSession = async () => {
    const t = `${encodeURIComponent(normName(String(input.name ?? acct?.name ?? '')))}.${randomHex(24)}`;
    await store.put('sessions', [t, ...sessions].slice(0, MAX_SESSIONS));
    return t;
  };
  const saveOut = async (storage = store): Promise<CloudSave> => (await storage.get<CloudSave>('save')) ?? { rev: 0, data: {}, updated: 0 };
  const fromTransaction = <T>(fn: (storage: AcctStore) => Promise<T>) => store.transaction ? store.transaction(fn) : fn(store);
  const loadSave = async () => {
    if (!acct || input.pending === true) return saveOut();
    return fromTransaction(async (storage) => {
      const cur = await saveOut(storage);
      const base = giftAccount && normName(acct.name) === normName(giftAccount) ? companionGift(cur, now) : cur;
      const next = await applyGifts(storage, base, now);
      if (next !== cur) await storage.put('save', next);
      return next;
    });
  };

  if (op === 'register') {
    const name = String(input.name ?? ''), pass = String(input.password ?? '');
    const bad = checkName(name) ?? checkPassword(pass);
    if (bad) return fail(400, bad);
    if (acct) return fail(409, '這個帳號已經有人用了');
    const data = input.save == null ? {} : sanitize(input.save as Record<string, unknown>);
    if (!data) return fail(400, '進度資料不正確');
    if (JSON.stringify(data).length > MAX_SAVE_BYTES) return fail(413, '進度資料太大了');
    const salt = randomHex(16);
    await store.put<AcctRecord>('acct', { name: name.trim().normalize('NFKC'), salt, hash: await hashPassword(pass, salt, ITERATIONS), iter: ITERATIONS, created: now });
    const save: CloudSave = { rev: 1, data, updated: now };
    await store.put('save', save);
    return ok({ name: name.trim().normalize('NFKC'), token: await newSession(), rev: save.rev, save: save.data });
  }

  if (op === 'login') {
    if (!acct) return fail(401, '帳號或密碼不對');
    const f = (await store.get<Fails>('fails')) ?? { n: 0, until: 0 };
    if (f.until > now) return fail(429, `密碼錯太多次了，請 ${Math.ceil((f.until - now) / 60000)} 分鐘後再試`);
    const h = await hashPassword(String(input.password ?? ''), acct.salt, acct.iter);
    if (!same(h, acct.hash)) {
      const n = f.n + 1;
      await store.put<Fails>('fails', { n: n >= 10 ? 0 : n, until: n >= 10 ? now + 5 * 60000 : 0 });
      return fail(401, '帳號或密碼不對');
    }
    await store.delete('fails');
    const s = await loadSave();
    return ok({ name: acct.name, token: await newSession(), rev: s.rev, save: s.data, updated: s.updated, canGift: normName(acct.name) === GIFT_ADMIN });
  }

  // 以下都要登入
  if (!acct || !token || !sessions.some((t) => same(t, token))) return fail(401, '登入已經失效，請重新登入');

  if (op === 'inbox') return fromTransaction(tx => inbox(tx, input.readId, input.summary === true));
  if (op === 'check') {
    // 對戰只帶出獲得祝福的個體與形態，不傳整份存檔。
    let blessings: [string,string][]=[];
    try {
      const meta=JSON.parse((await saveOut()).data[META_KEY] || '{}') as Meta;
      if(Array.isArray(meta.bay))blessings=meta.bay.filter(b=>b?.blessed===true && typeof b.id==='string').map(b=>[b.id,b.form]);
    } catch { /* 舊存檔缺少棲息灣資料 */ }
    const origins = await store.get<OriginGrant[]>('originGrants');
    return ok({ name: acct.name, pusen: !!await store.get('pusenGranted'), ...(blessings.length && {blessings}), ...(origins?.length && {origins}) });
  } // 確認登入憑證有效（排行榜名次、連線對戰的專屬夥伴授權用）
  if (op === 'load') { const s = await loadSave(); return ok({ name: acct.name, rev: s.rev, save: s.data, updated: s.updated, canGift: normName(acct.name) === GIFT_ADMIN }); }
  if (op === 'save') {
    const data = sanitize(input.save as Record<string, unknown>);
    if (!data) return fail(400, '進度資料不正確');
    if (JSON.stringify(data).length > MAX_SAVE_BYTES) return fail(413, '進度資料太大了');
    return fromTransaction(async (storage) => {
      const cur = await saveOut(storage);
      // 未收到配發的裝置必須先同步，再允許上傳或強制覆蓋。
      const baseRev = typeof input.baseRev === 'number' ? input.baseRev : 0;
      const beforeGift = baseRev < Math.max(cur.companionGiftRev ?? 0, cur.rewardRev ?? 0);
      if (beforeGift || (typeof input.baseRev === 'number' && baseRev !== cur.rev && !input.force)) {
        return fail(409, '另一台裝置有比較新的進度', { rev: cur.rev, save: cur.data, updated: cur.updated });
      }
      const next: CloudSave = { ...cur, rev: cur.rev + 1, data, updated: now };
      await storage.put('save', next);
      return ok({ rev: next.rev, updated: now });
    });
  }
  if (op === 'logout') { await store.put('sessions', sessions.filter((t) => !same(t, token))); return ok({}); }
  if (op === 'password') {
    const bad = checkPassword(String(input.newPassword ?? ''));
    if (bad) return fail(400, bad);
    if (!same(await hashPassword(String(input.password ?? ''), acct.salt, acct.iter), acct.hash)) return fail(401, '目前的密碼不對');
    const salt = randomHex(16);
    await store.put<AcctRecord>('acct', { ...acct, salt, hash: await hashPassword(String(input.newPassword), salt, ITERATIONS), iter: ITERATIONS });
    await store.put('sessions', [token]); // 其他裝置要重新登入
    return ok({});
  }
  return fail(404, '沒有這個功能');
}

/** 存檔只收「字串對字串」，而且 key 必須是遊戲用的 */
function sanitize(x: Record<string, unknown> | undefined | null): Record<string, string> | null {
  if (!x || typeof x !== 'object') return null;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(x)) {
    if (!/^tidehunter\.[\w.-]{1,40}$/.test(k) || typeof v !== 'string') return null;
    out[k] = v;
  }
  return out;
}

/** 記憶體版的儲存（本機測試伺服器、自動測試用） */
export function memoryStore(): AcctStore {
  const m = new Map<string, unknown>();
  return {
    async get<T>(k: string) { return m.get(k) as T | undefined; },
    async put<T>(k: string, v: T) { m.set(k, JSON.parse(JSON.stringify(v))); },
    async delete(k: string) { return m.delete(k); },
  };
}

/** HTTP 路由：/api/register、/api/login 依名稱找帳號；其他依登入憑證找帳號 */
export async function routeAccount(path: string, input: Record<string, unknown>, token: string | null, run: (owner: string, op: string) => Promise<AcctResult>): Promise<AcctResult> {
  const op = path.replace(/^\/api\//, '');
  if (!['register', 'login', 'load', 'save', 'logout', 'password', 'inbox'].includes(op)) return fail(404, '沒有這個功能');
  const owner = op === 'register' || op === 'login' ? normName(String(input.name ?? '')) : token ? tokenOwner(token) : null;
  if (!owner) return op === 'register' || op === 'login' ? fail(400, '請輸入帳號') : fail(401, '請先登入');
  return run(owner, op);
}
