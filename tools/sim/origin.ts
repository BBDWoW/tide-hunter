import assert from 'node:assert/strict';
import { crystals, extraMoves, originMoves } from '../../src/data/origin';
import { makeMon,maxHp } from '../../src/game/creature';
import { canPickFusion, fusionReady, detectFusion, glowing, fuse,partySize,splitFusion } from '../../src/game/fusion';
import { saveRun, loadRun, equipHeld, newRun, type RunState } from '../../src/game/run';
import { makeRng } from '../../src/game/rng';
import { addBayMon,returnFromRun,type Meta } from '../../src/game/meta';
import { buildMon,checkEntry,pvpUsable } from '../../src/game/pvp';
import { active,volOf,createBattle,battleMaxHp,battleSkills,canAfford,applyStatus,changeStat,doAction,endOfTurn,checkFaints,skillFor,clampAfterBattle,type BEvent } from '../../src/game/battle';
import { animatedFx } from '../../src/render/animated-skill-fx';
import { ultimateFx } from '../../src/render/ultimate-fx';
const ids=Object.keys(crystals);
const mon=(id:string)=>makeMon(id,30,false,false,()=>.5);
const crew=(forms:string[])=>{
  const r=newRun(mon(forms[0]),undefined,{preview:true});
  r.party=forms.map(mon);
  for(const m of r.party)m.hp=Math.floor(maxHp(m)/2);
  detectFusion(r);
  return r;
};
const test=crew(['mi3','mi3','bing3','xin3']);
assert(!fusionReady(test));
test.party.push(mon('yan3'));test.party[4].hp=0;detectFusion(test);assert(!fusionReady(test));
test.party[4].hp=1;detectFusion(test);assert.equal(glowing(test).length,5);
assert(!fuse(test,test.party.slice(0,4).map(m=>m.uid)));
const r=crew(ids.slice(0,6));
const chosen=r.party.slice(0,4);
chosen[0].lv=40;chosen[0].bayId='home';
const before=structuredClone(chosen);
chosen[1].hp=maxHp(chosen[1]);
const ur=fuse(r,chosen.map(m=>m.uid))!;
assert(ur);assert.equal(ur.lv,40);assert.equal(ur.hp,maxHp(ur));assert.equal(partySize(r),6);
assert(!pvpUsable(ur.form));assert(!fuse(r,chosen.map(m=>m.uid)));
const restored:RunState=JSON.parse(JSON.stringify(r));restored.party[0].hp=0;
splitFusion(restored);splitFusion(restored);
assert.equal(restored.party.length,6);
assert.deepEqual(restored.party.slice(0,4).map(m=>[m.uid,m.iv,m.hp,m.blessed]),before.map(m=>[m.uid,m.iv,0,true]));
const meta={bay:[{id:'home',bond:0,evoMemory:[],root:'mi1'}]} as Meta;
returnFromRun(meta,restored.party);assert(meta.bay[0].blessed);
assert(addBayMon(meta,restored.party[1]).blessed);
const battle=(m=structuredClone(ur))=>{
 const foe=mon('ya3');foe.hpFixed=foe.hp=10000;
 return createBattle(makeRng(27),{team:[m],name:'甲'},{team:[foe],name:'乙'},false);
};
const ev:BEvent[]=[];
const cast=(s:ReturnType<typeof battle>,slot:number)=>{
 volOf(s,0).energy=5;
 assert(canAfford(s,0,slot),slot);
 doAction(s,0,{type:'skill',slot},ev);
};
for(const id of ids){
 const m=mon(id);m.blessed=true;
 const entry={form:id,skills:m.skills,blessed:true};
 assert.equal(checkEntry(entry,30),null);
 const s=battle(buildMon(entry,30,'a'));
 assert.equal(battleSkills(s,active(s,0))[4],extraMoves(m)[0]);
 cast(s,4);assert(ev.some(e=>e.t==='use'&&e.skill===extraMoves(m)[0]));
 assert.equal(extraMoves(mon(id)).length,0);
}
for(const sk of originMoves)assert(animatedFx(sk.id),sk.id);
assert.deepEqual(ultimateFx('ult_origin')?.impacts,[26]);
assert.equal(ultimateFx('ult_origin')?.frames,66);
for(const forms of [ids.slice(0,4),ids.slice(4)]){
 const u=crew(forms);const m=fuse(u,u.party.map(x=>x.uid))!;
 for(let slot=0;slot<8;slot++){
  const s=battle(structuredClone(m));
  assert.equal(battleSkills(s,active(s,0)).length,8);
  const id=skillFor(m,slot,s).id, hp=active(s,1).hp;
  ev.length=0;
  cast(s,slot);
  assert(ev.some(e=>e.t==='use'&&e.skill===id));
  if(slot>=4){
    const fx=animatedFx(id);
    assert.equal(fx?.hitFrame,13,id);
    assert.equal(!!fx?.self,id==='og_ya',id);
    assert.equal(hp>active(s,1).hp,id!=='og_ya',id);
  }
 }
}
const s=battle(),v=volOf(s,0),me=active(s,0),foe=active(s,1);
const mx=maxHp(me);me.hp=mx-1;
for(let turn=1;turn<=3;turn++){s.turn=turn;endOfTurn(s,ev,0);}
assert.equal(maxHp(me),mx+100);assert.equal(me.hp,mx-1);assert.equal(foe.hp,9900);
for(const st of ['burn','freeze','poison','sleep','bleed','glitch','blind','para','collapse'] as const)assert(!applyStatus(s,0,st,ev));
assert.equal(Object.keys(v.marks!).length,8);assert(!me.status);
changeStat(s,0,'atk',-1,ev);assert.equal(v.stages.atk,0);
me.hp=Math.floor(mx*.29);checkFaints(s,ev);checkFaints(s,ev);
assert.equal(v.stages.atk,2);assert.equal(me.ult,100);assert.equal(skillFor(me,-3,s).power,590);
cast(s,-3);assert.equal(battleMaxHp(s,0),mx+100-Math.round(mx/10));assert.deepEqual(v.marks,{});
me.ult=100;cast(s,-3);assert.equal(battleMaxHp(s,0),mx+100-Math.round(mx/5));
assert.equal(maxHp(me),mx+100);s.over=true;clampAfterBattle(s);assert.equal(battleMaxHp(s,0),mx+100);
console.log('始源融合、六格限制、回港、祝福、雙頁、甦醒與生命上限通過');

// 所有四族組合都可往返，不依賴抽中或選擇的順序。
let combinations=0;
for(let a=0;a<5;a++)for(let b=a+1;b<6;b++)for(let c=b+1;c<7;c++)for(let d=c+1;d<8;d++){
 const r=crew([a,b,c,d].map(i=>ids[i]));
 const uids=r.party.map(m=>m.uid);
 const m=fuse(r,[...uids].reverse())!;
 assert.equal(new Set(extraMoves(m)).size,4);
 splitFusion(r);assert.deepEqual(r.party.map(m=>m.uid),uids);
 combinations++;
}
assert.equal(combinations,70);
import {blessingsMatch} from '../../src/game/pvpRoom';
const entry={bayId:'home',form:'mi3',blessed:true,skills:mon('mi3').skills};
const granted=new Map([['home','mi3']]);
assert(blessingsMatch([entry],granted));
assert(!blessingsMatch([entry,entry],granted));
assert(!blessingsMatch([{...entry,form:'bing3'}],granted));
assert(!blessingsMatch([{...entry,bayId:'other'}],granted));
assert(checkEntry({...entry,skills:['gift_mi'],legacy:'gift_mi'},30));
const chain=battle(), target=active(chain,1), own=active(chain,0);
own.materials=[];
applyStatus(chain,0,'poison',ev);applyStatus(chain,0,'burn',ev);
applyStatus(chain,1,'poison',ev);
cast(chain,0);
assert.equal(target.status,null);
assert.deepEqual(volOf(chain,0).marks,{});
assert(target.hp<=3700);
for(let n=0;n<3;n++)cast(chain,2);
volOf(chain,0).energy=5;assert(!canAfford(chain,0,2));
cast(chain,3);volOf(chain,0).energy=5;
chain.turn+=2;assert(!canAfford(chain,0,3));
chain.turn++;assert(canAfford(chain,0,3));
console.log('70 種組合、對戰祝福核對、毒爆共鳴、使用次數與冷卻通過');

// 受擊先壓縮再回彈，不受幀率或朝向影響，停頓期間也不重複施力。
import { jellyState, stepJelly } from '../../src/render/origin-motion';
for(const fps of [24,30,60,120]){
  const state=jellyState(), mirror=jellyState(), idle=jellyState();
  const pose={lunge:0,shake:0,flip:false,flash:0};
  let compressed=0, rebound=0;
  for(let frame=0;frame<=fps;frame++){
    const t=frame/fps;
    const hit={...pose,shake:t<.25?1:0};
    const a=stepJelly(state,hit,1/fps,t);
    const b=stepJelly(mirror,{...hit,flip:true},1/fps,t);
    const rest=stepJelly(idle,pose,1/fps,t);
    assert.equal(a.height,b.height);
    assert.equal(a.lean,-b.lean);
    assert(Math.abs(a.width*a.width*a.height-1)<1e-6);
    compressed=Math.min(compressed,a.height-rest.height);
    rebound=Math.max(rebound,a.height-rest.height);
    if(t===1) assert(Math.abs(a.height-rest.height)<.003);
  }
  assert(compressed<-.13 && compressed>-.15 && rebound>.05 && rebound<.06);
  const paused=stepJelly(state,pose,0,1);
  assert.deepEqual(stepJelly(state,pose,0,1),paused);
}
console.log('始祖回彈、體積、左右朝向與不同幀率檢查通過');
// 少一種就暫停提醒。讀檔後復活（即使超過半血）應只提醒一次。
{
 const r=crew(ids.slice(0,4));
 assert(r.glowNotice);
 r.party[0].hp=0;
 detectFusion(r);
 assert(!r.glowNotice && !fusionReady(r));
 const loaded:RunState=JSON.parse(JSON.stringify(r));
 loaded.party[0].hp=maxHp(loaded.party[0]);
 detectFusion(loaded);
 assert(loaded.glowNotice && fusionReady(loaded));
 delete loaded.glowNotice;
 detectFusion(loaded);
 assert(!loaded.glowNotice);
 loaded.party.pop();
 detectFusion(loaded);
 assert(!fusionReady(loaded));
}

// 浴火重生後的下一回合，追加攻擊與吸收都不能穿透保護或增加生命上限。
for(const slot of [0,2,null]){
 const m=structuredClone(ur);
 m.materials=['you3','huan3','ya3','hu3'];
 const foe=mon('cinder_phoenix');foe.hpFixed=1000;
 const s=createBattle(makeRng(27),{team:[m],name:'甲'},{team:[foe],name:'乙'},false);
 s.turn=2;
 const enemy=active(s,1);
 volOf(s,1).rebirth=true;
 enemy.hp=0;
 checkFaints(s,ev);
 assert.equal(enemy.hp,1000);
 s.turn=3;
 assert.equal(volOf(s,1).invulnUntil,3);
 const mx=battleMaxHp(s,0);
 if(slot===null){
   volOf(s,0).originTurns=2;
   endOfTurn(s,ev,0);
 }else cast(s,slot);
 assert.equal(enemy.hp,1000);
 assert.equal(battleMaxHp(s,0),mx);
 s.turn=4;
 if(slot===null){
   volOf(s,0).originTurns=5;
   endOfTurn(s,ev,0);
 }else cast(s,slot);
 assert(enemy.hp<1000);
 assert.equal(battleMaxHp(s,0),mx+(slot===2?50:slot===null?10:0));
}
console.log('始祖追加傷害、重生保護與融合提醒恢復通過');

// ABCD 與 CDEF 各自達標，不能拼出 ABEF。重排與補滿後同樣適用。
{
 const r=crew(ids.slice(0,4));
 r.party.push(mon(ids[4]),mon(ids[5]));
 const u=r.party.map(m=>m.uid);
 for(const [i,m] of r.party.entries())m.hp=i<2?maxHp(m):1;
 detectFusion(r);
 for(const m of r.party)m.hp=maxHp(m);
 r.party.reverse();
 const loaded:RunState=JSON.parse(JSON.stringify(r));
 detectFusion(loaded);
 assert.equal(glowing(loaded).length,6);
 assert(canPickFusion(loaded,[u[2],u[3]]));
 assert(!canPickFusion(loaded,[u[0],u[4]]));
 assert(!fuse(loaded,[u[0],u[1],u[4],u[5]]));
 assert(fuse(structuredClone(loaded),u.slice(0,4)));
 assert(fuse(structuredClone(loaded),u.slice(2)));
 loaded.glow=u;delete loaded.glowGroups;
 detectFusion(loaded);assert(!fusionReady(loaded));
 loaded.glow=u.slice(0,4);detectFusion(loaded);assert(fusionReady(loaded));
 for(const m of loaded.party)m.hp=1;
 for(let i=0;i<30;i++)detectFusion(loaded);
 assert.equal(loaded.glowGroups?.length,1);
 assert(fuse(loaded,[u[0],u[1],u[4],u[5]]));
}

// 四件裝備（含同名道具）各退一次，存檔失敗不動原本的隊伍與背包。
{
 const r=crew(ids.slice(0,5));
 const gear=['swiftfin','sharpfang','sharpfang','scope','sparkcell'] as const;
 r.party.forEach((m,i)=>m.held=gear[i]);
 r.heldBag=['shellplate'];
 const next={...r};
 const chosen=r.party.slice(0,4).map(m=>m.uid);
 const fused=fuse(next,chosen)!;
 assert(fused);
 const bag=['shellplate',...gear.slice(0,4)];
 assert.deepEqual(next.heldBag,bag);
 assert(next.fusion!.originals.every(({mon})=>!mon.held));
 assert.equal(next.party[1].held,'sparkcell');
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 let raw='',fail=true;
 try{
   Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
     getItem:()=>raw,setItem:(_:string,data:string)=>{if(fail)throw Error('full');raw=data;}
   }});
   assert(!saveRun(next));assert.deepEqual(r.heldBag,['shellplate']);
   assert.deepEqual(r.party.map(m=>m.held),gear);
   fail=false;
   // 舊版存檔仍有裝備在素材上，載入、重存與重讀都不應複製。
   const old=structuredClone(next);old.heldBag=['shellplate'];
   old.fusion!.originals.forEach(({mon},i)=>mon.held=gear[i]);
   assert(saveRun(old));
   const migrated=loadRun()!;
   assert.deepEqual(migrated.heldBag,bag);
   assert(saveRun(migrated));
   const again=loadRun()!;assert.deepEqual(again.heldBag,bag);
   equipHeld(again,again.party[0],'sharpfang');
   assert.equal(again.party[0].held,'sharpfang');
   equipHeld(again,again.party[0],null);
   splitFusion(again);
   assert.deepEqual(again.heldBag!.sort(),bag.sort());
   assert(again.party.slice(0,4).every(m=>!m.held && m.blessed));
 }finally{
   if(previous)Object.defineProperty(globalThis,'localStorage',previous);
   else Reflect.deleteProperty(globalThis,'localStorage');
 }
}

// 世界樹之心：低血時正常加盾，滿血反覆施放不超限，外來高盾不被削減。
{
 const tree=crew(['ya3','you3','huan3','hu3']);
 const m=fuse(tree,tree.party.map(x=>x.uid))!;
 const s=battle(m),me=active(s,0),v=volOf(s,0);
 const mx=battleMaxHp(s,0),cap=Math.floor(mx*.3);
 me.hp=1;
 cast(s,4);
 assert.equal(me.hp,1+Math.floor(mx*.3));assert.equal(v.shield,Math.floor(mx*.2));
 me.hp=mx;
 for(let turn=1;turn<=20;turn++){s.turn=turn;cast(s,4);assert.equal(v.shield,cap);}
 v.shield=mx;cast(s,4);assert.equal(v.shield,mx);
 v.shield=1;cast(s,4);assert.equal(v.shield,cap);
}
console.log('同批融合、裝備退回、舊檔遷移與世界樹護盾上限通過');
