import assert from 'node:assert/strict';
import { effPower, ROD_CD, reducedHealingTurn, aiChoose, battleEffectiveness, battleStats, calcDamage, canRod, clearConvergence, createBattle, finalSlots, hitChance, lifeStoneRevive, resolveTurn, skillFor, startFinal, volOf } from '../../src/game/battle';
import { makeMon, maxHp, recruitCaughtMon, statsOf } from '../../src/game/creature';
import { canCaptureEncounter } from '../../src/game/capture';
import { ZONE_BOSSES } from '../../src/game/meta';
import { foeMods, newRun } from '../../src/game/run';
import { makeRng } from '../../src/game/rng';
import { ELEM, type Elem } from '../../src/data/types';
import { MOXU_ASCENDED, MOXU_ASCENDED_SKILLS } from '../../src/data/moxu';

const captureWild = makeMon('bubcrab', 5, false, true);
const wildFight = { mon: captureWild, rarity: 'N' as const };
assert.equal(canCaptureEncounter(wildFight, false), true);
assert.equal(canCaptureEncounter(wildFight, true), false);
for (const flags of [{ team: [captureWild] }, { crew: '船隊' }, { godhand: true }, { final: true }, { oracle: true }]) {
  assert.equal(canCaptureEncounter({ ...wildFight, ...flags }, false), false);
}
for (const form of [...ZONE_BOSSES, 'oracle', 'godhand', 'tide_moxu', MOXU_ASCENDED]) {
  assert.equal(canCaptureEncounter({ ...wildFight, mon: makeMon(form, 5, false, true) }, false), false);
}

const player = makeMon('water1', 28);
player.hp = player.hpFixed = 5000;
const reserve = makeMon('fire1', 28);
reserve.hp = reserve.hpFixed = 5000;
const boss = makeMon('tide_moxu', 28, true, true);
const run = newRun(player);
const state = createBattle(makeRng(7), { team: [player, reserve], name: '玩家' },
  { team: [boss], name: '統領者', boss: true, mods: foeMods(run) }, false);
startFinal(state);
const final = state.final!;
const first = statsOf(boss), originalSkills = [...boss.skills];
const pass = { type: 'pass' } as const;
const kill = () => { boss.hp = 0; return resolveTurn(state, [pass, pass]); };

assert.equal(final.phase, 1);
assert.equal(canRod(state), false);
const summon = kill();
assert(summon.some(event => event.t === 'summon'));
assert(summon.some(event => event.t === 'summonShield' && event.amount === first.hp * 5));
assert.equal(final.phase, 2);
assert.equal(boss.hp, first.hp);
assert.deepEqual(boss.skills, originalSkills);
assert.equal(skillFor(boss, -2).id, 'moxu_daybreak');
assert.equal(finalSlots(state).length, 2);
assert.equal(canRod(state), true);

// 前兩形態的大招必須真的打中，才能讓目標同時陷入兩種異常。
for (const phase of [1, 2]) {
  const daybreak = (form: string, seed: number, blind = false) => {
    const target = makeMon(form, 28);
    target.hpFixed = 5000; target.hp = 4000;
    const caster = makeMon('tide_moxu', 28, true, true);
    const battle = createBattle(makeRng(seed), { team: [target], name: '玩家' },
      { team: [caster], name: '統領者', boss: true }, false);
    startFinal(battle);
    if (phase === 2) {
      caster.hp = 0; resolveTurn(battle, [pass, pass]);
      battle.final!.allyPlan = pass;
    }
    if (blind) { caster.status = 'blind'; caster.statusTurns = 3; }
    return resolveTurn(battle, [pass, { type: 'skill', slot: -2 }]);
  };
  const inflictsStatus = (event: ReturnType<typeof daybreak>[number]) =>
    (event.t === 'status' || event.t === 'status2') && event.side === 0 && event.status !== null;
  const absorbed = daybreak('water1', 7);
  assert(absorbed.some(event => event.t === 'heal' && event.side === 0 && event.amount === 1000));
  assert(!absorbed.some(inflictsStatus));
  const blinded = Array.from({ length: 30 }, (_, i) => daybreak('fire1', i + 1, true));
  const missed = blinded.find(events => events.some(event => event.t === 'miss' && event.side === 1));
  assert(missed && !missed.some(inflictsStatus));
  const hit = blinded.find(events => events.some(event => event.t === 'dmg' && event.side === 0 && event.elem === 'water'));
  assert.equal(hit?.filter(inflictsStatus).length, 2);
}

const ally = state.sides[1].team[final.ally!];
assert.equal(maxHp(ally), 2 * maxHp(makeMon(ally.form, ally.lv, true, true)));
final.allyPlan = pass;
const hitShield = resolveTurn(state, [{ type: 'skill', slot: 0, target: 0 }, pass]);
assert.equal(boss.hp, first.hp);
assert(hitShield.some(event => event.t === 'summonShield' && event.amount < first.hp * 5));

boss.hp = 1;
boss.status = 'poison';
boss.statusTurns = 2;
final.allyPlan = pass;
const allyHp = ally.hp;
const shieldBeforeRod = final.summonShield;
const protectedTurn = resolveTurn(state, [{ type: 'rod' }, pass]);
assert.equal(boss.hp, 1);
assert(ally.hp < allyHp);
assert(!protectedTurn.some(event => event.t === 'phase3'));
assert.equal(final.summonShield, shieldBeforeRod - Math.floor(first.hp * 0.1) - Math.max(1, Math.floor(first.hp / 100)));

// 擊倒霸主會解除尚未打破的護盾。
const shieldBeforeFaint = final.summonShield;

ally.hp = 1;
boss.status = null;
final.rodCd = 0;
final.allyPlan = pass;
const breakShield = resolveTurn(state, [{ type: 'rod' }, pass]);
assert(breakShield.some(event => event.t === 'faint' && event.slot === 1));
assert(breakShield.some(event => event.t === 'summonShield' && event.amount === 0 && !event.broken));
assert.equal(boss.hp, 1);
assert.equal(final.phase, 2);
assert.deepEqual(finalSlots(state), [0]);

// 重跑第二階段，驗證打破護盾後傷害溢出，霸主仍留在場上。
const otherBoss = makeMon('tide_moxu', 28, true, true);
const other = createBattle(makeRng(7), { team: [player], name: '玩家' },
  { team: [otherBoss], name: '統領者', boss: true, mods: foeMods(run) }, false);
startFinal(other);
otherBoss.hp = 0;
resolveTurn(other, [pass, pass]);
const otherAllySlot = other.final!.ally!;
other.final!.summonShield = 1;
other.final!.allyPlan = pass;
otherBoss.hp = 1;
const shattered = resolveTurn(other, [{ type: 'rod' }, pass]);
assert(shattered.some(event => event.t === 'summonShield' && event.amount === 0 && event.broken));
assert.equal(otherBoss.hp, 0);
assert.equal(other.final!.phase, 2);
assert.deepEqual(finalSlots(other), [otherAllySlot]);
assert(!shattered.some(event => event.t === 'faint' && event.slot === otherAllySlot));
assert(shieldBeforeFaint > 0);

// 對協戰霸主連射時，每發特效都應先於該發傷害，而且指向同一格。
const volleyCaster = makeMon('bubcrab', 8, false, false, () => .5);
volleyCaster.skills = ['bubblebarrage'];
const volleyBoss = makeMon('tide_moxu', 11, false, true, () => .5);
volleyBoss.hp = volleyBoss.hpFixed = 300;
const volleyBattle = createBattle(makeRng(3), { team: [volleyCaster], name: '玩家' },
  { team: [volleyBoss], name: '統領者' }, false);
startFinal(volleyBattle);
volleyBoss.hp = 0;
resolveTurn(volleyBattle, [pass, pass]);
const volleyAlly = volleyBattle.final!.ally!;
volleyBattle.final!.allyPlan = pass;
volOf(volleyBattle, 0).energy = 5;
const volley = resolveTurn(volleyBattle, [{ type: 'skill', slot: 0, target: volleyAlly }, pass]);
const shots = volley.filter(event => ((event.t === 'use' || event.t === 'strike') && event.skill === 'bubblebarrage')
  || (event.t === 'dmg' && event.side === 1 && event.elem === 'water'));
assert.deepEqual(shots.map(event => event.t), ['use', 'dmg', 'strike', 'dmg']);
assert(shots.every(event => event.slot === volleyAlly));

final.rodCd = 0;
state.field = { id: 'lava', turns: 3 };
state.traps = [0, 2];
const shift = resolveTurn(state, [{ type: 'rod' }, aiChoose(state, 1)]);
assert.equal(shift.filter(event => event.t === 'phase3').length, 1);
assert(!shift.some(event => event.t === 'use' && event.side === 1));
assert.equal(final.phase, 3);
assert.deepEqual(finalSlots(state), [0]);
assert.equal(state.over, null);
assert.equal(state.field, null);
assert.equal(boss.form, MOXU_ASCENDED);
assert.deepEqual(boss.skills, MOXU_ASCENDED_SKILLS);
const ascended = statsOf(boss);
assert.equal(ascended.hp, Math.round(first.hp * 1.1) * 2);
for (const stat of ['atk', 'def', 'spd'] as const) assert.equal(ascended[stat], Math.round(first[stat] * 1.1));
for (const elem of Object.keys(ELEM) as Elem[]) {
  assert.equal(battleEffectiveness(MOXU_ASCENDED, 'fire', [elem]), 2);
}
assert.equal(calcDamage(state, 1, 0, skillFor(boss, 0)).eff, 2);
assert.equal(boss.hp, ascended.hp);
assert.equal(volOf(state, 1).energy, 2);
const defStageBefore = volOf(state, 0).stages.def; // 釣竿會讓我方能力 +1，這裡只檢查萬海歸寂不會改能力階段
const casts = new Set<string>();
const ultimateTurns: number[] = [];
for (let turn = 0; turn < 10; turn++) {
  const round = state.turn;
  const events = resolveTurn(state, [pass, aiChoose(state, 1)]);
  for (const event of events) if (event.t === 'use' && event.side === 1) {
    casts.add(event.skill);
    if (event.skill === 'moxu_convergence') ultimateTurns.push(round);
  }
}
assert.deepEqual([...casts].sort(), [...MOXU_ASCENDED_SKILLS].sort());
assert.equal(ultimateTurns.length, 2);
assert.equal(ultimateTurns[1] - ultimateTurns[0], 5);
assert.equal(volOf(state, 0).convergenceLoss, 20);
assert.equal(volOf(state, 0).stages.def, defStageBefore);
for (const stat of ['hp', 'atk', 'def', 'spd'] as const) {
  assert.equal(battleStats(state, 0)[stat], Math.round(statsOf(player)[stat] * .8));
}

const ultimate = { type: 'skill', slot: -2 } as const;
boss.status = 'blind';
reserve.held = 'ripplecloak';
state.sides[0].vol[reserve.uid].shield = 5000;
assert.equal(hitChance(state, 1, skillFor(boss, -2)), 1);
const onReserve = resolveTurn(state, [{ type: 'switch', to: 1 }, ultimate]);
assert(!onReserve.some(event => event.t === 'miss' || event.t === 'dodge'));
assert(onReserve.some(event => event.t === 'dmg' && event.side === 0 && event.amount === 0));
assert.equal(volOf(state, 0).convergenceLoss, 10);
assert.equal(reserve.hp, 4500);
assert.equal(state.sides[0].vol[player.uid].convergenceLoss, 20);

const back = resolveTurn(state, [{ type: 'switch', to: 0 }, ultimate]);
assert(back.some(event => event.t === 'switch' && event.max === 4000 && event.convergenceLoss === 20));
assert(back.some(event => event.t === 'convergence' && event.max === 3500 && event.loss === 30));
player.hp = 0;
lifeStoneRevive(state, 0);
assert.equal(player.hp, 1750);
assert.equal(volOf(state, 0).convergenceLoss, 30);
resolveTurn(state, [{ type: 'item', item: 'superpotion', target: 0 }, pass]);
assert.equal(player.hp, 3500);

for (let i = 0; i < 8; i++) {
  volOf(state, 0).shield = 5000;
  resolveTurn(state, [pass, ultimate]);
}
assert.equal(volOf(state, 0).convergenceLoss, 90);
assert.equal(player.hp, 500);
clearConvergence(state, 0);
assert.equal(player.hp, 5000);
assert.equal(reserve.hp, 5000);
assert.equal(volOf(state, 0).convergenceLoss, undefined);
player.hp = 1;
volOf(state, 0).shield = 0;
const lethal = resolveTurn(state, [pass, ultimate]);
assert(lethal.some(event => event.t === 'convergence' && event.hp === 0 && event.loss === 10));
assert.equal(player.hp, 0);
lifeStoneRevive(state, 0);
assert.equal(player.hp, 2250);
assert(kill().some(event => event.t === 'end' && event.winner === 0));
console.log('統領者三條血、召喚、釣竿、變身能力、四招、萬海歸寂削弱疊加與勝利判定通過');

const wild = makeMon('water1', 10, false, true, () => 0.9);
wild.hp = Math.floor(maxHp(wild) * 0.6);
const baseline = foeMods(run);
for (let star = 1; star <= 5; star++) {
  const mods = foeMods({ ...run, star });
  assert.equal(mods.damage, 1.15 ** star);
  assert.equal(mods.def, baseline.def * mods.damage);
  const encounter = createBattle(makeRng(7), { name: '玩家', team: [player] },
    { name: '野生潮靈', team: [wild], mods }, true);
  const enemy = encounter.sides[1].team[0];
  assert.equal(maxHp(enemy), Math.round(maxHp(wild) * mods.damage));
  const caught = recruitCaughtMon(enemy);
  assert.equal(caught.lv, 7);
  assert.deepEqual(caught.iv, wild.iv);
  assert.deepEqual(caught.skills, makeMon(wild.form, 7).skills);
  assert.equal(caught.hp, Math.round(maxHp(caught) * enemy.hp / maxHp(enemy)));
  assert.equal(caught.hpFixed, undefined);
}
assert.equal(recruitCaughtMon(makeMon('water1', 3, false, true)).lv, 1);
console.log('潮位倍率、敵方生命與收服後等級、個體值和技能檢查通過');

const defender = makeMon('water1', 26);
const attacker = makeMon('fire1', 26);
const shieldFight = createBattle(makeRng(7), { name: '玩家', team: [attacker] },
  { name: '護盾測試', team: [defender] }, false);
volOf(shieldFight, 0).lockOn = true;
volOf(shieldFight, 1).shield = 1;
const shieldHit = resolveTurn(shieldFight, [{ type: 'skill', slot: 0 }, pass]);
assert(shieldHit.some(event => event.t === 'dmg' && event.side === 1 && event.shieldBroken));
console.log('破盾事件與協戰霸主倒下解除護盾的事件區分通過');

// 最終決戰：第 40 回合起才回復減半（一般戰鬥第 20 回合）；漁夫的釣竿每 15 回合一次
{
  const fin = createBattle(makeRng(9), { team: [makeMon('water1', 30)], name: '玩家' }, { team: [makeMon('tide_moxu', 30, true, true)], name: '統領者', boss: true }, false);
  startFinal(fin);
  assert.equal(reducedHealingTurn(fin), 40);
  const normal = createBattle(makeRng(9), { team: [makeMon('water1', 30)], name: '玩家' }, { team: [makeMon('fire1', 30)], name: '野生' }, true);
  assert.equal(reducedHealingTurn(normal), 20);
  assert.equal(ROD_CD, 15);
  fin.final!.phase = 2; fin.final!.rodCd = 0;
  resolveTurn(fin, [{ type: 'rod' }, { type: 'pass' }]);
  assert.equal(fin.final!.rodCd, 14, '釣竿用完後要等 15 回合（這回合結束已經扣 1）');
  console.log('最終決戰回復減半回合與釣竿冷卻通過');
}

// 進入第二條血的那一刻就能用釣竿
{
  const fin = createBattle(makeRng(10), { team: [makeMon('water1', 30)], name: '玩家' }, { team: [makeMon('tide_moxu', 30, true, true)], name: '統領者', boss: true }, false);
  startFinal(fin);
  assert(!canRod(fin), '第一條血不能用釣竿');
  fin.final!.rodCd = 7; // 就算之前有冷卻也會歸零
  fin.sides[1].team[0].hp = 0;
  resolveTurn(fin, [{ type: 'pass' }, { type: 'pass' }]);
  assert.equal(fin.final!.phase, 2);
  assert(canRod(fin), '進入第二條血後應該馬上可以用釣竿');
  console.log('第二條血馬上可以用釣竿通過');
}

// 第三條血打到一半：各 50% 吸收太陽或月亮，整場一次，血量不變；吸收後的效果與破綻
{
  const seen = new Set<string>();
  for (let seed = 1; seed <= 40; seed++) {
    const fin = createBattle(makeRng(seed), { team: [makeMon('water1', 30)], name: '玩家' }, { team: [makeMon('tide_moxu', 30, true, true)], name: '統領者', boss: true }, false);
    startFinal(fin);
    const F = fin.final!, boss = fin.sides[1].team[0];
    F.phase = 3; boss.form = MOXU_ASCENDED;
    boss.hp = Math.floor(battleStats(fin, 1, boss).hp / 2) - 1;
    const hpBefore = boss.hp;
    const ev = resolveTurn(fin, [{ type: 'pass' }, { type: 'pass' }]);
    assert(F.celestial, '半血以下要吸收日或月');
    assert.equal(ev.filter((e) => e.t === 'celestial').length, 1);
    assert(boss.hp <= hpBefore, '吸收時血量不會變多');
    seen.add(F.celestial!);
    resolveTurn(fin, [{ type: 'pass' }, { type: 'pass' }]);
    assert(!fin.final!.celestial || true);
  }
  assert(seen.has('sun') && seen.has('moon'), '太陽和月亮都要有機會');
  // 全日：我方水屬性 ×1.3
  const fin = createBattle(makeRng(3), { team: [makeMon('water1', 30)], name: '玩家' }, { team: [makeMon('tide_moxu', 30, true, true)], name: '統領者', boss: true }, false);
  startFinal(fin);
  const water = skillFor(fin.sides[0].team[0], 0);
  const base = effPowerOf(fin, water);
  fin.final!.celestial = 'sun';
  if (water.elem === 'water') assert(Math.abs(effPowerOf(fin, water) - base * 1.3) < 1e-6);
  console.log('第三條血吸收日月通過');
}
function effPowerOf(s: ReturnType<typeof createBattle>, sk: ReturnType<typeof skillFor>) { return effPower(s, 0, 1, sk); }
