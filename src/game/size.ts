// 體型：每次收服的夥伴體型都不一樣。size 是「比同種標準大幾倍」（0.8～1.5），
// 長度 = 種族的標準長度 × size。圖鑑記下每一種收過最大的那隻，排行榜比的是倍數（不同種才能公平比）。
// 伺服器（server/board.ts）也用這個檔案驗證存檔裡的紀錄。
import { FORMS } from '../data/creatures';
import { ancestryOf } from './creature';

export const SIZE_MIN = 0.8;
export const SIZE_MAX = 1.5;
/** 巨大個體出現的機率 */
export const GIANT_CHANCE = 0.05;

/** 擲一隻的體型：大多數在 0.8～1.2 之間，少數是 1.2～1.5 的大傢伙 */
export function rollSize(rand: () => number = Math.random): number {
  if (rand() < GIANT_CHANCE) return round2(1.2 + 0.3 * Math.pow(rand(), 1.6));
  return round2(SIZE_MIN + 0.4 * (rand() + rand()) / 2);
}
const round2 = (x: number) => Math.round(Math.min(SIZE_MAX, Math.max(SIZE_MIN, x)) * 100) / 100;

/** 合法的體型數值（存檔來的資料要先檢查） */
export const validSize = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= SIZE_MIN && x <= SIZE_MAX;

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}
/** 種族的標準長度（公分）：越後面的進化階段越大，同一系列的夥伴比例一致 */
export function baseCm(form: string): number {
  const f = FORMS[form];
  if (!f) return 30;
  if (f.height) return Math.max(1, Math.round(f.height * 100));
  const root = ancestryOf(form)[0] ?? f;
  return Math.round([22, 45, 85, 120][Math.max(0, Math.min(3, f.stage - 1))] * (0.75 + 0.5 * hash(root.id)));
}
export const sizeCm = (form: string, size: number) => Math.max(1, Math.round(baseCm(form) * size));

/** 體型的稱呼（一般大小不另外標示） */
export function sizeTier(size: number): { name: string; cls: string } | null {
  if (size >= 1.35) return { name: '王者級', cls: 'king' };
  if (size >= 1.2) return { name: '巨大', cls: 'giant' };
  if (size >= 1.1) return { name: '大型', cls: 'big' };
  if (size < 0.88) return { name: '小型', cls: 'small' };
  return null;
}
/** 「42 公分（大型）」 */
export function sizeLabel(form: string, size: number): string {
  const t = sizeTier(size);
  return t ? `${sizeCm(form, size)} 公分（${t.name}）` : `${sizeCm(form, size)} 公分`;
}

/** 圖鑑的最大紀錄：比原本大才記；回傳是不是新紀錄 */
export function recordSize(sizes: Record<string, number>, form: string, size: number | undefined): boolean {
  if (!validSize(size) || !FORMS[form]) return false;
  if ((sizes[form] ?? 0) >= size) return false;
  sizes[form] = size;
  return true;
}

/** 排行榜用：圖鑑裡倍數最大的一筆（只算一般夥伴） */
export function biggestCatch(sizes: unknown, usable: (form: string) => boolean): { form: string; size: number } | null {
  if (!sizes || typeof sizes !== 'object') return null;
  let best: { form: string; size: number } | null = null;
  for (const [form, size] of Object.entries(sizes as Record<string, unknown>)) {
    if (!validSize(size) || !usable(form)) continue;
    if (!best || size > best.size) best = { form, size };
  }
  return best;
}
