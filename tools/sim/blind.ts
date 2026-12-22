// 致盲：命中率減半、沒打空的那一擊傷害 ×1.3；必中招式兩邊都不算；換下場時兩個異常欄都會解除。用法：npx tsx tools/sim/blind.ts
import assert from 'node:assert/strict';
import { active, createBattle, doAction, hitChance, switchIn, volOf, type BEvent } from '../../src/game/battle';
import { makeMon } from '../../src/game/creature';
import { SKILLS } from '../../src/data/skills';
import { makeRng } from '../../src/game/rng';
import { englishTranslator } from '../../src/i18n/translate';
import en from '../../src/i18n/en.json';

const mon = (id: string, skill: string) => ({ ...makeMon(id, 30, false, false, () => .5), skills: [skill], hpFixed: 1e6, hp: 1e6 });
function hit(skill: string, blind: 'status' | 'status2' | null, seed: number, lock = false) {
  const s = createBattle(makeRng(seed), { team: [mon('thunderfang', skill)], name: '甲' }, { team: [mon('chubby2', 'zap')], name: '乙' }, false);
  s.pvp = true;
  const me = active(s, 0), ev: BEvent[] = [];
  if (blind === 'status') { me.status = 'blind'; me.statusTurns = 3; }
  if (blind === 'status2') { me.status = 'bleed'; me.statusTurns = 3; me.status2 = 'blind'; me.status2Turns = 3; }
  volOf(s, 0).energy = 5;
  volOf(s, 0).lockOn = lock;
  const before = active(s, 1).hp;
  doAction(s, 0, { type: 'skill', slot: 0 }, ev);
  return { missed: ev.some((e) => e.t === 'miss'), dodged: ev.some((e) => e.t === 'dodge'), dmg: before - active(s, 1).hp };
}

for (const slot of ['status', 'status2'] as const) {
  const s = createBattle(makeRng(1), { team: [mon('chubby2', 'flash'), mon('chubby2', 'zap')], name: '甲' }, { team: [mon('chubby2', 'zap')], name: '乙' }, false);
  const m = active(s, 0), base = hitChance(s, 0, SKILLS.flash);
  m[slot] = 'blind';
  assert.equal(hitChance(s, 0, SKILLS.flash), base / 2);
  switchIn(s, 0, 1, []);
  assert.equal(m[slot], null, '換下場要解除致盲');
}

const N = 4000, avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const run = (blind: 'status' | 'status2' | null, lock = false) => {
  const all = Array.from({ length: N }, (_, i) => hit('zap', blind, i * 17 + 5, lock));
  return { miss: all.filter((x) => x.missed).length / N, dmg: avg(all.filter((x) => !x.missed && !x.dodged).map((x) => x.dmg)) };
};
const clear = run(null), blind = run('status'), second = run('status2');
assert.equal(clear.miss, 0);
for (const b of [blind, second]) {
  assert(Math.abs(b.miss - .5) < .03, `落空率 ${b.miss}`);
  assert(Math.abs(b.dmg / clear.dmg - 1.3) < .04, `傷害倍率 ${b.dmg / clear.dmg}`);
}
const sure = run(null, true), sureBlind = run('status', true);
assert.equal(sureBlind.miss, 0);
assert(Math.abs(sureBlind.dmg / sure.dmg - 1) < .02, '必中招式不加傷害');

const t = englishTranslator(en as Record<string, string>);
assert(!/\p{Script=Han}/u.test(t(SKILLS.flash.desc)));
console.log(`✓ 致盲：落空 ${(blind.miss * 100).toFixed(1)}%，命中傷害 ×${(blind.dmg / clear.dmg).toFixed(2)}，必中不受影響，換人解除`);
