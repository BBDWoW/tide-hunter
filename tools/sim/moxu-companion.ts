import assert from 'node:assert/strict';
import { MOXU_ASCENDED, MOXU_ASCENDED_SKILLS, MOXU_BASE, MOXU_EXCHANGE, MOXU_TRANSFORM_SLOT } from '../../src/data/moxu';
import { active, battleMaxHp, createBattle, doAction, restoreMoxuCompanion, volOf, type BEvent } from '../../src/game/battle';
import { makeMon, maxHp, statsOf } from '../../src/game/creature';
import { monFromBay, newBayMon } from '../../src/game/meta';
import { buildMon, checkEntry, pvpBasic, viewEvents } from '../../src/game/pvp';
import { makeRng } from '../../src/game/rng';
import { newRun, loadRun, saveRun } from '../../src/game/run';
import { CHANGELOG, hasUnreadNews, markNewsRead } from '../../src/game/version';

const db = new Map<string,string>();
Object.defineProperty(globalThis,'localStorage',{value:{
  getItem: (key:string) => db.get(key) ?? null,
  setItem: (key:string, value:string) => db.set(key,value),
}});
markNewsRead();
assert(!hasUnreadNews());
assert(CHANGELOG.every(x=>x.items.length));
const partner = monFromBay(newBayMon(MOXU_BASE));
assert.equal(partner.hp, maxHp(partner));
const run = newRun(partner);
delete partner.moxuHpDoubled;
partner.hp = 23;
assert(saveRun(run));
const restored = loadRun()!;
assert.equal(restored.party[0].hp, 46);
assert(saveRun(restored));
assert.equal(loadRun()!.party[0].hp,46);
const entry = { form:MOXU_BASE, skills:[pvpBasic(MOXU_BASE,30)] };
assert(checkEntry({...entry,skills:[...entry.skills,MOXU_EXCHANGE],legacy:MOXU_EXCHANGE},30,true));
assert(!MOXU_ASCENDED_SKILLS.includes(MOXU_EXCHANGE));
for (const mode of ['adventure','host','guest']) {
  const side = mode === 'guest' ? 1 : 0, foe = side === 1 ? 0 : 1;
  const m = buildMon(entry,30,'mx'), target = makeMon('walrus',30);
  const team = { name:'A',team:[m] }, rivals = { name:'B',team:[target] };
  const s = createBattle(makeRng(7),side ? rivals : team,side ? team : rivals,false);
  s.pvp = mode !== 'adventure';
  assert.equal(active(s,side),m);
  const checkHp = () => {
    const base = statsOf({...m,moxuGift:false});
    const stats = statsOf(m);
    assert.equal(stats.hp, Math.round(base.hp*1.5)*2);
    assert.equal(m.hp,stats.hp);
    assert.equal(stats.spd,base.spd);
  };
  checkHp();
  m.ult=100;
  doAction(s,side,{type:'skill',slot:MOXU_TRANSFORM_SLOT},[]);
  assert.equal(m.form,MOXU_ASCENDED);
  assert.deepEqual(m.skills,[...MOXU_ASCENDED_SKILLS.slice(0,-1),MOXU_EXCHANGE]);
  checkHp();
  m.hp=11;target.hp=83;m.ult=17;target.ult=34;
  const v=volOf(s,side), other=volOf(s,foe);
  v.energy=0;other.energy=5;other.shield=95;
  const ev:BEvent[]=[];
  doAction(s,side,{type:'skill',slot:3},ev);
  assert.deepEqual([m.hp,v.energy,target.hp,other.energy],[83,5,11,0]);
  assert.deepEqual([m.ult,target.ult,other.shield],[17,34,95]);
  assert.deepEqual(viewEvents(ev,side).filter(e=>e.t==='exchange'),[
    {t:'exchange',side:0,hp:83,energy:5},{t:'exchange',side:1,hp:11,energy:0}
  ]);
  m.hp=battleMaxHp(s,side);target.hp=1;
  doAction(s,side,{type:'skill',slot:3},[]);
  assert.equal(m.hp,1);
  assert.equal(target.hp,battleMaxHp(s,foe));
  if (!side) {
    restoreMoxuCompanion(s);
    assert.deepEqual(m.skills,entry.skills);
    assert.equal(m.form,MOXU_BASE);
  }
}
console.log('✓ 夥伴生命、舊檔、覺醒交換、雙向對戰、戰後還原');
