import { imprint } from './battleOrigin';
import { SKILLS, type Skill } from '../data/skills';
import { passivesOff, active, applyStatus, applyStatus2, battleMaxHp, battleStats, dealDamage, hasAb, healingAmount, isGodHand, volOf, type BattleState, type BEvent, type SideId } from './battle';
import { chance } from './rng';

export const WILL = -23;
export function canPassForest(s: BattleState, side: SideId) {
  const sd = s.sides[side], me = active(s, side);
  return me.form === 'pusen' && me.hp > 0 && !sd.forestPassed && !passivesOff(s,me) &&
    !volOf(s, side).godHandBasicLock && sd.team.some(m => m !== me && m.hp > 0);
}

// 預覽和實際結算共用同一份計算，包含禁療、持久戰減療與萬海歸寂的能力削減。
export function forestPlan(s: BattleState, side: SideId) {
  if (!canPassForest(s, side)) return [];
  const others = s.sides[side].team.filter(m => m !== active(s,side) && m.hp > 0);
  const stats = battleStats(s, side);
  const share = (x:number) => Math.floor(x / (2 * others.length));
  return others.map(ally => {
    const forest = {atk:share(stats.atk), def:share(stats.def), spd:share(stats.spd)};
    const before = battleStats(s, side, ally), after = battleStats(s, side, ally, forest);
    const heal = Math.max(0, healingAmount(s, side, ally, Math.floor(before.hp * .3)));
    return {ally, forest, heal, atk:after.atk-before.atk, def:after.def-before.def, spd:after.spd-before.spd};
  });
}

export function passForest(s: BattleState, side: SideId, ev: BEvent[]) {
  const plan = forestPlan(s, side);
  if (!plan.length) return;
  const me = active(s, side), sd = s.sides[side], v = volOf(s, side);
  sd.forestPassed = v.sacrificed = v.claimed = true;
  v.rebirth = false;
  ev.push({t:'use', side, skill:'ps_will'}, {t:'msg', text:'生命傳承！森林的力量流向了隊友。'});
  for (const {ally,forest,heal} of plan) {
    sd.vol[ally.uid].forest = forest;
    ally.hp += heal;
  }
  ev.push({t:'dmg',side,uncredited:true,amount:me.hp,hp:0,eff:1,crit:false,shield:0});
  me.hp = v.shield = 0;
}

export function forestHeal(s: BattleState, side: SideId, n:number, ev:BEvent[]) {
  const m = active(s,side);
  if (m.hp <= 0) return;
  const amount = healingAmount(s,side,m,n, ev);
  if (amount > 0) {
    m.hp += amount;
    ev.push({t:'heal',side,hp:m.hp,amount});
  }
}

export function forestHit(s: BattleState, side: SideId, sk:Skill, ev:BEvent[]) {
  const m = active(s,side), v = volOf(s,side);
  if (m.hp <= 0) return;
  if (sk.id === 'ps_break' && v.energy > 0 && chance(s.rng,.3)) ev.push({t:'energy',side,value:--v.energy});
  if(m.form==='origin'){if(sk.id==='ult_pusen')imprint(s,side,'glitch',ev);return;}
  if (isGodHand(m) || hasAb(s, m, 'waterbarrier')) return;
  if (sk.id === 'ult_pusen') {
    v.seedTurns = v.actedTurn === s.turn ? 4 : 3;
    ev.push({t:'msg',text:'源種在目標身上發芽！目標無法回血，攻擊可能反噬自身。'});
  }
  if (sk.id !== 'ps_virus') return;
  for (const status of ['poison','burn'] as const) {
    if (status === 'poison') {
      if (!applyStatus(s,side,status,ev) && m.status) applyStatus2(s,side,status,ev);
      continue;
    }
    if (m.status === status || m.status2 === status) continue;
    if (applyStatus(s,side,status,ev)) m.statusTurns = 3;
    else if (applyStatus2(s,side,status,ev)) m.status2Turns = 3;
  }
}
export function drainRoot(s:BattleState,side:SideId,target:SideId,ev:BEvent[]) {
  const v = volOf(s,side);
  v.rootUses = (v.rootUses ?? 0) + 1;
  const lost = dealDamage(s,target,Math.max(1,Math.floor(battleMaxHp(s,target)*SKILLS.ps_root.power/100)),1,false,SKILLS.ps_root.elem,ev,undefined,side===target);
  forestHeal(s,side,lost,ev);
}
