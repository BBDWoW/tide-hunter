// 卜潮靈龜：刻紋的累積順序（連擊、回合末傷害），以及大招「三卜鎮潮」用掉刻紋換威力與防禦。
import { ultOf } from '../../src/data/ults';
import { prepUlt } from '../../src/game/battleUlt';
import assert from 'node:assert/strict';
import { createBattle, resolveTurn, canAfford, volOf, calcDamage, effPower } from '../../src/game/battle';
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

// 核對各層威力與預覽，三印扣血不受護盾抵銷。
for (const [marks, power, hp] of [[0,200,8000],[1,220,8000],[2,240,8000],[3,480,8000],[3,480,2000],[3,480,1]]) {
  const user = makeMon('oracle',30), enemy = makeMon('water1',15);
  user.hpFixed=10000; user.hp=hp; user.ult=100;
  enemy.hpFixed=enemy.hp=30000;
  const state=createBattle(makeRng(9),{name:'龜',team:[user]},{name:'敵',team:[enemy]},false);
  const v=volOf(state,0);
  v.omenMarks=[2,0,1].slice(0,marks);
  v.shield=100; v.lockOn=true;
  const ult=ultOf('oracle')!;
  assert.equal(effPower(state,0,1,ult),power);
  const prepared=prepUlt(structuredClone(state),0,1,ult,ult.ux,[]);
  assert.equal(prepared.power,power);
  const ev=resolveTurn(state,[{type:'skill',slot:-3},{type:'pass'}]);
  assert(ev.some(e=>e.t==='ultImpact'));
  assert.equal(user.hp,marks===3?Math.max(1,hp-5000):hp);
  assert.equal(volOf(state,1).stages.spd,marks>=2?-1:0);
  assert.equal(v.omenMarks.length,0);
}
console.log('卜潮靈龜刻印、大招及新攻擊技能測試通過');
