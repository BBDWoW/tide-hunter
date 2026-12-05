// 神之手的戰鬥限定 HP、聖火、拋接傷害、借招及換目標歸還。
import assert from 'node:assert/strict';
import { GODHAND_BURN_TURNS, GODHAND_COMPANION, GODHAND_COMPANION_BASIC, GODHAND_COMPANION_LOVE, GODHAND_COMPANION_STAY, GODHAND_EVENT, GODHAND_EVENT_HP } from '../../src/data/godhand';
import { ALL_STATUS, applyStatus, applyStatus2, battleMaxHp, battleSkills, canAfford, clearGodHandEffects, createBattle, doAction, effPower, endOfTurn, forcedSwitch, hitChance, resolveTurn, skillFor, switchIn, volOf, type BEvent } from '../../src/game/battle';
import { makeMon, maxHp } from '../../src/game/creature';
import { makeRng } from '../../src/game/rng';

const mon = (id: string) => makeMon(id, 25, false, false, () => .5);
const hand = mon(GODHAND_COMPANION), first = mon('water1'), second = mon('fire1');
first.skills = ['watergun', 'bubble', 'waterpulse'];
second.skills = ['ember', 'flamebite', 'blaze'];
const firstSkills = [...first.skills], secondSkills = [...second.skills];
const baseHp = maxHp(hand);
hand.hp = Math.floor(baseHp / 2);
const originalHp = hand.hp;
const s = createBattle(makeRng(9), { team: [hand], name: '玩家' }, { team: [first, second], name: '對手' }, false);
assert.equal(battleMaxHp(s, 0), maxHp(first) * 5);
assert.equal(hand.hp, Math.round(originalHp * battleMaxHp(s, 0) / baseHp));
for (const status of ALL_STATUS) {
  assert(!applyStatus(s, 0, status, []));
  assert(!applyStatus2(s, 0, status, []));
}
assert.equal(hand.status, null);
assert.equal(hand.status2, null);

const castUlt = () => {
  const ev: BEvent[] = [];
  hand.ult = 100;
  doAction(s, 0, { type: 'skill', slot: -3 }, ev);
  return ev;
};

assert(castUlt().some((e) => e.t === 'pull' && e.skills.length === 2));
assert.deepEqual(battleSkills(s, first), ['watergun', null, null]);
assert.equal(hand.ult, 0);
assert(castUlt().every((e) => e.t !== 'pull'));
assert.equal(hand.ult, 100);
for (const skill of firstSkills.slice(1)) {
  const slot = battleSkills(s, hand).indexOf(skill);
  assert(slot >= hand.skills.length);
  volOf(s, 0).energy = 5;
  const ev: BEvent[] = [];
  doAction(s, 0, { type: 'skill', slot }, ev);
  assert(ev.some((e) => e.t === 'use' && e.skill === skill));
}

const oldMax = battleMaxHp(s, 0), beforeSwitch = hand.hp, switchEvents: BEvent[] = [];
switchIn(s, 1, 1, switchEvents);
assert.equal(battleMaxHp(s, 0), maxHp(second) * 5);
assert.equal(hand.hp, Math.round(beforeSwitch * battleMaxHp(s, 0) / oldMax));
assert(switchEvents.some((e) => e.t === 'godHandHp' && e.max === battleMaxHp(s, 0)));
assert.deepEqual(battleSkills(s, first), ['watergun', null, null]);
assert(castUlt().some((e) => e.t === 'pull' && e.skills.length === 2));
assert.deepEqual(battleSkills(s, first), firstSkills);
assert.deepEqual(battleSkills(s, second), ['ember', null, null]);
assert.deepEqual(battleSkills(s, hand).slice(-2).sort(), secondSkills.slice(1).sort());
assert(!canAfford(s, 1, 2));
assert.equal(skillFor(second, 0, s).id, 'ember');
assert.deepEqual(first.skills, firstSkills);
assert.deepEqual(second.skills, secondSkills);
assert.deepEqual(hand.skills, [GODHAND_COMPANION_BASIC, 'gh_toss', 'gh_fire', 'counterscale']);

const hpWithGift = hand.hp, maxWithGift = battleMaxHp(s, 0);
clearGodHandEffects(s);
assert.equal(hand.hp, Math.round(hpWithGift * baseHp / maxWithGift));
assert.equal(battleMaxHp(s, 0), baseHp);
assert.deepEqual(battleSkills(s, second), secondSkills);
assert.deepEqual(battleSkills(s, hand), hand.skills);

for (const event of [false, true]) {
  const attacker = mon(event ? GODHAND_EVENT : GODHAND_COMPANION), target = mon('dragon');
  target.hp = target.hpFixed = 4000;
  if (event) {
    attacker.skills = ['gh_toss', 'gh_fire'];
    attacker.hp = attacker.hpFixed = maxHp(target) * GODHAND_EVENT_HP;
  }
  const player = event ? target : attacker, opponent = event ? attacker : target;
  const side = event ? 1 : 0, foe = event ? 0 : 1;
  const game = createBattle(makeRng(17), { team: [player], name: '玩家' }, { team: [opponent], name: '對手' }, false, undefined, event);

  const burn: BEvent[] = [];
  doAction(game, side, { type: 'skill', slot: attacker.skills.indexOf('gh_fire') }, burn);
  assert.equal(target.status, 'burn');
  assert.equal(target.statusTurns, GODHAND_BURN_TURNS);
  for (let i = 0; i < 35; i++) {
    const hp = target.hp;
    endOfTurn(game, [], foe);
    assert.equal(hp - target.hp, event ? 20 : 15);
  }
  assert.equal(target.statusTurns, GODHAND_BURN_TURNS);

  let min = Infinity, max = 0;
  const tossSlot = attacker.skills.indexOf('gh_toss');
  for (let i = 0; i < 180; i++) {
    target.hp = maxHp(target);
    const ev: BEvent[] = [];
    doAction(game, side, { type: 'skill', slot: tossSlot }, ev);
    const hits = ev.filter((e) => e.t === 'dmg' && e.side === foe);
    assert(hits.every((e) => e.t === 'dmg' && e.elem === 'holy' && e.amount === 20));
    assert.equal(maxHp(target) - target.hp, hits.length * 20);
    min = Math.min(min, hits.length);
    max = Math.max(max, hits.length);
  }
  assert.equal(min, 1);
  assert.equal(max, 30);
  if (event) {
    assert.equal(battleMaxHp(game, side), 4_000_000);
    clearGodHandEffects(game);
    assert.equal(target.status, null);
  }
}

// 偷走先前已選的欄位後，原行動不會因為補位而改成旁邊的招式。
const fastestHand = mon(GODHAND_COMPANION), slow = mon('chubby2');
slow.skills = ['tackle', 'bodyslam', 'bigquake'];
fastestHand.ult = 100;
const sameTurn = createBattle(makeRng(3), { team: [fastestHand], name: '玩家' }, { team: [slow], name: '對手' }, false);
const ev = resolveTurn(sameTurn, [{ type: 'skill', slot: -3 }, { type: 'skill', slot: 1 }]);
assert(ev.some((e) => e.t === 'pull'));
assert(!ev.some((e) => e.t === 'use' && e.side === 1 && ['bodyslam', 'bigquake'].includes(e.skill)));

const caster = mon(GODHAND_COMPANION), immune = mon(GODHAND_EVENT), reserve = mon('fire1');
caster.skills = ['tackle', GODHAND_COMPANION_LOVE, 'gh_fire', 'counterscale'];
immune.skills = ['gh_toss'];
const duel = createBattle(makeRng(8), { team: [caster], name: '玩家' }, { team: [immune, reserve], name: '對手' }, false);
const block: BEvent[] = [];
doAction(duel, 0, { type: 'skill', slot: 1 }, block);
assert.equal(volOf(duel, 0).energy, 0);
const locked: BEvent[] = [];
doAction(duel, 1, { type: 'switch', to: 1 }, locked);
assert.equal(duel.sides[1].active, 0);
assert(locked.some((e) => e.t === 'use' && e.side === 1 && e.skill === 'tackle'));
assert(!volOf(duel, 1).godHandBasicLock);
const clear: BEvent[] = [];
doAction(duel, 1, { type: 'switch', to: 1 }, clear);
assert.equal(duel.sides[1].active, 1);
switchIn(duel, 1, 0, []);
assert(!applyStatus(duel, 1, 'burn', []));
doAction(duel, 0, { type: 'skill', slot: 2 }, block);
assert(block.some((e) => e.t === 'status' && e.side === 1 && e.status === 'burn'));
const beforeBurn = immune.hp;
endOfTurn(duel, [], 1);
assert.equal(beforeBurn - immune.hp, 15);

caster.hp = 477;
const finger = skillFor(caster, 0, duel);
assert.equal(effPower(duel, 0, 1, finger), 47.7);
assert.equal(hitChance(duel, 0, finger), 1);
volOf(duel, 1).evade = 1;
const fingerEvents: BEvent[] = [];
doAction(duel, 0, { type: 'skill', slot: 0 }, fingerEvents);
assert(fingerEvents.some((e) => e.t === 'dmg' && e.side === 1 && e.elem === 'holy'));
assert(!fingerEvents.some((e) => e.t === 'dodge' || e.t === 'miss'));

caster.skills[1] = GODHAND_COMPANION_STAY;
volOf(duel, 0).energy = 3;
const lockSwitch: BEvent[] = [];
const turn = duel.turn;
doAction(duel, 0, { type: 'skill', slot: 1 }, lockSwitch);
assert.equal(duel.turn, turn);
assert.equal(volOf(duel, 0).energy, 0);
assert.deepEqual(volOf(duel, 1).stages, { atk: -1, def: -1, spd: -1 });
duel.turn++;
doAction(duel, 1, { type: 'switch', to: 1 }, []);
assert.equal(duel.sides[1].active, 0);
forcedSwitch(duel, 1, 1);
assert.equal(duel.sides[1].active, 1);
forcedSwitch(duel, 1, 0);
duel.turn++;
doAction(duel, 1, { type: 'switch', to: 1 }, []);
assert.equal(duel.sides[1].active, 1);
console.log('兩版神之手的傷害、免異常、生命及借招歸還檢查通過');
