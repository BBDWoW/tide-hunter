import assert from 'node:assert/strict';
import { active, applyStatus, applyStatus2, clearAll, createBattle, doAction, endOfTurn, poisonDamage,
  startFinal, switchIn, volOf, type BEvent } from '../../src/game/battle';
import { makeMon } from '../../src/game/creature';
import { forestHit } from '../../src/game/pusen';
import { makeRng } from '../../src/game/rng';
import { SKILLS } from '../../src/data/skills';

function duel() {
  const mon = () => ({ ...makeMon('gull2', 30, false, false, () => .5), hp: 1000, hpFixed: 1000 });
  const s = createBattle(makeRng(52), { team: [mon()], name: '甲' }, { team: [mon(),mon()], name: '乙' }, false);
  const target = active(s, 1), shield = volOf(s, 1), ev: BEvent[] = [];
  const poison = () => assert(applyStatus(s, 1, 'poison', ev));
  const tick = () => { endOfTurn(s, ev, 1); s.turn++; };
  return {s, target, shield, ev, poison, tick};
}
assert.deepEqual(Array.from({length: 11}, (_, i) => poisonDamage(1000, i + 1)),
  [10,28,46,64,82,100,118,136,154,172,172]);
assert.equal(poisonDamage(1), 1);
assert.equal(poisonDamage(199, 2), 5);
{
  const {s, target, ev, poison, tick} = duel();
  poison();
  assert.equal(target.statusTurns, 3);
  tick();
  assert.equal(target.hp, 990);
  poison();
  assert.equal(target.statusTurns, 3);
  assert.equal(target.poisonStacks, 2);
  switchIn(s, 1, 1, ev);
  tick();
  assert.equal(target.statusTurns, 3);
  switchIn(s, 1, 0, ev);
  tick(); tick(); tick();
  assert.equal(target.hp, 906);
  assert.equal(target.status, null);
  assert.equal(target.poisonStacks, undefined);
  poison();
  assert.equal(target.poisonStacks, 1);
}
{
  const {target, shield, poison, tick, ev} = duel();
  for (let i = 1; i <= 11; i++) {
    poison();
    assert.equal(target.statusTurns, Math.min(5, 2 + i));
    assert.equal(target.poisonStacks, Math.min(10, i));
  }
  assert.equal(target.poisonStacks, 10);
  assert.equal(target.statusTurns, 5);
  shield.shield = 200;
  tick();
  assert.equal(target.hp, 1000);
  assert.equal(shield.shield, 28);
  assert.equal(target.statusTurns, 4);
  poison();
  assert.equal(target.statusTurns, 5);
  assert.equal(target.poisonStacks, 10);
  tick();
  assert.equal(target.hp, 856);
  assert(ev.some(e => e.t === 'dmg' && e.shieldBroken && e.amount === 144));
  clearAll(target);
  assert.equal(target.poisonStacks, undefined);
}
{
  const {s, target, shield, ev, poison, tick} = duel();
  assert(applyStatus(s, 1, 'para', ev));
  assert(applyStatus2(s, 1, 'poison', ev));
  poison();
  assert.equal(target.status2Turns, 4);
  shield.shield = 50;
  tick();
  assert.equal(target.hp, 1000);
  assert.equal(shield.shield, 22);
  assert.equal(target.status2Turns, 3);
  poison(); poison(); poison();
  assert.equal(target.status2Turns, 5);
  assert.equal(target.poisonStacks, 5);
}
{
  const {s, target, ev} = duel();
  forestHit(s, 1, SKILLS.ps_virus, ev);
  forestHit(s, 1, SKILLS.ps_virus, ev);
  assert.equal(target.poisonStacks, 2);
  assert.equal(target.statusTurns, 4);
  assert.equal(target.status2, 'burn');
  assert.equal(target.status2Turns, 3);
}
for (const layers of [1, 2, 5, 10]) for (const turns of [1, 4, 5]) {
  const {s, target, shield, ev, poison} = duel();
  for (let i = 0; i < layers; i++) poison();
  target.statusTurns = turns;
  shield.shield = 5000;
  active(s,0).skills = ['ember'];
  volOf(s,0).sightUntil = 99;
  doAction(s, 0, { type:'skill', slot:0 }, ev);
  assert.equal(target.hp, 1000);
  assert.equal(target.status, null);
  assert.equal(target.poisonStacks, undefined);
  const hits = ev.filter(e => e.t === 'dmg' && e.side === 1);
  assert(hits.length === 2 && hits[0].t === 'dmg' && hits[1].t === 'dmg');
  assert.equal(hits[0].shield! - hits[1].shield!, layers * 30);
}
{
  const {s, target, shield, poison, tick} = duel();
  startFinal(s);
  target.hp = target.hpFixed = 1000;
  s.final!.summonShield = 8;
  shield.shield = 5;
  poison(); tick();
  assert.equal(target.hp, 1000);
  assert.equal(s.final!.summonShield, 0);
  assert.equal(shield.shield, 3);
}
{
  const {s, shield, target, poison, tick} = duel();
  shield.shield = 10;
  shield.bronze = true;
  target.held = 'cleansebell';
  poison();
  assert.equal(target.statusTurns, 2);
  tick();
  assert.equal(target.hp, 1000);
  assert.equal(active(s, 0).hp, 800);
  poison();
  assert.equal(target.statusTurns, 2);
}
console.log('中毒疊層、延長、換人、雙異常、毒爆與護盾通過');
