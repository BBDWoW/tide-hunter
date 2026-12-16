// 派遣出海：一次派出最多三隻沒帶上船的夥伴，只選時間，海域隨機（只會去去過的海）。
// 每隻夥伴依主要屬性有自己的「派遣專長」：帶回的東西不同，航行中做的事也不同。
// 獎勵在出發時就決定好（重新整理、反覆召回都不會變）；提早召回什麼都拿不到。
import { FORMS } from '../data/creatures';
import { ELEM, STANDARD_ELEMS, type Elem } from '../data/types';
import { EGG_INFO, NEST_CAP, newEgg, type EggZone } from './eggs';
import type { BayMon, Meta } from './meta';

export const DISPATCH_HOURS = [1, 4, 8] as const;
export type DispatchHours = (typeof DISPATCH_HOURS)[number];
export const DISPATCH_MAX = 3;

export type RoleId = 'pearl' | 'egg' | 'guard' | 'scout' | 'treasure';
export interface DispatchMember { bayId: string; role: RoleId; pearls: number; egg: boolean; bond: number; jackpot?: boolean }
export interface Dispatch { id: string; zone: EggZone; hours: DispatchHours; start: number; end: number; members: DispatchMember[] }

/** 派遣專長：名稱、航行中的狀態、說明 */
export const ROLES: Record<RoleId, { name: string; doing: string; desc: string }> = {
  pearl: { name: '撈珍珠', doing: '潛到海底撈珍珠', desc: '帶回的珍珠多 30%' },
  egg: { name: '找潮汐卵', doing: '在海草間找潮汐卵', desc: '帶回潮汐卵的機率加倍，1 小時也有機會' },
  guard: { name: '守夜', doing: '在船頭守夜，越來越可靠', desc: '羈絆成長更多（4 小時 +1、8 小時 +2）' },
  scout: { name: '帶路', doing: '在前面探路，找最近的航線', desc: '整隊提早 15% 回來' },
  treasure: { name: '尋寶', doing: '到處翻找寶物', desc: '平常帶回比較少，但有 25% 機會挖到三倍寶藏' },
};
const ELEM_ROLE: Record<Elem, RoleId> = {
  water: 'pearl', ice: 'pearl', grass: 'egg', spirit: 'egg', holy: 'egg',
  fire: 'guard', rock: 'guard', fly: 'scout', elec: 'scout', dark: 'treasure', data: 'treasure',
};
/** 說明用：每種專長對應的屬性名稱（「水・冰」） */
export const roleElems = (r: RoleId) => STANDARD_ELEMS.filter((e) => ELEM_ROLE[e] === r).map((e) => ELEM[e].name).join('・');
export const roleOf = (b: BayMon): RoleId => ELEM_ROLE[FORMS[b.form]?.elems[0] ?? FORMS[b.root]?.elems[0] ?? 'water'] ?? 'pearl';

const HOUR = 3_600_000;
/** 每種時間的基本珍珠（最少～最多） */
const BASE: Record<DispatchHours, [number, number]> = { 1: [5, 8], 4: [14, 20], 8: [22, 28] };
/** 帶回潮汐卵的機率 */
export const DISPATCH_EGG: Record<DispatchHours, number> = { 1: 0, 4: 0.08, 8: 0.18 };
const eggChance = (role: RoleId, h: DispatchHours) => role === 'egg' ? Math.max(0.05, DISPATCH_EGG[h] * 2) : DISPATCH_EGG[h];
const PEARL_MUL: Record<RoleId, number> = { pearl: 1.3, egg: 0.7, guard: 0.8, scout: 0.9, treasure: 0.6 };
const bondOf = (role: RoleId, h: DispatchHours) => (h === 8 ? 1 : 0) + (role === 'guard' && h >= 4 ? 1 : 0);
export const JACKPOT = 0.25;
const SCOUT_TIME = 0.85;
/** 越遠的海域收穫越好 */
const ZONE_MUL: Record<EggZone, number> = { shallows: 1, ice: 1.05, lava: 1.05, cyber: 1.1, abyss: 1.1, forest: 1.2, void: 1.2, core: 1.2 };
/** 回來時撿到的東西（只是好玩的描述） */
export const DISPATCH_FIND: Record<EggZone, string> = {
  shallows: '一串漂亮的貝殼', ice: '一塊不會融化的冰', lava: '還溫熱的黑曜石', cyber: '一段閃爍的訊號',
  abyss: '一片發光的深海鱗片', forest: '一片會唱歌的葉子', void: '一顆說不出顏色的石頭', core: '一枚域核碎片',
};

/** 進化階段越後面、羈絆越深，帶回越多（最多 +25%） */
const monMul = (b: BayMon) => 1 + Math.min(0.25, ((FORMS[b.form]?.stage ?? 1) - 1) * 0.06 + Math.min(10, b.bond) * 0.015);
const range = (b: BayMon, zoneMul: number, hours: DispatchHours): [number, number] => {
  const mul = zoneMul * monMul(b) * PEARL_MUL[roleOf(b)];
  return [Math.round(BASE[hours][0] * mul), Math.round(BASE[hours][1] * mul)];
};
/** 出發前的預估（海域還不知道，所以範圍涵蓋所有去過的海；尋寶不算大寶藏） */
export function dispatchEstimate(b: BayMon, hours: DispatchHours, seas: readonly EggZone[]) {
  const muls = seas.map((z) => ZONE_MUL[z] ?? 1);
  const role = roleOf(b);
  return { role, pearls: [range(b, Math.min(...muls, 1.2), hours)[0], range(b, Math.max(...muls, 1), hours)[1]] as [number, number], egg: eggChance(role, hours), bond: bondOf(role, hours) };
}
/** 實際出發時的珍珠範圍（測試用） */
export const dispatchRange = (b: BayMon, zone: EggZone, hours: DispatchHours) => range(b, ZONE_MUL[zone], hours);

/** 目前的派遣（舊版存的是陣列：合成一隊） */
export function currentDispatch(m: Meta): Dispatch | undefined {
  const raw = m.dispatch as unknown;
  if (Array.isArray(raw)) {
    const old = raw as { bayId: string; zone: EggZone; hours: DispatchHours; start: number; end: number; pearls: number; egg: boolean; bond: number }[];
    m.dispatch = old.length ? {
      id: `d${old[0].start.toString(36)}`, zone: old[0].zone, hours: Math.max(...old.map((d) => d.hours)) as DispatchHours,
      start: Math.min(...old.map((d) => d.start)), end: Math.max(...old.map((d) => d.end)),
      members: old.slice(0, DISPATCH_MAX).map((d) => ({ bayId: d.bayId, role: ((b) => b ? roleOf(b) : 'pearl')(m.bay.find((b) => b.id === d.bayId)) as RoleId, pearls: d.pearls, egg: d.egg, bond: d.bond })),
    } : undefined;
  }
  return m.dispatch ?? undefined;
}
export const isDispatched = (m: Meta, bayId: string) => !!currentDispatch(m)?.members.some((x) => x.bayId === bayId);
export const isDone = (d: Dispatch, now = Date.now()) => now >= d.end;
export const dispatchDone = (m: Meta, now = Date.now()) => { const d = currentDispatch(m); return !!d && isDone(d, now); };

/** 不能派這隻的原因（可以就回傳 null） */
export function cannotDispatch(m: Meta, b: BayMon, atSea: Set<string>): string | null {
  if (isDispatched(m, b.id)) return '牠已經出海了';
  if (m.selected === b.id) return '出航夥伴要跟你一起冒險，不能派遣';
  if (atSea.has(b.id)) return '牠正在冒險中';
  return null;
}

export function startDispatch(m: Meta, ids: string[], hours: DispatchHours, atSea: Set<string>, unlocked: readonly EggZone[], now = Date.now(), rnd: () => number = Math.random): Dispatch | null {
  const seas = unlocked.filter((z) => EGG_INFO[z]);
  const team = [...new Set(ids)].map((id) => m.bay.find((b) => b.id === id));
  if (currentDispatch(m) || !team.length || team.length > DISPATCH_MAX || !seas.length || !DISPATCH_HOURS.includes(hours)) return null;
  if (team.some((b) => !b || cannotDispatch(m, b, atSea))) return null;
  const zone = seas[Math.floor(rnd() * seas.length)];
  const members = (team as BayMon[]).map((b): DispatchMember => {
    const role = roleOf(b), [lo, hi] = dispatchRange(b, zone, hours);
    let pearls = lo + Math.floor(rnd() * (hi - lo + 1)), jackpot: boolean | undefined;
    if (role === 'treasure' && rnd() < JACKPOT) { pearls *= 3; jackpot = true; }
    return { bayId: b.id, role, pearls, egg: rnd() < eggChance(role, hours), bond: bondOf(role, hours), ...(jackpot ? { jackpot } : {}) };
  });
  const scout = members.some((x) => x.role === 'scout');
  const d: Dispatch = { id: `d${now.toString(36)}${Math.floor(rnd() * 1e6).toString(36)}`, zone, hours, start: now, end: now + Math.round(hours * HOUR * (scout ? SCOUT_TIME : 1)), members };
  m.dispatch = d;
  return d;
}

/** 提早召回：整隊回到棲息灣，這次什麼都沒拿到 */
export function recallDispatch(m: Meta): boolean {
  if (!currentDispatch(m)) return false;
  m.dispatch = undefined;
  return true;
}

export interface MemberReward { bayId: string; role: RoleId; pearls: number; egg: boolean; eggSold: boolean; bond: number; jackpot: boolean }
export interface DispatchReward { zone: EggZone; pearls: number; eggs: number; eggSold: number; members: MemberReward[]; find: string }
/** 時間到了才能領；巢滿了的話蛋換成 30 顆珍珠 */
export function claimDispatch(m: Meta, now = Date.now()): DispatchReward | null {
  const d = currentDispatch(m);
  if (!d || !isDone(d, now)) return null;
  m.dispatch = undefined;
  const out: MemberReward[] = [];
  for (const x of d.members) {
    const b = m.bay.find((y) => y.id === x.bayId);
    let pearls = x.pearls, egg = false, eggSold = false;
    if (x.egg) {
      m.eggs ??= [];
      if (m.eggs.length < NEST_CAP) { m.eggs.push(newEgg(d.zone)); egg = true; }
      else { pearls += 30; eggSold = true; }
    }
    if (b && x.bond) b.bond += x.bond;
    out.push({ bayId: x.bayId, role: x.role, pearls, egg, eggSold, bond: b ? x.bond : 0, jackpot: !!x.jackpot });
  }
  const pearls = out.reduce((s, x) => s + x.pearls, 0);
  m.pearls += pearls; m.totalPearls += pearls;
  return { zone: d.zone, pearls, eggs: out.filter((x) => x.egg).length, eggSold: out.filter((x) => x.eggSold).length, members: out, find: DISPATCH_FIND[d.zone] };
}

/** 剩下的時間（「2 小時 13 分」） */
export function timeLeft(d: Dispatch, now = Date.now()): string {
  const total = Math.max(1, Math.ceil(Math.max(0, d.end - now) / 60_000)), h = Math.floor(total / 60), min = total % 60;
  return h ? (min ? `${h} 小時 ${min} 分` : `${h} 小時`) : `${min} 分`;
}
