// 焰赫羅一族：不滅之火、焰泡、引火、焚心、永劫之火。用法：npx tsx tools/sim/yan.ts
import assert from 'node:assert/strict';
import { active, applyStatus, battleMaxHp, burnScale, canAfford, createBattle, doAction, endOfTurn, resolveTurn, statusImmune, switchIn, volOf, type BEvent, type BattleState, type SideId } from '../../src/game/battle';
import { clampAfterBattle } from '../../src/game/battleUlt';
import { applyStatus2, gelUltBlock } from '../../src/game/battleUlt';
import { makeMon } from '../../src/game/creature';
import { FORMS } from '../../src/data/creatures';
import { makeRng } from '../../src/game/rng';

const HP = 16000; // 1/16 = 1000，方便驗算
const mon = (id: string, skill: string, hp = HP) => ({ ...makeMon(id, 30, false, false, () => .5), skills: [skill], hpFixed: HP, hp });
const setup = (skill: string, seed = 1, form = 'yan3', foe = 'thunderfang'): BattleState => {
  const s = createBattle(makeRng(seed), { team: [mon(form, skill), mon('chubby2', 'zap')], name: '甲' }, { team: [mon(foe, 'zap'), mon('chubby2', 'zap')], name: '乙' }, false);
  s.pvp = true; volOf(s, 0).energy = volOf(s, 1).energy = 5;
  return s;
};
const use = (s: BattleState, side: SideId, slot = 0) => { const ev: BEvent[] = []; doAction(s, side, { type: 'skill', slot }, ev); return ev; };
const burn = (s: BattleState, flame = true) => { applyStatus(s, 1, 'burn', []); if (flame) volOf(s, 1).burn = { flame: true }; };
/** 回合結束時對手扣多少 */
const tick = (s: BattleState) => { const hp = active(s, 1).hp; endOfTurn(s, [], 1); return hp - active(s, 1).hp; };

for (const id of ['yan1', 'yan2', 'yan3']) {
  assert.equal(FORMS[id].ability, 'undyingFlame');
  const s = setup('yan_1', 1, id); assert(statusImmune(s, active(s, 0), 'burn'));
}
// 被動：自己造成的灼傷 ×2，別人造成的不變；換焰赫羅下場後仍維持；重新灼傷會歸零
{
  const s = setup('yan_1', 1); burn(s, false); assert.equal(tick(s), 1000);
  let n = 0, flamed = 0;
  for (let i = 0; i < 2000; i++) {
    const x = setup('yan_1', i * 7 + 3); const ev = use(x, 0);
    if (ev.some((e) => e.t === 'dodge')) { n += .8; continue; }
    if (active(x, 1).status === 'burn') { n++; if (volOf(x, 1).burn?.flame) flamed++; if (n < 50) { switchIn(x, 0, 1, []); assert.equal(tick(x), 2000); } }
  }
  assert(Math.abs(n / 2000 - .8) < .03, `灼傷率 ${n / 2000}`); assert(flamed > 1000);
  const other = setup('ember', 5, 'chubby2'); for (let i = 0; i < 60 && !active(other, 1).status; i++) use(other, 0);
  assert.equal(active(other, 1).status, 'burn'); assert.equal(burnScale(other, 1), 1);
  const again = setup('yan_1'); burn(again); volOf(again, 1).burn!.up = 2; volOf(again, 1).burn!.ever = true; active(again, 1).status = null; applyStatus(again, 1, 'burn', []);
  assert.equal(burnScale(again, 1), 1);
  active(again, 1).status = 'poison'; volOf(again, 1).burn = { up: 2 }; applyStatus2(again, 1, 'burn', []); assert.equal(burnScale(again, 1), 1);
}
// 攻擊灼傷的對手：約 30% 延長 1 回合
{
  let n = 0; const N = 3000;
  for (let i = 0; i < N; i++) { const s = setup('ember', i * 11 + 1); burn(s); volOf(s, 0).lockOn = true; use(s, 0); if (active(s, 1).statusTurns === 5) n++; else assert.equal(active(s, 1).statusTurns, 4); }
  assert(Math.abs(n / N - .3) < .03, `延長率 ${n / N}`);
}
// 引火：沒灼傷不能用；觸發一次再加 50%，最多 +100%；不消耗回合；護盾不擋
{
  const s = setup('yan_2'); assert(!canAfford(s, 0, 0));
  const ev = use(s, 0); assert.equal(volOf(s, 0).energy, 5); assert.equal(active(s, 0).hp, HP); assert(ev.some((e) => e.t === 'msg'));
  burn(s); volOf(s, 1).shield = 500;
  for (const [lost, scale] of [[2000, 2.5], [2500, 3], [3000, 3]]) {
    volOf(s, 0).energy = 5; assert(canAfford(s, 0, 0));
    const hp = active(s, 1).hp; use(s, 0);
    assert.equal(hp - active(s, 1).hp, lost); assert.equal(burnScale(s, 1), scale); assert.equal(volOf(s, 0).energy, 3);
  }
  assert.equal(active(s, 1).statusTurns, 4); assert.equal(volOf(s, 1).shield, 500); assert.equal(tick(s), 3000);
}
// 隊友造成的灼傷：引火會接手，套用不滅之火
{ const s = setup('yan_2'); burn(s, false); const hp = active(s, 1).hp; use(s, 0); assert.equal(hp - active(s, 1).hp, 2000); }
// 焚心：灼傷時多觸發兩次，不消耗回合；沒灼傷就只有攻擊；打空不觸發
for (const lit of [false, true]) {
  const s = setup('yan_3'); if (lit) burn(s); volOf(s, 0).lockOn = true;
  const hits = use(s, 0).filter((e) => e.t === 'dmg' && e.side === 1);
  assert.equal(hits.length, lit ? 3 : 1); if (lit) { assert(hits.slice(1).every((e) => e.t === 'dmg' && e.amount === 2000)); assert(active(s, 1).statusTurns! >= 4); }
}
{
  let seen = false;
  for (let i = 1; i < 200 && !seen; i++) { const s = setup('yan_3', i); burn(s); active(s, 0).status = 'blind'; active(s, 0).statusTurns = 3; const ev = use(s, 0); if (ev.some((e) => e.t === 'miss')) { seen = true; assert.equal(active(s, 1).hp, HP); } }
  assert(seen);
}
// 永劫之火：要對手灼傷、每場一次、扣 10% 上限、必中、永不消退、換下場不解除，淨化可解
{
  const s = setup('yan_1'); active(s, 0).ult = 100; assert.equal(gelUltBlock(s, 0), '對手需灼傷'); assert(!canAfford(s, 0, -3));
  burn(s, false); active(s, 0).status = 'blind'; active(s, 0).statusTurns = 3; assert(canAfford(s, 0, -3));
  use(s, 0, -3);
  assert.equal(battleMaxHp(s, 0), HP * .9); assert.equal(active(s, 1).hp, HP); assert.equal(burnScale(s, 1), 3);
  active(s, 0).ult = 100; assert.equal(gelUltBlock(s, 0), '本場已使用'); assert(!canAfford(s, 0, -3));
  active(s, 1).hp = HP;
  for (let i = 0; i < 4; i++) { active(s, 1).hp = HP; assert.equal(tick(s), 3000); }
  switchIn(s, 1, 1, []); assert.equal(burnScale(s, 1), 1); switchIn(s, 1, 0, []);
  assert.equal(active(s, 1).status, 'burn'); active(s, 1).hp = HP; for (let i = 0; i < 6; i++) { active(s, 1).hp = HP; assert.equal(tick(s), 3000); }
  switchIn(s, 0, 1, []); switchIn(s, 0, 0, []); assert(!canAfford(s, 0, -3), '換人不會重置次數');
  doAction(s, 1, { type: 'item', item: 'superpotion', target: 0 }, []); assert.equal(active(s, 1).status, null);
  s.over = { winner: 0 }; clampAfterBattle(s); assert.equal(battleMaxHp(s, 0), HP);
}
// 灼傷在第二欄也一樣
{
  const s = setup('yan_1'); active(s, 0).ult = 100; active(s, 1).status = 'para'; active(s, 1).statusTurns = 9; applyStatus2(s, 1, 'burn', []);
  use(s, 0, -3); for (let i = 0; i < 6; i++) { active(s, 1).hp = HP; assert.equal(tick(s), 3000); } assert.equal(active(s, 1).status2, 'burn');
}
// 火屬性對手不會灼傷；引爆打倒對手能正常結束
{ const s = setup('yan_1', 1, 'yan3', 'magmacore'); for (let i = 0; i < 20; i++) { volOf(s, 0).energy = 5; active(s, 1).hp = HP; use(s, 0); } assert.notEqual(active(s, 1).status, 'burn'); }
{ const s = setup('yan_2'); s.sides[1].team.length = 1; burn(s); active(s, 1).hp = 900; resolveTurn(s, [{ type: 'skill', slot: 0 }, { type: 'skill', slot: 0 }]); assert.equal(s.over?.winner, 0); }
console.log('✓ 焰赫羅：灼傷加倍、延長、引火疊加、焚心引爆、永燃與每場一次');
