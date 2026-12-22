import {ultStatuses} from '../../src/game/battleFinal';
import assert from 'node:assert/strict';
import {active, collapsed, effPower, skillFor, dealDamage, createBattle, doAction, effSpeed, hasAb, resolveTurn, switchIn, volOf, type BEvent} from '../../src/game/battle';
import {makeMon} from '../../src/game/creature';
import {makeRng} from '../../src/game/rng';

function setup(){
  const mon=()=>Object.assign(makeMon('bing3',30),{hp:5000,hpFixed:5000});
  const s=createBattle(makeRng(1),{team:[mon(),mon()],name:'甲'},{team:[mon()],name:'乙'},false);
  const m=active(s,0),v=volOf(s,0);
  m.skills=['tackle','bing_volley'];
  m.status='glitch'; m.statusTurns=3;
  function cast(seed:number,slot=0,energy=4){
    s.rng=makeRng(seed);
    v.energy=energy;
    const ev:BEvent[]=[];
    doAction(s,0,{type:'skill',slot},ev);
    return ev;
  }
  return {s,m,v,cast};
}

let hits=0,trigger=0;
for(let i=0;i<3000;i++){
  const {s,m,v,cast}=setup();
  v.evade=1; v.mirror=true;
  const ev=cast(i);
  if(v.glitchHits){
    hits++;trigger=i;
    assert.equal(v.glitchHits,1);
    assert.equal(v.energy,2);
    assert.ok(ev.some(e=>e.t==='strike' && e.backfire));
    assert.ok(m.hp<5000);
    assert.equal(active(s,1).hp,5000);
  } else assert.equal(m.hp,5000);
}
assert.ok(hits>820&&hits<980);
{
  const {s,m,v,cast}=setup();
  cast(trigger,0,0);
  assert.equal(v.glitchHits,undefined);
  m.ult=100;
  assert.ok(cast(trigger,-3).some(e=>e.t==='ultcall'));
  assert.equal(v.glitchHits,undefined);
  m.status=null; m.status2='glitch';m.status2Turns=3;
  cast(trigger,1);
  assert.equal(v.glitchHits,1);
  switchIn(s,0,1,[]);
  assert.equal(volOf(s,0).glitchHits,undefined);
  switchIn(s,0,0,[]);
  m.skills=['tackle','watergun'];
  cast(trigger);
  assert.equal(v.glitchHits,2);
  const base=effSpeed(s,0);
  v.stages.spd=2;
  cast(trigger);
  assert.equal(m.status2,'collapse');
  assert.equal(v.glitchHits,0);
  assert.equal(hasAb(s,m,'frostErosion'),false);
  assert.equal(effSpeed(s,0),base);
  v.stages.spd=-1;
  assert.ok(effSpeed(s,0)<base);
  v.stages.spd=2;
  const pass={type:'pass'} as const;
  resolveTurn(s,[pass,pass]);
  assert.ok(collapsed(m));
  resolveTurn(s,[pass,pass]);
  assert.ok(!collapsed(m)&&hasAb(s,m,'frostErosion')&&effSpeed(s,0)>base);
}
{
  const {s,m,v,cast}=setup();
  m.skills=['tackle','watergun'];
  v.glitchHits=2;
  cast(trigger);
  assert.equal(m.status,'collapse');
  v.shield=200;
  const hp=m.hp;
  dealDamage(s,0,20,1,false,null,[]);
  assert.equal(v.shield,200);
  assert.equal(m.hp,hp-20);
  switchIn(s,0,1,[]);
  const pass={type:'pass'} as const;
  resolveTurn(s,[pass,pass]);
  resolveTurn(s,[pass,pass]);
  assert.equal(m.status,null);
}
{
  const {s,v,cast}=setup();
  v.shield=1; v.bronze=true;
  cast(trigger);
  assert.equal(active(s,1).hp,5000);
}
{
  const {m,v,cast}=setup();
  m.skills=['tackle','harden'];
  cast(trigger);
  assert.equal(v.glitchHits,undefined);
  m.status=null;v.seedTurns=3;
  assert.ok(cast(trigger).some(e=>e.t==='use'&&e.backfire));
  assert.equal(v.glitchHits,undefined);
}
console.log('Glitch self-hits:',hits,'/ 3000. Collapse OK');

// 終焉病毒只強化錯亂的自擊率，不直接贈送自擊次數。
function virusBattle(){
  const mon=(id:string)=>Object.assign(makeMon(id,30),{hp:5000,hpFixed:5000});
  const s=createBattle(makeRng(42),{team:[mon('xin3')],name:'甲'},{team:[mon('bing3')],name:'乙'},false);
  const m=active(s,0),target=active(s,1),v=volOf(s,0),w=volOf(s,1);
  m.ult=100;
  target.skills=['tackle','watergun'];
  const events:BEvent[]=[];
  const cast=(side:0|1,slot:number)=>doAction(s,side,{type:'skill',slot},events);
  return {s,m,target,v,w,events,cast};
}
{
  const {s,m,target,v,w,events,cast}=virusBattle();
  const power=(slot:number)=>effPower(s,0,1,skillFor(m,slot,s));
  assert.equal(power(3),90);
  assert.equal(power(-3),0);
  cast(0,-3);
  assert.equal(events.filter(e=>e.t==='ultImpact').length,1);
  assert.equal(target.hp,5000);
  assert.ok(!events.some(e=>e.t==='dmg'));
  assert.equal(target.statusTurns,5);
  assert.equal(w.virusUntil,s.turn+2);
  v.energy=0;
  for(let i=0;i<3;i++){
    assert.equal(power(3),110+20*i);
    s.rng=makeRng(trigger); w.energy=4;
    cast(1,0);
    assert.equal(v.energy,i+1);
  }
  assert.equal(v.stages.atk,2);
  assert.equal(power(3),180);
  assert.equal(power(-3),0);
  m.hp=2000;
  cast(0,2);
  assert.equal(m.hp,2675);
  m.ult=100; const cost=v.gelLoss, hp=target.hp; cast(0,-3);
  assert.equal(m.ult,100); assert.equal(v.gelLoss,cost); assert.equal(target.hp,hp);
  assert.equal(target.status,'collapse');
  assert.ok(!target.status2);
}
{
  const {s,target,v,w,cast}=virusBattle();
  target.status='glitch';target.statusTurns=3;
  v.energy=4; w.energy=4;
  cast(0,2);
  assert.equal(w.energy,2);
  for(const turns of [4,5,5]){
    v.energy=4; s.rng=makeRng(42); cast(0,1);
    assert.equal(target.statusTurns,turns);
  }
}
let enhanced=0;
for(let i=0;i<1000;i++){
  const {s,w,cast}=virusBattle();
  cast(0,-3);
  s.rng=makeRng(i); w.energy=4; cast(1,0);
  if(w.glitchHits) enhanced++;
}
assert.ok(enhanced>550&&enhanced<650);
console.log('終焉病毒自擊',enhanced,'/ 1000');
{
  const {s,w,cast,target}=virusBattle();
  target.status='burn';target.statusTurns=4;
  w.actedTurn=s.turn;
  cast(0,-3);
  assert.equal(target.status2,'glitch');
  assert.equal(target.status2Turns,5);
  assert.equal(w.virusUntil,s.turn+3);
  s.turn+=4;
  let normal=0;
  for(let i=0;i<1000;i++){
    s.rng=makeRng(i);
    w.energy=4;w.glitchHits=0;target.hp=5000;
    cast(1,0);
    if(w.glitchHits) normal++;
  }
  assert.ok(normal>260&&normal<340);
}

// 終焉病毒的機率加成結束後，第四、五回合仍能觸發兩回合崩解。
for(const offset of [0,3,4]) {
  const {s,target,w,cast}=virusBattle();
  const second=offset===3;
  if(second){target.status='burn';target.statusTurns=8;}
  cast(0,-3);
  const pass={type:'pass'} as const;
  const advance=()=>resolveTurn(s,[pass,pass]);
  for(let i=0;i<offset;i++) advance();
  const key=second?'status2Turns':'statusTurns';
  assert.equal(target[key],5-offset);
  w.glitchHits=2; w.energy=4; s.rng=makeRng(trigger);
  cast(1,0);
  assert.ok(collapsed(target));
  assert.equal(target[key],2);
  advance();
  assert.equal(target[key],2);
  advance();
  assert.equal(target[key],1);
  advance();
  assert.ok(!collapsed(target));
}
console.log('終焉病毒兩回合崩解與雙異常倒數通過');
{
  const {s,w,cast}=virusBattle();
  cast(0,-3);
  ultStatuses(s,[],1);
  assert.equal(w.virusUntil,undefined);
}
