import { gelSpecial } from '../data/gels';
import { ancestor, ORIGIN } from '../data/origin';
import { makeMon, maxHp, type Mon } from './creature';
import type { RunState } from './run';

export const partySize = (r: RunState) => r.party.length + (r.fusion ? 3 : 0);
const viable = (m: Mon) => m.hp > 0 && gelSpecial.has(m.form);
const distinct = (ms:Mon[]) => new Set(ms.map(m=>m.form)).size;
export function detectFusion(r:RunState) {
  if(r.fusion || r.settlement || r.splitLight) return;
  const low = r.party.filter(m=>viable(m) && m.hp*2<=maxHp(m));
  if(distinct(low)<4) return;
  if(!r.glow) r.glowNotice=true;
  r.glow=[...new Set([...(r.glow??[]),...low.map(m=>m.uid)])];
}
export const glowing = (r:RunState) => r.party.filter(m=>viable(m) && r.glow?.includes(m.uid));
export function fuse(r:RunState,ids:string[]) {
  const ms=glowing(r).filter(m=>ids.includes(m.uid));
  if(r.fusion || r.settlement || r.splitLight || ids.length!==4 || new Set(ids).size!==4 || ms.length!==4 || distinct(ms)!==4) return;
  const mon=makeMon(ORIGIN,Math.max(...ms.map(m=>m.lv)),false,false,()=>.5);
  mon.skills=ancestor.learn.map(([,id])=>id);
  mon.materials=ms.map(m=>m.form);
  const originals=ms.map(mon=>({mon,index:r.party.indexOf(mon)}));
  r.joining=true;
  r.fusion={uid:mon.uid,originals};
  r.party=r.party.filter(m=>!ms.includes(m));
  r.party.splice(originals[0].index,0,mon);
  delete r.glow; delete r.glowNotice;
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
