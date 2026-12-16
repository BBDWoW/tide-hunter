// 派遣出海檢查：欄位數、誰不能派、只能去去過的海、獎勵出發時就決定、時間到才能領、
// 提早召回什麼都沒有、巢滿換珍珠、派遣中不能分解。用法：npx tsx tools/sim/dispatch.ts
import assert from 'node:assert/strict';
import { cannotDispatch, claimDispatch, DISPATCH_EGG, dispatchRange, dispatchSlots, doneCount, recallDispatch, startDispatch, timeLeft } from '../../src/game/dispatch';
import { NEST_CAP } from '../../src/game/eggs';
import { dismantle, newBayMon, type Meta } from '../../src/game/meta';

const entries = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => entries.get(k) ?? null, setItem: (k: string, v: string) => entries.set(k, v), removeItem: (k: string) => entries.delete(k) } });

const H = 3_600_000, T0 = 1_800_000_000_000;
const fresh = (): Meta => {
  const bay = ['water1', 'gull1', 'fire2', 'jelly1'].map((f) => newBayMon(f));
  return { version: 1, pearls: 0, totalPearls: 0, upgrades: {}, recruits: [], bay, runs: 3, selected: bay[0].id };
};
const none = new Set<string>();

// 1. 欄位與限制
let m = fresh();
assert.equal(dispatchSlots(m), 1);
m.upgrades.bay = 1; assert.equal(dispatchSlots(m), 2);
m.upgrades.bay = 5; assert.equal(dispatchSlots(m), 3, '最多 3 格');
m.upgrades.bay = 0;
const [sel, b1, b2] = m.bay;
assert.ok(cannotDispatch(m, sel, none), '出航夥伴不能派');
assert.ok(cannotDispatch(m, b1, new Set([b1.id])), '冒險中的不能派');
assert.equal(startDispatch(m, b1, 'ice', 4, none, ['shallows'], T0), null, '沒去過的海不能去');
const d = startDispatch(m, b1, 'shallows', 4, none, ['shallows'], T0, () => 0.5)!;
assert.ok(d);
assert.equal(startDispatch(m, b2, 'shallows', 1, none, ['shallows'], T0), null, '欄位滿了');
assert.ok(cannotDispatch(m, b1, none), '同一隻不能派兩次');

// 2. 時間到才能領；分解不行
assert.equal(claimDispatch(m, d.id, T0 + 3 * H), null);
assert.equal(timeLeft(d, T0 + 3 * H), '1 小時');
assert.equal(timeLeft(d, T0 + 3.5 * H), '30 分');
assert.equal(doneCount(m, T0 + 3 * H), 0);
assert.equal(dismantle(m, b1.id), 0, '派遣中不能分解');
assert.ok(m.bay.some((b) => b.id === b1.id));
assert.equal(doneCount(m, T0 + 4 * H), 1);
const [lo, hi] = dispatchRange(b1, 'shallows', 4);
const r = claimDispatch(m, d.id, T0 + 4 * H)!;
assert.ok(r.pearls >= lo && r.pearls <= hi, `珍珠在範圍內（${r.pearls}）`);
assert.equal(m.pearls, r.pearls);
assert.equal(m.dispatch?.length, 0);
assert.equal(claimDispatch(m, d.id, T0 + 5 * H), null, '不能領兩次');

// 3. 提早召回：什麼都沒有
const d2 = startDispatch(m, b2, 'shallows', 8, none, ['shallows'], T0)!;
const pearls = m.pearls, bond = b2.bond;
assert.equal(recallDispatch(m, d2.id), true);
assert.equal(m.pearls, pearls); assert.equal(b2.bond, bond);
assert.equal(m.dispatch?.length, 0);

// 4. 8 小時：羈絆 +1、蛋（巢滿換珍珠）
m = fresh();
const egg = startDispatch(m, m.bay[1], 'lava', 8, none, ['shallows', 'lava'], T0, () => 0)!; // 擲到最小值：一定帶蛋
assert.equal(egg.egg, true); assert.equal(egg.bond, 1);
const r2 = claimDispatch(m, egg.id, T0 + 8 * H)!;
assert.equal(r2.egg, 'lava'); assert.equal(m.eggs?.length, 1); assert.equal(m.bay[1].bond, 1);
m.eggs = Array.from({ length: NEST_CAP }, () => m.eggs![0]);
const full = startDispatch(m, m.bay[1], 'lava', 8, none, ['lava'], T0, () => 0)!;
const r3 = claimDispatch(m, full.id, T0 + 8 * H)!;
assert.equal(r3.egg, null); assert.equal(r3.eggSold, true);
assert.equal(r3.pearls, full.pearls + 30);
assert.equal(DISPATCH_EGG[1], 0, '1 小時不會帶蛋');

// 5. 獎勵大小：一趟冒險約 90～150 顆；8 小時派遣不超過 50 顆
let max = 0;
for (const zone of ['shallows', 'core'] as const) for (const f of ['water1', 'fire3a']) { const b = newBayMon(f); b.bond = 30; max = Math.max(max, dispatchRange(b, zone, 8)[1]); }
assert.ok(max <= 50, `8 小時最多 ${max} 顆`);
console.log(`派遣出海檢查通過：8 小時最多 ${max} 顆珍珠，4 小時 ${dispatchRange(newBayMon('water1'), 'shallows', 4).join('～')} 顆`);
