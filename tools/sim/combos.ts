import assert from 'node:assert/strict';
import { FORMS } from '../../src/data/creatures';
import { SKILLS } from '../../src/data/skills';
import { active, aiChoose, createBattle, doAction, effPower, endOfTurn, previewCombo, resolveTurn, volOf, type BEvent, type BattleState } from '../../src/game/battle';
import { combos, signatures } from '../../src/game/combo';
import { makeMon } from '../../src/game/creature';
import { flipEvents, flipState } from '../../src/game/pvp';
import { makeRng } from '../../src/game/rng';

function duel(id: string, enemy = 'fire1') {
  const fixed = (form: string) => ({ ...makeMon(form, 30, false, false, () => .5), hp: 3000, hpFixed: 3000 });
  const s = createBattle(makeRng(27), { team: [fixed(id), fixed('sky_thunder_dragon')], name: '藍' },
    { team: [fixed(enemy), fixed('grass1')], name: '紅' }, false);
  s.pvp = true;
  for (const side of [0, 1] as const) {
    volOf(s, side).energy = 5;
    volOf(s, side).sightUntil = 50;
  }
  return s;
}
function hit(s: BattleState, id: string, side: 0 | 1 = 0) {
  const ev: BEvent[] = [];
  active(s, side).skills = [id];
  doAction(s, side, { type: 'skill', slot: 0 }, ev);
  return ev;
}
const forms = Object.values(FORMS).filter(f => !f.secret && !f.evolve?.length);
assert.deepEqual([...Object.keys(combos), ...Object.keys(signatures)].sort(), forms.map(f => f.id).sort());
assert.equal(new Set(Object.values(combos).map(x => x.join('/'))).size, Object.keys(combos).length);
for (const [form, [trigger, reward]] of Object.entries(combos)) {
  const s = duel(form), v = volOf(s, 0), mon = active(s, 0);
  const moves = mon.skills.map(id => SKILLS[id]).filter(sk => sk.power > 0);
  if (trigger === 'low') mon.hp = 1100;
  if (trigger === 'finish') active(s, 1).hp = 1100;
  if (trigger === 'hurt') hit(s, 'tackle', 1);
  if (trigger === 'empty') v.energy = 1;
  const first = moves[0];
  if (['pair', 'basic', 'mix', 'repeat', 'triple'].includes(trigger)) hit(s, first.id);
  if (trigger === 'triple') hit(s, first.id);
  s.turn = 3;
  const move = moves.find(sk => sk.cost <= v.energy && previewCombo(s, 0, sk)?.reward === reward);
  assert.ok(move, form + ' 預設配招無法觸發 ' + trigger);
  const ev = hit(s, move.id);
  assert.ok(ev.some(e => e.t === 'use' && e.cue), form);
  assert.equal(v.chain?.readyAt, 5, form);
  assert.equal(previewCombo(s, 0, move)?.reward, undefined);
  assert.ok(v.energy >= 0 && v.energy <= 5);
}
const water = duel('water1');
hit(water, 'watergun');
assert.equal(volOf(water, 1).wetUntil, 3);
assert.equal(effPower(water, 0, 1, SKILLS.waterpulse), 81);
hit(water, 'bubble');
assert.equal(volOf(water, 0).energy, 5);
assert.equal(volOf(water, 1).stages.spd, -1);
assert.equal(volOf(water, 1).wetUntil, undefined);
assert.equal(effPower(water, 0, 1, SKILLS.tidewave), 93.75);
const relay = duel('water1');
const pass = { type: 'pass' } as const;
resolveTurn(relay, [{ type: 'skill', slot: 0 }, pass]);
resolveTurn(relay, [{ type: 'switch', to: 1 }, pass]);
assert.equal(effPower(relay, 0, 1, SKILLS.zap), 52);
assert.equal(effPower(flipState(relay), 1, 0, SKILLS.zap), 52);
const ev = hit(relay, 'zap');
assert.ok(flipEvents(ev).some(e => e.t === 'use' && e.side === 1 && e.cue === 'bolt'));
assert.equal(volOf(relay, 1).wetUntil, undefined);
assert.ok(hit(relay, 'zap').some(e => e.t === 'use' && e.cue === 'spark'));
assert.equal(hit(relay, 'zap').filter(e => e.t === 'dmg' && e.side === 1).length, 2);
assert.equal(volOf(relay, 0).chain?.marks, 0);
const heavy = duel('chubby2');
hit(heavy, 'wobble'); hit(heavy, 'wobble');
assert.equal(effPower(heavy, 0, 1, SKILLS.stunslam), 105);
volOf(heavy, 1).evade = 1;
hit(heavy, 'stunslam');
assert.equal(volOf(heavy, 0).chain?.marks, 2);
hit(heavy, 'stunslam');
assert.equal(volOf(heavy, 0).chain?.marks, 0);
const turtle = duel('oracle');
const events = resolveTurn(turtle, [{ type: 'skill', slot: 1 }, { type: 'skill', slot: 0 }]);
assert.ok(events.some(e => e.t === 'dmg' && e.side === 1 && e.amount > 0));
for (const id of ['water3a', 'water3b', 'grass3a', 'grass3b', 'fire3a', 'fire3b']) {
  const s = duel(id), basic = active(s, 0).skills[0];
  const cues = Array.from({ length: 3 }, () => hit(s, basic).find(e => e.t === 'use')?.cue);
  assert.ok(cues.some(Boolean), id);
  assert.equal(volOf(s, 0).chain?.marks, id.startsWith('water') ? 1 : 0);
}
for (const swap of [false, true]) {
  const s = duel('bellshell_3');
  hit(s, 'watergun'); hit(s, 'watergun');
  const m = active(s, 1), hp = m.hp;
  assert.ok(volOf(s, 1).echoHit);
  if (swap) doAction(s, 1, { type: 'switch', to: 1 }, []);
  s.turn++; endOfTurn(s, []);
  assert.equal(m.hp < hp, !swap);
}
const ai = duel('fire1', 'water1');
ai.pvp = false;
active(ai, 1).skills = ['watergun', 'bubble'];
assert.deepEqual(aiChoose(ai, 1), { type: 'skill', slot: 0 });
doAction(ai, 1, { type: 'skill', slot: 0 }, []);
assert.deepEqual(aiChoose(ai, 1), { type: 'skill', slot: 1 });
const fleet = duel('fire1', 'water1');
fleet.pvp = false; fleet.sides[1].mods = { damage: 2, atk: 1, def: 1, crit: 0, energy: 0 };
volOf(fleet, 1).turnsIn = 2;
fleet.sides[1].team[1].form = 'sky_thunder_dragon';
fleet.sides[1].team[1].skills = ['zap'];
hit(fleet, 'watergun', 1);
assert.deepEqual(aiChoose(fleet, 1), { type: 'switch', to: 1 });
console.log('通過', forms.length, '種完全體的預設配招、連招、換人、AI 與雙方視角檢查');
