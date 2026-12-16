// 懸賞委託檢查：每天固定三張（簡單／中等／困難）、屬性委託在第一片海域做得到、結算累加進度、站數取最高、獎勵只能領一次、換日重來。用法：npx tsx tools/sim/bounty.ts
import assert from 'node:assert/strict';
import { FORMS } from '../../src/data/creatures';
import { makeMon } from '../../src/game/creature';
import { BOUNTY_BONUS, BOUNTY_REWARD, boardOf, bountiesFor, bountyClaimable, bountyElems, bountyText, claimBounty, progressWith, settleBounty, tallyCatch, tallyChest, tallyWin } from '../../src/game/bounty';
import type { Meta } from '../../src/game/meta';
import { newRun, ZONES } from '../../src/game/run';

// 1. 一年份的委託：三個難度各一張、同一天結果一樣、文字沒有缺漏、屬性委託做得到
assert.ok(bountyElems().length >= 2, '可指定的屬性太少');
const kinds = new Set<string>();
for (let d = 0; d < 366; d++) {
  const day = new Date(2026, 0, 1 + d), key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
  const list = bountiesFor(key);
  assert.deepEqual(list.map(b => b.tier), [0, 1, 2]);
  assert.deepEqual(list, bountiesFor(key));
  for (const b of list) {
    kinds.add(`${b.tier}:${b.kind}`);
    assert.ok(!bountyText(b).includes('undefined'), bountyText(b));
    if (b.kind === 'elem') assert.ok(ZONES.shallows.pool.some(id => FORMS[id].elems.includes(b.elem!) && ['N', 'B'].includes(FORMS[id].rarity)), `${b.elem} 在第一片海域抓不到`);
  }
}
assert.ok(kinds.size >= 10, `委託種類太少：${kinds.size}`);

// 2. 結算：數量累加、站數取最高、不超過目標
const day = '2026-12-16';
const list = bountiesFor(day);
const meta = { version: 1, pearls: 0, totalPearls: 0, upgrades: {}, recruits: [], bay: [], runs: 0 } as Meta;
const run = newRun(makeMon('fire1', 5));
for (let i = 0; i < 20; i++) { tallyCatch(run, makeMon('jelly1', 5)); tallyWin(run, { elite: true, boss: true }); tallyChest(run); }
for (const id of ZONES.shallows.pool) tallyCatch(run, { form: id });
run.station = 9;
const before = progressWith(meta, run, day);
settleBounty(meta, run, day);
assert.deepEqual(boardOf(meta, day).prog, before);
list.forEach((b, i) => assert.ok(boardOf(meta, day).prog[i] <= b.goal));

const small = newRun(makeMon('fire1', 5));
tallyCatch(small, makeMon('jelly1', 5));
const fresh = { ...meta, bounty: undefined } as Meta;
settleBounty(fresh, small, day); settleBounty(fresh, small, day);
list.forEach((b, i) => {
  const p = fresh.bounty!.prog[i];
  if (b.kind === 'catch') assert.equal(p, Math.min(b.goal, 2), '收服數要累加');
  if (b.kind === 'station') assert.equal(p, Math.min(b.goal, 1), '站數取最高，不累加');
});

// 3. 領取：完成才能領、只能領一次、三張都領完才有額外獎勵
const done = list.map((_, i) => boardOf(meta, day).prog[i] >= list[i].goal);
let total = 0;
list.forEach((b, i) => {
  const got = claimBounty(meta, i, day);
  assert.equal(got, done[i] ? BOUNTY_REWARD[b.tier] : 0);
  assert.equal(claimBounty(meta, i, day), 0, '同一張不能領兩次');
  total += got;
});
const bonus = claimBounty(meta, 3, day);
assert.equal(bonus, done.every(Boolean) ? BOUNTY_BONUS : 0);
assert.equal(claimBounty(meta, 3, day), 0);
assert.equal(meta.pearls, total + bonus);
assert.equal(bountyClaimable(meta, day), done.every(Boolean) ? 0 : bountyClaimable(meta, day));

// 4. 換日：進度歸零
assert.deepEqual(boardOf(meta, '2026-12-17').prog, [0, 0, 0]);
assert.deepEqual(boardOf(meta, '2026-12-17').claimed, [false, false, false]);
console.log(`✓ 懸賞委託：${kinds.size} 種委託、屬性 ${bountyElems().join('/')}，今天：${list.map(bountyText).join('；')}`);
