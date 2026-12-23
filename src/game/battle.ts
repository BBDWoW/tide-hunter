import { extraMoves, ORIGIN } from '../data/origin';
import { originCast, originEnd, originHit, originPower, imprint, awaken, resonance } from './battleOrigin';
// 回合制戰鬥引擎（純邏輯，不碰畫面）。
// 兩邊都是「Side」，由誰操作（玩家、AI、之後的連線玩家）由外部決定。
// 所有隨機都走 state.rng，所以同樣的初始狀態＋同樣的行動序列一定得到同樣結果。
import { tideAt } from './tideCycle';
import { gelSpecial, gelSpecialIds } from '../data/gels';
import { WILL, canPassForest, passForest, forestHeal, forestHit, drainRoot } from './pusen';
import {LOST,CLAIM} from './soul';
import {castSoul,feast,soulWait} from './soulBattle';
import { MOXU_ASCENDED, MOXU_ASCENDED_SKILLS, MOXU_ASCENDED_ULT, MOXU_BASE, MOXU_DAYBREAK, MOXU_EXCHANGE, MOXU_TRANSFORM_SLOT } from '../data/moxu';
import { GODHAND_BURN_DAMAGE, GODHAND_BURN_TURNS, GODHAND_COMPANION, GODHAND_COMPANION_BASIC, GODHAND_COMPANION_BURN_DAMAGE, GODHAND_COMPANION_HP, GODHAND_COMPANION_LOVE, GODHAND_COMPANION_STAY, GODHAND_EVENT, GODHAND_HIT_DAMAGE, GODHAND_HIT_MAX, GODHAND_STAY_LIMIT, GODHAND_STEAL_LIMIT } from '../data/godhand';
import { planReaction, stoneDefense } from './reactions';
import { combos, plan, type Chain, type ComboPlan, type Cue } from './combo';
import { bonusEnergy, pattern, patternPower, type Weather } from './battlePatterns';
import { nextOracleMark, oraclePower } from '../data/oracle';
import { DOMAINS, type DomainId } from '../data/domains';
import { FIELDS, SKILLS, type FieldId, type Skill, type StatKey, type StatusId } from '../data/skills';
import { effectiveness, ELEM, STANDARD_ELEMS } from '../data/types';
import { ULT_GAUGE, ultOf, ZONES_INFO, type Ult, type UltFx, type ZoneId } from '../data/ults';
import { blockRate, dodgeRate, ensureBasic, formOf, isBasicAttack, maxHp, scaleEnemyHp, statsOf, type Mon } from './creature';
import { hasAb as hasAbRaw, type AbilityId } from '../data/creatures';
/** 封鎖只屬於該場戰鬥的指定個體，不能按形態或跨房間共用。 */
export const collapsed = (m: Mon) => m.status === 'collapse' || m.status2 === 'collapse';
export const passivesOff = (s: BattleState | undefined, m: Mon) => collapsed(m) || !!s?.nulled?.includes(m.uid);
const effectiveStage = (m: Mon, value: number) => stageMult(collapsed(m) ? Math.min(0,value) : value);

export const hasAb = (s: BattleState, m: Mon, id: AbilityId) =>
  !passivesOff(s,m) && hasAbRaw(formOf(m), id);
import type { HeldId } from '../data/held';
import type { Elem } from '../data/types';
import { chance, int, next, range, type Rng } from './rng';
import { applyStatus2, gelLimitCost, gelUltBlock, ultReady, ultWaste, gainUlt, logHp, zonesTurnStart, clampAfterBattle, prepUlt, afterUlt } from './battleUlt';
import { finalFaint, doRod, resolveFinal, ultStatuses } from './battleFinal';
// 大招、最終決戰拆在另外兩個檔案，這裡一起匯出，外面照樣從 battle.ts 匯入就好
export * from './battleUlt';
export * from './battleFinal';

export type SideId = 0 | 1;

export interface Volatile {
  seedTurns?: number; actedTurn?: number; growing?: number; rootUses?: number; sacrificed?: boolean;
  forest?: { atk:number; def:number; spd:number };
  clawBleed?:boolean; cuts?:number; feast?:number; nausea?:boolean; claimed?:boolean; soulScale?:number;
  taken?:import('../data/creatures').Stats;
  // 隱藏海域夥伴的累積量與效果，依出戰個體保存
  relic?: number;
  gazeStealTurn?: number;
  reborn?: boolean;
  bronze?: boolean;
  mutedTurn?: number;
  bindUntil?: number;
  stopTurn?: number;
  peekTurn?: number;
  lastAttack?: string;
  futureHits?: {turn: number; amount: number}[];
  chain?: Chain;
  wetUntil?: number;
  erosion?: number;
  sprouts?: number;
  plantedUntil?: number;
  echoHit?: { turn: number; amount: number };
  riposte?: { turn: number; rate: number; omen?: boolean };
  energy: number;
  shield: number;
  volleyReady?: number;
  glideAim?: boolean;
  stages: Record<StatKey, number>;
  turnsIn: number;
  firstStrikeUsed?: boolean;
  shellUsed?: boolean;
  soloRegenUsed?: boolean;
  sleepTurns: number;
  undyingUsed: boolean;
  charged?: boolean; // 蓄力中：下一次攻擊威力 ×2
  lockOn?: boolean; // 鎖定中：下一次攻擊必定命中且暴擊
  omenMarks?: number[];
  convergenceLoss?: number; // 萬海歸寂累積削弱的百分比
  virusUntil?: number; // 有值代表本次錯亂源自終焉病毒，數值只限制 60% 自擊加成。
  burn?: { flame?: boolean; up?: number; ever?: boolean }; // 這隻身上的灼傷：不滅之火造成、引火層數、永燃。重新灼傷時歸零
  essence?: number; // 生命循環：溢出治療存成的生命精華
  parasite?: number; // 寄生芽刺：還會被吸幾回合
  phantoms?: number; phantomTick?: number; // 幻影替身：現有幻影、距離補下一個的回合計數
  mirage?: number; // 幻境還剩幾回合
  edgeUntil?: number; // 幻刃：到這個回合為止，幻影的反擊提高
  charge?: number; // 電荷連鎖：身上的電荷層數
  lantern?: number; // 引魂燈還會在幾次回合結束時吸血
  lanternUntil?: number; // 到這個回合為止，對手攻擊落空會再被引魂燈吸血
  sipTurn?: number; // 冥淵凝視本回合已經吸過
  glitchHits?: number; // 本場真正改招並自擊的次數，按個體累計
  collapseUntil?: number;
  marks?: Record<string,number>; awake?: boolean; originTurns?:number; devours?:number; createReady?:number;
  strongGlitch?:boolean; glitchBoost?:number; doubleCounter?:boolean; originSeal?:{slots:number[];until:number};
  gelBase?: number;
  gelLoss?: number;
  gelCasts?: number;
  godHandHp?: number; // 夥伴的戰鬥限定最大 HP
  godHandStayUses?: number;
  godHandNoSwitchTurn?: number;
  godHandBasicLock?: boolean; // 被愛心封印時，下次出招改為普攻
  godHandBurnDamage?: number; // 聖焰在本場戰鬥每回合的灼傷傷害
  moxuBaseSkills?: string[]; // 覺醒前的招式，離開戰鬥時復原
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
  assistUsed?: boolean;
  rebirth?: boolean; // 浴火重生：倒下時滿血復活
  invulnUntil?: number; // 到這個回合為止不會受到攻擊傷害
  defBoost?: number; // 本場防禦提高的比例（三卜鎮潮）
  evade?: number; // 接下來幾次受到的攻擊必定閃避（蝶后花冠舞）
}

export interface SideMods { atk: number; def: number; energy: number; crit: number; hp?: number; damage?: number; reso?: Partial<Record<Elem, number>>; bn?: Record<string, number> }
/** 這一方擁有的能力卡層數 */
const bn = (s: BattleState, side: SideId, id: string) => collapsed(active(s,side)) ? 0 : s.sides[side].mods?.bn?.[id] ?? 0;
const NO_MODS: SideMods = { atk: 1, def: 1, energy: 0, crit: 0 };

export interface Side {
  forestPassed?: boolean;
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
  soulPowers?: ('lost'|'claim')[];
  lostReady?:number; claimReady?:number; claims?:number;
  mutation?: import('../data/hidden').Mutation;
  rng: Rng;
  turn: number;
  sides: [Side, Side];
  wild: boolean;
  over: null | { winner: SideId | null; fled?: boolean };
  needSwitch: [boolean, boolean];
  field?: { id: FieldId; turns: number } | null; // 場地／天候
  traps?: [number, number]; // 各自場地上的暗礁剩餘回合
  domain?: DomainId; // 特殊區域的領域效果（整場戰鬥都在）
  weather?: Weather;
  broken?: boolean; // 冰層或藤蔓已破壞
  shadow?: boolean; // 幻影的影子在左側
  echoScan?: string;
  heat?: number;
  crystalHits?: number;
  lastStrike?: { uid: string; skill: string };
  skillThefts?: Record<string, { target: string; moves: { slot: number; id: string }[] }>;
  godhand?: GodHandState; // 神之手之戰：撐過 survive 回合就贏
  final?: FinalState; // 最終決戰：統領者・潮汐默旭
  pvp?: boolean; // 連線對戰：雙方規則對等、訊息不分「我方／對手」
  nulled?: string[]; // 特性被改成「無」的 uid
  hpLog?: Record<string, number>[]; // 每回合開始時雙方全隊的 HP（時之逆流用）
  zones?: Partial<Record<ZoneId, { owner: SideId; turns: number; nullTurn?: number; uid?: string }>>; // 大招領域
}
/** 最終決戰：第二階段召喚霸主並獲得護盾，第三階段變身，每 5 回合放一次大絕招 */
/** celestial：第三條血打到一半時吸收的日或月（整場一次） */
export interface FinalState { celestial?: 'sun' | 'moon'; phase: 1 | 2 | 3; ally: number | null; ultIn: number; rodCd: number; rodUses: number; summonShield: number; summoned?: string; allyPlan?: Action }
export interface GodHandState { survive: number; rewinds: number; loveTurn: number }
export const isGodHand = (m: Mon) => m.form === GODHAND_EVENT || m.form === GODHAND_COMPANION;
export const GHOSTFIRE = -2; // 永久灼傷，保留一般灼傷傷害
export const hasGodHandBurn = (m: Mon) => m.status === 'burn' && m.statusTurns === GODHAND_BURN_TURNS;

export type Action =
  | { type: 'skill'; slot: number; target?: number; replacement?: number } // slot = -1 → 掙扎、-2 → 統領者的大絕招；target：1 對 2 時要打哪一隻（對手隊伍的位置）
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
export interface ClashCast { form: string; name: string; color: string; rate: number; mutant?: boolean }
type BEventBase =
  | { t:'clash'; casts:[ClashCast,ClashCast] }
  | { t:'clashEnd' }
  | { t: 'erosion'; side: SideId; hp: number; max: number }
  | { t: 'msg'; text: string }
  | { t: 'use'; side: SideId; skill: string; backfire?: boolean; cue?: Cue; essenceRatio?: number; transferred?: boolean }
  | { t: 'strike'; side: SideId; skill: string; backfire?: boolean; cue?: Cue }
  | { t: 'ultImpact'; side: SideId; skill: string; hit: number; elem?: Elem; boosted?: boolean }
  | { t: 'ultCue'; side: SideId; skill: string; marks?: readonly number[]; stolenShield?: boolean }
  | { t: 'phoenixRebirth'; side: SideId }
  | { t: 'convergence'; side: SideId; loss: number; hp: number; max: number }
  | { t: 'omen'; side: SideId; marks: number[] }
  | { t: 'miss'; side: SideId }
  | { t: 'dmg'; side: SideId; elem?: Elem | null; amount: number; hp: number; eff: number; crit: boolean; shield: number; shieldBroken?: boolean; reflected?: boolean; uncredited?: boolean; ability?: AbilityId }
  | { t: 'heal'; side: SideId; amount: number; hp: number; ability?: AbilityId }
  | { t: 'phantom'; side: SideId; value: number; mirage: number }
  | { t: 'charge'; side: SideId; value: number; burst?: boolean }
  | { t: 'essence'; side: SideId; value: number; max: number }
  | { t: 'shield'; side: SideId; amount: number }
  | { t: 'summonShield'; side: 1; amount: number; broken?: boolean }
  | { t: 'status'; side: SideId; status: StatusId | null; ability?: AbilityId; ever?: boolean }
  | { t: 'stat'; side: SideId; key: StatKey; delta: number }
  | { t: 'exchange'; side: SideId; hp: number; energy: number }
  | { t: 'energy'; side: SideId; value: number }
  | { t: 'faint'; side: SideId }
  | { t: 'switch'; side: SideId; index: number; form: string; hp: number; max: number; energy: number; status: StatusId | null; convergenceLoss?: number; ever?: boolean; essence?: Essence; phantoms?: number }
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
  | { t:'crystal'; side:SideId; key:string }
  | { t: 'gelLimit'; side: SideId; hp: number; max: number }
  | { t: 'godHandHp'; side: SideId; hp: number; max: number }
  | { t: 'moxuTransform'; side: SideId; hp: number; max: number }
  | { t: 'ultwarn' }
  | { t: 'status2'; side: SideId; status: StatusId | null; ever?: boolean }
  | { t: 'ultcall'; name: string; who?: string; color?: string; skill?: string }
  | { t: 'celestial'; kind: 'sun' | 'moon' }
  | { t: 'ult'; side: SideId; value: number }
  | { t: 'zone'; id: ZoneId; owner: SideId; turns: number }
  | { t: 'end'; winner: SideId | null };

export const MOXU_ULT = MOXU_DAYBREAK;
/** 大絕招的間隔：第 1、2 條血的「五海歸一」8 回合一次，第 3 條血的「萬海歸寂」5 回合一次 */
export const ULT_EVERY = 8, ULT_EVERY_ASCENDED = 5, ROD_CD = 15, ROD_DMG = 0.1, ROD_DOWN = 2;
/** 平衡用：每條血是原本 HP 的幾倍、召喚的霸主比統領者低幾級 */
export const FINAL_TUNE = { barHp: 0.7, summonDrop: 3, summonShield: 5, ascendedHp: 2 };
/** 第二條血時會被召喚出來的霸主 */
export const FINAL_SUMMONS = ['whale', 'frostking', 'lavadragon', 'mainframe_leviathan', 'nether_whale'];
export const STRUGGLE: Skill = { id: 'struggle', name: '掙扎', elem: null, power: 35, cost: 0, acc: 100, desc: '能量不足時使用。', anim: 'hit' };
export const MAX_ENERGY = 5;
export const STATUS_NAME: Record<StatusId, string> = { burn: '灼傷', para: '麻痺', poison: '中毒', freeze: '冰凍', glitch: '資料錯亂', collapse: '資料崩解', sleep: '睡眠', blind: '致盲', bleed: '流血' };

/** 異常狀態持續的回合數（冰凍、睡眠另外計算） */
export const STATUS_TURNS: Partial<Record<StatusId, number>> = { burn: 4, poison: 3, bleed: 4, para: 3, blind: 3, glitch: 3 };

export const active = (s: BattleState, side: SideId) => s.sides[side].team[s.sides[side].active];
export const volOf = (s: BattleState, side: SideId) => s.sides[side].vol[active(s, side).uid];
const applyConvergenceLoss = (value: number, loss: number) => Math.max(1, Math.round(value * (100 - loss) / 100));

export function battleStats(s: BattleState, side: SideId, m = active(s, side), forest = s.sides[side].vol[m.uid]?.forest) {
  const base = statsOf(m), vm = s.sides[side].vol[m.uid], loss = vm?.convergenceLoss;
  const stats = { ...base, hp: Math.round((vm?.godHandHp ?? base.hp) * (1 + (vm?.hpUp ?? 0))) };
  if (forest && !collapsed(m)) for (const key of ['atk','def','spd'] as const) stats[key] += forest[key];
  if(vm?.taken)for(const k of ['hp','atk','def','spd'] as const)if(k==='hp' || !collapsed(m)) stats[k]+=vm.taken[k];
  if(vm?.soulScale)stats.hp=Math.max(1,Math.floor(stats.hp*vm.soulScale));
  if (vm?.erosion) stats.hp = Math.max(1, Math.floor(stats.hp * (100 - vm.erosion) / 100));
  if (loss) for (const key of ['hp','atk','def','spd'] as const) stats[key] = applyConvergenceLoss(stats[key], loss);
  if (!s.over && vm?.gelLoss) stats.hp = Math.max(1, stats.hp - vm.gelLoss);
  return stats;
}
export const battleMaxHp = (s: BattleState, side: SideId, m?: Mon) => battleStats(s, side, m).hp;

function rescaleHp(m: Mon, from: number, to: number) {
  if (m.hp > 0) m.hp = Math.max(1, Math.round(m.hp * to / from));
}

/** 出場對手改變時，依照新的最大 HP 更新神之手，保留現有血量比例。 */
export function syncGodHandHp(s: BattleState, ev?: BEvent[]) {
  const { team, vol, active: playerSlot } = s.sides[0];
  const hands = team.filter((m) => m.form === GODHAND_COMPANION);
  if (!hands.length || s.pvp) return;
  const foe = s.final ? s.sides[1].team[0] : active(s, 1);
  const hp = GODHAND_COMPANION_HP * battleMaxHp(s, 1, foe);
  for (const m of hands) {
    const v = vol[m.uid];
    const adjusted=Math.round(hp*(1+(m.soulBonus??0)))+(m.soulHp??0);
    if (v.godHandHp === adjusted) continue;
    const previous = battleMaxHp(s, 0, m);
    v.godHandHp = adjusted;
    const max = battleMaxHp(s, 0, m);
    rescaleHp(m, previous, max);
    if (m === team[playerSlot]) ev?.push({ t: 'godHandHp', side: 0, hp: m.hp, max });
  }
}

export function clearGodHandEffects(s: BattleState) {
  delete s.skillThefts;
  for (const m of s.sides[0].team) {
    const v = s.sides[0].vol[m.uid];
    if (v.godHandHp != null) {
      const previous = battleMaxHp(s, 0, m);
      delete v.godHandHp;
      rescaleHp(m, previous, maxHp(m));
    }
    if (hasGodHandBurn(m) || (m.status === 'burn' && m.statusTurns === GHOSTFIRE)) { m.status = null; m.statusTurns = 0; }
  }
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
    rescaleHp(m, before, battleMaxHp(s, side, m));
  }
}

/** 專屬默旭的覺醒僅持續到這場戰鬥結束。 */
export function restoreMoxuCompanion(s: BattleState) {
  for (const m of s.sides[0].team) {
    const v = s.sides[0].vol[m.uid];
    if (!v.moxuBaseSkills) continue;
    const before = battleMaxHp(s, 0, m);
    m.form = MOXU_BASE;
    m.skills = v.moxuBaseSkills;
    delete v.moxuBaseSkills;
    rescaleHp(m, before, maxHp(m));
  }
}

export const held = (m: Mon, id: HeldId) => !collapsed(m) && m.held === id;
/** 有沒有這個異常（第一或第二個） */
export const hasSt = (m: Mon, id: StatusId) => m.status === id || m.status2 === id || (id === 'freeze' && !!m.frostLock);
const chainMatches = (m: Mon, id: StatusId) =>
  id === 'freeze' || id === 'poison' ? hasSt(m, id) : m.status === id;
/** 解除這個異常（不管在第一還是第二格） */
export function clearSt(side: SideId, m: Mon, id: StatusId, ev: BEvent[]) {
  if (id === 'freeze') { delete m.frostLock; delete m.deepFrost; }
  if (id === 'poison') delete m.poisonStacks;
  if (m.status2 === id) { m.status2 = null; m.status2Turns = 0; ev.push({ t: 'status2', side, status: null }); }
  else if (m.status === id) { m.status = null; m.statusTurns = 0; ev.push({ t: 'status', side, status: null }); }
}
/** 治好所有異常（含第二個） */
export function clearAll(m: Mon) { delete m.deepFrost; delete m.frostLock; delete m.chill; delete m.poisonStacks; m.statusTurns = 0; m.status = null; m.status2 = null; m.status2Turns = 0; }

export function freshVol(): Volatile {
  return { energy: 2, shield: 0, stages: { atk: 0, def: 0, spd: 0 }, turnsIn: 0, sleepTurns: 0, undyingUsed: false };
}

type SideInit = { team: Mon[]; name: string; mods?: SideMods; boss?: boolean; preserveSkills?: boolean };
export function createBattle(rng: Rng, a: SideInit, b: SideInit, wild: boolean, domain?: DomainId, godhand = false): BattleState {
  const mk = (x: SideInit): Side => {
    const vol: Record<string, Volatile> = {};
    const hpMultiplier = x.mods?.hp ?? 1;
    const team = hpMultiplier === 1 ? x.team : x.team.map((m) => scaleEnemyHp(m, hpMultiplier));
    // 舊存檔：「三卜鎮潮」改成大招了，技能欄裡的換成「猛烈擊暈」
    for (const m of team) { const i = m.skills.indexOf('oracle_tide'); if (i >= 0) { if (m.skills.includes('stunslam')) m.skills.splice(i, 1); else m.skills[i] = 'stunslam'; } }
    team.forEach((m) => {
      if(m.form===ORIGIN)clearAll(m);
      if (m.form === GODHAND_COMPANION) {
        if (!x.preserveSkills) {
          m.skills = [...new Set(m.skills.map((id) => id === 'bodyslam' ? 'gh_toss' : id === 'flamebite' ? 'gh_fire' : id))];
          ensureBasic(m);
        }
        clearAll(m);
      }
      delete m.chill; delete m.frostLock; delete m.deepFrost;
      vol[m.uid] = freshVol();
      if (formOf(m).ability === 'phantomVeil') vol[m.uid].phantoms = 1;
      if(m.materials?.includes('huan3')) vol[m.uid].phantoms=2;
      if (m.form===ORIGIN || gelSpecial.has(m.form)) vol[m.uid].gelBase = maxHp(m);
      // 血潮之力的代價：開場扣 10% 最大 HP，但不會因此倒下
      if (x.mods?.bn?.c_blood && m.hp > 1) m.hp = Math.max(1, m.hp - Math.floor(maxHp(m) * 0.1));
      vol[m.uid].energy += (x.mods?.energy ?? 0) + (held(m, 'sparkcell') ? 1 : 0);
    });
    return { team, active: Math.max(0, team.findIndex((m) => m.hp > 0)), vol, name: x.name, mods: x.mods, boss: x.boss };
  };
  const st: BattleState = { rng, turn: 1, sides: [mk(a), mk(b)], wild, over: null, needSwitch: [false, false], field: null, traps: [0, 0], domain, godhand: godhand ? { survive: 20, rewinds: 0, loveTurn: 0 } : undefined };
  // 由戰鬥種子推導天氣，跳過教學、任務和未提供冒險加成的連線對戰。
  if (wild && !b.boss && !godhand && b.mods?.damage && active(st, 1).lv >= 5) {
    const roll = rng.s % 10;
    if (roll < 3) st.weather = (['rain', 'mist', 'stars'] as const)[roll];
  }
  if (pattern(st) === 'void_star_dragon') st.shadow = (rng.s & 1) === 1;
  syncGodHandHp(st);
  for (const side of [0, 1] as SideId[]) bubble(st, side);
  // 潮汐護甲：先發夥伴開場就有護盾
  for (const side of [0, 1] as SideId[]) {
    const n = bn(st, side, 'x_tidearmor'); if (!n) continue;
    const m = active(st, side), v = volOf(st, side); v.shield = Math.max(v.shield, Math.floor(battleMaxHp(st, side, m) * (0.1 + 0.1 * n)));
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
export const nameOf = (s: BattleState, side: SideId) => s.pvp ? `${s.sides[side].name}的 ${formOf(active(s, side)).name}` : isGodHand(active(s, side)) ? '神之手' : (side === 1 && s.final ? '' : side === 1 && s.wild && s.sides[1].boss ? '霸主 ' : side === 1 && s.wild ? '野生的 ' : side === 1 ? '對手的 ' : '') + formOf(active(s, side)).name;

function inWater(s: BattleState, v: Volatile) {
  return s.field?.id === 'tide' || (v.wetUntil ?? -1) >= s.turn;
}

export function effSpeed(s: BattleState, side: SideId, forEscape = false): number {
  const m = active(s, side), v = volOf(s, side), f = formOf(m);
  let spd = battleStats(s, side).spd * effectiveStage(m,v.stages.spd);
  if(v.marks?.para)spd*=1.5;
  if (hasSt(m, 'para')) spd *= 0.5;
  if (hasAb(s, m, 'firststrike') && (forEscape ? v.turnsIn === 0 : !v.firstStrikeUsed)) spd *= 2;
  if (hasAb(s, m, 'stormking')) spd *= 1.2;
  if (hasAb(s, m, 'swiftswim')) spd *= inWater(s, v) ? 1.3 : 1.15;
  if (m.form === 'aurorawhale' && hasAb(s, m, 'dragonpresence') &&
      (s.field?.id === 'aurora' || s.zones?.superaurora?.owner === side)) spd *= 1.15;
  if (held(m, 'swiftfin')) spd *= 1.2;
  if (pattern(s) === 'whale' && s.turn % 2 === 0 && !f.elems.includes('water')) spd *= 1.3;
  return spd * (1 - (m.chill ?? 0) * .05);
}

/** 被偷的招式欄維持原本位置，已選好的行動不會因為欄位偏移變成別招。 */
export function battleSkills(s: BattleState, m: Mon): (string | null)[] {
  const thefts = Object.values(s.skillThefts ?? {});
  const extra=extraMoves(m);
  const equipped=extra.length?[...m.skills,...extra]:m.skills;
  if (!thefts.length) return equipped;
  const locked = thefts.filter((t) => t.target === m.uid).flatMap((t) => t.moves);
  const own = equipped.map((id, slot) => locked.some((move) => move.slot === slot && move.id === id) ? null : id);
  const stolen = (s.skillThefts?.[m.uid]?.moves ?? []).map((move) => move.id);
  return [...own, ...stolen.filter((id) => !own.includes(id))];
}

export function godHandStealableSlots(s: BattleState, target: Mon) {
  const moves = battleSkills(s, target);
  return target.skills.flatMap((id, slot) =>
    (s.pvp || slot > 0) && moves[slot] === id && !isBasicAttack(id) && !id.startsWith('gh_') &&
    id !== MOXU_ASCENDED_ULT && id !== 'oracle_tide' ? [{ slot, id }] : []);
}

const GODHAND_FORCED_BASIC_SLOT = -5;

export function godHandBasicAction(s: BattleState, side: SideId): Extract<Action, { type: 'skill' }> | undefined {
  if (!volOf(s, side).godHandBasicLock) return;
  const slot = battleSkills(s, active(s, side)).findIndex(id => id !== null && isBasicAttack(id));
  return { type: 'skill', slot: slot >= 0 ? slot : GODHAND_FORCED_BASIC_SLOT };
}

export function godHandLockedAction(s: BattleState, side: SideId, action: Action): Action {
  const basic = godHandBasicAction(s, side);
  return basic && action.type === 'skill' ? { ...basic, target: action.target } : basic ?? action;
}

export function skillFor(m: Mon, slot: number, s?: BattleState): Skill {
  if (slot === WILL) return SKILLS.ps_will;
  if(slot===LOST||slot===CLAIM)return SKILLS[slot===LOST?'soul_lost':'soul_claim'];
  if (slot === -3) {
    const ult=ultOf(m.form)??STRUGGLE;
    if(m.form!==ORIGIN||!s)return ult;
    const v=s.sides[0].vol[m.uid]??s.sides[1].vol[m.uid];
    return {...ult,power:originPower(v,ult.id,ult.power)};
  }
  if (slot === GODHAND_FORCED_BASIC_SLOT) return SKILLS.tackle;
  const sk = slot === -2 ? (m.form === MOXU_ASCENDED ? SKILLS[MOXU_ASCENDED_ULT] : MOXU_ULT) : slot < 0 ? STRUGGLE : SKILLS[(s ? battleSkills(s, m)[slot] : m.skills[slot]) ?? ''] ?? STRUGGLE;
  if(s && m.form===ORIGIN && sk!==STRUGGLE){
    const v=s.sides[0].vol[m.uid]??s.sides[1].vol[m.uid];
    return {...sk,cost:v.marks?.collapse?0:sk.cost,power:originPower(v,sk.id,sk.power)};
  }
  if (s && (sk.id === 'surge_dump' || sk.id === 'last_ember')) {
    const energy = (s.sides[0].vol[m.uid] ?? s.sides[1].vol[m.uid]).energy;
    if (sk.id === 'last_ember') return { ...sk, power: sk.power + 15 * (MAX_ENERGY - energy) };
    return { ...sk, cost: Math.max(energy, sk.cost), power: sk.power + 25 * Math.max(0, energy - sk.cost) };
  }
  if (s && sk.id === 'bell_repeat') {
    const id = (s.sides[0].vol[m.uid] ?? s.sides[1].vol[m.uid])?.lastAttack;
    if (id && SKILLS[id]) return { ...sk, elem: SKILLS[id].elem, power: Math.round(SKILLS[id].power * 7 / 10) };
  }
  return m.form === 'oracle' && sk.id === 'harden' && !passivesOff(s,m)
    ? { ...sk, fx: { ...sk.fx, priority: 1 } } : sk;
}

function gainRelic(s: BattleState, side: SideId, form: string) {
  const m = active(s, side);
  if (m.form !== form || passivesOff(s,m)) return;
  const v = volOf(s, side);
  v.relic = Math.min(form === 'red_pupil' || form === 'dawn_whale' ? 3 : 5, (v.relic ?? 0) + 1);
}

// 雲氣與其他海域印記共用 relic 欄位，只有雲鯨本身能取得加成。
export function cloudLayers(s: BattleState, side: SideId) {
  const m = active(s, side);
  return m.form === 'dawn_whale' && !passivesOff(s,m) ? Math.min(3, volOf(s, side).relic ?? 0) : 0;
}

function restoreSeaHp(s: BattleState, side: SideId, ev: BEvent[], rate: number, rewind?: number) {
  for (const m of s.sides[side].team) {
    if (m.hp <= 0 || (rewind !== undefined && m !== active(s, side))) continue;
    const amount = healingAmount(s, side, m, rewind === undefined ? Math.floor(battleMaxHp(s, side, m) * rate) : rewind - m.hp, ev);
    if (amount <= 0) continue;
    m.hp += amount;
    if (m === active(s, side)) ev.push({ t: 'heal', side, amount, hp: m.hp });
  }
}

/** 換人技與一般交換共用在場限制。自動行動預設交給第一隻存活後備。 */
export function pivotIndex(s: BattleState, side: SideId, requested?: number): number {
  const v = volOf(s, side), sd = s.sides[side];
  if ((side === 1 && s.final) || v.godHandNoSwitchTurn === s.turn || (v.bindUntil ?? 0) >= s.turn ||
      (side === 0 && s.godhand?.loveTurn === s.turn) || v.godHandBasicLock) return -1;
  return sd.team.findIndex((m, i) => (requested === undefined || requested === i) && i !== sd.active && m.hp > 0);
}

function pivot(s: BattleState, side: SideId, sk: Skill, replacement: number | undefined, ev: BEvent[]) {
  const to = pivotIndex(s, side, replacement);
  if (to < 0 || active(s, side).hp <= 0 || s.over) return;
  const { stages, shield } = volOf(s, side);
  switchIn(s, side, to, ev);
  if (active(s, side).hp <= 0 || s.over) return;
  if (sk.fx?.pivot === 'stages') {
    for (const key of ['atk', 'def', 'spd'] as const) {
      if (stages[key] > 0) changeStat(s, side, key, Math.ceil(stages[key] / 2), ev);
    }
  } else if (sk.fx?.pivot === 'shield' && shield >= 2) {
    const incoming = volOf(s, side);
    incoming.shield += Math.floor(shield / 2);
    ev.push({ t: 'shield', side, amount: incoming.shield });
  }
}

export function canAfford(s: BattleState, side: SideId, slot: number): boolean {
  if (slot === MOXU_TRANSFORM_SLOT) return active(s, side).form === MOXU_BASE && ultReady(s, side);
  if (slot === -3) return ultReady(s, side);
  if (slot === WILL) return canPassForest(s, side);
  if(slot===LOST||slot===CLAIM)return side===0&&soulWait(s,slot)===0;
  if (slot < 0) return true;
  const skill = skillFor(active(s, side), slot, s), v = volOf(s, side);
  if (skill.fx?.pivot && !skill.power && pivotIndex(s, side) < 0) return false;
  if (skill.id === 'yan_2' && !hasSt(active(s, side === 0 ? 1 : 0), 'burn')) return false;
  return skillAvailable(skill, v, s.turn, slot);
}

// 配招預覽和實際出招共用能量與技能前置條件。
export function skillAvailable(skill: Skill, v: Volatile, turn: number, slot: number) {
  if(skill.id==='og_eat'&&(v.devours??0)>=3 || skill.id==='og_create'&&(v.createReady??0)>turn)return false;
  if(v.originSeal && v.originSeal.until>=turn && v.originSeal.slots.includes(slot))return false;
  if (gelSpecialIds.has(skill.id) || (skill.id === 'bing_volley' && (v.volleyReady ?? 0) > turn)) return false;
  if (skill.id === 'ps_will' || (skill.id === 'ps_root' && (v.rootUses ?? 0) >= 3)) return false;
  if(skill.id==='soul_cut'&&(v.cuts??0)>=5)return false;
  if (skill === STRUGGLE) return false;
  if (v.mutedTurn === turn && skill.cost > 0) return false;
  if (skill.id === 'bell_repeat' && !v.lastAttack) return false;
  if (skill.id === 'time_back' && ((v.relic ?? 0) < 2 || turn < 2)) return false;
  if (skill.id === 'time_stop' && (v.relic ?? 0) < 3) return false;
  if (skill.id === GODHAND_COMPANION_STAY && (v.godHandStayUses ?? 0) >= GODHAND_STAY_LIMIT) return false;
  if (v.sealed && v.sealed.slot === slot && v.sealed.until >= turn) return false;
  return v.energy >= skill.cost && (skill.id !== 'oracle_tide' || v.omenMarks?.length === 3);
}

export function canIntercept(s: BattleState, side: SideId, chosen: Action, enemy: Action) {
  if (s.final) return false;
  const a = godHandLockedAction(s, side, chosen);
  if (a.type !== 'skill' || skillFor(active(s, side), a.slot, s).id !== 'pursue' || !canAfford(s, side, a.slot)) return false;
  const other = side === 0 ? 1 : 0;
  const b = godHandLockedAction(s, other, enemy);
  if (b.type === 'switch') return pivotIndex(s, other, b.to) >= 0;
  return b.type === 'skill' && !!skillFor(active(s, other), b.slot, s).fx?.pivot &&
    canAfford(s, other, b.slot) && pivotIndex(s, other, b.replacement) >= 0;
}

// ── 主流程：雙方各一個行動，結算一回合 ──
export function resolveTurn(s: BattleState, actions: [Action, Action]): BEvent[] {
  logHp(s);
  if (s.final) { const fe = resolveFinal(s, actions); if (!s.over) syncGodHandHp(s, fe); clampAfterBattle(s); return fe; }
  const ev: BEvent[] = [];
  if (s.over) return ev;
  // 無法忽視的愛：這回合玩家只能用技能
  if (s.godhand && s.godhand.loveTurn === s.turn && !isGodHand(active(s, 0)) && actions[0].type !== 'skill') {
    const slot = battleSkills(s, active(s, 0)).findIndex((_, i) => canAfford(s, 0, i));
    actions = [{ type: 'skill', slot }, actions[1]];
    ev.push({ t: 'msg', text: '神之手的愛讓你無法移開視線……只能攻擊！' });
  }
  zonesTurnStart(s, ev);
  if (s.over) { expireCollapse(s,ev); return ev; }
  const intercept = [canIntercept(s, 0, actions[0], actions[1]), canIntercept(s, 1, actions[1], actions[0])];
  const prio = (side: SideId): number => {
    if (intercept[side]) return 11;
    const a = godHandLockedAction(s, side, actions[side]);
    if (a.type === 'switch' || a.type === 'item' || a.type === 'run' || a.type === 'rod') return 10;
    if (a.type === 'pass') return 9;
    return (skillFor(active(s, side), a.slot, s).fx?.priority ?? 0) + (volOf(s, side).firstTurn === s.turn ? 5 : 0);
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
  const paired = tryClash(s,actions,order,ev);
  if (paired) { checkFaints(s,ev); checkEnrage(s,ev); }
  for (const side of order) {
    if (paired || s.over) break;
    const me = active(s, side);
    const foeSide: SideId = side === 0 ? 1 : 0;
    if (me.hp <= 0) continue;
    const action = godHandLockedAction(s, side, actions[side]);
    if (action.type === 'skill' && (me.uid !== startActive[side] || active(s, foeSide).hp <= 0)) continue;
    doAction(s, side, action, ev, intercept[side]);
    checkFaints(s, ev);
    checkEnrage(s, ev);
  }
  if (!s.over) resolvePattern(s, ev);
  if (!s.over) { syncGodHandHp(s, ev); endOfTurn(s, ev); checkEnrage(s, ev); }
  expireCollapse(s,ev);
  s.turn++;
  if (s.godhand && !s.over && s.turn > s.godhand.survive) {
    ev.push({ t: 'msg', text: `撐過了 ${s.godhand.survive} 回合！神之手停了下來，輕輕摸了摸你的頭。` });
    s.over = { winner: 0 }; ev.push({ t: 'end', winner: 0 });
  }
  clampAfterBattle(s);
  return ev;
}

function resolvePattern(s: BattleState, ev: BEvent[]) {
  const boss = pattern(s);
  if (boss === 'void_star_dragon') s.shadow = !s.shadow;
  if (boss === 'frostking' && s.turn % 3 === 0) {
    if (!s.broken && active(s, 1).hp > 0) {
      ev.push({t:'msg',text:'冰晶爆裂・全隊冰封！'});
      for (const m of s.sides[0].team) {
        if (m===active(s,0)&&imprint(s,0,'freeze',ev))continue;
        if (!m.hp || statusImmune(s,m,'freeze') || hasSt(m,'freeze')) continue;
        const second = !!m.status;
        if (second && m.status2) continue;
        if (second) { m.status2='freeze'; m.status2Turns=0; }
        else { m.status='freeze'; m.statusTurns=0; }
        delete m.chill;
        if (m === active(s,0)) ev.push({t:second ? 'status2' : 'status',side:0,status:'freeze'});
      }
    }
    s.crystalHits = 0; s.broken = false;
  }
  const regrow = boss === 'vine_antler_deer' && s.turn % 4 === 0;
  const vines = boss === 'vine_antler_deer' && !s.broken;
  if (regrow) {
    if (s.broken) ev.push({t:'msg', text:'新的藤蔓纏上船身！'});
    s.broken = false;
  }
  if (active(s, 0).hp <= 0 || active(s, 1).hp <= 0) return;
  if (boss && s.mutation==='crystal' && s.turn%3===0) {
    const v=volOf(s,1);
    v.shield=Math.max(v.shield,Math.ceil(battleMaxHp(s,1)/10));
    ev.push({t:'msg',text:'結晶重新凝成護盾！'},{t:'shield',side:1,amount:v.shield});
  }
  if (boss && s.mutation==='drain' && s.turn%2===0 && volOf(s,0).energy>0) {
    const v=volOf(s,1);
    v.energy=Math.min(MAX_ENERGY,v.energy+1);
    ev.push({t:'msg',text:'深淵吸走一點能量！'},{t:'energy',side:0,value:--volOf(s,0).energy},{t:'energy',side:1,value:v.energy});
  }
  const player = active(s,0), pv = volOf(s,0);
  if (player.form!==ORIGIN && boss === 'mainframe_leviathan' && s.turn % 3 === 0) {
    const moves = battleSkills(s,player);
    const options = moves.flatMap((id,i) => id && !isBasicAttack(id) ? [i] : []);
    if (options.length && moves.filter(Boolean).length > 1) {
      const slot = options.find(i=>moves[i]===s.echoScan) ?? options[(s.turn/3-1)%options.length];
      pv.sealed = {slot,until:s.turn+2};
      ev.push({t:'msg',text:'主機鎖定・封鎖一招兩回合！'});
    }
  }
  if (player.form!==ORIGIN && boss === 'nether_whale' && s.turn%3===0 && (pv.erosion ?? 0)<30) {
    if (pv.shield) ev.push({t:'msg',text:'護盾抵禦了深淵侵蝕！'});
    else {
      pv.erosion = (pv.erosion ?? 0)+5;
      const max = battleMaxHp(s,0);
      player.hp = Math.min(player.hp,max);
      ev.push({t:'erosion',side:0,hp:player.hp,max},{t:'msg',text:'深淵侵蝕・最大生命減少 5%！'});
    }
  }
  if (boss === 'lavadragon') s.heat = (s.heat ?? (s.turn-1)%3)+1;
  const blast = boss === 'lavadragon' && s.heat! >= 3;
  if (blast) s.heat = 0;
  if (!blast && !vines) return;
  ev.push({ t: 'msg', text: blast ? '火山噴發！' : '藤蔓正在汲取生命！' });
  const amount = Math.max(1, Math.floor(battleMaxHp(s, 0) / (blast ? 8 : 20)));
  const lost = dealDamage(s, 0, amount, 1, false, blast ? 'fire' : 'grass', ev);
  const m = active(s, 1);
  if (vines && lost && m.hp > 0) {
    const heal = healingAmount(s, 1, m, lost, ev);
    m.hp += heal;
    if (heal) ev.push({ t: 'heal', side: 1, amount: heal, hp: m.hp });
  }
  checkFaints(s, ev);
}

export function doAction(s: BattleState, side: SideId, a: Action, ev: BEvent[], intercept = false) {
  volOf(s, side).actedTurn = s.turn;
  if (volOf(s, side).stopTurn === s.turn) {
    const stopped=volOf(s,side);
    ev.push({ t: 'msg', text: stopped.nausea?'噁心・無法行動':stopped.soulScale?'失魂・無法行動':'時間停滯' }); return;
  }
  const v = volOf(s, side);
  const basic = godHandBasicAction(s, side);
  if (basic) {
    const before = ev.length;
    useSkill(s, side, basic.slot, ev);
    if (ev.slice(before).some(event => event.t === 'use')) v.godHandBasicLock = false;
    return;
  }
  if (a.type === 'pass') return;
  if (a.type === 'run') {
    if(active(s,1).form==='soul_taker')return;
    if (s.godhand) { ev.push({ t: 'msg', text: '神之手擋住了去路，逃不掉！' }); return; }
    const foe: SideId = side === 0 ? 1 : 0;
    const p = Math.min(0.95, 0.55 + 0.3 * (effSpeed(s, side, true) / Math.max(1, effSpeed(s, foe, true))));
    if (chance(s.rng, p)) {
      ev.push({ t: 'msg', text: '剪斷釣線，順利逃走了！' });
      s.over = { winner: side, fled: true };
      ev.push({ t: 'end', winner: side });
    } else ev.push({ t: 'msg', text: '沒能逃走！' });
    return;
  }
  if (a.type === 'switch') {
    if ((v.bindUntil ?? 0) >= s.turn || v.godHandNoSwitchTurn === s.turn) {
      ev.push({ t: 'msg', text: `${nameOf(s, side)} 這回合無法更換夥伴！` });
      return;
    }
    switchIn(s, side, a.to, ev);
    return;
  }
  if (a.type === 'item') { useItem(s, side, a.item, a.target, ev); return; }
  if (a.type === 'rod') { if (s.final) doRod(s, ev); return; }
  const target = active(s, side === 0 ? 1 : 0), burning = hasSt(target, 'burn'), flame = hasAb(s, active(s, side), 'undyingFlame');
  useSkill(s, side, a.slot, ev, a.replacement, intercept);
  if (flame && !burning && hasSt(target, 'burn')) (s.sides[side === 0 ? 1 : 0].vol[target.uid].burn ??= {}).flame = true;
}

export function switchIn(s: BattleState, side: SideId, to: number, ev: BEvent[]) {
  const sd = s.sides[side], out = active(s, side);
  if (out.hp > 0) {
    if (hasAb(s, out, 'regen')) {
      const amt = healingAmount(s, side, out, Math.floor(battleMaxHp(s, side, out) / 4), ev);
      out.hp += amt;
    }
    ev.push({ t: 'msg', text: `${formOf(out).name}，回來吧！` });
  }
  const v = sd.vol[out.uid];
  delete v.firstStrikeUsed; delete v.shellUsed;
  delete v.bronze; delete v.chain; delete v.echoHit; delete v.wetUntil; delete v.plantedUntil; delete v.riposte;
  v.stages = { atk: 0, def: 0, spd: 0 }; v.shield = 0; v.turnsIn = 0;
  if (out.status === 'sleep') { out.status = null; v.sleepTurns = 0; }
  if (out.status === 'blind') { out.status = null; out.statusTurns = 0; }
  if (out.status2 === 'blind') { out.status2 = null; out.status2Turns = 0; }
  delete v.glideAim; v.charged = false; v.lockOn = false; v.counter = 0;
  delete v.lantern; delete v.lanternUntil; delete v.parasite;
  delete v.phantomTick; delete v.mirage; delete v.edgeUntil; delete v.charge;
  if (formOf(out).ability === 'phantomVeil') v.phantoms = 1; // 離場就散去，再上場時重新帶 1 個
  sd.active = to;
  s.needSwitch[side] = false;
  const inc = sd.team[to];
  if(inc.materials?.includes('huan3'))sd.vol[inc.uid].phantoms=2;
  ev.push({ t: 'switch', side, index: to, form: inc.form, hp: inc.hp, max: battleMaxHp(s, side, inc), energy: sd.vol[inc.uid].energy, status: inc.status, convergenceLoss: sd.vol[inc.uid].convergenceLoss, ever: burnEver(inc, sd.vol[inc.uid]), essence: essenceOf(s, side, inc), phantoms: sd.vol[inc.uid].phantoms });
  if (side === 1) syncGodHandHp(s, ev);
  ev.push({ t: 'msg', text: side === 0 && !s.pvp ? `上吧，${formOf(sd.team[to]).name}！` : `${sd.name}派出了 ${formOf(sd.team[to]).name}！` });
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
    if (s.sides[side].vol[m.uid].sacrificed) return;
    delete s.sides[side].vol[m.uid].claimed;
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
  const amt = healingAmount(s, side, m, item === 'potion' ? Math.floor(mx / 2) : mx, ev);
  m.hp += amt;
  if (item === 'superpotion') clearAll(m);
  if (isActive) {
    ev.push({ t: 'heal', side, amount: amt, hp: m.hp });
    if (item === 'superpotion') { ev.push({ t: 'status', side, status: null }); ev.push({ t: 'status2', side, status: null }); }
  }
  ev.push({ t: 'item', side, target, text: `${name} 回復了 ${amt} HP${item === 'superpotion' ? '，異常也治好了' : ''}`, from, hp: m.hp, max: mx });
  ev.push({ t: 'msg', text: `${name} 回復了 ${amt} HP。` });
}

/** 兩個異常欄與默旭隨機異常共用同一份免疫判定。聖焰走專屬流程。 */
export function statusImmune(s: BattleState, m: Mon, st: StatusId) {
  return m.form===ORIGIN || isGodHand(m) || hasAb(s, m, 'waterbarrier') || elemImmune(m, st)
    || (st === 'freeze' && hasAb(s, m, 'colossal'))
    || (st === 'burn' && (hasAb(s, m, 'undyingFlame') || hasAb(s, m, 'waterveil') || hasAb(s, m, 'toxinGel')))
    || (st === 'bleed' && hasAb(s, m, 'undying'));
}

// 首層 1%，之後每層加 1.8 個百分點。舊存檔沒有層數時視為首層。
const MAX_POISON = 10;
const MAX_POISON_TURNS = 5;
// 新中毒才套用淨化鈴；層數和剩餘回合各自封頂。
export function addPoison(m: Mon, second: boolean, previous?: number) {
  m.poisonStacks = previous ? Math.min(MAX_POISON, (m.poisonStacks ?? 1) + 1) : 1;
  const initial = STATUS_TURNS.poison!;
  m[second ? 'status2Turns' : 'statusTurns'] = previous ? Math.min(MAX_POISON_TURNS, previous + 1)
    : held(m, 'cleansebell') ? Math.ceil(initial / 2) : initial;
}

export function poisonDamage(max: number, stacks = 1, burst = false) {
  const layers = Math.min(MAX_POISON, Math.max(1, stacks));
  const rate = burst ? 30 * layers : 10 + 18 * (layers - 1);
  return Math.max(1, Math.floor(max * rate / 1000));
}

// 毒傷與毒爆都先扣召喚盾、普通盾，再扣生命。青銅壁壘仍會在破盾時反擊。
function dealPoison(s: BattleState, side: SideId, ev: BEvent[], burst = false) {
  return applyPoisonDamage(s, side, poisonDamage(battleMaxHp(s, side), active(s, side).poisonStacks, burst), ev);
}

export function applyPoisonDamage(s: BattleState, side: SideId, damage: number, ev: BEvent[]) {
  const m = active(s, side), v = volOf(s, side);
  const remaining = absorbSummonShield(s, m, damage, ev);
  const absorbed = collapsed(m) ? 0 : Math.min(v.shield, remaining);
  v.shield -= absorbed;
  const amount = Math.min(m.hp, remaining - absorbed);
  m.hp -= amount;
  const shieldBroken = absorbed > 0 && v.shield === 0;
  ev.push({ t: 'dmg', side, amount, hp: m.hp, shield: v.shield, eff: 1, crit: false, shieldBroken });
  if (absorbed) ev.push({ t: 'msg', text: `護盾擋下了 ${absorbed} 點傷害！` });
  if (shieldBroken) bronzeCounter(s, side, ev);
  return amount;
}

/** 灼傷傷害倍率：不滅之火 +50%、引火每層 +50%、永燃 +100%、燎原 +100%，全部相加 */
export function burnScale(s: BattleState, side: SideId, wild = true) {
  const b = volOf(s, side).burn;
  return (active(s,side===0?1:0).materials?.includes('yan3')?2:1)*(1 + (b?.flame ? .5 : 0) + (b?.up ?? 0) * .5 + (b?.ever ? 1 : 0) + (wild && bn(s, side === 0 ? 1 : 0, 'x_wildfire') ? 1 : 0));
}
/** 永燃還在：灼傷解除後 burn 紀錄可能留著，要一起看異常 */
export const burnEver = (m: Mon, v: Volatile) => !!v.burn?.ever && hasSt(m, 'burn');
const burnDamage = (s: BattleState, side: SideId, wild = true) =>
  Math.max(1, Math.floor(battleMaxHp(s, side) * burnScale(s, side, wild) / 16));

/** 焰赫羅引爆灼傷：照目前的灼傷傷害立即觸發，不消耗剩餘回合。引爆者的不滅之火也會接手這道灼傷。 */
export function flareBurn(s: BattleState, side: SideId, times: number, ev: BEvent[]) {
  const foe: SideId = side === 0 ? 1 : 0, m = active(s, foe);
  if (!hasSt(m, 'burn') || hasGodHandBurn(m)) return;
  if (hasAb(s, active(s, side), 'undyingFlame')) (volOf(s, foe).burn ??= {}).flame = true;
  for (let i = 0; i < times && m.hp > 0; i++) {
    const left = absorbSummonShield(s, m, burnDamage(s, foe), ev);
    m.hp = Math.max(0, m.hp - left);
    ev.push({ t: 'dmg', side: foe, amount: left, hp: m.hp, eff: 1, crit: false, shield: volOf(s, foe).shield });
    ev.push({ t: 'msg', text: `${nameOf(s, foe)} 受到灼傷的傷害！` });
  }
}

/** 電荷放電：最大生命 12% 的傷害（護盾可擋）並麻痺 2 回合。神之手事件的生命是撐回合用的，不受影響 */
export function discharge(s: BattleState, side: SideId, ev: BEvent[]) {
  const m = active(s, side), v = volOf(s, side);
  delete v.charge;
  if (m.hp <= 0 || m.form === GODHAND_EVENT) return;
  ev.push({ t: 'charge', side, value: 0, burst: true }, { t: 'msg', text: `${nameOf(s, side)} 身上的電荷放電了！` });
  applyPoisonDamage(s, side, Math.max(1, Math.floor(battleMaxHp(s, side) * .12)), ev);
  if (m.hp <= 0) return;
  // 對手這回合已經出手的話多給 1 回合，確實影響兩次出手。原本就更久的麻痺不會縮短
  const turns = 2 + (v.actedTurn === s.turn ? 1 : 0), key = () => (m.status2 === 'para' ? 'status2Turns' : 'statusTurns');
  if (hasSt(m, 'para')) m[key()] = Math.max(m[key()] ?? 0, turns);
  else if (m.status ? applyStatus2(s, side, 'para', ev) : applyStatus(s, side, 'para', ev)) m[key()] = turns;
}

/** 電荷滿幾層會放電：共振電場裡只要 2 層 */
export const chargeCap = (s: BattleState, side: SideId) => s.zones?.resonance && s.zones.resonance.owner !== side ? 2 : 3;
function addCharge(s: BattleState, side: SideId, n: number, ev: BEvent[]) {
  const m = active(s, side), v = volOf(s, side);
  if (m.hp <= 0 || m.form === GODHAND_EVENT || imprint(s,side,'para',ev)) return;
  v.charge = (v.charge ?? 0) + n;
  if (v.charge >= chargeCap(s, side)) discharge(s, side, ev);
  else ev.push({ t: 'charge', side, value: v.charge }, { t: 'msg', text: `${nameOf(s, side)} 帶上了電荷！（${v.charge} 層）` });
}

/** 天樞落雷：電流跳到對手一隻後備夥伴，最少留 1 HP。統領者之戰的「後備」其實也在場上，不適用 */
function arcToBench(s: BattleState, side: SideId, ev: BEvent[]) {
  const bench = s.final ? [] : s.sides[side].team.filter((m) => m !== active(s, side) && m.hp > 1);
  if (!bench.length) return;
  const m = bench[int(s.rng, 0, bench.length - 1)], d = Math.min(m.hp - 1, Math.max(1, Math.floor(battleMaxHp(s, side, m) * .08)));
  m.hp -= d;
  ev.push({ t: 'msg', text: `電流跳到後備的 ${formOf(m).name}，造成 ${d} 點傷害！` });
}

export const PHANTOMS = 3;
export function setPhantoms(s: BattleState, side: SideId, n: number, ev: BEvent[]) {
  const v = volOf(s, side), next = Math.max(0, Math.min(PHANTOMS, n));
  if (next === v.phantoms) return;
  v.phantoms = next;
  ev.push({ t: 'phantom', side, value: next, mirage: v.mirage ?? 0 });
}

/** 幻影替身：現在能不能替本體擋下攻擊。大招只有在幻境裡才擋得住 */
export const phantomReady = (s: BattleState, side: SideId, ult = false) =>
  (hasAb(s, active(s, side), 'phantomVeil') || active(s,side).materials?.includes('huan3')===true) && (volOf(s, side).phantoms ?? 0) > 0 && (!ult || !!volOf(s, side).mirage);

/** 幻影替本體擋下一次攻擊並反擊。神之手事件的生命是撐回合用的，不反擊 */
function phantomDodge(s: BattleState, side: SideId, ev: BEvent[]) {
  const foe: SideId = side === 0 ? 1 : 0, v = volOf(s, side), target = active(s, foe);
  ev.push({ t: 'dodge', side });
  setPhantoms(s, side, v.phantoms! - 1, ev);
  ev.push({ t: 'msg', text: `${nameOf(s, side)} 的幻影擋下了攻擊！（還剩 ${v.phantoms} 個）` });
  if (target.hp <= 0 || target.form === GODHAND_EVENT) return;
  ev.push({ t: 'msg', text: '幻影反擊！' });
  applyPoisonDamage(s, foe, Math.max(1, Math.floor(battleMaxHp(s, foe) * (v.doubleCounter?2:1) * ((v.edgeUntil ?? -1) >= s.turn ? .12 : .06))), ev);
  delete v.doubleCounter;
}

/** 寄生芽刺：新寄生 3 回合，再次寄生延長 1 回合，最多 5。擋得住異常狀態的對手也不會被寄生 */
function implant(s: BattleState, side: SideId, ev: BEvent[]) {
  const m = active(s, side), v = volOf(s, side);
  if(imprint(s,side,'parasite',ev)||isGodHand(m) || hasAb(s, m, 'waterbarrier')) return;
  v.parasite = v.parasite ? Math.min(5, v.parasite + 1) : 3;
  ev.push({ t: 'msg', text: `${nameOf(s, side)} 被寄生了！（剩 ${v.parasite} 回合）` });
}

/** 荊花綻放：把所有生命精華化為固定傷害，全滿時再降防 2 階 */
function releaseEssence(s: BattleState, side: SideId, foe: SideId, ev: BEvent[], use: Extract<BEvent,{t:"use"}>) {
  const e = essenceOf(s, side, active(s, side)), target = active(s, foe);
  if (!e?.value || target.form === GODHAND_EVENT) return;
  // 播放時精華已經歸零，在命中事件記住實際消耗比例。
  use.essenceRatio = e.value / e.max;
  volOf(s, side).essence = 0;
  showEssence(s, side, ev);
  if (target.hp <= 0) return;
  ev.push({ t: 'msg', text: `生命精華化為 ${e.value} 點傷害！` });
  applyPoisonDamage(s, foe, e.value, ev);
  if (e.value >= e.max && target.hp > 0) changeStat(s, foe, 'def', -2, ev);
}

/** 低於一半生命時，冥淵凝視讓所有吸血回復提高 */
const sipBoost = (s: BattleState, side: SideId, m: Mon) => hasAb(s, m, 'netherGaze') && m.hp * 2 < battleMaxHp(s, side, m) ? 1.3 : 1;

// 依對手最大生命吸血：護盾先扣，只回復實際扣到的生命。神之手事件的生命是撐回合用的，不能被吸。
function sipLife(s: BattleState, side: SideId, percent: number, source: string, ev: BEvent[]) {
  const foe: SideId = side === 0 ? 1 : 0, me = active(s, side), target = active(s, foe);
  if (!percent || me.hp <= 0 || target.hp <= 0 || target.form === GODHAND_EVENT) return;
  ev.push({ t: 'msg', text: `${source}！` });
  const lost = applyPoisonDamage(s, foe, Math.max(1, Math.floor(battleMaxHp(s, foe) * percent / 100)), ev);
  const amount = healingAmount(s, side, me, Math.floor(lost * sipBoost(s, side, me)), ev);
  if (amount <= 0) return;
  me.hp += amount;
  ev.push({ t: 'heal', side, amount, hp: me.hp }, { t: 'msg', text: `${formOf(me).name} 吸取了 ${amount} HP！` });
}

/** 對手的攻擊落空：冥淵凝視每回合一次，引魂燈每次都吸 */
function sipOnMiss(s: BattleState, side: SideId, ev: BEvent[]) {
  const v = volOf(s, side);
  if (hasAb(s, active(s, side), 'netherGaze') && v.sipTurn !== s.turn) {
    v.sipTurn = s.turn;
    sipLife(s, side, 8, '冥淵凝視', ev);
  }
  if ((v.lanternUntil ?? -1) >= s.turn) sipLife(s, side, 5, '引魂燈', ev);
}

function bronzeCounter(s: BattleState, side: SideId, ev: BEvent[]) {
  const v = volOf(s, side);
  if (!v.bronze) return;
  delete v.bronze;
  const att = side === 0 ? 1 : 0;
  if (active(s, att).hp > 0) dealDamage(s, att, Math.floor(battleMaxHp(s, side) * .2), 1, false, 'ice', ev);
}

function frostEnergy(s: BattleState, side: SideId, ev: BEvent[]) {
  const v = volOf(s,side);
  if (!hasAb(s,active(s,side),'frostErosion') || v.energy >= MAX_ENERGY) return;
  v.energy++;
  ev.push({t:'energy',side,value:v.energy}, {t:'msg',text:'寒氣侵蝕・能量 +1！'});
}

// 寒氣不佔異常欄。已有其他異常時，滿層冰凍使用第二欄，不覆蓋原狀態。
/** 寒氣滿幾層會冰凍：對手是寒氣侵蝕的夥伴時只要 4 層 */
export const chillCap = (s: BattleState, side: SideId) => hasAb(s, active(s, side === 0 ? 1 : 0), 'frostErosion') ? 4 : 5;
export function addChill(s: BattleState, side: SideId, ev: BEvent[], amount = 1) {
  const m = active(s, side);
  if(imprint(s,side,'freeze',ev))return;
  if (m.hp <= 0 || hasSt(m, 'freeze') || statusImmune(s, m, 'freeze')) return;
  const layers = (m.chill ?? 0) + amount;
  if (layers >= chillCap(s, side)) {
    if (!m.status) applyStatus(s, side, 'freeze', ev);
    else if (!m.status2) applyStatus2(s, side, 'freeze', ev);
    else {
      delete m.chill;
      m.frostLock = true;
      ev.push({ t: 'msg', text: `${nameOf(s, side)} 冰凍了！` });
    }
  } else m.chill = layers;
}

export function applyStatus(s: BattleState, side: SideId, st: StatusId, ev: BEvent[], ability?: AbilityId): boolean {
  const m = active(s, side);
  if(imprint(s,side,st,ev))return false;
  const stacking = st === 'poison' && hasSt(m, st);
  if ((m.status && !stacking) || m.hp <= 0) return false;
  if (statusImmune(s, m, st)) {
    if (isGodHand(m)) ev.push({ t: 'msg', text: '神之手不受任何異常狀態影響。' });
    else if (hasAb(s, m, 'waterbarrier')) ev.push({ t: 'msg', text: `${nameOf(s, side)} 的水之結界擋下了異常狀態！` });
    return false;
  }
  if (stacking) {
    const second = m.status2 === st;
    const key = second ? 'status2Turns' : 'statusTurns';
    addPoison(m, second, m[key] ?? STATUS_TURNS.poison);
    ev.push({ t: second ? 'status2' : 'status', side, status: st, ability });
    ev.push({ t: 'msg', text: `${nameOf(s, side)} 中毒 ×${m.poisonStacks}（剩 ${m[key]} 回合）` });
    return true;
  }
  if (st==='glitch') {
    if (collapsed(m) || hasSt(m,'glitch')) return false;
    delete volOf(s,side).strongGlitch;
    delete volOf(s,side).virusUntil;
  }
  m.status = st;
  m.statusTurns = STATUS_TURNS[st] ?? 0;
  if (st === 'burn') delete volOf(s, side).burn;
  if (st === 'poison') addPoison(m, false);
  else if (held(m, 'cleansebell')) m.statusTurns = Math.max(1, Math.ceil(m.statusTurns / 2));
  if (st === 'freeze') delete m.chill;
  ev.push({ t: 'status', side, status: st, ability });
  ev.push({ t: 'msg', text: `${nameOf(s, side)} ${STATUS_NAME[st]}了！` });
  return true;
}

export const MAX_STAT_STAGE = 5;

export function changeStat(s: BattleState, side: SideId, key: StatKey, delta: number, ev: BEvent[]) {
  if(delta<0 && active(s,side).form===ORIGIN)return;
  if (key === 'spd' && delta < 0 && s.zones?.skySea?.owner === side) return;
  const v = volOf(s, side), before = v.stages[key];
  v.stages[key] = Math.max(-4, Math.min(MAX_STAT_STAGE, before + delta));
  const real = v.stages[key] - before;
  const label = { atk: '攻擊', def: '防禦', spd: '速度' }[key];
  if (!real) { ev.push({ t: 'msg', text: `${nameOf(s, side)} 的${label}已經無法再改變了。` }); return; }
  ev.push({ t: 'stat', side, key, delta: real });
  ev.push({ t: 'msg', text: `${nameOf(s, side)} 的${label}${real > 0 ? (real > 1 ? '大幅提高' : '提高') : '下降'}了！` });
}

export function previewCombo(s: BattleState, side: SideId, sk: Skill, target = active(s, side === 0 ? 1 : 0)) {
  if (active(s,side).form===ORIGIN || !sk.power || !SKILLS[sk.id] || sk.id.startsWith('gh_') || sk.id.startsWith('moxu_') || sk.id === 'oracle_tide') return;
  const me = active(s, side), foe = side === 0 ? 1 : 0;
  const other=s.sides[foe].vol[target.uid];
  const p=plan(me.form, volOf(s, side), other, sk, s.turn,
    me.hp / battleMaxHp(s, side), target.hp / battleMaxHp(s, foe, target),
    !!s.final?.summonShield && target === s.sides[1].team[0], passivesOff(s,me));
  const wet=(other.wetUntil ?? -1)>=s.turn && !target.status && !target.status2 &&
    !statusImmune(s, target, 'freeze');
  if (!p.follow && me.form === 'sky_thunder_dragon' && sk.elem === 'elec' &&
      !passivesOff(s,me) && s.field?.id === 'storm') {
    p.follow = .25; p.cue = 'bolt';
  }
  return planReaction(p,sk,target,wet,s.field?.id==='aurora' || !!s.zones?.superaurora, (other.plantedUntil ?? -1) >= s.turn);
}

// 命中後才結算。多段攻擊只累積一次，追擊與反擊不會再觸發連招。
function finishCombo(s: BattleState, side: SideId, sk: Skill, p: ComboPlan, damage: number, ev: BEvent[]) {
  const foe = side === 0 ? 1 : 0, v = volOf(s, side), w = volOf(s, foe);
  const me = active(s, side), target = active(s, foe), mx = battleMaxHp(s, side);
  if (p.spendWet) delete w.wetUntil;
  if (sk.id === 'watergun' && target.hp && !imprint(s,foe,'wet',ev) && !isGodHand(target) && !hasAb(s, target, 'waterbarrier')) {
    if ((w.wetUntil ?? 0) < s.turn) ev.push({ t: 'msg', text: `${nameOf(s, foe)}・潮濕！` });
    w.wetUntil = s.turn + 2;
  }
  if (sk.elem === 'grass' && target.hp && !isGodHand(target) && !hasAb(s,target,'waterbarrier')) {
    w.plantedUntil=s.turn+2;
  }
  if (p.reaction==='sprout') {
    delete w.plantedUntil;
    v.sprouts=3;
  }
  if (p.reaction==='overload' && target.hp) {
    w.energy=Math.max(0,w.energy-2);
    ev.push({t:'energy',side:foe,value:w.energy});
  }
  if (p.reaction==='ignite') {
    if (target.hp && hasSt(target, 'poison')) dealPoison(s, foe, ev, true);
    clearSt(foe,target,'poison',ev);
  }
  if (p.reaction==='shatter') clearSt(foe,target,'freeze',ev);
  if (p.reaction==='spread' && !s.final) {
    // 後備不送出場上狀態事件，避免前排血條顯示錯誤的灼傷回合。
    const reserve=s.sides[foe].team.find(m=>m!==target && m.hp>0 && !m.status && !m.status2 &&
      !statusImmune(s, m, 'burn'));
    if(reserve){
      delete s.sides[foe].vol[reserve.uid].burn; reserve.status='burn'; reserve.statusTurns=held(reserve,'cleansebell') ? 1 : 2;
      ev.push({t:'msg',text:'火勢蔓延到一隻後備夥伴！'});
    }
  }
  if (p.react) ev.push({ t: 'msg', text: p.react });
  const c = v.chain ??= { hits: 0, marks: 0 };
  c.hits++; c.last = sk.id; c.basic = isBasicAttack(sk.id); c.marks = p.marks;
  c.hurt = false; c.focus = p.reward === 'focus';
  if (p.reward) c.readyAt = s.turn + 2;
  if (p.reward || p.follow || p.risk || p.cue === 'drop' || p.cue === 'heat' || p.cue === 'bloom')
    ev.push({ t: 'msg', text: `${nameOf(s, side)}・連招！` });
  if (!me.hp) return;
  if (p.reward === 'counter') v.riposte = { turn: s.turn + 1, rate: .3 };
  if ((p.reward === 'refund' || (sk.id === 'bubble' && p.spendWet)) && v.energy < MAX_ENERGY) {
    v.energy++; ev.push({ t: 'energy', side, value: v.energy });
  }
  if (p.reward === 'rush') changeStat(s, side, 'spd', 1, ev);
  if (p.steal && target.hp && w.stages[p.steal] > 0) {
    changeStat(s, foe, p.steal, -1, ev); changeStat(s, side, p.steal, 1, ev);
  }
  if (p.ward) {
    v.shield = Math.max(v.shield, Math.ceil(mx * p.ward));
    ev.push({ t: 'shield', side, amount: v.shield });
  }
  if (p.drain && damage) {
    const amount = healingAmount(s, side, me, Math.floor(damage * p.drain), ev);
    if (amount > 0) { me.hp += amount; ev.push({ t: 'heal', side, amount, hp: me.hp }); }
  }
  if (p.reward === 'echo' && damage && target.hp)
    w.echoHit = { turn: s.turn + 1, amount: Math.max(1, Math.floor(damage * .3)) };
  if (p.follow && damage && target.hp) {
    if (me.form === 'sky_thunder_dragon' && p.follow === .25) ev.push({t:'msg',text:'雷鳴・落雷追擊！'});
    ev.push({ t: 'strike', side, skill: sk.id, cue: p.cue });
    dealDamage(s, foe, Math.max(1, Math.floor(damage * p.follow)), 1, false, sk.elem, ev);
  }
  if (p.risk && me.hp) {
    const amount = Math.min(me.hp - 1, Math.ceil(mx * .05));
    me.hp -= amount;
    if (amount) ev.push({ t: 'dmg', side, amount, hp: me.hp, eff: 1, crit: false, shield: v.shield, uncredited: true });
  }
}

function reactToHit(s: BattleState, side: SideId, damage: number, ev: BEvent[]) {
  const foe = side === 0 ? 1 : 0, w = volOf(s, foe), target = active(s, foe), me = active(s, side);
  if (collapsed(target)) return;
  if (damage && combos[target.form]?.[0] === 'hurt') (w.chain ??= { hits: 0, marks: 0 }).hurt = true;
  if (damage && w.riposte?.turn === s.turn && me.hp && target.hp) {
    const amount = Math.max(1, Math.floor(damage * w.riposte.rate));
    if (target.form==='oracle' && w.riposte.omen && !passivesOff(s,target) && (w.omenMarks?.length ?? 0)<3) {
      lightMark(w,foe,'harden',ev);
      ev.push({t:'msg',text:'先知・預判成功，額外點亮一印！'});
    }
    delete w.riposte;
    ev.push({ t: 'msg', text: `${nameOf(s, foe)}・反擊！` });
    dealDamage(s, side, amount, 1, false, null, ev);
  }
}

// 先完成雙方的行動判定、能量消耗與隨機威力，再同時鎖定對撞。
// 兩道攻擊都落地後才套用吹飛等大招附效，避免後備代替原施術者出招。
function clashScore(s:BattleState, side:SideId, sk:Skill) {
  const foe = side===0 ? 1 : 0, me=active(s,side), tg=active(s,foe);
  const ux=(sk as Ult).ux ?? {};
  const stats=battleStats(s,side), def=battleStats(s,foe).def * effectiveStage(active(s,foe),volOf(s,foe).stages.def);
  const atk=ux.hpAtk ? stats.hp*ux.hpAtk : stats.atk;
  const multi=sk.fx?.multi;
  const eff=ux.forceEff ?? battleEffectiveness(me.form,sk.elem,formOf(tg).elems);
  const hits=multi ? (multi[0]+multi[1])/2 : 1;
  return effPower(s,side,foe,sk,tg,1)*hits*eff*atk*effectiveStage(active(s,side),volOf(s,side).stages.atk)/Math.max(1,def);
}

export function tryClash(s:BattleState, actions:[Action,Action], order:SideId[], ev:BEvent[]) {
  const slots:number[]=[];
  for (const side of [0,1] as const) {
    const a=godHandLockedAction(s,side,actions[side]), m=active(s,side), v=volOf(s,side);
    if (!m.hp || v.stopTurn===s.turn || a.type!=='skill' ||
        !(a.slot===-3 || (s.final && side===1 && a.slot===-2)) ||
        !canAfford(s,side,a.slot) || skillFor(m,a.slot,s).power<=0) return false;
    slots.push(a.slot);
  }
  const start=ev.length;
  const prepare=(side:SideId)=>{
    volOf(s,side).actedTurn=s.turn;
    if (slots[side]===-2) ev.push({t:'ultcall',name:skillFor(active(s,side),-2,s).name});
    const cast=castSkill(s,side,slots[side],ev,undefined,false,true);
    const first=cast.next();
    return {cast,sk:first.done ? undefined : first.value};
  };
  const pair=[prepare(0),prepare(1)];
  const a=pair[0].sk,b=pair[1].sk;
  const rates=[100,100];
  if (a && b) {
    const x=clashScore(s,0,a), y=clashScore(s,1,b);
    const edge=Math.round(25*(x-y)/Math.max(1,x+y));
    rates[0]=75+edge; rates[1]=75-edge;
    const card=(side:SideId,sk:Skill):ClashCast=>({
      form:active(s,side).form,mutant:active(s,side).mutant,name:sk.name,rate:rates[side],
      color:(sk as Ult).color ?? (sk.elem ? ELEM[sk.elem].color : '#ffeeb2'),
    });
    ev.splice(start,0,{t:'clash',casts:[card(0,a),card(1,b)]});
  }
  for (const side of order) pair[side].cast.next(rates[side]);
  for (const side of order) pair[side].cast.next(100);
  if (a && b) ev.push({t:'clashEnd'});
  return true;
}

function useSkill(s: BattleState, side: SideId, slot: number, ev: BEvent[], replacement?: number, intercept = false) {
  castSkill(s,side,slot,ev,replacement,intercept,false).next();
}

// 只從四格能實際施放的其他攻擊中抽選。能量、冷卻、封鎖和被偷走的欄位都沿用原規則。
function glitchMove(s:BattleState, side:SideId, slot:number, chosen:Skill) {
  const m=active(s,side);
  if (slot<0 || slot>=4 || chosen===STRUGGLE || volOf(s,side).godHandBasicLock || !hasSt(m,'glitch')) return;
  const choices=battleSkills(s,m).slice(0,4).flatMap((id,i)=>{
    if (!id || id===chosen.id || !canAfford(s,side,i)) return [];
    const move=skillFor(m,i,s);
    return move.power>0 && !gelSpecialIds.has(id) && id!=='oracle_tide' && id!==MOXU_ASCENDED_ULT ? [move] : [];
  });
  const v=volOf(s,side);
  const rate=(v.virusUntil??-1)>=s.turn?.6:v.strongGlitch?.5:.3;
  if (choices.length && chance(s.rng,rate+((v.glitchBoost??-1)>=s.turn?.2:0))) return choices[int(s.rng,0,choices.length-1)];
}

function recordGlitch(s:BattleState, side:SideId, ev:BEvent[]) {
  const m=active(s,side), v=volOf(s,side);
  const n=v.glitchHits=(v.glitchHits ?? 0)+1;
  ev.push({t:'msg',text:`錯亂自擊 ${n}/3`});
  const other=side===0?1:0, observer=active(s,other);
  if (observer.hp>0 && hasAb(s,observer,'malware')) {
    const w=volOf(s,other);
    if (w.energy<MAX_ENERGY) ev.push({t:'energy',side:other,value:++w.energy});
    if (n===3) changeStat(s,other,'atk',2,ev);
  }
  if (n<3) return;
  const duration=v.virusUntil == null ? 1 : 2;
  delete v.virusUntil;
  v.glitchHits=0;
  v.collapseUntil=s.turn+duration;
  const second=m.status2==='glitch';
  if (second) { m.status2='collapse'; m.status2Turns=duration; }
  else { m.status='collapse'; m.statusTurns=duration; }
  ev.push({t:second?'status2':'status',side,status:'collapse'},
    {t:'msg',text:duration===2?'終焉病毒！資料崩解持續 2 回合。':'資料崩解！被動與加成失效至下回合結束。'});
}

// 以戰鬥回合計時，換到後排也會到期。戰鬥結束不帶回冒險。
export function expireCollapse(s:BattleState,ev:BEvent[],force=false) {
  for (const side of [0,1] as const) {
    const sd=s.sides[side];
    sd.team.forEach((m,index)=>{
      const v=sd.vol[m.uid];
      if (!collapsed(m)) return;
      const remaining=(v?.collapseUntil ?? 0)-s.turn;
      if (!force && !s.over && remaining>0) {
        if (m.status==='collapse') m.statusTurns=remaining;
        else m.status2Turns=remaining;
        return;
      }
      if (v) delete v.collapseUntil;
      const out:BEvent[]=[];
      clearSt(side,m,'collapse',out);
      if (index===sd.active) ev.push(...out);
      else if(side===1 && index===s.final?.ally) for(const e of out)ev.push({...e,slot:index});
    });
  }
}

function* castSkill(s:BattleState, side:SideId, slot:number, ev:BEvent[], replacement:number|undefined,
    intercept:boolean, paired:boolean):Generator<Skill | undefined,void,number> {
  const me = active(s, side), v = volOf(s, side);
  let foe: SideId = side === 0 ? 1 : 0;
  const myName = nameOf(s, side);

  // 速度排序已完成。換人、道具和等待不耗掉本次登場的首招加速。
  if (hasAb(s, me, 'firststrike')) v.firstStrikeUsed = true;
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
    ev.push({ t: 'msg', text: `${myName} 被凍住了，無法行動！` });
    if (me.deepFrost) delete me.deepFrost;
    else clearSt(side, me, 'freeze', ev);
    return;
  }
  if (hasSt(me, 'para') && chance(s.rng, 0.25)) { ev.push({ t: 'msg', text: `${myName} 全身麻痺，無法行動！` }); return; }

  if (slot === WILL) { passForest(s, side, ev); return; }
  if (slot === MOXU_TRANSFORM_SLOT) {
    if (!canAfford(s, side, slot)) return;
    const before = battleMaxHp(s, side);
    v.moxuBaseSkills = [...me.skills];
    me.form = MOXU_ASCENDED;
    me.skills = MOXU_ASCENDED_SKILLS.filter((id) => id !== MOXU_ASCENDED_ULT);
    if (me.moxuGift) me.skills.push(MOXU_EXCHANGE);
    me.ult = 0;
    const max = battleMaxHp(s, side);
    rescaleHp(me, before, max);
    ev.push({ t: 'ult', side, value: 0 }, { t: 'moxuTransform', side, hp: me.hp, max });
    return;
  }

  if (slot === -3 && (me.form===ORIGIN || gelSpecial.has(me.form))) {
    const reason = gelUltBlock(s,side);
    if (reason) { ev.push({t:'msg', text:reason}); return; }
  }
  let sk = skillFor(me, slot, s);
  // 選招之後對手剛好解除灼傷：引火落空但不扣能量
  if (sk.id === 'yan_2' && !hasSt(active(s, foe), 'burn')) { ev.push({ t: 'msg', text: '對手沒有灼傷，引火沒有生效。' }); return; }
  if (!canAfford(s, side, slot)) sk = STRUGGLE;
  if (sk.id === 'gh_pull' && s.skillThefts?.[me.uid]?.target === active(s, foe).uid) {
    ev.push({ t: 'msg', text: '這隻對手的招式已經被神之手偷走了。' });
    return;
  }
  if (sk.id === 'gh_pull' && !godHandStealableSlots(s, active(s, foe)).length) {
    ev.push({ t: 'msg', text: '對手沒有可偷的招式。' });
    return;
  }
  const swapped = glitchMove(s,side,slot,sk);
  if (swapped) sk=swapped;
  const backfire = !!swapped || (!!v.seedTurns && (sk.power > 0 || sk.id === 'gh_toss') && chance(s.rng, .5));
  if (backfire) {
    foe = side;
    ev.push({t:'msg', text:swapped ? `資料錯亂！技能變成了 ${sk.name}！` : '源種錯亂！攻擊轉向自己。'});
  }
  const isUlt = slot === -3 && sk !== STRUGGLE, ux: UltFx = isUlt ? (sk as Ult).ux : {}, ultNotes: BEvent[] = [];
  const spentMarks = ux.omenBurst ? v.omenMarks?.length ?? 0 : 0;
  if (isUlt) {
    if ((me.form===ORIGIN || gelSpecial.has(me.form))) {
      v.gelLoss = (v.gelLoss ?? 0) + gelLimitCost(s,side);
      v.gelCasts = (v.gelCasts ?? 0) + 1;
      const max = battleMaxHp(s,side);
      me.hp = Math.min(me.hp,max);
      ultNotes.push({t:'gelLimit',side,hp:me.hp,max});
    }
    me.ult = 0; ev.push({ t: 'ult', side, value: 0 });
    ev.push({ t: 'ultcall', name: sk.name, who: formOf(me).name, color: (sk as Ult).color, skill: sk.id });
    sk = prepUlt(s, side, foe, sk, ux, ultNotes);
  }
  if (intercept && !backfire && sk.id === 'pursue') {
    sk = { ...sk, power: sk.power * 2 };
    ev.push({ t: 'msg', text: '追獵・攔截換人！' });
  }
  if (!isUlt && sk.power && SKILLS[sk.id] && sk.id !== 'bell_repeat' && !sk.id.startsWith('gh_')) v.lastAttack = sk.id;
  if (sk.id === 'oracle_tide') {
    v.omenMarks = [];
    ev.push({ t: 'omen', side, marks: [] });
  }
  if (side === 0 && !s.pvp) {
    if (sk.power > 0) s.lastStrike = { uid: me.uid, skill: sk.id };
    else delete s.lastStrike;
    if (pattern(s) === 'mainframe_leviathan' && !sk.power) delete s.echoScan;
  }
  const combo = !backfire && !isUlt && sk !== STRUGGLE ? previewCombo(s, side, sk) : undefined;
  if (sk.id === 'bing_volley') v.volleyReady = s.turn + 2;
  if(!isUlt && v.marks?.collapse && sk!==STRUGGLE)delete v.marks.collapse;
  v.energy -= sk.cost;
  if (sk.cost > 0) gainRelic(s, foe, 'red_pupil');
  ev.push({ t: 'energy', side, value: v.energy });
  if (sk !== STRUGGLE) { me.style ??= { atk: 0, guard: 0 }; if (sk.power > 0) me.style.atk++; else me.style.guard++; }
  const use: Extract<BEvent, { t: 'use' }> = { t: 'use', side, skill: sk.id, ...(backfire && {backfire:true}) };
  ev.push(use);
  if (sk.id !== 'oracle_tide' && !MOXU_ASCENDED_SKILLS.includes(sk.id)) ev.push({ t: 'msg', text: `${myName} 使用了 ${sk.name}！` });
  ev.push(...ultNotes);
  if((me.form===ORIGIN||sk.id.startsWith('gift_'))&&originCast(s,side,sk.id,ev))return;
  if (isUlt && gelSpecialIds.has(sk.id)) ev.push({t:"ultImpact", side, skill:sk.id, hit:0});

  if(!swapped&&v.nausea&&(sk.power>0||sk.id==='gh_toss'||isUlt||slot===LOST||slot===CLAIM)&&chance(s.rng,.2)){
    if(slot===LOST)s.lostReady=s.turn+6;
    if(slot===CLAIM){s.claimReady=s.turn+10;s.claims=(s.claims??0)+1;}
    ev.push({t:'msg',text:'噁心發作，攻擊失效！'});return;
  }
  if (sk.id==='xin_special') {
    const target=active(s,foe), w=volOf(s,foe);
    if (hasSt(target,'glitch') || (target.status ? applyStatus2(s,foe,'glitch',ev) : applyStatus(s,foe,'glitch',ev))) {
      if (target.status2==='glitch') target.status2Turns=5;
      else target.statusTurns=5;
      w.virusUntil=s.turn+2+(w.actedTurn===s.turn?1:0);
    }
    return;
  }
  if (sk.id === 'hu_special') {
    discharge(s, foe, ev);
    s.zones ??= {}; s.zones.resonance = { owner: side, turns: 3 };
    ev.push({ t: 'zone', id: 'resonance', owner: side, turns: 3 });
    ev.push({ t: 'msg', text: `展開了「${ZONES_INFO.resonance.name}」！（3 回合）` });
    return;
  }
  if (sk.id === 'huan_special') {
    v.mirage = 3;
    setPhantoms(s, side, PHANTOMS, ev);
    ev.push({ t: 'phantom', side, value: v.phantoms!, mirage: 3 });
    ev.push({ t: 'msg', text: `${myName} 展開了幻境！（3 回合）` });
    return;
  }
  if (sk.id === 'ya_special') {
    // 先展開場地，這次的治療也算在提升 30% 之內。重複施放只刷新回合
    const previousOwner = s.zones?.verdant?.owner;
    s.zones ??= {}; s.zones.verdant = { owner: side, turns: 4, uid: me.uid };
    ev.push({ t: 'zone', id: 'verdant', owner: side, turns: 4 });
    if (previousOwner != null && previousOwner !== side) syncEssence(s, previousOwner, ev);
    syncEssence(s, side, ev);
    const amt = healingAmount(s, side, me, Math.floor(battleMaxHp(s, side, me) * .3), ev);
    if (amt > 0) { me.hp += amt; ev.push({ t: 'heal', side, amount: amt, hp: me.hp }); }
    ev.push({ t: 'msg', text: `展開了「${ZONES_INFO.verdant.name}」！（4 回合）` });
    return;
  }
  if (sk.id === 'yan_2') {
    flareBurn(s, side, 1, ev);
    const b = volOf(s, foe).burn ??= {};
    if (active(s, foe).hp > 0 && (b.up ?? 0) < 2) {
      b.up = (b.up ?? 0) + 1;
      ev.push({ t: 'msg', text: `${nameOf(s, foe)} 的灼傷傷害增加了！（+${b.up * 50}%）` });
    }
    return;
  }
  if (sk.id === 'yan_special') {
    const target = active(s, foe), b = volOf(s, foe).burn ??= {}, second = target.status2 === 'burn';
    b.flame = b.ever = true;
    target[second ? 'status2Turns' : 'statusTurns'] = GHOSTFIRE;
    ev.push({ t: second ? 'status2' : 'status', side: foe, status: 'burn', ever: true });
    ev.push({ t: 'msg', text: `${nameOf(s, foe)} 的灼傷化為永燃！` });
    return;
  }
  if (sk.id === 'you_special') {
    const target = active(s, foe), acted = volOf(s, foe).actedTurn === s.turn ? 1 : 0;
    if (hasSt(target, 'blind') || (target.status ? applyStatus2(s, foe, 'blind', ev) : applyStatus(s, foe, 'blind', ev))) {
      // 對手這回合已經出手的話多給 1 回合，確實影響三次出手
      const key = target.status2 === 'blind' ? 'status2Turns' : 'statusTurns';
      target[key] = Math.max(target[key] ?? 0, 3 + acted);
    }
    v.lantern = 3;
    v.lanternUntil = s.turn + 2 + acted;
    return;
  }
  if (sk.id === 'mi_brew') {
    for (let i = 0; i < 3; i++) {
      if (me.status && !hasSt(me,'poison')) applyStatus2(s,side,'poison',ev);
      else applyStatus(s,side,'poison',ev);
    }
  }
  if (sk.id === 'mi_release') {
    const stacks = Math.min(10, me.poisonStacks ?? 1);
    clearSt(side,me,'poison',ev);
    const damage = Math.max(1, Math.floor(battleMaxHp(s,foe) * stacks / 20));
    const lost = applyPoisonDamage(s,foe,damage,ev);
    const amount = me.hp > 0 && lost > 0 ? healingAmount(s,side,me,lost, ev) : 0;
    if (amount > 0) {
      me.hp += amount;
      ev.push({ t:'heal', side, amount, hp:me.hp });
    }
    return;
  }
  if (sk.id === 'bing_zero') {
    const target = active(s,foe), frozen = hasSt(target,'freeze');
    if (!imprint(s,foe,'freeze',ev) && !isGodHand(target) && !hasAb(s,target,'waterbarrier') && !hasAb(s,target,'colossal')) {
      if (!frozen) {
        if (elemImmune(target,'freeze')) {
          delete target.chill;
          target.frostLock = true;
          ev.push({t:'msg',text:`${nameOf(s,foe)} 冰凍了！`});
        } else addChill(s,foe,ev,5);
        frostEnergy(s,side,ev);
      }
      target.deepFrost = true;
    } else ev.push({t:'msg',text:'冰凍無效！'});
    changeStat(s,foe,'def',-2,ev);
    v.shield = Math.max(v.shield, Math.floor(battleMaxHp(s,side)*.2));
    ev.push({t:'shield',side,amount:v.shield});
    return;
  }
  if (sk.id === 'bing_glide') v.glideAim = true;
  if (sk.id === 'ps_root') { drainRoot(s,side,foe,ev); if(swapped) recordGlitch(s,side,ev); return; }
  if (sk.id === 'ps_grow') { v.growing = 4; return; }
  if (backfire && sk.id === 'gh_toss') {
    dealDamage(s, side, GODHAND_HIT_DAMAGE * int(s.rng,1,GODHAND_HIT_MAX), 1, false, 'holy', ev, undefined, true); if(swapped) recordGlitch(s,side,ev); return;
  }
  if(sk.id.startsWith('soul_')||sk.id==='ult_soul_taker'){
    castSoul(s,side,sk.id,ev,backfire);if(swapped) recordGlitch(s,side,ev);return;
  }
  if (sk.id === MOXU_EXCHANGE) {
    // 只移轉當下數值，護盾、狀態與大招蓄力留在原位。交換不觸發傷害或治療效果。
    const other = active(s, foe), otherVol = volOf(s, foe);
    [me.hp, other.hp] = [Math.min(other.hp, battleMaxHp(s, side)), Math.min(me.hp, battleMaxHp(s, foe))];
    [v.energy, otherVol.energy] = [Math.min(MAX_ENERGY, otherVol.energy), Math.min(MAX_ENERGY, v.energy)];
    ev.push({ t: 'exchange', side, hp: me.hp, energy: v.energy },
      { t: 'exchange', side: foe, hp: other.hp, energy: otherVol.energy });
    return;
  }
  if (sk.id.startsWith('gh_')) { godHandSkill(s, side, sk.id, ev); return; }
  const fx = sk.fx ?? {};
  if (fx.energy) { v.energy = Math.min(MAX_ENERGY, v.energy + fx.energy); ev.push({ t: 'energy', side, value: v.energy }); }

  // 變化技
  if (sk.power === 0) {
    if (fx.pivot) { pivot(s, side, sk, replacement, ev); return; }
    const enemy = volOf(s, foe);
    switch (sk.id) {
      case 'bell_mute': if(active(s,foe).form!==ORIGIN)enemy.mutedTurn = s.turn + 1; break;
      case 'bell_wall': v.bronze = true; break;
      case 'cloud_dew': restoreSeaHp(s, side, ev, (15 + 5 * cloudLayers(s, side)) / 100); break;
      case 'cloud_reverse':
        for (const k of ['atk', 'def', 'spd'] as const) {
          const drop = v.stages[k];
          if (drop < 0) { changeStat(s, side, k, -drop, ev); changeStat(s, foe, k, drop, ev); }
        }
        break;
      case 'bone_bind': if(active(s,foe).form!==ORIGIN)enemy.bindUntil = s.turn + 2; break;
      case 'bone_offer': {
        const amount = Math.min(me.hp - 1, Math.floor(battleMaxHp(s, side) * .2));
        me.hp -= amount;
        ev.push({ t: 'dmg', side, uncredited: true, amount, hp: me.hp, eff: 1, crit: false, shield: v.shield });
        break;
      }
      case 'gaze_fear':
        changeStat(s, foe, 'atk', -1, ev); changeStat(s, foe, 'def', -1, ev); break;
      case 'gaze_peek': v.peekTurn = s.turn + 1; break;
      case 'time_back':
        v.relic! -= 2;
        restoreSeaHp(s, side, ev, 0, s.hpLog?.at(-2)?.[me.uid] ?? me.hp); break;
      case 'time_stop': v.relic! -= 3; if(active(s,foe).form!==ORIGIN)enemy.stopTurn = s.turn + 1; break;
    }
    if (me.form === 'oracle' && sk.id === 'harden' && !passivesOff(s,me)) {
      v.riposte = { turn: s.turn, rate: .35, omen: true }; use.cue = 'guard';
    }
    const cleanse = fx.cleanse || (sk.id === 'cloud_reverse' && cloudLayers(s, side) === 3);
    if (cleanse) { delete me.chill; delete v.wetUntil; delete v.plantedUntil; }
    if (cleanse && (me.status || me.status2)) {
      clearAll(me); ev.push({ t: 'status', side, status: null }); ev.push({ t: 'status2', side, status: null });
      ev.push({ t: 'msg', text: `${myName} 的異常狀態治好了！` });
    }
    if (fx.heal) {
      const mx = battleMaxHp(s, side, me), amt = healingAmount(s, side, me, Math.floor(mx * fx.heal), ev);
      me.hp += amt; ev.push({ t: 'heal', side, amount: amt, hp: me.hp });
      ev.push({ t: 'msg', text: amt > 0 ? `${myName} 回復了 ${amt} HP！` : `${myName} 的 HP 已經是滿的。` });
    }
    if (fx.selfSleep && !isGodHand(me)) {
      me.status = 'sleep'; v.sleepTurns = fx.selfSleep;
      ev.push({ t: 'status', side, status: 'sleep' });
      ev.push({ t: 'msg', text: `${myName} 睡著了！（${fx.selfSleep} 回合）` });
      changeStat(s, side, 'def', 1, ev);
    }
    if (fx.shield) {
      const wall = sk.id === 'bell_wall' && hasAb(s, me, 'bellEcho');
      const shield = Math.floor(battleMaxHp(s, side, me) * (wall ? (25 + 3 * (v.relic ?? 0)) / 100 : fx.shield));
      v.shield = wall ? Math.max(v.shield, shield) : shield;
      ev.push({ t: 'shield', side, amount: v.shield });
      ev.push({ t: 'msg', text: `${myName} 被護盾包圍了！` });
    }
    if (fx.charge) { v.charged = true; ev.push({ t: 'msg', text: `${myName} 正在蓄力！下一次攻擊威力加倍！` }); }
    if (fx.lockOn) { v.lockOn = true; ev.push({ t: 'msg', text: `${myName} 鎖定了目標！下一次攻擊必定命中要害！` }); }
    if (fx.counter) { v.counter = fx.counter + 0.2 * bn(s, side, 'x_riposte'); ev.push({ t: 'msg', text: `${myName} 擺出了反擊的架勢！` }); }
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
    if (isUlt && !gelSpecialIds.has(sk.id)) { afterUlt(s, side, foe, sk, ux, ev); return; }
    if (fx.status || (fx.stat && !fx.stat.self)) {
      if (!chance(s.rng, hitChance(s, side, sk))) { ev.push({ t: 'miss', side }); ev.push({ t: 'msg', text: '但是沒有命中！' }); return; }
      let any = false;
      if (fx.status) any = applyStatus(s, foe, fx.status.id, ev) || any;
      if (fx.stat && !fx.stat.self) { changeStat(s, foe, fx.stat.key, fx.stat.delta, ev); any = true; }
      if (!any) ev.push({ t: 'msg', text: '但是沒有效果……' });
    }
    return;
  }

  const retained = paired ? yield (backfire ? undefined : sk) : 100;
  // 攻擊技
  const sight = !collapsed(me) && (v.sightUntil ?? 0) >= s.turn;
  const glide = !collapsed(me) && !!v.glideAim;
  delete v.glideAim;
  const sure = sk.id==='og_snap'||glide || paired || backfire || (intercept && sk.id === 'pursue') || lureAim(s, side, sk) || sk.id === 'gaze_ray' || sk.id === GODHAND_COMPANION_BASIC || sk.id === 'luresnap' || sk.id === MOXU_ASCENDED_ULT || (!collapsed(me) && v.lockOn) || isUlt || sight || (s.final?.celestial === 'moon' && side === 0 && sk.elem === 'dark'); // 大招必定命中、不會被閃開；玄月沉海時我方暗屬性必中
  const wild = !sure && hasSt(me, 'blind') ? BLIND.dmg : 1;
  if (!sure && !chance(s.rng, hitChance(s, side, sk))) {
    ev.push({ t: 'miss', side }); ev.push({ t: 'msg', text: `${myName} 的攻擊沒有命中！` });
    v.charged = false;
    sipOnMiss(s, foe, ev);
    if (fx.selfKO && me.hp > 0) selfKO(s, side, ev);
    return;
  }
  // 星空領域：這回合對手的攻擊無效
  const sz = s.zones?.starry;
  if (!swapped && sz && sz.owner === foe && sz.nullTurn === s.turn) {
    ev.push({ t: 'msg', text: '星空吞沒了這次攻擊！' });
    v.charged = false; v.lockOn = false; return;
  }
  // 鏡像：這一擊反射回自己
  const mv = volOf(s, foe);
  if (!backfire && !collapsed(active(s,foe)) && mv.mirror) {
    mv.mirror = false;
    const r = calcDamage(s, side, foe, sk, 0, ux);
    r.dmg = Math.floor(r.dmg * wild);
    ev.push({ t: 'msg', text: `${nameOf(s, foe)} 的鏡像把攻擊反射回去了！` });
    dealDamage(s, side, r.dmg, 1, false, sk.elem, ev);
    v.charged = false; v.lockOn = false; return;
  }
  if (sk.id!=='og_snap' && !glide && !backfire && phantomReady(s, foe, isUlt || slot === -2 || sk.id === MOXU_ASCENDED_ULT) && sk.id !== 'gaze_ray' && sk.id !== GODHAND_COMPANION_BASIC) {
    phantomDodge(s, foe, ev);
    v.charged = false; v.lockOn = false;
    if (fx.selfKO && me.hp > 0) selfKO(s, side, ev);
    return;
  }
  // 蝶后花冠舞：幻影閃避（大招打不掉）
  if (sk.id!=='og_snap' && !glide && !backfire && !collapsed(active(s,foe)) && (mv.evade ?? 0) > 0 && !isUlt && sk.id !== 'gaze_ray' && sk.id !== GODHAND_COMPANION_BASIC) {
    mv.evade!--;
    ev.push({ t: 'dodge', side: foe }); ev.push({ t: 'msg', text: `${nameOf(s, foe)} 化成花瓣散開，閃過了攻擊！（還剩 ${mv.evade} 次）` });
    v.charged = false; v.lockOn = false; return;
  }
  // 蓄水：水屬性攻擊改為回復
  const tgt = active(s, foe);
  if (!swapped && sk.elem === 'water' && hasAb(s, tgt, 'waterabsorb')) {
    const mx = battleMaxHp(s, foe, tgt), amt = healingAmount(s, foe, tgt, Math.floor(mx / 4), ev);
    tgt.hp += amt;
    ev.push({ t: 'heal', side: foe, amount: amt, hp: tgt.hp, ability: 'waterabsorb' });
    ev.push({ t: 'msg', text: `${nameOf(s, foe)} 的蓄水吸收了攻擊${amt > 0 ? `，回復 ${amt} HP！` : '！'}` });
    v.charged = false; v.lockOn = false;
    return;
  }
  // 閃避：被麻痺、冰凍、睡著時沒辦法閃
  if (!sure && !collapsed(tgt) && !hasSt(tgt, 'freeze') && !['para', 'sleep'].includes(tgt.status ?? '') && chance(s.rng, dodgeRate(formOf(tgt)) + (mv.marks?.blind?.25:0) + (mv.peekTurn === s.turn ? .3 : 0) + (held(tgt, 'ripplecloak') ? 0.08 : 0))) {
    ev.push({ t: 'dodge', side: foe }); ev.push({ t: 'msg', text: `${nameOf(s, foe)} 靈巧地閃開了！` });
    v.charged = false; v.lockOn = false;
    if (fx.selfKO) selfKO(s, side, ev);
    return;
  }
  if (ux.vsShield && !collapsed(tgt) && volOf(s, foe).shield > 0) {
    ev.push({ t: 'ultCue', side, skill: sk.id });
    delete volOf(s, foe).bronze; volOf(s, foe).shield = 0; ev.push({ t: 'shield', side: foe, amount: 0 });
    ev.push({ t: 'msg', text: `${nameOf(s, foe)} 的護盾被貫穿了！` });
  }
  if (!side && !backfire) {
    const boss = pattern(s);
    if (boss === 'lavadragon' && (sk.elem === 'water' || sk.elem === 'ice')) {
      s.heat = Math.max(-1,(s.heat ?? (s.turn-1)%3)-2);
      ev.push({t:'msg', text:'冷卻熔岩・壓力下降！'});
    }
    if (!s.broken && boss === 'frostking') {
      const heavy = sk.elem === 'fire' || fx.multi || (sk.id === 'cloud_dive' && v.relic);
      s.crystalHits = (s.crystalHits ?? 0) + (heavy ? 2 : 1);
      if (s.crystalHits >= 2) {
        s.broken = true; ev.push({ t:'msg', text:'冰晶擊碎・解除冰封危機！' });
      }
    }
    if (!s.broken && boss === 'vine_antler_deer' && (sk.elem === 'fire' || isBasicAttack(sk.id))) {
      s.broken = true; ev.push({ t: 'msg', text: '藤蔓被斬斷了！' });
    }
  }
  if (combo?.cue) use.cue = combo.cue;
  if (combo?.focused) ev.push({ t: 'msg', text: `${myName}・蓄勢！` });
  const chained = !!fx.chain && chainMatches(tgt, fx.chain.id);
  if (chained) ev.push({ t: 'msg', text: `趁對手${STATUS_NAME[fx.chain!.id]}，威力提升了！` });
  else if (fx.vsStatus && tgt.status) ev.push({ t: 'msg', text: '趁虛而入，威力提升了！' });
  if (!collapsed(me) && v.charged && sk.id !== 'oracle_tide' && !MOXU_ASCENDED_SKILLS.includes(sk.id)) ev.push({ t: 'msg', text: '釋放蓄積的力量！' });
  let hits = fx.multi ? int(s.rng, fx.multi[0], fx.multi[1]) + bn(s, side, 'x_chain') : 1;
  if (!fx.multi && isBasicAttack(sk.id) && bn(s, side, 'x_echo') && chance(s.rng, 0.4)) { hits = 2; ev.push({ t: 'msg', text: '回音！普攻再打了一次！' }); }
  if (sk.id === 'cloud_dive') { hits += v.relic ?? 0; v.relic = 0; }
  const erosion = !backfire && sk.id!=='gift_bing' && hasAb(s,me,'frostErosion');
  const dissolve = sk.id === 'mi_melt' && hasSt(tgt,'poison');
  const wasFrozen = hasSt(tgt,'freeze'), wasGlitched=hasSt(tgt,'glitch'), wasBlind=hasSt(tgt,'blind'), wasBurn=hasSt(tgt,'burn'), wasPara=hasSt(tgt,'para'), wasSeeded=!!volOf(s,foe).parasite || volOf(s,foe).seededBy===side;
  const oldShield=mv.shield;
  if(sk.id==='ult_origin' && oldShield){mv.shield=0;ev.push({t:'shield',side:foe,amount:0});}
  let total = 0, landed = 0, bonus = false;
  for (let h = 0; h < hits; h++) {
    const target = active(s, foe);
    if (target.hp <= 0 || (!paired && me.hp <= 0)) break;
    // 立方星系：每一擊隨機一種屬性，打中弱點再加成
    const hsk = ux.rainbow ? { ...sk, elem: STANDARD_ELEMS[int(s.rng, 0, STANDARD_ELEMS.length - 1)] } : sk;
    const r = calcDamage(s, side, foe, hsk, h, ux, combo?.power ?? 1);
    r.dmg = Math.floor(r.dmg * wild);
    if (retained < 100 && r.dmg > 0) r.dmg = Math.max(1, Math.floor(r.dmg * retained / 100));
    if (ux.rainbow && r.eff >= 2) r.dmg = Math.floor(r.dmg * ux.rainbow);
    landed++;
    if (r.crit || r.eff >= 2) bonus = true;
    if (isUlt) {
      const colored = (ux.rainbow || ux.autoElem) && hsk.elem;
      ev.push({ t: 'ultImpact', side, skill: sk.id, hit: h, ...(colored && { elem: colored, boosted: r.eff >= 2 }) });
    }
    // 連擊時先播放本次攻擊，再顯示格擋和扣血。
    if (!isUlt && h > 0 && (fx.multi || sk.id === 'cloud_dive')) ev.push({ t: 'strike', side, skill: sk.id, ...(backfire && {backfire:true}) });
    // 格擋：這一下傷害減少 40%
    if (!sight && !collapsed(target) && !hasSt(target, 'freeze') && !hasSt(target, 'sleep') && chance(s.rng, blockRate(formOf(target)))) {
      r.dmg = Math.max(1, Math.floor(r.dmg * 0.6));
      ev.push({ t: 'block', side: foe });
      if (sk.id !== 'oracle_tide' && !MOXU_ASCENDED_SKILLS.includes(sk.id)) ev.push({ t: 'msg', text: `${nameOf(s, foe)} 擋下了一部分傷害！` });
    }
    if (backfire && (isUlt || slot === -2 || sk.id === MOXU_ASCENDED_ULT)) r.dmg = Math.max(1, Math.floor(r.dmg / 2));
    const real = dealDamage(s, foe, r.dmg, r.eff, r.crit, hsk.elem, ev, backfire ? undefined : hsk, backfire);
    if ((hsk.elem === 'ice' && !['gift_bing','og_bing'].includes(sk.id)) || erosion) addChill(s, foe, ev, Number(hsk.elem === 'ice') + Number(erosion));
    recordOracleHit(s, foe, sk.id, ev);
    gainRelic(s, foe, 'verdigris_bell');
    total += real;
    if (!backfire) {
      if (hasAb(s, target, 'hardshell')) volOf(s, foe).shellUsed = true;
      afterHitAbilities(s, side, foe, real, ev);
    }
    // 反擊架勢：把傷害反彈回去
    const fv = volOf(s, foe);
    if (!backfire && !collapsed(target) && fv.counter && real > 0 && me.hp > 0) {
      const back = absorbSummonShield(s, me, Math.max(1, Math.floor(real * fv.counter)), ev);
      me.hp = Math.max(0, me.hp - back);
      ev.push({ t: 'dmg', side, amount: back, hp: me.hp, eff: 1, crit: false, shield: v.shield, reflected: true });
      ev.push({ t: 'msg', text: `${nameOf(s, foe)} 反彈了 ${back} 點傷害！` });
    }
    // 每一擊各判定一次異常／能力下降
    if (ux.perHit && active(s, foe).hp > 0) {
      if (fx.status && fx.status.id !== 'freeze' && chance(s.rng, statusChance(s, fx.status.id, fx.status.chance, side))) applyStatus(s, foe, fx.status.id, ev);
      if (fx.stat && !fx.stat.self && chance(s.rng, fx.stat.chance ?? 1)) changeStat(s, foe, fx.stat.key, fx.stat.delta, ev);
    }
  }
  // 大招能量：命中 +8～12（暴擊、效果絕佳再 +5），被打依傷害比例 +，至少 +5
  if(landed && !backfire && (me.form===ORIGIN||sk.id.startsWith('gift_')))originHit(s,side,foe,sk.id,total,oldShield,ev);
  const followUp = sk.id === 'ult_hour_dragon' && v.relic === 5;
  if (landed > 0) {
    if (sk.id.startsWith('ps_') || sk.id === 'ult_pusen') forestHit(s,foe,sk,ev);
    if (sk.id === 'bell_hit') gainRelic(s, side, 'verdigris_bell');
    if (sk.id === 'time_cut') gainRelic(s, side, 'hour_dragon');
    if (sk.id === 'bone_bite' && applyStatus(s, foe, 'burn', ev)) active(s, foe).statusTurns = GHOSTFIRE;
    if (sk.id === 'time_future' && total > 0) (mv.futureHits ??= []).push({ turn: s.turn + 1, amount: total });
    if (sk.id === 'ult_verdigris_bell' && v.relic === 5) addChill(s, foe, ev, 5);
    if (isUlt && ['verdigris_bell', 'hour_dragon', 'red_pupil'].includes(me.form)) v.relic = 0;
    if (spentMarks >= 2 && active(s, foe).hp > 0) changeStat(s, foe, 'spd', -1, ev);
    if (spentMarks >= 3 && me.hp > 1) {
      const amount = Math.min(me.hp - 1, Math.floor(battleMaxHp(s, side) / 2));
      me.hp -= amount;
      ev.push({ t: 'dmg', side, uncredited: true, amount, hp: me.hp, eff: 1, crit: false, shield: v.shield });
    }
    if (!backfire) reactToHit(s, side, total, ev);
    if (combo) finishCombo(s, side, sk, combo, total, ev);
    if (side === 0 && pattern(s) === 'mainframe_leviathan') s.echoScan = sk.id;
    if (!backfire && bn(s, side, 'x_follow') && !v.assistUsed && isBasicAttack(sk.id)) {
      const helper = s.sides[side].team.find(m => m !== me && m.hp > 0);
      if (helper && active(s, foe).hp > 0 && me.hp > 0) {
        v.assistUsed = true;
        ev.push({ t: 'msg', text: `${formOf(helper).name} 回應呼喚，發動追擊！` });
        ev.push({ t: 'strike', side, skill: sk.id });
        total += dealDamage(s, foe, Math.max(1, Math.floor(battleStats(s, side, helper).atk * 0.2)), 1, false, null, ev);
      }
    }
    if (landed >= 3 && bn(s, side, 'x_refill') && v.energy < MAX_ENERGY) {
      v.energy++;
      ev.push({ t: 'energy', side, value: v.energy });
    }
    if (bn(s, side, 'x_ember') && hasSt(active(s, foe), 'burn') && total > 0 && me.hp > 0) {
      const recovered = healingAmount(s, side, me, Math.floor(total * 0.15), ev);
      me.hp += recovered;
      if (recovered) ev.push({ t: 'heal', side, amount: recovered, hp: me.hp });
    }
    if (!isUlt) gainUlt(s, side, int(s.rng, ULT_GAUGE.hitMin, ULT_GAUGE.hitMax) + (bonus ? ULT_GAUGE.bonus : 0), ev);
    const fm = active(s, foe);
    if (total > 0) gainUlt(s, foe, Math.max(ULT_GAUGE.hurtMin, (total / battleMaxHp(s, foe, fm)) * ULT_GAUGE.hurtRate), ev);
    // 棘刺甲（攜帶道具）：把受到傷害的 10% 反彈給攻擊者
    if (!backfire && held(fm, 'thornshell') && total > 0 && me.hp > 0) {
      const back = absorbSummonShield(s, me, Math.max(1, Math.floor(total * 0.1)), ev);
      me.hp = Math.max(0, me.hp - back);
      ev.push({ t: 'dmg', side, amount: back, hp: me.hp, eff: 1, crit: false, shield: v.shield, reflected: true });
      ev.push({ t: 'msg', text: `${nameOf(s, foe)} 的棘刺甲反彈了 ${back} 點傷害！` });
    }
    // 熔鱗：直接攻擊的一方會灼傷並受到反傷
    const av = volOf(s, foe);
    if (!backfire && !collapsed(fm) && (av.auraUntil ?? 0) >= s.turn && total > 0 && me.hp > 0) {
      const back = absorbSummonShield(s, me, Math.max(1, Math.floor(total * (av.auraReflect ?? 0.25))), ev);
      me.hp = Math.max(0, me.hp - back);
      ev.push({ t: 'dmg', side, amount: back, hp: me.hp, eff: 1, crit: false, shield: v.shield });
      ev.push({ t: 'msg', text: `熔鱗燙傷了 ${myName}！` });
      if (me.hp > 0) applyStatus(s, side, 'burn', ev);
    }
  }
  v.charged = false; v.lockOn = false; v.relay = undefined;
  if (hits > 1) ev.push({ t: 'msg', text: `擊中了 ${landed} 次！` });
  const drain = ((sk.id === 'mi_sap' && hasSt(me,'poison') ? .8 : (sk.id === 'you_3' && wasBlind) || (sk.id === 'ya_2' && wasSeeded) ? 1 : fx.drain ?? 0) + (held(me, 'leechcoral') ? 0.15 : 0)) * sipBoost(s, side, me);
  if (drain && total > 0 && me.hp > 0) {
    const before = v.essence ?? 0;
    const amt = healingAmount(s, side, me, Math.floor(total * drain), ev);
    if (amt > 0 || (v.essence ?? 0) > before) use.transferred = true;
    if (amt > 0) { me.hp += amt; ev.push({ t: 'heal', side, amount: amt, hp: me.hp }); ev.push({ t: 'msg', text: `${myName} 吸取了 ${amt} HP！` }); }
  }
  if (fx.recoil && total > 0 && me.hp > 0) {
    const d = absorbSummonShield(s, me, Math.max(1, Math.floor(total * fx.recoil)), ev);
    me.hp = Math.max(0, me.hp - d);
    ev.push({ t: 'dmg', side, uncredited: true, amount: d, hp: me.hp, eff: 1, crit: false, shield: v.shield });
    ev.push({ t: 'msg', text: `${myName} 也受到了反作用力的傷害！` });
  }
  if (sk.id==='xin_2' && !backfire && landed && collapsed(tgt) && me.hp>0) {
    const amount=healingAmount(s,side,me,Math.floor(battleMaxHp(s,side)*.15), ev);
    if (amount>0) { me.hp+=amount; ev.push({t:'heal',side,amount,hp:me.hp}); }
  }
  if (fx.steal && total > 0 && !backfire) {
    const fv = volOf(s, foe), n = Math.min((sk.id==='xin_2' && hasSt(tgt,'glitch')) || (sk.id==='hu_2' && wasPara) ? 2 : fx.steal, fv.energy);
    if (n > 0) {
      use.transferred = true;
      fv.energy -= n; v.energy = Math.min(MAX_ENERGY, v.energy + n);
      if (sk.id === 'gaze_drain' && hasAb(s, me, 'abyssGaze') && v.gazeStealTurn !== s.turn) {
        v.gazeStealTurn = s.turn;
        gainRelic(s, side, 'red_pupil');
      }
      ev.push({ t: 'energy', side: foe, value: fv.energy }); ev.push({ t: 'energy', side, value: v.energy });
      ev.push({ t: 'msg', text: `${myName} 偷走了 ${n} 點能量！` });
    }
  }
  if (sk.id === MOXU_ASCENDED_ULT && landed > 0) weakenByConvergence(s, foe, ev);
  if (sk.id === MOXU_ULT.id && landed > 0) ultStatuses(s, ev, foe);
  if (active(s, foe).hp > 0) {
    if (held(me, 'venomspine') && total > 0 && chance(s.rng, 0.2)) applyStatus(s, foe, 'poison', ev);
    if (bn(s, side, 'x_ignite') && total > 0 && chance(s.rng, 0.15 * bn(s, side, 'x_ignite'))) applyStatus(s, foe, 'burn', ev);
    if (combo?.reaction==='conduct' && landed>0) {
      const base=fx.status?.id==='para' ? fx.status.chance : 0;
      if (chance(s.rng,Math.min(1,base+.2))) applyStatus(s,foe,'para',ev);
      else if (fx.status && fx.status.id!=='para' && chance(s.rng,statusChance(s,fx.status.id,fx.status.chance,side))) applyStatus(s,foe,fx.status.id,ev);
    } else {
      const wetBonus = combo?.reaction === 'chill' ? .2 : 0;
      const frost = fx.status?.id === 'freeze' ? fx.status.chance : 0;
      if (landed && frost === 1) addChill(s, foe, ev, 5);
      else if (landed && (frost || wetBonus) && chance(s.rng, Math.min(1, statusChance(s, 'freeze', frost, side) + wetBonus))) {
        addChill(s, foe, ev);
      }
      if (!ux.perHit && fx.status && fx.status.id !== 'freeze' && chance(s.rng, statusChance(s, fx.status.id, fx.status.chance, side))) {
        applyStatus(s, foe, fx.status.id, ev);
      }
    }
    if (!ux.perHit && fx.stat && !fx.stat.self && ((combo?.spendWet && sk.id === 'bubble') || chance(s.rng, fx.stat.chance ?? 1))) changeStat(s, foe, fx.stat.key, fx.stat.delta, ev);
  }
  if (fx.stat?.self && me.hp > 0) changeStat(s, side, fx.stat.key, fx.stat.delta, ev);
  if (!backfire && landed && me.hp > 0) {
    if (tgt.hp>0 && !collapsed(tgt)) {
      const key=tgt.status2==='glitch'?'status2Turns':'statusTurns';
      if (sk.id==='xin_1' && wasGlitched && hasSt(tgt,'glitch')) {
        tgt[key]=Math.min(5,(tgt[key] ?? 3)+1);
      }
      if (sk.id === 'you_1' && wasBlind) {
        const blindKey = tgt.status2 === 'blind' ? 'status2Turns' : 'statusTurns';
        tgt[blindKey] = Math.max(tgt[blindKey] ?? 0, Math.min(5, (tgt[blindKey] ?? 3) + 1));
      }
      const burnKey = tgt.status2 === 'burn' ? 'status2Turns' : 'statusTurns';
      if (wasBurn && hasAb(s, me, 'undyingFlame') && (tgt[burnKey] ?? 0) > 0 && !hasGodHandBurn(tgt) && chance(s.rng, .3)) {
        tgt[burnKey]!++;
        ev.push({ t: 'msg', text: `${nameOf(s, foe)} 的灼傷延長了 1 回合！` });
      }
      if (hasAb(s,me,'malware') && !hasSt(tgt,'glitch') && chance(s.rng,.3)) {
        applyStatus(s,foe,'glitch',ev,'malware');
      }
    }
    if (sk.id === 'yan_3' && wasBurn) flareBurn(s, side, 2, ev);
    if (sk.id === 'ya_1' && tgt.hp > 0 && chance(s.rng, .6)) implant(s, foe, ev);
    if (sk.id === 'ya_3') releaseEssence(s, side, foe, ev, use);
    if (sk.id === 'hu_3' && wasPara) arcToBench(s, foe, ev);
    if (sk.elem === 'elec' && hasAb(s, me, 'chargeChain') && battleEffectiveness(me.form, sk.elem, formOf(tgt).elems) > 0)
      addCharge(s, foe, sk.id === 'hu_1' && chance(s.rng, .7) ? 2 : 1, ev);
    if (sk.id === 'huan_3') setPhantoms(s, side, 0, ev);
    if (sk.id === 'huan_1' && v.phantoms! < PHANTOMS && hasAb(s, me, 'phantomVeil') && chance(s.rng, .3)) {
      setPhantoms(s, side, v.phantoms! + 1, ev);
      ev.push({ t: 'msg', text: `${myName} 分出了 1 個幻影！` });
    }
    // 對手這回合已經出手的話多給 1 回合，確實影響兩次出手
    if (sk.id === 'huan_2' && hasAb(s, me, 'phantomVeil')) v.edgeUntil = s.turn + 1 + (volOf(s, foe).actedTurn === s.turn ? 1 : 0);
    if (dissolve && tgt.hp > 0) changeStat(s,foe,'def',-1,ev);
    if (sk.id === 'you_2' && wasBlind && tgt.hp > 0) changeStat(s,foe,'atk',-1,ev);
    if (tgt.hp > 0 && hasAb(s,me,'toxinGel') && hasSt(me,'poison') && chance(s.rng, (me.poisonStacks ?? 1) * .15)) {
      applyStatus(s,foe,'poison',ev);
    }
    if (erosion && !wasFrozen && hasSt(tgt,'freeze')) frostEnergy(s,side,ev);
    if (sk.id === 'spark_bank') {
      const excess = Math.max(0, v.energy + 2 - MAX_ENERGY);
      v.energy = Math.min(MAX_ENERGY, v.energy + 2);
      ev.push({ t: 'energy', side, value: v.energy });
      const shield = Math.floor(battleMaxHp(s, side) * excess / 10);
      if (shield > v.shield) {
        v.shield = shield;
        ev.push({ t: 'shield', side, amount: shield }, { t: 'msg', text: '蓄電衝擊・溢能護盾！' });
      }
    }
    if (fx.pivot === 'attack') pivot(s, side, sk, replacement, ev);
  }
  if (paired) yield undefined;
  if (isUlt && active(s,side)===me) afterUlt(s, side, foe, sk, ux, ev, retained);
  if (followUp && me.hp > 0 && active(s, foe).hp > 0 && !s.over) useSkill(s, side, 0, ev);
  if (swapped && landed) recordGlitch(s,side,ev);
  if (fx.selfKO && me.hp > 0) selfKO(s, side, ev);
}

function selfKO(s: BattleState, side: SideId, ev: BEvent[]) {
  const me = active(s, side);
  const d = me.hp; me.hp = 0;
  ev.push({ t: 'dmg', side, uncredited: true, amount: d, hp: 0, eff: 1, crit: false, shield: 0 });
  ev.push({ t: 'msg', text: `${nameOf(s, side)} 耗盡了所有力量！` });
}

/** 致盲：命中率減半，但沒打空的那一擊傷害 ×1.3。必定命中的招式兩邊都不算。 */
export const BLIND = { acc: .5, dmg: 1.3 };

function lureAim(s: BattleState, side: SideId, sk: Skill) {
  return sk.power > 0 && hasAb(s, active(s, side), 'lure') && hasSt(active(s, side === 0 ? 1 : 0), 'para');
}

/** 命中率：致盲減半、濃霧 ×0.8（暗屬性不受濃霧影響） */
export function hitChance(s: BattleState, side: SideId, sk: Skill): number {
  if (sk.power && !collapsed(active(s,side)) && volOf(s,side).glideAim) return 1;
  if (lureAim(s, side, sk)) return 1;
  if (sk.id === 'ps_root' || sk.id === 'gaze_ray' || sk.id === GODHAND_COMPANION_BASIC || sk.id === MOXU_ASCENDED_ULT) return 1;
  let acc = sk.acc / 100;
  if (hasSt(active(s, side), 'blind')) acc *= BLIND.acc;
  if (s.field?.id === 'fog' && sk.elem !== 'dark') acc *= 0.8;
  if (s.field?.id === 'abyss' && sk.elem !== 'dark' && sk.power > 0) acc *= 0.85;
  return acc;
}

/** 場地會讓某些異常更容易發生 */
function statusChance(s: BattleState, id: StatusId, p: number, side?: SideId): number {
  // 統領者吸收日月：全日灼傷機率加倍、全月額外寒氣機率加倍
  if (side === 1 && s.final?.celestial === 'sun' && id === 'burn') p = Math.min(1, p * 2);
  if (side === 1 && s.final?.celestial === 'moon' && id === 'freeze') p = Math.min(1, p * 2);
  if (s.field?.id === 'aurora' && id === 'freeze') return Math.min(1, p * 2);
  if (s.field?.id === 'grid' && id === 'glitch') return Math.min(1, p * 2);
  return p;
}

/** 技能在目前狀況下的實際威力（條件加成、蓄力、場地） */
export function effPower(s: BattleState, side: SideId, foe: SideId, sk: Skill, target = active(s, foe), boost = previewCombo(s, side, sk, target)?.power ?? 1): number {
  const me = active(s, side), fx = sk.fx ?? {};
  let p = sk.id === GODHAND_COMPANION_BASIC ? me.hp / 10 : sk.power;
  if (collapsed(me)) return s.field?.id === 'tide' && sk.elem === 'fire' ? p * .5 : p;
  if (sk.id==='xin_3') {
    if (collapsed(target)) p=210;
    else if (hasSt(target,'glitch')) p=140+20*Math.min(2,s.sides[foe].vol[target.uid]?.glitchHits ?? 0);
  }
  if (sk.id === 'mi_melt' && hasSt(target,'poison')) p = 135;
  if (sk.id === 'huan_3') p *= 1 + .25 * (volOf(s, side).phantoms ?? 0);
  if (sk.id === 'bing_pierce' && hasSt(target,'freeze')) p = 170;
  const relic = volOf(s, side).relic ?? 0;
  if (sk.id === 'ult_verdigris_bell') p *= 1 + .2 * relic;
  if (sk.id === 'ult_hour_dragon') p *= 1 + .1 * relic;
  if (sk.id === 'ult_jade_eel') p *= (2 - me.hp / battleMaxHp(s, side)) * (volOf(s, side).reborn ? 1.5 : 1);
  // 預覽時刻印仍亮著，實戰則已由 prepUlt 結算並清空。
  if (sk.id === 'ult_oracle' && volOf(s, side).omenMarks?.length) p = oraclePower(p, volOf(s, side).omenMarks!.length);
  if (fx.lowHp) p *= 1 + fx.lowHp * Math.max(0, Math.min(1, 1 - me.hp / battleMaxHp(s, side, me)));
  if (fx.vsStatus && target.status) p *= fx.vsStatus;
  if (fx.chain && chainMatches(target, fx.chain.id) && fx.chain.mult) p *= fx.chain.mult;
  if (volOf(s, side).charged) p *= 2;
  const f = s.field?.id;
  if (f === 'tide') { if (sk.elem === 'water') p *= 1.5; if (sk.elem === 'fire') p *= 0.5; }
  if (f === 'lava' && sk.elem === 'fire') p *= 1.2;
  // 曜日臨海：統領者火 ×1.3，我方水 ×1.3（海水被蒸乾的破綻）
  if (s.final?.celestial === 'sun' && ((side === 1 && sk.elem === 'fire') || (side === 0 && sk.elem === 'water'))) p *= 1.3;
  if (s.zones?.magma?.owner === side && sk.elem === 'fire') p *= 1.3;
  if ((s.zones?.skySea?.owner === side || s.zones?.superaurora?.owner === side) && (sk.elem === 'ice' || sk.elem === 'fly')) p *= 1.5;
  if (f === 'storm' && sk.elem === 'elec') p *= 1.5;
  if (f === 'aurora' && (sk.elem === 'ice' || sk.elem === 'fly')) p *= 1.3;
  if (f === 'grid' && sk.elem === 'data') p *= 1.5;
  if (f === 'grove' && sk.elem === 'grass') p *= 1.5;
  if (f === 'abyss' && sk.elem === 'dark') p *= 1.5;
  if (s.domain && sk.elem === DOMAINS[s.domain].elem) p *= 1.25;
  return p * boost * patternPower(s, side, sk);
}

/** 日月御潮的有屬性攻擊對所有目標都以兩倍剋制計算。 */
export function battleEffectiveness(attackerForm: string, elem: Elem | null, defenderElems: Elem[]): number {
  return attackerForm===ORIGIN?1.5:attackerForm === MOXU_ASCENDED && elem ? 2 : effectiveness(elem, defenderElems);
}

export function calcDamage(s: BattleState, side: SideId, foe: SideId, sk: Skill, hit = 0, ux: UltFx = {}, boost = 1) {
  const me = active(s, side), tg = active(s, foe);
  const fm = formOf(me), ft = formOf(tg);
  const vm = volOf(s, side), vt = volOf(s, foe);
  const ma = collapsed(me) ? NO_MODS : s.sides[side].mods ?? NO_MODS;
  const md = collapsed(tg) ? NO_MODS : s.sides[foe].mods ?? NO_MODS;
  let A = battleStats(s, side).atk * effectiveStage(me,vm.stages.atk) * ma.atk;
  if (held(me, 'sharpfang')) A *= 1.2;
  if (held(me, 'berserkscale')) A *= 1.35;
  if (hasSt(me, 'burn')) A *= 0.75;
  let D = battleStats(s, foe).def * effectiveStage(tg,vt.stages.def) * md.def;
  if(vm.marks?.burn)A*=1.3;
  if(vt.marks?.freeze)D*=1.4;
  if(sk.id==='og_create'||sk.id==='ult_origin')D*=.5;
  if(me.form===ORIGIN)A*=resonance(s,side,foe)*(hasSt(tg,'sleep')?2:1)*(hasSt(tg,'freeze')||tg.frostLock?1.15:1);
  if (sk.id === 'bing_pierce') D *= .7;
  if (!collapsed(me) && sk.id === 'ult_red_pupil') D *= 1 - .25 * (vm.relic ?? 0);
  if (tg.form==='chubby2' && !passivesOff(s,tg)) D *= stoneDefense(tg,battleMaxHp(s,foe));
  if (hasAb(s, tg, 'sturdy')) D *= 1.2;
  if (held(tg, 'berserkscale')) D *= 0.8;
  if (!collapsed(tg)) D *= 1 + (vt.omenMarks?.length ?? 0) * 0.05;
  if (!collapsed(tg)) D *= 1 + (vt.defBoost ?? 0);
  if (!collapsed(tg) && s.final?.celestial === 'moon' && foe === 1) D *= 1.2; // 玄月沉海：統領者防禦 +20%
  if (ux.hpAtk) A = battleMaxHp(s, side, me) * ux.hpAtk * effectiveStage(me,vm.stages.atk) * ma.atk;
  if (sk.id === 'oracle_tide') A = battleStats(s, side).def * effectiveStage(me,vm.stages.def) * ma.def * 1.15 * (held(me, 'berserkscale') ? 0.8 : 1);
  const base = (((2 * me.lv) / 5 + 2) * effPower(s, side, foe, sk, tg, boost) * A) / D / 50 + 2;
  let eff = battleEffectiveness(me.form, sk.elem, ft.elems);
  if (ux.superVs?.some((e) => ft.elems.includes(e))) eff = Math.max(eff, 2);
  if (ux.forceEff) eff = ux.forceEff;
  const forced = (me.form===ORIGIN&&hasSt(tg,'blind'))||!!ux.crit || (!collapsed(me) && ((sk.id === 'ult_red_pupil' && vm.relic === 3) || vm.lockOn || (vm.sightUntil ?? 0) >= s.turn || (!!sk.fx?.chain?.crit && tg.status === sk.fx.chain.id)));
  const exe = bn(s, side, 'L_execute');
  const gridCrit = me.form === 'zero_dragon' && s.field?.id === 'grid' && hasAb(s, me, 'dragonpresence') ? .1 : 0;
  const critUp = collapsed(me) ? 0 : gridCrit + ((vm.critUntil ?? 0) >= s.turn ? vm.critAdd ?? 0 : 0) + (s.final?.celestial === 'moon' && side === 0 && sk.elem === 'dark' ? 0.15 : 0);
  const crit = forced || chance(s.rng, 0.0625 + ma.crit + critUp + (held(me, 'scope') ? 0.12 : 0) + (exe ? 0.1 : 0));
  let mod = (!collapsed(me) && tideAt(s.turn).name === '滿潮' ? 1.15 : 1) * eff * (crit ? (exe ? 2.5 : 1.5) : 1) * range(s.rng, 0.85, 1);
  if (tg.status === 'burn' && bn(s, side, 'x_fuel')) mod *= 1 + 0.25 * bn(s, side, 'x_fuel');
  if (hit > 0 && bn(s, side, 'x_ramp')) mod *= 1 + 0.25 * bn(s, side, 'x_ramp') * hit;
  if (vm.relay && !collapsed(me)) mod *= vm.relay;
  if (!collapsed(me) && sk.elem && fm.elems.includes(sk.elem)) mod *= 1.3;
  if (sk.elem && ma.reso?.[sk.elem]) mod *= 1 + ma.reso[sk.elem]!;
  if (held(tg, 'shellplate')) mod *= 0.85;
  if (hasAb(s, me, 'blazing') && sk.elem === 'fire') {
    const ratio = me.hp / battleMaxHp(s, side, me);
    if (ratio < 1 / 3) mod *= 1.5;
    else if (ratio < .5 && !hasAb(s, me, 'undying')) mod *= 1.2;
  }
  if ((hasAb(s, me, 'tidegod') || hasAb(s, me, 'oceanpower')) && sk.elem === 'water') mod *= 1.3;
  if (hasAb(s, tg, 'hardshell')) mod *= vt.shellUsed ? .85 : .7;
  if (hasAb(s, tg, 'poisonbody') && hasSt(me, 'poison')) mod *= .85;
  if (hasAb(s, tg, 'thickfat') && (sk.elem === 'fire' || sk.elem === 'ice')) mod *= 0.5;
  return { dmg: Math.max(1, Math.floor(base * mod * (ma.damage ?? 1) * (vm.soulScale ?? 1))), eff, crit };
}

export function absorbSummonShield(s: BattleState, target: Mon, damage: number, ev: BEvent[]): number {
  const final = s.final;
  if (!final?.summonShield || target !== s.sides[1].team[0]) return damage;
  const absorbed = Math.min(damage, final.summonShield);
  final.summonShield -= absorbed;
  const broken = final.summonShield === 0;
  ev.push({ t: 'summonShield', side: 1, slot: 0, amount: final.summonShield, broken });
  if (broken) ev.push({ t: 'msg', text: '統領者的召喚護盾被打破了！' });
  return damage - absorbed;
}

export function protectedByRebirth(s: BattleState, side: SideId) {
  return !collapsed(active(s,side)) && (volOf(s,side).invulnUntil ?? -1) >= s.turn;
}

export function dealDamage(s: BattleState, side: SideId, dmg: number, eff: number, crit: boolean, elem: Elem | null, ev: BEvent[], strike?: Skill, selfHit = false): number {
  const m = active(s, side), v = volOf(s, side);
  if (protectedByRebirth(s,side)) { ev.push({ t: 'msg', text: `${nameOf(s, side)} 被不滅之火保護著，沒有受到傷害！` }); ev.push({ t: 'dmg', side, elem, amount: 0, hp: m.hp, eff, crit: false, shield: v.shield }); return 0; }
  if(v.marks?.wet)dmg=Math.floor(dmg*.8);
  const clouds = cloudLayers(s, side);
  if (clouds && dmg > 0) dmg = Math.max(1, Math.floor(dmg * (100 - 5 * clouds) / 100));
  dmg = absorbSummonShield(s, m, dmg, ev);
  let absorbed = 0;
  // 召喚護盾已按原傷害結算。普通盾的倍率只消耗盾值，不放大溢出的生命傷害。
  if (!collapsed(m) && v.shield > 0 && dmg > 0) {
    const mult = strike?.id==='og_zero'?2:strike?.fx?.shieldMult ?? 1;
    const bypass = Math.floor(dmg * (strike?.fx?.pierce ?? 0));
    absorbed = Math.min(v.shield, Math.floor((dmg - bypass) * mult));
    v.shield -= absorbed;
    dmg -= Math.ceil(absorbed / mult);
  }
  let real = Math.min(m.hp, dmg);
  let ability: AbilityId | undefined;
  if (m.hp - dmg <= 0 && hasAb(s, m, 'undying') && !v.undyingUsed) {
    ability = 'undying';
    v.undyingUsed = true; real = m.hp - 1;
  } else if (m.hp - dmg <= 0 && m.hp > 1 && held(m, 'lastpearl') && !v.pearlUsed) {
    v.pearlUsed = true; real = m.hp - 1;
    ev.push({ t: 'msg', text: `${nameOf(s, side)} 握緊了不屈珍珠，撐住了！` });
  }
  m.hp -= real;
  ev.push({ t: 'dmg', side, elem, amount: real, hp: m.hp, eff, crit, shield: v.shield, ability, shieldBroken: absorbed > 0 && v.shield === 0 });
  if (absorbed) ev.push({ t: 'msg', text: `護盾擋下了 ${absorbed} 點傷害！` });
  const att: SideId = side === 0 ? 1 : 0, am = active(s, att);
  if (strike && absorbed && !v.shield && am.hp > 0) {
    const av = volOf(s, att);
    if (hasAb(s, am, 'breaker') && av.energy < MAX_ENERGY) {
      av.energy++;
      ev.push({ t: 'energy', side: att, value: av.energy }, { t: 'msg', text: '破甲充能・能量 +1！' });
    }
    if (hasAb(s, am, 'breachRush') && av.stages.spd < MAX_STAT_STAGE) {
      ev.push({ t: 'msg', text: '獵潮・速度提升！' });
      changeStat(s, att, 'spd', 1, ev);
    }
  }
  if (absorbed && !v.shield) {
    if (selfHit) delete v.bronze;
    else bronzeCounter(s, side, ev);
  }
  if (!selfHit && absorbed && bn(s, side, 'x_thorns') && am.hp > 0) {
    const back = absorbSummonShield(s, am, Math.max(1, Math.floor(absorbed * 0.5)), ev);
    am.hp = Math.max(0, am.hp - back);
    ev.push({ t: 'dmg', side: att, amount: back, hp: am.hp, eff: 1, crit: false, shield: volOf(s, att).shield });
    ev.push({ t: 'msg', text: `珊瑚刺反彈了 ${back} 點傷害！` });
  }
  if (crit) ev.push({ t: 'msg', text: '擊中要害！' });
  if (eff >= 2) ev.push({ t: 'msg', text: '效果絕佳！' });
  else if (eff > 0 && eff < 1) ev.push({ t: 'msg', text: '效果不太好……' });
  if (ability === 'undying') ev.push({ t: 'msg', text: `${nameOf(s, side)} 的不死骨撐住了！` });
  return real;
}

function afterHitAbilities(s: BattleState, att: SideId, def: SideId, lostHp: number, ev: BEvent[]) {
  const attacker = active(s, att), defender = active(s, def);
  if (attacker.hp <= 0) return;
  if (lostHp > 0 && hasAb(s, defender, 'static') && chance(s.rng, 0.3)) applyStatus(s, att, 'para', ev, 'static');
  if (lostHp > 0 && (hasAb(s, defender, 'stinger') || hasAb(s, defender, 'poisonbody')) && chance(s.rng, 0.3)) applyStatus(s, att, 'poison', ev, hasAb(s, defender, 'stinger') ? 'stinger' : 'poisonbody');
  if (hasAb(s, attacker, 'lure') && defender.hp > 0 && chance(s.rng, 0.2)) applyStatus(s, def, 'para', ev, 'lure');
  if (hasAb(s, attacker, 'stormking') && defender.hp > 0 && chance(s.rng, 0.3)) applyStatus(s, def, 'para', ev, 'stormking');
}

export function checkFaints(s: BattleState, ev: BEvent[]) {
  for(const side of [0,1] as const)if(active(s,side).form===ORIGIN)awaken(s,side,ev);
  const defeated: SideId[] = [];
  for (const side of [0, 1] as SideId[]) {
    const sm = active(s, side);
    if (sm.hp <= 0 && !volOf(s,side).claimed && s.zones?.sanctum?.owner === side && !s.needSwitch[side]) {
      sm.hp = 1; ev.push({ t: 'heal', side, amount: 1, hp: 1 }); ev.push({ t: 'msg', text: `聖林庇護著 ${nameOf(s, side)}，撐住了！` });
    }
    const rv = s.sides[side].vol[sm.uid];
    if (sm.hp <= 0 && sm.form === 'jade_eel' && rv && !rv.claimed && !rv.reborn && !s.needSwitch[side] && !passivesOff(s,sm)) {
      rv.reborn = true; clearAll(sm);
      sm.hp = Math.max(1, Math.floor(battleMaxHp(s, side) * .3));
      ev.push({ t: 'msg', text: '亡骨重生' }, { t: 'status', side, status: null }, { t: 'status2', side, status: null },
        { t: 'heal', side, amount: sm.hp, hp: sm.hp });
    }
    if (sm.hp <= 0 && !rv?.sacrificed && rv?.rebirth && !s.needSwitch[side] && !(side === 1 && s.final)) {
      rv.rebirth = false; clearAll(sm); sm.hp = battleMaxHp(s, side, sm); rv.invulnUntil = s.turn + 1;
      ev.push({ t: 'phoenixRebirth', side }, { t: 'status', side, status: null }); ev.push({ t: 'status2', side, status: null });
      ev.push({ t: 'heal', side, amount: sm.hp, hp: sm.hp });
      ev.push({ t: 'msg', text: `${nameOf(s, side)} 從灰燼中浴火重生了！下一回合不會受到傷害！` });
    }
    if (side === 1 && s.final) { finalFaint(s, ev); continue; }
    const m = active(s, side);
    if (m.hp > 0 || s.needSwitch[side]) continue;
    const sd0 = s.sides[side];
    if (!rv?.claimed && bn(s, side, 'L_phoenix') && !sd0.phoenixUsed) {
      sd0.phoenixUsed = true; m.hp = Math.ceil(battleMaxHp(s, side, m) * 0.5);
      if (m.status2) ev.push({ t: 'status2', side, status: null });
      clearAll(m);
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
      defeated.push(side);
      if (!s.pvp) break;
    } else {
      s.needSwitch[side] = true;
    }
  }
  if (defeated.length) {
    const winner = defeated.length === 2 ? null : defeated[0] === 0 ? 1 : 0;
    s.over = { winner };
    s.needSwitch = [false, false];
    ev.push({ t: 'end', winner });
  }
}

/** 霸主狂暴：HP 掉到一半以下時，攻擊提高、防禦下降、能量 +1（每場一次） */
export function checkEnrage(s: BattleState, ev: BEvent[]) {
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
    changeStat(s, side, 'atk', side===1 && s.mutation==='rage'?3:1, ev);
    changeStat(s, side, 'def', -1, ev); // 狂暴的代價：防禦露出破綻
  }
}

export const REDUCED_HEALING_TURN = 20, REDUCED_HEALING_TURN_FINAL = 40;
/** 從第幾回合開始回復減半（最終決戰比較晚） */
export const reducedHealingTurn = (s: BattleState) => (s.final ? REDUCED_HEALING_TURN_FINAL : REDUCED_HEALING_TURN);

const PVP_DRAIN_RATE = 0.05;
export const pvpTideDrain = (s: BattleState, turn = s.turn) => !!s.pvp && turn > 50;
export const pvpHealingQuartered = (s: BattleState, turn = s.turn) => !!s.pvp && turn > 60;

export interface Essence { value: number; max: number }
/** 萬物復甦由這隻夥伴展開，而且還在持續 */
export const verdantFor = (s: BattleState, side: SideId, m: Mon) => s.zones?.verdant?.owner === side && s.zones.verdant.uid === m.uid;
/** 生命精華計量；沒有生命循環的夥伴沒有這個計量 */
export function essenceOf(s: BattleState, side: SideId, m: Mon): Essence | undefined {
  if (formOf(m).ability !== 'lifeCycle') return undefined;
  const max = Math.floor(battleMaxHp(s, side, m) * (verdantFor(s, side, m) ? .8 : .5));
  return { value: Math.min(max, s.sides[side].vol[m.uid]?.essence ?? 0), max };
}

// 施放者可能已換到後排。場地結束、被取代或刷新時都要實際扣除超量精華。
export function syncEssence(s: BattleState, side: SideId, ev: BEvent[]) {
  for (const m of s.sides[side].team) {
    const v = s.sides[side].vol[m.uid];
    if (v?.essence) v.essence = essenceOf(s, side, m)?.value ?? 0;
  }
  showEssence(s, side, ev);
}
function showEssence(s: BattleState, side: SideId, ev: BEvent[]) {
  const e = essenceOf(s, side, active(s, side));
  if (e) ev.push({ t: 'essence', side, ...e });
}

// 世界樹之心與芽芙蘿的溢補共用上限，其他來源已給的較高護盾不會被削減。
export function addTreeShield(s: BattleState, side: SideId, m: Mon, gain: number, ev: BEvent[]) {
  const v=s.sides[side].vol[m.uid];
  const cap=Math.floor(battleMaxHp(s,side,m)*.3);
  if(gain<=0 || v.shield>=cap)return;
  v.shield=Math.min(cap,v.shield+gain);
  if(active(s,side)===m)ev.push({t:'shield',side,amount:v.shield});
}

/** 這次治療實際能回多少。實際治療時要傳 ev，溢出的量才會存成生命精華；只試算就不要傳。 */
export function healingAmount(s: BattleState, side: SideId, m: Mon, amount: number, ev?: BEvent[]) {
  if (s.sides[side].vol[m.uid]?.seedTurns || s.sides[side].vol[m.uid]?.sacrificed) return 0;
  const reduced = (side === 0 || !!s.pvp) && !s.godhand && s.turn >= reducedHealingTurn(s);
  const divisor = pvpHealingQuartered(s) ? 4 : 2;
  const rate = tideAt(s.turn).name === '退潮' ? .75 : 1;
  const boost = verdantFor(s, side, m) && !collapsed(m) ? 1.3 : 1;
  const effective = amount > 0 ? Math.max(1, Math.floor(amount * rate * boost / (reduced ? divisor : 1))) : 0;
  const healed = Math.min(battleMaxHp(s, side, m) - m.hp, effective);
  if(ev && effective>healed && m.materials?.includes('ya3')){
    addTreeShield(s,side,m,effective-healed,ev);
  }
  if (ev && effective > healed && hasAb(s, m, 'lifeCycle')) {
    const v = s.sides[side].vol[m.uid], { value, max } = essenceOf(s, side, m)!;
    if (value < max) {
      v.essence = Math.min(max, value + effective - Math.max(0, healed));
      if (m === active(s, side)) showEssence(s, side, ev);
    }
  }
  return healed;
}

export function endOfTurn(s: BattleState, ev: BEvent[], only?: SideId) {
  // 雙方先取樣，避免最後一回合灼傷因結算順序而漏掉回能。
  const burning=([0,1] as const).map(i=>hasSt(active(s,i),'burn') && active(s,i).hp>0);
  for (const side of (only === undefined ? [0, 1] : [only]) as SideId[]) {
    if (s.over) return;
    const m = active(s, side), v = volOf(s, side), f = formOf(m);
    if (m.hp <= 0) continue;
    const mx = battleMaxHp(s, side, m);
    if(m.form===ORIGIN){originEnd(s,side,ev);checkFaints(s,ev);if(s.over)return;}
    if (v.lantern) {
      v.lantern--;
      sipLife(s, side, 8, '引魂燈', ev);
      checkFaints(s, ev);
      if (s.over) return;
    }
    if (v.sprouts) {
      v.sprouts--;
      const amount=collapsed(m) ? 0 : healingAmount(s,side,m,Math.max(1,Math.floor(mx*.06)), ev);
      if (amount) { m.hp+=amount; ev.push({t:'heal',side,amount,hp:m.hp}); }
    }
    if (v.growing) {
      if (!collapsed(m)) forestHeal(s, side, Math.max(1,Math.floor(mx * .12)), ev);
      v.growing--;
    }
    v.counter = 0;
    while (v.futureHits?.length && v.futureHits[0].turn <= s.turn && m.hp > 0 && !s.over) {
      ev.push({ t: 'msg', text: '未來打擊' });
      dealDamage(s, side, v.futureHits.shift()!.amount, 1, false, 'elec', ev);
      checkFaints(s, ev);
    }
    if (s.over || m.hp <= 0 || m.form !== f.id) continue;
    if (v.echoHit && v.echoHit.turn <= s.turn) {
      const amount = v.echoHit.amount; delete v.echoHit;
      ev.push({ t: 'msg', text: `${nameOf(s, side)}・倒響！` });
      dealDamage(s, side, amount, 1, false, null, ev);
      checkFaints(s, ev);
      if (s.over || m.hp <= 0 || m.form !== f.id) continue;
    }
    if (m.status === 'poison') {
      if (dealPoison(s, side, ev)) ev.push({ t: 'msg', text: `${nameOf(s, side)} 受到毒的傷害！` });
      checkFaints(s, ev);
      if (m.form !== f.id) return;
      if (m.hp <= 0) continue;
    } else if (m.status === 'burn' || m.status === 'bleed') {
      const passion = hasGodHandBurn(m);
      const d = passion ? (v.godHandBurnDamage ?? GODHAND_BURN_DAMAGE) : m.status === 'burn' ? burnDamage(s, side) : Math.max(1, Math.floor(mx / 12));
      const what = passion ? '熱情的火焰' : { burn: '灼傷', bleed: '流血' }[m.status];
      const remaining = absorbSummonShield(s, m, d, ev);
      const lost=Math.min(m.hp,remaining);
      m.hp = Math.max(0, m.hp - remaining);
      if(m.status==='bleed'&&v.clawBleed)feast(s,side===0?1:0,lost,ev);
      ev.push({ t: 'dmg', side, amount: remaining, hp: m.hp, eff: 1, crit: false, shield: v.shield });
      ev.push({ t: 'msg', text: `${nameOf(s, side)} 受到${what}的傷害！` });
      checkFaints(s, ev);
      if (m.form !== f.id) return;
      if (m.hp <= 0) continue;
    }
    // 異常狀態倒數，時間到就解除
    if (m.status && STATUS_TURNS[m.status] && m.hp > 0 && !hasGodHandBurn(m) && !(m.status === 'burn' && m.statusTurns === GHOSTFIRE)) {
      m.statusTurns = (m.statusTurns ?? STATUS_TURNS[m.status]!) - 1;
      if (m.statusTurns <= 0) {
        ev.push({ t: 'msg', text: `${nameOf(s, side)} 的${STATUS_NAME[m.status]}好了！` });
        clearSt(side, m, m.status, ev);
      }
    }
    // 第二個異常（統領者的大絕招）：持續傷害＋倒數
    if (m.status2 && m.hp > 0) {
      const s2 = m.status2;
      if (s2 === 'poison') {
        if (dealPoison(s, side, ev)) ev.push({ t: 'msg', text: `${nameOf(s, side)} 受到毒的傷害！` });
        checkFaints(s, ev);
        if (m.form !== f.id) return;
        if (m.hp <= 0) continue;
      } else if (s2 === 'burn' || s2 === 'bleed') {
        const d = s2 === 'burn' ? burnDamage(s, side, false) : Math.max(1, Math.floor(mx / 12));
        m.hp = Math.max(0, m.hp - d);
        ev.push({ t: 'dmg', side, amount: d, hp: m.hp, eff: 1, crit: false, shield: v.shield });
        ev.push({ t: 'msg', text: `${nameOf(s, side)} 受到${{ burn: '灼傷', bleed: '流血' }[s2]}的傷害！` });
        checkFaints(s, ev);
        if (m.hp <= 0) continue;
      }
      if (STATUS_TURNS[s2] && !(s2 === 'burn' && m.status2Turns === GHOSTFIRE)) {
        m.status2Turns = (m.status2Turns ?? STATUS_TURNS[s2]!) - 1;
        if (m.status2Turns <= 0) {
          ev.push({ t: 'msg', text: `${nameOf(s, side)} 的${STATUS_NAME[s2]}好了！` });
          clearSt(side, m, s2, ev);
        }
      }
    }
    // 寄生：被吸走 1/8 HP，對面出場中的夥伴回復
    if (v.seededBy != null && m.hp > 0) {
      const o = v.seededBy, om = active(s, o);
      const d = absorbSummonShield(s, m, Math.max(1, Math.floor(mx / 8)), ev);
      m.hp = Math.max(0, m.hp - d);
      ev.push({ t: 'dmg', side, amount: d, hp: m.hp, eff: 1, crit: false, shield: v.shield });
      ev.push({ t: 'msg', text: `寄生的孢子吸走了 ${nameOf(s, side)} 的 HP！` });
      if (om.hp > 0) { const amt = healingAmount(s, o, om, d, ev); if (amt > 0) { om.hp += amt; ev.push({ t: 'heal', side: o, amount: amt, hp: om.hp }); } }
      checkFaints(s, ev);
      if (m.form !== f.id) return;
      if (m.hp <= 0 || s.over) continue;
    }
    // 寄生芽刺：每回合吸 3%，護盾先擋，只回復實際扣到的生命
    if (v.parasite && m.hp > 0) {
      const o: SideId = side === 0 ? 1 : 0, om = active(s, o);
      v.parasite--;
      ev.push({ t: 'msg', text: `寄生的嫩芽吸走了 ${nameOf(s, side)} 的 HP！` });
      const lost = applyPoisonDamage(s, side, Math.max(1, Math.floor(mx * .03)), ev);
      const amt = om.hp > 0 && lost > 0 ? healingAmount(s, o, om, lost, ev) : 0;
      if (amt > 0) { om.hp += amt; ev.push({ t: 'heal', side: o, amount: amt, hp: om.hp }); }
      if (!v.parasite) ev.push({ t: 'msg', text: `${nameOf(s, side)} 擺脫了寄生。` });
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
    // 大招領域：超極光（施放方每回合回復 10%、護盾 +10%）
    if (!collapsed(m) && s.zones?.superaurora?.owner === side && m.hp > 0) {
      const amt = healingAmount(s, side, m, Math.max(1, Math.floor(mx * 0.1)), ev);
      if (amt > 0) { m.hp += amt; ev.push({ t: 'heal', side, amount: amt, hp: m.hp }); }
      v.shield += Math.floor(mx * 0.1); ev.push({ t: 'shield', side, amount: v.shield });
      ev.push({ t: 'msg', text: `超極光灑落，${nameOf(s, side)} 回復了 HP，護盾也變厚了！` });
    }
    // 萬物復甦：後備夥伴每回合回復 5%
    if (s.zones?.verdant?.owner === side) for (const ally of s.sides[side].team) {
      if (ally === m || ally.hp <= 0) continue;
      const amt = healingAmount(s, side, ally, Math.max(1, Math.floor(battleMaxHp(s, side, ally) * .05)), ev);
      if (amt > 0) ally.hp += amt;
    }
    // 場地傷害：熔岩地面、暗礁
    const fe = f.elems;
    const lavaHurt = s.field?.id === 'lava' && !fe.includes('fire') && !fe.includes('rock');
    const reef = (s.traps?.[side] ?? 0) > 0;
    if (lavaHurt || reef) {
      const d = Math.max(1, Math.floor(mx / 16));
      const remaining = absorbSummonShield(s, m, d, ev);
      m.hp = Math.max(0, m.hp - remaining);
      ev.push({ t: 'dmg', side, uncredited: lavaHurt, amount: remaining, hp: m.hp, eff: 1, crit: false, shield: v.shield });
      ev.push({ t: 'msg', text: lavaHurt ? `${nameOf(s, side)} 被熔岩燙傷了！` : `${nameOf(s, side)} 被暗礁割傷了！` });
      checkFaints(s, ev);
      if (m.form !== f.id) return;
      if (m.hp <= 0 || s.over) continue;
    }
    const recover = (ability: AbilityId, divisor: number) => {
      const amt = healingAmount(s, side, m, Math.max(1, Math.floor(mx / divisor)), ev);
      if (amt > 0) {
        m.hp += amt;
        ev.push({ t: 'heal', side, amount: amt, hp: m.hp, ability });
      }
      return amt > 0;
    };
    if (m.hp > 0 && hasAb(s, m, 'lifeCycle')) {
      for (const rate of verdantFor(s, side, m) ? [.03, .08] : [.03]) {
        const amt = healingAmount(s, side, m, Math.max(1, Math.floor(mx * rate)), ev);
        if (amt > 0) { m.hp += amt; ev.push({ t: 'heal', side, amount: amt, hp: m.hp, ability: rate === .03 ? 'lifeCycle' : undefined }); }
      }
    }
    if (m.hp > 0 && hasAb(s, m, 'phantomVeil')) {
      let gain = v.mirage ? 1 : 0;
      if (v.phantoms === PHANTOMS) v.phantomTick = 0;
      else if ((v.phantomTick = (v.phantomTick ?? 0) + 1) >= 4) { v.phantomTick = 0; gain++; }
      setPhantoms(s, side, (v.phantoms ?? 0) + gain, ev);
    }
    if (v.mirage) {
      if (!--v.mirage) ev.push({ t: 'msg', text: `${nameOf(s, side)} 的幻境消散了。` });
      ev.push({ t: 'phantom', side, value: v.phantoms ?? 0, mirage: v.mirage });
    }
    if (m.hp > 0 && m.hp < mx) {
      if (hasAb(s, m, 'moist')) recover('moist', inWater(s, v) ? 8 : 16);
      else if (hasAb(s, m, 'photosyn')) recover('photosyn', 16);
      else if (hasAb(s, m, 'waterveil')) recover('waterveil', 16);
      if (m.form === 'dragon' && s.field?.id === 'tide' && hasAb(s, m, 'dragonpresence')) recover('dragonpresence', 20);
      if (hasAb(s, m, 'regen') && !v.soloRegenUsed && m.hp <= mx / 3 &&
          !s.sides[side].team.some(ally => ally !== m && ally.hp > 0) && recover('regen', 8)) v.soloRegenUsed = true;
    }
    const spill = hasAb(s, m, 'lifeCycle'); // 滿血時的場地治療也要能溢出
    if (s.field?.id === 'grove' && (m.hp < mx || spill)) {
      const amt = healingAmount(s, side, m, Math.max(1, Math.floor(mx / (fe.includes('grass') ? 8 : 16))), ev);
      m.hp += amt; ev.push({ t: 'heal', side, amount: amt, hp: m.hp });
    }
    if (!collapsed(m) && s.domain === 'forest' && (m.hp < mx || spill)) { // 領域效果：敵我雙方都有
      // 敵人也會回復，但量比較少（霸主、守護者 HP 很多，回復太多會打不完）
      const amt = healingAmount(s, side, m, Math.max(1, Math.floor(mx / (side === 1 ? 24 : fe.includes('grass') ? 10 : 16))), ev);
      m.hp += amt; ev.push({ t: 'heal', side, amount: amt, hp: m.hp });
    }
    if (m.hp > 0) {
      gainRelic(s, side, 'hour_dragon');
      gainRelic(s, side, 'dawn_whale');
      if (s.zones?.skySea?.owner === side) restoreSeaHp(s, side, ev, .05);
    }
    v.turnsIn++;
    const fireBoost=m.form==='cinder_phoenix' && !passivesOff(s,m) && burning[1-side];
    const photosyn = (s.field?.id === 'grove' || s.domain === 'forest') && hasAb(s, m, 'photosyn');
    v.energy = Math.min(MAX_ENERGY, v.energy + 1 + (tideAt(s.turn).name === '漲潮' ? 1 : 0) + (photosyn ? 1 : 0) + bonusEnergy(s) + (s.domain === 'core' && (side === 0 || s.turn % 2 === 0) ? 1 : 0) + (bn(s, side, 'L_tideking') ? 1 : 0) + (hasAb(s, m, 'tidegod') || hasAb(s, m, 'dragonpresence') ? 1 : 0) - (s.zones?.resonance && s.zones.resonance.owner !== side ? 1 : 0));
    if (fireBoost && v.energy<MAX_ENERGY) {
      v.energy++; ev.push({t:'msg',text:'引火・額外回復1能量！'});
    } else if (fireBoost) {
      const ward = Math.max(1, Math.floor(mx * .05));
      if (ward > v.shield) {
        v.shield = ward;
        ev.push({t:'shield',side,amount:ward}, {t:'msg',text:'引火・溢出的能量化為護盾！'});
      }
    }
    if (v.seedTurns) v.seedTurns--;
    ev.push({ t: 'energy', side, value: v.energy });
  }
  if (s.over || only !== undefined) return;
  if (pvpTideDrain(s)) {
    ev.push({ t: 'msg', text: '潮壓升高，雙方出場夥伴失去 HP！' });
    for (const side of [0, 1] as const) {
      const m = active(s, side);
      if (m.hp <= 0) continue;
      const amount = Math.min(m.hp, Math.max(1, Math.floor(battleMaxHp(s, side, m) * PVP_DRAIN_RATE)));
      m.hp -= amount;
      ev.push({ t: 'dmg', side, uncredited: true, amount, hp: m.hp, eff: 1, crit: false, shield: volOf(s, side).shield });
    }
    checkFaints(s, ev);
    if (s.over) return;
  }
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
    if (z.turns <= 0) { delete s.zones![id]; ev.push({ t: 'msg', text: `「${ZONES_INFO[id].name}」消失了。` }); if (id === 'verdant') syncEssence(s, z.owner, ev); }
  }
}

// 倒下後的強制換人（不算一回合）
/** 生命石：全隊以 50% HP 復活，出場中的夥伴原地站起來，戰鬥繼續 */
export function lifeStoneRevive(s: BattleState, side: SideId) {
  s.over = null; // 續戰先恢復本場的生命上限限制，再計算復活血量。
  const sd = s.sides[side];
  for (const m of sd.team) {
    if (m.hp > 0 || sd.vol[m.uid].sacrificed) continue;
    m.hp = Math.max(1, Math.floor(battleMaxHp(s, side, m) / 2)); clearAll(m);
    const { forest, rootUses, reborn, soloRegenUsed, convergenceLoss, moxuBaseSkills, godHandHp, erosion, sealed, gelBase, gelLoss, gelCasts, awake, devours, createReady, originTurns, glitchHits, collapseUntil } = sd.vol[m.uid];
    sd.vol[m.uid] = { ...freshVol(), forest, rootUses, reborn, soloRegenUsed, convergenceLoss, moxuBaseSkills, godHandHp, erosion, sealed, gelBase, gelLoss, gelCasts, awake, devours, createReady, originTurns, glitchHits, collapseUntil };
    sd.vol[m.uid].energy += sd.mods?.energy ?? 0;
  }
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
  if (!hasAb(s, m, 'omen') || m.hp <= 0 || v.omenTurn === s.turn) return;
  v.omenTurn = s.turn;
  lightMark(v,side,skill,ev);
}

function lightMark(v: Volatile,side: SideId,skill: string,ev: BEvent[]) {
  const lit = v.omenMarks ?? [];
  if (lit.length >= 3) return;
  v.omenMarks = [...lit, nextOracleMark(lit, skill)];
  ev.push({ t: 'omen', side, marks: v.omenMarks });
}

function godHandSkill(s: BattleState, side: SideId, id: string, ev: BEvent[]) {
  const me = active(s, side), g = s.godhand, foe: SideId = side === 0 ? 1 : 0;
  const target = active(s, foe), name = nameOf(s, foe);
  if (!isGodHand(me)) return;
  if (id === 'gh_toss') {
    const count = int(s.rng, 1, GODHAND_HIT_MAX);
    const toss: BEvent = { t: 'toss', side: foe, hits: 0 };
    ev.push(toss);
    let total = 0;
    for (let i = 0; i < count && target.hp > 0 && me.hp > 0; i++) {
      total += dealDamage(s, foe, Math.max(1,Math.floor(GODHAND_HIT_DAMAGE*(volOf(s,side).soulScale??1))), 1, false, 'holy', ev);
      toss.hits++;
    }
    if (total > 0) {
      recordOracleHit(s, foe, id, ev);
      gainUlt(s, side, int(s.rng, ULT_GAUGE.hitMin, ULT_GAUGE.hitMax), ev);
      gainUlt(s, foe, Math.max(ULT_GAUGE.hurtMin, Math.round(total * ULT_GAUGE.hurtRate / 100)), ev);
    }
    ev.push({ t: 'msg', text: `神之手抓起 ${name} 拋來拋去！拋接了 ${toss.hits} 次！` });
  } else if (id === 'gh_fire') {
    const companion = me.form === GODHAND_COMPANION;
    if(imprint(s,foe,'burn',ev))return;
    if (!companion && isGodHand(target)) {
      ev.push({ t: 'msg', text: '神之手不受任何異常狀態影響。' });
      return;
    }
    if (target.status2 === 'burn') clearSt(foe, target, 'burn', ev);
    const damage = companion ? GODHAND_COMPANION_BURN_DAMAGE : GODHAND_BURN_DAMAGE;
    volOf(s, foe).godHandBurnDamage = damage;
    target.status = 'burn'; target.statusTurns = GODHAND_BURN_TURNS;
    ev.push({ t: 'status', side: foe, status: 'burn' });
    ev.push({ t: 'msg', text: `神之手的熱情燒了起來！${name} 陷入了不會熄滅的灼傷！（每回合 −${damage} HP）` });
  } else if (id === GODHAND_COMPANION_LOVE && me.form === GODHAND_COMPANION) {
    volOf(s, foe).godHandBasicLock = true;
    ev.push({ t: 'msg', text: `神之手封印了 ${name}，下一次只能使用普攻！` });
  } else if (id === 'gh_love' && g && target.form!==ORIGIN && !isGodHand(target)) {
    g.loveTurn = s.turn + 1;
    ev.push({ t: 'msg', text: `神之手緊緊盯著 ${name}……下一回合只能攻擊，不能做別的事！` });
  } else if (id === GODHAND_COMPANION_STAY && me.form === GODHAND_COMPANION) {
    const v = volOf(s, side);
    v.godHandStayUses = (v.godHandStayUses ?? 0) + 1;
    volOf(s, foe).godHandNoSwitchTurn = s.turn + 1;
    ev.push({ t: 'msg', text: `${name} 下一回合不能更換夥伴！` });
    changeStat(s, foe, 'atk', -1, ev);
    changeStat(s, foe, 'def', -1, ev);
    changeStat(s, foe, 'spd', -1, ev);
  } else if (id === 'gh_stay' && g && g.rewinds < 3) {
    g.rewinds++; s.turn--;
    ev.push({ t: 'rewind', turn: s.turn });
    ev.push({ t: 'msg', text: `「不要走……」時間倒退了一回合！（${g.rewinds}/3）` });
  } else if (id === 'gh_pull') {
    const options = godHandStealableSlots(s, target), moves: typeof options = [];
    while (moves.length < GODHAND_STEAL_LIMIT && options.length) {
      moves.push(options.splice(int(s.rng, 0, options.length - 1), 1)[0]);
    }
    s.skillThefts ??= {};
    const previous = s.skillThefts[me.uid];
    if (previous) {
      const original = s.sides[foe].team.find((m) => m.uid === previous.target);
      if (original) ev.push({ t: 'msg', text: `神之手把之前偷走的技能還給了 ${formOf(original).name}！` });
    }
    s.skillThefts[me.uid] = { target: target.uid, moves };
    const names = moves.map(({ id }) => SKILLS[id].name);
    ev.push({ t: 'pull', side: foe, skills: names });
    ev.push({ t: 'msg', text: `「不讓你走！」神之手偷走了 ${name} 的技能：${names.join('、')}！` });
  }
}

function godHandAi(s: BattleState, side: SideId): Action {
  const g = s.godhand!, me = active(s, side), tg = active(s, side === 0 ? 1 : 0);
  const slot = (id: string) => Math.max(0, me.skills.indexOf(id));
  const left = g.survive - s.turn; // 剩幾回合
  const pullable = godHandStealableSlots(s, tg).length;
  if (left < 5 && pullable > 0 && s.skillThefts?.[me.uid]?.target !== tg.uid && next(s.rng) < 0.7) return { type: 'skill', slot: slot('gh_pull') };
  const stolen = battleSkills(s, me).findIndex((id, i) => i >= me.skills.length && !!id && SKILLS[id].power > 0 && canAfford(s, side, i));
  if (stolen >= 0 && next(s.rng) < 0.3) return { type: 'skill', slot: stolen };
  if (g.rewinds < 3 && s.turn >= 6 && next(s.rng) < 0.13) return { type: 'skill', slot: slot('gh_stay') };
  const opts: [string, number][] = [['gh_toss', 50], ['gh_love', (g.loveTurn >= s.turn || isGodHand(tg)) ? 0 : 18], ['gh_fire', hasGodHandBurn(tg) || isGodHand(tg) ? 0 : 26]];
  let x = next(s.rng) * opts.reduce((a, o) => a + o[1], 0);
  for (const [id, w] of opts) { x -= w; if (x <= 0) return { type: 'skill', slot: slot(id) }; }
  return { type: 'skill', slot: slot('gh_toss') };
}

// 高潮位只參考已揭露的攻擊，AI 在玩家選招之前就必須決定行動。
function tactical(s: BattleState, side: SideId) {
  return side === 1 && !s.pvp && !s.godhand && (s.sides[1].mods?.damage ?? 1) >= 1.15 ** 3;
}

function readyForSwitch(s: BattleState,m: Mon) {
  return m.hp > .18*battleMaxHp(s,1,m) && !hasSt(m,'sleep') && !hasSt(m,'freeze');
}

function bestRelief(s: BattleState, voluntary = false) {
  const team = s.sides[1].team, foe = active(s, 0);
  const last = s.lastStrike?.uid === foe.uid ? SKILLS[s.lastStrike.skill] : undefined;
  const risk = (m: Mon) => last ? battleEffectiveness(foe.form, last.elem, formOf(m).elems) : 1;
  let index = -1, best = -Infinity;
  team.forEach((m, i) => {
    if (m === active(s, 1) || m.hp <= 0 || (voluntary && !readyForSwitch(s,m))) return;
    const coverage = Math.max(0, ...battleSkills(s, m).map(id => {
      const sk = id && SKILLS[id];
      return sk && sk.power > 0 ? battleEffectiveness(m.form, sk.elem, formOf(foe).elems) : 0;
    }));
    const ratio = m.hp / battleMaxHp(s, 1, m);
    const disabled = m.status === 'sleep' || hasSt(m,'freeze');
    const score = coverage + ratio - risk(m) - (disabled ? 1.4 : 0) - (ratio < .18 ? 1 : 0);
    if (score > best) { best = score; index = i; }
  });
  return { index, risk };
}

export function aiChoose(s: BattleState, side: SideId): Action {
  const basic = godHandBasicAction(s, side);
  if (basic) return basic;
  if(active(s,side).form==='soul_taker'){
    if(ultReady(s,side))return {type:'skill',slot:-3};
    const cycle=[0,2,1,3,0,1],slot=cycle[(s.turn-1)%cycle.length];
    return {type:'skill',slot:canAfford(s,side,slot)?slot:0};
  }
  if(side===1 && s.mutation==='ancient' && s.turn%3===0){
    const slot=battleSkills(s,active(s,side)).indexOf('ancient_call');
    if(slot>=0 && canAfford(s,side,slot)) return {type:'skill',slot};
  }
  // 統領者：大絕招倒數到 0 就施放
  if (s.final && side === 1 && s.sides[1].active === 0 && s.final.ultIn <= 0) return { type: 'skill', slot: -2 };
  if (s.godhand && active(s, side).form === GODHAND_EVENT) return godHandAi(s, side);
  if (ultReady(s, side) && !(skillFor(active(s, side), -3).power === 0 && ultWaste(s, side))) return { type: 'skill', slot: -3 };
  const me = active(s, side), foe: SideId = side === 0 ? 1 : 0, tg = active(s, foe);
  if (s.final?.phase === 3 && side === 1 && me.form === MOXU_ASCENDED) {
    const slot = (s.turn - 1) % (MOXU_ASCENDED_SKILLS.length - 1);
    if (canAfford(s, side, slot)) return { type: 'skill', slot };
  }
  const v = volOf(s, side), hpRatio = me.hp / battleMaxHp(s, side, me), myElems = formOf(me).elems;
  const smart = tactical(s, side);
  if (smart && !s.final && s.mutation!=='twin' && s.sides[1].team.length > 1 && v.turnsIn >= 2 &&
    !s.traps?.[1] && v.godHandNoSwitchTurn !== s.turn && (v.bindUntil ?? 0) < s.turn && !v.charged && !v.lockOn) {
    // 對手仍有兩個潮濕回合才有時間換人接力，且不讓接棒者硬吃已知弱點。
    const { index, risk } = bestRelief(s,true);
    if ((volOf(s, foe).wetUntil ?? 0) > s.turn && !me.skills.some(k => SKILLS[k]?.elem === 'elec' && SKILLS[k].power)) {
      const to = s.sides[side].team.findIndex(m => m !== me && readyForSwitch(s,m) && risk(m) <= 1 &&
        m.skills.some(k => SKILLS[k]?.elem === 'elec' && SKILLS[k].power && SKILLS[k].cost <= s.sides[side].vol[m.uid].energy &&
          battleEffectiveness(m.form, 'elec', formOf(tg).elems) >= 1));
      if (to >= 0) return { type: 'switch', to };
    }
    if (index >= 0 && risk(me) >= 2 && risk(s.sides[1].team[index]) <= 1) return { type: 'switch', to: index };
  }
  const moves = battleSkills(s, me);
  const options = smart ? moves.flatMap(id => id && SKILLS[id] ? [SKILLS[id]] : []) : [];
  // 只為下回合有機會用到的招式留能，避免為被封鎖或對手能吸收的攻擊空等。
  const saving = smart && moves.some((id,slot)=>{
    const move=id && SKILLS[id];
    if (!move || move.cost!==v.energy+1 || move.power<80 || id===MOXU_ASCENDED_ULT) return false;
    if (v.sealed?.slot===slot && v.sealed.until>s.turn) return false;
    if (move.elem==='water' && hasAb(s, tg,'waterabsorb')) return false;
    return battleEffectiveness(me.form,move.elem,formOf(tg).elems)>=1;
  });
  let best: { slot: number; score: number } = { slot: -1, score: 1 };
  moves.forEach((id, slot) => {
    if (!id) return;
    const sk = skillFor(me, slot, s);
    if (id==="ancient_call" && s.mutation==="ancient" && side===1) return;
    if (!sk || id === MOXU_ASCENDED_ULT || !canAfford(s, side, slot)) return;
    const fx = sk.fx ?? {};
    let score = 0;
    if (sk.power > 0) {
      const eff = battleEffectiveness(me.form, sk.elem, formOf(tg).elems);
      const stab = sk.elem && myElems.includes(sk.elem) ? 1.3 : 1;
      const hits = fx.multi ? (fx.multi[0] + fx.multi[1]) / 2 : 1;
      const hit = Math.min(1, hitChance(s, side, sk));
      score = effPower(s, side, foe, sk) * hits * eff * stab * hit * (hit < 1 && hasSt(me, 'blind') ? BLIND.dmg : 1);
      const combo = previewCombo(s, side, sk);
      if (combo?.reward && !combo.follow && !combo.risk && combo.power === 1) score *= 1.15;
      if (combo?.follow) score *= 1 + combo.follow;
      if (combo?.spendWet && eff > 0) score = score * 1.35 + 22;
      if (combo?.reward === 'refund' && v.energy <= 2) score += 18;
      if (combo?.risk && hpRatio < .35) score *= .78;
      const other = volOf(s, foe);
      if (sk.id === 'watergun' && (other.wetUntil ?? 0) < s.turn && !isGodHand(tg) && !hasAb(s, tg, 'waterbarrier') &&
          moves.some(k => k && (k === 'bubble' || k === 'waterpulse' || SKILLS[k]?.elem === 'elec'))) score *= 1.85;
      if (eff > 0 && sk.id === 'bubble' && combo?.spendWet && moves.includes('tidewave') && other.stages.spd >= 0) score += 36;
      if (me.form === 'chubby2' && !v.chain?.marks && sk.id === 'wobble' && moves.includes('stunslam')) score += 30;
      if (fx.drain && hpRatio < 0.6) score *= 1.3;
      if (fx.recoil) score *= hpRatio < 0.3 ? 0.5 : 0.85;
      if (fx.selfKO) score *= hpRatio < 0.25 ? 1.3 : 0.25;
      if (sk.elem === 'elec' && eff > 0 && hasAb(s, me, 'chargeChain')) score += (volOf(s, foe).charge ?? 0) + 1 >= chargeCap(s, foe) ? 40 : id === 'hu_1' ? 25 : 8;
      if (id === 'hu_2') score += 12 * Math.min(hasSt(tg, 'para') ? 2 : 1, volOf(s, foe).energy);
      if (id === 'mi_melt' && hasSt(me, 'poison') && !hasSt(tg, 'poison')) score *= .8;
      if (id === 'mi_sap' && hasSt(me, 'poison')) score *= hpRatio < .7 ? 1.5 : 1.15;
      if (id === 'xin_1' && !hasSt(tg, 'glitch') && !collapsed(tg) && !statusImmune(s, tg, 'glitch')) score += 60;
      if (id === 'huan_1' && (v.phantoms ?? 0) < PHANTOMS) score += 25;
      if (id === 'huan_2' && v.phantoms && (v.edgeUntil ?? -1) <= s.turn) score += 40;
      if (id === 'ya_1' && !volOf(s, foe).parasite && !isGodHand(tg)) score += 60;
      if (id === 'ya_3') score += 300 * Math.min(1, (v.essence ?? 0) / Math.max(1, battleMaxHp(s, foe)));
      if (id === 'yan_1' && !tg.status && !statusImmune(s, tg, 'burn')) score += 50;
      if (id === 'yan_3' && hasSt(tg, 'burn')) score += 40 * burnScale(s, foe);
      if (fx.chain?.crit && tg.status === fx.chain.id) score *= 1.5;
      if (v.lockOn) score *= 1.5;
      if (phantomReady(s, foe)) score = 30 - sk.cost * 8; // 會被幻影擋下，先用便宜的招式消耗
    } else {
      if (id === 'yan_2') score = (volOf(s, foe).burn?.up ?? 0) < 2 ? 150 : 40;
      if (id === 'time_stop' || id === 'gaze_fear' && v.turnsIn === 0) score = 130;
      if (id === 'time_back' && (s.hpLog?.at(-1)?.[me.uid] ?? 0) > me.hp) score = 120;
      if (id === 'cloud_dew' && hpRatio < .45) score = 90;
      if (id === 'bone_offer' && hpRatio > .65 && v.stages.atk < 2) score = 100;
      if (fx.heal) score = hpRatio < 0.35 ? 140 : hpRatio < 0.6 ? 50 : 0;
      if (fx.status) score = tg.status && !(fx.status.id === 'poison' && hasSt(tg, 'poison')) ? 0 : 55;
      if (fx.shield) score = v.shield > 0 ? 0 : 35;
      if (fx.stat?.self) score = v.stages[fx.stat.key] >= 2 ? 0 : 38;
      if (id === 'mi_brew') score = !hasSt(me, 'poison') ? 130 : hpRatio < .6 ? 110 : (me.poisonStacks ?? 1) < 6 && v.stages.def < 2 ? 70 : 10;
      if (id === 'bing_glide') score = battleStats(s, foe).spd > battleStats(s, side).spd ? 60 : 0;
      if (me.form === 'oracle' && id === 'harden' && s.turn % 3 === 1 && v.stages.def < 3) score = 105;
      if (fx.energy) score = v.energy <= 1 ? 30 : 5;
      if (fx.charge) score = v.charged || v.energy < 3 ? 0 : 34;
      if (fx.lockOn) score = v.lockOn ? 0 : 30;
      if (fx.counter) score = hpRatio > 0.4 ? 24 : 10;
      if (fx.trap) score = (s.traps?.[foe] ?? 0) > 0 ? 0 : 30;
      if (fx.field) score = s.field?.id === fx.field.id ? 0 : 42;
      if (fx.cleanse && me.status) score = Math.max(score, 60);
    }
    if (!s.pvp && !s.final && !s.godhand) {
      const threat = volOf(s, foe);
      if (fx.shield && !v.shield && (threat.charged || threat.lockOn || hpRatio < 0.5) && s.turn % 3 === 1) score = 85;
      if (fx.charge && !v.charged && v.energy >= 2 && hpRatio > 0.5) score = 78;
      if (sk.power > 0 && sk.elem === 'water' && hasAb(s, tg, 'waterabsorb')) score = 0;
    }
    if (smart) {
      if (saving && hpRatio > 0.4 && sk.cost && !fx.energy) score *= 0.55;
      if (fx.energy && saving) score += 65;
      if (fx.status && !tg.status && !elemImmune(tg, fx.status.id) &&
          options.some(move => move.fx?.chain?.id === fx.status?.id || move.fx?.vsStatus)) score += 50;
      if (fx.stat && !fx.stat.self && volOf(s, foe).stages[fx.stat.key] >= 0) score += 30;
      if (fx.counter && s.lastStrike?.uid === tg.uid && s.turn % 3 === 0) score += 65;
      if (!sk.power && fx.status && statusImmune(s, tg, fx.status.id)) score = 0;
      // 雙重異常或致盲會打斷連段，優先解控；淨化本身仍受能量及持久戰規則限制。
      const cleanse = fx.cleanse && (me.status || me.status2);
      if (cleanse && !s.final) {
        const severe = !!(me.status && me.status2) || [me.status,me.status2].some(x => x==='blind' || x==='glitch');
        score = Math.max(score,severe ? 160 : 75);
      }
      if (!sk.power && s.turn % 3 === 1 && s.turn > 1 && !(cleanse && !s.final)) score = 0;
    }
    // 持久戰不再循環展開回復場地或回復技。對手仍可用吸血攻擊。
    if (!s.pvp && !s.final && !s.godhand && s.turn >= REDUCED_HEALING_TURN && !sk.power &&
        (fx.heal || fx.field?.id === 'grove' || fx.shield)) score = 0;
    if (volOf(s, foe).shield > 0) score *= fx.shieldMult ?? (fx.pierce ? 1 + fx.pierce : 1);
    if (id === 'spark_bank' && v.energy <= 2) score += 35;
    if (fx.pivot === 'stages' && Math.max(v.stages.atk, v.stages.def, v.stages.spd) >= 2 && me.hp < battleMaxHp(s, side) / 2) score = 125;
    if (fx.pivot === 'shield' && v.shield && me.hp < battleMaxHp(s, side) / 2) score = 110;
    score *= 0.8 + next(s.rng) * 0.4;
    if (score > best.score) best = { slot, score };
  });
  return { type: 'skill', slot: best.slot };
}

export function aiForcedSwitch(s: BattleState, side: SideId): number {
  if (tactical(s, side) && !s.final) return bestRelief(s).index;
  return s.sides[side].team.findIndex((m) => m.hp > 0);
}

export const statusLabel = (st: StatusId | null) => (st ? STATUS_NAME[st] : '');
export const elemColor = (e: keyof typeof ELEM) => ELEM[e].color;

/** 「五海歸一」的附加效果：被打中的那隻（場上的夥伴）隨機同時中兩種異常（原本的異常會被覆蓋） */
export const ALL_STATUS: StatusId[] = ['burn', 'para', 'poison', 'freeze', 'glitch', 'sleep', 'blind', 'bleed'];
/** 屬性天生不會中的異常（大絕招無視特性，但不會讓火屬性灼傷之類） */
export function elemImmune(m: Mon, st: StatusId) {
  const e = formOf(m).elems;
  return (st === 'freeze' && e.includes('ice')) || (st === 'burn' && e.includes('fire')) || (st === 'para' && e.includes('elec')) || (st === 'bleed' && e.some((x) => x === 'rock' || x === 'data'));
}
