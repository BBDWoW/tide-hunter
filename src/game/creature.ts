// 生物實例：等級、經驗、HP、技能
import { gelSpecial } from '../data/gels';
import { FORMS, hasAb, type Form, type Stats } from '../data/creatures';
import { RARITY, STAGE_SLOTS } from '../data/types';
import { MOXU_ASCENDED, MOXU_ASCENDED_BOOST } from '../data/moxu';
import { GODHAND_COMPANION, GODHAND_COMPANION_BASIC } from '../data/godhand';
import { SKILLS, type StatusId } from '../data/skills';

import type { HeldId } from '../data/held';
export interface Mon {
  blessed?: boolean; materials?: string[]; originHp?: number;
  soulBonus?: number;
  soulHp?: number;
  soulAtk?: number;
  met?: { day: string; zone: string };
  uid: string;
  form: string;
  lv: number;
  xp: number;
  hp: number;
  skills: string[];
  status: StatusId | null;
  deepFrost?: boolean; // 絕對零度多封鎖一次出招
  frostLock?: boolean; // 兩格異常都在使用時，仍可冰凍一次
  chill?: number; // 寒氣隨夥伴保留到本場結束，五層轉為冰凍
  poisonStacks?: number; // 兩格異常共用一份毒層，剩餘時間由所在的格子記錄
  statusTurns?: number; // 異常狀態剩幾回合（灼傷、中毒、流血、麻痺、致盲、資料錯亂）
  status2?: StatusId | null; // 第二個異常（只有統領者的大絕招「五海歸一」會造成）
  status2Turns?: number;
  ult?: number; // 大招能量條 0–100（同一趟冒險中保留，回港歸零）
  boss?: boolean;
  wild?: boolean; // 野生個體能力值較低；被收服後就會恢復正常
  bayId?: string; // 從棲息灣帶出來的夥伴
  bond?: number; // 羈絆值（經驗加成）
  evoBonus?: number; // 進化記憶：提早幾級進化
  legacy?: string; // 從棲息灣帶來的傳承技能
  known?: string[]; // 學會但沒裝上的技能（技能槽滿時學到的）
  pendingLearn?: string[]; // 升級時可學、還沒處理的技能（營地、事件升級的，下一次戰後結算再問）
  iv?: number[]; // 個體值：[HP, 攻擊, 防禦, 速度]，各 -10～+10（%）
  style?: { atk: number; guard: number }; // 戰鬥風格：用攻擊技／變化技的次數（決定分支進化）
  mutant?: boolean; // 異變個體：顏色不同、個體值較好
  size?: number; // 體型：比同種標準大幾倍（被收服時決定，見 size.ts）
  held?: HeldId; // 攜帶道具
  oracleBlessings?: number; // 本次航行所得的卜紋祝福
  pusenHpUpdated?: boolean; // 舊航程只補一次固定生命加成
  moxuHpDoubled?: boolean; // 舊航程的剩餘 HP 只換算一次
  moxuGift?: boolean; // 專屬默旭可在冒險中覺醒
  hidden?: boolean; // 連線對戰：對手還沒上場的夥伴，伺服器只送佔位資料
  hpFixed?: number; // 固定最大 HP（神之手：對手的 1000 倍）
}

export const MUTANT_CHANCE = 1 / 30;
/** 變成異變個體：換色、每項個體值至少 +3 */
export function makeMutant(m: Mon) {
  m.mutant = true;
  m.iv = (m.iv ?? [0, 0, 0, 0]).map((v) => Math.max(v, 3));
  m.hp = maxHp(m);
}
export { recolorOf } from '../data/creatures';

export const IV_RANGE = 10;
/** 產生隨機個體值；rng 不給就用 Math.random */
export function rollIv(rnd: () => number = Math.random): number[] {
  return [0, 1, 2, 3].map(() => Math.round(rnd() * IV_RANGE * 2 - IV_RANGE));
}
/** 個體評價：1～5 顆星 */
export function ivStars(iv?: number[]): number {
  if (!iv) return 3;
  const avg = iv.reduce((a, b) => a + b, 0) / iv.length;
  return Math.max(1, Math.min(5, Math.round(((avg + IV_RANGE) / (IV_RANGE * 2)) * 4) + 1));
}
export const IV_LABELS = ['HP', '攻擊', '防禦', '速度'];

// 分支進化：變化技使用比例達到這個值就走守護型
export const GUARD_THRESHOLD = 0.35;
export function styleRatio(m: Mon): number {
  const st = m.style; if (!st || st.atk + st.guard === 0) return 0;
  return st.guard / (st.atk + st.guard);
}
export const styleOf = (m: Mon): 'atk' | 'guard' => (styleRatio(m) >= GUARD_THRESHOLD ? 'guard' : 'atk');

let uidCounter = 0;
export const newUid = () => `m${Date.now().toString(36)}${(uidCounter++).toString(36)}`;

export const WILD_MULT = 0.82;
/** 夥伴版默旭（moxuGift）的生命、攻擊、防禦倍率 */
export const MOXU_GIFT_BOOST = 1.5;

export const formOf = (m: Mon): Form => FORMS[m.form];

export function statsOf(m: Mon): Stats {
  const f = formOf(m), L = m.lv;
  const mult = RARITY[(m.boss && f.bossRarity) || f.rarity].mult * (m.wild && !m.boss ? WILD_MULT : 1);
  const iv = (i: number) => 1 + (m.iv?.[i] ?? 0) / 100;
  const s = (b: number, i: number) => Math.floor(((b * 2 * L) / 50 + 5) * mult * iv(i));
  let hp = Math.floor(((f.base.hp * 2 * L) / 50 + L + 10) * mult * iv(0));
  if (hasAb(f, 'colossal')) hp = Math.floor(hp * 1.6);
  const formBoost = m.form === MOXU_ASCENDED ? MOXU_ASCENDED_BOOST : 1;
  // 潮位倍率會另存為 hpFixed，避免重複扣減。
  if (m.form === 'soul_taker') hp = Math.round(hp * .65);
  hp = m.hpFixed ?? Math.round(hp * formBoost);
  const blessings = m.oracleBlessings ?? 0;
  // 兩種夥伴形態沿用原本攻防倍率，生命在原先取整後再翻倍。
  const gift = m.moxuGift && (m.form === 'tide_moxu' || m.form === MOXU_ASCENDED) ? MOXU_GIFT_BOOST : 1;
  if (m.hpFixed == null) hp = Math.round(hp * gift);
  hp = Math.round(hp * (1 + blessings * 0.1));
  if (gift !== 1 && m.hpFixed == null) hp *= 2;
  const boost = 1 + (m.soulBonus ?? 0);
  const stat = (x: number) => Math.round(x * boost);
  // 固定加成不受等級、個體值影響，已固定上限的對手不重複計算。
  const extraHp = m.form === 'pusen' && m.hpFixed == null ? 100 : 0;
  return { hp: stat(hp) + extraHp + (m.originHp ?? 0) + (m.soulHp ?? 0), atk: stat(Math.round(s(f.base.atk, 1) * formBoost * gift)) + (m.soulAtk ?? 0), def: stat(Math.round(s(f.base.def, 2) * formBoost * gift * (1 + blessings * 0.2))), spd: stat(Math.round(s(f.base.spd, 3) * formBoost)) };
}
export const maxHp = (m: Mon) => statsOf(m).hp;

/** 調整敵方生命上限，保留遭遇時的剩餘生命比例。 */
export function scaleEnemyHp(m: Mon, multiplier: number): Mon {
  const before = maxHp(m);
  const blessing = 1 + (m.oracleBlessings ?? 0) * 0.1;
  const hpFixed = Math.round((m.hpFixed ?? before / blessing) * multiplier);
  const hp = Math.round(m.hp * Math.round(hpFixed * blessing) / before);
  return { ...m, hpFixed, hp: m.hp > 0 ? Math.max(1, hp) : 0 };
}

// 往回找祖先形態，取得完整的技能學習表
export function ancestryOf(formId: string): Form[] {
  const chain: Form[] = [FORMS[formId]];
  let cur = formId;
  for (let guard = 0; guard < 5; guard++) {
    const parent = Object.values(FORMS).find((f) => f.evolve?.some((e) => e.to === cur));
    if (!parent) break;
    chain.unshift(parent);
    cur = parent.id;
  }
  return chain;
}

const seaPartners = new Set(['verdigris_bell', 'dawn_whale', 'jade_eel', 'red_pupil', 'hour_dragon']);
function startingSkills(formId: string, lv: number, boss: boolean): string[] {
  const f = FORMS[formId];
  if (seaPartners.has(formId)) return f.learn.map(([, id]) => id);
  // 依學會的等級排序（同等級維持原本順序），最後幾招就是最近學會的
  const learned: [number, string][] = [];
  for (const anc of ancestryOf(formId)) for (const [l, sk] of anc.learn) if (l <= lv && !learned.some((x) => x[1] === sk)) learned.push([l, sk]);
  const known = learned.map((x, i) => [x[0], i, x[1]] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
  const basic = pickBasic(formId, known);
  // 第 1 格是普攻，其他 3 格放最近學會的技能（沒學到的就空著）
  // 霸主例外：用設計好的 4 招招式組
  // 靈龜初始保留招牌大招，高等級加入的夥伴可以在隊伍面板換上已解鎖的招式。
  // 保留史萊姆各族已解鎖的招牌連招，其餘招式仍可在隊伍頁選用。
  const loadout = (f.family === 'bing' || f.family === 'mi' || gelSpecial.has(f.family + '3')) ? [...known.filter(id => !id.startsWith(f.family + '_')), ...known.filter(id => id.startsWith(f.family + '_'))]
    : formId === 'oracle' ? f.learn.filter(([level]) => level === 1).map(([, id]) => id) : known;
  if (boss) return known.slice(-STAGE_SLOTS[f.stage]);
  const moves = [basic, ...loadout.filter(id => id !== basic).slice(-(STAGE_SLOTS[f.stage] - 1))];
  // 只調整新加入的完全體，保留既有隊伍手選招式與所有普攻欄。
  if (!gelSpecial.has(formId) && !f.secret && !f.evolve?.length && moves.length === 4 && formId !== 'oracle') {
    const attacks = moves.filter(id => SKILLS[id].power);
    const pool = [...known].reverse().filter(id => !moves.includes(id));
    if (attacks.length === 1) {
      const strike = pool.find(id => SKILLS[id].power > 0);
      if (strike) moves[1] = strike;
    } else if (attacks.length === 4) {
      const setup = pool.find(id => !SKILLS[id].power && !SKILLS[id].fx?.selfKO);
      // 留下能引爆潮濕或異常、消耗積重與收尾的攻擊。
      const slot = moves.findIndex((id, i) => i > 0 && i < 3 && !SKILLS[id].fx?.chain &&
        !['bubble', 'waterpulse', 'tidewave', 'stunslam'].includes(id));
      if (setup && slot > 0) moves[slot] = setup;
    }
  }
  return moves;
}

export function makeMon(formId: string, lv: number, boss = false, wild = false, rnd?: () => number): Mon {
  const m: Mon = { uid: newUid(), form: formId, lv, xp: 0, hp: 0, skills: startingSkills(formId, lv, boss), status: null, boss, wild, iv: boss ? [0, 0, 0, 0] : rollIv(rnd) };
  if (m.form === 'pusen') m.pusenHpUpdated = true;
  m.hp = maxHp(m);
  return m;
}

/** 依收服後的等級配置技能，保留個體值、異變與剩餘生命比例。 */
export function recruitCaughtMon(enemy: Mon, legendCatch = false): Mon {
  const lv = Math.max(1, enemy.lv - 3);
  const mon: Mon = { ...enemy, lv, wild: false, deepFrost: undefined, frostLock: undefined, chill: undefined, poisonStacks: undefined, status: null, statusTurns: undefined, status2: null, status2Turns: 0, hpFixed: undefined, ult: 0,
    skills: startingSkills(enemy.form, lv, false) };
  // 無聲的海：只在收服時將不足五星的個體值映射至 +8～+10，不改動野生對手。
  if (legendCatch && formOf(enemy).rarity === 'SSR' && ivStars(enemy.iv) < 5) {
    mon.iv = (enemy.iv ?? [0, 0, 0, 0]).map(v => 9 + Math.round(v / IV_RANGE));
  }
  mon.hp = Math.max(1, Math.round(maxHp(mon) * enemy.hp / maxHp(enemy)));
  return mon;
}

/** 閃避率、格擋率：看種族的速度與防禦（2%～15%） */
const clampRate = (v: number) => Math.max(2, Math.min(15, v)) / 100;
export const dodgeRate = (f: Form) => clampRate((f.base.spd - 40) / 6);
export const blockRate = (f: Form) => clampRate((f.base.def - 40) / 6);

/** 等級上限 */
export const MAX_LV = 30;
export const xpToNext = (lv: number) => 15 + lv * 8;
export function xpReward(enemy: Mon): number {
  const f = formOf(enemy);
  return Math.floor((20 + enemy.lv * 6) * RARITY[(enemy.boss && f.bossRarity) || f.rarity].mult * (enemy.boss ? 2 : 1));
}

export interface LevelResult { levels: number; learnable: string[]; evolveTo: string | null }

// 加經驗並升級；回傳本次升了幾級、可學的新技能、是否可進化
export function gainXp(m: Mon, amount: number, zone?: string): LevelResult {
  const res: LevelResult = { levels: 0, learnable: [], evolveTo: null };
  m.xp += amount;
  while (m.xp >= xpToNext(m.lv) && m.lv < MAX_LV) {
    const before = maxHp(m);
    m.xp -= xpToNext(m.lv);
    m.lv++;
    res.levels++;
    if (m.hp > 0) m.hp += maxHp(m) - before;
    for (const [l, sk] of formOf(m).learn) if (l === m.lv && !m.skills.includes(sk)) {
      res.learnable.push(sk);
      if (!(m.pendingLearn ??= []).includes(sk)) m.pendingLearn.push(sk);
    }
  }
  res.evolveTo = evolveTarget(m, zone);
  return res;
}

export function evolveTarget(m: Mon, zone?: string): string | null {
  const ready = (formOf(m).evolve ?? []).filter((e) => m.lv >= e.level - (m.evoBonus ?? 0) && (!e.zone || e.zone === zone));
  if (!ready.length) return null;
  // 環境進化優先：在指定區域進化會變成地區形態
  const env = ready.find((e) => e.zone);
  if (env) return env.to;
  // 有分支時，依戰鬥風格選擇
  const st = styleOf(m);
  return (ready.find((e) => e.style === st) ?? ready.find((e) => !e.style && !e.zone) ?? ready[0]).to;
}

/** 取新型態可學的最新兩招，依學習等級呈現。 */
export function evolutionMoves(m: Mon, from: string): string[] {
  // 進化前就學得到的招式不再重問一次：只問「新型態才有」的招式，最多 2 招（最新的）
  const before = new Set(ancestryOf(from).flatMap((f) => f.learn.map(([, sk]) => sk)));
  return formOf(m).learn
    .filter(([level, skill]) => level <= m.lv && !m.skills.includes(skill) && !before.has(skill))
    .sort(([a], [b]) => a - b)
    .slice(-2)
    .map(([, skill]) => skill);
}

// 進化：換形態、按比例保留 HP。
export function evolve(m: Mon, to: string) {
  const ratio = m.hp / maxHp(m);
  m.form = to;
  m.hp = Math.max(1, Math.round(maxHp(m) * ratio));
}

export const skillSlots = (m: Mon) => STAGE_SLOTS[formOf(m).stage];
/** 這隻夥伴目前學會、可以裝上的所有技能：[學會等級（0＝傳承或其他來源）, 技能] */
export function skillPool(m: Mon): [number, string][] {
  const out: [number, string][] = [];
  const add = (l: number, id: string | null | undefined) => { if (id && SKILLS[id] && id !== 'oracle_tide' && !out.some((x) => x[1] === id)) out.push([l, id]); };
  for (const anc of ancestryOf(m.form)) for (const [l, id] of anc.learn) if (l <= m.lv) add(l, id);
  for (const id of [m.legacy, ...(m.known ?? []), ...m.skills]) add(0, id);
  return out;
}
/** 學會新技能：有空位就裝上，滿了就收進已學會的技能，之後可在隊伍裡換上。回傳是否已裝上 */
export function learnSkill(m: Mon, id: string): boolean {
  if (m.skills.includes(id)) return true;
  if (m.skills.length < skillSlots(m)) { m.skills.push(id); return true; }
  if (!(m.known ??= []).includes(id)) m.known.push(id);
  return false;
}

// ── 普攻：不耗能量的攻擊技，固定在第 1 格、不能被忘記 ──
export const isBasicAttack = (id: string) => id !== 'oracle_tide' && id !== 'moxu_convergence' && id !== 'gh_toss' && !!SKILLS[id] && SKILLS[id].cost === 0 && SKILLS[id].power > 0;
/** 這隻生物的普攻：優先選本系的不耗能攻擊，都沒有就是「撞擊」 */
export function pickBasic(formId: string, known: string[]): string {
  const elems = FORMS[formId].elems;
  return known.find((id) => isBasicAttack(id) && SKILLS[id].elem && elems.includes(SKILLS[id].elem!)) ?? known.find(isBasicAttack) ?? 'tackle';
}
/** 舊存檔：確保第 1 格是普攻 */
export function ensureBasic(m: Mon) {
  // 舊預覽存檔仍帶著共用招式
  if (seaPartners.has(m.form) && !m.skills.includes(FORMS[m.form].learn[0][1])) m.skills = startingSkills(m.form, m.lv, false);
  if (m.form === GODHAND_COMPANION) {
    if (m.skills[0] && isBasicAttack(m.skills[0])) m.skills[0] = GODHAND_COMPANION_BASIC;
    else m.skills.unshift(GODHAND_COMPANION_BASIC);
    return;
  }
  if (m.skills.length && isBasicAttack(m.skills[0])) return;
  const i = m.skills.findIndex(isBasicAttack);
  if (i > 0) { const [b] = m.skills.splice(i, 1); m.skills.unshift(b); return; }
  const known: string[] = [];
  for (const anc of ancestryOf(m.form)) for (const [l, sk] of anc.learn) if (l <= m.lv) known.push(sk);
  m.skills.unshift(pickBasic(m.form, known));
  if (m.skills.length > skillSlots(m)) m.skills.splice(1, 1); // 擠掉最早的那招
}
