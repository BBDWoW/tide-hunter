// 會移動的天氣：每片主海域有兩團天氣（暴風雨或濃霧），每航行一站就往前飄半站、上下移動一格。
// 暴風雨擋住它蓋到的航點；濃霧裡的釣點會釣到不一樣的魚（深水區的潮靈浮上來、稀有度可能升一級、異變個體加倍）。
// 天氣只由這趟冒險的種子、海域和站數決定，不用另外存檔，重新整理也不會變。
import { makeRng, next } from './rng';
import type { RunState, ZoneId } from './run';

export type SeaWeather = 'storm' | 'fog';
export const SEA_WEATHER: Record<SeaWeather, { name: string; route: string; desc: string }> = {
  storm: { name: '暴風雨', route: '無法通過', desc: '暴風雨蓋住的航點過不去。它每一站都會移動，看箭頭判斷下一站會飄到哪裡。' },
  fog: { name: '濃霧', route: '魚種改變', desc: '濃霧裡的釣點：深水區的潮靈會浮上來，有機會釣到更稀有的潮靈，異變個體出現率加倍。' },
};
export interface Front { kind: SeaWeather; x: number; y: number; nx: number; ny: number }

/** 航點的高度（跟海圖一樣：1、2、3 個岔路的位置） */
export const laneY = (idx: number, n: number) => (n === 1 ? [60] : n === 2 ? [42, 80] : [30, 60, 90])[idx] ?? 60;
const Y_MIN = 30, Y_MAX = 90, STEP_Y = 15, STEP_X = 0.5, REACH_X = 0.55, REACH_Y = 16;
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

/** 上下來回移動，碰到邊緣就折返 */
function bounce(y0: number, dir: number, steps: number) {
  const span = Y_MAX - Y_MIN, p = ((y0 - Y_MIN + dir * steps * STEP_Y) % (2 * span) + 2 * span) % (2 * span);
  return Y_MIN + (p <= span ? p : 2 * span - p);
}

/** 這片海域的天氣在第 s 站時的位置（nx／ny：下一站會移到哪裡） */
export function frontsAt(run: Pick<RunState, 'seed' | 'zone' | 'zoneNo' | 'route'> & { returnTo?: unknown }, s: number): Front[] {
  if (run.returnTo || run.route.length < 8 || SPECIAL.has(run.zone)) return [];
  const r = makeRng(hash(`${run.seed}:${run.zone}:${run.zoneNo}`));
  const out: Front[] = [];
  for (const base of [1.5, 3]) {
    const kind: SeaWeather = next(r) < 0.5 ? 'storm' : 'fog';
    const x0 = base + next(r) * 0.6, y0 = Y_MIN + Math.floor(next(r) * 5) * STEP_Y, dir = next(r) < 0.5 ? 1 : -1;
    if (next(r) < 0.15) continue; // 偶爾風平浪靜
    out.push({ kind, x: x0 + s * STEP_X, y: bounce(y0, dir, s), nx: x0 + (s + 1) * STEP_X, ny: bounce(y0, dir, s + 1) });
  }
  return out;
}
const SPECIAL = new Set<ZoneId>(['forest', 'void', 'core']);

/** 第 station 站第 idx 個岔路有沒有被天氣蓋到（用玩家現在所在的站數算位置） */
export function weatherOf(run: Pick<RunState, 'seed' | 'zone' | 'zoneNo' | 'route' | 'station'> & { returnTo?: unknown }, station: number, idx: number): SeaWeather | null {
  const opts = run.route[station];
  if (!opts || station === 0 || station >= run.route.length - 1 || opts.length < 2) return null; // 第一站、霸主不受影響
  const y = laneY(idx, opts.length);
  let hit: SeaWeather | null = null;
  for (const f of frontsAt(run, run.station)) {
    if (Math.abs(station - f.x) > REACH_X || Math.abs(y - f.y) > REACH_Y) continue;
    if (f.kind === 'storm') return blockedOk(run, station, idx) ? 'storm' : hit;
    hit = 'fog';
  }
  return hit;
}
/** 暴風雨至少要留一條路：如果全部被蓋住，最下面那條不算 */
function blockedOk(run: Parameters<typeof weatherOf>[0], station: number, idx: number) {
  const opts = run.route[station], fronts = frontsAt(run, run.station).filter((f) => f.kind === 'storm' && Math.abs(station - f.x) <= REACH_X);
  const covered = opts.map((_, j) => fronts.some((f) => Math.abs(laneY(j, opts.length) - f.y) <= REACH_Y));
  return !covered.every(Boolean) || idx !== opts.length - 1;
}
export const isBlocked = (run: Parameters<typeof weatherOf>[0], idx: number) => weatherOf(run, run.station, idx) === 'storm';
