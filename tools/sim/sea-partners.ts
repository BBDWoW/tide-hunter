import assert from 'node:assert/strict';
import { active, changeStat, checkFaints, canAfford, createBattle, doAction, dealDamage, endOfTurn, resolveTurn, skillFor, volOf, type BEvent } from '../../src/game/battle';
import { makeMon } from '../../src/game/creature';
import { makeRng } from '../../src/game/rng';
import { animatedFx } from '../../src/render/animated-skill-fx';

function duel(form: string, vs='grass1') {
  const mon = (f:string) => ({...makeMon(f,30,false,false,()=>.5),hp:3000,hpFixed:3000});
  const s=createBattle(makeRng(37),{name:'甲',team:[mon(form),mon('fire1')]},{name:'乙',team:[mon(vs),mon('grass1')]},false);
  s.pvp=true;
  const me=active(s,0), foe=active(s,1), v=volOf(s,0), w=volOf(s,1);
  assert.equal(me.skills.length,4);
  for(const id of me.skills) assert(animatedFx(id),id);
  function cast(slot:number) {
    me.ult=100; v.energy=5;
    assert(canAfford(s,0,slot));
    const ev:BEvent[]=[];
    doAction(s,0,{type:'skill',slot},ev);
    return ev;
  }
  return {s,me,foe,v,w,cast};
}
{
  const {s,v,me,foe,w,cast}=duel('verdigris_bell');
  assert(!canAfford(s,0,3));cast(0);assert.equal(v.relic,1);
  assert.equal(skillFor(me,3,s).power,32);cast(3);
  cast(1);assert.equal(w.mutedTurn,2);
  cast(2);const hp=foe.hp;dealDamage(s,0,750,1,false,null,[]);assert.equal(foe.hp,hp);
  assert(v.shield>0);dealDamage(s,0,v.shield,1,false,null,[]);assert.equal(foe.hp,hp-600);
  v.relic=5;cast(-3);assert.equal(foe.status,'freeze');assert.equal(v.relic,0);
}
{
  const {s,v,w,cast}=duel('dawn_whale');
  const spare=s.sides[0].team[1];spare.hp=1000;
  cast(0);assert(v.stages.spd>=1);
  cast(1);assert.equal(spare.hp,1450);
  v.stages.atk=-2;cast(2);assert.equal(w.stages.atk,-2);assert.equal(v.stages.atk,0);
  v.relic=3;assert.equal(cast(3).filter(e=>e.t==='dmg'&&e.side===1).length,4);
  cast(-3);assert.equal(s.zones?.skySea?.turns,5);
  const before=v.stages.spd;changeStat(s,0,'spd',-1,[]);assert.equal(v.stages.spd,before);
  endOfTurn(s,[]);assert.equal(spare.hp,1600);assert.equal(v.relic,1);
}
{
  const {s,me,v,foe,cast}=duel('jade_eel');
  cast(0);assert.equal(foe.status,'burn');
  cast(2);doAction(s,1,{type:'switch',to:1},[]);assert.equal(active(s,1),foe);
  cast(3);assert.equal(me.hp,2400);cast(1);assert(me.hp>2400);
  me.hp=0;checkFaints(s,[]);assert.equal(me.hp,900);assert(v.reborn);
  cast(-3);me.hp=0;checkFaints(s,[]);assert.equal(me.hp,0);
}
{
  const {s,v,w,cast}=duel('red_pupil','dawn_whale');
  w.evade=1;assert(cast(0).some(e=>e.t==='dmg'));w.evade=0;
  cast(1);cast(2);assert.equal(w.stages.def,-1);cast(3);assert.equal(v.peekTurn,2);
  for(let i=0;i<4;i++){w.energy=5;doAction(s,1,{type:'skill',slot:1},[]);}
  assert.equal(v.relic,3);assert(cast(-3).some(e=>e.t==='dmg'&&e.crit));assert.equal(v.relic,0);
}
{
  const {s,me,v,foe,cast}=duel('hour_dragon','fire1');
  resolveTurn(s,[{type:'skill',slot:0},{type:'pass'}]);assert.equal(v.relic,2);
  me.hp=1000;v.energy=5;
  resolveTurn(s,[{type:'skill',slot:1},{type:'pass'}]);assert.equal(me.hp,3000);
  assert(!canAfford(s,0,2));v.relic=3;cast(2);cast(3);
  const hp=foe.hp;endOfTurn(s,[]);assert.equal(foe.hp,hp);s.turn++;
  doAction(s,1,{type:'switch',to:1},[]);assert.equal(active(s,1),foe);endOfTurn(s,[]);assert(foe.hp<hp);
  v.relic=5;assert(cast(-3).some(e=>e.t==='use'&&e.skill==='time_cut'));
}
console.log('隱藏海域五位夥伴與專屬招式通過');

for (const layers of [0, 1, 2, 3]) {
  const {s,me,v,w,cast}=duel('dawn_whale');
  const spare=s.sides[0].team[1];
  v.relic=layers;
  assert.equal(dealDamage(s,0,100,1,false,null,[]),100-5*layers);
  spare.hp=me.hp=1000;
  cast(1);
  assert.equal(me.hp,1450+150*layers);
  assert.equal(spare.hp,me.hp);
  me.status='poison';me.status2='burn';v.stages.def=-1;
  cast(2);
  assert.equal(w.stages.def,-1);
  assert.equal(me.status,layers===3?null:'poison');
  assert.equal(me.status2,layers===3?null:'burn');
  cast(-3);
  assert.equal(v.shield,layers===3?600:0);
  assert.equal(s.sides[0].vol[spare.uid].shield,v.shield);
  assert.equal(v.relic,layers);
  assert.equal(cast(3).filter(e=>e.t==='dmg'&&e.side===1).length,1+layers);
  assert.equal(v.relic,0);
}
{
  const {s,v,cast}=duel('dawn_whale');
  v.relic=3;v.shield=800;s.sides[0].team[1].hp=0;
  cast(-3);assert.equal(v.shield,800);assert.equal(s.sides[0].vol[s.sides[0].team[1].uid].shield,0);
}
{
  const {s,me,v}=duel('dawn_whale');
  v.relic=3;s.nulled=[me.uid];
  assert.equal(dealDamage(s,0,100,1,false,null,[]),100);
}

for (let layers=0; layers<=5; layers++) {
  const {s,v,cast}=duel('verdigris_bell');
  v.relic=layers;
  cast(2);
  assert.equal(v.shield,750+90*layers);
  assert.equal(v.relic,layers);
  s.nulled=[active(s,0).uid]; v.shield=0;
  cast(2);assert.equal(v.shield,750);
}
{
  const {s,v,w,cast}=duel('red_pupil');
  w.energy=0; cast(1);assert.equal(v.relic??0,0);
  w.energy=5; cast(1);assert.equal(v.relic,1);
  cast(1);assert.equal(v.relic,1);
  s.turn++;cast(1);assert.equal(v.relic,2);
  s.nulled=[active(s,0).uid];s.turn++;cast(1);assert.equal(v.relic,2);
}
