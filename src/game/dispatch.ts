// 派遣出海：棲息灣裡沒帶上船的夥伴，可以派去去過的海域航行幾個小時，回來帶珍珠，偶爾帶回那片海的潮汐卵。
// 獎勵在出發時就決定好（重新整理、反覆召回都不會變）；提早召回什麼都拿不到。
import { FORMS } from '../data/creatures';
import { EGG_INFO, NEST_CAP, newEgg, type EggZone } from './eggs';
import { upLv, type BayMon, type Meta } from './meta';

export const DISPATCH_HOURS = [1, 4, 8] as const;
export type DispatchHours = (typeof DISPATCH_HOURS)[number];
export interface Dispatch { id: string; bayId: string; zone: EggZone; hours: DispatchHours; start: number; end: number; pearls: number; egg: boolean; bond: number }

const HOUR = 3_600_000;
/** 每種時間的基本珍珠（最少～最多） */
const BASE: Record<DispatchHours, [number, number]> = { 1: [5, 8], 4: [14, 20], 8: [24, 32] };
/** 帶回潮汐卵的機率 */
export const DISPATCH_EGG: Record<DispatchHours, number> = { 1: 0, 4: 0.08, 8: 0.18 };
/** 越遠的海域收穫越好 */
const ZONE_MUL: Record<EggZone, number> = { shallows: 1, ice: 1.05, lava: 1.05, cyber: 1.1, abyss: 1.1, forest: 1.2, void: 1.2, core: 1.2 };
/** 回來時撿到的東西（只是好玩的描述） */
export const DISPATCH_FIND: Record<EggZone, string> = {
  shallows: '一串漂亮的貝殼', ice: '一塊不會融化的冰', lava: '還溫熱的黑曜石', cyber: '一段閃爍的訊號',
  abyss: '一片發光的深海鱗片', forest: '一片會唱歌的葉子', void: '一顆說不出顏色的石頭', core: '一枚域核碎片',
};

/** 派遣欄位：一開始 1 格，棲息灣每升一級多 1 格（最多 3 格） */
export const dispatchSlots = (m: Meta) => Math.min(3, 1 + upLv(m, 'bay'));
export const dispatchOf = (m: Meta, bayId: string) => m.dispatch?.find((d) => d.bayId === bayId);
export const isDone = (d: Dispatch, now = Date.now()) => now >= d.end;
export const doneCount = (m: Meta, now = Date.now()) => (m.dispatch ?? []).filter((d) => isDone(d, now)).length;

/** 不能派遣的原因（可以就回傳 null） */
export function cannotDispatch(m: Meta, b: BayMon, atSea: Set<string>): string | null {
  if (dispatchOf(m, b.id)) return '牠已經出海了';
  if (m.selected === b.id) return '出航夥伴要跟你一起冒險，不能派遣';
  if (atSea.has(b.id)) return '牠正在冒險中';
  if ((m.dispatch?.length ?? 0) >= dispatchSlots(m)) return '派遣欄位滿了';
  return null;
}

/** 這隻夥伴派去這片海、這麼久，大概能拿多少珍珠（介面顯示用） */
export function dispatchRange(b: BayMon, zone: EggZone, hours: DispatchHours): [number, number] {
  const mul = ZONE_MUL[zone] * monMul(b);
  return [Math.round(BASE[hours][0] * mul), Math.round(BASE[hours][1] * mul)];
}
/** 進化階段越後面、羈絆越深，帶回越多（最多 +25%） */
const monMul = (b: BayMon) => 1 + Math.min(0.25, ((FORMS[b.form]?.stage ?? 1) - 1) * 0.06 + Math.min(10, b.bond) * 0.015);

export function startDispatch(m: Meta, b: BayMon, zone: EggZone, hours: DispatchHours, atSea: Set<string>, unlocked: readonly EggZone[], now = Date.now(), rnd: () => number = Math.random): Dispatch | null {
  if (cannotDispatch(m, b, atSea) || !EGG_INFO[zone] || !unlocked.includes(zone) || !DISPATCH_HOURS.includes(hours)) return null;
  const [lo, hi] = dispatchRange(b, zone, hours);
  const d: Dispatch = {
    id: `d${now.toString(36)}${Math.floor(rnd() * 1e6).toString(36)}`, bayId: b.id, zone, hours, start: now, end: now + hours * HOUR,
    pearls: lo + Math.floor(rnd() * (hi - lo + 1)), egg: rnd() < DISPATCH_EGG[hours], bond: hours === 8 ? 1 : 0,
  };
  (m.dispatch ??= []).push(d);
  return d;
}

/** 提早召回：牠回到棲息灣，這次什麼都沒拿到 */
export function recallDispatch(m: Meta, id: string): boolean {
  const before = m.dispatch?.length ?? 0;
  m.dispatch = (m.dispatch ?? []).filter((d) => d.id !== id);
  return m.dispatch.length !== before;
}

export interface DispatchReward { pearls: number; egg: EggZone | null; eggSold: boolean; bond: number; find: string }
/** 時間到了才能領；巢滿了的話蛋換成 30 顆珍珠 */
export function claimDispatch(m: Meta, id: string, now = Date.now()): DispatchReward | null {
  const d = m.dispatch?.find((x) => x.id === id);
  if (!d || !isDone(d, now)) return null;
  m.dispatch = m.dispatch!.filter((x) => x.id !== id);
  const b = m.bay.find((x) => x.id === d.bayId);
  let pearls = d.pearls, egg: EggZone | null = null, eggSold = false;
  if (d.egg) {
    m.eggs ??= [];
    if (m.eggs.length < NEST_CAP) { m.eggs.push(newEgg(d.zone)); egg = d.zone; }
    else { pearls += 30; eggSold = true; }
  }
  m.pearls += pearls; m.totalPearls += pearls;
  if (b && d.bond) b.bond += d.bond;
  return { pearls, egg, eggSold, bond: b ? d.bond : 0, find: DISPATCH_FIND[d.zone] };
}

/** 剩下的時間（「還要 2 小時 13 分」） */
export function timeLeft(d: Dispatch, now = Date.now()): string {
  const total = Math.max(1, Math.ceil(Math.max(0, d.end - now) / 60_000)), h = Math.floor(total / 60), min = total % 60;
  return h ? (min ? `${h} 小時 ${min} 分` : `${h} 小時`) : `${min} 分`;
}

/** 已經存好的派遣（舊存檔、夥伴被分解或不見了就拿掉） */
export function cleanDispatch(m: Meta) {
  if (!m.dispatch) return false;
  const ids = new Set(m.bay.map((b) => b.id)), n = m.dispatch.length;
  m.dispatch = m.dispatch.filter((d) => ids.has(d.bayId) && EGG_INFO[d.zone] && d.end > d.start);
  return m.dispatch.length !== n;
}
