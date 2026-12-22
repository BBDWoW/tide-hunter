import assert from 'node:assert/strict';
import { active, canAfford, createBattle, doAction, skillFor, switchIn, volOf, type BEvent } from '../../src/game/battle';
import { evolve, evolveTarget, makeMon } from '../../src/game/creature';
import { FORMS } from '../../src/data/creatures';
import { ZONES } from '../../src/game/run';
import { GEL_SLOT, gelForms, gelMoves, gelSpecial } from '../../src/data/gels';
import { gachaPool } from '../../src/game/meta';
import { learnableSkills, sanitizeAction } from '../../src/game/pvp';
import { makeRng } from '../../src/game/rng';
import { animatedFx } from '../../src/render/animated-skill-fx';
import { existsSync } from 'node:fs';

const use = {type:'skill',slot:GEL_SLOT} as const;
assert.deepEqual(sanitizeAction(use),use);
assert.equal(gelForms.length,18);
assert.equal(gelSpecial.size,6);
for (const skill of gelMoves) assert(animatedFx(skill.id),skill.id);
for (const f of gelForms) {
  assert.equal(FORMS[f.id],f);
  assert.equal(f.rarity,'S');
  for (const folder of ['sprites','shiny']) assert(existsSync('src/art/'+folder+'/'+f.id+'.png'));
  assert.equal(gachaPool('S').includes(f.id),f.stage===1);
}
for (const [zone,family] of Object.entries({lava:'yan',cyber:'xin',abyss:'you',forest:'ya',void:'huan',core:'hu'})) {
  assert(ZONES[zone as keyof typeof ZONES].pool.includes(family+'1'));
  const m=makeMon(family+'1',1);
  for(const stage of [2,3]){
    m.lv=FORMS[m.form].evolve![0].level-1;
    assert.equal(evolveTarget(m),null);
    m.lv++;
    assert.equal(evolveTarget(m),family+stage);
    evolve(m,family+stage);
  }
  const id=m.form, special=gelSpecial.get(id)!;
  assert(!learnableSkills(id,30).includes(special));
  const mon=(k:string)=>makeMon(k,30,false,false,()=>.5);
  const s=createBattle(makeRng(42),{team:[mon(id),mon(family+'2'),mon(id)],name:'甲'},{team:[mon(id)],name:'乙'},false);
  const me=active(s,0),v=volOf(s,0),events:BEvent[]=[];
  assert.deepEqual(me.skills.slice(1),[family+'_1',family+'_2',family+'_3']);
  assert.equal(skillFor(me,GEL_SLOT,s).id,special);
  me.hp=1; v.energy=0;
  v.godHandBasicLock=true;
  assert(!canAfford(s,0,GEL_SLOT));
  delete v.godHandBasicLock;
  assert(canAfford(s,0,GEL_SLOT));
  doAction(s,0,use,events);
  assert(events.some(e=>e.t==='use'&&e.skill===special));
  if(family==='yan') assert.equal(v.stages.atk,2);
  if(family==='xin') assert.equal(v.energy,3);
  if(family==='you'||family==='hu') assert(v.shield>0);
  if(family==='ya'||family==='you') assert(me.hp>1);
  if(family==='huan') assert(v.lockOn);
  assert(!canAfford(s,0,GEL_SLOT));
  assert(canAfford(s,1,GEL_SLOT));
  for(const i of [1,2,0]){
    switchIn(s,0,i,events);
    assert(!canAfford(s,0,GEL_SLOT));
  }
}
console.log('✓ 六海域史萊姆、進化、異變素材、招募、專屬技能與特殊技次數');
