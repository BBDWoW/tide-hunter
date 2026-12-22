import assert from 'node:assert/strict';
import { active, addChill, applyStatus, applyStatus2, clearAll, createBattle, doAction, effPower, effSpeed,
  hasSt, switchIn, volOf, type BEvent, type SideId } from '../../src/game/battle';
import { SKILLS } from '../../src/data/skills';
import { makeMon } from '../../src/game/creature';
import { makeRng } from '../../src/game/rng';
import { flipState } from '../../src/game/pvp';

function duel(form='gull2', seed=52) {
  const mon = (id:string) => ({ ...makeMon(id,30,false,false,()=>.5), hp:5000, hpFixed:5000 });
  const s = createBattle(makeRng(seed), {team:[mon('water1')],name:'甲'}, {team:[mon(form),mon('fire1')],name:'乙'}, false);
  const m=active(s,1), ev:BEvent[]=[];
  function cast(id:string, side:SideId=0) {
    active(s,side).skills=[id];
    Object.assign(volOf(s,side), {energy:5,sightUntil:99});
    ev.length=0;
    doAction(s,side,{type:'skill',slot:0},ev);
    return ev.some(e=>e.t==='use');
  }
  return {s,m,cast,ev};
}
{
  const {s,m,cast,ev}=duel();
  const speed=effSpeed(s,1);
  for(let i=1;i<=4;i++) {
    assert(cast('frostcrack'));
    assert.equal(m.chill,i);
    assert.equal(effSpeed(s,1),speed*(1-i*.05));
    assert.equal(effSpeed(flipState(s),0),effSpeed(s,1));
  }
  switchIn(s,1,1,ev);
  assert(!active(s,1).chill);
  switchIn(s,1,0,ev);
  cast('frostcrack');
  assert(hasSt(m,'freeze'));
  assert(!m.chill);
  assert.equal(effSpeed(s,1),speed);
  assert.equal(effPower(s,0,1,SKILLS.frostcrack),105);
  assert(!cast('watergun',1));
  assert(!hasSt(m,'freeze'));
  assert(cast('watergun',1));
}
for(const id of ['iceshrimp','whale','dragon']) {
  const {s,m,ev}=duel(id);
  addChill(s,1,ev,5);
  assert(!m.chill && !hasSt(m,'freeze'),id);
}
for(const seed of [1,11,52,555,930]) {
  const {s,m,cast,ev}=duel('gull2',seed);
  cast('hail');
  assert.equal(m.chill,ev.filter(e=>e.t==='dmg' && e.side===1).length);
  assert(m.chill!>=2);
  cast('purify',1);
  assert(!m.chill);
  addChill(s,1,ev,5);
  cast('rockslide');
  assert(!hasSt(m,'freeze'));
  assert(cast('watergun',1));
}
for(const slots of [1,2]){
  const {s,m,cast,ev}=duel();
  applyStatus(s,1,'poison',ev);
  if(slots===2) applyStatus2(s,1,'burn',ev);
  addChill(s,1,ev,5);
  assert(hasSt(m,'freeze'));
  assert.equal(effPower(s,0,1,SKILLS.frostcrack),105);
  assert(!cast('watergun',1));
  assert(!hasSt(m,'freeze'));
  assert.equal(m.status,'poison');
  if(slots===2) assert.equal(m.status2,'burn');
  clearAll(m);
  assert(!m.chill && !m.frostLock);
}
// 同一組種子下，極光及潮濕只提高額外一層的機率，不能跳過五層門檻。
const counts = [0,0,0];
for (let seed=1;seed<=300;seed++) {
  for (const mode of [0,1,2]) {
    const {s,m,cast} = duel('gull2',seed*317);
    if (mode===1) s.field={id:'aurora',turns:5};
    if (mode===2) volOf(s,1).wetUntil=s.turn+1;
    cast('icepebble');
    assert(m.chill===1 || m.chill===2);
    if(m.chill===2) counts[mode]++;
  }
}
assert(counts[0]>0 && counts[1]>counts[0] && counts[2]>counts[1]);
console.log('冰礫額外疊層次數（一般、極光、潮濕）',counts);
console.log('寒氣疊層、連擊、減速、連線視角、免疫、淨化、碎冰與單次冰凍通過');
