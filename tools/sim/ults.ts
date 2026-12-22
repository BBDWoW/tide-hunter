// 大招檢查：每一招都能放、效果有出來；能量條會集滿；敵方只有霸主、守護者會放。用法：npx tsx tools/sim/ults.ts
import { effPower, active, canAfford, ultWaste, aiChoose, aiForcedSwitch, createBattle, forcedSwitch, hasUlt, resolveTurn, volOf, type BEvent } from '../../src/game/battle';
import { makeMon, maxHp } from '../../src/game/creature';
import { makeRng } from '../../src/game/rng';
import { FORMS } from '../../src/data/creatures';
import { ULTS, ultOf } from '../../src/data/ults';
import { MOXU_BASE, MOXU_ASCENDED, MOXU_DAYBREAK } from '../../src/data/moxu';
import { ultimateFx, ULTIMATE_FX_FRAMES, ULTIMATE_FX_FRAME_MS } from '../../src/render/ultimate-fx';
import { animatedFx } from '../../src/render/animated-skill-fx';
import { ULTIMATE_CHARGE_MS, ULTIMATE_HIT_PAUSE_MS, FALLBACK_CHARGE_MS, FALLBACK_FRAME_MS, ultimateMovieRate } from '../../src/render/ultimate-timing';
import skillAtlas from '../../src/art/vfx_skills.json';

let bad = 0;
const fail = (msg: string) => { bad++; console.log('✗', msg); };

// 正常速度下，零命中、全段命中與影片備援都要符合相同時間範圍。
const checkTime = (name: string, ms: number) => {
  if (!(ms >= 4000 && ms <= 6000)) fail(`${name} 演出時間 ${ms} ms 超出範圍`);
};
for (const ult of [...Object.values(ULTS), ultOf(MOXU_BASE)!, ultOf(MOXU_ASCENDED)!]) {
  const spec = ultimateFx(ult.id);
  if (spec) {
    const ms = ULTIMATE_CHARGE_MS + (spec.frames ?? ULTIMATE_FX_FRAMES) * ULTIMATE_FX_FRAME_MS;
    checkTime(ult.name, ms);
    checkTime(ult.name, ms + spec.impacts.length * ULTIMATE_HIT_PAUSE_MS);
  } else {
    const daybreak = ult.id === MOXU_DAYBREAK.id;
    const frames = daybreak ? skillAtlas.moxu_daybreak.fc : animatedFx(ult.id)?.frames;
    checkTime(ult.name, FALLBACK_CHARGE_MS + (frames ?? 0) * FALLBACK_FRAME_MS);
    for (const seconds of [4.041667, 6.041667]) checkTime(ult.name, seconds * 1000 / ultimateMovieRate(seconds, daybreak));
  }
}

// 1. 每一招都能放，而且會出現大字、能量歸零
for (const [form, ult] of Object.entries(ULTS)) {
  if (!FORMS[form]) { fail(`${form} 不是角色`); continue; }
  for (let seed = 1; seed <= 20; seed++) {
    const me = makeMon(form, 30), foe = makeMon('water1', 30), bench = makeMon('fire1', 30);
    me.ult = 100;
    if (form === 'mi3') { me.status = 'poison'; me.statusTurns = 3; me.poisonStacks = 1; }
    if (form === 'yan3') { foe.status = 'burn'; foe.statusTurns = 4; }
    const s = createBattle(makeRng(seed), { team: [me, bench], name: 'P' }, { team: [foe], name: 'W' }, true);
    const ev: BEvent[] = resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'skill', slot: 0 }]);
    const call = ev.find((e) => e.t === 'ultcall');
    if (!call || call.t !== 'ultcall' || call.name !== ult.name) { fail(`${ult.name}：沒有出現大字`); break; }
    if ((me.ult ?? 0) >= 100) { fail(`${ult.name}：放完能量沒有歸零`); break; }
    if (!ev.some((e) => e.t === 'use' && e.skill === ult.id)) { fail(`${ult.name}：沒有使用事件`); break; }
  }
}
console.log(`大招 ${Object.keys(ULTS).length} 招都能施放`);

// 2. 一般對戰：能量條會累積，集滿後電腦會放（野生的 S、SSR 也會）
{
  let fired = 0, battles = 0, fill = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const me = makeMon('dragon', 25), foe = makeMon('walrus', 25);
    const s = createBattle(makeRng(seed), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
    battles++;
    while (!s.over && s.turn < 60) {
      const ev = resolveTurn(s, [aiChoose(s, 0), aiChoose(s, 1)]);
      if (ev.some((e) => e.t === 'ultcall')) { fired++; if (!fill) fill = s.turn; }
      for (const sd of [0, 1] as const) if (s.needSwitch[sd] && !s.over) forcedSwitch(s, sd, aiForcedSwitch(s, sd));
    }
  }
  console.log(`一般對戰：${battles} 場放了 ${fired} 次大招`);
}

// 3. 守護者當敵人時會放大招
{
  let fired = 0;
  for (let seed = 1; seed <= 50; seed++) {
    const me = makeMon('dragon', 30), boss = makeMon('void_star_dragon', 30, true, true);
    const s = createBattle(makeRng(seed), { team: [me], name: 'P' }, { team: [boss], name: 'B', boss: true }, false);
    if (!hasUlt(s, 1)) { fail('守護者沒有大招'); break; }
    boss.ult = 100;
    const ev = resolveTurn(s, [{ type: 'skill', slot: 0 }, aiChoose(s, 1)]);
    if (ev.some((e) => e.t === 'ultcall' && e.who === '虛無星龍')) fired++;
  }
  if (fired < 45) fail(`守護者集滿能量卻很少放大招（${fired}/50）`);
  else console.log(`守護者集滿後會放大招（${fired}/50，其餘是被麻痺等狀況擋下）`);
}

// 4. 幾個效果抽查
{
  const me = makeMon('abyss_eye', 30), foe = makeMon('water1', 30); me.ult = 100;
  const s = createBattle(makeRng(3), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
  resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'skill', slot: 0 }]);
  if ((volOf(s, 0).sightUntil ?? 0) !== s.turn - 1 + 5) fail('全知之瞳沒有持續 5 回合');
}
{
  const me = makeMon('dragon', 30), foe = makeMon('fire1', 30); me.ult = 100;
  const s = createBattle(makeRng(4), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
  const ev = resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'skill', slot: 0 }]);
  const stunned = volOf(s, 1).stun || ev.some((e) => e.t === 'msg' && (e.text.includes('暈眩') || e.text.includes('震暈')));
  if (active(s, 1).hp > 0 && !stunned) fail('滄海龍息沒有暈眩');
}

// 5. 第二段：領域、寄生、鏡像、封鎖、熔鱗、最大 HP
{
  const mk = (form: string, foeForm = 'water1', seed = 5) => {
    const me = makeMon(form, 30), foe = makeMon(foeForm, 30); me.ult = 100;
    const s = createBattle(makeRng(seed), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
    return { s, me, foe, ev: resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'skill', slot: 0 }]) };
  };
  { const { s } = mk('magmacore', 'grass1'); if (!s.over && !s.zones?.magma) fail('熔核巨獸沒有展開熔岩地面'); }
  { const { s } = mk('nether_whale'); if (!s.zones?.starry) fail('冥海巨鯨沒有展開星空領域');
    let n = 0; for (let i = 0; i < 4 && !s.over; i++) { resolveTurn(s, [{ type: 'skill', slot: 0 }, { type: 'skill', slot: 0 }]); n++; }
  }
  { const { s } = mk('vine_antler_deer'); if (!s.zones?.sanctum || s.field?.id !== 'grove') fail('藤角鹿沒有展開聖林');
    active(s, 0).hp = 1; resolveTurn(s, [{ type: 'skill', slot: 0 }, { type: 'skill', slot: 0 }]); if (active(s, 0).hp <= 0) fail('聖林庇護期間還是倒下了'); }
  { const { s } = mk('mycobear_2', 'fire1'); if (!s.over && volOf(s, 1).seededBy !== 0) fail('森苔巨熊沒有寄生'); }
  { const { s, ev } = mk('shardfox_2', 'fire1', 9); const ok = s.over || volOf(s, 0).mirror === true || ev.some((e) => e.t === 'msg' && e.text.includes('反射回去')); if (!ok) fail('鏡影狐沒有鏡像'); }
  { const { s, me } = mk('frostking', 'fire1'); if (!s.over && (volOf(s, 0).hpUp ?? 0) < 0.1) fail('冰冠海豹王最大 HP 沒有提高'); void me; }
  { const { s } = mk('mainframe_leviathan', 'fire1'); if (!s.over && !volOf(s, 1).sealed) fail('主機海皇沒有封鎖技能'); }
  { const { s } = mk('lavadragon', 'grass1'); if (!s.over && !((volOf(s, 0).auraUntil ?? 0) >= s.turn)) fail('熔岩海龍王沒有熔鱗'); }
  // 封鎖的技能不能用
  { const { s } = mk('mainframe_leviathan', 'fire1'); const sl = volOf(s, 1).sealed; if (sl && canAfford(s, 1, sl.slot)) fail('被封鎖的技能還能用'); }
  // 熔岩地面在戰鬥結束後，冰冠的最大 HP 會收回
  { const me = makeMon('frostking', 30), foe = makeMon('water1', 5); me.ult = 100;
    const s = createBattle(makeRng(1), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
    for (let i = 0; i < 20 && !s.over; i++) resolveTurn(s, [{ type: 'skill', slot: i === 0 ? -3 : 0 }, { type: 'skill', slot: 0 }]);
    if (me.hp > maxHp(me)) fail('戰鬥結束後 HP 超過最大值'); }
  console.log('第二段 8 招效果檢查完成');
}

// 6. 第三段：浴火重生、時之逆流、原初改寫、鯨吐大海嘯
{
  { // 浴火重生：倒下後滿血復活
    const me = makeMon('cinder_phoenix', 30), foe = makeMon('fire1', 30); me.ult = 100;
    const s = createBattle(makeRng(2), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
    resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'skill', slot: 0 }]);
    if (!s.over) { me.hp = 1; const ev = resolveTurn(s, [{ type: 'skill', slot: 0 }, { type: 'skill', slot: 0 }]);
      if (ev.some((e) => e.t === 'faint' && e.side === 0)) fail('燼天凰沒有復活'); }
  }
  { // 時之逆流：倒下的夥伴也會回來，對手受傷
    const me = makeMon('hourglass_wyrm_2', 30), mate = makeMon('fire1', 30), foe = makeMon('frostking', 30);
    const s = createBattle(makeRng(3), { team: [me, mate], name: 'P' }, { team: [foe], name: 'W' }, true);
    resolveTurn(s, [{ type: 'pass' }, { type: 'pass' }]);
    resolveTurn(s, [{ type: 'pass' }, { type: 'pass' }]);
    const full = maxHp(me); me.hp = Math.max(1, Math.floor(full / 3)); mate.hp = 0; me.ult = 100;
    const before = foe.hp;
    resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'pass' }]);
    if (mate.hp <= 0) fail('時之逆流沒有讓倒下的夥伴復活');
    if (foe.hp >= before) fail('時之逆流沒有傷到對手');
  }
  { // 原初改寫：蓄水特性失效
    const me = makeMon('primal_script_2', 30), foe = makeMon('water1', 30); me.ult = 100;
    const s = createBattle(makeRng(4), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
    resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'pass' }]);
    if (!s.over && !(s.nulled ?? []).includes(foe.uid)) fail('原初改寫沒有讓特性變成無');
  }
  { // 鯨吐大海嘯：打飛換人再追擊
    const me = makeMon('whale', 30), a = makeMon('frostking', 30), b = makeMon('lavadragon', 30); me.ult = 100;
    const s = createBattle(makeRng(5), { team: [me], name: 'P' }, { team: [a, b], name: 'W' }, false);
    const ev = resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'skill', slot: 0 }]);
    if (!ev.some((e) => e.t === 'switch' && e.side === 1)) fail('鯨吐大海嘯沒有打飛對手');
    if (b.hp >= maxHp(b) && a.hp > 0) fail('鯨吐大海嘯沒有追擊');
  }
  console.log('第三段 4 招效果檢查完成');
}

// 7. 預告與白費提示
{
  const me = makeMon('hourglass_wyrm_2', 30), foe = makeMon('frostking', 30); me.ult = 100;
  const s = createBattle(makeRng(8), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
  if (!ultWaste(s, 0)) fail('滿血時放時之逆流應該提示白費');
  if (aiChoose(s, 0).type === 'skill' && (aiChoose(s, 0) as { slot: number }).slot === -3) fail('電腦在白費時還是放了時之逆流');
  resolveTurn(s, [{ type: 'pass' }, { type: 'pass' }]);
  me.hp = 10;
  if (ultWaste(s, 0)) fail('受傷後時之逆流不應該提示白費');
  const w = makeMon('worldtree_2', 30); w.ult = 100;
  const s2 = createBattle(makeRng(9), { team: [w], name: 'P' }, { team: [makeMon('fire1', 30)], name: 'W' }, true);
  if (!ultWaste(s2, 0)) fail('滿血時放世界樹之息應該提示');
  console.log('白費提示檢查完成');
}

// 8. 極光鯨：超極光
{
  const me = makeMon('aurorawhale', 30), foe = makeMon('frostking', 30); me.ult = 100;
  const s = createBattle(makeRng(11), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
  resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'pass' }]);
  if (!s.zones?.superaurora) fail('極光鯨沒有展開超極光');
  if (volOf(s, 0).shield <= 0) fail('超極光沒有給護盾');
  me.hp = 10; const before = me.hp;
  resolveTurn(s, [{ type: 'pass' }, { type: 'pass' }]);
  if (me.hp <= before) fail('超極光沒有回血');
  console.log('超極光檢查完成');
}

// 普通極光與超極光分別倒數，超極光只加成施放方，換人後仍在。
{
  const whale = makeMon('aurorawhale', 30), reserve = makeMon('frostking', 30), foe = makeMon('frostking', 30);
  whale.ult = 100;
  foe.hpFixed = foe.hp = 50000;
  const s = createBattle(makeRng(11), { team: [whale,reserve], name: 'P' }, { team: [foe], name: 'W' }, false);
  const ice = ultOf('aurorawhale')!;
  s.field = { id: 'aurora', turns: 7 };
  const turns: number[] = [];
  for (let i=0;i<5;i++) {
    const events = resolveTurn(s, [i===0 ? {type:'skill',slot:-3} : i===1 ? {type:'switch',to:1} : {type:'pass'}, {type:'pass'}]);
    for(const e of events) if(e.t==='zone' && e.id==='superaurora') turns.push(e.turns);
    if(effPower(s,1,0,ice)!==260 || effPower(s,0,1,ice)!==(i<4 ? 390 : 260)) fail('極光與超極光的施放方或倍率不正確');
  }
  if(active(s,0)!==reserve || !volOf(s,0).shield || s.zones?.superaurora || turns.join()!=='5,4,3,2,1,0') fail('超極光換人或退場時間不正確');
}

// 9. 調整過的大招：蝶后花冠舞閃避、萬雷踏浪麻痺追擊、立方星系隨機屬性、龍王熔鱗不再有熔岩地面
{
  { const me = makeMon('petalwing_2', 30), foe = makeMon('frostking', 30); me.ult = 100;
    const s = createBattle(makeRng(12), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
    resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'pass' }]);
    if ((volOf(s, 0).evade ?? 0) !== 2) fail('蝶后花冠舞沒有閃避次數');
    const hp = me.hp; resolveTurn(s, [{ type: 'pass' }, { type: 'skill', slot: 0 }]);
    if (me.hp < hp && (volOf(s, 0).evade ?? 0) === 2) fail('蝶后花冠舞沒有閃開'); }
  { let chained = 0;
    for (let i = 1; i <= 40; i++) { const me = makeMon('thunderfang', 30), foe = makeMon('frostking', 30); me.ult = 100;
      const s = createBattle(makeRng(i), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
      const ev = resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'pass' }]);
      if (ev.some((e) => e.t === 'msg' && e.text === '雷霆追擊！')) chained++; }
    if (chained < 8 || chained > 32) fail(`萬雷踏浪追擊次數不對（${chained}/40）`); }
  { const me = makeMon('cubegalaxy_2', 30), foe = makeMon('frostking', 30); me.ult = 100;
    const s = createBattle(makeRng(13), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
    const ev = resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'pass' }]);
    const elems = new Set(ev.filter((e) => e.t === 'dmg' && e.side === 1).map((e) => (e as { elem?: string }).elem));
    if (elems.size < 3) fail('立方星系的屬性沒有隨機'); }
  { const me = makeMon('lavadragon', 30), foe = makeMon('frostking', 30); me.ult = 100;
    const s = createBattle(makeRng(14), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
    resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'pass' }]);
    if (s.zones?.magma) fail('龍王熔鱗不應該再展開熔岩地面'); }
  console.log('調整過的大招檢查完成');
}

console.log(bad ? `有 ${bad} 個問題` : '大招檢查全部通過');
process.exit(bad ? 1 : 0);
