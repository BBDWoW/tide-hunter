// 芽芙蘿一族：生命循環、寄生芽刺、花髓汲取、荊花綻放、萬物復甦。用法：npx tsx tools/sim/ya.ts
import assert from 'node:assert/strict';
import { active, battleMaxHp, canAfford, createBattle, doAction, endOfTurn, essenceOf, healingAmount, resolveTurn, switchIn, volOf, type BEvent, type BattleState, type SideId } from '../../src/game/battle';
import { clampAfterBattle, ultWaste } from '../../src/game/battleUlt';
import { flipState } from '../../src/game/pvp';
import { makeMon } from '../../src/game/creature';
import { FORMS } from '../../src/data/creatures';
import { makeRng } from '../../src/game/rng';

const mon = (id: string, skill: string, hp = 1000) => ({ ...makeMon(id, 30, false, false, () => .5), skills: [skill], hpFixed: 1000, hp });
const setup = (skill: string, seed = 1, hp = 1000, form = 'ya3', foe = 'thunderfang'): BattleState => {
  const s = createBattle(makeRng(seed), { team: [mon(form, skill, hp), mon('chubby2', 'zap', 500), mon('chubby2', 'zap', 0)], name: '甲' }, { team: [mon(foe, 'zap'), mon('chubby2', 'zap')], name: '乙' }, false);
  s.pvp = true; s.turn = 2; volOf(s, 0).energy = volOf(s, 1).energy = 5; // 第 2 回合不是退潮
  return s;
};
const use = (s: BattleState, side: SideId, slot = 0) => { const ev: BEvent[] = []; doAction(s, side, { type: 'skill', slot }, ev); return ev; };
const me = (s: BattleState) => active(s, 0), ess = (s: BattleState) => volOf(s, 0).essence ?? 0;

assert.deepEqual(FORMS.ya3.base, { hp: 145, atk: 75, def: 105, spd: 45 }); assert.equal(FORMS.ya2.name, '芽芙');
// 被動：每回合回 3%，溢出存精華，最多 50%，換人保留，戰鬥結束清空；只試算不會存
for (const form of ['ya1', 'ya2', 'ya3']) {
  assert.equal(FORMS[form].ability, 'lifeCycle');
  const s = setup('ya_1', 1, 900, form); endOfTurn(s, [], 0); assert.equal(me(s).hp, 930); assert.equal(ess(s), 0);
}
{
  const s = setup('ya_1', 1, 950); assert.equal(healingAmount(s, 0, me(s), 200), 50); assert.equal(ess(s), 0);
  const ev: BEvent[] = []; assert.equal(healingAmount(s, 0, me(s), 200, ev), 50); assert.equal(ess(s), 150, '交接範例：200 點治療、缺 50，存 150');
  assert(ev.some((e) => e.t === 'essence' && e.value === 150 && e.max === 500));
  me(s).hp = 1000; for (let i = 0; i < 20; i++) endOfTurn(s, [], 0); assert.equal(ess(s), 500);
  switchIn(s, 0, 1, []); const back: BEvent[] = []; switchIn(s, 0, 0, back); assert.equal(ess(s), 500);
  assert(back.some((e) => e.t === 'switch' && e.essence?.value === 500));
  s.over = { winner: 0 }; clampAfterBattle(s); assert(!('essence' in s.sides[0].team[0]));
  const c = setup('ya_1'); me(c).status = 'collapse'; me(c).statusTurns = 1; volOf(c, 0).collapseUntil = c.turn + 1; endOfTurn(c, [], 0); assert.equal(ess(c), 0, '崩解時被動失效');
}
{ const s = setup('ya_1', 1, 950); doAction(s, 0, { type: 'item', item: 'potion', target: 0 }, []); assert.equal(ess(s), 450, '道具治療也會溢出'); }
// 寄生芽刺：約 60%；3 回合，每回合 3%，護盾先擋，再次寄生 +1 最多 5；換下場解除
{
  let n = 0; const N = 2000;
  for (let i = 0; i < N; i++) { const s = setup('ya_1', i * 7 + 3); volOf(s, 0).lockOn = true; use(s, 0); if (volOf(s, 1).parasite) { n++; assert.equal(volOf(s, 1).parasite, 3); } }
  assert(Math.abs(n / N - .6) < .04, `寄生率 ${n / N}`);
  const s = setup('ya_1', 1, 500); volOf(s, 1).parasite = 3; active(s, 1).hp = 1000;
  for (const left of [970, 940, 910, 910]) { const hp = me(s).hp, had = !!volOf(s, 1).parasite; endOfTurn(s, [], 1); assert.equal(active(s, 1).hp, left); assert.equal(me(s).hp - hp, had ? 30 : 0); }
  const g = setup('ya_1', 1, 500); volOf(g, 1).parasite = 3; volOf(g, 1).shield = 10; endOfTurn(g, [], 1); assert.equal(active(g, 1).hp, 980); assert.equal(me(g).hp, 520);
  const full = setup('ya_1'); volOf(full, 1).parasite = 3; endOfTurn(full, [], 1); assert.equal(ess(full), 30);
  switchIn(full, 1, 1, []); switchIn(full, 1, 0, []); assert.equal(volOf(full, 1).parasite, undefined);
  let max = 0; const r = setup('ya_1'); for (let i = 0; i < 40; i++) { volOf(r, 0).energy = 5; active(r, 1).hp = 1000; use(r, 0); max = Math.max(max, volOf(r, 1).parasite ?? 0); } assert.equal(max, 5);
  assert.equal(volOf(flipState(full), 1).energy, volOf(full, 0).energy);
}
// 花髓汲取：60%，對寄生的對手 100%
for (const p of [false, true]) {
  const s = setup('ya_2', 1, 300); if (p) volOf(s, 1).parasite = 2; volOf(s, 0).lockOn = true; use(s, 0);
  assert.equal(me(s).hp - 300, Math.floor((1000 - active(s, 1).hp) * (p ? 1 : .6)));
}
// 荊花綻放：精華 100% 變固定傷害、護盾可擋；全滿降防 2 階；落空不消耗
for (const [value, def] of [[0, 0], [200, 0], [500, -2]]) {
  const s = setup('ya_3'), plain = setup('ya_3'); volOf(s, 0).lockOn = volOf(plain, 0).lockOn = true; volOf(s, 0).essence = value;
  const ev = use(s, 0); use(plain, 0);
  assert(ev.some(e=>e.t === "use" && (e.essenceRatio ?? 0) === value / 500));
  assert.equal(active(plain, 1).hp - active(s, 1).hp, value); assert.equal(ess(s), 0); assert.equal(volOf(s, 1).stages.def, def);
  if (value) assert(ev.some((e) => e.t === 'essence' && e.value === 0));
}
{
  let missed = false, dodged = false;
  for (let i = 1; i < 600 && !(missed && dodged); i++) {
    const s = setup('ya_3', i, 1000, 'ya3', 'dragon'); if (i % 2) { me(s).status = 'blind'; me(s).statusTurns = 3; } volOf(s, 0).essence = 300;
    const ev = use(s, 0); if (ev.some((e) => e.t === 'miss')) { missed = true; assert.equal(ess(s), 300); } else if (ev.some((e) => e.t === 'dodge')) { dodged = true; assert.equal(ess(s), 300); }
  }
  assert(missed && dodged);
  const s = setup('ya_3'); volOf(s, 0).lockOn = true; volOf(s, 0).essence = 200; volOf(s, 1).shield = 5000; use(s, 0); assert.equal(active(s, 1).hp, 1000);
}
// 萬物復甦：立即 30%×1.3，4 回合；每回合 (3%+8%)×1.3；後備 5%；上限 80%；重放刷新不疊加；倒下的不復活
{
  const s = setup('ya_1', 1, 300); me(s).ult = 100; assert(canAfford(s, 0, -3)); use(s, 0, -3);
  assert.equal(battleMaxHp(s, 0), 900); assert.equal(me(s).hp, 300 + Math.floor(270 * 1.3)); assert.equal(essenceOf(s, 0, me(s))!.max, 720);
  assert.equal(ultWaste(s, 0), '萬物復甦還在持續');
  const [, bench, down] = s.sides[0].team; let hp = me(s).hp, b = bench.hp;
  endOfTurn(s, []); assert.equal(me(s).hp - hp, Math.floor(27 * 1.3) + Math.floor(72 * 1.3)); assert.equal(bench.hp - b, 50); assert.equal(down.hp, 0);
  assert.equal(s.zones!.verdant!.turns, 3);
  me(s).ult = 100; assert(canAfford(s, 0, -3)); use(s, 0, -3); assert.equal(s.zones!.verdant!.turns, 4); assert.equal(battleMaxHp(s, 0), 800);
  hp = me(s).hp = 100; endOfTurn(s, []); assert.equal(me(s).hp - hp, Math.floor(24 * 1.3) + Math.floor(64 * 1.3), '效果不疊加');
  // 芽芙蘿退場：場地繼續幫後備回血，但別的夥伴不會拿到 30% 加成
  switchIn(s, 0, 1, []); bench.hp = 500; assert.equal(healingAmount(s, 0, bench, 100), 100);
  hp = s.sides[0].team[0].hp; endOfTurn(s, []); assert(s.sides[0].team[0].hp > hp); assert.equal(bench.hp, 500);
  for (let i = 0; i < 4; i++) endOfTurn(s, []); assert.equal(s.zones?.verdant, undefined);
  switchIn(s, 0, 0, []); assert.equal(essenceOf(s, 0, me(s))!.max, 400);
}
{ const s = setup('ya_1', 1, 100); me(s).ult = 100; assert(!canAfford(s, 0, -3), '生命不足不能放'); }
// 精華打倒對手能正常結束
{ const s = setup('ya_3'); s.sides[1].team.length = 1; active(s, 1).hp = 400; volOf(s, 0).essence = 500; volOf(s, 0).lockOn = true; resolveTurn(s, [{ type: 'skill', slot: 0 }, { type: 'skill', slot: 0 }]); assert.equal(s.over?.winner, 0); }
console.log('✓ 芽芙蘿：生命精華、寄生、雙倍汲取、固定傷害、萬物復甦場地');

// 精華回落不能只更新計量條，重新展開場地也不能取回先前溢出的精華。
for (const mode of ['expire','bench','replace','refresh']) {
  const s = setup('ya_3',1,500,'ya3','ya3');
  const caster=me(s), v=volOf(s,0);
  caster.ult=100; use(s,0,-3); v.essence=720;
  if (mode==='bench') switchIn(s,0,1,[]);
  const ev:BEvent[]=[];
  if(mode==='refresh'){
    caster.hp=200; caster.ult=100; use(s,0,-3);
    assert.equal(v.essence,640);
    continue;
  }
  if(mode==='replace'){
    active(s,1).ult=100; ev.push(...use(s,1,-3));
  } else for(let i=0;i<4;i++) endOfTurn(s,ev);
  assert.equal(v.essence,450, mode);
  if(mode==='bench') switchIn(s,0,0,[]);
  else assert(ev.some(e=>e.t==='essence' && e.side===0 && e.value===450 && e.max===450));
  v.lockOn=true; v.energy=5;
  const attack=use(s,0);
  assert(attack.some(e=>e.t==='dmg' && e.amount===450));
  assert.equal(v.essence,0);
}
