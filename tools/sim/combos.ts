import assert from 'node:assert/strict';
import { FORMS } from '../../src/data/creatures';
import { SKILLS } from '../../src/data/skills';
import { active, calcDamage, aiChoose, createBattle, doAction, effPower, endOfTurn, previewCombo, resolveTurn, volOf, type BEvent, type BattleState } from '../../src/game/battle';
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
assert.ok(flipEvents(ev).some(e => e.t === 'use' && e.side === 1 && e.cue === 'conduct'));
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

// 連鎖預覽不得消耗狀態或亂數；命中才結算，雙狀態只移除消耗的那一個。
for (const [status,id,power] of [['poison','ember',56],['freeze','rockslide',120],['blind','darkbite',54]] as const){
  const s=duel('water1'), target=active(s,1);
  target.status='para'; target.status2=status;
  const before=JSON.stringify(s);
  assert.equal(effPower(s,0,1,SKILLS[id]),power);
  assert.equal(JSON.stringify(s),before);
  assert.equal(effPower(flipState(s),1,0,SKILLS[id]),power);
  volOf(s,1).evade=1;
  hit(s,id); assert.equal(target.status2,status);
  hit(s,id); assert.equal(target.status,'para');
  assert.equal(target.status2,status==='blind'?'blind':null);
}
const night=duel('water1');
night.field={id:'aurora',turns:3};
assert.equal(effPower(night,0,1,SKILLS.darkbite),54);
active(night,1).status='blind';
assert.equal(effPower(night,0,1,SKILLS.darkbite),54);
const frost=duel('water1');
hit(frost,'watergun');assert.equal(previewCombo(frost,0,SKILLS.icebeam)?.reaction,'chill');
hit(frost,'icebeam');assert.equal(volOf(frost,1).wetUntil,undefined);
const immune=duel('water1','frostking');
volOf(immune,1).wetUntil=3;hit(immune,'icebeam');
assert.equal(active(immune,1).status,null);assert.equal(volOf(immune,1).wetUntil,3);
const fire=duel('cinder_phoenix','water1');
active(fire,1).status='burn';active(fire,1).statusTurns=1;
const wind=hit(fire,'aircutter');
assert.equal(wind.filter(e=>e.t==='msg'&&e.text.includes('火勢蔓延')).length,1);
assert.equal(fire.sides[1].team[1].status,'burn');
assert.equal(fire.sides[1].team[1].statusTurns,2);
volOf(fire,0).energy=0;endOfTurn(fire,[]);assert.equal(volOf(fire,0).energy,2);
const rock=duel('water1','chubby2');
const slam=()=>{rock.rng=makeRng(88);return calcDamage(rock,0,1,SKILLS.tackle).dmg};
const full=slam(); active(rock,1).hp=300;
assert.ok(slam()<full);
rock.nulled=[active(rock,1).uid];assert.equal(slam(),full);
const omen=duel('oracle');
hit(omen,'harden');hit(omen,'tackle',1);
assert.equal(volOf(omen,0).omenMarks?.length,2);
omen.turn++;hit(omen,'harden');hit(omen,'tackle',1);
assert.equal(volOf(omen,0).omenMarks?.length,3);
const kindle = duel('cinder_phoenix');
active(kindle,1).status='burn'; active(kindle,1).statusTurns=4;
const kv = volOf(kindle,0);
kv.energy=4; endOfTurn(kindle,[]); assert.equal(kv.shield,150);
endOfTurn(kindle,[]); assert.equal(kv.shield,150);
kv.shield=500; endOfTurn(kindle,[]); assert.equal(kv.shield,500);
kv.shield=0; kindle.nulled=[active(kindle,0).uid]; endOfTurn(kindle,[]); assert.equal(kv.shield,0);
let follow=0;
for(let seed=1;seed<=100;seed++){
  const s=duel('sky_thunder_dragon');
  s.rng=makeRng(seed);s.field={id:'storm',turns:4};
  assert.equal(previewCombo(s,0,SKILLS.zap)?.follow,.25);
  if(hit(s,'zap').some(e=>e.t==='strike'))follow++;
  volOf(s,0).chain={hits:2,marks:2};
  assert.equal(previewCombo(s,0,SKILLS.zap)?.follow,.35);
  assert.equal(hit(s,'zap').filter(e=>e.t==='strike').length,1);
}
assert.equal(follow,100);
const quiet=duel('sky_thunder_dragon');
assert(!previewCombo(quiet,0,SKILLS.zap)?.follow);
quiet.field={id:'storm',turns:4};quiet.nulled=[active(quiet,0).uid];
assert(!previewCombo(quiet,0,SKILLS.zap)?.follow);
console.log('六組元素反應、四項被動、雙異常、落空與追擊上限通過');
