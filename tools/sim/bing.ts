import assert from 'node:assert/strict';
import { active, addChill, battleMaxHp, canAfford, createBattle, doAction, effPower, hasSt, hitChance, switchIn, volOf, type BEvent, type SideId } from '../../src/game/battle';
import { evolve, evolveTarget, makeMon } from '../../src/game/creature';
import { ICE_POOL } from '../../src/data/creatures';
import { learnableSkills, sanitizeAction, flipState } from '../../src/game/pvp';
import { makeRng } from '../../src/game/rng';
import { SKILLS } from '../../src/data/skills';
import { animatedFx } from '../../src/render/animated-skill-fx';
import { ultimateFx } from '../../src/render/ultimate-fx';

assert(ICE_POOL.includes('bing1'));
const first=makeMon('bing1',14);
assert.equal(evolveTarget(first),'bing2');
evolve(first,'bing2');
first.lv=19;
assert.equal(evolveTarget(first),'bing3');
assert.deepEqual(makeMon('bing3',25).skills,['icepebble','bing_volley','bing_glide','bing_pierce']);
assert(!learnableSkills('bing3',30).includes('bing_zero'));
for(const id of ['bing_volley','bing_glide','bing_pierce']) assert(animatedFx(id));
assert(ultimateFx('bing_zero'));
assert.deepEqual(sanitizeAction({type:'skill',slot:-3}),{type:'skill',slot:-3});
function duel(form='gull2',seed=1) {
  const mon=(id:string)=>({...makeMon(id,30,false,false,()=>.5),hp:5000,hpFixed:5000});
  const s=createBattle(makeRng(seed), {team:[mon('bing3'),mon('bing3')],name:'甲'}, {team:[mon(form)],name:'乙'}, false);
  const me=active(s,0), foe=active(s,1), ev:BEvent[]=[], v=volOf(s,0);
  function cast(slot:number,side:SideId=0) {
    ev.length=0;
    doAction(s,side,{type:'skill',slot},ev);
    return ev.some(e=>e.t==='use');
  }
  return {s,me,foe,ev,v,cast};
}
for(const form of ['gull2','iceshrimp','whale','dragon','godhand']) {
  const {s,foe,me,ev,v,cast}=duel(form);
  const immune=!['gull2','iceshrimp'].includes(form);
  me.ult=100;
  assert(!canAfford(s,1,-3));
  assert(canAfford(flipState(s),1,-3));
  cast(-3);
  assert.equal(v.shield, Math.floor(battleMaxHp(s,0,me)*.2));
  assert.equal(v.energy,immune ? 2 : 3, form);
  assert.equal(volOf(s,1).stages.def,-2);
  assert.equal(hasSt(foe,'freeze'),!immune);
  assert.equal(effPower(s,0,1,SKILLS.bing_pierce),immune?110:170);
  if (!immune) {
    foe.skills=['tackle'];
    assert(!cast(0,1)); s.turn++;
    assert(!cast(0,1)); s.turn++;
    assert(!hasSt(foe,'freeze'));
    assert(cast(0,1));
  }
  switchIn(s,0,1,ev);
  assert(!canAfford(s,0,-3));
}
const counts = new Set<number>();
for(let seed=1;seed<=50;seed++){
  const {s,ev,v,foe,cast}=duel('gull2',seed*971);
  v.sightUntil=99;
  cast(1);
  const hits=ev.filter(e=>e.t==='dmg'&&e.side===1).length;
  counts.add(hits);
  assert(hasSt(foe,'freeze')); // 兩擊就是 4 層，每次都會冰凍
  assert.equal(v.energy,1);
  v.energy=5;
  s.turn++;
  assert(!canAfford(s,0,1));
  switchIn(s,0,1,ev);switchIn(s,0,0,ev);
  assert(!canAfford(s,0,1));
  s.turn++;
  assert(canAfford(s,0,1));
}
assert.deepEqual([...counts].sort(),[2,3,4]);
{
  const {s,me,foe,cast,v}=duel();
  me.status='blind';me.skills[0]='watergun';
  cast(2);
  assert.equal(v.stages.spd,2);
  assert.equal(hitChance(s,0,SKILLS.watergun),1);
  addChill(s,1,[],2);
  cast(0);
  assert.equal(foe.chill,3);
  assert.equal(hitChance(s,0,SKILLS.watergun),.5);
}
{
  // 4 層只限氷一族自己疊：其他夥伴仍要 5 層
  const {s,foe}=duel(), t=duel().s;
  addChill(s,1,[],4); assert(hasSt(foe,'freeze'));
  switchIn(t,0,1,[]); const other=active(t,0).form;
  if(!other.startsWith('bing')) { addChill(t,1,[],4); assert(!hasSt(active(t,1),'freeze')); addChill(t,1,[],1); assert(hasSt(active(t,1),'freeze')); }
  else { const u=createBattle(makeRng(3),{team:[makeMon('whale',30)],name:'甲'},{team:[makeMon('gull2',30)],name:'乙'},false); addChill(u,1,[],4); assert(!hasSt(active(u,1),'freeze')); addChill(u,1,[],1); assert(hasSt(active(u,1),'freeze')); }
}
console.log('氷一族進化、技能、免疫、兩次冰凍、回能、連線與換人冷卻檢查通過');
