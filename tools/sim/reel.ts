// 收線掙扎檢查：用「反應慢 0.15 秒、跳水按鍵有誤差」的模擬玩家，比較有沒有掙扎的成功率。
// 掙扎要讓稀有魚更有挑戰，但不能難到抓不到。用法：npx tsx tools/sim/reel.ts
import assert from 'node:assert/strict';
import type { Rarity } from '../../src/data/types';
import { JUMP, reelSim, reelZoneWidth, STRUGGLE } from '../../src/game/reel';
import { randomSource } from '../../src/game/rng';

const DT = 1 / 60, LAG = Math.round(0.15 / DT);
function play(rarity: Rarity, hpRatio: number, seed: number, struggle: boolean) {
  const w = reelZoneWidth(rarity, hpRatio, false);
  const sim = reelSim({ rarity, hpRatio, w, random: randomSource(seed), struggle });
  const noise = randomSource(seed * 7 + 3);
  const seen: { fx: number; zx: number; zv: number; mv: string }[] = [];
  let hold = false, pressAt = -1, jumps = 0, jumpOk = 0;
  for (let i = 0; i < 60 * 60; i++) {
    seen.push({ fx: sim.st.fx, zx: sim.st.zx, zv: sim.st.zv, mv: sim.move() });
    const o = seen[Math.max(0, seen.length - 1 - LAG)];
    // 潛到海底：看不清楚魚在哪裡
    const fx = o.mv === 'dive' ? o.fx + (noise() - 0.5) * 0.25 : o.fx;
    let want = fx > o.zx + o.zv * 0.35;
    // 跳出水面：看到預告後，估計時間按一下（誤差約 ±0.1 秒）
    if (sim.move() === 'jump' && pressAt < 0) pressAt = i + Math.round((JUMP.tele + JUMP.air * 0.65 + (noise() + noise() - 1) * 0.12) / DT);
    if (pressAt >= 0 && i >= pressAt - 2 && i < pressAt) want = false;
    if (pressAt >= 0 && i === pressAt) { want = true; jumps++; }
    hold = want;
    const r = sim.step(DT, hold);
    if (r.judged) jumpOk++;
    if (r.shown === null) pressAt = -1;
    if (r.end !== undefined) return { ok: r.end, q: sim.quality(), jumps, jumpOk };
  }
  return { ok: false, q: 0, jumps, jumpOk };
}

const N = 600, out: string[] = [], checks: (() => void)[] = [];
for (const rarity of ['N', 'B', 'A', 'S', 'SSR'] as Rarity[]) {
  for (const hp of [0.8, 0.4]) {
    const rate = (struggle: boolean) => { let ok = 0, j = 0, jo = 0; for (let s = 1; s <= N; s++) { const r = play(rarity, hp, s, struggle); ok += +r.ok; j += r.jumps; jo += r.jumpOk; } return { ok: ok / N, jump: j ? jo / j : NaN }; };
    const base = rate(false), withS = rate(true);
    out.push(`${rarity.padEnd(3)} HP${hp * 100}%：沒掙扎 ${(base.ok * 100).toFixed(0)}% → 有掙扎 ${(withS.ok * 100).toFixed(0)}%${Number.isNaN(withS.jump) ? '' : `（跳水抓準 ${(withS.jump * 100).toFixed(0)}%）`}`);
    checks.push(() => {
    if (!STRUGGLE[rarity].length) assert.equal(withS.ok, base.ok, `${rarity} 不掙扎，成功率不變`);
    else {
      assert.ok(withS.ok <= base.ok + 0.03, `${rarity} 掙扎不會讓它變簡單`);
      assert.ok(base.ok - withS.ok <= 0.22, `${rarity} HP${hp}：掙扎不能難太多（${base.ok}→${withS.ok}）`);
      assert.ok(withS.ok >= base.ok * 0.7 - 0.02, `${rarity} HP${hp}：還是抓得到（${base.ok}→${withS.ok}）`);
    }
    });
  }
}
console.log(out.join('\n'));
for (const c of checks) c();
console.log('收線掙扎檢查通過');
