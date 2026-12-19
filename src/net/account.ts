// 帳號（遊戲端）：登入／註冊、雲端存檔的自動同步。
// 進度一樣存在 localStorage（離線也能玩），每次存檔後幾秒內自動上傳；開遊戲時先下載雲端最新的進度。
import { cleanGhosts, saveGhosts } from '../game/ghost';
import { PVP_URL } from './pvpClient';
import { loadRun } from '../game/run';
import { anonymousNickname, isAccountNickname } from '../game/playerName';

const RUN_KEY = 'tidehunter.run.v4';
/** 要同步的進度（音效、速度、特效這類裝置設定不同步）；pvp.name 是玩家自己取的名字 */
export const SYNC_KEYS = ['tidehunter.meta.v1', 'tidehunter.dex.v1', RUN_KEY, 'tidehunter.tips.v1', 'tidehunter.pvp.name'] as const;
const SESSION_KEY = 'tidehunter.account';
const NAME_KEY = 'tidehunter.pvp.name';

/** 帳號伺服器網址：跟連線對戰同一台（wss → https） */
export const API_URL = PVP_URL.replace(/^ws(s?):\/\//, 'http$1://').replace(/\/$/, '');
export const accountsEnabled = () => !!API_URL;

export interface Session { canGift?: boolean; name: string; token: string; rev: number; synced?: number; /** 有還沒上傳的變更（關掉頁面也記得） */ dirty?: boolean; /** 最近一次上傳的進度指紋：回應沒收到時，用來認出雲端那份是自己傳的 */ sent?: string }
/** 進度指紋（只用來比對是不是同一份） */
function fingerprint(save: unknown): string {
  const t = JSON.stringify(save); let h = 2166136261;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return `${t.length}.${(h >>> 0).toString(36)}`;
}
export function session(): Session | null {
  try { const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); return s?.token ? s : null; } catch { return null; }
}
function setSession(s: Session | null) {
  try { if (s) realSet.call(localStorage, SESSION_KEY, JSON.stringify(s)); else localStorage.removeItem(SESSION_KEY); } catch { /* 略過 */ }
}

async function api(path: string, body: Record<string, unknown>, token?: string, keepalive = false): Promise<{ status: number; body: Record<string, unknown> }> {
  const payload = JSON.stringify(body);
  // keepalive：關掉頁面時請求也能送完（瀏覽器限制 64KB 以內）
  const res = await fetch(`${API_URL}/api/${path}`, {
    method: 'POST', keepalive: keepalive && payload.length < 60000,
    signal: path === 'save' || path === 'gift' || path === 'inbox' ? AbortSignal.timeout?.(15_000) : undefined,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: payload,
  });
  let json: Record<string, unknown> = {};
  try { json = await res.json(); } catch { /* 沒有內容 */ }
  return { status: res.status, body: json };
}

// ── 本機進度 ──
export function collectSave(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of SYNC_KEYS) { const v = localStorage.getItem(k); if (v != null) out[k] = v; }
  return out;
}
function applySave(data: Record<string, string>) {
  applying = true;
  try { for (const k of SYNC_KEYS) { if (data[k] != null) localStorage.setItem(k, data[k]); else localStorage.removeItem(k); } }
  finally { applying = false; }
}
/** 這台裝置上有沒有還沒綁帳號的進度（顯示「繼承進度」用） */
export function localProgress(): { pearls: number; bay: number; caught: number; inRun: boolean } | null {
  try {
    const meta = JSON.parse(localStorage.getItem('tidehunter.meta.v1') || 'null'), dex = JSON.parse(localStorage.getItem('tidehunter.dex.v1') || 'null');
    const inRun = !!localStorage.getItem(RUN_KEY);
    const p = { pearls: meta?.pearls ?? 0, bay: meta?.bay?.length ?? 0, caught: dex?.caught?.length ?? 0, inRun };
    return p.pearls || p.bay || p.caught || inRun || (meta?.runs ?? 0) > 0 ? p : null;
  } catch { return null; }
}

// ── 自動同步：攔截 localStorage 寫入，進度有變就在 3 秒後上傳 ──
const realSet = Storage.prototype.setItem;
let applying = false, dirty = false, timer: ReturnType<typeof setTimeout> | null = null;
let pushing: Promise<boolean> | null = null;
dirty = !!session()?.dirty; // 上次還沒傳完的變更，開機後繼續重試
export let onConflict: ((msg: string) => void) | null = null;
export const setConflictHandler = (fn: (msg: string) => void) => { onConflict = fn; };
Storage.prototype.setItem = function (this: Storage, k: string, v: string) {
  realSet.call(this, k, v);
  if (this === localStorage && !applying && (SYNC_KEYS as readonly string[]).includes(k)) markDirty();
};
const realRemove = Storage.prototype.removeItem;
Storage.prototype.removeItem = function (this: Storage, k: string) {
  realRemove.call(this, k);
  if (this === localStorage && !applying && (SYNC_KEYS as readonly string[]).includes(k)) markDirty();
};
function markDirty() {
  const s = session();
  if (!s) return;
  if (!s.dirty) setSession({ ...s, dirty: true });
  dirty = true;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void push(), 3000);
}
/** 把本機進度上傳到雲端 */
export async function push(force = false, keepalive = false): Promise<boolean> {
  if (pushing) return pushing;
  const s = session();
  if (!s || (!dirty && !s.dirty && !force)) return true;
  dirty = false;
  pushing = uploadSave(s, force, keepalive);
  try { return await pushing; }
  finally { pushing = null; }
}

async function uploadSave(s: Session, force: boolean, keepalive: boolean): Promise<boolean> {
  try {
    const save = collectSave(), prevSent = s.sent;
    s = { ...s, sent: fingerprint(save) }; setSession({ ...s, dirty: true });
    const r = await api('save', { save, baseRev: s.rev, force }, s.token, keepalive);
    if (session()?.token !== s.token) return false;
    // 上傳期間又有新的變更：保留 dirty，等下一次再傳
    if (r.status === 200 && Number.isSafeInteger(r.body.rev)) { setSession({ ...s, rev: Number(r.body.rev), synced: Date.now(), dirty }); return true; }
    if (r.status === 409) {
      // 雲端那份其實是這台裝置上一次傳的（當時沒收到回應）：記下版本，再把現在的進度傳上去
      const cloud = fingerprint(r.body.save);
      if (cloud === prevSent || cloud === s.sent) {
        dirty = cloud !== s.sent;
        setSession({ ...s, rev: Number(r.body.rev), synced: Date.now(), dirty });
        if (dirty) setTimeout(() => void push(), 0);
        return !dirty;
      }
      // 另一台裝置存過比較新的進度：改用雲端的，避免互相覆蓋
      applySave(r.body.save as Record<string, string>);
      dirty = false;
      setSession({ ...s, rev: Number(r.body.rev), synced: Date.now(), dirty: false });
      ensurePublicNick(s.name);
      onConflict?.('另一台裝置有比較新的進度，已經改成雲端上的進度。');
      return false;
    }
    if (r.status === 401) { setSession(null); onConflict?.('登入已經失效，請重新登入。'); return false; }
    dirty = true; return false;
  } catch {
    if (session()?.token === s.token) dirty = true;
    return false;
  }
}
// 關掉或切到背景時，馬上把還沒上傳的進度送出去
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && dirty) void push(false, true); });
  window.addEventListener('pagehide', () => { if (dirty) void push(false, true); });
  setInterval(() => { if (dirty) void push(); }, 30000);
}

/** 開遊戲時：下載雲端最新的進度（雲端比較新才套用） */
export async function pull(): Promise<'ok' | 'offline' | 'expired'> {
  const s = session();
  if (!s) return 'expired';
  try {
    const r = await api('load', { pending: !!(dirty || s.dirty) }, s.token);
    if (session()?.token !== s.token) return 'expired';
    if (r.status === 401) { setSession(null); return 'expired'; }
    if (r.status !== 200) return 'offline';
    s.canGift = r.body.canGift === true;
    const rev = Number(r.body.rev);
    if (s.dirty && rev === s.rev) { dirty = true; await push(); } // 上次關掉前還沒傳上去的進度：補傳
    else if (s.dirty && s.sent && fingerprint(r.body.save) === s.sent) {
      // 雲端是這台裝置上次傳的那份，本機之後又有新進度：記下版本，補傳本機的
      setSession({ ...s, rev }); dirty = true; await push();
    }
    else if (rev !== s.rev || !s.dirty) {
      // 關頁面時送出的那次其實有成功（只是來不及記下 rev）：雲端跟本機一樣就不用提醒
      const same = JSON.stringify(r.body.save) === JSON.stringify(collectSave());
      if (s.dirty && !same) onConflict?.('另一台裝置有比較新的進度，已經改成雲端上的進度。');
      applySave(r.body.save as Record<string, string>); dirty = false;
      setSession({ ...s, rev, synced: Date.now(), dirty: false });
    }
    return 'ok';
  } catch { if (s.dirty && session()?.token === s.token) dirty = true; return 'offline'; }
  finally { if (session()?.token === s.token) ensurePublicNick(s.name); }
}

/** 為還沒取名或沿用舊版帳號預設值的玩家設定公開暱稱。 */
function ensurePublicNick(account: string) {
  try {
    const name = localStorage.getItem(NAME_KEY);
    if (!name?.trim() || isAccountNickname(name, account)) localStorage.setItem(NAME_KEY, anonymousNickname(account));
  } catch { /* 略過 */ }
}
export async function register(name: string, password: string, inherit: boolean): Promise<string | null> {
  try {
    const save = inherit ? collectSave() : {};
    const run = inherit ? loadRun() : null;
    // 只移除上傳副本的試玩標記。註冊失敗時，本機仍能繼續試玩。
    if (run?.trial) {
      delete run.trial;
      save[RUN_KEY] = JSON.stringify(run);
    }
    const r = await api('register', { name, password, save });
    if (r.status !== 200) return String(r.body.error ?? '註冊失敗');
    applySave(r.body.save as Record<string, string>);
    dirty = false;
    setSession({ canGift: r.body.canGift === true, name: String(r.body.name), token: String(r.body.token), rev: Number(r.body.rev), synced: Date.now() });
    ensurePublicNick(String(r.body.name));
    return null;
  } catch { return '連不上伺服器，請確認網路'; }
}
export async function login(name: string, password: string): Promise<string | null> {
  try {
    const r = await api('login', { name, password });
    if (r.status !== 200) return String(r.body.error ?? '登入失敗');
    applySave(r.body.save as Record<string, string>);
    dirty = false;
    setSession({ canGift: r.body.canGift === true, name: String(r.body.name), token: String(r.body.token), rev: Number(r.body.rev), synced: Date.now() });
    ensurePublicNick(String(r.body.name));
    return null;
  } catch { return '連不上伺服器，請確認網路'; }
}
/** 登出：先把進度傳上去，再清掉這台裝置上的進度（下一個人登入不會看到） */
export async function logout(): Promise<string | null> {
  const s = session();
  if (!s) return null;
  // 等正在傳的進度，再補送等待期間的變更。清除本機前不再等待網路。
  while (pushing || dirty || session()?.dirty) {
    if (!(await push()) || session()?.token !== s.token) return '進度還沒上傳成功，請確認同步後再登出';
  }
  setSession(null);
  applySave({});
  void api('logout', {}, s.token, true).catch(() => {});
  return null;
}
export async function changePassword(password: string, newPassword: string): Promise<string | null> {
  const s = session(); if (!s) return '請先登入';
  try { const r = await api('password', { password, newPassword }, s.token); return r.status === 200 ? null : String(r.body.error ?? '修改失敗'); }
  catch { return '連不上伺服器，請確認網路'; }
}

/** 排行榜：前 50 名＋自己的名次（有登入時） */
export async function fetchBoard(): Promise<import('../../server/board').BoardView | null> {
  if (!API_URL) return null;
  try {
    const s = session();
    const r = await fetch(`${API_URL}/board`, { headers: s ? { authorization: `Bearer ${s.token}` } : {} });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
/** 幽靈船：抓幾支別的玩家的隊伍存在裝置上，下次出航時放進航線（失敗就沿用上次抓到的） */
export async function refreshGhosts(): Promise<void> {
  if (!API_URL) return;
  try {
    const s = session();
    const r = await fetch(`${API_URL}/ghosts`, { headers: s ? { authorization: `Bearer ${s.token}` } : {} });
    if (r.ok) saveGhosts(cleanGhosts(await r.json()));
  } catch { /* 離線時沿用舊的 */ }
}
/** 立刻上傳一次進度（排行榜還沒有自己的紀錄時用；照一般規則檢查衝突，不會蓋掉別台裝置的進度） */
export async function syncNow(): Promise<boolean> {
  if (!session()) return false;
  markDirty();
  return push();
}

export async function postGift(payload: Record<string, unknown>) {
  const s = session();
  if (!s?.canGift) throw new Error('沒有贈送權限');
  return api('gift', payload, s.token);
}

export async function hasUnreadMail() {
  const s = session();
  if (!s) return;
  const r = await api('inbox', { summary: true }, s.token);
  if (session()?.token === s.token && r.status === 200) return r.body.unread === true;
}

export async function fetchInbox(readId?: string): Promise<import('../game/mail').InboxItem[]> {
  const s = session();
  if (!s) throw new Error('請先登入');
  const r = await api('inbox', { readId }, s.token);
  if (session()?.token !== s.token || r.status !== 200 || !Array.isArray(r.body.letters)) throw new Error('信箱同步失敗');
  return r.body.letters;
}
