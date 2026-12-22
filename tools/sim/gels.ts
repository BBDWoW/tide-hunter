import assert from 'node:assert/strict';
import { battleMaxHp, clampAfterBattle, gainUlt, healingAmount, lifeStoneRevive, active, canAfford, createBattle, doAction, skillFor, switchIn, volOf, type BEvent } from '../../src/game/battle';
import { evolve, evolveTarget, makeMon } from '../../src/game/creature';
import { FORMS } from '../../src/data/creatures';
import { ZONES } from '../../src/game/run';
import { gelForms, gelMoves, gelSpecial } from '../../src/data/gels';
import { gachaPool } from '../../src/game/meta';
import { flipState, learnableSkills, sanitizeAction } from '../../src/game/pvp';
import { makeRng } from '../../src/game/rng';
import { animatedFx } from '../../src/render/animated-skill-fx';
import { ultimateFx } from '../../src/render/ultimate-fx';
import { existsSync } from 'node:fs';

const use = {type:'skill',slot:-3} as const;
assert.deepEqual(sanitizeAction(use),use);
assert.equal(gelForms.length,18);
assert.equal(gelSpecial.size,8);
for (const skill of gelMoves) assert(animatedFx(skill.id) ?? ultimateFx(skill.id),skill.id);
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
  if(family==='yan') for(const x of [me,active(s,1)]) { x.status='burn'; x.statusTurns=4; } // 永劫之火要對手灼傷才能用
  assert.deepEqual(me.skills.slice(1),[family+'_1',family+'_2',family+'_3']);
  assert.equal(skillFor(me,-3,s).id,special);
  assert(!canAfford(s,0,-3));
  me.ult=active(s,1).ult=100;
  me.hp=1;
  assert(!canAfford(s,0,-3));
  doAction(s,0,use,events);
  assert.equal(me.ult,100);
  assert(!v.gelLoss);
  me.hp=Math.floor(battleMaxHp(s,0)/2); const before=me.hp; v.energy=0;
  v.godHandBasicLock=true;
  assert(!canAfford(s,0,-3));
  delete v.godHandBasicLock;
  assert(canAfford(s,0,-3));
  doAction(s,0,use,events);
  assert(events.some(e=>e.t==='use'&&e.skill===special));
  if(family==='yan') { assert(v.gelCasts===1); assert(volOf(s,1).burn?.ever); }
  if(family==='xin') assert.equal(active(s,1).statusTurns,5);
  if(family==='hu') { assert(active(s,1).hp<battleMaxHp(s,1)); assert.equal(s.zones?.resonance?.turns,3); }
  if(family==='you') { assert.equal(active(s,1).status,'blind'); assert.equal(v.lantern,3); }
  if(family==='ya') { assert(me.hp>before); assert.equal(s.zones?.verdant?.turns,4); }
  if(family==='huan') { assert.equal(v.phantoms,3); assert.equal(v.mirage,3); }
  assert(!canAfford(s,0,-3));
  assert(canAfford(s,1,-3));
  for(const i of [1,2,0]){
    switchIn(s,0,i,events);
    assert(!canAfford(s,0,-3));
  }
}
console.log('✓ 六海域史萊姆、進化、異變素材、招募、專屬技能與特殊技次數');

// 上限代價由個體承擔，治療、換位、生命石與戰鬥結算都要遵守。
for (const oldSlot of [-24,-25,-26]) assert.equal(sanitizeAction({type:'skill',slot:oldSlot}),null);
for (const [id,skill] of gelSpecial) {
  if(id==='yan3') continue; // 每場限用一次，另見 yan.ts
  const mon=()=>({...makeMon(id,30),hpFixed:1000,hp:700});
  const s=createBattle(makeRng(16),{team:[mon(),mon()],name:'甲'},{team:[mon()],name:'乙'},false);
  s.pvp=true;
  const m=active(s,0),events:BEvent[]=[];
  for(let i=1;i<=9;i++){
    if(id==='mi3'){m.status='poison';m.poisonStacks=1;m.statusTurns=3;}
    gainUlt(s,0,100,events);
    assert(canAfford(s,0,-3));
    assert(canAfford(flipState(s),1,-3));
    const prev=m.hp;
    active(s,1).hp=700; // 弧天樞的大招每次都會放電，不能讓對手先倒下
    events.length=0;
    doAction(s,0,use,events);
    const cap=1000-i*100;
    assert(events.some(e=>e.t==='use' && e.skill===skill));
    assert(events.some(e=>e.t==='gelLimit' && e.max===cap && e.hp===Math.min(cap,prev)));
    assert.equal(battleMaxHp(s,0),cap);
    assert.equal(m.ult,0);
    assert(m.hp<=cap);
    if(id==='bing3' && i<=2) assert.equal(m.hp,700);
    assert.equal(healingAmount(s,0,m,5000),cap-m.hp);
    assert.equal(battleMaxHp(s,1),1000);
    if(i===3){
      doAction(s,0,{type:'item',item:'superpotion',target:0},events);
      assert.equal(m.hp,cap);
    }
    switchIn(s,0,1,events);
    assert.equal(battleMaxHp(s,0),1000);
    switchIn(s,0,0,events);
    assert.equal(battleMaxHp(s,0),cap);
  }
  m.ult=100;
  assert(!canAfford(s,0,-3));
  m.hp=0;
  s.over={winner:1};
  clampAfterBattle(s);
  lifeStoneRevive(s,0);
  assert.equal(m.hp,50);
  assert.equal(battleMaxHp(s,0),100);
  s.over={winner:0};
  clampAfterBattle(s);
  assert.equal(battleMaxHp(s,0),1000);
  assert.equal(m.hp,50);
}
console.log('✓ 七族大招可再次集氣，原始上限線性扣減，戰後只解除上限');

// 吸血與偷能的回流只對應本次出招，護盾完全擋下時不應出現。
for(const [form,skill] of [['ya3','ya_2'],['you3','you_3'],['mi3','mi_sap'],['hu3','hu_2'],['xin3','xin_2']]){
  for(const blocked of [false,true]){
    const caster={...makeMon(form,30),skills:[skill],hpFixed:1000,hp:500};
    const s=createBattle(makeRng(1),{name:'甲',team:[caster]},{name:'乙',team:[makeMon('bing3',30)]},false);
    if(form==='mi3') active(s,0).status='poison';
    volOf(s,0).energy=volOf(s,1).energy=4;
    volOf(s,0).lockOn=true;
    if(blocked) volOf(s,1).shield=5000;
    const events:BEvent[]=[];
    doAction(s,0,{type:'skill',slot:0},events);
    assert.equal(events.some(e=>e.t==='use' && e.transferred),!blocked,skill);
  }
}
