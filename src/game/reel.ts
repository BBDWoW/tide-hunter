// 收線的物理（不含畫面）：Reel.tsx 每一格呼叫 step()；tools/sim/reel.ts 用同一套規則估算成功率。
// 按住讓捕捉區往右，放開往左；魚在區內進度上升、張力下降，在區外張力上升。進度滿就成功，張力滿就斷線。
// 掙扎：稀有以上的魚會換招——衝刺（衝到另一邊）、潛到海底（看不清楚、游得慢）、跳出水面（在金色區域按一下）。
import { RARITY, type Rarity } from '../data/types';

export type Struggle = 'dash' | 'dive' | 'jump';
/** 各稀有度會用的掙扎招式（普通、優良不掙扎） */
export const STRUGGLE: Record<Rarity, Struggle[]> = { UR: [], N: [], B: [], A: ['dash', 'jump'], S: ['dash', 'dive', 'jump'], SSR: ['dash', 'dive', 'jump'] };
const STRUGGLE_GAP: Record<Rarity, number> = { UR: 0, N: 0, B: 0, A: 4.2, S: 3.4, SSR: 2.6 };
/** 跳出水面：預告多久、在空中多久、金色區域在空中時間的哪一段 */
export const JUMP = { tele: 0.7, air: 0.8, sweet: [0.5, 0.8] as const };
const DUR: Record<Struggle, number> = { dash: 1.1, dive: 1.8, jump: JUMP.tele + JUMP.air };

export type Shown = { k: Struggle; air?: boolean } | null;
export interface ReelStep { shown?: Shown; judged?: boolean; end?: boolean }

export function reelZoneWidth(rarity: Rarity, hpRatio: number, hasStatus: boolean, zoneBonus = 0) {
  const base = Math.max(0.1, Math.min(0.5, 0.15 + 0.34 * (1 - hpRatio) + (hasStatus ? 0.06 : 0) - RARITY[rarity].reel * 0.25));
  return Math.min(0.6, base * (1 + zoneBonus)) * 0.8;
}

export function reelSim({ rarity, hpRatio, w, random, struggle = true }: { rarity: Rarity; hpRatio: number; w: number; random: () => number; struggle?: boolean }) {
  const reel = RARITY[rarity].reel;
  const st = { zx: 0.5, zv: 0, fx: 0.5, ft: 0.5, timer: 0, prog: 25, ten: 0, t: 0, inZ: false };
  const moves = struggle ? STRUGGLE[rarity] : [];
  const gap = () => STRUGGLE_GAP[rarity] * (0.8 + 0.6 * random()) * (1.4 - 0.4 * hpRatio); // 越虛弱越少掙扎
  let mv: { k: Struggle; t: number; judged?: boolean; air?: boolean } | null = null;
  let nextMv = moves.length ? 1.6 + random() * 1.4 : Infinity, prevHold = false, tenSum = 0, tenT = 0;
  let done: boolean | null = null;

  /** 推進 dt 秒；hold：現在有沒有按住 */
  function step(dt: number, hold: boolean): ReelStep {
    const out: ReelStep = {};
    if (done != null) return out;
    st.t += dt;
    const press = hold && !prevHold; prevHold = hold;
    if (!mv && st.t >= nextMv && st.prog < 88 && moves.length) {
      const k = moves[Math.floor(random() * moves.length)];
      mv = { k, t: 0 };
      if (k === 'dash') st.ft = st.zx < 0.5 ? 0.95 : 0.05; // 往捕捉區的另一邊衝
      out.shown = { k };
    }
    let air = false;
    const judge = (ok: boolean) => {
      mv!.judged = true; out.judged = ok;
      if (ok) { st.prog = Math.min(99, st.prog + 8); st.ten = Math.max(0, st.ten - 12); }
      else st.ten += 26 + reel * 20;
    };
    if (mv) {
      mv.t += dt;
      if (mv.k === 'jump') {
        air = mv.t >= JUMP.tele;
        if (air && !mv.air) { mv.air = true; out.shown = { k: 'jump', air: true }; }
        const c = (mv.t - JUMP.tele) / JUMP.air;
        if (air && press && !mv.judged) judge(c >= JUMP.sweet[0] && c <= JUMP.sweet[1]);
      }
      if (mv.t >= DUR[mv.k]) {
        if (mv.k === 'jump' && !mv.judged) judge(false);
        mv = null; nextMv = st.t + gap(); out.shown = null; air = false;
      }
    }
    st.zv += (hold ? 2.8 : -2.8) * dt; st.zx += st.zv * dt;
    const lo = w / 2, hi = 1 - w / 2;
    if (st.zx < lo) { st.zx = lo; st.zv *= -0.3; } if (st.zx > hi) { st.zx = hi; st.zv *= -0.3; }
    const k = mv?.k;
    st.timer -= dt;
    if (st.timer <= 0 && k !== 'dash' && k !== 'jump') { st.ft = 0.05 + random() * 0.9; st.timer = (0.4 + random() * 0.9) / (1 + reel * 2) * (k === 'dive' ? 0.9 : 1); }
    if (k !== 'jump') st.fx += (st.ft - st.fx) * Math.min(1, dt * (1.6 + reel * 5) * (k === 'dash' ? 3.2 : k === 'dive' ? 1.15 : 1));
    st.inZ = Math.abs(st.fx - st.zx) < w / 2;
    if (air) st.ten += (15 + reel * 22) * dt; // 跳在空中：進度停住，張力慢慢上升
    else if (st.inZ) { st.prog += 24 * dt; st.ten = Math.max(0, st.ten - 30 * dt); }
    else { st.ten += (30 + reel * 45) * (k === 'dash' ? 1.5 : 1) * dt; st.prog = Math.max(0, st.prog - 5 * dt); }
    tenSum += st.ten * dt; tenT += dt;
    if (st.prog >= 100) done = true;
    else if (st.ten >= 100) done = false;
    if (done != null) out.end = done;
    return out;
  }
  return {
    st, step,
    /** 現在的招式（畫面用：dash／dive／jump／air） */
    move: () => (mv ? (mv.k === 'jump' && mv.air ? 'air' : mv.k) : ''),
    /** 跳出水面時游標的位置 0–1 */
    cursor: () => (mv?.k === 'jump' ? Math.max(0, Math.min(1, (mv.t - JUMP.tele) / JUMP.air)) : 0),
    /** 收線品質 0–1：張力壓得越低越高 */
    quality: () => 1 - Math.min(1, tenSum / Math.max(0.1, tenT) / 100),
    done: () => done,
  };
}
