// 代價卡檢查：偶爾出現、每張只能拿一次、效果和代價都有生效。用法：npx tsx tools/sim/curse.ts
import assert from 'node:assert/strict';
import { BOON_LIST } from '../../src/data/boons';
import { createBattle } from '../../src/game/battle';
import { makeMon, maxHp } from '../../src/game/creature';
import { makeRng } from '../../src/game/rng';
import { applyBoon, battleMods, foeMods, newRun, rollBoons } from '../../src/game/run';

const curses = BOON_LIST.filter((b) => b.tier === 'curse');
assert.ok(curses.length >= 5);
for (const c of curses) assert.ok(c.cost && c.max === 1 && !c.instant, `${c.id} 要有代價、只能一層`);

// 1. 出現頻率：大約四分之一的三選一會有一張，而且一次最多一張
let run = newRun(makeMon('fire1', 5));
let seen = 0;
for (let i = 0; i < 2000; i++) { const ids = rollBoons(run); const n = ids.filter((id) => id.startsWith('c_')).length; assert.ok(n <= 1); seen += n; }
assert.ok(seen > 2000 * 0.18 && seen < 2000 * 0.32, `代價卡出現 ${seen}/2000`);
// 拿過的不會再出現
for (const c of curses) run.boons[c.id] = 1;
for (let i = 0; i < 300; i++) assert.ok(!rollBoons(run).some((id) => id.startsWith('c_')));

// 2. 效果與代價
run = newRun(makeMon('fire1', 10));
const base = battleMods(run), foe = foeMods(run);
applyBoon(run, 'c_blood'); applyBoon(run, 'c_glass'); applyBoon(run, 'c_rush');
const legend = run.lures.legend, star = run.lures.star;
applyBoon(run, 'c_deep');
assert.equal(run.lures.legend, legend + 1); assert.equal(run.lures.star, star + 2);
const m = battleMods(run);
assert.ok(Math.abs(m.atk / base.atk - 1.5) < 1e-9, '攻擊 +50%');
assert.ok(Math.abs(m.def / base.def - 0.75) < 1e-9, '防禦 −25%');
assert.ok(Math.abs(m.crit - base.crit - 0.2) < 1e-9, '要害 +20%');
assert.equal(m.energy - base.energy, 2, '能量 +2');
assert.ok(Math.abs(foeMods(run).hp / foe.hp - 1.2) < 1e-9, '對手 HP +20%');

// 3. 血潮之力：開場扣 10%，HP 只剩 1 的不會倒下
const me = run.party[0], hp = me.hp;
const low = makeMon('water1', 10); low.hp = 1;
createBattle(makeRng(1), { team: [me, low], name: '你', mods: m }, { team: [makeMon('jelly1', 5)], name: '野生' }, true);
assert.equal(me.hp, hp - Math.floor(maxHp(me) * 0.1));
assert.equal(low.hp, 1);
console.log(`代價卡檢查通過：${curses.length} 張，三選一出現率 ${(seen / 20).toFixed(1)}%`);
