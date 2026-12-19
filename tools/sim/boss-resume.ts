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

// 舊版普森啦羅只補一次固定生命，保留已損失的 HP，不復活倒下的夥伴。
{
  const m = makeMon('pusen', 30, false, false, () => .5);
  assert.equal(m.hp, 312 + 100);
  const run = newRun(m);
  delete run.party[0].pusenHpUpdated;
  run.party[0].hp = 201;
  run.party.push({ ...run.party[0], uid: 'fainted', hp: 0 });
  const restored = resume(run);
  assert.equal(restored.party[0].hp, 301);
  assert.equal(restored.party[1].hp, 0);
  assert.equal(resume(restored).party[0].hp, 301);
  const fresh = newRun(makeMon('pusen', 5));
  fresh.party[0].hp = 20;
  assert.equal(resume(fresh).party[0].hp, 20);
}
