// 每次出招先取樣，再處理命中反應，最後才施加新異常。追擊與毒爆不重入。
import { crystals, ORIGIN } from '../data/origin';
import { chance } from './rng';
import { applyStatus2 } from './battleUlt';
import { GHOSTFIRE, active, volOf, MAX_ENERGY, battleMaxHp, changeStat, hasSt, applyStatus, addChill,
  applyPoisonDamage, protectedByRebirth, healingAmount, clearSt, flareBurn, setPhantoms, discharge, syncEssence,
  type BattleState, type SideId, type BEvent, type Volatile } from './battle';
import { isBasicAttack } from './creature';
import type { StatusId } from '../data/skills';

type Frame=[BattleState,SideId,BEvent[]];
export function imprint(s:BattleState,i:SideId,name:string,ev:BEvent[]) {
  if(active(s,i).form!==ORIGIN) return false;
  if(!active(s,i).hp)return true;
  const marks=volOf(s,i).marks??={};
  if(!marks[name] && Object.keys(marks).length>=8)
    delete marks[Object.keys(marks).sort((a,b)=>marks[a]-marks[b])[0]];
  marks[name]=5;
  ev.push({t:'crystal',side:i,key:name});
  return true;
}
export function awaken(s:BattleState,i:SideId,ev:BEvent[]){
  const m=active(s,i),v=volOf(s,i);
  if(m.form!==ORIGIN || !m.hp || v.awake || m.hp*10>=3*battleMaxHp(s,i)) return;
  v.awake=true;
  for(const k of ['atk','def','spd'] as const)changeStat(s,i,k,2,ev);
  m.ult=100;
  ev.push({t:'ult',side:i,value:100},{t:'crystal',side:i,key:'awake'},{t:'msg',text:'遠古甦醒'});
}
function energy([s,i,ev]:Frame,n:number){
  const v=volOf(s,i);
  v.energy=Math.max(0,Math.min(MAX_ENERGY,v.energy+n));
  ev.push({t:'energy',side:i,value:v.energy});
}
function heal([s,i,ev]:Frame,n:number){
  const m=active(s,i);
  if(m.hp<=0 || n<1)return;
  const amount=healingAmount(s,i,m,Math.floor(n),ev);
  if(amount>0){m.hp+=amount; ev.push({t:'heal',side:i,hp:m.hp,amount});}
}
// 始祖的追加攻擊沿用毒傷的扣盾順序，但必須先判斷重生保護。一般中毒倒數不受影響。
function originDamage(s:BattleState,side:SideId,amount:number,ev:BEvent[]){
  if(protectedByRebirth(s,side))return 0;
  return applyPoisonDamage(s,side,amount,ev);
}
function absorb([s,i,ev]:Frame,rate:number,cap=false){
  const j=i===0?1:0, m=active(s,i),t=active(s,j),before=t.hp;
  if(!m.hp||!before)return;
  const lost=originDamage(s,j,Math.max(1,Math.floor(battleMaxHp(s,j)*rate)),ev);
  if(!cap) heal([s,i,ev],lost);
  else if(lost>0){
    m.originHp=(m.originHp??0)+lost;
    ev.push({t:'gelLimit',side:i,hp:m.hp,max:battleMaxHp(s,i)});
  }
}
export function originEnd(...a:Frame){
  const [s,i,ev]=a,m=active(s,i),v=volOf(s,i),marks=v.marks??{};
  awaken(...a);
  energy(a,marks.sleep?3:1);
  if(marks.poison)heal(a,battleMaxHp(s,i)*.05);
  if(marks.parasite)absorb(a,.03);
  v.originTurns=(v.originTurns??0)+1;
  const pulse=v.originTurns%3===0;
  if(pulse)absorb(a,.01,true);
  if(m.materials?.includes('ya3')){
    ev.push({t:'crystal',side:i,key:'ya3'});
    heal(a,battleMaxHp(s,i)*.05);
  }
  if(pulse && m.materials?.includes('huan3') && (v.phantoms??0)<3){
    setPhantoms(s,i,(v.phantoms??0)+1,ev);
    ev.push({t:'crystal',side:i,key:'huan3'});
  }
  for(const k of Object.keys(marks))if(--marks[k]<=0)delete marks[k];
}
export function originCast(s:BattleState,i:SideId,id:string,ev:BEvent[]){
  const v=volOf(s,i),a:Frame=[s,i,ev],mx=battleMaxHp(s,i);
  if(id==='og_create')v.createReady=s.turn+3;
  if(id==='og_eat')v.devours=(v.devours??0)+1;
  if(id==='ult_origin')v.marks={};
  if(id.startsWith('og_')){
    const key=id.slice(3)+'3';
    if(crystals[key])imprint(s,i,crystals[key].mark,ev);
  }
  if(id==='gift_ya'||id==='og_ya'){
    heal(a,mx*(id==='gift_ya'?.35:.3));
    if(id==='gift_ya'){
      v.essence=(v.essence??0)+Math.floor(mx*.2);syncEssence(s,i,ev);
    }else{
      v.shield+=Math.floor(mx*.2);
      ev.push({t:'shield',side:i,amount:v.shield});
    }
    return true;
  }
  return false;
}
export function originPower(v:Volatile,id:string,base:number){
  if(id==='ult_origin')return (v.awake?350:250)+30*Object.keys(v.marks??{}).length;
  return id==='og_create'&&v.awake?200:base;
}
function statuses(s:BattleState,j:SideId){
  const target=active(s,j),w=volOf(s,j);
  return [target.status,target.status2,target.frostLock?'freeze':null,w.parasite||w.seededBy!=null?'parasite':null,
    (w.wetUntil??-1)>=s.turn?'wet':null].filter((x):x is string=>!!x);
}
const pairs:Record<string,string[]>={
  poison:['poison','burn','bleed'],burn:['burn','freeze'],wet:['para'],sleep:['blind'],
  para:['glitch'],bleed:['parasite'],freeze:['freeze'],glitch:['glitch']
};
export function resonance(s:BattleState,i:SideId,j:SideId){
  const marks=volOf(s,i).marks??{},list=statuses(s,j);
  return list.some(st=>Object.keys(marks).some(k=>!pairs[st]?.includes(k)))?1.2:1;
}
function react(a:Frame,b:Frame,total:number){
  const [s,i,ev]=a,j=b[1],t=active(s,j),v=volOf(s,i),w=volOf(s,j),marks=v.marks??{};
  const mx=battleMaxHp(s,j),list=statuses(s,j);
  if(marks.bleed)heal(a,total*.3);
  if(marks.glitch && chance(s.rng,.3)&&total>1)originDamage(s,j,Math.floor(total/2),ev);
  for(const st of new Set(list)){
    if(!t.hp)break;
    ev.push({t:'crystal',side:j,key:st});
    const match=(k:string)=>{if(!marks[k])return false;delete marks[k];ev.push({t:'crystal',side:i,key:k});return true;};
    const hit=(pct:number)=>{if(t.hp)originDamage(s,j,Math.max(1,Math.floor(mx*pct/100)),ev);};
    switch(st){
      case 'poison':{
        const n=match('poison')?10:t.poisonStacks??1;
        if(match('bleed'))absorb(a,.2);
        hit(3*n*(match('burn')?2:1));
        clearSt(j,t,'poison',ev);break;
      }
      case 'burn':
        if(match('burn')){
          (w.burn??={}).ever=true;
          t[t.status==='burn'?'statusTurns':'status2Turns']=GHOSTFIRE;
          ev.push({t:t.status==='burn'?'status':'status2',side:j,status:'burn',ever:true});
        }
        if(match('freeze'))hit(25);
        flareBurn(s,i,2,ev);break;
      case 'freeze':
        if(match('freeze')){t.deepFrost=true;}
        else {clearSt(j,t,'freeze',ev);delete t.frostLock;delete t.deepFrost;}
        break;
      case 'para':
        energy(b,-2);changeStat(s,j,'spd',-1,ev);
        if(match('glitch'))w.originSeal={slots:t.skills.map((_,idx)=>idx).filter(idx=>!isBasicAttack(t.skills[idx])).slice(0,2),until:s.turn+1+Number(w.actedTurn===s.turn)};
        break;
      case 'sleep':clearSt(j,t,'sleep',ev);w.sleepTurns=0;if(match('blind'))w.stun=true;break;
      case 'bleed':heal(a,total*.5);if(match('parasite'))heal(a,battleMaxHp(s,i)*.3);break;
      case 'glitch':
        if(match('glitch')){
          const second=t.status2==='glitch';
          t[second?'status2':'status']='collapse';t[second?'status2Turns':'statusTurns']=2;
          w.collapseUntil=s.turn+2;w.glitchHits=0;
          ev.push({t:second?'status2':'status',side:j,status:'collapse'});
        }else w.glitchBoost=s.turn+Number(w.actedTurn===s.turn);
        break;
      case 'collapse':hit(20);break;
      case 'parasite':absorb(a,.1);break;
      case 'wet':changeStat(s,j,'def',-2,ev);if(match('para'))energy(b,-MAX_ENERGY);break;
    }
  }
}
export function originHit(s:BattleState,i:SideId,j:SideId,id:string,total:number,shield:number,ev:BEvent[]){
  const m=active(s,i),t=active(s,j),v=volOf(s,i),w=volOf(s,j),a:Frame=[s,i,ev],b:Frame=[s,j,ev];
  const status=(st:StatusId,n=1,who:SideId=j)=>{
    const target=active(s,who);
    for(let k=0;k<n;k++){
      if(target.status && !hasSt(target,st))applyStatus2(s,who,st,ev);
      else applyStatus(s,who,st,ev);
    }
  };
  const steal=(n:number)=>{n=Math.min(n,w.energy);energy(b,-n);energy(a,n);};
  const stages=(all:number)=>{for(const k of ['atk','def','spd'] as const)
    if(all||w.stages[k]>0)changeStat(s,j,k,all||-w.stages[k],ev);};
  if(m.form===ORIGIN){
    if(id==='og_zero'&&shield&&!w.shield)energy(a,1);
    react(a,b,total);
  }
  switch(id){
    case 'og_snap':if(t.hp)originDamage(s,j,Math.max(1,Math.floor(battleMaxHp(s,j)*.03)),ev);break;
    case 'og_zero':stages(0);break;
    case 'og_eat':heal(a,total/2);absorb(a,.05,true);break;
    case 'ult_origin':stages(-2);break;
    case 'gift_mi':status('poison',3,i);heal(a,battleMaxHp(s,i)*.2);status('poison',3);break;
    case 'og_mi':status('poison',3);break;
    case 'gift_bing':case 'og_bing':{
      const frozen=hasSt(t,'freeze')||t.frostLock;
      addChill(s,j,ev,3);
      if(id==='og_bing')changeStat(s,j,'spd',-1,ev);
      else if(!frozen&&(hasSt(t,'freeze')||t.frostLock))changeStat(s,i,'spd',2,ev);
      break;
    }
    case 'gift_yan':case 'og_yan':status('burn');flareBurn(s,i,id==='gift_yan'?2:1,ev);break;
    case 'gift_xin':case 'og_xin':status('glitch');
      if(hasSt(t,'glitch')){t[t.status==='glitch'?'statusTurns':'status2Turns']=3;w.strongGlitch=true;}break;
    case 'gift_you':case 'og_you':heal(a,total);if(id==='gift_you'&&hasSt(t,'blind'))stages(-1);break;
    case 'gift_huan':v.doubleCounter=true;setPhantoms(s,i,3,ev);break;
    case 'og_huan':setPhantoms(s,i,(v.phantoms??0)+2,ev);break;
    case 'gift_hu':discharge(s,j,ev);steal(2);break;
    case 'og_hu':steal(2);if(chance(s.rng,.5))status('para');break;
  }
  for(const key of m.materials??[]){
    if(key==='you3')heal(a,total*.25);
    else if(!t.hp)continue;
    else if(key==='mi3')status('poison',2);
    else if(key==='bing3')addChill(s,j,ev,2);
    else if(key==='yan3'&&chance(s.rng,.5))status('burn');
    else if(key==='xin3'&&chance(s.rng,.5)){status('glitch');if(hasSt(t,'glitch'))w.strongGlitch=true;}
    else if(key==='hu3'){steal(1);if(chance(s.rng,.3))status('para');}
    else continue;
    ev.push({t:'crystal',side:i,key});
  }
}
