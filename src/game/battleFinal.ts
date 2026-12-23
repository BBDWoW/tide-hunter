import {imprint} from './battleOrigin';
// 最終決戰：統領者・潮汐默旭（三條血、召喚霸主 1 對 2、大絕招、漁夫的釣竿）
// 戰鬥主流程在 battle.ts；resolveTurn 遇到最終決戰時會交給這裡的 resolveFinal。
import { MOXU_ASCENDED, MOXU_ASCENDED_BOOST, MOXU_ASCENDED_SKILLS } from '../data/moxu';
import { type StatKey, type StatusId } from '../data/skills';
import { formOf, makeMon, maxHp, scaleEnemyHp } from './creature';
import { next } from './rng';
import { expireCollapse, addPoison, tryClash, battleMaxHp, MAX_STAT_STAGE, ALL_STATUS, FINAL_SUMMONS, FINAL_TUNE, ROD_CD, ROD_DMG, ROD_DOWN, STATUS_NAME, STATUS_TURNS, ULT_EVERY, ULT_EVERY_ASCENDED, absorbSummonShield, active, aiChoose, canAfford, checkEnrage, checkFaints, doAction, effSpeed, statusImmune, endOfTurn, freshVol, godHandLockedAction, skillFor, syncGodHandHp, volOf, type Action, type BEvent, type BattleState, type SideId } from './battle';
import { zonesTurnStart } from './battleUlt';

// ── 最終決戰：統領者・潮汐默旭 ──
export function startFinal(s: BattleState) {
  s.final = { phase: 1, ally: null, ultIn: ULT_EVERY - 1, rodCd: 0, rodUses: 0, summonShield: 0 };
  const main = s.sides[1].team[0];
  main.hpFixed = Math.round(maxHp(main) * FINAL_TUNE.barHp); main.hp = main.hpFixed;
  syncGodHandHp(s);
}
/** 對手場上的位置：0 = 統領者，ally = 被召喚的霸主 */
export const finalSlots = (s: BattleState) => [0, ...(s.final?.ally != null ? [s.final.ally] : [])].filter((i) => s.sides[1].team[i]?.hp > 0);
export const canRod = (s: BattleState) => !!s.final && s.final.phase >= 2 && s.final.rodCd <= 0 && !s.over;

/** 暫時把某一隻設成出場中，執行完再換回統領者（引擎裡大部分邏輯都只看「出場中」的那一隻） */
export function withSlot<T>(s: BattleState, idx: number, fn: () => T): T {
  s.sides[1].active = idx;
  try { return fn(); } finally { s.sides[1].active = 0; }
}
/** 幫對手方的事件標上是哪一隻 */
export function tagSlot(ev: BEvent[], from: number, idx: number) {
  for (let i = from; i < ev.length; i++) { const e = ev[i] as { side?: number; slot?: number }; if (e.side === 1 && e.slot === undefined) e.slot = idx; }
}

export function finalFaint(s: BattleState, ev: BEvent[]) {
  const F = s.final!, S1 = s.sides[1], main = S1.team[0];
  if (F.ally != null) {
    const al = S1.team[F.ally];
    if (al.hp <= 0) {
      al.status = null;
      ev.push({ t: 'faint', side: 1, slot: F.ally });
      ev.push({ t: 'msg', text: `${formOf(al).name} 倒下了，沉回了海裡！` });
      F.ally = null;
      if (F.summonShield > 0) {
        F.summonShield = 0;
        ev.push({ t: 'summonShield', side: 1, slot: 0, amount: 0 });
        ev.push({ t: 'msg', text: '統領者的召喚護盾消失了！' });
      }
    }
  }
  if (main.hp > 0 || F.ally != null || s.over) return;
  if (F.phase === 1) {
    // 第一條血沒了：第二條血補滿，召喚一隻霸主
    delete S1.vol[main.uid].soulScale;
    delete S1.vol[main.uid].claimed;
    F.phase = 2; F.rodCd = 0; // 進入第二條血就能馬上用釣竿
    main.hp = maxHp(main); main.status = null; delete main.chill; delete main.frostLock; delete main.deepFrost; S1.enraged = false;
    const v = S1.vol[main.uid]; v.stages = { atk: 0, def: 0, spd: 0 }; v.shield = 0; v.charged = false;
    ev.push({ t: 'msg', text: '潮汐・默旭：「……不錯。那就讓你們見識，萬潮真正的力量。」' });
    ev.push({ t: 'phase2', side: 1, slot: 0, hp: main.hp, max: main.hp });
    const id = FINAL_SUMMONS[Math.floor(next(s.rng) * FINAL_SUMMONS.length)];
    const al = scaleEnemyHp(makeMon(id, Math.max(1, main.lv - FINAL_TUNE.summonDrop), true, true), 2 * (S1.mods?.hp ?? 1));
    S1.team.push(al); S1.vol[al.uid] = freshVol(); F.ally = S1.team.length - 1; F.summoned = id;
    ev.push({ t: 'summon', side: 1, slot: F.ally, form: id, lv: al.lv, hp: al.hp, max: maxHp(al) });
    ev.push({ t: 'msg', text: `${formOf(al).name} 回應了統領者的潮聲，加入了戰鬥！` });
    F.summonShield = main.hp * FINAL_TUNE.summonShield;
    ev.push({ t: 'summonShield', side: 1, slot: 0, amount: F.summonShield });
    ev.push({ t: 'msg', text: '統領者獲得相當於最大生命 500% 的護盾！可以打破護盾，或擊倒協戰霸主解除。' });
    ev.push({ t: 'msg', text: '漁夫握緊了釣竿……現在可以使用「漁夫的釣竿」了！' });
    return;
  }
  if (F.phase === 2) {
    const hp = Math.round(maxHp(main) * MOXU_ASCENDED_BOOST) * FINAL_TUNE.ascendedHp;
    F.phase = 3; F.ultIn = ULT_EVERY_ASCENDED - 1;
    main.form = MOXU_ASCENDED; main.skills = [...MOXU_ASCENDED_SKILLS];
    main.hpFixed = hp; main.hp = hp; main.status = null; delete main.chill; delete main.frostLock; delete main.deepFrost; main.statusTurns = 0;
    s.field = null; s.traps = [0, 0];
    S1.vol[main.uid] = freshVol();
    ev.push({ t: 'phase3', side: 1, slot: 0, hp, max: hp, energy: S1.vol[main.uid].energy });
    syncGodHandHp(s, ev);
    return;
  }
  main.status = null; delete main.chill; delete main.frostLock; delete main.deepFrost;
  ev.push({ t: 'faint', side: 1, slot: 0 });
  ev.push({ t: 'msg', text: '潮汐・默旭 的最後一條潮，平息了。' });
  s.over = { winner: 0 }; ev.push({ t: 'end', winner: 0 });
}

/** 漁夫的釣竿：魚線和魚鉤橫掃全場，對手每一隻受到最大 HP 10% 的傷害、攻擊防禦各 −2；我方全隊攻擊、防禦、速度各 +1。每 15 回合一次 */
export function doRod(s: BattleState, ev: BEvent[]) {
  const F = s.final!, S1 = s.sides[1];
  if (!canRod(s)) { ev.push({ t: 'msg', text: '釣竿還沒準備好……' }); return; }
  F.rodCd = ROD_CD; F.rodUses++;
  ev.push({ t: 'rod', side: 0 });
  ev.push({ t: 'msg', text: '漁夫跳了出來，甩起釣竿——魚線和魚鉤橫掃整片海面！' });
  const targets = finalSlots(s);
  for (const i of targets) {
    const m = S1.team[i];
    const d = absorbSummonShield(s, m, Math.max(1, Math.floor(maxHp(m) * ROD_DMG)), ev);
    m.hp = Math.max(0, m.hp - d);
    ev.push({ t: 'dmg', side: 1, slot: i, amount: d, hp: m.hp, eff: 1, crit: false, shield: S1.vol[m.uid].shield });
  }
  // 對手：攻擊、防禦各 −2
  for (const i of targets) {
    const m = S1.team[i], v = S1.vol[m.uid];
    if (m.hp <= 0) continue;
    for (const k of ['atk', 'def'] as StatKey[]) {
      const before = v.stages[k]; v.stages[k] = Math.max(-4, before - ROD_DOWN);
      if (v.stages[k] !== before) ev.push({ t: 'stat', side: 1, slot: i, key: k, delta: v.stages[k] - before });
    }
  }
  ev.push({ t: 'msg', text: '對手的攻擊和防禦大幅下降了！' });
  // 我方全隊：攻擊、防禦、速度各 +1
  const S0 = s.sides[0];
  for (const m of S0.team) {
    if (m.hp <= 0) continue;
    const v = S0.vol[m.uid];
    for (const k of ['atk', 'def', 'spd'] as StatKey[]) {
      const before = v.stages[k]; v.stages[k] = Math.min(MAX_STAT_STAGE, before + 1);
      if (m === active(s, 0) && v.stages[k] !== before) ev.push({ t: 'stat', side: 0, key: k, delta: 1 });
    }
  }
  ev.push({ t: 'msg', text: '漁夫的吆喝聲鼓舞了全隊！我方全體攻擊、防禦、速度提高了！' });
  finalFaint(s, ev);
}

export function resolveFinal(s: BattleState, actions: [Action, Action]): BEvent[] {
  const ev: BEvent[] = [];
  if (s.over) return ev;
  const F = s.final!, S1 = s.sides[1];
  S1.active = 0;
  type Act = { side: SideId; idx: number; a: Action };
  const acts: Act[] = [{ side: 0, idx: 0, a: actions[0] }, { side: 1, idx: 0, a: actions[1] }];
  if (F.ally != null && S1.team[F.ally].hp > 0) {
    // 被召喚的霸主：照畫面上預告的行動（能量不夠的話重新決定）
    const ai = F.ally, plan = F.allyPlan;
    const ok = plan && (plan.type !== 'skill' || withSlot(s, ai, () => canAfford(s, 1, plan.slot)));
    acts.push({ side: 1, idx: ai, a: ok ? plan : withSlot(s, ai, () => aiChoose(s, 1)) });
  }
  F.allyPlan = undefined;
  zonesTurnStart(s, ev);
  if (s.over) { expireCollapse(s,ev); return ev; }
  const prio = (x: Act): number => {
    const a = withSlot(s, x.idx, () => godHandLockedAction(s, x.side, x.a));
    if (a.type === 'switch' || a.type === 'item' || a.type === 'run' || a.type === 'rod') return 10;
    if (a.type === 'pass') return 9;
    return x.side === 0 ? (skillFor(active(s, 0), a.slot, s).fx?.priority ?? 0) + (volOf(s, 0).firstTurn === s.turn ? 5 : 0) : withSlot(s, x.idx, () => skillFor(active(s, 1), a.slot, s).fx?.priority ?? 0);
  };
  const speed = (x: Act) => (x.side === 0 ? effSpeed(s, 0) : withSlot(s, x.idx, () => effSpeed(s, 1)));
  const key = acts.map((x) => ({ x, p: prio(x), sp: speed(x) * (s.domain === 'void' ? -1 : 1), r: next(s.rng) }));
  key.sort((a, b) => b.p - a.p || b.sp - a.sp || a.r - b.r);
  const start0 = active(s, 0).uid;
  const startedAscended = F.phase === 3;
  let usedUlt = false;
  // 一對二時只與玩家鎖定的目標對撞，另一位仍照原速度行動。
  const target = actions[0].type === 'skill' ? actions[0].target ?? 0 : 0;
  const opponent = acts.find(x=>x.side===1 && x.idx===target);
  let paired = false, checked = false;
  for (const { x } of key) {
    if (s.over) break;
    const from = ev.length;
    const participant = x.side === 0 || x === opponent;
    if (participant && paired) continue;
    if (participant && !checked && opponent && active(s,0).uid===start0 && finalSlots(s).includes(target)) {
      checked=true;
      paired=withSlot(s,target,()=>tryClash(s,[actions[0],opponent.a],[x.side,x.side===0?1:0],ev));
      if (paired) {
        tagSlot(ev,from,target);
        for (const e of ev.slice(from)) if (e.t==='clash' || (e.t==='use' && e.side===0)) e.slot=target;
        if (target===0 && opponent.a.type==='skill' && opponent.a.slot===-2) usedUlt=true;
        checkFaints(s,ev); checkEnrage(s,ev); absorbCelestial(s,ev);
        if (!startedAscended && F.phase===3) break;
        continue;
      }
    }
    if (x.side === 0) {
      const me = active(s, 0);
      if (me.hp <= 0) continue;
      const action = godHandLockedAction(s, 0, x.a);
      if (action.type === 'skill' && me.uid !== start0) continue;
      if (action.type === 'rod') doRod(s, ev);
      else if (action.type === 'skill') {
        const slots = finalSlots(s);
        const requested = action.target ?? 0;
        const tgt = slots.includes(requested) ? requested : slots[0];
        if (tgt === undefined) continue;
        const a = action;
        withSlot(s, tgt, () => {
          doAction(s, 0, a, ev); tagSlot(ev, from, tgt);
          for (let i = from; i < ev.length; i++) { const e = ev[i]; if ((e.t === 'use' || e.t === 'strike') && e.side === 0) e.slot = tgt; } // 讓畫面知道打的是哪一隻
        });
      } else doAction(s, 0, action, ev);
    } else {
      if (!finalSlots(s).includes(x.idx)) continue;
      const a = withSlot(s, x.idx, () => godHandLockedAction(s, 1, x.a));
      if (a.type === 'skill' && active(s, 0).hp <= 0) continue;
      // 大絕招：先出現招式名稱的大字，再使出
      if (x.idx === 0 && a.type === 'skill' && a.slot === -2) ev.push({ t: 'ultcall', name: skillFor(S1.team[0], -2).name });
      withSlot(s, x.idx, () => { doAction(s, 1, a, ev); tagSlot(ev, from, x.idx); });
      if (x.idx === 0 && a.type === 'skill' && a.slot === -2) usedUlt = true;
    }
    tagSlot(ev, from, 0);
    checkFaints(s, ev);
    checkEnrage(s, ev);
    absorbCelestial(s, ev);
    if (!startedAscended && F.phase === 3) break;
  }
  if (!s.over && (startedAscended || F.phase < 3)) {
    let from = ev.length;
    endOfTurn(s, ev); tagSlot(ev, from, 0);
    const ai = F.ally;
    if (ai != null && S1.team[ai].hp > 0 && !s.over) withSlot(s, ai, () => { from = ev.length; endOfTurn(s, ev, 1); tagSlot(ev, from, ai); });
    checkEnrage(s, ev);
  }
  if (!s.over) {
    if (startedAscended || F.phase < 3) {
      F.ultIn = usedUlt ? (F.phase === 3 ? ULT_EVERY_ASCENDED : ULT_EVERY) - 1 : F.ultIn - 1;
      if (F.ultIn === 0) {
        ev.push({ t: 'ultwarn' });
        const ult = skillFor(S1.team[0], -2);
        ev.push({ t: 'msg', text: `海水開始往統領者身邊倒捲……下一回合是大絕招「${ult.name}」！` });
      }
    }
    if (F.rodCd > 0) F.rodCd--;
  }
  expireCollapse(s,ev);
  s.turn++;
  return ev;
}


export function ultStatuses(s: BattleState, ev: BEvent[], side: SideId) {
  const m = active(s, side), v = volOf(s, side);
  if (m.hp <= 0) return;
  const pool = ALL_STATUS.filter((st) => m.form==='origin'||!statusImmune(s, m, st));
  if (pool.length < 2) return;
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(next(s.rng) * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const [a, b] = pool;
  if(imprint(s,side,a,ev)){imprint(s,side,b,ev);return;}
  const set = (st: StatusId, second: boolean) => {
    if (st === 'sleep') v.sleepTurns = 2;
    if (st === 'freeze') delete m.chill;
    if (second) { m.status2 = st; m.status2Turns = STATUS_TURNS[st] ?? 0; ev.push({ t: 'status2', side, status: st }); }
    else { m.status = st; m.statusTurns = STATUS_TURNS[st] ?? 0; ev.push({ t: 'status', side, status: st }); }
  };
  // 大招會重新分配兩格異常。中毒若仍在，保留原層數並延長。
  const oldPoison = m.status === 'poison' ? m.statusTurns : m.status2 === 'poison' ? m.status2Turns : undefined;
  delete m.frostLock; delete m.deepFrost;
  delete v.virusUntil;
  set(a, false); set(b, true);
  if (a === 'poison' || b === 'poison') {
    addPoison(m, b === 'poison', oldPoison);
  } else delete m.poisonStacks;
  ev.push({ t: 'msg', text: `${formOf(m).name} 同時陷入了「${STATUS_NAME[a]}」和「${STATUS_NAME[b]}」！` });
}

/** 先決定好被召喚的霸主這回合要做什麼（畫面上的「下一步」預告會用到） */
export function planAlly(s: BattleState): Action | null {
  const F = s.final;
  if (!F || F.ally == null || !(s.sides[1].team[F.ally]?.hp > 0)) return null;
  const ai = F.ally;
  F.allyPlan ??= withSlot(s, ai, () => aiChoose(s, 1));
  return F.allyPlan;
}

/** 第三條血打到一半：各 50% 吸收太陽或月亮（整場一次，血量不變） */
export function absorbCelestial(s: BattleState, ev: BEvent[]) {
  const F = s.final, boss = s.sides[1].team[0];
  if (!F || F.phase !== 3 || F.celestial || s.over || boss.hp <= 0 || boss.hp > battleMaxHp(s, 1, boss) / 2) return;
  F.celestial = next(s.rng) < 0.5 ? 'sun' : 'moon';
  ev.push({ t: 'celestial', kind: F.celestial });
  ev.push({ t: 'msg', text: F.celestial === 'sun'
    ? '默旭吸收了太陽之力！統領者的火焰變得更猛烈——但海水也被蒸乾了，我方水屬性技能威力提高！'
    : '默旭吸收了月亮之力！統領者的身軀變得更堅硬——但月光照出了牠的影子，暗屬性技能必定命中！' });
}
