import { active, type BattleState, type BEvent } from './battle';
import type { Meta } from './meta';

export type ReplayFrame = {
  turn: number;
  forms: string[];
  hp: number[];
  moves: { side: number; skill: string }[];
  damage: number[];
  dealt?: number; // 敵方實際損血中扣除自爆、反作用力與環境傷害
  healing: number[];
  knockout: boolean;
};

export function frameOf(state: BattleState, events: BEvent[], turn: number): ReplayFrame {
  const pair = [active(state, 0), active(state, 1)];
  const frame: ReplayFrame = {
    turn, forms: pair.map(m => m.form), hp: pair.map(m => m.hp),
    moves: [], damage: [0,0], dealt: 0, healing: [0,0], knockout: false,
  };
  const heals = new Set<string>();
  for (const e of events) {
    if (e.t === 'use') frame.moves.push({ side: e.side, skill: e.skill });
    if (e.t === 'dmg') {
      frame.damage[e.side] += e.amount;
      if (e.side === 1 && !e.uncredited) frame.dealt = (frame.dealt ?? 0) + e.amount;
    }
    if (e.t === 'heal') {
      frame.healing[e.side] += e.amount;
      heals.add([e.side, e.hp, e.amount].join('/'));
    }
    // 在場夥伴使用藥膏時，同時發出 heal 與 item。
    if (e.t === 'item' && !heals.delete([e.side, e.hp, e.hp - e.from].join('/'))) {
      frame.healing[e.side] += Math.max(0, e.hp - e.from);
    }
    if (e.t === 'faint') frame.knockout = true;
  }
  return frame;
}

/** 強制上場不消耗回合。暗礁傷害與再度倒下歸入剛結束的回合，保留原擊倒畫面。 */
export function recordFrame(frames: ReplayFrame[], state: BattleState, events: BEvent[], turn: number, forced: boolean) {
  const frame = frameOf(state, events, turn);
  const previous = frames.at(-1);
  if (!forced || !previous) {
    frames.push(frame);
    return;
  }
  for (const side of [0, 1]) {
    previous.damage[side] += frame.damage[side];
    previous.healing[side] += frame.healing[side];
  }
  previous.dealt = (previous.dealt ?? 0) + (frame.dealt ?? 0);
  previous.knockout ||= frame.knockout;
}

export const seasonKey = () => new Date().toISOString().slice(0, 7);
export function saveMatch(meta: Meta, frames: ReplayFrame[], fair: boolean, result: 'win'|'lose'|'draw') {
  if (!frames.length) return;
  const stats = meta.matchStats ??= { games: 0, turns: 0, wins: 0, moves: {} };
  stats.games++;
  stats.turns += frames.at(-1)!.turn;
  if (result === 'win') stats.wins++;
  for (const frame of frames) {
    for (const {side, skill} of frame.moves) {
      if (side === 0) stats.moves[skill] = (stats.moves[skill] ?? 0) + 1;
    }
  }
  meta.lastMatch = frames.slice(-100);
  if (!fair) return;
  const month = seasonKey();
  if (meta.season?.month !== month) meta.season = { month, points: 1000, games: 0 };
  meta.season.games++;
  meta.season.points = Math.max(0, meta.season.points + (result === 'win' ? 20 : result === 'lose' ? -20 : 0));
}
