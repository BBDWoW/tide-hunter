// 派遣出海檢查：一次最多三隻、誰不能派、海域隨機但只去去過的海、每隻專長的獎勵不同、
// 獎勵出發時就決定、時間到才能領、提早召回什麼都沒有、巢滿換珍珠、派遣中不能分解、舊存檔轉換。
// 用法：npx tsx tools/sim/dispatch.ts
import assert from 'node:assert/strict';
import { cannotDispatch, claimDispatch, currentDispatch, dispatchDone, dispatchEstimate, dispatchRange, isDispatched, recallDispatch, roleOf, startDispatch, timeLeft } from '../../src/game/dispatch';
import { NEST_CAP } from '../../src/game/eggs';
import { FORMS } from '../../src/data/creatures';
import { dismantle, newBayMon, type Meta } from '../../src/game/meta';

const entries = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => entries.get(k) ?? null, setItem: (k: string, v: string) => entries.set(k, v), removeItem: (k: string) => entries.delete(k) } });

const H = 3_600_000, T0 = 1_800_000_000_000;
const byElem = (e: string) => Object.values(FORMS).find((f) => f.elems[0] === e && f.stage === 1 && !f.secret)!.id;
const fresh = (): Meta => {
  const bay = ['water', 'water', 'grass', 'fire', 'elec', 'dark'].map((e) => newBayMon(byElem(e)));
  return { version: 1, pearls: 0, totalPearls: 0, upgrades: {}, recruits: [], bay, runs: 3, selected: bay[0].id };
};
const none = new Set<string>();
const ids = (m: Meta, ...i: number[]) => i.map((n) => m.bay[n].id);

// 1. 專長
let m = fresh();
assert.deepEqual(m.bay.map(roleOf), ['pearl', 'pearl', 'egg', 'guard', 'scout', 'treasure']);

// 2. 限制：出航夥伴、冒險中、最多三隻、一次一隊、沒去過的海
assert.ok(cannotDispatch(m, m.bay[0], none), '出航夥伴不能派');
assert.ok(cannotDispatch(m, m.bay[1], new Set([m.bay[1].id])), '冒險中的不能派');
assert.equal(startDispatch(m, ids(m, 0, 1), 4, none, ['shallows'], T0), null, '隊伍裡有出航夥伴');
assert.equal(startDispatch(m, ids(m, 1, 2, 3, 5), 4, none, ['shallows'], T0), null, '超過三隻');
assert.equal(startDispatch(m, [], 4, none, ['shallows'], T0), null, '至少一隻');
assert.equal(startDispatch(m, ids(m, 1), 4, none, [], T0), null, '沒有去過的海');
const d = startDispatch(m, ids(m, 1, 2, 3), 4, none, ['shallows', 'lava'], T0, () => 0.99)!;
assert.ok(d); assert.equal(d.members.length, 3); assert.equal(d.zone, 'lava', '海域從去過的海隨機');
assert.equal(d.end - d.start, 4 * H, '沒有帶路就是原本的時間');
assert.equal(startDispatch(m, ids(m, 5), 1, none, ['shallows'], T0), null, '一次只能派一隊');
assert.ok(isDispatched(m, m.bay[2].id)); assert.ok(cannotDispatch(m, m.bay[2], none));
assert.equal(d.members[2].bond, 1, '守夜 4 小時羈絆 +1');
assert.equal(d.members[0].bond, 0);

// 3. 時間到才能領；分解不行
assert.equal(claimDispatch(m, T0 + 3 * H), null);
assert.equal(timeLeft(d, T0 + 3 * H), '1 小時');
assert.equal(timeLeft(d, T0 + 3.5 * H), '30 分');
assert.equal(dispatchDone(m, T0 + 3 * H), false);
assert.equal(dismantle(m, m.bay[1].id), 0, '派遣中不能分解');
assert.equal(dispatchDone(m, T0 + 4 * H), true);
const ranges = d.members.map((x) => dispatchRange(m.bay.find((b) => b.id === x.bayId)!, 'lava', 4));
const bond3 = m.bay[3].bond;
const r = claimDispatch(m, T0 + 4 * H)!;
r.members.forEach((x, i) => assert.ok(x.pearls >= ranges[i][0] && x.pearls <= ranges[i][1] + (x.eggSold ? 30 : 0), `珍珠在範圍內（${x.pearls}）`));
assert.equal(m.pearls, r.pearls);
assert.equal(m.bay[3].bond, bond3 + 1);
assert.equal(currentDispatch(m), undefined);
assert.equal(claimDispatch(m, T0 + 5 * H), null, '不能領兩次');

// 4. 提早召回：什麼都沒有
startDispatch(m, ids(m, 1, 3), 8, none, ['shallows'], T0)!;
const pearls = m.pearls, bond = m.bay[3].bond;
assert.equal(recallDispatch(m), true);
assert.equal(m.pearls, pearls); assert.equal(m.bay[3].bond, bond);
assert.equal(currentDispatch(m), undefined);

// 5. 撈珍珠比較多、帶路提早回來、找潮汐卵 1 小時也可能帶蛋、尋寶大寶藏、巢滿換珍珠
m = fresh();
const [water, grass] = [m.bay[1], m.bay[2]];
assert.ok(dispatchRange(water, 'shallows', 8)[0] > dispatchRange(grass, 'shallows', 8)[1] * 0.9, '撈珍珠帶得比較多');
assert.ok(dispatchEstimate(grass, 1, ['shallows']).egg > 0); assert.equal(dispatchEstimate(water, 1, ['shallows']).egg, 0);
const s = startDispatch(m, ids(m, 4, 5, 2), 1, none, ['shallows'], T0, () => 0)!; // 擲到最小值：帶蛋、挖到寶
assert.equal(s.end - s.start, 0.85 * H, '帶路提早 15%');
assert.ok(s.members[1].jackpot); assert.equal(s.members[1].pearls, dispatchRange(m.bay[5], 'shallows', 1)[0] * 3);
assert.ok(s.members[2].egg); assert.ok(!s.members[0].egg, '其他專長 1 小時不會帶蛋');
const r2 = claimDispatch(m, T0 + H)!;
assert.equal(r2.eggs, 1); assert.equal(m.eggs?.length, 1);
m.eggs = Array.from({ length: NEST_CAP }, () => m.eggs![0]);
const full = startDispatch(m, ids(m, 2), 8, none, ['lava'], T0, () => 0)!;
const r3 = claimDispatch(m, T0 + 8 * H)!;
assert.equal(r3.eggs, 0); assert.equal(r3.eggSold, 1);
assert.equal(r3.pearls, full.members[0].pearls + 30);

// 6. 舊存檔（陣列）轉成一隊
m = fresh();
(m as unknown as { dispatch: unknown }).dispatch = [{ id: 'x', bayId: m.bay[1].id, zone: 'ice', hours: 4, start: T0, end: T0 + 4 * H, pearls: 17, egg: false, bond: 0 }];
assert.equal(dismantle(m, m.bay[1].id), 0, '舊格式也不能分解');
assert.equal(currentDispatch(m)?.members[0].pearls, 17);
assert.equal(claimDispatch(m, T0 + 4 * H)?.pearls, 17);

// 7. 獎勵大小：三隻 8 小時（不算大寶藏）不超過 170 顆
let max = 0;
for (const zone of ['shallows', 'core'] as const) for (const e of ['water', 'ice', 'fire', 'dark']) { const b = newBayMon(Object.values(FORMS).find((f) => f.elems[0] === e && f.stage === 3)!.id); b.bond = 30; max = Math.max(max, dispatchRange(b, zone, 8)[1]); }
assert.ok(max * 3 <= 170, `三隻 8 小時最多 ${max * 3} 顆`);
console.log(`派遣出海檢查通過：一隻 8 小時最多 ${max} 顆珍珠，三隻最多 ${max * 3} 顆`);
