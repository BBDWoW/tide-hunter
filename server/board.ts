// 排行榜（伺服器端）：★5 最快通關（遊玩時間）、圖鑑收服數量。
// 資料來源是每個帳號的雲端存檔：帳號存檔成功時，從存檔算出成績交給排行榜（一個 Durable Object）。
// 排行榜只公開玩家自己取的名字，不公開帳號。

import { anonymousNickname, isAccountNickname } from '../src/game/playerName';

export interface BoardStore {
  transaction?<T>(fn: (store: BoardStore) => Promise<T>): Promise<T>;
  get<T>(key: string): Promise<T | undefined>;
  put<T>(key: string, value: T): Promise<void>;
  list<T>(opt: { prefix: string }): Promise<Map<string, T>>;
}
/** 一個玩家的成績。owner 是帳號（不公開），name 是遊戲裡的名字 */
export interface BoardRow { owner: string; name: string; ms?: number; msAt?: number; dex: number; dexAt: number }
export interface BoardEntry { rank: number; name: string; value: number }
export interface BoardView { time: BoardEntry[]; dex: BoardEntry[]; me?: { time: number | null; dex: number | null; ms: number | null; dexCount: number } }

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
export function statsFromSave(save: Record<string, string>): { name: string; ms: number | null; dex: number } | null {
  try {
    const meta = JSON.parse(save['tidehunter.meta.v1'] ?? 'null');
    const dex = JSON.parse(save['tidehunter.dex.v1'] ?? 'null');
    const caught = Array.isArray(dex?.caught) ? new Set(dex.caught.filter((x: unknown) => typeof x === 'string')).size : 0;
    const ms = Number(meta?.best5?.ms);
    return {
      name: boardName(save['tidehunter.pvp.name']),
      ms: Number.isFinite(ms) && ms >= MIN_CLEAR_MS ? Math.round(ms) : null,
      dex: Math.min(MAX_DEX, caught),
    };
  } catch { return null; }
}

/** 更新一個玩家的成績（時間只會變快、圖鑑數只會記錄達成的時間點） */
export async function updateBoard(store: BoardStore, owner: string, s: { name: string; ms: number | null; dex: number }, now = Date.now()) {
  const key = `r:${owner}`;
  const old = await store.get<BoardRow>(key);
  const row: BoardRow = { owner, name: boardName(s.name, owner), dex: s.dex, dexAt: old && old.dex === s.dex ? old.dexAt : now, ms: old?.ms, msAt: old?.msAt };
  if (s.ms != null && (row.ms == null || s.ms < row.ms)) { row.ms = s.ms; row.msAt = now; }
  if (old && old.name === row.name && old.dex === row.dex && old.ms === row.ms) return; // 沒變就不寫
  await store.put(key, row);
}

const byTime = (a: BoardRow, b: BoardRow) => a.ms! - b.ms! || (a.msAt ?? 0) - (b.msAt ?? 0);
const byDex = (a: BoardRow, b: BoardRow) => b.dex - a.dex || a.dexAt - b.dexAt; // 同樣數量：先達成的排前面

/** 排行榜：前 50 名；有給 owner 的話附上自己的名次 */
export async function viewBoard(store: BoardStore, owner?: string | null): Promise<BoardView> {
  const rows = [...(await store.list<BoardRow>({ prefix: 'r:' })).values()];
  const timed = rows.filter((r) => r.ms != null).sort(byTime);
  const dexed = rows.filter((r) => r.dex > 0).sort(byDex);
  const view: BoardView = {
    time: timed.slice(0, TOP).map((r, i) => ({ rank: i + 1, name: boardName(r.name, r.owner), value: r.ms! })),
    dex: dexed.slice(0, TOP).map((r, i) => ({ rank: i + 1, name: boardName(r.name, r.owner), value: r.dex })),
  };
  if (owner) {
    const t = timed.findIndex((r) => r.owner === owner), d = dexed.findIndex((r) => r.owner === owner);
    const mine = rows.find((r) => r.owner === owner);
    view.me = { time: t >= 0 ? t + 1 : null, dex: d >= 0 ? d + 1 : null, ms: mine?.ms ?? null, dexCount: mine?.dex ?? 0 };
  }
  return view;
}

export function memoryBoardStore(): BoardStore {
  const m = new Map<string, unknown>();
  return {
    async get<T>(k: string) { return m.get(k) as T | undefined; },
    async put<T>(k: string, v: T) { m.set(k, JSON.parse(JSON.stringify(v))); },
    async list<T>({ prefix }: { prefix: string }) { return new Map([...m].filter(([k]) => k.startsWith(prefix)) as [string, T][]); },
  };
}
