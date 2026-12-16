// 體型檢查：分布（大多 0.8～1.2、少數巨大）、長度、圖鑑只記最大的、棲息灣帶回去保留、
// 伺服器「最大漁獲」只算一般夥伴、竄改的數值不收、只會變大。用法：npx tsx tools/sim/size.ts
import assert from 'node:assert/strict';
import { FORMS } from '../../src/data/creatures';
import { memoryBoardStore, statsFromSave, updateBoard, viewBoard } from '../../server/board';
import { makeMon } from '../../src/game/creature';
import { ghostUsable } from '../../src/game/ghost';
import { addBayMon, monFromBay, newBayMon, type Meta } from '../../src/game/meta';
import { baseCm, biggestCatch, recordSize, rollSize, sizeCm, sizeLabel, sizeTier, SIZE_MAX, SIZE_MIN, validSize } from '../../src/game/size';

const entries = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => entries.get(k) ?? null, setItem: (k: string, v: string) => entries.set(k, v), removeItem: (k: string) => entries.delete(k) } });

// 1. 分布
let seed = 7;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const N = 20000, sizes = Array.from({ length: N }, () => rollSize(rand));
assert.ok(sizes.every(validSize), '體型都在範圍內');
const share = (lo: number, hi = 9) => sizes.filter(s => s >= lo && s < hi).length / N;
const giant = share(1.2), king = share(1.35), small = share(0, 0.88);
assert.ok(giant > 0.03 && giant < 0.08, `巨大以上約 5%（${giant}）`);
assert.ok(king > 0.005 && king < 0.03, `王者級很少見（${king}）`);
assert.ok(small > 0.05 && small < 0.3, `小型不少見（${small}）`);
assert.equal(Math.min(...sizes) >= SIZE_MIN && Math.max(...sizes) <= SIZE_MAX, true);
assert.equal(sizeTier(1.0), null);
assert.equal(sizeTier(1.4)?.name, '王者級');

// 2. 長度：有設定身高的用身高；越後面的階段越大
assert.equal(baseCm('water1'), 30);
assert.equal(sizeCm('water1', 1.2), 36);
assert.equal(sizeLabel('water1', 1.2), '36 公分（巨大）');
for (const f of Object.values(FORMS)) assert.ok(baseCm(f.id) > 0, f.id);
assert.ok(baseCm('fire3a') > baseCm('fire2') && baseCm('fire2') > baseCm('fire1'), '進化後變大');

// 3. 圖鑑紀錄只會變大，亂來的不收
const rec: Record<string, number> = {};
assert.equal(recordSize(rec, 'water1', 1.1), true);
assert.equal(recordSize(rec, 'water1', 1.05), false);
assert.equal(recordSize(rec, 'water1', 1.3), true);
assert.equal(recordSize(rec, 'water1', 9), false);
assert.equal(recordSize(rec, 'nope', 1.2), false);
assert.equal(recordSize(rec, 'water1', undefined), false);
assert.deepEqual(rec, { water1: 1.3 });

// 4. 棲息灣：新夥伴有體型、帶出海與帶回來都保留
entries.set('tidehunter.meta.v1', JSON.stringify({ version: 1, pearls: 0, totalPearls: 0, upgrades: {}, recruits: [], bay: [], runs: 0 }));
const b = newBayMon('gull1');
assert.ok(validSize(b.size));
assert.equal(monFromBay(b).size, b.size);
const caught = makeMon('jelly1', 5); caught.size = 1.42;
const m = { bay: [] } as unknown as Meta;
assert.equal(addBayMon(m, caught).size, 1.42);

// 5. 伺服器：只算一般夥伴、只收合法數值、只會變大
assert.deepEqual(biggestCatch({ water1: 1.2, tide_moxu: 1.5, godhand_companion: 1.5, whale: 1.5, gull1: 1.31, fire1: 77, x: 'a' }, ghostUsable), { form: 'gull1', size: 1.31 });
assert.equal(biggestCatch(null, ghostUsable), null);
const save = (sizes: object, name = '小明') => ({ 'tidehunter.meta.v1': JSON.stringify({ version: 1 }), 'tidehunter.dex.v1': JSON.stringify({ seen: [], caught: ['water1'], sizes }), 'tidehunter.pvp.name': name });
const store = memoryBoardStore();
await updateBoard(store, 'a', statsFromSave(save({ water1: 1.25 }))!);
await updateBoard(store, 'b', statsFromSave(save({ jelly1: 1.4, tide_moxu: 1.5 }, '阿花'))!);
await updateBoard(store, 'c', statsFromSave(save({}, '小華'))!);
await updateBoard(store, 'a', statsFromSave(save({ water1: 1.1 }))!); // 變小不會覆蓋
let v = await viewBoard(store, 'a');
assert.deepEqual(v.big, [{ rank: 1, name: '阿花', value: 140, form: 'jelly1' }, { rank: 2, name: '小明', value: 125, form: 'water1' }]);
assert.equal(v.me?.big, 2);
assert.deepEqual(v.me?.bigSize, { form: 'water1', size: 1.25 });
await updateBoard(store, 'a', statsFromSave(save({ water1: 1.25, gull1: 1.45 }))!);
v = await viewBoard(store, 'a');
assert.equal(v.big?.[0].name, '小明');
assert.equal(v.me?.big, 1);
assert.ok(!JSON.stringify(v).includes('tide_moxu'), '隱藏角色不會出現在排行榜');

console.log(`體型檢查通過：巨大以上 ${(giant * 100).toFixed(1)}%、王者級 ${(king * 100).toFixed(1)}%、小型 ${(small * 100).toFixed(1)}%`);
