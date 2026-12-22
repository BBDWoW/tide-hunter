import assert from 'node:assert/strict';
import {active, collapsed, dealDamage, createBattle, doAction, effSpeed, hasAb, resolveTurn, switchIn, volOf, type BEvent} from '../../src/game/battle';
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
