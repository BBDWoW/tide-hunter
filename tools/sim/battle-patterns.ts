import assert from 'node:assert/strict';
import { active, aiChoose, battleMaxHp, createBattle, effPower, effSpeed, resolveTurn, startFinal, volOf, type BattleState } from '../../src/game/battle';
import { battleCue, battleRole, weatherAt } from '../../src/game/battlePatterns';
import { makeMon } from '../../src/game/creature';
import { makeRng } from '../../src/game/rng';
import { SKILLS } from '../../src/data/skills';
import { recordFrame, saveMatch, type ReplayFrame } from '../../src/game/matchReport';
import { noteTurn } from '../../src/game/logbook';
import { newRun } from '../../src/game/run';
import type { Meta } from '../../src/game/meta';

function battle(id: string, boss = true, seed = 4) {
  const fixed = (form: string, lv: number) => makeMon(form, lv, false, false, () => .5);
  const mods = { atk: 1, def: 1, crit: 0, energy: 0, damage: 1.15 ** 3 };
  const side = { team: [fixed('fire1', 20), fixed('water1', 20)], name: '船長', mods: { ...mods, bn: {} as Record<string, number> } };
  return createBattle(makeRng(seed), side, { team: [fixed(id, 25)], name: '潮靈', boss, mods }, true);
}
const pass = { type: 'pass' } as const;
function strike(s: BattleState, id: string) {
  active(s, 0).skills = [id];
  volOf(s, 0).energy = 5;
  volOf(s, 0).lockOn = true;
  return resolveTurn(s, [{ type: 'skill', slot: 0 }, pass]);
}
const power = (s: BattleState, id: string) => effPower(s, 0, 1, SKILLS[id]);

const tide = battle('whale');
const fast = effSpeed(tide, 0);
assert.equal(power(tide, 'watergun'), 48);
resolveTurn(tide, [pass, pass]);
assert.ok(effSpeed(tide, 0) > fast);
const ice = battle('frostking');
assert.equal(power(ice, 'watergun'), 30);
strike(ice, 'moxu_eight_domains');
assert.equal(ice.broken, true);
assert.equal(power(ice, 'watergun'), 40);
const lava = battle('lavadragon');
lava.turn = 3;
volOf(lava, 0).shield = 200;
resolveTurn(lava, [pass, pass]);
assert.ok(volOf(lava, 0).shield < 200);
assert.equal(active(lava, 0).hp, battleMaxHp(lava, 0));
const scan = battle('mainframe_leviathan');
strike(scan, 'watergun');
assert.equal(power(scan, 'watergun'), 20);
strike(scan, 'harden');
assert.equal(power(scan, 'watergun'), 40);
const dive = battle('nether_whale');
assert.equal(power(dive, 'watergun'), 50);
dive.turn = 2;
assert.equal(power(dive, 'watergun'), 24);
const roots = battle('vine_antler_deer');
strike(roots, 'tackle');
assert.equal(roots.broken, true);
const shadow = battle('void_star_dragon');
const before = battleCue(shadow);
resolveTurn(shadow, [pass, pass]);
assert.notEqual(battleCue(shadow), before);
const core = battle('domain_realm_core');
assert.equal(power(core, 'watergun'), 48);
core.turn++;
assert.equal(power(core, 'watergun'), 32);
const final = battle('tide_moxu');
startFinal(final);
final.final!.phase = 3;
assert.equal(power(final, 'moxu_sun_glaive'), 65 * 1.15);
for (const [seed, weather] of ['rain', 'mist', 'stars'].entries()) {
  const wild = battle('water1', false, seed);
  assert.equal(weatherAt(wild), weather);
  wild.pvp = true;
  assert.equal(weatherAt(wild), undefined);
  assert.equal(battleCue(wild), undefined);
  wild.pvp = false;
  wild.turn = 4;
  assert.equal(weatherAt(wild), undefined);
}
const crew = battle('fire1', false);
crew.sides[1].team.push(makeMon('water1', 22));
volOf(crew, 1).turnsIn = 2;
crew.lastStrike = { uid: active(crew, 0).uid, skill: 'watergun' };
assert.deepEqual(aiChoose(crew, 1), { type: 'switch', to: 1 });
volOf(crew, 1).godHandNoSwitchTurn = crew.turn;
assert.equal(aiChoose(crew, 1).type, 'skill');
const cards = battle('whale');
cards.sides[0].mods!.bn = { x_follow: 1, x_refill: 1, x_ember: 1, x_riposte: 1 };
active(cards, 1).status = 'burn';
active(cards, 0).hp -= 20;
assert.ok(strike(cards, 'tackle').some(e => e.t === 'strike'));
assert.ok(!strike(cards, 'tackle').some(e => e.t === 'strike'));
const refill = battle('whale');
refill.sides[0].mods!.bn = { x_refill: 1 };
strike(refill, 'moxu_eight_domains');
assert.equal(volOf(refill, 0).energy, 5);
const counter = battle('whale');
counter.sides[0].mods!.bn = { x_riposte: 1 };
active(counter, 0).skills = ['counterscale'];
active(counter, 1).skills = ['tackle'];
volOf(counter, 1).lockOn = true;
const events = resolveTurn(counter, [{ type: 'skill', slot: 0 }, { type: 'skill', slot: 0 }]);
const hits = events.filter(e => e.t === 'dmg');
assert.equal(hits[1].amount, Math.floor(hits[0].amount * 0.8));
const ember = battle('whale');
ember.sides[0].mods!.bn = { x_ember: 1 };
active(ember, 1).status = 'burn';
active(ember, 0).hp -= 20;
assert.ok(strike(ember, 'moxu_eight_domains').some(e => e.t === 'heal' && e.side === 0 && e.amount > 0));
active(cards, 0).skills = ['counterscale'];
assert.equal(battleRole(active(cards, 0)), '反擊型');
console.log('八海域、決戰、天氣、換人、召喚與連線隔離通過');


const duel = battle('fire1', false);
duel.pvp = true;
duel.turn = 51;
const run = newRun(active(duel, 0));
const frames: ReplayFrame[] = [];
const drain = resolveTurn(duel, [pass, pass]);
recordFrame(frames, duel, drain, 51, false);
assert.equal(frames[0].dealt, 0);
assert.ok(frames[0].damage.every(n => n > 0));
noteTurn(run, drain, 0);
assert.equal(run.book!.best, 0);
recordFrame(frames, duel, [{ t: 'faint', side: 1 }], 52, true);
assert.equal(frames.length, 1);
assert.equal(frames[0].knockout, true);
const heal = resolveTurn(duel, [{ type: 'item', item: 'potion', target: 0 }, pass]);
recordFrame(frames, duel, heal, 52, false);
assert.equal(frames[1].healing[0], heal.find(e => e.t === 'heal')!.amount);
const meta = {} as Meta;
saveMatch(meta, frames, true, 'win');
assert.equal(meta.matchStats!.turns, 52);
assert.equal(meta.season!.points, 1020);
console.log('實際輸出、強制上場、藥膏、賽季統計通過');

// 復活前要通知戰鬥畫面移除兩個異常，否則第二層特效會留在角色身上。
const feather = battle('water3a', false);
feather.sides[0].mods!.bn!.L_phoenix = 1;
Object.assign(active(feather, 0), { hp: 1, status: 'burn', status2: 'poison' });
const revival = resolveTurn(feather, [pass, pass]);
const restored = revival.findIndex(e => e.t === 'heal' && e.side === 0);
assert.ok(restored > 0);
for (const key of ['status', 'status2'] as const) {
  assert.ok(revival.slice(0, restored).some(e => e.t === key && e.side === 0 && e.status === null));
}

// 高潮位遇到雙重異常可在攻擊回合改用淨化，但仍須遵守封鎖與能量。
const afflicted = battle('water1');
afflicted.turn=4;
const sick = active(afflicted,1);
sick.skills=['tackle','purify'];
sick.status='burn'; sick.status2='blind';
volOf(afflicted,1).energy=1;
assert.deepEqual(aiChoose(afflicted,1),{type:'skill',slot:1});
volOf(afflicted,1).sealed={slot:1,until:5};
assert.deepEqual(aiChoose(afflicted,1),{type:'skill',slot:0});
volOf(afflicted,1).energy=0;
delete volOf(afflicted,1).sealed;
assert.deepEqual(aiChoose(afflicted,1),{type:'skill',slot:0});
delete volOf(crew,1).godHandNoSwitchTurn;
crew.sides[1].team[1].hp=1;
assert.equal(aiChoose(crew,1).type,'skill');
