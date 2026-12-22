// 幽冥淵一族：冥淵凝視、幽燈閃、沉海咬、幽淵吞噬、引魂燈。用法：npx tsx tools/sim/you.ts
import assert from 'node:assert/strict';
import { active, battleMaxHp, canAfford, createBattle, doAction, endOfTurn, resolveTurn, switchIn, volOf, type BEvent, type BattleState, type SideId } from '../../src/game/battle';
import { ultWaste } from '../../src/game/battleUlt';
import { makeMon } from '../../src/game/creature';
import { FORMS } from '../../src/data/creatures';
import { flipState } from '../../src/game/pvp';
import { makeRng } from '../../src/game/rng';

const mon = (id: string, skill: string, hp = 1000) => ({ ...makeMon(id, 30, false, false, () => .5), skills: [skill], hpFixed: 1000, hp });
const setup = (skill: string, seed = 1, hp = 1000, foeSkill = 'thunder', form = 'you3'): BattleState => {
  const s = createBattle(makeRng(seed), { team: [mon(form, skill, hp), mon('chubby2', 'zap')], name: '甲' }, { team: [mon('thunderfang', foeSkill), mon('chubby2', 'zap')], name: '乙' }, false);
  s.pvp = true;
  volOf(s, 0).energy = volOf(s, 1).energy = 5;
  return s;
};
const blind = (s: BattleState, turns = 3) => { active(s, 1).status = 'blind'; active(s, 1).statusTurns = turns; };
const use = (s: BattleState, side: SideId, slot = 0) => { const ev: BEvent[] = []; doAction(s, side, { type: 'skill', slot }, ev); return ev; };
/** 找一個會讓對手落空／打中的種子 */
const foeActs = (miss: boolean, prep: (s: BattleState) => void, hp = 500, form = 'you3') => {
  for (let seed = 1; seed < 400; seed++) {
    const s = setup('you_1', seed, hp, 'zap', form); blind(s); prep(s);
    const ev = use(s, 1);
    if (ev.some((e) => e.t === 'miss') === miss && !ev.some((e) => e.t === 'dodge')) return { s, ev };
  }
  throw new Error('找不到種子');
};

for (const id of ['you1', 'you2', 'you3']) assert.equal(FORMS[id].ability, 'netherGaze');

// 被動：落空吸 8%，打中不吸，每回合一次，護盾先擋，低於一半回復 ×1.3，資料崩解時失效
for (const form of ['you1', 'you3']) {
  const { s } = foeActs(true, () => {}, 500, form);
  assert.equal(active(s, 1).hp, 920); assert.equal(active(s, 0).hp, 580);
}
{
  const { s } = foeActs(true, () => {}, 400);
  assert.equal(active(s, 0).hp, 400 + 104);
  assert.equal(volOf(s, 0).sipTurn, s.turn);
}
{
  const { s } = foeActs(true, (x) => { volOf(x, 0).sipTurn = x.turn; });
  assert.equal(active(s, 1).hp, 1000, '每回合一次');
}
{
  const { s } = foeActs(true, (x) => { volOf(x, 1).shield = 50; });
  assert.equal(volOf(s, 1).shield, 0); assert.equal(active(s, 1).hp, 970); assert.equal(active(s, 0).hp, 530);
}
{
  const { s } = foeActs(true, (x) => { active(x, 0).status = 'collapse'; active(x, 0).statusTurns = 1; volOf(x, 0).collapseUntil = x.turn + 1; });
  assert.equal(active(s, 1).hp, 1000, '崩解時被動失效');
}
assert.equal(active(foeActs(false, () => {}).s, 1).hp, 1000);

// 幽燈閃：約 60% 致盲；已致盲延長，最多 5
{
  let n = 0;
  for (let i = 0; i < 2000; i++) { const s = setup('you_1', i * 7 + 3); const ev = use(s, 0); if (ev.some((e) => e.t === 'dodge')) { n += .6; continue; } if (active(s, 1).status === 'blind') n++; }
  assert(Math.abs(n / 2000 - .6) < .04, `致盲率 ${n / 2000}`);
  for (const [from, to] of [[3, 4], [4, 5], [5, 5]]) {
    const s = setup('you_1', 3); blind(s, from); volOf(s, 0).lockOn = true; use(s, 0);
    assert.equal(active(s, 1).statusTurns, to);
  }
}
// 沉海咬：致盲才降攻擊
for (const b of [false, true]) {
  const s = setup('you_2'); if (b) blind(s); volOf(s, 0).lockOn = true; use(s, 0);
  assert.equal(volOf(s, 1).stages.spd, -1); assert.equal(volOf(s, 1).stages.atk, b ? -1 : 0);
}
// 幽淵吞噬：50%／100%，低於一半再 ×1.3
for (const [b, hp, rate] of [[false, 600, .5], [true, 600, 1], [false, 100, .65], [true, 100, 1.3]] as const) {
  const s = setup('you_3', 1, hp); if (b) blind(s); volOf(s, 0).lockOn = true; use(s, 0);
  const dealt = 1000 - active(s, 1).hp;
  assert(dealt > 0); assert.equal(active(s, 0).hp, Math.min(1000, hp + Math.floor(dealt * rate)));
}

// 引魂燈：先手影響本回合起三次出手；後手多給一回合
for (const acted of [false, true]) {
  const s = setup('you_1', 1, 500); active(s, 0).ult = 100;
  if (acted) volOf(s, 1).actedTurn = s.turn;
  assert(canAfford(s, 0, -3)); use(s, 0, -3);
  assert.equal(battleMaxHp(s, 0), 900); assert.equal(active(s, 1).hp, 1000);
  assert.equal(active(s, 1).statusTurns, acted ? 4 : 3);
  assert.equal(volOf(s, 0).lanternUntil, s.turn + (acted ? 3 : 2));
  assert.equal(ultWaste(s, 0), '引魂燈還亮著');
  assert.equal(volOf(flipState(s), 1).lantern, 3);
  for (const left of [920, 840, 760, 760]) { endOfTurn(s, [], 0); assert.equal(active(s, 1).hp, left); }
}
// 期間每次落空：被動 8%（每回合一次）＋引魂燈 5%（每次）；期間過了只剩被動
{
  const lit = foeActs(true, (x) => { volOf(x, 0).lanternUntil = x.turn; });
  assert.equal(active(lit.s, 1).hp, 870);
  const again = foeActs(true, (x) => { volOf(x, 0).lanternUntil = x.turn; volOf(x, 0).sipTurn = x.turn; });
  assert.equal(active(again.s, 1).hp, 950);
  const over = foeActs(true, (x) => { volOf(x, 0).lanternUntil = x.turn - 1; });
  assert.equal(active(over.s, 1).hp, 920);
}
// 對手已有異常：致盲放第二欄；對手換人改吸新上場的；自己退場就結束
{
  const s = setup('you_1', 1, 500); active(s, 0).ult = 100; active(s, 1).status = 'burn'; active(s, 1).statusTurns = 4;
  use(s, 0, -3); assert.equal(active(s, 1).status2, 'blind');
  const first = active(s, 1); switchIn(s, 1, 1, []);
  assert.equal(first.status2, null);
  endOfTurn(s, [], 0); assert.equal(first.hp, 1000); assert.equal(active(s, 1).hp, 920);
  const v = volOf(s, 0); switchIn(s, 0, 1, []); assert.equal(v.lantern, undefined); assert.equal(v.lanternUntil, undefined);
}
// 吸血打倒對手：正常判定倒下
{
  const s = setup('you_1', 1, 500); active(s, 1).hp = 10; volOf(s, 0).lantern = 3;
  endOfTurn(s, []); assert.equal(active(s, 1).hp, 0); assert(s.needSwitch[1]);
  const { s: x } = (() => { for (let seed = 1; seed < 400; seed++) { const y = setup('you_1', seed, 500, 'zap'); blind(y); active(y, 1).hp = 20; y.sides[1].team.length = 1; const ev = resolveTurn(y, [{ type: 'skill', slot: 9 } as never, { type: 'skill', slot: 0 }]) as unknown as BEvent[]; if (ev.some?.((e) => e.t === 'miss' && e.side === 1)) return { s: y }; } throw new Error('找不到種子'); })();
  assert.equal(active(x, 1).hp, 0); assert.equal(x.over?.winner, 0);
}
console.log('✓ 幽冥淵：落空吸血、致盲延長、降攻、雙倍吸血、引魂燈三回合與換人規則');
