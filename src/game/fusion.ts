import { gelSpecial } from '../data/gels';
import { ancestor, ORIGIN } from '../data/origin';
import { makeMon, maxHp, type Mon } from './creature';
import type { RunState } from './run';

export const partySize = (r: RunState) => r.party.length + (r.fusion ? 3 : 0);
const viable = (m: Mon) => m.hp > 0 && gelSpecial.has(m.form);
const distinct = (ms:Mon[]) => new Set(ms.map(m=>m.form)).size;
const includesAll = (group:string[], ids:string[]) => ids.every(id=>group.includes(id));

// 只保留真正同時達標的批次。已達標者補血後可用，倒下時暫停資格。
function availableGroups(r:RunState) {
  if(r.fusion || r.settlement || r.splitLight)return [];
  return (r.glowGroups??[])
    .map(group=>r.party.filter(m=>viable(m) && group.includes(m.uid)))
    .filter(group=>distinct(group)>=4);
}
export function glowing(r:RunState) {
  const ready=new Set(availableGroups(r).flat());
  return r.party.filter(m=>ready.has(m));
}
export function canPickFusion(r:RunState,ids:string[]) {
  if(ids.length>4 || new Set(ids).size!==ids.length)return false;
  return availableGroups(r).some(group=>distinct(group.filter(m=>ids.includes(m.uid)))===ids.length);
}
export const fusionReady = (r:RunState) => canPickFusion(r,[]);

// 只改存檔草稿，避免儲存失敗時原本的隊伍先被卸裝。舊版已融合的存檔也適用。
export function returnFusionGear(r:RunState) {
  if(!r.fusion)return;
  const gear=r.fusion.originals.flatMap(({mon})=>mon.held?[mon.held]:[]);
  if(!gear.length)return;
  r.heldBag=[...(r.heldBag??[]),...gear];
  r.fusion.originals=r.fusion.originals.map(({mon,index})=>({mon:{...mon,held:undefined},index}));
}

export function detectFusion(r:RunState) {
  if(r.fusion || r.settlement || r.splitLight) {
    delete r.glowNotice;
    delete r.glowPaused;
    return;
  }
  // 舊版只存聯集，恰好四隻才能確定同批。更多隻時以現有半血狀態重新判定。
  if(r.glow){
    if(!r.glowGroups && r.glow.length===4)r.glowGroups=[r.glow];
    delete r.glow;
  }
  const low=r.party.filter(m=>viable(m) && m.hp*2<=maxHp(m));
  const first=!r.glowGroups?.length;
  // 離隊者不再佔用名單，倒下者仍保留，復活後即可恢復資格。
  let groups=(r.glowGroups??[]).filter(group=>distinct(r.party.filter(m=>group.includes(m.uid)))>=4);
  if(distinct(low)>=4){
    const ids=low.map(m=>m.uid);
    if(!groups.some(group=>includesAll(group,ids))){
      groups=[...groups.filter(group=>!includesAll(ids,group)),ids];
    }
  }
  if(groups.length)r.glowGroups=groups;
  else delete r.glowGroups;
  if(!fusionReady(r)){
    delete r.glowNotice;
    if(r.glowGroups)r.glowPaused=true;
    else delete r.glowPaused;
  }else{
    if(first || r.glowPaused)r.glowNotice=true;
    delete r.glowPaused;
  }
}
export function fuse(r:RunState,ids:string[]) {
  if(ids.length!==4 || !canPickFusion(r,ids))return;
  const ms=r.party.filter(m=>ids.includes(m.uid));
  const mon=makeMon(ORIGIN,Math.max(...ms.map(m=>m.lv)),false,false,()=>.5);
  mon.skills=ancestor.learn.map(([,id])=>id);
  mon.materials=ms.map(m=>m.form);
  const originals=ms.map(mon=>({mon,index:r.party.indexOf(mon)}));
  r.joining=true;
  r.fusion={uid:mon.uid,originals};
  returnFusionGear(r);
  r.party=r.party.filter(m=>!ms.includes(m));
  r.party.splice(originals[0].index,0,mon);
  delete r.glow; delete r.glowGroups; delete r.glowNotice; delete r.glowPaused;
  return mon;
}
export function splitFusion(r:RunState) {
  if(!r.fusion) return;
  const {uid,originals}=r.fusion;
  const live=r.party.some(m=>m.uid===uid && m.hp>0);
  r.party=r.party.filter(m=>m.uid!==uid);
  r.splitLight=[];
  for(const {mon,index} of originals) {
    mon.blessed=true;
    if(!live) mon.hp=0;
    r.party.splice(index,0,mon);
    r.splitLight.push(mon.form);
  }
  delete r.joining; delete r.fusion;
}
