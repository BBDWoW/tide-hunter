import {passivesOff,active,volOf,battleMaxHp,battleStats,dealDamage,applyStatus,healingAmount,type SideId,type BEvent,type BattleState} from './battle';
import {gainUlt} from './battleUlt';
import {chance} from './rng';
import {LOST} from './soul';

export function soulWait(s:BattleState,slot:number) {
  const lost=slot===LOST;
  if(s.pvp||!s.soulPowers?.includes(lost?'lost':'claim')||(!lost&&(s.claims??0)>=3))return Infinity;
  return Math.max(0,(lost?s.lostReady??6:s.claimReady??10)-s.turn);
}

export function castSoul(s:BattleState,side:SideId,id:string,ev:BEvent[],backfire=false) {
  const foe=backfire?side:side===0?1:0, me=active(s,side), target=active(s,foe);
  const v=volOf(s,side), w=volOf(s,foe);
  const resize=(who:SideId)=>{
    const m=active(s,who);
    ev.push({t:'godHandHp',side:who,hp:m.hp,max:battleMaxHp(s,who)});
  };
  const weaken=(rate:number)=>{
    if(target.form==='origin')return;
    w.soulScale=(w.soulScale??1)*rate;
    if(target.hp>0)target.hp=Math.max(1,Math.floor(target.hp*rate));
    resize(foe);
  };
  const miss=()=>ev.push({t:'msg',text:'靈魂掙脫了。'});
  if(id==='soul_lost'){
    s.lostReady=s.turn+6;
    if(!chance(s.rng,.2)){miss();return;}
    if(target.form==='origin')return;
    weaken(.5);w.stopTurn=s.turn+1;
    ev.push({t:'msg',text:'失魂：傷害與生命減半，下回合無法行動。'});return;
  }
  if(id==='soul_claim'||id==='ult_soul_taker'){
    const boss=id==='ult_soul_taker';
    if(!boss){s.claimReady=s.turn+10;s.claims=(s.claims??0)+1;}
    if(!chance(s.rng,.1)){miss();return;}
    const taken=battleStats(s,foe);
    const amount=target.hp;
    target.hp=0;w.shield=0;w.rebirth=false;w.claimed=true;
    ev.push({t:'dmg',side:foe,amount,hp:0,eff:1,crit:false,shield:0});
    if(boss){
      const prev=v.taken;
      v.taken={hp:(prev?.hp??0)+taken.hp,atk:(prev?.atk??0)+taken.atk,def:(prev?.def??0)+taken.def,spd:(prev?.spd??0)+taken.spd};
    } else {
      me.soulHp=(me.soulHp??0)+taken.hp;me.soulAtk=(me.soulAtk??0)+taken.atk;
      if(v.godHandHp!=null)v.godHandHp+=taken.hp;
    }
    me.hp=Math.min(battleMaxHp(s,side),me.hp+taken.hp);
    resize(side);ev.push({t:'msg',text:boss?'取魂者奪走了四項能力！':'已吸收最大生命與攻擊！'});return;
  }
  if(id==='soul_sick'){
    if(target.form==='origin')return;
    w.stopTurn=s.turn+1;w.nausea=true;
    ev.push({t:'msg',text:'噁心：攻擊有 20% 機率失效。'});return;
  }
  if(id==='soul_cut')v.cuts=(v.cuts??0)+1;
  if(id==='soul_wash'){
    const amount=Math.min(me.hp,Math.ceil(battleMaxHp(s,side)*.2));
    me.hp-=amount;
    ev.push({t:'dmg',side,amount,hp:me.hp,uncredited:true,eff:1,crit:false,shield:v.shield});
  }
  const base = id === 'soul_claw' ? 10 : battleMaxHp(s,foe) * (id === 'soul_cut' ? .3 : .2);
  const damage = Math.max(1, Math.floor(base * (1 + (passivesOff(s,me) ? 0 : v.feast ?? 0) / 100) * (v.soulScale ?? 1)));
  // 失魂的直傷上限在饗血增傷後套用。
  const dealt = dealDamage(s,foe,id === 'soul_cut' ? Math.min(100, damage) : damage,1,false,'dark',ev,undefined,backfire);
  if(id==='soul_claw'&&target.hp>0) {
    if(target.status==='bleed'||applyStatus(s,foe,'bleed',ev)){ target.statusTurns=2;w.clawBleed=true; }
  }
  if(id==='soul_cut'&&target.hp>0) weaken(.9);
  if(dealt>0){
    gainUlt(s,foe,Math.max(5,50*dealt/battleMaxHp(s,foe)),ev);
    gainUlt(s,side,10,ev);
    feast(s,side,dealt,ev);
  }
}
export function feast(s:BattleState,side:SideId,dmg:number,ev:BEvent[]){
  const m=active(s,side),v=volOf(s,side);
  if(m.form!=='soul_taker'||passivesOff(s,m)||m.hp<=0||dmg<=0)return;
  v.feast=(v.feast??0)+1;
  const amount=healingAmount(s,side,m,Math.floor(dmg/2), ev);
  if(amount>0){m.hp+=amount;ev.push({t:'heal',side,amount,hp:m.hp});}
}
