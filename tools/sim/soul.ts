import assert from 'node:assert/strict';
import {newRun} from '../../src/game/run';
import {makeMon,maxHp,statsOf,scaleEnemyHp} from '../../src/game/creature';
import {battleStats,canAfford,createBattle,doAction,endOfTurn,volOf,checkFaints,type BEvent} from '../../src/game/battle';
import {soulEncounter,soulAppears,soulWin,offer,CLAIM,LOST} from '../../src/game/soul';
import {settlementCandidates} from '../../src/game/settlement';
import {makeRng,next} from '../../src/game/rng';

const mon=(id:string)=>makeMon(id,30,false,false,()=>.5);
const run=newRun(mon('water1'),undefined,{preview:true});
run.party.push(mon('fire1'),mon('grass1'),mon('red_pupil'));
run.soul={phase:'gate'};
assert(soulAppears(.000999));assert(!soulAppears(.001));
const ids=run.party.map(m=>m.uid);
assert(!offer(run,[ids[0],ids[0],ids[2]]));
const copy=structuredClone(run);
copy.party[3].hp=0;assert(!offer(copy,ids.slice(0,3)));copy.party[3].hp=1;
assert(offer(copy,ids.slice(0,3)));assert.equal(copy.party.length,1);
assert(!offer(copy,ids.slice(0,3)));assert.deepEqual(copy.soulPowers,['lost']);
copy.soul={phase:'defeat'};assert.equal(settlementCandidates(copy).length,0);
const old=run.party.map(statsOf);
run.soul={phase:'fight'};assert(soulWin(run,ids[1]));assert(!soulWin(run,ids[1]));
assert.equal(maxHp(run.party[0]),old[0].hp);
for(const k of ['atk','hp','def','spd'] as const)assert.equal(statsOf(run.party[1])[k],Math.round(1.5*old[1][k]));
let seed=0;while(next(makeRng(seed))>=.1)seed++;
function setup(){
  const a=mon('water1'), b=soulEncounter(run).mon;
  a.hp=a.hpFixed=2000;b.hpFixed=2000;b.hp=1200;
  const s=createBattle(makeRng(1),{team:[a,mon('fire1')],name:'A'},{team:[b],name:'B'},false);
  const act=(side:0|1,slot:number,roll=seed)=>{
    s.rng=makeRng(roll);
    const events:BEvent[]=[];
    doAction(s,side,{type:'skill',slot},events);
    return events;
  };
  return {s,a,b,act};
}
{
  // 等級 30、個體值 0，調整前為 402 HP。
  const boss=mon('soul_taker');
  assert.equal(boss.hp,261);
  assert.equal(maxHp(scaleEnemyHp(boss,1.15)),300);
  for(const [hp,feast,damage] of [[120,0,36],[200,10,66],[320,20,100],[2000,0,100]]){
    const {s,a,b,act}=setup();
    a.hpFixed=hp;a.hp=hp-10;
    volOf(s,1).feast=feast;
    const hit=act(1,1).find(e=>e.t==='dmg'&&e.side===0);
    assert(hit?.t==='dmg'&&hit.amount===damage);
    assert.equal(b.hp,1200+Math.floor(damage/2));
    assert.equal(volOf(s,1).feast,feast+1);
    assert.equal(battleStats(s,0).hp,Math.floor(hp*.9));
  }
}
{
  const {s,a,b,act}=setup();
  act(1,0);assert.equal(a.hp,1990);assert.equal(a.statusTurns,2);assert.equal(b.hp,1205);
  endOfTurn(s,[]);endOfTurn(s,[]);assert.equal(a.status,null);
  act(1,2);s.turn++;assert(volOf(s,0).nausea);assert(!act(0,0).some(e=>e.t==='use'));
  s.turn++;assert(!act(0,0).some(e=>e.t==='dmg'));
  for(let n=0;n<5;n++)act(1,1);
  assert(!canAfford(s,1,1));assert.equal(volOf(s,1).cuts,5);
}
{
  const {s,a,b,act}=setup();
  act(1,3);assert.equal(a.hp,1600);assert.equal(b.hp,1000);
  b.ult=100;const before=battleStats(s,1),taken=battleStats(s,0);
  act(1,-3);assert.equal(a.hp,0);
  for(const k of ['atk','hp','def','spd'] as const)assert.equal(battleStats(s,1)[k],before[k]+taken[k]);
  checkFaints(s,[]);assert(s.needSwitch[0]);
}
{
  const {s,a,b,act}=setup();
  s.soulPowers=['lost','claim'];s.turn=5;
  assert(!canAfford(s,0,LOST));s.turn=6;assert(canAfford(s,0,LOST));
  act(0,LOST);assert.equal(b.hp,600);assert.equal(battleStats(s,1).hp,1000);
  assert(!canAfford(s,0,LOST));s.turn=9;assert(!canAfford(s,0,CLAIM));
  s.turn=10;assert(canAfford(s,0,CLAIM));
  const prev=statsOf(a),taken=battleStats(s,1);act(0,CLAIM);assert.equal(b.hp,0);
  assert.equal(maxHp(a),prev.hp+taken.hp);assert.equal(statsOf(a).atk,prev.atk+taken.atk);
  s.turn=12;assert(canAfford(s,0,LOST));
}
{
  const {s,act}=setup();s.soulPowers=['claim'];
  for(const turn of [10,20,30]){
    s.turn=turn;assert(canAfford(s,0,CLAIM));act(0,CLAIM,1);assert(!canAfford(s,0,CLAIM));
  }
  s.turn=40;assert(!canAfford(s,0,CLAIM));
}
console.log('取魂者：觸發、獻祭、死亡、吸收、流血、冷卻及次數限制通過');
{
  const {saveRun,loadRun}=await import('../../src/game/run');
  const store=new Map<string,string>();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k)??null,
  }});
  const draft=structuredClone(run);
  draft.after={bossWin:'nether_whale'};draft.soul={phase:'gate'};
  assert(saveRun(draft));
  const gate=loadRun()!;
  assert(offer(gate,ids.slice(0,3)));assert(saveRun(gate));
  const reward=loadRun()!;
  assert.equal(reward.party.length,1);assert.equal(reward.soul?.phase,'reward');
  assert.equal(reward.after?.bossWin,'nether_whale');assert(!offer(reward,ids.slice(0,3)));
  draft.soul={phase:'fight'};draft.event={id:'',encounter:soulEncounter(draft)};
  assert(saveRun(draft));const fight=loadRun()!;
  assert.equal(fight.event?.encounter?.mon.form,'soul_taker');
  assert(soulWin(fight,ids[0]));assert(saveRun(fight));
  const won=loadRun()!;assert(!soulWin(won,ids[0]));assert.equal(won.party[0].soulBonus,.5);
  console.log('獻祭與勝利存檔、霸主結算與防重複領取通過');
}
