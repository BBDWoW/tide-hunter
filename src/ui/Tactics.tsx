import { canIntercept, active, effSpeed, godHandLockedAction, skillFor, volOf, type BattleState, type Action, type SideId } from '../game/battle';
import type { Skill } from '../data/skills';
import { ELEM } from '../data/types';

export function initiative(bs: BattleState, slot: number, enemy?: Action) {
  if (bs.pvp || !enemy) return '';
  const priority = (side: SideId, chosen: Action) => {
    const action = godHandLockedAction(bs, side, chosen);
    if (canIntercept(bs, side, action, side === 0 ? enemy : { type: 'skill', slot })) return 11;
    if (action.type !== 'skill') return action.type === 'pass' ? 9 : 10;
    const rush = (!bs.final || side === 0) && volOf(bs, side).firstTurn === bs.turn;
    return (skillFor(active(bs, side), action.slot, bs).fx?.priority ?? 0) + (rush ? 5 : 0);
  };
  const delta = priority(0, { type: 'skill', slot }) - priority(1, enemy)
    || (effSpeed(bs, 0) - effSpeed(bs, 1)) * (bs.domain === 'void' ? -1 : 1);
  return delta > 0 ? '我方先動' : delta < 0 ? '對手先動' : '同速隨機';
}

export const statusHelp = {
  burn: '灼傷降低攻擊，每回合失去生命。',
  poison: '中毒首層 3 回合，每回合扣 1%，每層再加 1.8 個百分點。先扣護盾。',
  bleed: '流血每回合失去生命。',
  para: '麻痺使速度減半，可能無法行動。',
  blind: '致盲使命中減半，打中時傷害 ×1.3，換下即可解除。',
  sleep: '睡眠時無法行動，防禦上升。',
  freeze: '冰凍會阻止下一次出招，隨後解凍。',
  glitch: '四格招式有 30% 機率改用其他可用攻擊，必中自己。累計 3 次轉為資料崩解，大招除外。',
  collapse: '資料崩解期間，被動與自身加成失效，能力下降仍有效。',
};

const glyphs = {
  water: [8,8,28,28,62,46,28], fire: [4,12,45,63,55,54,28],
  grass: [1,15,31,61,58,20,32], elec: [6,12,24,62,12,24,16],
  ice: [8,42,28,127,28,42,8], rock: [12,30,55,103,111,62,0],
  spirit: [28,54,127,85,127,85,34], fly: [3,15,63,30,60,24,32],
  dark: [14,24,48,48,49,31,14], data: [119,85,119,0,117,84,119],
  holy: [8,28,8,119,8,28,8], neutral: [8,20,34,73,34,20,8],
};

const moveGlyph: Record<string, number[]> = {
  watergun: [0, 2, 9, 127, 9, 2, 0],
  bubble: [6, 9, 9, 54, 72, 72, 48],
  bubbleguard: [28, 99, 73, 85, 42, 20, 8],
  waterpulse: [8, 36, 82, 73, 82, 36, 8],
  bubblebarrage: [3, 3, 24, 25, 97, 96, 4],
  tackle: [16, 73, 36, 114, 36, 73, 16],
  icewall: [0, 119, 119, 0, 93, 93, 127],
  blizzard: [18, 9, 62, 0, 126, 36, 8],
  scanlock: [99, 65, 8, 28, 8, 65, 99],
  vinebind: [18, 59, 26, 44, 24, 52, 66],
};

export function SkillMark({ skill }: { skill: Skill }) {
  const rows = moveGlyph[skill.id] ?? glyphs[skill.elem ?? 'neutral'];
  const color = skill.elem ? ELEM[skill.elem].color : '#cde4ef';
  const symbol = skill.fx?.priority ? '↑' : skill.fx?.heal ? '+' : !skill.power ? '◆' : skill.cost >= 3 ? '✦' : '';
  return <svg class="skill-mark" viewBox="0 0 11 11" aria-hidden="true" shape-rendering="crispEdges">
    <path d="M1 0H10V1H11V10H10V11H1V10H0V1H1Z" fill="#101f40"/>
    {rows.map((row, y) => Array.from({ length: 7 }, (_, x) => (row & (64 >> x)) ?
      <rect x={x+2} y={y+2} width="1" height="1" fill={y < 2 ? '#fff7dc' : color}/> : null))}
    {symbol && <text x="7" y="11" fill="#ffe296" font-size="6">{symbol}</text>}
  </svg>;
}
