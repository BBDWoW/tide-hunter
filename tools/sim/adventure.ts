import assert from 'node:assert/strict';
import {seas,mutations,type Sea} from '../../src/data/hidden';
import {newRun,rollEncounter,type RunState,type Encounter,ZONES,loadRun,saveRun} from '../../src/game/run';
import {makeMon,maxHp,ivStars,recruitCaughtMon} from '../../src/game/creature';
import {arrival,bossTeam,chooseDetour,explore,mutateBoss} from '../../src/game/adventure';
import {active,volOf,createBattle,resolveTurn,aiChoose,checkFaints,forcedSwitch} from '../../src/game/battle';
import {canCaptureEncounter} from '../../src/game/capture';
import {makeRng} from '../../src/game/rng';
import {SONGS,CHORDS} from '../../src/audio/songs';
import {FORMS} from '../../src/data/creatures';
import {ultOf} from '../../src/data/ults';
import {ultimateFx} from '../../src/render/ultimate-fx';
import {readFileSync} from 'node:fs';
import manifest from '../../src/art/sprite_manifest.json';

// 限定夥伴必須有自己的六格原畫、色違、技能定位點與大招。
for(const {form} of Object.values(seas)){
  assert.equal(FORMS[form].sprite,form);
  assert(!FORMS[form].recolor);
  const ult=ultOf(form)!;
  assert.equal(ult.id,'ult_'+form);
  const spec=ultimateFx(ult.id)!;
  assert(Object.hasOwn(manifest[form].sockets,spec.socket));
  for(const folder of ['sprites','shiny']){
    const png=readFileSync(new URL('../../src/art/'+folder+'/'+form+'.png',import.meta.url));
    assert.equal(png.readUInt32BE(16),6*manifest[form].frame);
    assert.equal(png.readUInt32BE(20),manifest[form].frame);
  }
}

const store=new Map<string,string>();
Object.assign(globalThis,{localStorage:{getItem:(k:string)=>store.get(k),setItem:(k:string,v:string)=>store.set(k,v)}});
function start(){
  const r=newRun(makeMon('water1',10),undefined,{preview:true});
  r.picked=0;
  return r;
}
function reload(r:RunState){assert(saveRun(r));return loadRun()!}
const r=start();
r.adventure={pending:'rescue'};
assert.equal(chooseDetour(r,true),'fishing');
r.station=2;arrival(r);
assert.equal(r.adventure.pending,'shoal');
const half=reload(r);
chooseDetour(r,true);chooseDetour(half,false);
assert.equal(half.catchBait,r.catchBait+2);
for(const x of [half,r]){
  x.station=4;arrival(x);
  assert.equal(x.adventure!.pending,'return');
  x.party[0].hp=0;chooseDetour(x,true);
  assert.equal(x.party[0].hp,Math.ceil(maxHp(x.party[0])*(x===r ? .5 : .25)));
  arrival(x);assert(!x.adventure!.pending);
}
const skip=start();skip.adventure={pending:'rescue'};chooseDetour(skip,false);
skip.station=2;arrival(skip);assert(!skip.adventure.pending);
for(const yes of [false,true]){
  const a=start();a.adventure={pending:'legend'};chooseDetour(a,yes);
  assert.equal(reload(a).adventure!.fishing,yes?'legend':undefined);
}
// 無聲的海：上鉤後讀檔仍保底五星，不影響同種的一般 SSR。
{
  const a=start();
  a.station=1;
  a.route[1]=[{kind:'fish',spot:'deep'}];
  let count=0;
  for(let seed=0;seed<100000;seed++){
    a.seed=seed;
    a.adventure={};
    if(explore(a)==='legend')count++;
  }
  assert(count>400 && count<600);
  console.log('巨大黑影 100000 次判定',count);
  a.adventure={pending:'legend'};
  chooseDetour(a,true);
  const shadow={kind:'fish',rarity:'SSR',size:3,x:170} as const;
  const enc=rollEncounter(a,1,shadow);
  a.event={id:'',encounter:enc};
  delete a.adventure.fishing;
  const restored=reload(a);
  const e=restored.event!.encounter!;
  assert.equal(e.legendCatch,true);
  const enemy=e.mon;
  enemy.iv=[-10,-5,2,10];
  enemy.hp=maxHp(enemy);
  const caught=recruitCaughtMon(enemy,e.legendCatch);
  assert.equal(ivStars(caught.iv),5);
  assert.equal(caught.hp,maxHp(caught));
  assert.deepEqual(enemy.iv,[-10,-5,2,10]);
  restored.party.push(caught);
  assert.equal(ivStars(reload(restored).party[1].iv),5);
  const regular=rollEncounter(restored,1,shadow);
  assert(!regular.legendCatch);
  assert.deepEqual(recruitCaughtMon(enemy,regular.legendCatch).iv,enemy.iv);
  enemy.iv=[10,10,10,10];
  assert.deepEqual(recruitCaughtMon(enemy,true).iv,enemy.iv);
}
const found=new Set<string>();
for(let seed=0;seed<400;seed++){
  const x=start();x.seed=seed;x.battlesWon=4;
  for(const [station,spot] of [[1,'shallow'],[3,'wreck'],[4,'reef'],[5,'deep'],[8,'deep']] as const){
    x.station=station;x.route[station]=[{kind:'fish',spot}];
    const event=explore(x);
    if(!event)continue;
    found.add(event);assert.equal(explore(x),event);
    if(event==='legend'){chooseDetour(x,false);continue}
    const sea=event as Sea;
    const y=reload(x);assert.equal(chooseDetour(y,true),'battle');
    const enc=reload(y).event!.encounter!;
    assert.equal(enc.mon.form,seas[sea].form);
    assert(canCaptureEncounter(enc,false));
    assert(!Object.values(ZONES).some(z=>z.pool.includes(enc.mon.form)));
    assert(SONGS[sea].bars.every(k=>CHORDS[k]));
    chooseDetour(x,false);assert.equal(explore(x),undefined);
  }
}
assert.deepEqual(found,new Set([...Object.keys(seas),'legend']));
for(const [i,kind] of Object.keys(mutations).entries()){
  const a=start();a.station=9;
  const enc:Encounter=rollEncounter(a,0,{size:3,x:170,kind:'fish',rarity:'SSR'});
  mutateBoss(a,enc,(i+.5)/20);
  assert.equal(enc.mutation,kind);
  assert(!canCaptureEncounter(enc,true));
  a.event={id:'',encounter:enc};
  const b=createBattle(makeRng(2),{team:a.party,name:'a'},{team:bossTeam(reload(a).event!.encounter!),boss:true,name:'b'},true);
  b.mutation=kind as keyof typeof mutations;
  b.turn=kind==='drain'?2:3;
  const foe=active(b,1);
  if(kind==='twin'){
    const echo=bossTeam({...enc,mon:{...enc.mon,hp:1}})[1];assert.equal(echo.hp,Math.round(maxHp(enc.mon)*.3));
    foe.hp=0;checkFaints(b,[]);
    assert(b.needSwitch[1] && !b.over);
    forcedSwitch(b,1,1);assert(active(b,1).mutant);
    active(b,1).hp=0;checkFaints(b,[]);assert.equal(b.over?.winner,0);continue;
  }
  if(kind==='ancient'){
    const act=aiChoose(b,1);assert(act.type==='skill'&&foe.skills[act.slot]==='ancient_call');
  }
  if(kind==='rage')foe.hp=1;
  const events=resolveTurn(b,[{type:'pass'},{type:'pass'}]);
  if(kind==='rage')assert.equal(volOf(b,1).stages.atk,3);
  if(kind==='crystal')assert.equal(volOf(b,1).shield,Math.ceil(maxHp(foe)/10));
  if(kind==='drain')assert(events.some(e=>e.t==='energy'&&e.side===0&&e.value===1));
  a.after={bossWin:foe.form,trophy:enc.mutation};assert.equal(reload(a).after?.trophy,kind);
}
console.log('五處祕境、傳說釣魚、連續事件、五種霸主與續玩檢查通過');
