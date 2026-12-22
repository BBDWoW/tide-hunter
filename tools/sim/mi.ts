import assert from 'node:assert/strict';
import { active, applyStatus, canAfford, createBattle, doAction, effPower, hasSt, volOf, type BEvent } from '../../src/game/battle';
import { evolve, evolveTarget, makeMon } from '../../src/game/creature';
import { FORMS, ZONE1_POOL, ICE_POOL } from '../../src/data/creatures';
import { gachaPool } from '../../src/game/meta';
import { learnableSkills, sanitizeAction } from '../../src/game/pvp';
import { makeRng } from '../../src/game/rng';
import { SKILLS } from '../../src/data/skills';
import { animatedFx } from '../../src/render/animated-skill-fx';
import { ultimateFx } from '../../src/render/ultimate-fx';

assert(ZONE1_POOL.includes('mi1') && ICE_POOL.includes('bing1'));
for (const family of ['mi','bing']) {
  for (const n of [1,2,3]) {
    assert.equal(FORMS[family+n].rarity,'S');
    assert.equal(gachaPool('S').includes(family+n),n===1);
    assert(!gachaPool('A').includes(family+n));
  }
}
const first=makeMon('mi1',10);
assert.equal(evolveTarget(first),'mi2');
evolve(first,'mi2');
first.lv=19;
assert.equal(evolveTarget(first),'mi3');
assert.deepEqual(makeMon('mi3',25).skills,['watergun','mi_brew','mi_sap','mi_melt']);
assert(!learnableSkills('mi3',30).includes('mi_release'));
for(const id of ['mi_brew','mi_sap','mi_melt']) assert(animatedFx(id));
assert(ultimateFx('mi_release'));
const release={type:'skill',slot:-3} as const;
assert.deepEqual(sanitizeAction(release),release);

function duel(){
  const mon=(id:string)=>({...makeMon(id,30,false,false,()=>.5),hp:5000,hpFixed:5000});
  const s=createBattle(makeRng(12345),{team:[mon('mi3')],name:'甲'},{team:[mon('gull2')],name:'乙'},false);
  const me=active(s,0), foe=active(s,1), ev:BEvent[]=[];
  me.hp=1000;
  const cast=(slot:number)=>doAction(s,0,{type:'skill',slot},ev);
  const poison=(n:number)=>{for(let i=0;i<n;i++)applyStatus(s,0,'poison',ev)};
  return {s,me,foe,ev,cast,poison};
}
for(const shield of [0,150,1000]){
  const {s,me,foe,ev,cast,poison}=duel();
  me.ult=100;
  assert(!applyStatus(s,0,'burn',ev));
  assert(!canAfford(s,0,-3));
  cast(1);
  assert.equal(me.poisonStacks,3);
  assert.equal(me.statusTurns,5);
  assert.equal(me.hp,2250);
  assert.equal(volOf(s,0).stages.def,1);
  assert(canAfford(s,0,-3));
  volOf(s,1).shield=shield;
  cast(-3);
  const lost=Math.max(0,750-shield);
  assert.equal(foe.hp,5000-lost);
  assert.equal(me.hp,2250+lost);
  assert.equal(volOf(s,1).shield,Math.max(0,shield-750));
  assert(!hasSt(me,'poison') && !me.poisonStacks);
  poison(1);
  assert(!canAfford(s,0,-3));
}
{
  const {s,me,foe,cast,poison}=duel();
  poison(10);
  assert.equal(effPower(s,0,1,SKILLS.mi_melt),90);
  cast(2);
  assert(foe.hp<5000);
  assert.equal(me.hp,1000+Math.floor((5000-foe.hp)*.8));
  assert.equal(foe.poisonStacks,1);
  assert.equal(effPower(s,0,1,SKILLS.mi_melt),135);
  volOf(s,0).energy=3;
  cast(3);
  assert.equal(volOf(s,1).stages.def,-1);
  assert.equal(foe.poisonStacks,2);
}
console.log('✓ 雙族 S 級、招募池、進化、毒液同化、吸血與劇毒解放');
