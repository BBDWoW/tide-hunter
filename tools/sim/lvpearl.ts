// 等級珍珠／惡魔珍珠檢查：只從寶箱出、升 1～2 級、惡魔珍珠一半升 3 一半降 3、降級不退化、滿級與 1 級的限制。
// 用法：npx tsx tools/sim/lvpearl.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeMon, maxHp, MAX_LV } from '../../src/game/creature';
import { canUseLvPearl, newRun, rollTreasure, useLvPearl } from '../../src/game/run';
import { FORMS } from '../../src/data/creatures';

// 1. 只有寶箱拿得到：其他地方的程式不會發這兩種珍珠
const src = ['src/game/run.ts', 'src/game/events.ts', 'src/ui/Screens.tsx', 'src/ui/App.tsx', 'src/ui/AfterBattle.tsx'].map((f) => readFileSync(f, 'utf8')).join('\n');
assert.equal((src.match(/lvPearls \?\?= \{\}/g) ?? []).length, 1, '只有寶箱會發珍珠');
let run = newRun(makeMon('fire1', 5)), got = { lvpearl: 0, devilpearl: 0 };
for (let i = 0; i < 3000; i++) rollTreasure(run, 'treasure');
got = { lvpearl: run.lvPearls?.lvpearl ?? 0, devilpearl: run.lvPearls?.devilpearl ?? 0 };
assert.ok(got.lvpearl > 100 && got.devilpearl > 50, `3000 個寶箱：等級珍珠 ${got.lvpearl}、惡魔珍珠 ${got.devilpearl}`);
assert.ok(got.lvpearl > got.devilpearl, '惡魔珍珠比較少');

// 2. 等級珍珠：升 1～2 級
run = newRun(makeMon('fire1', 5));
run.lvPearls = { lvpearl: 200, devilpearl: 400 };
const ups = new Set<number>();
for (let i = 0; i < 100; i++) { const m = makeMon('water1', 10); run.party[0] = m; const r = useLvPearl(run, 'lvpearl', 0)!; ups.add(r.to - r.from); assert.equal(m.lv, r.to); }
assert.deepEqual([...ups].sort(), [1, 2]);
const top = makeMon('water1', MAX_LV); run.party[0] = top;
assert.equal(canUseLvPearl(top, 'lvpearl'), false); assert.equal(useLvPearl(run, 'lvpearl', 0), null, '滿級不能用');

// 3. 惡魔珍珠：一半升 3、一半降 3，降級不退化、HP 按比例
let upN = 0, downN = 0;
const evolved = Object.values(FORMS).find((f) => f.stage === 2 && !f.secret)!.id;
for (let i = 0; i < 300; i++) {
  const m = makeMon(evolved, 15); m.hp = Math.floor(maxHp(m) / 2); run.party[0] = m;
  const skills = [...m.skills];
  const r = useLvPearl(run, 'devilpearl', 0)!;
  if (r.up) { upN++; assert.equal(m.lv, 18); } else {
    downN++; assert.equal(m.lv, 12); assert.equal(m.form, evolved, '降級不退化'); assert.deepEqual(m.skills, skills, '技能不變');
    assert.ok(Math.abs(m.hp / maxHp(m) - 0.5) < 0.05, 'HP 按比例');
  }
}
assert.ok(upN > 110 && downN > 110, `升 ${upN}、降 ${downN}`);
const low = makeMon('water1', 2); run.party[0] = low; useLvPearl(run, 'devilpearl', 0);
assert.ok(low.lv >= 1, '最低 1 級');
assert.equal(canUseLvPearl(makeMon('water1', 1), 'devilpearl'), false);
assert.equal(canUseLvPearl(makeMon('water1', MAX_LV), 'devilpearl'), false);
run.lvPearls = { lvpearl: 0 }; run.party[0] = makeMon('water1', 5);
assert.equal(useLvPearl(run, 'lvpearl', 0), null, '沒有就不能用');
console.log(`等級珍珠檢查通過：3000 個寶箱開出等級珍珠 ${got.lvpearl} 顆、惡魔珍珠 ${got.devilpearl} 顆；惡魔珍珠升 ${upN}／降 ${downN}`);
