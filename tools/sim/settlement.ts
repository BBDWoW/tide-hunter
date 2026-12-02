import assert from 'node:assert/strict';
import { makeMon } from '../../src/game/creature';
import { loadMeta, newBayMon, saveMeta } from '../../src/game/meta';
import { loadDex, loadRun, newRun, saveRun } from '../../src/game/run';
import { completeSettlement, settlementPearls } from '../../src/game/settlement';

const entries = new Map<string, string>();
let fail: string | undefined;
let failRemove = false;
Object.defineProperty(globalThis, 'localStorage', { value: {
  getItem: (key: string) => entries.get(key) ?? null,
  setItem: (key: string, value: string) => {
    if (fail === key) throw new Error('模擬寫入失敗');
    entries.set(key, value);
  },
  removeItem: (key: string) => {
    if (failRemove) throw new Error('模擬清理失敗');
    entries.delete(key);
  },
}});

const meta = loadMeta();
const existing = newBayMon('fire1');
meta.bay = [existing];
meta.eggs = [{id: 'older', zone: 'ice', left: 2, total: 2, warm: 0}];
saveMeta(meta);
const run = newRun(makeMon('fire1', 9));
run.party[0].bayId = existing.id;
const keeper = makeMon('jelly1', 8);
const released = makeMon('grass1', 8);
run.party.push(keeper, released);
run.eggs = ['shallows'];
run.settlement = { id: 'regular', win: true, kept: [{uid: keeper.uid}] };
const pearls = settlementPearls(run, meta);
assert(saveRun(run));
assert.equal(loadMeta().runs, 0);

fail = 'tidehunter.meta.v1';
assert.equal(await completeSettlement('regular'), false);
assert.equal(loadMeta().runs, 0);
assert.equal(loadDex().clears, 0);
fail = 'tidehunter.dex.v1';
assert.equal(await completeSettlement('regular'), false);
assert.equal(loadMeta().runs, 1);
assert.equal(loadMeta().bay.length, 2);
assert.equal(loadMeta().bay[0].bond, 1);
assert.equal(loadMeta().eggs?.[0].left, 1);
assert.equal(loadMeta().eggs?.length, 2);
assert.equal(loadMeta().pearls, pearls + 5);
assert.equal(loadRun()?.settlement?.submitted, true);

fail = undefined;
failRemove = true;
assert.equal(await completeSettlement('regular'), false);
assert.equal(loadDex().clears, 1);
failRemove = false;
assert.equal(await completeSettlement('regular'), true);
assert.equal(await completeSettlement('regular'), false);
assert.equal(loadRun(), null);
assert.equal(loadMeta().runs, 1);
assert.equal(loadDex().clears, 1);
assert.equal(loadMeta().pearls, pearls + 5);

for (const [i, day] of ['2026-11-28', '2026-11-28'].entries()) {
  const daily = newRun(makeMon('water1', 5), undefined, { daily: day });
  daily.station = i + 2;
  daily.settlement = { id: `daily-${i}`, win: true, kept: [] };
  daily.finale = i === 0 ? 'lost' : 'won';
  const prior = loadMeta();
  assert.equal(settlementPearls(daily, prior) === 0, i === 1);
  saveRun(daily);
  assert.equal(await completeSettlement(`daily-${i}`), true);
  assert.equal(loadMeta().bay.length, prior.bay.length);
  assert.equal(loadMeta().pearls, prior.pearls + settlementPearls(daily, prior));
  assert.equal(loadMeta().daily?.best, i + 3);
  assert.equal(loadMeta().daily?.win, true);
  assert.equal(loadMeta().daily?.finalWon, i === 1);
}
console.log('回港結算：珍珠、蛋、羈絆、保留與放生夥伴、每日獎勵，以及三種儲存失敗重試均通過');

// ★5 打倒統領者：記錄遊玩時間（排行榜用）；只留最快的；每日挑戰、輸給統領者、★4 都不算
{
  const settleWith = async (id: string, patch: Partial<ReturnType<typeof newRun>>) => {
    const r = newRun(makeMon('fire1', 9));
    Object.assign(r, { star: 5, finale: 'won', ...patch, settlement: { id, win: true, kept: [] } });
    r.playDone = true; // 時間已經固定（實際遊戲裡打倒統領者時就固定了）
    assert(saveRun(r));
    assert.equal(await completeSettlement(id), true);
    return loadMeta().best5?.ms;
  };
  assert.equal(await settleWith('t1', { playMs: 50 * 60_000 }), 50 * 60_000);
  assert.equal(await settleWith('t2', { playMs: 70 * 60_000 }), 50 * 60_000, '比較慢不會蓋掉');
  assert.equal(await settleWith('t3', { playMs: 40 * 60_000, star: 4 }), 50 * 60_000, '★4 不算');
  assert.equal(await settleWith('t4', { playMs: 30 * 60_000, finale: 'lost' }), 50 * 60_000, '輸給統領者不算');
  assert.equal(await settleWith('t5', { playMs: 20 * 60_000, timed: false }), 50 * 60_000, '舊版開始、沒有計時的冒險不算');
  assert.equal(await settleWith('t6', { playMs: 45 * 60_000 }), 45 * 60_000, '更快就更新');
  console.log('★5 通關時間紀錄通過');
}
