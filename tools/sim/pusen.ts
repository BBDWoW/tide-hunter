import assert from 'node:assert/strict';
import {makeMon} from '../../src/game/creature';
import {active,createBattle,battleStats,battleMaxHp,canAfford,doAction,endOfTurn,checkFaints,volOf,healingAmount,lifeStoneRevive,type BEvent} from '../../src/game/battle';
import {checkEntry,checkTeam,DEFAULT_SETTINGS,sanitizeAction} from '../../src/game/pvp';
import {WILL,forestPlan} from '../../src/game/pusen';
import {makeRng} from '../../src/game/rng';
const mon=(form:string)=>makeMon(form,30,false,false,()=>.5);
function duel(foe='walrus',seed=44){
  const m=mon('pusen'),t=mon(foe),a=mon('water1'),b=mon('pusen');
  const s=createBattle(makeRng(seed),{team:[m,a,b],name:'a'},{team:[t],name:'b'},false);
  const ev:BEvent[]=[];
  const go=(slot:number,side:0|1=0)=>{
    volOf(s,side).energy=5;
    doAction(s,side,{type:'skill',slot},ev);
  };
  return {s,ev,go,m,t,a,b};
}
{
  const {s,go,m,a,b,ev}=duel();
  assert.deepEqual(m.skills,['leafblade','ps_grow','ps_root','ps_virus']);
  const before=battleStats(s,0,a),donor=battleStats(s,0);
  a.hp=b.hp=1;
  go(WILL);checkFaints(s,ev);
  assert.equal(m.hp,0);assert(s.needSwitch[0]);
  assert.equal(a.hp,1+Math.floor(before.hp*.3));
  for(const k of ['atk','def','spd'] as const)assert.equal(battleStats(s,0,a)[k],before[k]+Math.floor(donor[k]/4));
  s.sides[0].active=2;assert(!canAfford(s,0,WILL));
  doAction(s,0,{type:'item',item:'revive',target:0},ev);lifeStoneRevive(s,0);assert.equal(m.hp,0);
}
{
  const {s,go,m,ev,a,b}=duel();
  a.hp=b.hp=0;assert(!canAfford(s,0,WILL));
  m.hp=1;go(1);
  for(let i=0;i<5;i++){endOfTurn(s,ev);s.turn++}
  assert.equal(m.hp,1+4*Math.floor(battleMaxHp(s,0)*.12));
}
{
  const {s,go,m,t}=duel();
  m.hp=1;volOf(s,1).evade=9;
  const before=t.hp;
  for(let i=0;i<3;i++)go(2);
  assert.equal(before-t.hp,3*Math.floor(before*.30));assert.equal(m.hp,1+before-t.hp);
  volOf(s,0).energy=5;assert(!canAfford(s,0,2));
}
let hits=0,self=0;
for(let i=1;i<=400;i++){
  const {s,m,go,t,ev}=duel('walrus',i*113);
  go(3);
  if(t.status==='poison'){
    hits++;assert.equal(t.status2,'burn');assert.equal(t.statusTurns,3);assert.equal(t.status2Turns,3);
  }
  t.hp=2000;t.hpFixed=2000;m.ult=100;go(-3);
  assert.equal(volOf(s,1).seedTurns,3);assert.equal(healingAmount(s,1,t,50),0);
  t.ult=100;const hp=m.hp,old=t.hp;go(-3,1);
  if(ev.some(e=>e.t==='use'&&e.side===1&&e.backfire)){
    self++;assert.equal(m.hp,hp);assert(t.hp<old);
  }
  for(let n=0;n<3;n++){endOfTurn(s,ev);s.turn++}
  assert(!volOf(s,1).seedTurns);
}
assert(hits>130&&hits<245);assert(self>150&&self<250);
for(const id of ['dragon','godhand_companion']){
  const {m,s,go}=duel(id);m.ult=100;go(-3);assert(!volOf(s,1).seedTurns);
}
const entry={form:'pusen',skills:mon('pusen').skills};
assert(checkEntry(entry,30,true));assert.equal(checkEntry(entry,30,false,true),null);
assert(checkTeam([entry],{...DEFAULT_SETTINGS,size:1,fair:true},false,true));
assert(checkEntry({form:'dragon',legacy:'ps_will',skills:['ps_will']},30));
assert(sanitizeAction({type:'skill',slot:WILL}));
console.log({hits,self});

{
  const {s,go,a,b}=duel();
  s.turn=21;
  s.sides[0].vol[a.uid].convergenceLoss=30;
  s.sides[0].vol[b.uid].seedTurns=2;
  a.hp=b.hp=1;
  const snapshot=JSON.stringify(s), plan=forestPlan(s,0);
  assert.equal(JSON.stringify(s),snapshot);
  assert.equal(plan.length,2);
  assert.equal(plan[0].heal,Math.floor(battleMaxHp(s,0,a)*.3/2));
  assert.equal(plan[1].heal,0);
  const old=plan.map(row=>battleStats(s,0,row.ally));
  go(WILL);
  plan.forEach((row,i)=>{
    assert.equal(row.ally.hp,1+row.heal);
    for(const k of ['atk','def','spd'] as const)
      assert.equal(battleStats(s,0,row.ally)[k]-old[i][k],row[k]);
  });
  assert.equal(forestPlan(s,0).length,0);
}
