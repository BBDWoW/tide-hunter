// 弧天樞一族：電荷連鎖、星弧脈衝、環軌放電、天樞落雷、雙環共振。用法：npx tsx tools/sim/hu.ts
import assert from 'node:assert/strict';
import { active, battleMaxHp, canAfford, createBattle, doAction, effPower, endOfTurn, hasSt, resolveTurn, switchIn, volOf, type BEvent, type BattleState, type SideId } from '../../src/game/battle';
import { ultWaste } from '../../src/game/battleUlt';
import { flipEvents, flipState } from '../../src/game/pvp';
import { makeMon } from '../../src/game/creature';
import { FORMS } from '../../src/data/creatures';
import { SKILLS } from '../../src/data/skills';
import { makeRng } from '../../src/game/rng';

const mon = (id: string, skill: string, hp = 1e6) => ({ ...makeMon(id, 30, false, false, () => .5), skills: [skill], hpFixed: 1e6, hp }); // 血量大，招式本身的傷害就不影響比例判斷
const setup = (skill: string, seed = 1, form = 'hu3', foe = 'bone_king' in FORMS ? 'bone_king' : 'chubby2'): BattleState => {
  const s = createBattle(makeRng(seed), { team: [mon(form, skill), mon('chubby2', 'tackle')], name: '甲' }, { team: [mon(foe, 'tackle'), mon('chubby2', 'tackle'), mon('chubby2', 'tackle', 0)], name: '乙' }, false);
  s.pvp = true; s.turn = 2; volOf(s, 0).energy = volOf(s, 1).energy = 5; return s;
};
const use = (s: BattleState, slot = 0, side: SideId = 0) => { const ev: BEvent[] = []; volOf(s, side).energy = 5; volOf(s, side).lockOn = true; doAction(s, side, { type: 'skill', slot }, ev); return ev; };
const big = (ev: BEvent[]) => ev.filter((e) => e.t === 'dmg' && e.side === 1 && e.amount === 12e4).length;

// 被動：三階都有；每次命中 1 層，第 3 層放電 12% 並麻痺，然後歸零
for (const form of ['hu1', 'hu2', 'hu3']) {
  assert.equal(FORMS[form].ability, 'chargeChain');
  const s = setup('hu_3', 1, form), seen: (number | undefined)[] = [];
  for (let i = 0; i < 3; i++) { active(s, 1).hp = 1e6; const ev = use(s); seen.push(volOf(s, 1).charge); assert.equal(big(ev), i === 2 ? 1 : 0); }
  assert.deepEqual(seen, [1, 2, undefined]); assert(hasSt(active(s, 1), 'para')); assert.equal(active(s, 1).statusTurns, 2);
}
{
  // 對手先出手時多給 1 回合；原有異常時麻痺放第二欄；更久的麻痺不縮短；護盾先擋；換下場清除；非電屬性不疊
  const s = setup('hu_3'); volOf(s, 1).charge = 2; volOf(s, 1).actedTurn = s.turn; use(s); assert.equal(active(s, 1).statusTurns, 3);
  const b = setup('hu_3'); volOf(b, 1).charge = 2; active(b, 1).status = 'poison'; active(b, 1).statusTurns = 3; use(b); assert.equal(active(b, 1).status2, 'para'); assert.equal(active(b, 1).status2Turns, 2);
  const l = setup('hu_3'); volOf(l, 1).charge = 2; active(l, 1).status = 'para'; active(l, 1).statusTurns = 5; use(l); assert.equal(active(l, 1).statusTurns, 5);
  const g = setup('hu_3'); volOf(g, 1).charge = 2; volOf(g, 1).shield = 5e6; use(g); assert.equal(active(g, 1).hp, 1e6); assert(hasSt(active(g, 1), 'para'));
  const w = setup('hu_3'); use(w); assert.equal(volOf(flipState(w), 0).charge, 1); switchIn(w, 1, 1, []); switchIn(w, 1, 0, []); assert.equal(volOf(w, 1).charge, undefined);
  const n = setup('tackle'); use(n); assert.equal(volOf(n, 1).charge, undefined);
  const e = setup('hu_3', 1, 'hu3', 'thunderfang'); volOf(e, 1).charge = 2; assert.equal(big(use(e)), 1); assert(!hasSt(active(e, 1), 'para'), '電屬性不會麻痺，但照樣受到放電傷害');
  assert.deepEqual(flipEvents([{ t: 'charge', side: 1, value: 2 }])[0], { t: 'charge', side: 0, value: 2 });
  const c = setup('hu_3'); active(c, 0).status = 'collapse'; active(c, 0).statusTurns = 2; volOf(c, 0).collapseUntil = c.turn + 2; use(c); assert.equal(volOf(c, 1).charge, undefined, '崩解時被動失效');
}
// 星弧脈衝：約 70% 多疊 1 層
{ let two = 0; const N = 2000; for (let i = 0; i < N; i++) { const s = setup('hu_1', i * 7 + 3); use(s); if (volOf(s, 1).charge === 2) two++; else assert.equal(volOf(s, 1).charge, 1); } assert(Math.abs(two / N - .7) < .04, `${two / N}`); }
// 環軌放電：偷 1 點，出手前就麻痺才偷 2 點；沒有能量就偷不到
for (const [para, energy, took] of [[0, 5, 1], [1, 5, 2], [1, 1, 1], [0, 0, 0]]) {
  const s = setup('hu_2'); if (para) { active(s, 1).status = 'para'; active(s, 1).statusTurns = 3; } volOf(s, 1).energy = energy; use(s);
  assert.equal(volOf(s, 1).energy, energy - took); assert.equal(volOf(s, 0).energy, 3 + took);
}
// 天樞落雷：麻痺時威力 ×1.4 並跳到後備，後備最少留 1；沒麻痺不跳；倒下的不會被選
{
  const s = setup('hu_3'); assert.equal(effPower(s, 0, 1, SKILLS.hu_3), 90); use(s); assert.equal(s.sides[1].team[1].hp, 1e6);
  active(s, 1).status = 'para'; active(s, 1).statusTurns = 3; assert.equal(Math.round(effPower(s, 0, 1, SKILLS.hu_3)), 126);
  use(s); assert.equal(s.sides[1].team[1].hp, 92e4); s.sides[1].team[1].hp = 5; use(s); assert.equal(s.sides[1].team[1].hp, 1); use(s); assert.equal(s.sides[1].team[1].hp, 1); assert.equal(s.sides[1].team[2].hp, 0);
}
// 雙環共振：立即放電、3 回合、2 層就放電、對手每回合少回 1 點、重放刷新、生命不足不能放
{
  const s = setup('hu_3'); active(s, 0).ult = 100; assert(canAfford(s, 0, -3)); const ev = use(s, -3);
  assert.equal(big(ev), 1); assert(hasSt(active(s, 1), 'para')); assert.equal(s.zones!.resonance!.turns, 3); assert.equal(battleMaxHp(s, 0), 9e5); assert.equal(ultWaste(s, 0), '共振電場還在持續');
  use(s); assert.equal(volOf(s, 1).charge, 1); active(s, 1).hp = 1e6; assert.equal(big(use(s)), 1); assert.equal(volOf(s, 1).charge, undefined);
  const plain = setup('hu_3'); plain.turn = s.turn; for (const b of [s, plain]) { volOf(b, 0).energy = volOf(b, 1).energy = 0; endOfTurn(b, []); }
  assert.equal(volOf(s, 1).energy, volOf(plain, 1).energy - 1); assert.equal(volOf(s, 0).energy, volOf(plain, 0).energy);
  assert.equal(s.zones!.resonance!.turns, 2); assert.equal(flipState(s).zones!.resonance!.owner, 1);
  active(s, 0).ult = 100; use(s, -3); assert.equal(s.zones!.resonance!.turns, 3); assert.equal(battleMaxHp(s, 0), 8e5);
  for (let i = 0; i < 3; i++) endOfTurn(s, []); assert.equal(s.zones?.resonance, undefined);
  active(s, 0).hp = 1e5; active(s, 0).ult = 100; assert(!canAfford(s, 0, -3));
}
// 放電打倒對手能正常結束
{ const s = setup('hu_3'); s.sides[1].team.length = 1; active(s, 1).hp = 9e4; volOf(s, 1).charge = 2; volOf(s, 0).lockOn = true; resolveTurn(s, [{ type: 'skill', slot: 0 }, { type: 'skill', slot: 0 }]); assert.equal(s.over?.winner, 0); }
console.log('✓ 弧天樞：電荷放電、加快疊層、偷能量、連鎖落雷、共振電場');
