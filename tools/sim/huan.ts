// 幻夜魘一族：幻影替身、影步、幻刃、夜魘撕裂、幻瞳開眼。用法：npx tsx tools/sim/huan.ts
import assert from 'node:assert/strict';
import { active, battleMaxHp, canAfford, createBattle, doAction, effPower, endOfTurn, resolveTurn, switchIn, volOf, type BEvent, type BattleState, type SideId } from '../../src/game/battle';
import { ultWaste } from '../../src/game/battleUlt';
import { flipState } from '../../src/game/pvp';
import { makeMon } from '../../src/game/creature';
import { FORMS } from '../../src/data/creatures';
import { SKILLS } from '../../src/data/skills';
import { makeRng } from '../../src/game/rng';

const mon = (id: string, skill: string, hp = 1000) => ({ ...makeMon(id, 30, false, false, () => .5), skills: [skill], hpFixed: 1000, hp });
const setup = (skill: string, seed = 1, form = 'huan3', foe = 'thunderfang', foeSkill = 'zap'): BattleState => {
  const s = createBattle(makeRng(seed), { team: [mon(form, skill), mon('chubby2', 'zap')], name: '甲' }, { team: [mon(foe, foeSkill), mon('chubby2', 'zap')], name: '乙' }, false);
  s.pvp = true; s.turn = 2; volOf(s, 0).energy = volOf(s, 1).energy = 5;
  return s;
};
const use = (s: BattleState, side: SideId, slot = 0) => { const ev: BEvent[] = []; volOf(s, side).energy = 5; doAction(s, side, { type: 'skill', slot }, ev); return ev; };
const ph = (s: BattleState) => volOf(s, 0).phantoms;

// 被動：三階都有；上場 1 個，擋下必中攻擊並反擊 6%；用完就擋不住
for (const form of ['huan1', 'huan2', 'huan3']) {
  assert.equal(FORMS[form].ability, 'phantomVeil');
  const s = setup('huan_1', 1, form); assert.equal(ph(s), 1); volOf(s, 1).lockOn = true;
  const ev = use(s, 1); assert.equal(active(s, 0).hp, 1000); assert.equal(active(s, 1).hp, 940); assert.equal(ph(s), 0);
  assert(ev.some((e) => e.t === 'phantom' && e.value === 0)); assert(ev.some((e) => e.t === 'dodge' && e.side === 0));
  volOf(s, 1).lockOn = true; use(s, 1); assert(active(s, 0).hp < 1000); assert.equal(active(s, 1).hp, 940);
}
// 每 2 回合補 1 個，最多 3 個；滿了不累積；離場散去、再上場重新 1 個；護盾先擋反擊；沒有幻影的夥伴沒有這個欄位
{
  const s = setup('huan_1'), seen: number[] = []; for (let i = 0; i < 7; i++) { endOfTurn(s, [], 0); seen.push(ph(s)!); }
  assert.deepEqual(seen, [1, 2, 2, 3, 3, 3, 3]);
  volOf(s, 1).shield = 40; use(s, 1); assert.equal(active(s, 1).hp, 980); assert.equal(volOf(s, 1).shield, 0);
  endOfTurn(s, [], 0); assert.equal(ph(s), 2); endOfTurn(s, [], 0); assert.equal(ph(s), 3);
  switchIn(s, 0, 1, []); const back: BEvent[] = []; switchIn(s, 0, 0, back); assert.equal(ph(s), 1);
  assert(back.some((e) => e.t === 'switch' && e.phantoms === 1)); assert.equal(volOf(s, 1).phantoms, undefined);
  assert.equal(volOf(flipState(s), 1).phantoms, 1);
}
// 崩解時失效；神之手事件不會被反擊
{
  const s = setup('huan_1'); active(s, 0).status = 'collapse'; active(s, 0).statusTurns = 2; volOf(s, 0).collapseUntil = s.turn + 2; volOf(s, 1).lockOn = true;
  use(s, 1); assert(active(s, 0).hp < 1000); assert.equal(ph(s), 1);
}
// 變化技不會消耗幻影；一般大招擋不住，幻境裡擋得住
{
  const s = setup('huan_1', 1, 'huan3', 'thunderfang', 'harden'); use(s, 1); assert.equal(ph(s), 1);
  for (const mirage of [0, 2]) {
    let hurt = 0; for (let i = 0; i < 20; i++) { const b = setup('huan_1', i + 1, 'huan3', 'thunderfang'); active(b, 1).ult = 100; if (mirage) volOf(b, 0).mirage = mirage; use(b, 1, -3); if (active(b, 0).hp < 1000) hurt++; else if (mirage) assert.equal(ph(b), 0); }
    if (mirage) assert.equal(hurt, 0); else assert(hurt > 10, `大招命中 ${hurt}/20`);
  }
  const w = setup('huan_1'); active(w, 1).ult = 100; assert.notEqual(ultWaste(w, 1), '對手的幻影會擋下大招'); volOf(w, 0).mirage = 2; assert.equal(ultWaste(w, 1), '對手的幻影會擋下大招');
}
// 影步：先制、約 50% 補幻影、不超過 3 個
{
  assert.equal(SKILLS.huan_1.fx?.priority, 1); let n = 0; const N = 2000;
  for (let i = 0; i < N; i++) { const s = setup('huan_1', i * 7 + 3); volOf(s, 0).lockOn = true; use(s, 0); if (ph(s) === 2) n++; }
  assert(Math.abs(n / N - .5) < .04, `產生率 ${n / N}`);
  const s = setup('huan_1'); for (let i = 0; i < 30; i++) { active(s, 1).hp = 1000; use(s, 0); assert(ph(s)! <= 3); } assert.equal(ph(s), 3);
}
// 幻刃：反擊 12%，不論先後手都影響對手接下來兩次出手
for (const foeFirst of [false, true]) {
  const s = setup('huan_2'); volOf(s, 0).phantoms = 3; if (foeFirst) use(s, 1);
  volOf(s, 0).lockOn = true; use(s, 0); const hits: number[] = [];
  for (let i = 0; i < 3; i++) { if (foeFirst || i) s.turn++; volOf(s, 0).phantoms = 3; active(s, 1).hp = 1000; use(s, 1); hits.push(1000 - active(s, 1).hp); }
  assert.deepEqual(hits, [120, 120, 60]);
}
// 夜魘撕裂：每個幻影 +25%，命中後全部消耗；落空或被閃過不消耗
{
  const s = setup('huan_3'); for (const n of [0, 1, 2, 3]) { volOf(s, 0).phantoms = n; assert.equal(effPower(s, 0, 1, SKILLS.huan_3), 90 * (1 + .25 * n)); }
  volOf(s, 0).lockOn = true; use(s, 0); assert.equal(ph(s), 0);
  let kept = 0;
  for (let i = 1; i < 400; i++) { const b = setup('huan_3', i, 'huan3', 'dragon'); volOf(b, 0).phantoms = 3; if (i % 2) { active(b, 0).status = 'blind'; active(b, 0).statusTurns = 3; } const ev = use(b, 0); const off = ev.some((e) => e.t === 'miss' || e.t === 'dodge'); assert.equal(ph(b), off ? 3 : 0); if (off) kept++; }
  assert(kept > 20);
}
// 幻瞳開眼：補滿、3 回合、每回合多補 1 個；重放只刷新；生命不足不能放
{
  const s = setup('huan_1'); active(s, 0).ult = 100; use(s, 0, -3); assert.equal(ph(s), 3); assert.equal(volOf(s, 0).mirage, 3); assert.equal(battleMaxHp(s, 0), 900);
  assert.equal(ultWaste(s, 0), '幻境還在持續');
  volOf(s, 0).phantoms = 0; endOfTurn(s, [], 0); assert.equal(ph(s), 1); endOfTurn(s, [], 0); assert.equal(ph(s), 3); assert.equal(volOf(s, 0).mirage, 1);
  active(s, 0).ult = 100; assert(canAfford(s, 0, -3)); use(s, 0, -3); assert.equal(volOf(s, 0).mirage, 3); assert.equal(battleMaxHp(s, 0), 800);
  for (let i = 0; i < 3; i++) endOfTurn(s, [], 0); assert(!volOf(s, 0).mirage);
  active(s, 0).ult = 100; use(s, 0, -3); switchIn(s, 0, 1, []); switchIn(s, 0, 0, []); assert(!volOf(s, 0).mirage); assert.equal(ph(s), 1);
  active(s, 0).hp = 100; active(s, 0).ult = 100; assert(!canAfford(s, 0, -3));
}
// 反擊打倒對手能正常結束
{ const s = setup('huan_1'); s.sides[1].team.length = 1; active(s, 1).hp = 1000; for (let i = 0; i < 60 && !s.over; i++) { active(s, 0).hp = 700; volOf(s, 0).phantoms = 3; resolveTurn(s, [{ type: 'item', item: 'potion', target: 0 }, { type: 'skill', slot: 0 }]); } assert.equal(s.over?.winner, 0); }
console.log('✓ 幻夜魘：幻影閃避與反擊、影步補幻影、幻刃強化、引爆、幻境');
