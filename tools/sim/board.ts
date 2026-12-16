// 排行榜：從存檔算成績、排序、同分先達成的在前、只會變快、假資料過濾、自己的名次；遊玩時間的計時。用法：npx tsx tools/sim/board.ts
import assert from 'node:assert/strict';
import { MIN_CLEAR_MS, memoryBoardStore, statsFromSave, updateBoard, viewBoard } from '../../server/board';
import { formatPlay } from '../../src/game/playtime';

const save = (name: string, caught: string[], ms?: number) => ({
  'tidehunter.pvp.name': name,
  'tidehunter.dex.v1': JSON.stringify({ caught }),
  'tidehunter.meta.v1': JSON.stringify({ version: 1, pearls: 0, ...(ms ? { best5: { ms, at: 1 } } : {}) }),
});
const min = 60_000;

// 從存檔讀成績
assert.deepEqual(statsFromSave(save('小明', ['a', 'b', 'b'], 40 * min)), { name: '小明', ms: 40 * min, dex: 2, big: null }, '圖鑑重複的不重算');
assert.equal(statsFromSave(save('快', ['a'], 30_000))!.ms, null, `少於 ${MIN_CLEAR_MS / min} 分鐘的通關一定是改過存檔，不列入`);
assert.equal(statsFromSave(save('', ['a']))!.name, '無名的獵手');
assert.equal(statsFromSave(save('a‮b', ['a']))!.name, 'ab', '方向控制字元要去掉');
assert.equal(statsFromSave({ 'tidehunter.meta.v1': '{壞掉' }), null);

const store = memoryBoardStore();
let now = 1000;
await updateBoard(store, 'acct-a', statsFromSave(save('阿明', ['a', 'b', 'c'], 50 * min))!, now++);
await updateBoard(store, 'acct-b', statsFromSave(save('小華', ['a', 'b', 'c'], 45 * min))!, now++);
await updateBoard(store, 'acct-c', statsFromSave(save('阿珍', ['a', 'b', 'c', 'd']))!, now++);
let v = await viewBoard(store, 'acct-a');
assert.deepEqual(v.time.map((e) => e.name), ['小華', '阿明'], '時間短的在前，沒有通關的不在時間榜');
assert.deepEqual(v.dex.map((e) => [e.name, e.value]), [['阿珍', 4], ['阿明', 3], ['小華', 3]], '同樣 3 種：先達成的阿明在前');
assert.deepEqual(v.me, { time: 2, dex: 2, ms: 50 * min, dexCount: 3, big: null, bigSize: null });
assert(!JSON.stringify(v).includes('acct-'), '排行榜不能露出帳號');

// 時間只會變快；改名字會跟著更新；圖鑑數沒變時「達成時間」不變
await updateBoard(store, 'acct-a', statsFromSave(save('明哥', ['a', 'b', 'c'], 60 * min))!, now++);
v = await viewBoard(store);
assert.equal(v.time.find((e) => e.name === '明哥')!.value, 50 * min, '比較慢的紀錄不會蓋掉最快的');
assert.equal(v.dex[1].name, '明哥', '名字更新了，而且還是排在小華前面');
assert.equal(v.me, undefined, '沒登入就沒有自己的名次');
await updateBoard(store, 'acct-a', statsFromSave(save('明哥', ['a', 'b', 'c'], 30 * min))!, now++);
assert.equal((await viewBoard(store)).time[0].name, '明哥', '變快了就上去');

// 舊版用帳號前 12 字當暱稱，已有成績也要立刻遮蔽。
const legacy = memoryBoardStore();
const owner = 'privatelogin1234';
await legacy.put(`r:${owner}`, { owner, name: 'PrivateLogin', dex: 1, dexAt: 1, ms: 30 * min, msAt: 1 });
let legacyView = await viewBoard(legacy, owner);
assert.equal(legacyView.dex[0].name, '無名的獵手');
assert.equal(legacyView.time[0].name, '無名的獵手');
assert.equal(legacyView.me?.time, 1);
await updateBoard(legacy, owner, statsFromSave(save('PrivateLogin', ['a']))!, now++);
assert.equal((await legacy.get<{ name: string }>(`r:${owner}`))?.name, '無名的獵手');
await updateBoard(legacy, owner, statsFromSave(save('海風', ['a']))!, now++);
legacyView = await viewBoard(legacy);
assert.equal(legacyView.dex[0].name, '海風');
assert.equal(legacyView.time[0].value, 30 * min);

assert.equal(formatPlay(65_000), '1:05');
assert.equal(formatPlay(3_725_000), '1:02:05');
console.log('排行榜檢查全部通過');
