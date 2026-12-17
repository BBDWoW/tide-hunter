// 會移動的天氣檢查：位置每站都會移動、重新整理不變、暴風雨一定留一條路、第一站與霸主不受影響、
// 特殊區域沒有天氣、濃霧裡稀有的潮靈變多。用法：npx tsx tools/sim/weather.ts
import assert from 'node:assert/strict';
import { FORMS } from '../../src/data/creatures';
import { makeMon } from '../../src/game/creature';
import { newRun, rollEncounter, enterSpecial, type RunState } from '../../src/game/run';
import { frontsAt, isBlocked, weatherOf } from '../../src/game/weather';

let runs = 0, storms = 0, fogs = 0, withWx = 0;
for (let seed = 1; seed <= 400; seed++) {
  const run = newRun(makeMon('fire1', 5));
  run.seed = seed * 7919;
  const f0 = frontsAt(run, 2), f1 = frontsAt(run, 3);
  assert.deepEqual(f0, frontsAt(run, 2), '同一站位置固定');
  f0.forEach((f, i) => { assert.ok(f1[i].x > f.x, '往前飄'); assert.equal(f.nx, f1[i].x); assert.equal(f.ny, f1[i].y); assert.ok(f.y >= 30 && f.y <= 90); });
  runs++; if (f0.length) withWx++;
  for (let s = 0; s < run.route.length; s++) {
    run.station = s;
    const w = run.route[s].map((_, j) => weatherOf(run, s, j));
    if (s === 0 || s === run.route.length - 1) assert.ok(w.every((x) => x === null), '第一站與霸主不受影響');
    assert.ok(w.some((x) => x !== 'storm'), `第 ${s} 站至少留一條路`);
    assert.deepEqual(run.route[s].map((_, j) => isBlocked(run, j)), w.map((x) => x === 'storm'));
    storms += w.filter((x) => x === 'storm').length; fogs += w.filter((x) => x === 'fog').length;
  }
}
assert.ok(withWx / runs > 0.85, `大部分航線有天氣（${withWx}/${runs}）`);
assert.ok(storms / runs > 0.5 && fogs / runs > 0.5, `每趟平均擋路 ${(storms / runs).toFixed(2)}、濃霧 ${(fogs / runs).toFixed(2)}`);

// 特殊區域沒有天氣
const sp = newRun(makeMon('fire1', 5)); sp.station = 4; enterSpecial(sp, 'forest');
assert.equal(frontsAt(sp, 0).length, 0);

// 濃霧：暗、靈屬性變多（找一個濃霧釣點來比較）
function fogSpot(): RunState {
  for (let seed = 1; seed < 5000; seed++) {
    const run = newRun(makeMon('fire1', 12)); run.seed = seed;
    for (let s = 1; s < run.route.length - 1; s++) { run.station = s; const j = run.route[s].findIndex((_, k) => weatherOf(run, s, k) === 'fog'); if (j >= 0) { run.picked = j; run.route[s][j] = { kind: 'fish', spot: 'shallow' }; return run; } }
  }
  throw new Error('找不到濃霧');
}
const run = fogSpot();
const rareShare = (r: RunState) => {
  let n = 0; const N = 4000, picked = r.picked;
  for (let i = 0; i < N; i++) { const e = rollEncounter(r, 0.5, { size: 2, kind: 'fish', rarity: 'B', x: 0 }); if (e.rarity !== 'N' && e.rarity !== 'B') n++; r.picked = picked; }
  return n / N;
};
const inFog = rareShare(run);
const ctrl = structuredClone(run); ctrl.returnTo = { zone: ctrl.zone, route: ctrl.route, station: 0, path: [] }; // 在特殊區域流程中不算天氣
assert.equal(weatherOf(ctrl, ctrl.station, ctrl.picked ?? 0), null);
const noFog = rareShare(ctrl);
assert.ok(inFog > noFog + 0.2, `濃霧裡 A 級以上要變多（${noFog} → ${inFog}）`);
console.log(`會移動的天氣檢查通過：${withWx}/${runs} 趟有天氣，每趟平均擋路 ${(storms / runs).toFixed(1)} 次、濃霧 ${(fogs / runs).toFixed(1)} 次；B 級魚影釣到 A 級 ${Math.round(noFog * 100)}% → 濃霧 ${Math.round(inFog * 100)}%`);
