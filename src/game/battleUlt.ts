import { imprint } from './battleOrigin';
// 大招：能量條、施放前後的效果、大招領域（熔岩地面、星空、聖林庇護）
// 規則與資料：src/data/ults.ts；企劃：企劃/完全體大招清單.md。戰鬥主流程在 battle.ts，會呼叫這裡的函式。
import { gelSpecial } from '../data/gels';
import { oraclePower } from '../data/oracle';
import { GODHAND_COMPANION } from '../data/godhand';
import { MOXU_ASCENDED, MOXU_BASE } from '../data/moxu';
import { FIELDS, SKILLS, type Skill, type StatKey, type StatusId } from '../data/skills';
import { ELEM, STANDARD_ELEMS, type Elem } from '../data/types';
import { ULT_GAUGE, ZONES_INFO, ultOf, type UltFx } from '../data/ults';
import { formOf, maxHp, type Mon } from './creature';
import { chance, int } from './rng';
import { STATUS_NAME, STATUS_TURNS, verdantFor, phantomReady, active, addPoison, applyStatus, hasSt, battleSkills, godHandStealableSlots, battleEffectiveness, battleMaxHp, calcDamage, changeStat, checkFaints, clearAll, cloudLayers, dealDamage, statusImmune, healingAmount, held, isGodHand, nameOf, switchIn, volOf, type BEvent, type BattleState, type SideId } from './battle';

/** 有大招的角色（S、SSR 完全體、霸主、守護者），敵我雙方都會集氣、施放 */
export function hasUlt(s: BattleState, side: SideId, m: Mon = active(s, side)) {
  // 專屬（夥伴版）默旭才有大招：冒險中是我方，連線對戰中雙方都可以（伺服器已確認是授權帳號）
  if (m.form === MOXU_BASE || m.form === MOXU_ASCENDED) return !!m.moxuGift && (s.pvp ? true : side === 0);
  return !!ultOf(m.form);
}
// 每次都按入場時的最大生命計算，累計後取整，避免連放的捨入誤差。
export function gelLimitCost(s: BattleState, side: SideId) {
  const v = volOf(s,side), count = v.gelCasts ?? 0;
  const base = v.gelBase ?? maxHp(active(s,side));
  return Math.max(1, Math.round(base * (count + 1) / 10) - Math.round(base * count / 10));
}

export function gelUltBlock(s: BattleState, side: SideId) {
  const m = active(s,side);
  if (m.form!=="origin" && !gelSpecial.has(m.form)) return null;
  const cost = gelLimitCost(s,side);
  if (m.hp <= cost || battleMaxHp(s,side) <= cost) return '生命不足，無法施放大招';
  if (m.form === 'xin3' && hasSt(active(s,side===0?1:0),'collapse')) return '對手已崩解';
  if (m.form === 'mi3' && !hasSt(m,'poison')) return '自身需中毒';
  if (m.form === 'yan3' && volOf(s,side).gelCasts) return '本場已使用';
  if (m.form === 'yan3' && !hasSt(active(s,side===0?1:0),'burn')) return '對手需灼傷';
  if (volOf(s,side).godHandBasicLock) return '只能使用普攻';
  return null;
}

export const ultReady = (s: BattleState, side: SideId) => hasUlt(s, side) && (active(s, side).ult ?? 0) >= ULT_GAUGE.max && !gelUltBlock(s,side);
/** 現在放大招，主要效果會不會白費？會的話回傳原因（畫面提示用；不會攻擊的大招電腦也不會放） */
export function ultWaste(s: BattleState, side: SideId): string | null {
  const me = active(s, side), u = ultOf(me.form);
  if (!u) return null;
  const ux = u.ux, fx = u.fx ?? {}, foe: SideId = side === 0 ? 1 : 0, v = volOf(s, side), fv = volOf(s, foe);
  const team = s.sides[side].team;
  if (me.form === GODHAND_COMPANION && !s.final) {
    const target = active(s, foe);
    if (s.skillThefts?.[me.uid]?.target === target.uid) return '這隻對手的招式已經被神之手偷走了。';
    if (!godHandStealableSlots(s, target).length) return '對手沒有可偷的招式。';
  }
  if (me.form === 'ya3' && (s.zones?.verdant?.turns ?? 0) > 1 && verdantFor(s, side, me)) return '萬物復甦還在持續';
  if (me.form === 'hu3' && s.zones?.resonance?.owner === side && s.zones.resonance.turns > 1) return '共振電場還在持續';
  if (me.form === 'huan3' && (v.mirage ?? 0) > 1) return '幻境還在持續';
  if (u.power > 0 && phantomReady(s, foe, true)) return '對手的幻影會擋下大招';
  if (me.form === 'you3' && v.lantern) return '引魂燈還亮著';
  if (ux.rewind) {
    // 這裡是在出手前判斷（這回合的紀錄還沒寫入），所以往前少算一格
    const past = s.hpLog?.[Math.max(0, (s.hpLog?.length ?? 0) - ux.rewind.turns + 1)] ?? {};
    if (!team.some((m) => (past[m.uid] ?? 0) > m.hp)) return '現在沒有可以倒回的傷勢';
  }
  if (ux.teamHeal && team.every((m) => m.hp <= 0 || (m.hp >= battleMaxHp(s, side, m) && !m.status && !m.status2))) return '全隊都是滿血';
  if (ux.stealBuffs && !Object.values(fv.stages).some((x) => x > 0) && !(ux.stealShield && fv.shield > 0)) return '對手沒有能力提升可以奪走';
  if (ux.zone && s.zones?.[ux.zone.id]?.owner === side) return '領域已經展開了';
  if (fx.field && s.field?.id === fx.field.id && !ux.zone) return '場地已經展開了';
  if (ux.rebirth && v.rebirth) return '已經有浴火重生了';
  if (ux.mirror && v.mirror) return '鏡像已經準備好了';
  if (ux.trueSight && (v.sightUntil ?? 0) >= s.turn + 1) return '全知之瞳還在持續';
  if (ux.seed && fv.seededBy === side) return '對手已經被寄生了';
  return null;
}
export function gainUlt(s: BattleState, side: SideId, amount: number, ev: BEvent[]) {
  const m = active(s, side);
  if (!hasUlt(s, side, m) || m.hp <= 0 || amount <= 0) return;
  const before = m.ult ?? 0;
  m.ult = Math.min(ULT_GAUGE.max, before + Math.round(amount * (side === 1 && !s.pvp ? ULT_GAUGE.enemy : 1)));
  if (m.ult === before) return;
  ev.push({ t: 'ult', side, value: m.ult });
  if (m.ult >= ULT_GAUGE.max && before < ULT_GAUGE.max) ev.push({ t: 'msg', text: `${nameOf(s, side)} 的大招能量集滿了！` });
}


/** 記錄每回合開始時的 HP（時之逆流用，只留最近 3 回合） */
export function logHp(s: BattleState) {
  const snap: Record<string, number> = {};
  for (const sd of s.sides) for (const m of sd.team) snap[m.uid] = m.hp;
  (s.hpLog ??= []).push(snap);
  if (s.hpLog.length > 3) s.hpLog.shift();
}

/** 回合開始：星空領域隨機發生一件事 */
export function zonesTurnStart(s: BattleState, ev: BEvent[]) {
  const z = s.zones?.starry;
  if (!z) return;
  const o = z.owner, f: SideId = o === 0 ? 1 : 0, fm = active(s, f), om = active(s, o);
  if (fm.hp <= 0 || om.hp <= 0) return;
  if (chance(s.rng, 0.005)) {
    const d = fm.hp; fm.hp = 0;
    ev.push({ t: 'dmg', side: f, amount: d, hp: 0, eff: 1, crit: false, shield: volOf(s, f).shield });
    ev.push({ t: 'msg', text: `星空墜落——${nameOf(s, f)} 被整片星空吞沒了！` });
    delete s.zones!.starry; ev.push({ t: 'zone', id: 'starry', owner: o, turns: 0 });
    checkFaints(s, ev); return;
  }
  const keys: StatKey[] = ['atk', 'def', 'spd'], pick = () => keys[int(s.rng, 0, 2)];
  switch (int(s.rng, 1, 4)) {
    case 1: z.nullTurn = s.turn; ev.push({ t: 'msg', text: `星空閃爍……這回合 ${nameOf(s, f)} 的攻擊會被吞沒！` }); break;
    case 2: ev.push({ t: 'msg', text: '星光刺眼！' }); changeStat(s, f, pick(), -1, ev); break;
    case 3: {
      const n = int(s.rng, 1, 3), meteor: Skill = { id: 'starry_meteor', name: '流星', elem: 'dark', power: 20, cost: 0, acc: 100, desc: '' };
      ev.push({ t: 'msg', text: `${n} 顆流星落下！` });
      for (let i = 0; i < n && fm.hp > 0; i++) { const r = calcDamage(s, o, f, meteor); dealDamage(s, f, r.dmg, r.eff, r.crit, 'dark', ev); }
      checkFaints(s, ev); break;
    }
    default: ev.push({ t: 'msg', text: '星空的力量灌注全身！' }); changeStat(s, o, pick(), 1, ev);
  }
}

/** 戰鬥結束時，大招提高的最大 HP 要收回來 */
export function clampAfterBattle(s: BattleState) {
  if (!s.over) return;
  for (const sd of s.sides) for (const m of sd.team) {
    delete m.chill;
    delete m.frostLock; delete m.deepFrost;
    if (sd.vol[m.uid]?.hpUp) m.hp = Math.min(m.hp, maxHp(m));
  }
}

/** 大招出手前：決定這一發的屬性與威力 */
export function prepUlt(s: BattleState, side: SideId, foe: SideId, sk: Skill, ux: UltFx, ev: BEvent[]): Skill {
  const v = volOf(s, side);
  let out = sk;
  if (ux.autoElem) {
    const tgEl = formOf(active(s, foe)).elems, me = active(s, side);
    let best: Elem = 'water', bestEff = -1;
    for (const e of STANDARD_ELEMS) { const x = battleEffectiveness(me.form, e, tgEl); if (x > bestEff) { bestEff = x; best = e; } }
    out = { ...out, elem: best };
    ev.push({ t: 'msg', text: `光線折射成了${ELEM[best].name}屬性！` });
  }
  if (ux.powerRange) {
    const p = int(s.rng, ux.powerRange[0], ux.powerRange[1]);
    out = { ...out, power: p };
    ev.push({ t: 'msg', text: `威力 ${p}！` });
  }
  if (ux.omenBurst) {
    const marks = v.omenMarks ?? [];
    if (marks.length) {
      out = { ...out, power: oraclePower(out.power, marks.length) };
      v.omenMarks = [];
      ev.push({ t: 'ultCue', side, skill: sk.id, marks }, { t: 'omen', side, marks: [] });
      ev.push({ t: 'msg', text: `${marks.length} 道刻紋化為力量！` });
      if (ux.omenDef) {
        v.defBoost = (v.defBoost ?? 0) + marks.length * ux.omenDef;
        ev.push({ t: 'msg', text: `龜甲變得更堅硬了！防禦 +${Math.round(marks.length * ux.omenDef * 100)}%` });
      }
    }
  }
  if (ux.vsShield && volOf(s, foe).shield > 0) out = { ...out, power: Math.round(out.power * ux.vsShield) };
  return out;
}

/** 第二種異常（跟統領者大絕招一樣放在 status2） */
export function applyStatus2(s: BattleState, side: SideId, st: StatusId, ev: BEvent[]): boolean {
  const m = active(s, side), v = volOf(s, side);
  if (st === 'poison' && hasSt(m, st)) return applyStatus(s, side, st, ev);
  if(imprint(s,side,st,ev))return false;
  if (m.hp <= 0 || m.status2 || m.status === st || statusImmune(s, m, st)) return false;
  if (st === 'sleep') v.sleepTurns = 2;
  if (st === 'freeze') delete m.chill;
  if (st==='glitch') {
    if (hasSt(m,'collapse')) return false;
    delete v.strongGlitch; delete v.virusUntil;
  }
  m.status2 = st;
  if (st === 'burn') delete v.burn;
  if (st === 'poison') addPoison(m, true);
  else m.status2Turns = STATUS_TURNS[st] ?? 0;
  ev.push({ t: 'status2', side, status: st });
  ev.push({ t: 'msg', text: `${nameOf(s, side)} 也${STATUS_NAME[st]}了！` });
  return true;
}

/** 大招命中後的額外效果 */
export function afterUlt(s: BattleState, side: SideId, foe: SideId, sk: Skill, ux: UltFx, ev: BEvent[], retained = 100) {
  const me = active(s, side), v = volOf(s, side), fx = sk.fx ?? {};
  const tg = active(s, foe), fv = volOf(s, foe), alive = tg.hp > 0 && !s.over;
  if (alive && ux.nullAbility) ev.push({ t: 'ultCue', side, skill: sk.id });
  if (alive && ux.status2) applyStatus2(s, foe, ux.status2, ev);
  if (alive && ux.allDown) for (const k of ['atk', 'def', 'spd'] as StatKey[]) changeStat(s, foe, k, -ux.allDown, ev);
  for (const st of ux.stats ?? []) { if (st.self ? me.hp > 0 : alive) changeStat(s, st.self ? side : foe, st.key, st.delta, ev); }
  if (alive && ux.stun && tg.form!=='origin' && !isGodHand(tg)) { fv.stun = true; ev.push({ t: 'msg', text: `${nameOf(s, foe)} 被震暈了！接下來無法行動一次！` }); }
  if (ux.selfStun && me.hp > 0 && !isGodHand(me)) { v.stun = true; ev.push({ t: 'msg', text: `${nameOf(s, side)} 過熱了，下一回合無法行動！` }); }
  let movedBuffs = false;
  if (alive && ux.stealBuffs) {
    for (const k of ['atk', 'def', 'spd'] as StatKey[]) {
      const up = fv.stages[k]; if (up <= 0) continue;
      if (!movedBuffs) ev.push({ t: 'ultCue', side, skill: sk.id, ...(ux.stealShield && fv.shield > 0 && { stolenShield: true }) });
      changeStat(s, foe, k, -up, ev);
      changeStat(s, side, k, up, ev);
      movedBuffs = true;
    }
    ev.push({ t: 'msg', text: movedBuffs ? `${nameOf(s, side)} 奪走了對手的能力提升！` : '對手沒有可以奪走的能力提升。' });
  }
  if (alive && ux.stealShield && fv.shield > 0) {
    if (!movedBuffs) ev.push({ t: 'ultCue', side, skill: sk.id, stolenShield: true });
    const sh = fv.shield; fv.shield = 0; ev.push({ t: 'shield', side: foe, amount: 0 });
    v.shield += sh; ev.push({ t: 'shield', side, amount: v.shield });
    ev.push({ t: 'msg', text: `${nameOf(s, side)} 把對手的護盾搶了過來！` });
  }
  // 霸主的 HP 是兩倍，護盾照一般 HP 算，不然太厚
  if (me.hp > 0 && fx.shield) {
    v.shield = Math.max(v.shield, Math.floor(battleMaxHp(s, side, me) * fx.shield * (side === 1 && me.boss ? 0.5 : 1)));
    ev.push({ t: 'ultCue', side, skill: sk.id }, { t: 'shield', side, amount: v.shield });
    ev.push({ t: 'msg', text: `${nameOf(s, side)} 被護盾包圍了！` });
  }
  if (fx.field && !s.over) {
    const turns = fx.field.turns + (held(me, 'tidecrest') ? 2 : 0);
    if (ux.zone) ev.push({ t: 'ultCue', side, skill: sk.id });
    s.field = { id: fx.field.id, turns }; ev.push({ t: 'field', id: fx.field.id, turns });
    ev.push({ t: 'msg', text: `場地變成了「${FIELDS[fx.field.id].name}」！（${turns} 回合）` });
  }
  const team = s.sides[side].team.filter((m) => m.hp > 0);
  const teamShield = sk.id === 'ult_dawn_whale' && cloudLayers(s, side) === 3 ? .2 : ux.teamShield;
  if (teamShield) {
    ev.push({ t: 'ultCue', side, skill: sk.id });
    for (const m of team) { const mv = s.sides[side].vol[m.uid]; mv.shield = Math.max(mv.shield, Math.floor(battleMaxHp(s, side, m) * teamShield)); }
    ev.push({ t: 'shield', side, amount: v.shield }); ev.push({ t: 'msg', text: '我方全隊展開了護盾！' });
  }
  let teamRecovered = false;
  if (ux.teamCleanse) {
    teamRecovered = team.some(m => m.status || m.status2);
    if (teamRecovered) ev.push({ t: 'ultCue', side, skill: sk.id });
    for (const m of team) clearAll(m);
    ev.push({ t: 'status', side, status: null }); ev.push({ t: 'status2', side, status: null });
  }
  if (ux.teamHeal) {
    for (const m of team) {
      const amt = healingAmount(s, side, m, Math.floor(battleMaxHp(s, side, m) * ux.teamHeal), ev);
      m.hp += amt;
      if (amt > 0 && !teamRecovered) {
        ev.push({ t: 'ultCue', side, skill: sk.id });
        teamRecovered = true;
      }
      if (m === me && amt > 0) ev.push({ t: 'heal', side, amount: amt, hp: me.hp });
    }
    ev.push({ t: 'msg', text: ux.teamCleanse ? '全隊回復了 HP，異常狀態也治好了！' : '全隊回復了 HP！' });
  }
  if (alive && ux.seed && !imprint(s,foe,'parasite',ev) && !isGodHand(tg)) {
    fv.seededBy = side;
    ev.push({ t: 'ultCue', side, skill: sk.id }, { t: 'msg', text: `${nameOf(s, foe)} 被種下了寄生孢子！` });
  }
  if (ux.mirror && me.hp > 0) {
    v.mirror = true;
    ev.push({ t: 'ultCue', side, skill: sk.id }, { t: 'msg', text: `${nameOf(s, side)} 的身影映在鏡中……對手的下一擊會被反射！` });
  }
  if (ux.hpUp && me.hp > 0) {
    const before = battleMaxHp(s, side, me); v.hpUp = (v.hpUp ?? 0) + ux.hpUp;
    const gain = battleMaxHp(s, side, me) - before; me.hp += gain;
    ev.push({ t: 'heal', side, amount: gain, hp: me.hp }); ev.push({ t: 'msg', text: `${nameOf(s, side)} 的最大 HP 提高了！` });
  }
  if (ux.aura && me.hp > 0) {
    v.auraUntil = s.turn + ux.aura.turns; v.auraReflect = ux.aura.reflect;
    ev.push({ t: 'ultCue', side, skill: sk.id }, { t: 'msg', text: `${nameOf(s, side)} 的鱗片燒得通紅！接下來 ${ux.aura.turns} 回合，直接攻擊牠會被燙傷！` });
  }
  if (alive && tg.form!=='origin' && ux.seal) {
    const slots = battleSkills(s, tg).flatMap((id, slot) => id ? [{ id, slot }] : []);
    if (slots.length) {
      const { id, slot } = slots[int(s.rng, 0, slots.length - 1)];
      fv.sealed = { slot, until: s.turn + ux.seal };
      ev.push({ t: 'ultCue', side, skill: sk.id });
      ev.push({ t: 'msg', text: `${nameOf(s, foe)} 的「${SKILLS[id]?.name ?? '技能'}」被封鎖了！（${ux.seal} 回合）` });
    }
  }
  if (ux.zone && !s.over) {
    if (!fx.field) ev.push({ t: 'ultCue', side, skill: sk.id });
    s.zones ??= {}; s.zones[ux.zone.id] = { owner: side, turns: ux.zone.turns };
    ev.push({ t: 'zone', id: ux.zone.id, owner: side, turns: ux.zone.turns });
    ev.push({ t: 'msg', text: `展開了「${ZONES_INFO[ux.zone.id].name}」！（${ux.zone.turns} 回合）` });
  }
  if (ux.rebirth && me.hp > 0) {
    v.rebirth = true;
    ev.push({ t: 'ultCue', side, skill: sk.id }, { t: 'msg', text: `${nameOf(s, side)} 的體內燃起不滅之火！` });
  }
  if (alive && ux.nullAbility) {
    (s.nulled ??= []).includes(tg.uid) || s.nulled.push(tg.uid);
    ev.push({ t: 'msg', text: `${nameOf(s, foe)} 的特性被改寫成「無」了！` });
  }
  if (ux.rewind) {
    const past = s.hpLog?.[Math.max(0, (s.hpLog?.length ?? 0) - ux.rewind.turns)] ?? {};
    let total = 0;
    for (const m of s.sides[side].team) {
      if (s.sides[side].vol[m.uid]?.sacrificed || s.sides[side].vol[m.uid]?.seedTurns) continue;
      const old = past[m.uid]; if (old == null || old <= m.hp) continue;
      const gain = Math.min(old, battleMaxHp(s, side, m)) - m.hp; if (gain <= 0) continue;
      if (total === 0) ev.push({ t: 'ultCue', side, skill: sk.id });
      const revived = m.hp <= 0; m.hp += gain; total += gain;
      if (m === me) ev.push({ t: 'heal', side, amount: gain, hp: m.hp });
      if (revived) ev.push({ t: 'msg', text: `${formOf(m).name} 回到了兩回合前——復活了！` });
    }
    ev.push({ t: 'msg', text: total > 0 ? `時間倒流！我方回復了 ${total} HP！` : '時間倒流了……但沒有可以回復的傷勢。' });
    const tm = active(s, foe);
    if (total > 0 && tm.hp > 0 && !s.over) {
      const d = Math.max(1, Math.floor(total * ux.rewind.back));
      ev.push({ t: 'ultImpact', side, skill: sk.id, hit: 0 }, { t: 'msg', text: '逆流的時間反噬了對手！' });
      dealDamage(s, foe, d, 1, false, sk.elem, ev);
    }
  }
  if (ux.blowAway && !s.over) {
    const fsd = s.sides[foe], bench = fsd.team.map((m, i) => i).filter((i) => i !== fsd.active && fsd.team[i].hp > 0);
    if (alive && bench.length && !s.final) {
      ev.push({ t: 'msg', text: `${nameOf(s, foe)} 被打飛了！` });
      switchIn(s, foe, bench[int(s.rng, 0, bench.length - 1)], ev);
    }
    const nt = active(s, foe);
    if (nt.hp > 0 && me.hp > 0 && !s.over) {
      const follow: Skill = { ...sk, power: ux.blowAway };
      ev.push({ t: 'msg', text: '海嘯追擊！' });
      const r = calcDamage(s, side, foe, follow, 1, ux);
      ev.push({ t: 'ultImpact', side, skill: sk.id, hit: 1 });
      dealDamage(s, foe, r.dmg > 0 ? Math.max(1,Math.floor(r.dmg * retained / 100)) : 0, r.eff, r.crit, sk.elem, ev);
      if (active(s, foe).hp > 0) changeStat(s, foe, 'spd', -1, ev);
    }
  }
  if (ux.evade && me.hp > 0) { v.evade = ux.evade; ev.push({ t: 'msg', text: `${nameOf(s, side)} 舞起花冠……接下來 ${ux.evade} 次攻擊都碰不到牠！` }); }
  if (ux.paraChain && !s.over) {
    let u = ev.length - 1; while (u >= 0 && !(ev[u].t === 'use' && (ev[u] as { side: SideId }).side === side)) u--;
    const paralyzed = ev.slice(u + 1).some((e) => e.t === 'status' && e.side === foe && e.status === 'para');
    const nt = active(s, foe);
    if (paralyzed && nt.hp > 0 && me.hp > 0) {
      ev.push({ t: 'msg', text: '雷霆追擊！' });
      const r = calcDamage(s, side, foe, sk, 1, ux);
      ev.push({ t: 'ultImpact', side, skill: sk.id, hit: 1 });
      dealDamage(s, foe, r.dmg > 0 ? Math.max(1,Math.floor(r.dmg * retained / 100)) : 0, r.eff, r.crit, sk.elem, ev);
      if (active(s, foe).hp > 0) changeStat(s, foe, 'spd', -1, ev);
    }
  }
  if (ux.nextFirst) { v.firstTurn = s.turn + 1; ev.push({ t: 'msg', text: '下一回合必定先出手！' }); }
  if (ux.trueSight) { v.sightUntil = s.turn + ux.trueSight; ev.push({ t: 'msg', text: `看穿了一切！接下來 ${ux.trueSight} 回合必定命中、必定暴擊！` }); }
  if (ux.critUp) { v.critUntil = s.turn + ux.critUp.turns; v.critAdd = ux.critUp.add; ev.push({ t: 'msg', text: `接下來 ${ux.critUp.turns} 回合暴擊率提升！` }); }
}

