// 贊助（伺服器端）：接收綠界的「付款完成通知」，驗證檢查碼後記錄，提供遊戲感謝牆的名單。
// 綠界每筆付款成功會用 POST（表單格式）送到我們設定的「付款完成通知回傳網址」，我們要回「1|OK」。
// 驗證用的 HashKey／HashIV 是綠界後台的金鑰，只放在 Cloudflare 的 secret（ECPAY_HASH_KEY、ECPAY_HASH_IV）。

export interface SponsorStore {
  get<T>(key: string): Promise<T | undefined>;
  put<T>(key: string, value: T): Promise<void>;
}
export interface Sponsor { id: string; name: string; amount: number; at: number }
/** 最近一筆「模擬付款」測試通知的欄位（只記欄位名稱和有沒有值，用來確認綠界會送哪些資料） */
export interface TestProbe { at: number; verified: boolean; matched: string | null; fields: Record<string, 'empty' | 'filled'>; nameField: string | null; name: string | null }

const MAX_SPONSORS = 500;
const MAX_NAME = 12;
const ANON = '匿名的獵手';
/** 贊助者名稱可能放在的欄位（依序找第一個有值的）。測試後確認綠界實際用哪個，再調整這裡 */
export const NAME_FIELDS = ['PatronName', 'PatronNickName', 'Nickname', 'NickName', 'DonorName', 'Name', 'CustomField1'];

// ── 檢查碼（CheckMacValue）──
/** 跟 .NET 的 HttpUtility.UrlEncode 一樣的編碼（綠界文件指定的規則），結果轉小寫 */
export function ecpayEncode(s: string): string {
  return encodeURIComponent(s)
    .replace(/%20/g, '+')
    .replace(/~/g, '%7e')
    .replace(/'/g, '%27')
    .toLowerCase();
}
/** 依綠界規則組出要雜湊的字串：參數依名稱排序（不分大小寫），前後加上 HashKey、HashIV */
export function macSource(params: Record<string, string>, hashKey: string, hashIV: string): string {
  const keys = Object.keys(params).filter((k) => k !== 'CheckMacValue').sort((a, b) => {
    const x = a.toLowerCase(), y = b.toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
  });
  return ecpayEncode(`HashKey=${hashKey}&${keys.map((k) => `${k}=${params[k]}`).join('&')}&HashIV=${hashIV}`);
}
async function digest(algo: 'SHA-256' | 'MD5', text: string): Promise<string | null> {
  try {
    const buf = await crypto.subtle.digest(algo, new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  } catch { return null; } // 有些環境不支援 MD5
}
export async function checkMac(params: Record<string, string>, hashKey: string, hashIV: string, algo: 'SHA-256' | 'MD5' = 'SHA-256'): Promise<string | null> {
  return digest(algo, macSource(params, hashKey, hashIV));
}
/** 固定時間比較 */
function same(a: string, b: string) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
/** 檢查碼的算法變化：綠界多數服務用 SHA256，舊服務用 MD5；編碼一般是 .NET 規則（空白變 +）。
 * 沒拿到官方範例可以對照，所以幾種常見寫法都試，測試通知會記下是哪一種對上的 */
const VARIANTS: { name: string; algo: 'SHA-256' | 'MD5'; enc: (s: string) => string }[] = [
  { name: 'sha256', algo: 'SHA-256', enc: ecpayEncode },
  { name: 'md5', algo: 'MD5', enc: ecpayEncode },
  { name: 'sha256-%20', algo: 'SHA-256', enc: (x) => ecpayEncode(x).replace(/\+/g, '%20') },
  { name: 'md5-%20', algo: 'MD5', enc: (x) => ecpayEncode(x).replace(/\+/g, '%20') },
];
function sortedSource(params: Record<string, string>, hashKey: string, hashIV: string) {
  const keys = Object.keys(params).filter((k) => k !== 'CheckMacValue').sort((a, b) => { const x = a.toLowerCase(), y = b.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; });
  return `HashKey=${hashKey}&${keys.map((k) => `${k}=${params[k]}`).join('&')}&HashIV=${hashIV}`;
}
/** 檢查碼對不對；對的話回傳是哪一種算法，不對回傳 null */
export async function verifyMac(params: Record<string, string>, hashKey: string, hashIV: string): Promise<string | null> {
  const got = String(params.CheckMacValue ?? '').toUpperCase();
  if (!got || !hashKey || !hashIV) return null;
  const src = sortedSource(params, hashKey, hashIV);
  for (const v of VARIANTS) {
    const want = await digest(v.algo, v.enc(src));
    if (want && same(want, got)) return v.name;
  }
  return null;
}

/** 控制字元、零寬字元、方向控制字元（避免名字被拿來搞亂版面） */
const INVISIBLE = new RegExp('[' + [[0x0, 0x1f], [0x7f, 0x9f], [0x200b, 0x200f], [0x2028, 0x202e], [0x2066, 0x2069]].map(([a, b]) => `\\u{${a.toString(16)}}-\\u{${b.toString(16)}}`).join('') + ']', 'gu');
/** 贊助者名稱：去掉控制字元與前後空白，最多 12 個字；沒有就是「匿名的獵手」 */
export function cleanName(raw: string | undefined | null): string {
  const v = String(raw ?? '').normalize('NFKC').replace(INVISIBLE, '').replace(/\s+/g, ' ').trim();
  return v ? [...v].slice(0, MAX_NAME).join('') : ANON;
}
export function pickName(params: Record<string, string>): { field: string | null; name: string } {
  for (const f of NAME_FIELDS) if (params[f]?.trim()) return { field: f, name: cleanName(params[f]) };
  return { field: null, name: ANON };
}

export type NotifyResult = { status: number; text: string };
/**
 * 處理一筆綠界付款通知。回傳要給綠界的回應（成功一定是「1|OK」，不然綠界會一直重送）。
 * - 檢查碼不對：不記錄（避免有人假造贊助）
 * - 模擬付款（SimulatePaid=1）：只記下欄位名稱給我們確認格式，不上感謝牆
 * - 付款沒成功（RtnCode 不是 1）：不記錄
 * - 同一筆交易重送：不重複記錄
 */
export async function handleNotify(store: SponsorStore, params: Record<string, string>, hashKey: string, hashIV: string, now = Date.now()): Promise<NotifyResult> {
  const matched = await verifyMac(params, hashKey, hashIV), verified = !!matched;
  if (params.SimulatePaid === '1') {
    const fields: TestProbe['fields'] = {};
    for (const [k, v] of Object.entries(params)) if (k !== 'CheckMacValue') fields[k] = v ? 'filled' : 'empty';
    const { field, name } = pickName(params);
    await store.put<TestProbe>('probe', { at: now, verified, matched, fields, nameField: field, name: field ? name : null });
    return verified ? { status: 200, text: '1|OK' } : { status: 400, text: '0|CheckMacValue Error' };
  }
  if (!verified) return { status: 400, text: '0|CheckMacValue Error' };
  if (String(params.RtnCode) !== '1') return { status: 200, text: '1|OK' };
  const id = String(params.TradeNo || params.MerchantTradeNo || '');
  if (!id) return { status: 200, text: '1|OK' };
  const list = (await store.get<Sponsor[]>('list')) ?? [];
  if (list.some((s) => s.id === id)) return { status: 200, text: '1|OK' };
  const amount = Number(params.TradeAmt ?? params.Amount ?? 0) || 0;
  list.unshift({ id, name: pickName(params).name, amount, at: now });
  await store.put('list', list.slice(0, MAX_SPONSORS));
  return { status: 200, text: '1|OK' };
}

/** 感謝牆（公開）：只給名字，不給金額和交易編號；同一個名字只出現一次，最新的在前面 */
export async function thanksList(store: SponsorStore): Promise<string[]> {
  const list = (await store.get<Sponsor[]>('list')) ?? [];
  const hidden = new Set((await store.get<string[]>('hidden')) ?? []);
  const out: string[] = [];
  for (const s of list) if (!hidden.has(s.name) && !out.includes(s.name)) out.push(s.name);
  return out;
}
/** 測試通知的檢查結果（公開，但只有欄位名稱，沒有任何值） */
export async function probeInfo(store: SponsorStore): Promise<TestProbe | null> {
  return (await store.get<TestProbe>('probe')) ?? null;
}

/** 表單格式（application/x-www-form-urlencoded）轉成物件 */
export function parseForm(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of new URLSearchParams(body)) out[k] = v;
  return out;
}

export function memorySponsorStore(): SponsorStore {
  const m = new Map<string, unknown>();
  return {
    async get<T>(k: string) { return m.get(k) as T | undefined; },
    async put<T>(k: string, v: T) { m.set(k, JSON.parse(JSON.stringify(v))); },
  };
}
