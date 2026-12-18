import { mutations, seas, type Mutation, type Sea } from '../data/hidden';
import { makeMon, maxHp, scaleEnemyHp } from './creature';
import { makeRng, next } from './rng';
import { healParty, nodeOf, timeOfDay, type RunState, type Encounter } from './run';

export type Detour = Sea | 'legend' | 'rescue' | 'shoal' | 'return';
export interface Adventure {
  pending?: Detour;
  friend?: 'saved' | 'guided' | 'fed' | 'helped' | 'left';
  visited?: Sea[];
  checked?: number;
  legend?: boolean;
  fishing?: 'legend';
}

// 與戰鬥、掉寶分開擲骰，讀檔與換餌都不能重抽。
function roll(r: RunState, salt:number) {
  return next(makeRng(r.seed ^ Math.imul(r.zoneNo*10+r.station+1,0x9e3779b1) ^ salt));
}
export function arrival(r:RunState) {
  if(r.daily || r.returnTo || r.zoneNo!==0) return;
  const a=r.adventure;
  if(!a) return;
  if(r.station>=4 && (a.friend==='guided'||a.friend==='fed')) a.pending='return';
  else if(r.station>=2 && a.friend==='saved') a.pending='shoal';
}
export function explore(r:RunState) {
  if(r.daily || r.returnTo || nodeOf(r).kind!=='fish') return;
  const a=r.adventure??={};
  if(a.pending || a.checked===r.zoneNo*10+r.station) return a.pending;
  a.checked=r.zoneNo*10+r.station;
  if(a.checked===0) {
    if(roll(r,17)<.35) a.pending='rescue';
  } else if(!a.legend && roll(r,29)<.035) a.pending='legend';
  else {
    const t=timeOfDay(r), spot=nodeOf(r).spot;
    const sea:Sea|undefined=spot==='wreck'?'ruins':spot==='deep'&&t==='night'?'dark':
      t==='dusk'?'time':spot==='shallow'&&t==='day'?'sky':spot==='reef'&&r.battlesWon>=3?'bones':undefined;
    if(sea && !a.visited?.includes(sea) && roll(r,71)<.22) a.pending=sea;
  }
  return a.pending;
}
export function chooseDetour(r:RunState,yes:boolean): 'battle'|'fishing'|'voyage' {
  const a=r.adventure, id=a?.pending;
  if(!a || !id) return 'voyage';
  delete a.pending;
  if(id==='rescue') a.friend=yes?'saved':'left';
  else if(id==='shoal'){
    a.friend=yes?'fed':'guided';
    if(!yes) r.catchBait+=2;
    return 'voyage';
  } else if(id==='return'){
    const fed=a.friend==='fed';
    if(yes) healParty(r,fed ? .5 : .25,true);
    else r.lures.legend+=fed?2:1;
    a.friend='helped';
    return 'voyage';
  } else if(id==='legend'){
    a.legend=true;
    if(yes) a.fishing='legend';
  } else if(yes){
    (a.visited??=[]).push(id);
    const mon=makeMon(seas[id].form,Math.min(30,5+r.zoneNo*7+r.station),false,true,()=>next(r.rng));
    r.event={id:'',encounter:{mon,rarity:'SSR',sea:id}};
    return 'battle';
  }
  return 'fishing';
}
export function mutateBoss(r:RunState,enc:Encounter,draw=roll(r,137)) {
  if(r.daily || r.returnTo || !enc.mon.boss || enc.final || enc.mutation || draw>=.25) return;
  const kind=(Object.keys(mutations) as Mutation[])[Math.floor(draw*20)];
  enc.mutation=kind;
  if(kind==='ancient') enc.mon.skills.push('ancient_call');
}
export function bossTeam(enc:Encounter){
  if(enc.mutation!=='twin') return [enc.mon];
  const twin=scaleEnemyHp(structuredClone(enc.mon),.3);
  twin.hp=maxHp(twin); twin.uid+='-echo'; twin.mutant=true;
  return [enc.mon,twin];
}
