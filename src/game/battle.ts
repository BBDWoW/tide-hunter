// 回合制戰鬥引擎（純邏輯，不碰畫面）。
// 兩邊都是「Side」，由誰操作（玩家、AI、之後的連線玩家）由外部決定。
// 所有隨機都走 state.rng，所以同樣的初始狀態＋同樣的行動序列一定得到同樣結果。
import { MOXU_ASCENDED, MOXU_ASCENDED_BOOST, MOXU_ASCENDED_SKILLS, MOXU_ASCENDED_ULT } from '../data/moxu';
import { nextOracleMark } from '../data/oracle';
import { DOMAINS, type DomainId } from '../data/domains';
import { FIELDS, SKILLS, type FieldId, type Skill, type StatKey, type StatusId } from '../data/skills';
import { effectiveness, ELEM } from '../data/types';
import { ULT_GAUGE, ultOf, ZONES_INFO, type Ult, type UltFx, type ZoneId } from '../data/ults';
import { blockRate, dodgeRate, formOf, isBasicAttack, makeMon, maxHp, scaleEnemyHp, statsOf, type Mon } from './creature';
import { hasAb as hasAbRaw, type AbilityId, type Form } from '../data/creatures';
/** 原初改寫：被改成「無」的角色，本場沒有特性。每回合開始時依 BattleState.nulled 更新 */
let NULL_FORMS = new Set<string>();
const syncNull = (s: BattleState) => { NULL_FORMS = new Set((s.nulled ?? []).map((uid) => s.sides.flatMap((sd) => sd.team).find((m) => m.uid === uid)?.form ?? '')); };
const hasAb = (f: Form, id: AbilityId) => !NULL_FORMS.has(f.id) && hasAbRaw(f, id);
import type { HeldId } from '../data/held';
import type { Elem } from '../data/types';
import { chance, int, next, range, type Rng } from './rng';

export type SideId = 0 | 1;

export interface Volatile {
  energy: number;
  shield: number;
  stages: Record<StatKey, number>;
  turnsIn: number;
  freezeTurns: number;
  sleepTurns: number;
  undyingUsed: boolean;
  charged?: boolean; // 蓄力中：下一次攻擊威力 ×2
  lockOn?: boolean; // 鎖定中：下一次攻擊必定命中且暴擊
  omenMarks?: number[];
  convergenceLoss?: number; // 萬海歸寂累積削弱的百分比
  omenTurn?: number;
  counter?: number; // 本回合的反擊比例
  pearlUsed?: boolean; // 不屈珍珠已經用掉
  relay?: number; // 接力：下一招的威力倍率
  stun?: boolean; // 暈眩：下一次行動跳過
  firstTurn?: number; // 這個回合必定先出手
  sightUntil?: number; // 全知之瞳：到這個回合為止必定命中、暴擊
  critUntil?: number; critAdd?: number; // 暴擊率提升到這個回合
  seededBy?: SideId; // 被寄生：每回合被這一方吸血
  mirror?: boolean; // 鏡像：下一次被攻擊時反射回去
  hpUp?: number; // 本場最大 HP 提高的比例
  auraUntil?: number; auraReflect?: number; // 熔鱗：直接攻擊我的會灼傷並受到反傷
  sealed?: { slot: number; until: number }; // 這個技能被封鎖到這個回合
  rebirth?: boolean; // 浴火重生：倒下時滿血復活
  invulnUntil?: number; // 到這個回合為止不會受到攻擊傷害
}

export interface SideMods { atk: number; def: number; energy: number; crit: number; hp?: number; damage?: number; reso?: Partial<Record<Elem, number>>; bn?: Record<string, number> }
/** 這一方擁有的能力卡層數 */
const bn = (s: BattleState, side: SideId, id: string) => s.sides[side].mods?.bn?.[id] ?? 0;
const NO_MODS: SideMods = { atk: 1, def: 1, energy: 0, crit: 0 };

export interface Side {
  mods?: SideMods; // 能力卡等外部加成（純資料，可序列化）
  team: Mon[];
  active: number;
  vol: Record<string, Volatile>; // 依 uid
  name: string;
  boss?: boolean; // 霸主：HP 掉到一半時會狂暴一次
  enraged?: boolean;
  spreadBurn?: boolean; // 燎原：下一隻上場的會被灼傷
  phoenixUsed?: boolean; // 不死鳥之羽已經用掉
}

export interface BattleState {
  rng: Rng;
  turn: number;
  sides: [Side, Side];
  wild: boolean;
  over: null | { winner: SideId; fled?: boolean };
  needSwitch: [boolean, boolean];
  field?: { id: FieldId; turns: number } | null; // 場地／天候
  traps?: [number, number]; // 各自場地上的暗礁剩餘回合
  domain?: DomainId; // 特殊區域的領域效果（整場戰鬥都在）
  godhand?: GodHandState; // 神之手之戰：撐過 survive 回合就贏
  final?: FinalState; // 最終決戰：統領者・潮汐默旭
  nulled?: string[]; // 特性被改成「無」的 uid
  hpLog?: Record<string, number>[]; // 每回合開始時雙方全隊的 HP（時之逆流用）
  zones?: Partial<Record<ZoneId, { owner: SideId; turns: number; nullTurn?: number }>>; // 大招領域
}
/** 最終決戰：第二階段召喚霸主並獲得護盾，第三階段變身，每 5 回合放一次大絕招 */
export interface FinalState { phase: 1 | 2 | 3; ally: number | null; ultIn: number; rodCd: number; rodUses: number; summonShield: number; summoned?: string; allyPlan?: Action }
export interface GodHandState { survive: number; rewinds: number; loveTurn: number; passion: string[]; pulled: Record<string, string[]>; saved: Record<string, string[]> }
export const isGodHand = (m: Mon) => m.form === 'godhand';

export type Action =
  | { type: 'skill'; slot: number; target?: number } // slot = -1 → 掙扎、-2 → 統領者的大絕招；target：1 對 2 時要打哪一隻（對手隊伍的位置）
  | { type: 'rod' } // 最終決戰：漁夫的釣竿
  | { type: 'switch'; to: number }
  | { type: 'item'; item: ItemId; target: number }
  | { type: 'run' }
  | { type: 'pass'; reason?: string };

export type ItemId = 'potion' | 'superpotion' | 'revive' | 'ether';
export const ITEMS: Record<ItemId, { name: string; desc: string; revive?: boolean }> = {
  potion: { name: '海藻藥膏', desc: '回復 50% HP。' },
  superpotion: { name: '珍珠精華', desc: '回復全部 HP 並治癒異常狀態。' },
  revive: { name: '復甦貝', desc: '使倒下的夥伴以 50% HP 復活。', revive: true },
  ether: { name: '能量海膽', desc: '出場中的夥伴獲得 3 點能量。' },
};

/** slot：最終決戰 1 對 2 時，這個事件是對手的哪一隻（對手隊伍的位置） */
export type BEvent = BEventBase & { slot?: number };
type BEventBase =
  | { t: 'msg'; text: string }
  | { t: 'use'; side: SideId; skill: string }
  | { t: 'convergence'; side: SideId; loss: number; hp: number; max: number }
  | { t: 'omen'; side: SideId; marks: number[] }
  | { t: 'miss'; side: SideId }
  | { t: 'dmg'; side: SideId; elem?: Elem | null; amount: number; hp: number; eff: number; crit: boolean; shield: number; shieldBroken?: boolean }
  | { t: 'heal'; side: SideId; amount: number; hp: number }
  | { t: 'shield'; side: SideId; amount: number }
  | { t: 'summonShield'; side: 1; amount: number; broken?: boolean }
  | { t: 'status'; side: SideId; status: StatusId | null }
  | { t: 'stat'; side: SideId; key: StatKey; delta: number }
  | { t: 'energy'; side: SideId; value: number }
  | { t: 'faint'; side: SideId }
  | { t: 'switch'; side: SideId; index: number; form: string; hp: number; max: number; energy: number; status: StatusId | null; convergenceLoss?: number }
  | { t: 'dodge'; side: SideId }
  | { t: 'block'; side: SideId }
  | { t: 'field'; id: FieldId | null; turns: number }
  | { t: 'trap'; side: SideId; turns: number }
  | { t: 'enrage'; side: SideId }
  | { t: 'item'; side: SideId; target: number; text: string; from: number; hp: number; max: number }
  | { t: 'pull'; side: SideId; skills: string[] }
  | { t: 'rewind'; turn: number }
  | { t: 'toss'; side: SideId; hits: number }
  | { t: 'phase3'; side: 1; hp: number; max: number; energy: number }
  | { t: 'phase2'; side: SideId; hp: number; max: number }
  | { t: 'summon'; side: SideId; slot: number; form: string; lv: number; hp: number; max: number }
  | { t: 'rod'; side: SideId }
  | { t: 'ultwarn' }
  | { t: 'status2'; side: SideId; status: StatusId | null }
  | { t: 'ultcall'; name: string; who?: string; color?: string }
  | { t: 'ult'; side: SideId; value: number }
  | { t: 'zone'; id: ZoneId; owner: SideId; turns: number }
  | { t: 'end'; winner: SideId };

/** 統領者的大絕招（不在技能表裡，每 4 回合自動施放） */
export const MOXU_ULT: Skill = { id: 'moxu_daybreak', name: '五海歸一・默海破曉', elem: 'water', power: 55, cost: 0, acc: 100, desc: '每 8 回合施放一次。把五片海域的潮水全部召喚過來砸向一隻夥伴，讓牠同時陷入兩種隨機的異常狀態。', anim: 'beam' };
/** 大絕招的間隔：第 1、2 條血的「五海歸一」8 回合一次，第 3 條血的「萬海歸寂」5 回合一次 */
export const ULT_EVERY = 8, ULT_EVERY_ASCENDED = 5, ROD_CD = 10, ROD_DMG = 0.1, ROD_DOWN = 2;
/** 平衡用：每條血是原本 HP 的幾倍、召喚的霸主比統領者低幾級 */
export const FINAL_TUNE = { barHp: 0.7, summonDrop: 3, summonShield: 5, ascendedHp: 2 };
/** 第二條血時會被召喚出來的霸主 */
export const FINAL_SUMMONS = ['whale', 'frostking', 'lavadragon', 'mainframe_leviathan', 'nether_whale'];
export const STRUGGLE: Skill = { id: 'struggle', name: '掙扎', elem: null, power: 35, cost: 0, acc: 100, desc: '能量不足時使用。', anim: 'hit' };
export const MAX_ENERGY = 5;
const STATUS_NAME: Record<StatusId, string> = { burn: '灼傷', para: '麻痺', poison: '中毒', freeze: '冰凍', glitch: '資料錯亂', sleep: '睡眠', blind: '致盲', bleed: '流血' };

/** 異常狀態持續的回合數（冰凍、睡眠另外計算） */
export const STATUS_TURNS: Partial<Record<StatusId, number>> = { burn: 4, poison: 5, bleed: 4, para: 3, blind: 3, glitch: 3 };

export const active = (s: BattleState, side: SideId) => s.sides[side].team[s.sides[side].active];
export const volOf = (s: BattleState, side: SideId) => s.sides[side].vol[active(s, side).uid];
const applyConvergenceLoss = (value: number, loss: number) => Math.max(1, Math.round(value * (100 - loss) / 100));

export function battleStats(s: BattleState, side: SideId, m = active(s, side)) {
  const base = statsOf(m), vm = s.sides[side].vol[m.uid], loss = vm?.convergenceLoss;
  const stats = vm?.hpUp ? { ...base, hp: Math.round(base.hp * (1 + vm.hpUp)) } : base;
  if (!loss) return stats;
  return { hp: applyConvergenceLoss(stats.hp, loss), atk: applyConvergenceLoss(stats.atk, loss),
    def: applyConvergenceLoss(stats.def, loss), spd: applyConvergenceLoss(stats.spd, loss) };
}
export const battleMaxHp = (s: BattleState, side: SideId, m?: Mon) => battleStats(s, side, m).hp;

function rescaleHp(m: Mon, from: number, to: number) {
  if (m.hp > 0) m.hp = Math.max(1, Math.round(m.hp * to / from));
}

function weakenByConvergence(s: BattleState, side: SideId, ev: BEvent[]) {
  const m = active(s, side), v = volOf(s, side), loss = v.convergenceLoss ?? 0;
  if (loss >= 90) return;
  const before = battleMaxHp(s, side);
  v.convergenceLoss = loss + 10;
  const max = battleMaxHp(s, side);
  rescaleHp(m, before, max);
  ev.push({ t: 'convergence', side, loss: v.convergenceLoss, hp: m.hp, max });
  ev.push({ t: 'msg', text: `${nameOf(s, side)} 的全能力累計降低 ${v.convergenceLoss}%！` });
}

// 結算前解除戰鬥限定的削弱，讓跨畫面 HP 維持相同血量比例。
export function clearConvergence(s: BattleState, side: SideId) {
  const { team, vol } = s.sides[side];
  for (const m of team) {
    const v = vol[m.uid];
    if (!v.convergenceLoss) continue;
    const before = battleMaxHp(s, side, m);
    delete v.convergenceLoss;
    rescaleHp(m, before, maxHp(m));
  }
}

const held = (m: Mon, id: HeldId) => m.held === id;
/** 有沒有這個異常（第一或第二個） */
export const hasSt = (m: Mon, id: StatusId) => m.status === id || m.status2 === id;
/** 解除這個異常（不管在第一還是第二格） */
function clearSt(side: SideId, m: Mon, id: StatusId, ev: BEvent[]) {
  if (m.status2 === id) { m.status2 = null; m.status2Turns = 0; ev.push({ t: 'status2', side, status: null }); }
  else if (m.status === id) { m.status = null; m.statusTurns = 0; ev.push({ t: 'status', side, status: null }); }
}
/** 治好所有異常（含第二個） */
function clearAll(m: Mon) { m.status = null; m.status2 = null; m.status2Turns = 0; }

function freshVol(): Volatile {
  return { energy: 2, shield: 0, stages: { atk: 0, def: 0, spd: 0 }, turnsIn: 0, freezeTurns: 0, sleepTurns: 0, undyingUsed: false };
}

type SideInit = { team: Mon[]; name: string; mods?: SideMods; boss?: boolean };
export function createBattle(rng: Rng, a: SideInit, b: SideInit, wild: boolean, domain?: DomainId, godhand = false): BattleState {
  const mk = (x: SideInit): Side => {
    const vol: Record<string, Volatile> = {};
    const hpMultiplier = x.mods?.hp ?? 1;
    const team = hpMultiplier === 1 ? x.team : x.team.map((m) => scaleEnemyHp(m, hpMultiplier));
    team.forEach((m) => { vol[m.uid] = freshVol(); vol[m.uid].energy += (x.mods?.energy ?? 0) + (held(m, 'sparkcell') ? 1 : 0); });
    return { team, active: Math.max(0, team.findIndex((m) => m.hp > 0)), vol, name: x.name, mods: x.mods, boss: x.boss };
  };
  const st: BattleState = { rng, turn: 1, sides: [mk(a), mk(b)], wild, over: null, needSwitch: [false, false], field: null, traps: [0, 0], domain, godhand: godhand ? { survive: 20, rewinds: 0, loveTurn: 0, passion: [], pulled: {}, saved: {} } : undefined };
  for (const side of [0, 1] as SideId[]) bubble(st, side);
  // 潮汐護甲：先發夥伴開場就有護盾
  for (const side of [0, 1] as SideId[]) {
    const n = bn(st, side, 'x_tidearmor'); if (!n) continue;
    const m = active(st, side), v = volOf(st, side); v.shield = Math.max(v.shield, Math.floor(maxHp(m) * (0.1 + 0.1 * n)));
  }
  return st;
}

/** 泡泡護符：上場時獲得護盾 */
function bubble(s: BattleState, side: SideId, ev?: BEvent[]) {
  const m = active(s, side);
  if (!held(m, 'bubblecharm') || m.hp <= 0) return;
  const v = volOf(s, side); v.shield = Math.max(v.shield, Math.floor(battleMaxHp(s, side, m) * 0.15));
  ev?.push({ t: 'shield', side, amount: v.shield });
}

const stageMult = (s: number) => (s >= 0 ? (2 + s) / 2 : 2 / (2 - s));
const nameOf = (s: BattleState, side: SideId) => isGodHand(active(s, side)) ? '神之手' : (side === 1 && s.final ? '' : side === 1 && s.wild ? '野生的 ' : side === 1 ? '對手的 ' : '') + formOf(active(s, side)).name;

function effSpeed(s: BattleState, side: SideId): number {
  const m = active(s, side), v = volOf(s, side), f = formOf(m);
  let spd = battleStats(s, side).spd * stageMult(v.stages.spd);
  if (hasSt(m, 'para')) spd *= 0.5;
  if (hasAb(f, 'firststrike') && v.turnsIn === 0) spd *= 2;
  if (hasAb(f, 'stormking')) spd *= 1.2;
  if (hasAb(f, 'swiftswim')) spd *= 1.15;
  if (held(m, 'swiftfin')) spd *= 1.2;
  return spd;
}

export function skillFor(m: Mon, slot: number): Skill {
  if (slot === -3) return ultOf(m.form) ?? STRUGGLE;
  return slot === -2 ? (m.form === MOXU_ASCENDED ? SKILLS[MOXU_ASCENDED_ULT] : MOXU_ULT) : slot < 0 ? STRUGGLE : SKILLS[m.skills[slot]] ?? STRUGGLE;
}

/** 有大招的角色（S、SSR 完全體、霸主、守護者），敵我雙方都會集氣、施放 */
export const hasUlt = (_s: BattleState, _side: SideId, m: Mon = active(_s, _side)) => !!ultOf(m.form);
export const ultReady = (s: BattleState, side: SideId) => hasUlt(s, side) && (active(s, side).ult ?? 0) >= ULT_GAUGE.max;
/** 現在放大招，主要效果會不會白費？會的話回傳原因（畫面提示用；不會攻擊的大招電腦也不會放） */
export function ultWaste(s: BattleState, side: SideId): string | null {
  const me = active(s, side), u = ultOf(me.form);
  if (!u) return null;
  const ux = u.ux, fx = u.fx ?? {}, foe: SideId = side === 0 ? 1 : 0, v = volOf(s, side), fv = volOf(s, foe);
  const team = s.sides[side].team;
  if (ux.rewind) {
    // 這裡是在出手前判斷（這回合的紀錄還沒寫入），所以往前少算一格
    const past = s.hpLog?.[Math.max(0, (s.hpLog?.length ?? 0) - ux.rewind.turns + 1)] ?? {};
    if (!team.some((m) => (past[m.uid] ?? 0) > m.hp)) return '現在沒有可以倒回的傷勢';
  }
  if (ux.teamHeal && team.every((m) => m.hp <= 0 || (m.hp >= battleMaxHp(s, side, m) && !m.status && !m.status2))) return '全隊都是滿血';
  if (ux.stealBuffs && !Object.values(fv.stages).some((x) => x > 0) && !(ux.stealShield && fv.shield > 0)) return '對手沒有能力提升可以奪走';
  if (ux.zone && s.zones?.[ux.zone.id]?.owner === side) return '領域已經展開了';
  if (fx.field && s.field?.id === fx.field.id && !ux.zone) return '場地已經展開了';
  if (ux.rebirth && v.rebirth) return '已經有浴火重生了';
  if (ux.mirror && v.mirror) return '鏡像已經準備好了';
  if (ux.trueSight && (v.sightUntil ?? 0) >= s.turn + 1) return '全知之瞳還在持續';
  if (ux.seed && fv.seededBy === side) return '對手已經被寄生了';
  return null;
}
function gainUlt(s: BattleState, side: SideId, amount: number, ev: BEvent[]) {
  const m = active(s, side);
  if (!hasUlt(s, side, m) || m.hp <= 0 || amount <= 0) return;
  const before = m.ult ?? 0;
  m.ult = Math.min(ULT_GAUGE.max, before + Math.round(amount * (side === 1 ? ULT_GAUGE.enemy : 1)));
  if (m.ult === before) return;
  ev.push({ t: 'ult', side, value: m.ult });
  if (m.ult >= ULT_GAUGE.max && before < ULT_GAUGE.max) ev.push({ t: 'msg', text: `${nameOf(s, side)} 的大招能量集滿了！` });
}

export function canAfford(s: BattleState, side: SideId, slot: number): boolean {
  if (slot === -3) return ultReady(s, side);
  if (slot < 0) return true;
  const skill = skillFor(active(s, side), slot), v = volOf(s, side);
  if (v.sealed && v.sealed.slot === slot && v.sealed.until >= s.turn) return false;
  return v.energy >= skill.cost && (skill.id !== 'oracle_tide' || v.omenMarks?.length === 3);
}

// ── 主流程：雙方各一個行動，結算一回合 ──
export function resolveTurn(s: BattleState, actions: [Action, Action]): BEvent[] {
  syncNull(s); logHp(s);
  if (s.final) { const fe = resolveFinal(s, actions); clampAfterBattle(s); return fe; }
  const ev: BEvent[] = [];
  if (s.over) return ev;
  // 無法忽視的愛：這回合玩家只能用技能
  if (s.godhand && s.godhand.loveTurn === s.turn && actions[0].type !== 'skill') {
    const me = active(s, 0), slot = me.skills.findIndex((_, i) => canAfford(s, 0, i));
    actions = [{ type: 'skill', slot }, actions[1]];
    ev.push({ t: 'msg', text: '神之手的愛讓你無法移開視線……只能攻擊！' });
  }
  zonesTurnStart(s, ev);
  if (s.over) return ev;
  const prio = (side: SideId): number => {
    const a = actions[side];
    if (a.type === 'switch' || a.type === 'item' || a.type === 'run' || a.type === 'rod') return 10;
    if (a.type === 'pass') return 9;
    return (skillFor(active(s, side), a.slot).fx?.priority ?? 0) + (volOf(s, side).firstTurn === s.turn ? 5 : 0);
  };
  const order: SideId[] = [0, 1];
  order.sort((x, y) => {
    const d = prio(y) - prio(x);
    if (d) return d;
    // 顛倒法則：速度慢的先動
    const sp = (effSpeed(s, y) - effSpeed(s, x)) * (s.domain === 'void' ? -1 : 1);
    return sp || (next(s.rng) < 0.5 ? -1 : 1);
  });

  const startActive = [active(s, 0).uid, active(s, 1).uid];
  for (const side of order) {
    if (s.over) break;
    const me = active(s, side);
    const foeSide: SideId = side === 0 ? 1 : 0;
    if (me.hp <= 0) continue;
    if (actions[side].type === 'skill' && (me.uid !== startActive[side] || active(s, foeSide).hp <= 0)) continue;
    doAction(s, side, actions[side], ev);
    checkFaints(s, ev);
    checkEnrage(s, ev);
  }
  if (!s.over) { endOfTurn(s, ev); checkEnrage(s, ev); }
  s.turn++;
  if (s.godhand && !s.over && s.turn > s.godhand.survive) {
    ev.push({ t: 'msg', text: `撐過了 ${s.godhand.survive} 回合！神之手停了下來，輕輕摸了摸你的頭。` });
    s.over = { winner: 0 }; ev.push({ t: 'end', winner: 0 });
  }
  clampAfterBattle(s);
  return ev;
}

function doAction(s: BattleState, side: SideId, a: Action, ev: BEvent[]) {
  if (a.type === 'pass') return;
  if (a.type === 'run') {
    const foe: SideId = side === 0 ? 1 : 0;
    const p = Math.min(0.95, 0.55 + 0.3 * (effSpeed(s, side) / Math.max(1, effSpeed(s, foe))));
    if (chance(s.rng, p)) {
      ev.push({ t: 'msg', text: '剪斷釣線，順利逃走了！' });
      s.over = { winner: side, fled: true };
      ev.push({ t: 'end', winner: side });
    } else ev.push({ t: 'msg', text: '沒能逃走！' });
    return;
  }
  if (a.type === 'switch') { switchIn(s, side, a.to, ev); return; }
  if (a.type === 'item') { useItem(s, side, a.item, a.target, ev); return; }
  if (a.type === 'rod') { if (s.final) doRod(s, ev); return; }
  useSkill(s, side, a.slot, ev);
}

export function switchIn(s: BattleState, side: SideId, to: number, ev: BEvent[]) {
  const sd = s.sides[side], out = active(s, side);
  if (out.hp > 0) {
    if (hasAb(formOf(out), 'regen')) {
      const amt = healingAmount(s, side, out, Math.floor(battleMaxHp(s, side, out) / 4));
      out.hp += amt;
    }
    ev.push({ t: 'msg', text: `${formOf(out).name}，回來吧！` });
  }
  const v = sd.vol[out.uid];
  v.stages = { atk: 0, def: 0, spd: 0 }; v.shield = 0; v.turnsIn = 0;
  if (out.status === 'sleep') { out.status = null; v.sleepTurns = 0; }
  if (out.status === 'blind') out.status = null;
  v.charged = false; v.lockOn = false; v.counter = 0;
  sd.active = to;
  s.needSwitch[side] = false;
  const inc = sd.team[to];
  ev.push({ t: 'switch', side, index: to, form: inc.form, hp: inc.hp, max: battleMaxHp(s, side, inc), energy: sd.vol[inc.uid].energy, status: inc.status, convergenceLoss: sd.vol[inc.uid].convergenceLoss });
  ev.push({ t: 'msg', text: side === 0 ? `上吧，${formOf(sd.team[to]).name}！` : `${sd.name}派出了 ${formOf(sd.team[to]).name}！` });
  bubble(s, side, ev);
  const nv = sd.vol[inc.uid];
  if (bn(s, side, 'x_surge') && inc.hp > 0) { nv.shield = Math.max(nv.shield, Math.floor(battleMaxHp(s, side, inc) * 0.12 * bn(s, side, 'x_surge'))); ev.push({ t: 'shield', side, amount: nv.shield }); }
  if (bn(s, side, 'x_relay')) nv.relay = 1 + 0.3 * bn(s, side, 'x_relay');
  if (sd.spreadBurn && inc.hp > 0) { sd.spreadBurn = false; ev.push({ t: 'msg', text: '燎原之火延燒了過來！' }); applyStatus(s, side, 'burn', ev); }
  if ((s.traps?.[side] ?? 0) > 0 && inc.hp > 0) {
    const d = Math.max(1, Math.floor(battleMaxHp(s, side, inc) / 8));
    inc.hp = Math.max(0, inc.hp - d);
    ev.push({ t: 'dmg', side, amount: d, hp: inc.hp, eff: 1, crit: false, shield: 0 });
    ev.push({ t: 'msg', text: `${formOf(inc).name} 撞上了暗礁！` });
    checkFaints(s, ev);
  }
}

function useItem(s: BattleState, side: SideId, item: ItemId, target: number, ev: BEvent[]) {
  const m = s.sides[side].team[target], name = formOf(m).name, mx = battleMaxHp(s, side, m);
  ev.push({ t: 'msg', text: `使用了 ${ITEMS[item].name}！` });
  const isActive = target === s.sides[side].active;
  const from = Math.max(0, m.hp);
  if (item === 'revive') {
    m.hp = Math.max(1, Math.floor(mx / 2)); clearAll(m);
    ev.push({ t: 'item', side, target, text: `${name} 復活了！`, from, hp: m.hp, max: mx });
    ev.push({ t: 'msg', text: `${name} 復活了！` });
    return;
  }
  if (item === 'ether') {
    const v = volOf(s, side); v.energy = Math.min(MAX_ENERGY, v.energy + 3);
    ev.push({ t: 'energy', side, value: v.energy });
    ev.push({ t: 'msg', text: `${formOf(active(s, side)).name} 充滿了能量！` });
    return;
  }
  const amt = healingAmount(s, side, m, item === 'potion' ? Math.floor(mx / 2) : mx);
  m.hp += amt;
  if (item === 'superpotion') clearAll(m);
  if (isActive) {
    ev.push({ t: 'heal', side, amount: amt, hp: m.hp });
    if (item === 'superpotion') { ev.push({ t: 'status', side, status: null }); ev.push({ t: 'status2', side, status: null }); }
  }
  ev.push({ t: 'item', side, target, text: `${name} 回復了 ${amt} HP${item === 'superpotion' ? '，異常也治好了' : ''}`, from, hp: m.hp, max: mx });
  ev.push({ t: 'msg', text: `${name} 回復了 ${amt} HP。` });
}

function applyStatus(s: BattleState, side: SideId, st: StatusId, ev: BEvent[]): boolean {
  const m = active(s, side);
  if (m.status || m.hp <= 0) return false;
  if (isGodHand(m)) { ev.push({ t: 'msg', text: '神之手不受任何異常狀態影響。' }); return false; }
  if (hasAb(formOf(m), 'waterbarrier')) { ev.push({ t: 'msg', text: `${nameOf(s, side)} 的水之結界擋下了異常狀態！` }); return false; }
  if (st === 'freeze' && (hasAb(formOf(m), 'colossal') || formOf(m).elems.includes('ice'))) return false;
  if (st === 'burn' && (formOf(m).elems.includes('fire') || hasAb(formOf(m), 'waterveil'))) return false;
  if (st === 'para' && formOf(m).elems.includes('elec')) return false;
  if (st === 'bleed' && (formOf(m).elems.some((e) => e === 'rock' || e === 'data') || hasAb(formOf(m), 'undying'))) return false;
  m.status = st;
  m.statusTurns = STATUS_TURNS[st] ?? 0;
  if (held(m, 'cleansebell')) m.statusTurns = Math.max(1, Math.ceil(m.statusTurns / 2));
  if (st === 'freeze') volOf(s, side).freezeTurns = 0;
  ev.push({ t: 'status', side, status: st });
  ev.push({ t: 'msg', text: `${nameOf(s, side)} ${STATUS_NAME[st]}了！` });
  return true;
}

function changeStat(s: BattleState, side: SideId, key: StatKey, delta: number, ev: BEvent[]) {
  const v = volOf(s, side), before = v.stages[key];
  v.stages[key] = Math.max(-4, Math.min(4, before + delta));
  const real = v.stages[key] - before;
  const label = { atk: '攻擊', def: '防禦', spd: '速度' }[key];
  if (!real) { ev.push({ t: 'msg', text: `${nameOf(s, side)} 的${label}已經無法再改變了。` }); return; }
  ev.push({ t: 'stat', side, key, delta: real });
  ev.push({ t: 'msg', text: `${nameOf(s, side)} 的${label}${real > 0 ? (real > 1 ? '大幅提高' : '提高') : '下降'}了！` });
}

function useSkill(s: BattleState, side: SideId, slot: number, ev: BEvent[]) {
  const me = active(s, side), foe: SideId = side === 0 ? 1 : 0, v = volOf(s, side);
  const myName = nameOf(s, side);

  if (v.stun) { v.stun = false; ev.push({ t: 'msg', text: `${myName} 暈眩了，無法行動！` }); return; }
  // 行動前的異常狀態判定
  if (hasSt(me, 'sleep')) {
    if (v.sleepTurns > 0) {
      v.sleepTurns--;
      ev.push({ t: 'msg', text: `${myName} 正在呼呼大睡……` });
      return;
    }
    clearSt(side, me, 'sleep', ev);
    ev.push({ t: 'msg', text: `${myName} 醒過來了！` });
    if (v.stages.def > 0) { v.stages.def--; ev.push({ t: 'stat', side, key: 'def', delta: -1 }); }
  }
  if (hasSt(me, 'freeze')) {
    v.freezeTurns++;
    if (v.freezeTurns >= 3 || chance(s.rng, 0.3)) {
      clearSt(side, me, 'freeze', ev); ev.push({ t: 'msg', text: `${myName} 的冰融化了！` });
    } else { ev.push({ t: 'msg', text: `${myName} 被凍住了，無法行動！` }); return; }
  }
  if (hasSt(me, 'para') && chance(s.rng, 0.25)) { ev.push({ t: 'msg', text: `${myName} 全身麻痺，無法行動！` }); return; }

  let sk = skillFor(me, slot);
  if (!canAfford(s, side, slot)) sk = STRUGGLE;
  const isUlt = slot === -3 && sk !== STRUGGLE, ux: UltFx = isUlt ? (sk as Ult).ux : {}, ultNotes: BEvent[] = [];
  if (isUlt) {
    me.ult = 0; ev.push({ t: 'ult', side, value: 0 });
    ev.push({ t: 'ultcall', name: sk.name, who: formOf(me).name, color: (sk as Ult).color });
    sk = prepUlt(s, side, foe, sk, ux, ultNotes);
  }
  if (!isUlt && hasSt(me, 'glitch') && me.skills.length > 1 && chance(s.rng, 0.3)) {
    const altSlot = int(s.rng, 0, me.skills.length - 1), alt = SKILLS[me.skills[altSlot]];
    if (canAfford(s, side, altSlot)) { sk = alt; ev.push({ t: 'msg', text: `資料錯亂！技能變成了 ${alt.name}！` }); }
  }
  if (sk.id === 'oracle_tide') {
    v.omenMarks = [];
    ev.push({ t: 'omen', side, marks: [] });
  }
  v.energy -= sk.cost;
  ev.push({ t: 'energy', side, value: v.energy });
  if (sk !== STRUGGLE) { me.style ??= { atk: 0, guard: 0 }; if (sk.power > 0) me.style.atk++; else me.style.guard++; }
  ev.push({ t: 'use', side, skill: sk.id });
  if (sk.id !== 'oracle_tide' && !MOXU_ASCENDED_SKILLS.includes(sk.id)) ev.push({ t: 'msg', text: `${myName} 使用了 ${sk.name}！` });
  ev.push(...ultNotes);

  if (sk.id.startsWith('gh_')) { godHandSkill(s, side, sk.id, ev); return; }
  const fx = sk.fx ?? {};
  if (fx.energy) { v.energy = Math.min(MAX_ENERGY, v.energy + fx.energy); ev.push({ t: 'energy', side, value: v.energy }); }

  // 變化技
  if (sk.power === 0) {
    if (fx.cleanse && (me.status || me.status2)) {
      clearAll(me); ev.push({ t: 'status', side, status: null }); ev.push({ t: 'status2', side, status: null });
      ev.push({ t: 'msg', text: `${myName} 的異常狀態治好了！` });
    }
    if (fx.heal) {
      const mx = battleMaxHp(s, side, me), amt = healingAmount(s, side, me, Math.floor(mx * fx.heal));
      me.hp += amt; ev.push({ t: 'heal', side, amount: amt, hp: me.hp });
      ev.push({ t: 'msg', text: amt > 0 ? `${myName} 回復了 ${amt} HP！` : `${myName} 的 HP 已經是滿的。` });
    }
    if (fx.selfSleep) {
      me.status = 'sleep'; v.sleepTurns = fx.selfSleep;
      ev.push({ t: 'status', side, status: 'sleep' });
      ev.push({ t: 'msg', text: `${myName} 睡著了！（${fx.selfSleep} 回合）` });
      changeStat(s, side, 'def', 1, ev);
    }
    if (fx.shield) {
      v.shield = Math.floor(battleMaxHp(s, side, me) * fx.shield); ev.push({ t: 'shield', side, amount: v.shield });
      ev.push({ t: 'msg', text: `${myName} 被護盾包圍了！` });
    }
    if (fx.charge) { v.charged = true; ev.push({ t: 'msg', text: `${myName} 正在蓄力！下一次攻擊威力加倍！` }); }
    if (fx.lockOn) { v.lockOn = true; ev.push({ t: 'msg', text: `${myName} 鎖定了目標！下一次攻擊必定命中要害！` }); }
    if (fx.counter) { v.counter = fx.counter; ev.push({ t: 'msg', text: `${myName} 擺出了反擊的架勢！` }); }
    if (fx.field) {
      const turns = fx.field.turns + (held(me, 'tidecrest') ? 2 : 0);
      s.field = { id: fx.field.id, turns };
      ev.push({ t: 'field', id: fx.field.id, turns });
      ev.push({ t: 'msg', text: `場地變成了「${FIELDS[fx.field.id].name}」！（${turns} 回合）` });
    }
    if (fx.trap) {
      s.traps ??= [0, 0];
      s.traps[foe] = fx.trap;
      ev.push({ t: 'trap', side: foe, turns: fx.trap });
      ev.push({ t: 'msg', text: `對手的場地布滿了暗礁！（${fx.trap} 回合）` });
    }
    if (fx.stat?.self) changeStat(s, side, fx.stat.key, fx.stat.delta, ev);
    if (isUlt) { afterUlt(s, side, foe, sk, ux, ev); return; }
    if (fx.status || (fx.stat && !fx.stat.self)) {
      if (!chance(s.rng, hitChance(s, side, sk))) { ev.push({ t: 'miss', side }); ev.push({ t: 'msg', text: '但是沒有命中！' }); return; }
      let any = false;
      if (fx.status) any = applyStatus(s, foe, fx.status.id, ev) || any;
      if (fx.stat && !fx.stat.self) { changeStat(s, foe, fx.stat.key, fx.stat.delta, ev); any = true; }
      if (!any) ev.push({ t: 'msg', text: '但是沒有效果……' });
    }
    return;
  }

  // 攻擊技
  const sight = (v.sightUntil ?? 0) >= s.turn;
  const sure = sk.id === 'luresnap' || sk.id === MOXU_ASCENDED_ULT || v.lockOn || isUlt || sight; // 大招必定命中、不會被閃開
  if (!sure && !chance(s.rng, hitChance(s, side, sk))) {
    ev.push({ t: 'miss', side }); ev.push({ t: 'msg', text: `${myName} 的攻擊沒有命中！` });
    v.charged = false;
    if (fx.selfKO) selfKO(s, side, ev);
    return;
  }
  // 星空領域：這回合對手的攻擊無效
  const sz = s.zones?.starry;
  if (sz && sz.owner === foe && sz.nullTurn === s.turn) {
    ev.push({ t: 'msg', text: '星空吞沒了這次攻擊！' });
    v.charged = false; v.lockOn = false; return;
  }
  // 鏡像：這一擊反射回自己
  const mv = volOf(s, foe);
  if (mv.mirror) {
    mv.mirror = false;
    const r = calcDamage(s, side, foe, sk, 0, ux);
    ev.push({ t: 'msg', text: `${nameOf(s, foe)} 的鏡像把攻擊反射回去了！` });
    dealDamage(s, side, r.dmg, 1, false, sk.elem, ev);
    v.charged = false; v.lockOn = false; return;
  }
  // 蓄水：水屬性攻擊改為回復
  const tgt = active(s, foe);
  if (sk.elem === 'water' && hasAb(formOf(tgt), 'waterabsorb')) {
    const mx = battleMaxHp(s, foe, tgt), amt = healingAmount(s, foe, tgt, Math.floor(mx / 4));
    tgt.hp += amt;
    ev.push({ t: 'heal', side: foe, amount: amt, hp: tgt.hp });
    ev.push({ t: 'msg', text: `${nameOf(s, foe)} 的蓄水吸收了攻擊${amt > 0 ? `，回復 ${amt} HP！` : '！'}` });
    v.charged = false; v.lockOn = false;
    return;
  }
  // 閃避：被麻痺、冰凍、睡著時沒辦法閃
  if (!sure && !['para', 'freeze', 'sleep'].includes(tgt.status ?? '') && chance(s.rng, dodgeRate(formOf(tgt)) + (held(tgt, 'ripplecloak') ? 0.08 : 0))) {
    ev.push({ t: 'dodge', side: foe }); ev.push({ t: 'msg', text: `${nameOf(s, foe)} 靈巧地閃開了！` });
    v.charged = false; v.lockOn = false;
    if (fx.selfKO) selfKO(s, side, ev);
    return;
  }
  if (ux.vsShield && volOf(s, foe).shield > 0) {
    volOf(s, foe).shield = 0; ev.push({ t: 'shield', side: foe, amount: 0 });
    ev.push({ t: 'msg', text: `${nameOf(s, foe)} 的護盾被貫穿了！` });
  }
  const chained = !!fx.chain && tgt.status === fx.chain.id;
  if (chained) ev.push({ t: 'msg', text: `趁對手${STATUS_NAME[fx.chain!.id]}，威力提升了！` });
  else if (fx.vsStatus && tgt.status) ev.push({ t: 'msg', text: '趁虛而入，威力提升了！' });
  if (v.charged && sk.id !== 'oracle_tide' && !MOXU_ASCENDED_SKILLS.includes(sk.id)) ev.push({ t: 'msg', text: '釋放蓄積的力量！' });
  let hits = fx.multi ? int(s.rng, fx.multi[0], fx.multi[1]) + bn(s, side, 'x_chain') : 1;
  if (!fx.multi && isBasicAttack(sk.id) && bn(s, side, 'x_echo') && chance(s.rng, 0.4)) { hits = 2; ev.push({ t: 'msg', text: '回音！普攻再打了一次！' }); }
  let total = 0, landed = 0, bonus = false;
  for (let h = 0; h < hits; h++) {
    const target = active(s, foe);
    if (target.hp <= 0 || me.hp <= 0) break;
    const r = calcDamage(s, side, foe, sk, h, ux);
    landed++;
    if (r.crit || r.eff >= 2) bonus = true;
    // 格擋：這一下傷害減少 40%
    if (!sight && !hasSt(target, 'freeze') && !hasSt(target, 'sleep') && chance(s.rng, blockRate(formOf(target)))) {
      r.dmg = Math.max(1, Math.floor(r.dmg * 0.6));
      ev.push({ t: 'block', side: foe });
      if (sk.id !== 'oracle_tide' && !MOXU_ASCENDED_SKILLS.includes(sk.id)) ev.push({ t: 'msg', text: `${nameOf(s, foe)} 擋下了一部分傷害！` });
    }
    const real = dealDamage(s, foe, r.dmg, r.eff, r.crit, sk.elem, ev);
    recordOracleHit(s, foe, sk.id, ev);
    total += real;
    afterHitAbilities(s, side, foe, ev);
    // 反擊架勢：把傷害反彈回去
    const fv = volOf(s, foe);
    if (fv.counter && real > 0 && me.hp > 0) {
      const back = absorbSummonShield(s, me, Math.max(1, Math.floor(real * fv.counter)), ev);
      me.hp = Math.max(0, me.hp - back);
      ev.push({ t: 'dmg', side, amount: back, hp: me.hp, eff: 1, crit: false, shield: v.shield });
      ev.push({ t: 'msg', text: `${nameOf(s, foe)} 反彈了 ${back} 點傷害！` });
    }
    // 每一擊各判定一次異常／能力下降
    if (ux.perHit && active(s, foe).hp > 0) {
      if (fx.status && chance(s.rng, statusChance(s, fx.status.id, fx.status.chance))) applyStatus(s, foe, fx.status.id, ev);
      if (fx.stat && !fx.stat.self && chance(s.rng, fx.stat.chance ?? 1)) changeStat(s, foe, fx.stat.key, fx.stat.delta, ev);
    }
  }
  // 大招能量：命中 +8～12（暴擊、效果絕佳再 +5），被打依傷害比例 +，至少 +5
  if (landed > 0) {
    if (!isUlt) gainUlt(s, side, int(s.rng, ULT_GAUGE.hitMin, ULT_GAUGE.hitMax) + (bonus ? ULT_GAUGE.bonus : 0), ev);
    const fm = active(s, foe);
    if (total > 0) gainUlt(s, foe, Math.max(ULT_GAUGE.hurtMin, (total / battleMaxHp(s, foe, fm)) * ULT_GAUGE.hurtRate), ev);
    // 熔鱗：直接攻擊的一方會灼傷並受到反傷
    const av = volOf(s, foe);
    if ((av.auraUntil ?? 0) >= s.turn && total > 0 && me.hp > 0) {
      const back = absorbSummonShield(s, me, Math.max(1, Math.floor(total * (av.auraReflect ?? 0.25))), ev);
      me.hp = Math.max(0, me.hp - back);
      ev.push({ t: 'dmg', side, amount: back, hp: me.hp, eff: 1, crit: false, shield: v.shield });
      ev.push({ t: 'msg', text: `熔鱗燙傷了 ${myName}！` });
      if (me.hp > 0) applyStatus(s, side, 'burn', ev);
    }
  }
  v.charged = false; v.lockOn = false; v.relay = undefined;
  if (hits > 1) ev.push({ t: 'msg', text: `擊中了 ${landed} 次！` });
  const drain = (fx.drain ?? 0) + (held(me, 'leechcoral') ? 0.15 : 0);
  if (drain && total > 0 && me.hp > 0) {
    const amt = healingAmount(s, side, me, Math.floor(total * drain));
    if (amt > 0) { me.hp += amt; ev.push({ t: 'heal', side, amount: amt, hp: me.hp }); ev.push({ t: 'msg', text: `${myName} 吸取了 ${amt} HP！` }); }
  }
  if (fx.recoil && total > 0 && me.hp > 0) {
    const d = absorbSummonShield(s, me, Math.max(1, Math.floor(total * fx.recoil)), ev);
    me.hp = Math.max(0, me.hp - d);
    ev.push({ t: 'dmg', side, amount: d, hp: me.hp, eff: 1, crit: false, shield: v.shield });
    ev.push({ t: 'msg', text: `${myName} 也受到了反作用力的傷害！` });
  }
  if (fx.steal && total > 0) {
    const fv = volOf(s, foe), n = Math.min(fx.steal, fv.energy);
    if (n > 0) {
      fv.energy -= n; v.energy = Math.min(MAX_ENERGY, v.energy + n);
      ev.push({ t: 'energy', side: foe, value: fv.energy }); ev.push({ t: 'energy', side, value: v.energy });
      ev.push({ t: 'msg', text: `${myName} 偷走了 ${n} 點能量！` });
    }
  }
  if (sk.id === MOXU_ASCENDED_ULT && landed > 0) weakenByConvergence(s, foe, ev);
  if (active(s, foe).hp > 0) {
    if (held(me, 'venomspine') && total > 0 && chance(s.rng, 0.2)) applyStatus(s, foe, 'poison', ev);
    if (bn(s, side, 'x_ignite') && total > 0 && chance(s.rng, 0.15 * bn(s, side, 'x_ignite'))) applyStatus(s, foe, 'burn', ev);
    if (!ux.perHit && fx.status && chance(s.rng, statusChance(s, fx.status.id, fx.status.chance))) applyStatus(s, foe, fx.status.id, ev);
    if (!ux.perHit && fx.stat && !fx.stat.self && chance(s.rng, fx.stat.chance ?? 1)) changeStat(s, foe, fx.stat.key, fx.stat.delta, ev);
  }
  if (fx.stat?.self && me.hp > 0) changeStat(s, side, fx.stat.key, fx.stat.delta, ev);
  if (isUlt) afterUlt(s, side, foe, sk, ux, ev);
  if (fx.selfKO && me.hp > 0) selfKO(s, side, ev);
}

/** 記錄每回合開始時的 HP（時之逆流用，只留最近 3 回合） */
function logHp(s: BattleState) {
  const snap: Record<string, number> = {};
  for (const sd of s.sides) for (const m of sd.team) snap[m.uid] = m.hp;
  (s.hpLog ??= []).push(snap);
  if (s.hpLog.length > 3) s.hpLog.shift();
}

/** 回合開始：星空領域隨機發生一件事 */
function zonesTurnStart(s: BattleState, ev: BEvent[]) {
  const z = s.zones?.starry;
  if (!z) return;
  const o = z.owner, f: SideId = o === 0 ? 1 : 0, fm = active(s, f), om = active(s, o);
  if (fm.hp <= 0 || om.hp <= 0) return;
  if (chance(s.rng, 0.005)) {
    const d = fm.hp; fm.hp = 0;
    ev.push({ t: 'dmg', side: f, amount: d, hp: 0, eff: 1, crit: false, shield: volOf(s, f).shield });
    ev.push({ t: 'msg', text: `星空墜落——${nameOf(s, f)} 被整片星空吞沒了！` });
    delete s.zones!.starry; ev.push({ t: 'zone', id: 'starry', owner: o, turns: 0 });
    checkFaints(s, ev); return;
  }
  const keys: StatKey[] = ['atk', 'def', 'spd'], pick = () => keys[int(s.rng, 0, 2)];
  switch (int(s.rng, 1, 4)) {
    case 1: z.nullTurn = s.turn; ev.push({ t: 'msg', text: `星空閃爍……這回合 ${nameOf(s, f)} 的攻擊會被吞沒！` }); break;
    case 2: ev.push({ t: 'msg', text: '星光刺眼！' }); changeStat(s, f, pick(), -1, ev); break;
    case 3: {
      const n = int(s.rng, 1, 3), meteor: Skill = { id: 'starry_meteor', name: '流星', elem: 'dark', power: 20, cost: 0, acc: 100, desc: '' };
      ev.push({ t: 'msg', text: `${n} 顆流星落下！` });
      for (let i = 0; i < n && fm.hp > 0; i++) { const r = calcDamage(s, o, f, meteor); dealDamage(s, f, r.dmg, r.eff, r.crit, 'dark', ev); }
      checkFaints(s, ev); break;
    }
    default: ev.push({ t: 'msg', text: '星空的力量灌注全身！' }); changeStat(s, o, pick(), 1, ev);
  }
}

/** 戰鬥結束時，大招提高的最大 HP 要收回來 */
function clampAfterBattle(s: BattleState) {
  if (!s.over) return;
  for (const sd of s.sides) for (const m of sd.team) if (sd.vol[m.uid]?.hpUp) m.hp = Math.min(m.hp, maxHp(m));
}

/** 大招出手前：決定這一發的屬性與威力 */
function prepUlt(s: BattleState, side: SideId, foe: SideId, sk: Skill, ux: UltFx, ev: BEvent[]): Skill {
  const v = volOf(s, side);
  let out = sk;
  if (ux.autoElem) {
    const tgEl = formOf(active(s, foe)).elems, me = active(s, side);
    let best: Elem = 'water', bestEff = -1;
    for (const e of Object.keys(ELEM) as Elem[]) { const x = battleEffectiveness(me.form, e, tgEl); if (x > bestEff) { bestEff = x; best = e; } }
    out = { ...out, elem: best };
    ev.push({ t: 'msg', text: `光線折射成了${ELEM[best].name}屬性！` });
  }
  if (ux.powerRange) {
    const p = int(s.rng, ux.powerRange[0], ux.powerRange[1]);
    out = { ...out, power: p };
    ev.push({ t: 'msg', text: `威力 ${p}！` });
  }
  if (ux.omenBurst) {
    const marks = v.omenMarks?.length ?? 0;
    if (marks) { out = { ...out, power: Math.round(out.power * (1 + marks * ux.omenBurst)) }; v.omenMarks = []; ev.push({ t: 'omen', side, marks: [] }); ev.push({ t: 'msg', text: `${marks} 道刻紋化為力量！` }); }
  }
  if (ux.vsShield && volOf(s, foe).shield > 0) out = { ...out, power: Math.round(out.power * ux.vsShield) };
  return out;
}

/** 第二種異常（跟統領者大絕招一樣放在 status2） */
function applyStatus2(s: BattleState, side: SideId, st: StatusId, ev: BEvent[]): boolean {
  const m = active(s, side), v = volOf(s, side);
  if (m.hp <= 0 || m.status2 || m.status === st || isGodHand(m) || elemImmune(m, st)) return false;
  if (st === 'sleep') v.sleepTurns = 2;
  if (st === 'freeze') v.freezeTurns = 0;
  m.status2 = st; m.status2Turns = STATUS_TURNS[st] ?? 0;
  ev.push({ t: 'status2', side, status: st });
  ev.push({ t: 'msg', text: `${nameOf(s, side)} 也${STATUS_NAME[st]}了！` });
  return true;
}

/** 大招命中後的額外效果 */
function afterUlt(s: BattleState, side: SideId, foe: SideId, sk: Skill, ux: UltFx, ev: BEvent[]) {
  const me = active(s, side), v = volOf(s, side), fx = sk.fx ?? {};
  const tg = active(s, foe), fv = volOf(s, foe), alive = tg.hp > 0 && !s.over;
  if (alive && ux.status2) applyStatus2(s, foe, ux.status2, ev);
  if (alive && ux.allDown) for (const k of ['atk', 'def', 'spd'] as StatKey[]) changeStat(s, foe, k, -ux.allDown, ev);
  for (const st of ux.stats ?? []) { if (st.self ? me.hp > 0 : alive) changeStat(s, st.self ? side : foe, st.key, st.delta, ev); }
  if (alive && ux.stun) { fv.stun = true; ev.push({ t: 'msg', text: `${nameOf(s, foe)} 被震暈了！下一回合無法行動！` }); }
  if (ux.selfStun && me.hp > 0) { v.stun = true; ev.push({ t: 'msg', text: `${nameOf(s, side)} 過熱了，下一回合無法行動！` }); }
  if (alive && ux.stealBuffs) {
    let moved = false;
    for (const k of ['atk', 'def', 'spd'] as StatKey[]) {
      const up = fv.stages[k]; if (up <= 0) continue;
      fv.stages[k] = 0; ev.push({ t: 'stat', side: foe, key: k, delta: -up });
      v.stages[k] = Math.min(4, v.stages[k] + up); ev.push({ t: 'stat', side, key: k, delta: up }); moved = true;
    }
    ev.push({ t: 'msg', text: moved ? `${nameOf(s, side)} 奪走了對手的能力提升！` : '對手沒有可以奪走的能力提升。' });
  }
  if (alive && ux.stealShield && fv.shield > 0) {
    const sh = fv.shield; fv.shield = 0; ev.push({ t: 'shield', side: foe, amount: 0 });
    v.shield += sh; ev.push({ t: 'shield', side, amount: v.shield });
    ev.push({ t: 'msg', text: `${nameOf(s, side)} 把對手的護盾搶了過來！` });
  }
  // 霸主的 HP 是兩倍，護盾照一般 HP 算，不然太厚
  if (me.hp > 0 && fx.shield) { v.shield = Math.max(v.shield, Math.floor(battleMaxHp(s, side, me) * fx.shield * (side === 1 && me.boss ? 0.5 : 1))); ev.push({ t: 'shield', side, amount: v.shield }); ev.push({ t: 'msg', text: `${nameOf(s, side)} 被護盾包圍了！` }); }
  if (fx.field && !s.over) {
    const turns = fx.field.turns + (held(me, 'tidecrest') ? 2 : 0);
    s.field = { id: fx.field.id, turns }; ev.push({ t: 'field', id: fx.field.id, turns });
    ev.push({ t: 'msg', text: `場地變成了「${FIELDS[fx.field.id].name}」！（${turns} 回合）` });
  }
  const team = s.sides[side].team.filter((m) => m.hp > 0);
  if (ux.teamShield) {
    for (const m of team) { const mv = s.sides[side].vol[m.uid]; mv.shield = Math.max(mv.shield, Math.floor(battleMaxHp(s, side, m) * ux.teamShield)); }
    ev.push({ t: 'shield', side, amount: v.shield }); ev.push({ t: 'msg', text: '我方全隊展開了護盾！' });
  }
  if (ux.teamCleanse) {
    for (const m of team) clearAll(m);
    ev.push({ t: 'status', side, status: null }); ev.push({ t: 'status2', side, status: null });
  }
  if (ux.teamHeal) {
    for (const m of team) { const amt = healingAmount(s, side, m, Math.floor(battleMaxHp(s, side, m) * ux.teamHeal)); m.hp += amt; if (m === me && amt > 0) ev.push({ t: 'heal', side, amount: amt, hp: me.hp }); }
    ev.push({ t: 'msg', text: ux.teamCleanse ? '全隊回復了 HP，異常狀態也治好了！' : '全隊回復了 HP！' });
  }
  if (alive && ux.seed) { fv.seededBy = side; ev.push({ t: 'msg', text: `${nameOf(s, foe)} 被種下了寄生孢子！` }); }
  if (ux.mirror && me.hp > 0) { v.mirror = true; ev.push({ t: 'msg', text: `${nameOf(s, side)} 的身影映在鏡中……對手的下一擊會被反射！` }); }
  if (ux.hpUp && me.hp > 0) {
    const before = battleMaxHp(s, side, me); v.hpUp = (v.hpUp ?? 0) + ux.hpUp;
    const gain = battleMaxHp(s, side, me) - before; me.hp += gain;
    ev.push({ t: 'heal', side, amount: gain, hp: me.hp }); ev.push({ t: 'msg', text: `${nameOf(s, side)} 的最大 HP 提高了！` });
  }
  if (ux.aura && me.hp > 0) { v.auraUntil = s.turn + ux.aura.turns; v.auraReflect = ux.aura.reflect; ev.push({ t: 'msg', text: `${nameOf(s, side)} 的鱗片燒得通紅！接下來 ${ux.aura.turns} 回合，直接攻擊牠會被燙傷！` }); }
  if (alive && ux.seal && tg.skills.length) {
    const slot = int(s.rng, 0, tg.skills.length - 1); fv.sealed = { slot, until: s.turn + ux.seal };
    ev.push({ t: 'msg', text: `${nameOf(s, foe)} 的「${SKILLS[tg.skills[slot]]?.name ?? '技能'}」被封鎖了！（${ux.seal} 回合）` });
  }
  if (ux.zone && !s.over) {
    s.zones ??= {}; s.zones[ux.zone.id] = { owner: side, turns: ux.zone.turns };
    ev.push({ t: 'zone', id: ux.zone.id, owner: side, turns: ux.zone.turns });
    ev.push({ t: 'msg', text: `展開了「${ZONES_INFO[ux.zone.id].name}」！（${ux.zone.turns} 回合）` });
  }
  if (ux.rebirth && me.hp > 0) { v.rebirth = true; ev.push({ t: 'msg', text: `${nameOf(s, side)} 的體內燃起不滅之火！` }); }
  if (alive && ux.nullAbility) {
    (s.nulled ??= []).includes(tg.uid) || s.nulled.push(tg.uid); syncNull(s);
    ev.push({ t: 'msg', text: `${nameOf(s, foe)} 的特性被改寫成「無」了！` });
  }
  if (ux.rewind) {
    const past = s.hpLog?.[Math.max(0, (s.hpLog?.length ?? 0) - ux.rewind.turns)] ?? {};
    let total = 0;
    for (const m of s.sides[side].team) {
      const old = past[m.uid]; if (old == null || old <= m.hp) continue;
      const gain = Math.min(old, battleMaxHp(s, side, m)) - m.hp; if (gain <= 0) continue;
      const revived = m.hp <= 0; m.hp += gain; total += gain;
      if (m === me) ev.push({ t: 'heal', side, amount: gain, hp: m.hp });
      if (revived) ev.push({ t: 'msg', text: `${formOf(m).name} 回到了兩回合前——復活了！` });
    }
    ev.push({ t: 'msg', text: total > 0 ? `時間倒流！我方回復了 ${total} HP！` : '時間倒流了……但沒有可以回復的傷勢。' });
    const tm = active(s, foe);
    if (total > 0 && tm.hp > 0 && !s.over) {
      const d = Math.max(1, Math.floor(total * ux.rewind.back));
      ev.push({ t: 'msg', text: '逆流的時間反噬了對手！' });
      dealDamage(s, foe, d, 1, false, sk.elem, ev);
    }
  }
  if (ux.blowAway && !s.over) {
    const fsd = s.sides[foe], bench = fsd.team.map((m, i) => i).filter((i) => i !== fsd.active && fsd.team[i].hp > 0);
    if (alive && bench.length && !s.final) {
      ev.push({ t: 'msg', text: `${nameOf(s, foe)} 被打飛了！` });
      switchIn(s, foe, bench[int(s.rng, 0, bench.length - 1)], ev);
    }
    const nt = active(s, foe);
    if (nt.hp > 0 && me.hp > 0 && !s.over) {
      const follow: Skill = { ...sk, power: ux.blowAway };
      ev.push({ t: 'msg', text: '海嘯追擊！' });
      const r = calcDamage(s, side, foe, follow, 1, ux);
      dealDamage(s, foe, r.dmg, r.eff, r.crit, sk.elem, ev);
      if (active(s, foe).hp > 0) changeStat(s, foe, 'spd', -1, ev);
    }
  }
  if (ux.nextFirst) { v.firstTurn = s.turn + 1; ev.push({ t: 'msg', text: '下一回合必定先出手！' }); }
  if (ux.trueSight) { v.sightUntil = s.turn + ux.trueSight; ev.push({ t: 'msg', text: `看穿了一切！接下來 ${ux.trueSight} 回合必定命中、必定暴擊！` }); }
  if (ux.critUp) { v.critUntil = s.turn + ux.critUp.turns; v.critAdd = ux.critUp.add; ev.push({ t: 'msg', text: `接下來 ${ux.critUp.turns} 回合暴擊率提升！` }); }
}

function selfKO(s: BattleState, side: SideId, ev: BEvent[]) {
  const me = active(s, side);
  const d = me.hp; me.hp = 0;
  ev.push({ t: 'dmg', side, amount: d, hp: 0, eff: 1, crit: false, shield: 0 });
  ev.push({ t: 'msg', text: `${nameOf(s, side)} 耗盡了所有力量！` });
}

/** 命中率：致盲 ×0.6、濃霧 ×0.8（暗屬性不受濃霧影響） */
export function hitChance(s: BattleState, side: SideId, sk: Skill): number {
  if (sk.id === MOXU_ASCENDED_ULT) return 1;
  let acc = sk.acc / 100;
  if (hasSt(active(s, side), 'blind')) acc *= 0.6;
  if (s.field?.id === 'fog' && sk.elem !== 'dark') acc *= 0.8;
  if (s.field?.id === 'abyss' && sk.elem !== 'dark' && sk.power > 0) acc *= 0.85;
  return acc;
}

/** 場地會讓某些異常更容易發生 */
function statusChance(s: BattleState, id: StatusId, p: number): number {
  if (s.field?.id === 'aurora' && id === 'freeze') return Math.min(1, p * 2);
  if (s.field?.id === 'grid' && id === 'glitch') return Math.min(1, p * 2);
  return p;
}

/** 技能在目前狀況下的實際威力（條件加成、蓄力、場地） */
export function effPower(s: BattleState, side: SideId, foe: SideId, sk: Skill): number {
  const me = active(s, side), tg = active(s, foe), fx = sk.fx ?? {};
  let p = sk.power;
  if (fx.lowHp) p *= 1 + fx.lowHp * Math.max(0, Math.min(1, 1 - me.hp / battleMaxHp(s, side, me)));
  if (fx.vsStatus && tg.status) p *= fx.vsStatus;
  if (fx.chain && tg.status === fx.chain.id && fx.chain.mult) p *= fx.chain.mult;
  if (volOf(s, side).charged) p *= 2;
  const f = s.field?.id;
  if (f === 'tide') { if (sk.elem === 'water') p *= 1.5; if (sk.elem === 'fire') p *= 0.5; }
  if (f === 'lava' && sk.elem === 'fire') p *= 1.2;
  if (s.zones?.magma?.owner === side && sk.elem === 'fire') p *= 1.3;
  if (f === 'storm' && sk.elem === 'elec') p *= 1.5;
  if (f === 'aurora' && (sk.elem === 'ice' || sk.elem === 'fly')) p *= 1.3;
  if (f === 'grid' && sk.elem === 'data') p *= 1.5;
  if (f === 'grove' && sk.elem === 'grass') p *= 1.5;
  if (f === 'abyss' && sk.elem === 'dark') p *= 1.5;
  if (s.domain && sk.elem === DOMAINS[s.domain].elem) p *= 1.25;
  return p;
}

/** 日月御潮的有屬性攻擊對所有目標都以兩倍剋制計算。 */
export function battleEffectiveness(attackerForm: string, elem: Elem | null, defenderElems: Elem[]): number {
  return attackerForm === MOXU_ASCENDED && elem ? 2 : effectiveness(elem, defenderElems);
}

export function calcDamage(s: BattleState, side: SideId, foe: SideId, sk: Skill, hit = 0, ux: UltFx = {}) {
  const me = active(s, side), tg = active(s, foe);
  const fm = formOf(me), ft = formOf(tg);
  const vm = volOf(s, side), vt = volOf(s, foe);
  const ma = s.sides[side].mods ?? NO_MODS, md = s.sides[foe].mods ?? NO_MODS;
  let A = battleStats(s, side).atk * stageMult(vm.stages.atk) * ma.atk;
  if (held(me, 'sharpfang')) A *= 1.2;
  if (held(me, 'berserkscale')) A *= 1.35;
  if (hasSt(me, 'burn')) A *= 0.75;
  let D = battleStats(s, foe).def * stageMult(vt.stages.def) * md.def;
  if (hasAb(ft, 'sturdy')) D *= 1.2;
  if (held(tg, 'berserkscale')) D *= 0.8;
  D *= 1 + (vt.omenMarks?.length ?? 0) * 0.05;
  if (ux.hpAtk) A = battleMaxHp(s, side, me) * ux.hpAtk * stageMult(vm.stages.atk) * ma.atk;
  if (sk.id === 'oracle_tide') A = battleStats(s, side).def * stageMult(vm.stages.def) * ma.def * 1.15 * (held(me, 'berserkscale') ? 0.8 : 1);
  const base = (((2 * me.lv) / 5 + 2) * effPower(s, side, foe, sk) * A) / D / 50 + 2;
  let eff = battleEffectiveness(me.form, sk.elem, ft.elems);
  if (ux.superVs?.some((e) => ft.elems.includes(e))) eff = Math.max(eff, 2);
  if (ux.forceEff) eff = ux.forceEff;
  const forced = vm.lockOn || !!ux.crit || (vm.sightUntil ?? 0) >= s.turn || (!!sk.fx?.chain?.crit && tg.status === sk.fx.chain.id);
  const exe = bn(s, side, 'L_execute');
  const critUp = (vm.critUntil ?? 0) >= s.turn ? vm.critAdd ?? 0 : 0;
  const crit = forced || chance(s.rng, 0.0625 + ma.crit + critUp + (held(me, 'scope') ? 0.12 : 0) + (exe ? 0.1 : 0));
  let mod = eff * (crit ? (exe ? 2.5 : 1.5) : 1) * range(s.rng, 0.85, 1);
  if (tg.status === 'burn' && bn(s, side, 'x_fuel')) mod *= 1 + 0.25 * bn(s, side, 'x_fuel');
  if (hit > 0 && bn(s, side, 'x_ramp')) mod *= 1 + 0.25 * bn(s, side, 'x_ramp') * hit;
  if (vm.relay) mod *= vm.relay;
  if (sk.elem && fm.elems.includes(sk.elem)) mod *= 1.3;
  if (sk.elem && ma.reso?.[sk.elem]) mod *= 1 + ma.reso[sk.elem]!;
  if (held(tg, 'shellplate')) mod *= 0.85;
  if (hasAb(fm, 'blazing') && sk.elem === 'fire' && me.hp < battleMaxHp(s, side, me) / 3) mod *= 1.5;
  if ((hasAb(fm, 'tidegod') || hasAb(fm, 'oceanpower')) && sk.elem === 'water') mod *= 1.3;
  if (hasAb(ft, 'hardshell')) mod *= 0.85;
  if (hasAb(ft, 'thickfat') && (sk.elem === 'fire' || sk.elem === 'ice')) mod *= 0.5;
  return { dmg: Math.max(1, Math.floor(base * mod * (ma.damage ?? 1))), eff, crit };
}

function absorbSummonShield(s: BattleState, target: Mon, damage: number, ev: BEvent[]): number {
  const final = s.final;
  if (!final?.summonShield || target !== s.sides[1].team[0]) return damage;
  const absorbed = Math.min(damage, final.summonShield);
  final.summonShield -= absorbed;
  const broken = final.summonShield === 0;
  ev.push({ t: 'summonShield', side: 1, slot: 0, amount: final.summonShield, broken });
  if (broken) ev.push({ t: 'msg', text: '統領者的召喚護盾被打破了！' });
  return damage - absorbed;
}

function dealDamage(s: BattleState, side: SideId, dmg: number, eff: number, crit: boolean, elem: Elem | null, ev: BEvent[]): number {
  const m = active(s, side), v = volOf(s, side);
  if ((v.invulnUntil ?? 0) >= s.turn) { ev.push({ t: 'msg', text: `${nameOf(s, side)} 被不滅之火保護著，沒有受到傷害！` }); ev.push({ t: 'dmg', side, elem, amount: 0, hp: m.hp, eff, crit: false, shield: v.shield }); return 0; }
  dmg = absorbSummonShield(s, m, dmg, ev);
  let absorbed = 0;
  if (v.shield > 0) { absorbed = Math.min(v.shield, dmg); v.shield -= absorbed; dmg -= absorbed; }
  let real = Math.min(m.hp, dmg);
  if (m.hp - dmg <= 0 && hasAb(formOf(m), 'undying') && !v.undyingUsed) {
    v.undyingUsed = true; real = m.hp - 1;
  } else if (m.hp - dmg <= 0 && m.hp > 1 && held(m, 'lastpearl') && !v.pearlUsed) {
    v.pearlUsed = true; real = m.hp - 1;
    ev.push({ t: 'msg', text: `${nameOf(s, side)} 握緊了不屈珍珠，撐住了！` });
  }
  m.hp -= real;
  ev.push({ t: 'dmg', side, elem, amount: real, hp: m.hp, eff, crit, shield: v.shield, shieldBroken: absorbed > 0 && v.shield === 0 });
  if (absorbed) ev.push({ t: 'msg', text: `護盾擋下了 ${absorbed} 點傷害！` });
  const att: SideId = side === 0 ? 1 : 0, am = active(s, att);
  if (absorbed && bn(s, side, 'x_thorns') && am.hp > 0) {
    const back = absorbSummonShield(s, am, Math.max(1, Math.floor(absorbed * 0.5)), ev);
    am.hp = Math.max(0, am.hp - back);
    ev.push({ t: 'dmg', side: att, amount: back, hp: am.hp, eff: 1, crit: false, shield: volOf(s, att).shield });
    ev.push({ t: 'msg', text: `珊瑚刺反彈了 ${back} 點傷害！` });
  }
  if (crit) ev.push({ t: 'msg', text: '擊中要害！' });
  if (eff >= 2) ev.push({ t: 'msg', text: '效果絕佳！' });
  else if (eff > 0 && eff < 1) ev.push({ t: 'msg', text: '效果不太好……' });
  if (m.hp === 1 && real < dmg && hasAb(formOf(m), 'undying')) ev.push({ t: 'msg', text: `${nameOf(s, side)} 的不死骨撐住了！` });
  return real;
}

function afterHitAbilities(s: BattleState, att: SideId, def: SideId, ev: BEvent[]) {
  const fa = formOf(active(s, att)), fd = formOf(active(s, def));
  if (active(s, att).hp <= 0) return;
  if (hasAb(fd, 'static') && chance(s.rng, 0.3)) applyStatus(s, att, 'para', ev);
  if ((hasAb(fd, 'stinger') || hasAb(fd, 'poisonbody')) && chance(s.rng, 0.3)) applyStatus(s, att, 'poison', ev);
  if (hasAb(fa, 'lure') && active(s, def).hp > 0 && chance(s.rng, 0.2)) applyStatus(s, def, 'para', ev);
  if (hasAb(fa, 'stormking') && active(s, def).hp > 0 && chance(s.rng, 0.3)) applyStatus(s, def, 'para', ev);
}

function checkFaints(s: BattleState, ev: BEvent[]) {
  for (const side of [0, 1] as SideId[]) {
    const sm = active(s, side);
    if (sm.hp <= 0 && s.zones?.sanctum?.owner === side && !s.needSwitch[side]) {
      sm.hp = 1; ev.push({ t: 'heal', side, amount: 1, hp: 1 }); ev.push({ t: 'msg', text: `聖林庇護著 ${nameOf(s, side)}，撐住了！` });
    }
    const rv = s.sides[side].vol[sm.uid];
    if (sm.hp <= 0 && rv?.rebirth && !s.needSwitch[side] && !(side === 1 && s.final)) {
      rv.rebirth = false; clearAll(sm); sm.hp = battleMaxHp(s, side, sm); rv.invulnUntil = s.turn + 1;
      ev.push({ t: 'status', side, status: null }); ev.push({ t: 'status2', side, status: null });
      ev.push({ t: 'heal', side, amount: sm.hp, hp: sm.hp });
      ev.push({ t: 'msg', text: `${nameOf(s, side)} 從灰燼中浴火重生了！下一回合不會受到傷害！` });
    }
    if (side === 1 && s.final) { finalFaint(s, ev); continue; }
    const m = active(s, side);
    if (m.hp > 0 || s.needSwitch[side]) continue;
    const sd0 = s.sides[side];
    if (bn(s, side, 'L_phoenix') && !sd0.phoenixUsed) {
      sd0.phoenixUsed = true; m.hp = Math.ceil(battleMaxHp(s, side, m) * 0.5); clearAll(m);
      ev.push({ t: 'status', side, status: null });
      ev.push({ t: 'heal', side, amount: m.hp, hp: m.hp });
      ev.push({ t: 'msg', text: `不死鳥之羽燃起火焰——${nameOf(s, side)} 復活了！` });
      continue;
    }
    if (m.status === 'burn' && bn(s, side === 0 ? 1 : 0, 'x_wildfire')) sd0.spreadBurn = true;
    clearAll(m);
    ev.push({ t: 'faint', side });
    ev.push({ t: 'msg', text: `${nameOf(s, side)} 倒下了！` });
    const alive = s.sides[side].team.some((x) => x.hp > 0);
    if (!alive) {
      const winner: SideId = side === 0 ? 1 : 0;
      s.over = { winner };
      ev.push({ t: 'end', winner });
      return;
    }
    s.needSwitch[side] = true;
  }
}

/** 霸主狂暴：HP 掉到一半以下時，攻擊提高、防禦下降、能量 +1（每場一次） */
function checkEnrage(s: BattleState, ev: BEvent[]) {
  if (s.over) return;
  for (const side of [0, 1] as SideId[]) {
    const sd = s.sides[side], m = active(s, side);
    if (side === 1 && s.final && (sd.active !== 0 || s.final.phase === 3)) continue;
    if (!sd.boss || sd.enraged || m.hp <= 0 || m.hp > battleMaxHp(s, side, m) / 2) continue;
    sd.enraged = true;
    const v = volOf(s, side);
    ev.push({ t: 'enrage', side });
    ev.push({ t: 'msg', text: `${formOf(m).name} 發出震耳的怒吼——進入狂暴狀態！` });
    v.energy = Math.min(MAX_ENERGY, v.energy + 1); ev.push({ t: 'energy', side, value: v.energy });
    changeStat(s, side, 'atk', 1, ev);
    changeStat(s, side, 'def', -1, ev); // 狂暴的代價：防禦露出破綻
  }
}

export const REDUCED_HEALING_TURN = 20;

function healingAmount(s: BattleState, side: SideId, m: Mon, amount: number) {
  const reduced = side === 0 && !s.godhand && s.turn >= REDUCED_HEALING_TURN;
  const effective = reduced && amount > 0 ? Math.max(1, Math.floor(amount / 2)) : amount;
  return Math.min(battleMaxHp(s, side, m) - m.hp, effective);
}

function endOfTurn(s: BattleState, ev: BEvent[], only?: SideId) {
  for (const side of (only === undefined ? [0, 1] : [only]) as SideId[]) {
    if (s.over) return;
    const m = active(s, side), v = volOf(s, side), f = formOf(m);
    if (m.hp <= 0) continue;
    const mx = battleMaxHp(s, side, m);
    v.counter = 0;
    if (m.status === 'burn' || m.status === 'poison' || m.status === 'bleed') {
      const passion = m.status === 'burn' && !!s.godhand?.passion.includes(m.uid);
      const d = passion ? 2 : Math.max(1, Math.floor(mx / (m.status === 'burn' ? 16 : m.status === 'bleed' ? 12 : 10))) * (m.status === 'burn' && bn(s, side === 0 ? 1 : 0, 'x_wildfire') ? 2 : 1);
      const what = passion ? '熱情的火焰' : { burn: '灼傷', poison: '毒', bleed: '流血' }[m.status];
      const remaining = absorbSummonShield(s, m, d, ev);
      m.hp = Math.max(0, m.hp - remaining);
      ev.push({ t: 'dmg', side, amount: remaining, hp: m.hp, eff: 1, crit: false, shield: v.shield });
      ev.push({ t: 'msg', text: `${nameOf(s, side)} 受到${what}的傷害！` });
      checkFaints(s, ev);
      if (m.form !== f.id) return;
      if (m.hp <= 0) continue;
    }
    // 異常狀態倒數，時間到就解除
    if (m.status && STATUS_TURNS[m.status] && m.hp > 0 && !(m.status === 'burn' && s.godhand?.passion.includes(m.uid))) {
      m.statusTurns = (m.statusTurns ?? STATUS_TURNS[m.status]!) - 1;
      if (m.statusTurns <= 0) {
        ev.push({ t: 'msg', text: `${nameOf(s, side)} 的${STATUS_NAME[m.status]}好了！` });
        m.status = null; m.statusTurns = 0; ev.push({ t: 'status', side, status: null });
      }
    }
    // 第二個異常（統領者的大絕招）：持續傷害＋倒數
    if (m.status2 && m.hp > 0) {
      const s2 = m.status2;
      if (s2 === 'burn' || s2 === 'poison' || s2 === 'bleed') {
        const d = Math.max(1, Math.floor(mx / (s2 === 'burn' ? 16 : s2 === 'bleed' ? 12 : 10)));
        m.hp = Math.max(0, m.hp - d);
        ev.push({ t: 'dmg', side, amount: d, hp: m.hp, eff: 1, crit: false, shield: v.shield });
        ev.push({ t: 'msg', text: `${nameOf(s, side)} 受到${{ burn: '灼傷', poison: '毒', bleed: '流血' }[s2]}的傷害！` });
        checkFaints(s, ev);
        if (m.hp <= 0) continue;
      }
      if (STATUS_TURNS[s2]) {
        m.status2Turns = (m.status2Turns ?? STATUS_TURNS[s2]!) - 1;
        if (m.status2Turns <= 0) { ev.push({ t: 'msg', text: `${nameOf(s, side)} 的${STATUS_NAME[s2]}好了！` }); m.status2 = null; m.status2Turns = 0; ev.push({ t: 'status2', side, status: null }); }
      }
    }
    // 寄生：被吸走 1/8 HP，對面出場中的夥伴回復
    if (v.seededBy != null && m.hp > 0) {
      const o = v.seededBy, om = active(s, o);
      const d = absorbSummonShield(s, m, Math.max(1, Math.floor(mx / 8)), ev);
      m.hp = Math.max(0, m.hp - d);
      ev.push({ t: 'dmg', side, amount: d, hp: m.hp, eff: 1, crit: false, shield: v.shield });
      ev.push({ t: 'msg', text: `寄生的孢子吸走了 ${nameOf(s, side)} 的 HP！` });
      if (om.hp > 0) { const amt = healingAmount(s, o, om, d); if (amt > 0) { om.hp += amt; ev.push({ t: 'heal', side: o, amount: amt, hp: om.hp }); } }
      checkFaints(s, ev);
      if (m.form !== f.id) return;
      if (m.hp <= 0 || s.over) continue;
    }
    // 大招領域：熔岩地面（施放方的對手每回合扣 5%）
    if (s.zones?.magma && s.zones.magma.owner !== side && m.hp > 0) {
      const d = absorbSummonShield(s, m, Math.max(1, Math.floor(mx * 0.05)), ev);
      m.hp = Math.max(0, m.hp - d);
      ev.push({ t: 'dmg', side, amount: d, hp: m.hp, eff: 1, crit: false, shield: v.shield });
      ev.push({ t: 'msg', text: `${nameOf(s, side)} 被熔岩地面燙傷了！` });
      checkFaints(s, ev);
      if (m.form !== f.id) return;
      if (m.hp <= 0 || s.over) continue;
    }
    // 場地傷害：熔岩地面、暗礁
    const fe = f.elems;
    const lavaHurt = s.field?.id === 'lava' && !fe.includes('fire') && !fe.includes('rock');
    const reef = (s.traps?.[side] ?? 0) > 0;
    if (lavaHurt || reef) {
      const d = Math.max(1, Math.floor(mx / 16));
      const remaining = absorbSummonShield(s, m, d, ev);
      m.hp = Math.max(0, m.hp - remaining);
      ev.push({ t: 'dmg', side, amount: remaining, hp: m.hp, eff: 1, crit: false, shield: v.shield });
      ev.push({ t: 'msg', text: lavaHurt ? `${nameOf(s, side)} 被熔岩燙傷了！` : `${nameOf(s, side)} 被暗礁割傷了！` });
      checkFaints(s, ev);
      if (m.form !== f.id) return;
      if (m.hp <= 0 || s.over) continue;
    }
    if ((hasAb(f, 'moist') || hasAb(f, 'photosyn') || hasAb(f, 'waterveil')) && m.hp < mx) {
      const amt = healingAmount(s, side, m, Math.max(1, Math.floor(mx / 16)));
      m.hp += amt; ev.push({ t: 'heal', side, amount: amt, hp: m.hp });
    }
    if (s.field?.id === 'grove' && m.hp < mx) {
      const amt = healingAmount(s, side, m, Math.max(1, Math.floor(mx / (fe.includes('grass') ? 8 : 16))));
      m.hp += amt; ev.push({ t: 'heal', side, amount: amt, hp: m.hp });
    }
    if (s.domain === 'forest' && m.hp < mx) { // 領域效果：敵我雙方都有
      // 敵人也會回復，但量比較少（霸主、守護者 HP 很多，回復太多會打不完）
      const amt = healingAmount(s, side, m, Math.max(1, Math.floor(mx / (side === 1 ? 24 : fe.includes('grass') ? 10 : 16))));
      m.hp += amt; ev.push({ t: 'heal', side, amount: amt, hp: m.hp });
    }
    v.turnsIn++;
    v.energy = Math.min(MAX_ENERGY, v.energy + 1 + (s.domain === 'core' && (side === 0 || s.turn % 2 === 0) ? 1 : 0) + (bn(s, side, 'L_tideking') ? 1 : 0) + (hasAb(f, 'tidegod') || hasAb(f, 'dragonpresence') ? 1 : 0));
    ev.push({ t: 'energy', side, value: v.energy });
  }
  if (s.over || only !== undefined) return;
  if (s.field) {
    s.field.turns--;
    if (s.field.turns <= 0) { ev.push({ t: 'msg', text: `「${FIELDS[s.field.id].name}」消失了。` }); s.field = null; ev.push({ t: 'field', id: null, turns: 0 }); }
    else ev.push({ t: 'field', id: s.field.id, turns: s.field.turns });
  }
  for (const side of [0, 1] as SideId[]) {
    if (!s.traps?.[side]) continue;
    s.traps[side]--;
    ev.push({ t: 'trap', side, turns: s.traps[side] });
    if (!s.traps[side]) ev.push({ t: 'msg', text: '暗礁沉入了海底。' });
  }
  for (const id of Object.keys(s.zones ?? {}) as ZoneId[]) {
    const z = s.zones![id]!;
    z.turns--;
    ev.push({ t: 'zone', id, owner: z.owner, turns: Math.max(0, z.turns) });
    if (z.turns <= 0) { delete s.zones![id]; ev.push({ t: 'msg', text: `「${ZONES_INFO[id].name}」消失了。` }); }
  }
}

// 倒下後的強制換人（不算一回合）
/** 生命石：全隊以 50% HP 復活，出場中的夥伴原地站起來，戰鬥繼續 */
export function lifeStoneRevive(s: BattleState, side: SideId) {
  const sd = s.sides[side];
  for (const m of sd.team) {
    if (m.hp > 0) continue;
    m.hp = Math.max(1, Math.floor(battleMaxHp(s, side, m) / 2)); clearAll(m);
    const convergenceLoss = sd.vol[m.uid].convergenceLoss;
    sd.vol[m.uid] = { ...freshVol(), convergenceLoss };
    sd.vol[m.uid].energy += sd.mods?.energy ?? 0;
  }
  s.over = null;
  s.needSwitch[side] = false;
}

export function forcedSwitch(s: BattleState, side: SideId, to: number): BEvent[] {
  const ev: BEvent[] = [];
  switchIn(s, side, to, ev);
  return ev;
}

// ── AI ──
/** 神之手的技能 */
function recordOracleHit(s: BattleState, side: SideId, skill: string, ev: BEvent[]) {
  const m = active(s, side), v = volOf(s, side);
  if (!hasAb(formOf(m), 'omen') || m.hp <= 0 || v.omenTurn === s.turn) return;
  v.omenTurn = s.turn;
  const lit = v.omenMarks ?? [];
  if (lit.length >= 3) return;
  v.omenMarks = [...lit, nextOracleMark(lit, skill)];
  ev.push({ t: 'omen', side, marks: v.omenMarks });
}

function godHandSkill(s: BattleState, side: SideId, id: string, ev: BEvent[]) {
  const g = s.godhand, foe: SideId = side === 0 ? 1 : 0, tg = active(s, foe), tname = nameOf(s, foe);
  if (!g) return;
  if (id === 'gh_toss') {
    const n = int(s.rng, 1, 20), hits = Math.min(n, tg.hp);
    ev.push({ t: 'toss', side: foe, hits });
    for (let i = 0; i < hits; i++) { tg.hp = Math.max(0, tg.hp - 1); ev.push({ t: 'dmg', side: foe, amount: 1, hp: tg.hp, eff: 1, crit: false, shield: 0 }); if (i === 0) recordOracleHit(s, foe, id, ev); }
    ev.push({ t: 'msg', text: `神之手抓起 ${tname} 拋來拋去！拋接了 ${n} 次！` });
  } else if (id === 'gh_love') {
    g.loveTurn = s.turn + 1;
    ev.push({ t: 'msg', text: `神之手緊緊盯著 ${tname}……下一回合只能攻擊，不能做別的事！` });
  } else if (id === 'gh_fire') {
    tg.status = 'burn'; tg.statusTurns = 99; if (!g.passion.includes(tg.uid)) g.passion.push(tg.uid);
    ev.push({ t: 'status', side: foe, status: 'burn' });
    ev.push({ t: 'msg', text: `神之手的熱情燒了起來！${tname} 陷入了不會熄滅的灼傷！（每回合 −2 HP）` });
  } else if (id === 'gh_stay') {
    if (g.rewinds >= 3) { ev.push({ t: 'msg', text: '神之手想留住時間，但什麼也沒發生。' }); return; }
    g.rewinds++; s.turn--;
    ev.push({ t: 'rewind', turn: s.turn });
    ev.push({ t: 'msg', text: `「不要走……」時間倒退了一回合！（${g.rewinds}/3）` });
  } else if (id === 'gh_pull') {
    const cand = tg.skills.map((sk, i) => ({ sk, i })).filter((x) => x.i > 0 && !isBasicAttack(x.sk));
    if (!cand.length) { ev.push({ t: 'msg', text: `神之手想拔走 ${tname} 的技能，但已經沒有可以拔的了。` }); return; }
    g.saved[tg.uid] ??= [...tg.skills];
    const take: string[] = [];
    for (let k = 0; k < 2 && cand.length; k++) take.push(cand.splice(int(s.rng, 0, cand.length - 1), 1)[0].sk);
    tg.skills = tg.skills.filter((sk) => !take.includes(sk));
    g.pulled[tg.uid] = [...(g.pulled[tg.uid] ?? []), ...take];
    ev.push({ t: 'pull', side: foe, skills: take.map((x) => SKILLS[x]?.name ?? x) });
    ev.push({ t: 'msg', text: `「不讓你走！」神之手硬生生拔走了 ${tname} 的 ${take.map((x) => SKILLS[x]?.name ?? x).join('、')}！` });
  }
}
/** 戰鬥結束後把被拔走的技能還回去 */
export function restorePulled(s: BattleState) {
  const g = s.godhand; if (!g) return;
  for (const side of s.sides) for (const m of side.team) if (g.saved[m.uid]) m.skills = g.saved[m.uid];
}
function godHandAi(s: BattleState, side: SideId): Action {
  const g = s.godhand!, me = active(s, side), tg = active(s, side === 0 ? 1 : 0);
  const slot = (id: string) => Math.max(0, me.skills.indexOf(id));
  const left = g.survive - s.turn; // 剩幾回合
  const pullable = tg.skills.filter((sk, i) => i > 0 && !isBasicAttack(sk)).length;
  if (left < 5 && pullable > 0 && !g.pulled[tg.uid] && next(s.rng) < 0.7) return { type: 'skill', slot: slot('gh_pull') };
  if (g.rewinds < 3 && s.turn >= 6 && next(s.rng) < 0.13) return { type: 'skill', slot: slot('gh_stay') };
  const opts: [string, number][] = [['gh_toss', 50], ['gh_love', g.loveTurn >= s.turn ? 0 : 18], ['gh_fire', tg.status === 'burn' && g.passion.includes(tg.uid) ? 0 : 26]];
  let x = next(s.rng) * opts.reduce((a, o) => a + o[1], 0);
  for (const [id, w] of opts) { x -= w; if (x <= 0) return { type: 'skill', slot: slot(id) }; }
  return { type: 'skill', slot: slot('gh_toss') };
}

export function aiChoose(s: BattleState, side: SideId): Action {
  // 統領者：大絕招倒數到 0 就施放
  if (s.final && side === 1 && s.sides[1].active === 0 && s.final.ultIn <= 0) return { type: 'skill', slot: -2 };
  if (s.godhand && isGodHand(active(s, side))) return godHandAi(s, side);
  if (ultReady(s, side) && !(skillFor(active(s, side), -3).power === 0 && ultWaste(s, side))) return { type: 'skill', slot: -3 };
  const me = active(s, side), foe: SideId = side === 0 ? 1 : 0, tg = active(s, foe);
  if (s.final?.phase === 3 && side === 1 && me.form === MOXU_ASCENDED) {
    const slot = (s.turn - 1) % (MOXU_ASCENDED_SKILLS.length - 1);
    if (canAfford(s, side, slot)) return { type: 'skill', slot };
  }
  const v = volOf(s, side), hpRatio = me.hp / battleMaxHp(s, side, me), myElems = formOf(me).elems;
  let best: { slot: number; score: number } = { slot: -1, score: 1 };
  me.skills.forEach((id, slot) => {
    const sk = SKILLS[id];
    if (!sk || id === MOXU_ASCENDED_ULT || !canAfford(s, side, slot)) return;
    const fx = sk.fx ?? {};
    let score = 0;
    if (sk.power > 0) {
      const eff = battleEffectiveness(me.form, sk.elem, formOf(tg).elems);
      const stab = sk.elem && myElems.includes(sk.elem) ? 1.3 : 1;
      const hits = fx.multi ? (fx.multi[0] + fx.multi[1]) / 2 : 1;
      score = effPower(s, side, foe, sk) * hits * eff * stab * Math.min(1, hitChance(s, side, sk));
      if (fx.drain && hpRatio < 0.6) score *= 1.3;
      if (fx.recoil) score *= hpRatio < 0.3 ? 0.5 : 0.85;
      if (fx.selfKO) score *= hpRatio < 0.25 ? 1.3 : 0.25;
      if (fx.chain?.crit && tg.status === fx.chain.id) score *= 1.5;
      if (v.lockOn) score *= 1.5;
    } else {
      if (fx.heal) score = hpRatio < 0.35 ? 140 : hpRatio < 0.6 ? 50 : 0;
      if (fx.status) score = tg.status ? 0 : 55;
      if (fx.shield) score = v.shield > 0 ? 0 : 35;
      if (fx.stat?.self) score = v.stages[fx.stat.key] >= 2 ? 0 : 38;
      if (fx.energy) score = v.energy <= 1 ? 30 : 5;
      if (fx.charge) score = v.charged || v.energy < 3 ? 0 : 34;
      if (fx.lockOn) score = v.lockOn ? 0 : 30;
      if (fx.counter) score = hpRatio > 0.4 ? 24 : 10;
      if (fx.trap) score = (s.traps?.[foe] ?? 0) > 0 ? 0 : 30;
      if (fx.field) score = s.field?.id === fx.field.id ? 0 : 42;
      if (fx.cleanse && me.status) score = Math.max(score, 60);
    }
    score *= 0.8 + next(s.rng) * 0.4;
    if (score > best.score) best = { slot, score };
  });
  return { type: 'skill', slot: best.slot };
}

export function aiForcedSwitch(s: BattleState, side: SideId): number {
  return s.sides[side].team.findIndex((m) => m.hp > 0);
}

export const statusLabel = (st: StatusId | null) => (st ? STATUS_NAME[st] : '');
export const elemColor = (e: keyof typeof ELEM) => ELEM[e].color;

// ── 最終決戰：統領者・潮汐默旭 ──
export function startFinal(s: BattleState) {
  s.final = { phase: 1, ally: null, ultIn: ULT_EVERY - 1, rodCd: 0, rodUses: 0, summonShield: 0 };
  const main = s.sides[1].team[0];
  main.hpFixed = Math.round(maxHp(main) * FINAL_TUNE.barHp); main.hp = main.hpFixed;
}
/** 對手場上的位置：0 = 統領者，ally = 被召喚的霸主 */
export const finalSlots = (s: BattleState) => [0, ...(s.final?.ally != null ? [s.final.ally] : [])].filter((i) => s.sides[1].team[i]?.hp > 0);
export const canRod = (s: BattleState) => !!s.final && s.final.phase >= 2 && s.final.rodCd <= 0 && !s.over;

/** 暫時把某一隻設成出場中，執行完再換回統領者（引擎裡大部分邏輯都只看「出場中」的那一隻） */
function withSlot<T>(s: BattleState, idx: number, fn: () => T): T {
  s.sides[1].active = idx;
  try { return fn(); } finally { s.sides[1].active = 0; }
}
/** 幫對手方的事件標上是哪一隻 */
function tagSlot(ev: BEvent[], from: number, idx: number) {
  for (let i = from; i < ev.length; i++) { const e = ev[i] as { side?: number; slot?: number }; if (e.side === 1 && e.slot === undefined) e.slot = idx; }
}

function finalFaint(s: BattleState, ev: BEvent[]) {
  const F = s.final!, S1 = s.sides[1], main = S1.team[0];
  if (F.ally != null) {
    const al = S1.team[F.ally];
    if (al.hp <= 0) {
      al.status = null;
      ev.push({ t: 'faint', side: 1, slot: F.ally });
      ev.push({ t: 'msg', text: `${formOf(al).name} 倒下了，沉回了海裡！` });
      F.ally = null;
      if (F.summonShield > 0) {
        F.summonShield = 0;
        ev.push({ t: 'summonShield', side: 1, slot: 0, amount: 0 });
        ev.push({ t: 'msg', text: '統領者的召喚護盾消失了！' });
      }
    }
  }
  if (main.hp > 0 || F.ally != null || s.over) return;
  if (F.phase === 1) {
    // 第一條血沒了：第二條血補滿，召喚一隻霸主
    F.phase = 2; main.hp = maxHp(main); main.status = null; S1.enraged = false;
    const v = S1.vol[main.uid]; v.stages = { atk: 0, def: 0, spd: 0 }; v.shield = 0; v.charged = false;
    ev.push({ t: 'msg', text: '潮汐・默旭：「……不錯。那就讓你們見識，萬潮真正的力量。」' });
    ev.push({ t: 'phase2', side: 1, slot: 0, hp: main.hp, max: main.hp });
    const id = FINAL_SUMMONS[Math.floor(next(s.rng) * FINAL_SUMMONS.length)];
    const al = scaleEnemyHp(makeMon(id, Math.max(1, main.lv - FINAL_TUNE.summonDrop), true, true), 2 * (S1.mods?.hp ?? 1));
    S1.team.push(al); S1.vol[al.uid] = freshVol(); F.ally = S1.team.length - 1; F.summoned = id;
    ev.push({ t: 'summon', side: 1, slot: F.ally, form: id, lv: al.lv, hp: al.hp, max: maxHp(al) });
    ev.push({ t: 'msg', text: `${formOf(al).name} 回應了統領者的潮聲，加入了戰鬥！` });
    F.summonShield = main.hp * FINAL_TUNE.summonShield;
    ev.push({ t: 'summonShield', side: 1, slot: 0, amount: F.summonShield });
    ev.push({ t: 'msg', text: '統領者獲得相當於最大生命 500% 的護盾！可以打破護盾，或擊倒協戰霸主解除。' });
    ev.push({ t: 'msg', text: '漁夫握緊了釣竿……現在可以使用「漁夫的釣竿」了！' });
    return;
  }
  if (F.phase === 2) {
    const hp = Math.round(maxHp(main) * MOXU_ASCENDED_BOOST) * FINAL_TUNE.ascendedHp;
    F.phase = 3; F.ultIn = ULT_EVERY_ASCENDED - 1;
    main.form = MOXU_ASCENDED; main.skills = [...MOXU_ASCENDED_SKILLS];
    main.hpFixed = hp; main.hp = hp; main.status = null; main.statusTurns = 0;
    s.field = null; s.traps = [0, 0];
    S1.vol[main.uid] = freshVol();
    ev.push({ t: 'phase3', side: 1, slot: 0, hp, max: hp, energy: S1.vol[main.uid].energy });
    return;
  }
  main.status = null;
  ev.push({ t: 'faint', side: 1, slot: 0 });
  ev.push({ t: 'msg', text: '潮汐・默旭 的最後一條潮，平息了。' });
  s.over = { winner: 0 }; ev.push({ t: 'end', winner: 0 });
}

/** 漁夫的釣竿：魚線和魚鉤橫掃全場，對手每一隻受到最大 HP 10% 的傷害、攻擊防禦各 −2；我方全隊攻擊、防禦、速度各 +1。每 10 回合一次 */
function doRod(s: BattleState, ev: BEvent[]) {
  const F = s.final!, S1 = s.sides[1];
  if (!canRod(s)) { ev.push({ t: 'msg', text: '釣竿還沒準備好……' }); return; }
  F.rodCd = ROD_CD; F.rodUses++;
  ev.push({ t: 'rod', side: 0 });
  ev.push({ t: 'msg', text: '漁夫跳了出來，甩起釣竿——魚線和魚鉤橫掃整片海面！' });
  const targets = finalSlots(s);
  for (const i of targets) {
    const m = S1.team[i];
    const d = absorbSummonShield(s, m, Math.max(1, Math.floor(maxHp(m) * ROD_DMG)), ev);
    m.hp = Math.max(0, m.hp - d);
    ev.push({ t: 'dmg', side: 1, slot: i, amount: d, hp: m.hp, eff: 1, crit: false, shield: S1.vol[m.uid].shield });
  }
  // 對手：攻擊、防禦各 −2
  for (const i of targets) {
    const m = S1.team[i], v = S1.vol[m.uid];
    if (m.hp <= 0) continue;
    for (const k of ['atk', 'def'] as StatKey[]) {
      const before = v.stages[k]; v.stages[k] = Math.max(-4, before - ROD_DOWN);
      if (v.stages[k] !== before) ev.push({ t: 'stat', side: 1, slot: i, key: k, delta: v.stages[k] - before });
    }
  }
  ev.push({ t: 'msg', text: '對手的攻擊和防禦大幅下降了！' });
  // 我方全隊：攻擊、防禦、速度各 +1
  const S0 = s.sides[0];
  for (const m of S0.team) {
    if (m.hp <= 0) continue;
    const v = S0.vol[m.uid];
    for (const k of ['atk', 'def', 'spd'] as StatKey[]) {
      const before = v.stages[k]; v.stages[k] = Math.min(4, before + 1);
      if (m === active(s, 0) && v.stages[k] !== before) ev.push({ t: 'stat', side: 0, key: k, delta: 1 });
    }
  }
  ev.push({ t: 'msg', text: '漁夫的吆喝聲鼓舞了全隊！我方全體攻擊、防禦、速度提高了！' });
  finalFaint(s, ev);
}

function resolveFinal(s: BattleState, actions: [Action, Action]): BEvent[] {
  const ev: BEvent[] = [];
  if (s.over) return ev;
  const F = s.final!, S1 = s.sides[1];
  S1.active = 0;
  type Act = { side: SideId; idx: number; a: Action };
  const acts: Act[] = [{ side: 0, idx: 0, a: actions[0] }, { side: 1, idx: 0, a: actions[1] }];
  if (F.ally != null && S1.team[F.ally].hp > 0) {
    // 被召喚的霸主：照畫面上預告的行動（能量不夠的話重新決定）
    const ai = F.ally, plan = F.allyPlan;
    const ok = plan && (plan.type !== 'skill' || withSlot(s, ai, () => canAfford(s, 1, plan.slot)));
    acts.push({ side: 1, idx: ai, a: ok ? plan : withSlot(s, ai, () => aiChoose(s, 1)) });
  }
  F.allyPlan = undefined;
  zonesTurnStart(s, ev);
  if (s.over) return ev;
  const prio = (x: Act): number => {
    const a = x.a;
    if (a.type === 'switch' || a.type === 'item' || a.type === 'run' || a.type === 'rod') return 10;
    if (a.type === 'pass') return 9;
    return x.side === 0 ? (skillFor(active(s, 0), a.slot).fx?.priority ?? 0) + (volOf(s, 0).firstTurn === s.turn ? 5 : 0) : withSlot(s, x.idx, () => skillFor(active(s, 1), a.slot).fx?.priority ?? 0);
  };
  const speed = (x: Act) => (x.side === 0 ? effSpeed(s, 0) : withSlot(s, x.idx, () => effSpeed(s, 1)));
  const key = acts.map((x) => ({ x, p: prio(x), sp: speed(x) * (s.domain === 'void' ? -1 : 1), r: next(s.rng) }));
  key.sort((a, b) => b.p - a.p || b.sp - a.sp || a.r - b.r);
  const start0 = active(s, 0).uid;
  const startedAscended = F.phase === 3;
  let usedUlt = false;
  for (const { x } of key) {
    if (s.over) break;
    const from = ev.length;
    if (x.side === 0) {
      const me = active(s, 0);
      if (me.hp <= 0) continue;
      if (x.a.type === 'skill' && me.uid !== start0) continue;
      if (x.a.type === 'rod') doRod(s, ev);
      else if (x.a.type === 'skill') {
        const slots = finalSlots(s);
        const requested = x.a.target ?? 0;
        const tgt = slots.includes(requested) ? requested : slots[0];
        if (tgt === undefined) continue;
        const a = x.a;
        withSlot(s, tgt, () => {
          doAction(s, 0, a, ev); tagSlot(ev, from, tgt);
          for (let i = from; i < ev.length; i++) { const e = ev[i]; if (e.t === 'use' && e.side === 0) e.slot = tgt; } // 讓畫面知道打的是哪一隻
        });
      } else doAction(s, 0, x.a, ev);
    } else {
      if (!finalSlots(s).includes(x.idx)) continue;
      if (x.a.type === 'skill' && active(s, 0).hp <= 0) continue;
      const a = x.a;
      // 大絕招：先出現招式名稱的大字，再使出
      if (x.idx === 0 && a.type === 'skill' && a.slot === -2) ev.push({ t: 'ultcall', name: skillFor(S1.team[0], -2).name });
      withSlot(s, x.idx, () => { doAction(s, 1, a, ev); tagSlot(ev, from, x.idx); });
      if (x.idx === 0 && a.type === 'skill' && a.slot === -2) {
        usedUlt = true;
        if (!s.over && F.phase < 3) ultStatuses(s, ev);
      }
    }
    tagSlot(ev, from, 0);
    checkFaints(s, ev);
    checkEnrage(s, ev);
    if (!startedAscended && F.phase === 3) break;
  }
  if (!s.over && (startedAscended || F.phase < 3)) {
    let from = ev.length;
    endOfTurn(s, ev); tagSlot(ev, from, 0);
    const ai = F.ally;
    if (ai != null && S1.team[ai].hp > 0 && !s.over) withSlot(s, ai, () => { from = ev.length; endOfTurn(s, ev, 1); tagSlot(ev, from, ai); });
    checkEnrage(s, ev);
  }
  if (!s.over) {
    if (startedAscended || F.phase < 3) {
      F.ultIn = usedUlt ? (F.phase === 3 ? ULT_EVERY_ASCENDED : ULT_EVERY) - 1 : F.ultIn - 1;
      if (F.ultIn === 0) {
        ev.push({ t: 'ultwarn' });
        const ult = skillFor(S1.team[0], -2);
        ev.push({ t: 'msg', text: `海水開始往統領者身邊倒捲……下一回合是大絕招「${ult.name}」！` });
      }
    }
    if (F.rodCd > 0) F.rodCd--;
  }
  s.turn++;
  return ev;
}

/** 「五海歸一」的附加效果：被打中的那隻（場上的夥伴）隨機同時中兩種異常（原本的異常會被覆蓋） */
const ALL_STATUS: StatusId[] = ['burn', 'para', 'poison', 'freeze', 'glitch', 'sleep', 'blind', 'bleed'];
/** 屬性天生不會中的異常（大絕招無視特性，但不會讓火屬性灼傷之類） */
function elemImmune(m: Mon, st: StatusId) {
  const e = formOf(m).elems;
  return (st === 'freeze' && e.includes('ice')) || (st === 'burn' && e.includes('fire')) || (st === 'para' && e.includes('elec')) || (st === 'bleed' && e.some((x) => x === 'rock' || x === 'data'));
}
function ultStatuses(s: BattleState, ev: BEvent[]) {
  const m = active(s, 0), v = volOf(s, 0);
  if (m.hp <= 0) return;
  const pool = ALL_STATUS.filter((st) => !elemImmune(m, st));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(next(s.rng) * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const [a, b] = pool;
  const set = (st: StatusId, second: boolean) => {
    if (st === 'sleep') v.sleepTurns = 2;
    if (st === 'freeze') v.freezeTurns = 0;
    if (second) { m.status2 = st; m.status2Turns = STATUS_TURNS[st] ?? 0; ev.push({ t: 'status2', side: 0, status: st }); }
    else { m.status = st; m.statusTurns = STATUS_TURNS[st] ?? 0; ev.push({ t: 'status', side: 0, status: st }); }
  };
  set(a, false); set(b, true);
  ev.push({ t: 'msg', text: `${formOf(m).name} 同時陷入了「${STATUS_NAME[a]}」和「${STATUS_NAME[b]}」！` });
}

/** 先決定好被召喚的霸主這回合要做什麼（畫面上的「下一步」預告會用到） */
export function planAlly(s: BattleState): Action | null {
  const F = s.final;
  if (!F || F.ally == null || !(s.sides[1].team[F.ally]?.hp > 0)) return null;
  const ai = F.ally;
  F.allyPlan ??= withSlot(s, ai, () => aiChoose(s, 1));
  return F.allyPlan;
}
