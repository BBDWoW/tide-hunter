import assert from 'node:assert/strict';
import { active, addChill, battleMaxHp, canAfford, createBattle, doAction, effPower, hasSt, hitChance, switchIn, volOf, type BEvent, type SideId } from '../../src/game/battle';
import { evolve, evolveTarget, makeMon } from '../../src/game/creature';
import { ICE_POOL } from '../../src/data/creatures';
import { learnableSkills, sanitizeAction, flipState } from '../../src/game/pvp';
import { makeRng } from '../../src/game/rng';
import { SKILLS, ZERO_SLOT } from '../../src/data/skills';
import { animatedFx } from '../../src/render/animated-skill-fx';

assert(ICE_POOL.includes('bing1'));
const first=makeMon('bing1',14);
assert.equal(evolveTarget(first),'bing2');
evolve(first,'bing2');
first.lv=19;
assert.equal(evolveTarget(first),'bing3');
assert.deepEqual(makeMon('bing3',25).skills,['icepebble','bing_volley','bing_glide','bing_pierce']);
assert(!learnableSkills('bing3',30).includes('bing_zero'));
for(const id of ['bing_volley','bing_glide','bing_pierce','bing_zero']) assert(animatedFx(id));
assert.deepEqual(sanitizeAction({type:'skill',slot:ZERO_SLOT}),{type:'skill',slot:ZERO_SLOT});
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
  assert(!canAfford(s,1,ZERO_SLOT));
  assert(canAfford(flipState(s),1,ZERO_SLOT));
  cast(ZERO_SLOT);
  assert.equal(v.shield, Math.floor(battleMaxHp(s,0,me)*.2));
  assert.equal(v.energy,immune ? 2 : 3, form);
  assert.equal(volOf(s,1).stages.def,-2);
  assert.equal(hasSt(foe,'freeze'),!immune);
  assert.equal(effPower(s,0,1,SKILLS.bing_pierce),immune?95:150);
  if (!immune) {
    foe.skills=['tackle'];
    assert(!cast(0,1)); s.turn++;
    assert(!cast(0,1)); s.turn++;
    assert(!hasSt(foe,'freeze'));
    assert(cast(0,1));
  }
  switchIn(s,0,1,ev);
  assert(!canAfford(s,0,ZERO_SLOT));
}
const counts = new Set<number>();
for(let seed=1;seed<=50;seed++){
  const {s,ev,v,foe,cast}=duel('gull2',seed*971);
  v.sightUntil=99;
  cast(1);
  const hits=ev.filter(e=>e.t==='dmg'&&e.side===1).length;
  counts.add(hits);
  assert.equal(hasSt(foe,'freeze'),hits>=3);
  if(hits===2) assert.equal(foe.chill,4);
  assert.equal(v.energy,hits>=3?1:0);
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
  addChill(s,1,[],3);
  cast(0);
  assert.equal(foe.chill,4);
  assert.equal(hitChance(s,0,SKILLS.watergun),.6);
}
console.log('氷一族進化、技能、免疫、兩次冰凍、回能、連線與換人冷卻檢查通過');
