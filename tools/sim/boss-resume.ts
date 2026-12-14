import assert from 'node:assert/strict';
import { makeMon } from '../../src/game/creature';
import { enterZone, loadRun, newRun, saveRun, ZONES, type RunState } from '../../src/game/run';

let raw = '';
Object.defineProperty(globalThis, 'localStorage', { value: {
  getItem: (key: string) => key === 'tidehunter.run.v4' ? raw : null,
  setItem: (_: string, value: string) => { raw = value; },
}});
function resume(run: RunState) {
  assert(saveRun(run));
  const restored = loadRun()!;
  assert(restored);
  return restored;
}
for (const [zone, z] of Object.entries(ZONES)) {
  const r = newRun(makeMon('fire1', 9));
  r.zone = zone as RunState['zone'];
  r.station = r.route.length - 1;
  r.event = { id: '', encounter: { mon: makeMon(z.boss, 12), rarity: 'SSR' } };
  assert.equal(resume(r).event?.encounter?.mon.form, z.boss);
  const after = { bossWin: z.boss };
  assert.deepEqual(resume({ ...r, after }).after, after);
  const won = z.special ? { ...r, guardianWin: r.zone } : { ...r, pendingZone: true };
  const fixed = resume(won);
  assert.deepEqual(fixed, JSON.parse(JSON.stringify({ ...won, event: undefined })));
  assert.equal(resume(fixed).event, undefined);
  enterZone(r, zone === 'ice' ? 'lava' : 'ice');
  assert.equal(resume(r).event, undefined);
  r.event = { id: '', encounter: { mon: makeMon('fire1', 5), rarity: 'N' } };
  assert.equal(resume(r).event?.encounter?.mon.form, 'fire1');
}
console.log('✓ 霸主、守護者與跨海域舊檔續玩');
