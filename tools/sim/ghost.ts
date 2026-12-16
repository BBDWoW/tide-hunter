// 幽靈船檢查：從存檔挑隊伍（隱藏角色、霸主、守護者一律過濾）、排行榜只回傳名字和夥伴、不給自己、30 天內才算、
// 依等級退回進化階段、只放在第 3 站以後的船隊點、同一趟不重複、每日挑戰沒有。用法：npx tsx tools/sim/ghost.ts
import assert from 'node:assert/strict';
import { FORMS } from '../../src/data/creatures';
import { ghostFromSave, memoryBoardStore, updateBoard, viewGhosts } from '../../server/board';
import { makeMon } from '../../src/game/creature';
import { cleanGhosts, formForLevel, GHOST_KEY, ghostUsable, placeGhost, type GhostCrew } from '../../src/game/ghost';
import { enterZone, newRun, rollCrew, isGhostCrew } from '../../src/game/run';
import { ZONE_BOSSES as ZONE_BOSSES_FOR_TEST } from '../../src/game/meta';

const entries = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => entries.get(k) ?? null, setItem: (k: string, v: string) => entries.set(k, v), removeItem: (k: string) => entries.delete(k) } });

// 1. 不能外流的夥伴
const hidden = Object.values(FORMS).filter(f => f.secret || f.bossRarity).map(f => f.id);
assert.ok(hidden.includes('tide_moxu') && hidden.includes('godhand_companion') && hidden.includes('whale'));
for (const id of hidden) assert.equal(ghostUsable(id), false, id);
for (const id of ZONE_BOSSES_FOR_TEST) assert.equal(ghostUsable(id), false, id);
assert.equal(ghostUsable('../x'), false);

// 2. 從存檔挑隊伍
const meta = (m: object) => ({ 'tidehunter.meta.v1': JSON.stringify({ version: 1, ...m }), 'tidehunter.pvp.name': '小明' });
assert.deepEqual(ghostFromSave(meta({ lastCrew: [{ form: 'tide_moxu' }, { form: 'fire3a' }, { form: 'godhand_companion' }, { form: 'jelly1', mutant: true }, { form: 'whale' }] })),
  [{ form: 'fire3a' }, { form: 'jelly1', mutant: true }], '隱藏角色與霸主要過濾掉');
assert.deepEqual(ghostFromSave(meta({ bay: [{ form: 'gull1', battles: 1 }, { form: 'fire2', clears: 2 }, { form: 'tide_moxu', clears: 99 }, { form: 'water2', bosses: 3 }] })),
  [{ form: 'fire2' }, { form: 'water2' }, { form: 'gull1' }], '沒有通關隊伍時用棲息灣裡最常出航的');
assert.equal(ghostFromSave(meta({ bay: [{ form: 'gull1' }] })), null, '只有 1 隻不夠組隊');
assert.equal(ghostFromSave({ 'tidehunter.meta.v1': '{壞' }), null);

// 3. 伺服器：不給自己、只給名字和夥伴、太舊的不給、被竄改的夥伴不給
const store = memoryBoardStore(), day = 86_400_000, now = Date.now();
await updateBoard(store, 'acct_a', { name: '小明', ms: null, dex: 3, crew: [{ form: 'fire3a' }, { form: 'jelly1' }] }, now);
await updateBoard(store, 'acct_b', { name: '阿華', ms: null, dex: 3, crew: [{ form: 'water3a' }, { form: 'tide_moxu' }, { form: 'gull1' }] }, now);
await updateBoard(store, 'acct_c', { name: '老王', ms: null, dex: 3, crew: [{ form: 'grass3a' }, { form: 'gull1' }] }, now - 40 * day);
await updateBoard(store, 'acct_d', { name: '小美', ms: null, dex: 3, crew: [{ form: 'grass3a' }] }, now);
const seen = await viewGhosts(store, 'acct_a', 6, now);
assert.deepEqual(seen.map(g => g.name), ['阿華'], '不給自己、太舊的、只有一隻的');
assert.deepEqual(seen[0].crew, [{ form: 'water3a' }, { form: 'gull1' }]);
assert.ok(!JSON.stringify(await viewGhosts(store, null, 6, now)).includes('acct_'), '不能露出帳號');
assert.deepEqual(cleanGhosts([{ name: 'x', crew: [{ form: 'tide_moxu' }, { form: 'whale' }, { form: 'fire1' }] }, { name: 'y', crew: [{ form: 'fire1' }, { form: 'water1' }] }]).map(g => g.name), ['y'], '遊戲端也要再過濾一次');

// 4. 依等級退回進化階段
assert.equal(formForLevel('fire3a', 4), 'fire1');
assert.equal(formForLevel('fire3a', 60), 'fire3a');
for (const f of Object.values(FORMS)) if (ghostUsable(f.id)) assert.ok(FORMS[formForLevel(f.id, 3)], f.id);

// 5. 放進航線
const crews: GhostCrew[] = [{ name: '阿華', crew: [{ form: 'water3a' }, { form: 'gull1' }, { form: 'fire3a', mutant: true }] }, { name: '小明', crew: [{ form: 'fire3a' }, { form: 'jelly1' }] }];
entries.set(GHOST_KEY, JSON.stringify({ at: now, list: crews }));
let placed = 0, runs = 0;
for (let i = 0; i < 400; i++) {
  const run = newRun(makeMon('fire1', 5));
  runs++;
  const nodes = run.route.flatMap((o, s) => o.map(n => ({ n, s }))).filter(x => x.n.ghost);
  assert.ok(nodes.length <= 1);
  for (const { n, s } of nodes) { assert.equal(n.kind, 'crew'); assert.ok(s >= 2); placed++; }
  if (nodes.length) {
    assert.deepEqual(run.ghostsMet, [nodes[0].n.ghost!.name]);
    const s = nodes[0].s; run.station = s; run.picked = run.route[s].indexOf(nodes[0].n);
    const enc = rollCrew(run);
    assert.ok(isGhostCrew(enc.crew) && enc.crew!.endsWith(nodes[0].n.ghost!.name));
    assert.ok(enc.team!.length >= 2 && enc.team!.length <= 3);
    for (const m of enc.team!) { assert.ok(m.lv < 20); assert.equal(formForLevel(m.form, m.lv), m.form, '等級不夠的進化型態要退回去'); }
    // 下一片海域不會遇到同一位
    for (let k = 0; k < 20; k++) { enterZone(run, 'ice'); assert.ok(new Set(run.ghostsMet).size === run.ghostsMet!.length); }
  }
}
assert.ok(placed > runs * 0.25 && placed < runs * 0.75, `出現率 ${placed}/${runs}`);
for (let i = 0; i < 50; i++) assert.ok(!newRun(makeMon('fire1', 5), undefined, { daily: '2026-12-16' }).route.flat().some(n => n.ghost), '每日挑戰不會有幽靈船');
entries.delete(GHOST_KEY);
for (let i = 0; i < 50; i++) assert.ok(!newRun(makeMon('fire1', 5)).route.flat().some(n => n.ghost), '沒有抓到資料就沒有');
assert.equal(placeGhost([[{ kind: 'fish' }], [{ kind: 'crew' }], [{ kind: 'crew' }]], ['阿華', '小明'], () => 0, crews), null, '都遇過就不再放');
console.log(`✓ 幽靈船：${hidden.length} 種隱藏／霸主夥伴不外流，出現率 ${Math.round(placed / runs * 100)}%`);
