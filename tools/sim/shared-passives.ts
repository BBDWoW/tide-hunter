import assert from 'node:assert/strict';
import { active, battleStats, calcDamage, createBattle, doAction, effSpeed, endOfTurn,
  hitChance, lifeStoneRevive, switchIn, volOf, type BEvent } from '../../src/game/battle';
import { SKILLS } from '../../src/data/skills';
import { makeMon } from '../../src/game/creature';
import { makeRng } from '../../src/game/rng';

function duel(left: string, right = 'water1', reserve = false) {
  const mon = (id: string) => ({ ...makeMon(id, 30, false, false, () => .5), hp: 3200, hpFixed: 3200 });
  const team = (id: string) => reserve ? [mon(id), mon('gull1')] : [mon(id)];
  return createBattle(makeRng(42), {name:'甲', team:team(left)}, {name:'乙', team:team(right)}, false);
}
const s = duel('water2');
active(s,0).hp = 1000;
endOfTurn(s,[],0);
assert.equal(active(s,0).hp,1200);
volOf(s,0).wetUntil = s.turn;
s.field = {id:'tide',turns:3};
endOfTurn(s,[],0);
assert.equal(active(s,0).hp,1600);
const plant = duel('grass1');
plant.field = {id:'grove',turns:3};
plant.domain = 'forest';
volOf(plant,0).energy = 0;
endOfTurn(plant,[],0);
assert.equal(volOf(plant,0).energy,2);

const solo = duel('coral');
active(solo,0).hp = 600;
volOf(solo,0).seedTurns = 2;
endOfTurn(solo,[],0);
assert.equal(active(solo,0).hp,600);
delete volOf(solo,0).seedTurns;
endOfTurn(solo,[],0);
endOfTurn(solo,[],0);
assert.equal(active(solo,0).hp,1000);
active(solo,0).hp = 0;
lifeStoneRevive(solo,0);
active(solo,0).hp = 600;
endOfTurn(solo,[],0);
assert.equal(active(solo,0).hp,600);
const team = duel('coral','water1',true);
const coral = active(team,0);
coral.hp = 600;
endOfTurn(team,[],0);
assert.equal(coral.hp,600);
switchIn(team,0,1,[]);
assert.equal(coral.hp,1400);

const shell = duel('water1','water3b',true);
const damage = (state: typeof s, skill = SKILLS.tackle) => {
  state.rng = makeRng(42);
  return calcDamage(state,0,1,skill).dmg;
};
volOf(shell,0).sightUntil = 10;
const first = damage(shell);
assert.equal(first,damage(shell));
active(shell,0).skills = ['tackle'];
doAction(shell,0,{type:'skill',slot:0},[]);
assert.ok(damage(shell)>first);
switchIn(shell,1,1,[]);
switchIn(shell,1,0,[]);
assert.equal(damage(shell),first);
const body = duel('water1','chubby2');
const healthy = damage(body);
active(body,0).status2 = 'poison';
assert.ok(damage(body)<healthy);

for (const id of ['zaploach','jelly1','chubby2']) {
  for (const shield of [0,3200]) {
    let triggered = 0;
    for (let seed=0;seed<80;seed++) {
      const b = duel('water2',id);
      b.rng = makeRng(seed);
      b.pvp = seed%2===0;
      active(b,0).skills = ['cloud_dive'];
      Object.assign(volOf(b,0),{energy:5,relic:3,sightUntil:10});
      volOf(b,1).shield = shield;
      const ev:BEvent[] = [];
      doAction(b,0,{type:'skill',slot:0},ev);
      assert.equal(ev.filter(e=>e.t==='dmg' && e.side===1).length,4);
      if (active(b,0).status) triggered++;
    }
    if (shield) assert.equal(triggered,0);
    else assert.ok(triggered>40,id);
  }
}
const lure = duel('angler');
lure.field = {id:'fog',turns:3};
assert.ok(hitChance(lure,0,SKILLS.tackle)<1);
active(lure,1).status2 = 'para';
assert.equal(hitChance(lure,0,SKILLS.tackle),1);
lure.nulled = [active(lure,0).uid];
assert.ok(hitChance(lure,0,SKILLS.tackle)<1);
const swim = duel('water1');
assert.equal(effSpeed(swim,0),battleStats(swim,0).spd*1.15);
volOf(swim,0).wetUntil = swim.turn;
assert.equal(effSpeed(swim,0),battleStats(swim,0).spd*1.3);
const dragon = duel('dragon');
active(dragon,0).hp = 1000;
dragon.field = {id:'tide',turns:3};
endOfTurn(dragon,[],0);
assert.equal(active(dragon,0).hp,1160);
const whale = duel('aurorawhale');
whale.field = {id:'aurora',turns:3};
assert.equal(effSpeed(whale,0),battleStats(whale,0).spd*1.15);
whale.field = null;
whale.zones = {superaurora:{owner:1,turns:2}};
assert.equal(effSpeed(whale,0),battleStats(whale,0).spd);
whale.zones.superaurora!.owner = 0;
assert.equal(effSpeed(whale,0),battleStats(whale,0).spd*1.15);
const zero = duel('zero_dragon');
let extra = 0;
for (let i=0;i<200;i++) {
  zero.field = null;
  zero.rng = makeRng(i);
  const base = calcDamage(zero,0,1,SKILLS.tackle).crit;
  zero.field = {id:'grid',turns:3};
  zero.rng = makeRng(i);
  const grid = calcDamage(zero,0,1,SKILLS.tackle).crit;
  assert.ok(!base || grid);
  if (grid && !base) extra++;
}
assert.ok(extra>0);
for (const id of ['fire1','cinder_phoenix']) {
  const fire = duel(id);
  const full = damage(fire,SKILLS.ember);
  active(fire,0).hp=1300;
  const mid = damage(fire,SKILLS.ember);
  assert.equal(mid>full,id==='fire1');
  active(fire,0).hp=900;
  assert.ok(damage(fire,SKILLS.ember)>mid);
}
console.log('共用特性、場地、連擊、換人與單獨出戰檢查通過');
