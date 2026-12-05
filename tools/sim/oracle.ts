// 卜潮靈龜：刻紋的累積順序（連擊、回合末傷害），以及大招「三卜鎮潮」用掉刻紋換威力與防禦。
import assert from 'node:assert/strict';
import { createBattle, resolveTurn, canAfford, volOf, calcDamage } from '../../src/game/battle';
import { makeRng } from '../../src/game/rng';
import { makeMon } from '../../src/game/creature';
import { SKILLS } from '../../src/data/skills';

const turtle = makeMon('oracle', 30), foe = makeMon('water1', 10);
turtle.hpFixed = turtle.hp = 10000; foe.hpFixed = foe.hp = 10000;
foe.skills = ['bubblebarrage'];
// 舊存檔還帶著一般技能「三卜鎮潮」：開戰時要換成別招
turtle.skills = ['tackle', 'oracle_tide'];
const s = createBattle(makeRng(7), { name: '龜', team: [turtle] }, { name: '敵', team: [foe] }, false);
assert(!turtle.skills.includes('oracle_tide'));
assert(!canAfford(s, 0, -3));
s.traps = [2, 0];
resolveTurn(s, [{ type: 'pass' }, { type: 'pass' }]);
assert.equal(volOf(s, 0).omenMarks?.length ?? 0, 0);
for (let count = 1; count <= 3; count++) {
  volOf(s, 1).lockOn = true;
  const ev = resolveTurn(s, [{ type: 'pass' }, { type: 'skill', slot: 0 }]);
  assert(ev.filter((e) => e.t === 'dmg' && e.side === 0).length >= 2);
  assert.equal(ev.filter((e) => e.t === 'omen').length, 1);
  assert.equal(volOf(s, 0).omenMarks?.length, count);
}
// 刻紋讓靈龜比較硬：被打的傷害變少
const hurt = () => { s.rng = makeRng(31); return calcDamage(s, 1, 0, { ...SKILLS.watergun, power: 3000 }).dmg; };
const before = hurt();
// 大招：用掉 3 道刻紋，防禦 +30%（本場），之後被打得更少
turtle.ult = 100;
assert(canAfford(s, 0, -3));
const events = resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'pass' }]);
assert(events.some((e) => e.t === 'use' && e.skill === 'ult_oracle'));
assert.equal(volOf(s, 0).omenMarks?.length ?? 0, 0);
assert(Math.abs((volOf(s, 0).defBoost ?? 0) - 0.3) < 1e-9);
assert(hurt() < before);
// 新招都造成直接傷害，且不附帶護盾或能力變化。
turtle.skills = ['tackle', 'oracle_shell', 'oracle_reflux'];
for (const slot of [1, 2]) {
  volOf(s, 0).energy = 5;
  volOf(s, 0).lockOn = true;
  const hp = foe.hp;
  const attack = resolveTurn(s, [{ type: 'skill', slot }, { type: 'pass' }]);
  assert(foe.hp < hp);
  assert(attack.some((e) => e.t === 'dmg' && e.side === 1));
  assert(!attack.some((e) => e.t === 'shield' || e.t === 'stat' || e.t === 'status' || e.t === 'status2'));
}
console.log('卜潮靈龜刻紋、大招及新攻擊技能測試通過');
