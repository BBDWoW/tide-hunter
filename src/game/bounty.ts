// 懸賞委託：港口每天貼出三張委託（簡單／中等／困難），出海的成果在回港結算時累加進度，到港口領取珍珠。
import { ELEM, type Elem } from '../data/types';
import { FORMS } from '../data/creatures';
import type { Mon } from './creature';
import type { Meta } from './meta';
import { ZONES, todayKey, totalStation, type RunState } from './run';

/** 一趟冒險裡累計的委託相關數字（存在 RunState.tally） */
export interface Tally {
  catch?: number;
  rare?: number; // 收服 A 級以上
  elems?: Partial<Record<Elem, number>>;
  win?: number;
  elite?: number; // 菁英或船隊
  boss?: number; // 霸主或守護者
  chest?: number; // 開到寶箱（不算垃圾）
}

export type BountyKind = 'catch' | 'elem' | 'rare' | 'win' | 'elite' | 'boss' | 'chest' | 'station';
export interface Bounty { kind: BountyKind; tier: 0 | 1 | 2; goal: number; elem?: Elem }
export interface BountyBoard { day: string; prog: number[]; claimed: boolean[]; bonus?: boolean }

export const BOUNTY_REWARD = [30, 60, 120] as const;
export const BOUNTY_BONUS = 60; // 三張都領完的額外獎勵
export const BOUNTY_TIER = ['簡單', '中等', '困難'] as const;

const POOL: Bounty[][] = [
  [{ kind: 'catch', tier: 0, goal: 3 }, { kind: 'win', tier: 0, goal: 6 }, { kind: 'chest', tier: 0, goal: 2 }, { kind: 'station', tier: 0, goal: 8 }],
  [{ kind: 'elem', tier: 1, goal: 3 }, { kind: 'elite', tier: 1, goal: 2 }, { kind: 'rare', tier: 1, goal: 1 }, { kind: 'win', tier: 1, goal: 15 }],
  [{ kind: 'boss', tier: 2, goal: 2 }, { kind: 'station', tier: 2, goal: 22 }, { kind: 'catch', tier: 2, goal: 8 }, { kind: 'rare', tier: 2, goal: 3 }],
];

/** 第一片海域一定會經過，委託指定的屬性只從那裡常見的屬性挑，保證當天做得到 */
let elems: Elem[] | undefined;
export const bountyElems = () => elems ??= (Object.keys(ELEM) as Elem[]).filter(e =>
  ZONES.shallows.pool.filter(id => FORMS[id] && ['N', 'B'].includes(FORMS[id].rarity) && FORMS[id].elems.includes(e)).length >= 2);

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** 這一天的三張委託（同一天每個玩家都一樣） */
export function bountiesFor(day: string): Bounty[] {
  const h = hash(`bounty:${day}`);
  return POOL.map((list, tier) => {
    const b = { ...list[(h >>> (tier * 5)) % list.length] };
    if (b.kind === 'elem') { const list = bountyElems(); b.elem = list[(h >>> 17) % list.length]; };
    return b;
  });
}

export function bountyText(b: Bounty): string {
  switch (b.kind) {
    case 'catch': return `收服 ${b.goal} 隻夥伴`;
    case 'elem': return `收服 ${b.goal} 隻${ELEM[b.elem!].name}屬性夥伴`;
    case 'rare': return `收服 ${b.goal} 隻 A 級以上的夥伴`;
    case 'win': return `打贏 ${b.goal} 場戰鬥`;
    case 'elite': return `打倒 ${b.goal} 次菁英或船隊`;
    case 'boss': return `打倒 ${b.goal} 隻霸主或守護者`;
    case 'chest': return `釣到 ${b.goal} 個寶箱`;
    case 'station': return `單趟冒險抵達第 ${b.goal} 站`;
  }
}

/** 今天的委託板（換日就重新開始） */
export function boardOf(meta: Meta, day = todayKey()): BountyBoard {
  return meta.bounty?.day === day ? meta.bounty : { day, prog: [0, 0, 0], claimed: [false, false, false] };
}

/** 這趟冒險對某張委託貢獻的數字 */
function gain(b: Bounty, run: RunState): number {
  const t = run.tally ?? {};
  switch (b.kind) {
    case 'catch': return t.catch ?? 0;
    case 'elem': return t.elems?.[b.elem!] ?? 0;
    case 'rare': return t.rare ?? 0;
    case 'win': return t.win ?? 0;
    case 'elite': return t.elite ?? 0;
    case 'boss': return t.boss ?? 0;
    case 'chest': return t.chest ?? 0;
    case 'station': return totalStation(run);
  }
}

/** 加上這趟冒險後的進度（不寫入存檔，結算畫面預覽用） */
export function progressWith(meta: Meta, run: RunState | null, day = todayKey()): number[] {
  const board = boardOf(meta, day);
  return bountiesFor(day).map((b, i) => {
    const add = run ? gain(b, run) : 0;
    const v = b.kind === 'station' ? Math.max(board.prog[i], add) : board.prog[i] + add;
    return Math.min(b.goal, v);
  });
}

/** 回港結算時呼叫一次：把這趟冒險的成果寫進今天的委託板 */
export function settleBounty(meta: Meta, run: RunState, day = todayKey()) {
  meta.bounty = { ...boardOf(meta, day), prog: progressWith(meta, run, day) };
}

export const bountyDone = (meta: Meta, i: number, day = todayKey()) => boardOf(meta, day).prog[i] >= bountiesFor(day)[i].goal;
export function bountyClaimable(meta: Meta, day = todayKey()) {
  const board = boardOf(meta, day);
  return board.claimed.filter((c, i) => !c && bountyDone(meta, i, day)).length + (canClaimBonus(meta, day) ? 1 : 0);
}
export const canClaimBonus = (meta: Meta, day = todayKey()) => { const b = boardOf(meta, day); return !b.bonus && b.claimed.every(Boolean); };

/** 領取第 i 張委託（i = 3 是全部完成的額外獎勵）。成功時回傳拿到的珍珠 */
export function claimBounty(meta: Meta, i: number, day = todayKey()): number {
  const board = { ...boardOf(meta, day) };
  board.claimed = [...board.claimed];
  let pearls = 0;
  if (i === 3) {
    if (!canClaimBonus(meta, day)) return 0;
    board.bonus = true; pearls = BOUNTY_BONUS;
  } else {
    if (board.claimed[i] || !bountyDone(meta, i, day)) return 0;
    board.claimed[i] = true; pearls = BOUNTY_REWARD[bountiesFor(day)[i].tier];
  }
  meta.bounty = board;
  meta.pearls += pearls;
  meta.totalPearls += pearls;
  return pearls;
}

// ── 冒險途中記錄 ──
const tallyOf = (run: RunState) => run.tally ??= {};
export function tallyCatch(run: RunState, mon: Pick<Mon, 'form'>) {
  const t = tallyOf(run), f = FORMS[mon.form];
  t.catch = (t.catch ?? 0) + 1;
  if (f && !['N', 'B'].includes(f.rarity)) t.rare = (t.rare ?? 0) + 1;
  for (const e of f?.elems ?? []) (t.elems ??= {})[e] = (t.elems[e] ?? 0) + 1;
}
export function tallyWin(run: RunState, kind: { elite?: boolean; boss?: boolean }) {
  const t = tallyOf(run);
  t.win = (t.win ?? 0) + 1;
  if (kind.elite) t.elite = (t.elite ?? 0) + 1;
  if (kind.boss) t.boss = (t.boss ?? 0) + 1;
}
export function tallyChest(run: RunState) { const t = tallyOf(run); t.chest = (t.chest ?? 0) + 1; }
