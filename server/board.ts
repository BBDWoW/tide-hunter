// 排行榜（伺服器端）：★5 最快通關（遊玩時間）、圖鑑收服數量。
// 資料來源是每個帳號的雲端存檔：帳號存檔成功時，從存檔算出成績交給排行榜（一個 Durable Object）。
// 排行榜只公開玩家自己取的名字，不公開帳號。

import { anonymousNickname, isAccountNickname } from '../src/game/playerName';
import { GHOST_MAX, ghostUsable, type GhostCrew, type GhostMon } from '../src/game/ghost';
import { biggestCatch } from '../src/game/size';

export interface BoardStore {
  transaction?<T>(fn: (store: BoardStore) => Promise<T>): Promise<T>;
  get<T>(key: string): Promise<T | undefined>;
  put<T>(key: string, value: T): Promise<void>;
  list<T>(opt: { prefix: string }): Promise<Map<string, T>>;
}
/** 一個玩家的成績。owner 是帳號（不公開），name 是遊戲裡的名字 */
export interface BoardRow { owner: string; name: string; ms?: number; msAt?: number; dex: number; dexAt: number; crew?: GhostMon[]; crewAt?: number; big?: { form: string; size: number }; bigAt?: number }
/** form：最大漁獲那一欄的夥伴（value 是體型倍數 ×100） */
export interface BoardEntry { rank: number; name: string; value: number; form?: string }
export interface BoardView { time: BoardEntry[]; dex: BoardEntry[]; big?: BoardEntry[]; me?: { time: number | null; dex: number | null; ms: number | null; dexCount: number; big?: number | null; bigSize?: { form: string; size: number } | null } }

const TOP = 50;
/** ★5 通關最少要這麼久（更短的一定是改過存檔，不列入） */
export const MIN_CLEAR_MS = 5 * 60_000;
/** 圖鑑數量上限（防止亂改存檔灌數字） */
export const MAX_DEX = 400;
const INVISIBLE = new RegExp('[' + [[0x0, 0x1f], [0x7f, 0x9f], [0x200b, 0x200f], [0x2028, 0x202e], [0x2066, 0x2069]].map(([a, b]) => `\\u{${a.toString(16)}}-\\u{${b.toString(16)}}`).join('') + ']', 'gu');
export function boardName(raw: unknown, owner = ''): string {
  const v = String(raw ?? '').normalize('NFKC').replace(INVISIBLE, '').replace(/\s+/g, ' ').trim();
  const name = [...v].slice(0, 12).join('');
  return !name || isAccountNickname(v, owner) || isAccountNickname(name, owner) ? anonymousNickname(owner) : name;
}

/** 從雲端存檔（tidehunter.* 字串）算出排行榜要的成績；存檔讀不懂就回傳 null */
export function statsFromSave(save: Record<string, string>): { name: string; ms: number | null; dex: number; big: { form: string; size: number } | null } | null {
  try {
    const meta = JSON.parse(save['tidehunter.meta.v1'] ?? 'null');
    const dex = JSON.parse(save['tidehunter.dex.v1'] ?? 'null');
    const caught = Array.isArray(dex?.caught) ? new Set(dex.caught.filter((x: unknown) => typeof x === 'string')).size : 0;
    const ms = Number(meta?.best5?.ms);
    return {
      name: boardName(save['tidehunter.pvp.name']),
      ms: Number.isFinite(ms) && ms >= MIN_CLEAR_MS ? Math.round(ms) : null,
      dex: Math.min(MAX_DEX, caught),
      big: biggestCatch(dex?.sizes, ghostUsable),
    };
  } catch { return null; }
}

/** 從存檔挑出幽靈船的隊伍：上次通關的隊伍；沒有的話用棲息灣裡最常出航的夥伴 */
export function ghostFromSave(save: Record<string, string>): GhostMon[] | null {
  try {
    const meta = JSON.parse(save['tidehunter.meta.v1'] ?? 'null');
    const pick = (list: unknown) => (Array.isArray(list) ? list : []).filter(m => ghostUsable(m?.form)).slice(0, GHOST_MAX).map((m): GhostMon => (m.mutant === true ? { form: m.form, mutant: true } : { form: m.form }));
    const last = pick(meta?.lastCrew);
    if (last.length >= 2) return last;
    const bay = (Array.isArray(meta?.bay) ? [...meta.bay] : []).filter(b => b && typeof b === 'object');
    const score = (b: { clears?: number; bosses?: number; battles?: number }) => (Number(b.clears) || 0) * 1e6 + (Number(b.bosses) || 0) * 1e3 + (Number(b.battles) || 0);
    const top = pick(bay.sort((a, b) => score(b) - score(a)));
    return top.length >= 2 ? top : null;
  } catch { return null; }
}

/** 更新一個玩家的成績（時間只會變快、圖鑑數只會記錄達成的時間點） */
export async function updateBoard(store: BoardStore, owner: string, s: { name: string; ms: number | null; dex: number; crew?: GhostMon[] | null; big?: { form: string; size: number } | null }, now = Date.now()) {
  const key = `r:${owner}`;
  const old = await store.get<BoardRow>(key);
  const row: BoardRow = { owner, name: boardName(s.name, owner), dex: s.dex, dexAt: old && old.dex === s.dex ? old.dexAt : now, ms: old?.ms, msAt: old?.msAt, crew: old?.crew, crewAt: old?.crewAt, big: old?.big, bigAt: old?.bigAt };
  if (s.ms != null && (row.ms == null || s.ms < row.ms)) { row.ms = s.ms; row.msAt = now; }
  const crew = s.crew?.filter(m => ghostUsable(m.form)).slice(0, GHOST_MAX);
  if (crew && crew.length >= 2 && JSON.stringify(crew) !== JSON.stringify(old?.crew)) { row.crew = crew; row.crewAt = now; }
  if (s.big && ghostUsable(s.big.form) && (!row.big || s.big.size > row.big.size)) { row.big = { form: s.big.form, size: s.big.size }; row.bigAt = now; }
  if (old && old.name === row.name && old.dex === row.dex && old.ms === row.ms && old.crew === row.crew && old.big === row.big) return; // 沒變就不寫
  await store.put(key, row);
}

const byTime = (a: BoardRow, b: BoardRow) => a.ms! - b.ms! || (a.msAt ?? 0) - (b.msAt ?? 0);
const byDex = (a: BoardRow, b: BoardRow) => b.dex - a.dex || a.dexAt - b.dexAt; // 同樣數量：先達成的排前面
const byBig = (a: BoardRow, b: BoardRow) => b.big!.size - a.big!.size || (a.bigAt ?? 0) - (b.bigAt ?? 0);

/** 排行榜：前 50 名；有給 owner 的話附上自己的名次 */
export async function viewBoard(store: BoardStore, owner?: string | null): Promise<BoardView> {
  const rows = [...(await store.list<BoardRow>({ prefix: 'r:' })).values()];
  const timed = rows.filter((r) => r.ms != null).sort(byTime);
  const dexed = rows.filter((r) => r.dex > 0).sort(byDex);
  const bigs = rows.filter((r) => r.big && ghostUsable(r.big.form)).sort(byBig);
  const view: BoardView = {
    time: timed.slice(0, TOP).map((r, i) => ({ rank: i + 1, name: boardName(r.name, r.owner), value: r.ms! })),
    dex: dexed.slice(0, TOP).map((r, i) => ({ rank: i + 1, name: boardName(r.name, r.owner), value: r.dex })),
    big: bigs.slice(0, TOP).map((r, i) => ({ rank: i + 1, name: boardName(r.name, r.owner), value: Math.round(r.big!.size * 100), form: r.big!.form })),
  };
  if (owner) {
    const t = timed.findIndex((r) => r.owner === owner), d = dexed.findIndex((r) => r.owner === owner);
    const mine = rows.find((r) => r.owner === owner);
    const g = bigs.findIndex((r) => r.owner === owner);
    view.me = { time: t >= 0 ? t + 1 : null, dex: d >= 0 ? d + 1 : null, ms: mine?.ms ?? null, dexCount: mine?.dex ?? 0, big: g >= 0 ? g + 1 : null, bigSize: mine?.big ?? null };
  }
  return view;
}

const GHOST_DAYS = 30;
/** 隨機挑幾支別的玩家的隊伍（30 天內有存檔的），只給名字和夥伴 */
export async function viewGhosts(store: BoardStore, owner?: string | null, n = 6, now = Date.now(), rand = Math.random): Promise<GhostCrew[]> {
  const rows = [...(await store.list<BoardRow>({ prefix: 'r:' })).values()]
    .filter(r => r.owner !== owner && r.crew && r.crew.length >= 2 && now - (r.crewAt ?? 0) < GHOST_DAYS * 86_400_000);
  for (let i = rows.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [rows[i], rows[j]] = [rows[j], rows[i]]; }
  return rows.slice(0, n).map(r => ({ name: boardName(r.name, r.owner), crew: r.crew!.filter(m => ghostUsable(m.form)) })).filter(g => g.crew.length >= 2);
}

export function memoryBoardStore(): BoardStore {
  const m = new Map<string, unknown>();
  return {
    async get<T>(k: string) { return m.get(k) as T | undefined; },
    async put<T>(k: string, v: T) { m.set(k, JSON.parse(JSON.stringify(v))); },
    async list<T>({ prefix }: { prefix: string }) { return new Map([...m].filter(([k]) => k.startsWith(prefix)) as [string, T][]); },
  };
}
