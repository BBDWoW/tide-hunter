import {FORMS} from '../../src/data/creatures';
import {ultOf} from '../../src/data/ults';
import assert from 'node:assert/strict';
import {active, battleMaxHp, calcDamage, canAfford, createBattle, doAction, endOfTurn, healingAmount, resolveTurn, startFinal, volOf, type Action, type BEvent} from '../../src/game/battle';
import {SKILLS} from '../../src/data/skills';
import {makeMon} from '../../src/game/creature';
import {makeRng} from '../../src/game/rng';
import {tideAt} from '../../src/game/tideCycle';
import {flipEvents} from '../../src/game/pvp';

const pass:Action={type:'pass'}, ult:Action={type:'skill',slot:-3}, move:Action={type:'skill',slot:0};
const mon=(form:string)=>({...makeMon(form,30,false,false,()=>.5),hp:4000,hpFixed:4000});
function duel(left='gull2',right='fire1',boss=false){
  return createBattle(makeRng(52),{team:[mon(left),mon('grass1')],name:'甲'},
    {team:[mon(right)],boss,name:'乙'},false);
}
function hit(s:ReturnType<typeof duel>, id:string){
  active(s,0).skills=[id]; Object.assign(volOf(s,0),{energy:5,sightUntil:99});
  const events:BEvent[]=[];
  doAction(s,0,move,events);
  return events;
}
const s=duel();
s.field={id:'tide',turns:5};
for(let i=1;i<=24;i++) {
  s.turn=i;
  const t=tideAt(i);
  assert.equal(t.name,['平潮','漲潮','滿潮','退潮'][Math.floor((i-1)/3)%4]);
  assert.equal(t.next,tideAt(i+t.left).name);
}
for(const side of [0,1] as const){
  const m=active(s,side);m.hp=2000;s.turn=4;
  volOf(s,side).energy=0;endOfTurn(s,[],side);
  assert.equal(volOf(s,side).energy,2);
  const damage=(turn:number)=>{s.turn=turn;s.rng=makeRng(91);return calcDamage(s,side,side===0?1:0,SKILLS.tackle).dmg};
  assert.ok(Math.abs(damage(7)-damage(1)*1.15)<2);
  s.turn=10;assert.equal(healingAmount(s,side,m,100),75);
  assert.equal(s.field?.id,'tide');
}
for (const [state,skill,cue] of [['poison','ember','ignite'],['bleed','darkbite','sacrifice'],['glitch','zap','overload']] as const){
  const b=duel('gull2','grass1'), foe=active(b,1);
  foe.status2=state;foe.status2Turns=3;
  active(b,0).hp=2000;volOf(b,1).energy=4;
  const ev=hit(b,skill);
  assert.ok(ev.some(e=>e.t==='use' && e.cue===cue));
  if(state==='poison'){assert.ok(ev.some(e=>e.t==='dmg'&&e.amount===1200));assert.equal(foe.status2,null)}
  if(state==='glitch')assert.equal(volOf(b,1).energy,2);
  if(state==='bleed')assert.ok(active(b,0).hp>2000);
}
const bud=duel();active(bud,0).hp=1500;
hit(bud,'leafblade');assert.ok(hit(bud,'watergun').some(e=>e.t==='use'&&e.cue==='sprout'));
for(let i=0;i<4;i++)endOfTurn(bud,[],0);
assert.equal(active(bud,0).hp,2220);
const ice=duel('gull2','frostking',true);
for(let i=0;i<3;i++)resolveTurn(ice,[pass,pass]);
assert.ok(ice.sides[0].team.every(m=>m.status==='freeze'));
const cracked=duel('gull2','frostking',true);
for(let i=0;i<3;i++){if(i<2)hit(cracked,'tackle');resolveTurn(cracked,[pass,pass])}
assert.ok(cracked.sides[0].team.every(m=>!m.status));
const lava=duel('gull2','lavadragon',true);
for(let i=0;i<2;i++)resolveTurn(lava,[pass,pass]);
assert.equal(lava.heat,2);hit(lava,'watergun');resolveTurn(lava,[pass,pass]);
assert.equal(lava.heat,1);assert.equal(active(lava,0).hp,4000);
const grid=duel('gull2','mainframe_leviathan',true);
grid.turn=3;active(grid,0).skills=['tackle','thunder'];volOf(grid,0).energy=5;
resolveTurn(grid,[pass,pass]);assert.ok(!canAfford(grid,0,1));grid.turn=6;assert.ok(canAfford(grid,0,1));
const deep=duel('gull2','nether_whale',true);
deep.turn=3;volOf(deep,0).shield=1;resolveTurn(deep,[pass,pass]);assert.equal(battleMaxHp(deep,0),4000);
volOf(deep,0).shield=0;
for(let i=0;i<24;i++) resolveTurn(deep,[pass,pass]);
assert.equal(battleMaxHp(deep,0),2800);assert.equal(active(deep,0).hp,2800);
const forest=duel('gull2','vine_antler_deer',true);
active(forest,1).hp=1000;assert.ok(resolveTurn(forest,[pass,pass]).some(e=>e.t==='heal'&&e.side===1&&e.amount===200));
hit(forest,'tackle');for(let i=0;i<3;i++)resolveTurn(forest,[pass,pass]);
assert.equal(active(forest,0).hp,3800);assert.equal(forest.broken,false);
for (const pvp of [true,false]){
  const clash=duel('dragon','walrus');clash.pvp=pvp;
  active(clash,0).ult=active(clash,1).ult=100;
  const ev=resolveTurn(clash,[ult,ult]);
  const cast=ev.find(e=>e.t==='clash');assert.ok(cast);
  assert.equal(cast.casts[0].rate+cast.casts[1].rate,150);
  assert.deepEqual(flipEvents([cast])[0],{...cast,casts:[cast.casts[1],cast.casts[0]]});
  for (const side of [0,1] as const)assert.ok(ev.some(e=>e.t==='dmg' && e.side===side && e.amount>0));
  assert.equal(ev.filter(e=>e.t==='clashEnd').length,1);
}
const down=duel('walrus','walrus');down.pvp=true;
for(const i of [0,1] as const){active(down,i).ult=100;active(down,i).hp=1;down.sides[i].team.splice(1)}
resolveTurn(down,[ult,ult]);assert.equal(down.over?.winner,null);
const locked=duel('dragon','walrus');
active(locked,0).ult=active(locked,1).ult=100;volOf(locked,1).stun=true;
assert.ok(!resolveTurn(locked,[ult,ult]).some(e=>e.t==='clash'));assert.equal(active(locked,1).ult,100);
const final=duel('walrus','tide_moxu',true);startFinal(final);active(final,0).ult=100;final.final!.ultIn=0;
assert.ok(resolveTurn(final,[ult,{type:'skill',slot:-2}]).some(e=>e.t==='clash'));
console.log('潮汐週期、反應、霸主、雙方大招與最終決戰對撞通過');

// 合法的攻擊型大招兩兩對戰。色碼也要符合 Canvas 光暈的六碼格式。
const attackers=Object.keys(FORMS).filter(k=>ultOf(k)?.power);
let pairs=0;
for(const a of attackers) for(const b of attackers) {
  const state=duel(a,b);
  state.pvp=true;
  state.rng=makeRng(pairs+11);
  state.turn=pairs%12+1;
  active(state,0).ult=active(state,1).ult=100;
  if(!canAfford(state,0,-3)||!canAfford(state,1,-3)) continue;
  const event=resolveTurn(state,[ult,ult]).find(e=>e.t==='clash');
  assert.ok(event,a+' / '+b);
  for(const i of [0,1] as const) {
    const hp=active(state,i).hp;
    assert.ok(Number.isFinite(hp) && hp>=0,a+' / '+b);
    assert.match(event.casts[i].color,/^#[0-9a-f]{6}$/i);
    assert.ok(event.casts[i].rate>=50 && event.casts[i].rate<=100);
  }
  pairs++;
}
assert.ok(pairs>0);
console.log('大招對撞組合通過',pairs);
