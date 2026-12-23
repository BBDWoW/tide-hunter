import {makeMon,maxHp,type Mon} from './creature';
import {next} from './rng';
import type {RunState,Encounter} from './run';

export const LOST = -21, CLAIM = -22;
export const soulAppears = (roll:number) => roll < .001;
export function soulEncounter(r:RunState):Encounter {
  const lv = Math.max(8,...r.party.map(m=>m.lv));
  const mon=makeMon('soul_taker',lv,false,false,()=>next(r.rng));
  mon.skills=['soul_claw','soul_cut','soul_sick','soul_wash'];
  return {mon,rarity:'SSR'};
}
export function validOffer(party:Mon[],ids:string[]) {
  return ids.length===3 && party.filter(m=>m.form!=='origin'&&ids.includes(m.uid)).length===3 &&
    party.some(m=>m.hp>0 && !ids.includes(m.uid));
}
export function offer(r:RunState,ids:string[]) {
  if(r.soul?.phase!=='gate'||!validOffer(r.party,ids)) return false;
  const victims=ids.map(id=>r.party.find(m=>m.uid===id)!);
  r.party=r.party.filter(m=>!ids.includes(m.uid));
  r.soul={...r.soul,phase:'reward',victims};
  if(!r.soulPowers?.includes('lost')) (r.soulPowers??=[]).push('lost');
  return true;
}
export function soulWin(r:RunState,uid:string) {
  const m=r.party.find(m=>m.uid===uid);
  if(!m||r.soul?.phase!=='fight') return false;
  const prev=maxHp(m);
  m.soulBonus=(m.soulBonus??0)+.5;
  if(m.hp>0)m.hp+=maxHp(m)-prev;
  r.soul={...r.soul,phase:'reward',winner:uid};
  if(!r.soulPowers?.includes('claim')) (r.soulPowers??=[]).push('claim');
  return true;
}
