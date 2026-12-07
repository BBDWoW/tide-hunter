import assert from 'node:assert/strict';
import { evolve, evolutionMoves, makeMon, type Mon } from '../../src/game/creature';
import { hatchEgg, newEgg } from '../../src/game/eggs';
import { bayCap, newBayMon, type Meta } from '../../src/game/meta';

const ready = { ...newEgg('shallows'), left: 0, warm: 2 };
const waiting = newEgg('ice');
const meta: Meta = { version: 1, pearls: 300, totalPearls: 300, upgrades: {}, recruits: [],
  runs: 3, bay: Array.from({ length: 11 }, () => newBayMon('water1')), eggs: [ready, waiting] };

// 舊存檔曾經超額；降到上限仍須等一個空位，也不應消耗蛋或抽孵化結果。
const noRoll = () => { throw new Error('沒有空位時不應計算孵化結果'); };
for (const count of [bayCap(meta) + 1, bayCap(meta)]) {
  meta.bay.length = count;
  const before = structuredClone(meta);
  assert.equal(hatchEgg(meta, ready.id, noRoll), null);
  assert.deepEqual(meta, before);
}
meta.bay.pop();
assert.equal(hatchEgg(meta, waiting.id, noRoll), null);
const hatch = hatchEgg(meta, ready.id, () => .8);
assert(hatch?.ok);
assert.equal(meta.bay.length, bayCap(meta));
assert.equal(meta.bay.at(-1), hatch.mon);
assert(hatch.mon.legacy);
assert.deepEqual(meta.eggs, [waiting]);
assert.equal(hatchEgg(meta, ready.id, noRoll), null);

// 有空位的情況下仍會依原機率失敗，只有這顆蛋會消耗。
meta.bay.pop();
meta.eggs = [ready, waiting];
assert.deepEqual(hatchEgg(meta, ready.id, () => 0), { ok: false });
assert.equal(meta.bay.length, bayCap(meta) - 1);
assert.deepEqual(meta.eggs, [waiting]);

// 候選依學習等級排序，且不重問已裝備的招式或進化前已有的招式。
const evolveAndOffer = (m: Mon, to: string) => {
  const from = m.form;
  evolve(m, to);
  return evolutionMoves(m, from);
};
assert.deepEqual(evolveAndOffer(makeMon('dronegull', 30), 'battle_dronegull'), ['crash', 'datastorm']);
assert.deepEqual(evolveAndOffer(makeMon('dronegull', 24), 'battle_dronegull'), ['skyfall', 'featherblade']);
assert.deepEqual(evolveAndOffer(makeMon('drowned_bell', 30), 'drowned_bell_lord'), ['engulf', 'abyssveil']);
const gull = makeMon('dronegull', 30);
gull.skills.push('datastorm');
assert.deepEqual(evolveAndOffer(gull, 'battle_dronegull'), ['featherblade', 'crash']);
console.log('棲息灣容量、孵化重試與進化招式順序檢查通過');
