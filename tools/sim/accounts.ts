// 帳號系統：註冊（含繼承進度）、登入、密碼錯誤上鎖、雲端存檔與衝突、登出、改密碼。用法：npx tsx tools/sim/accounts.ts
import assert from 'node:assert/strict';
import { GODHAND_COMPANION_BASIC } from '../../src/data/godhand';
import { MOXU_ASCENDED, MOXU_ASCENDED_ULT, MOXU_TRANSFORM_SLOT } from '../../src/data/moxu';
import { battleMaxHp, canAfford, createBattle, doAction, hasUlt, restoreMoxuCompanion, skillFor } from '../../src/game/battle';
import { isBasicAttack, makeMon } from '../../src/game/creature';
import { META_KEY, monFromBay, newBayMon, type Meta } from '../../src/game/meta';
import { makeRng } from '../../src/game/rng';
import { handleAccount, memoryStore, routeAccount, tokenOwner, type AcctStore } from '../../server/accounts';

const stores = new Map<string, AcctStore>();
let now = 1_000_000;
const call = (path: string, input: Record<string, unknown>, token: string | null = null) =>
  routeAccount(path, input, token, (owner, op) => { if (!stores.has(owner)) stores.set(owner, memoryStore()); return handleAccount(stores.get(owner)!, op, input, token, now); });

const local = { 'tidehunter.meta.v1': JSON.stringify({ pearls: 777 }), 'tidehunter.dex.v1': '{"caught":["water1"]}' };

// 註冊並繼承手機上的進度
let r = await call('/api/register', { name: '小明', password: 'abc123', save: local });
assert.equal(r.status, 200, String(r.body.error));
const tokenA = String(r.body.token);
assert.equal(tokenOwner(tokenA), '小明');
assert.deepEqual(r.body.save, local);
// 不合法的帳號、密碼、重複註冊
assert.equal((await call('/api/register', { name: 'x', password: 'abc123' })).status, 400);
assert.equal((await call('/api/register', { name: 'abc', password: '123' })).status, 400);
assert.equal((await call('/api/register', { name: '小明', password: 'zzz999' })).status, 409);
assert.equal((await call('/api/register', { name: 'bad', password: 'abc123', save: { 'other.key': 'x' } })).status, 400, '只能存遊戲的資料');
assert.equal((await call('/api/register', { name: 'bad', password: 'abc123' })).status, 200, '存檔不合法時不應該先建立帳號');

// 另一台裝置登入：拿到同一份進度；英文大小寫不分
await call('/api/register', { name: 'Tester', password: 'pass1234' });
r = await call('/api/login', { name: 'tester', password: 'pass1234' });
assert.equal(r.status, 200);
r = await call('/api/login', { name: '小明', password: 'abc123' });
assert.equal(r.status, 200); assert.deepEqual(r.body.save, local);
const tokenB = String(r.body.token);
assert.equal(r.body.rev, 1);

// 存檔：A 存了 rev 2；B 還拿著 rev 1 就存 → 衝突，回傳雲端最新的
r = await call('/api/save', { save: { ...local, 'tidehunter.meta.v1': '{"pearls":800}' }, baseRev: 1 }, tokenA);
assert.equal(r.status, 200); assert.equal(r.body.rev, 2);
r = await call('/api/save', { save: local, baseRev: 1 }, tokenB);
assert.equal(r.status, 409); assert.equal(r.body.rev, 2);
assert.equal((r.body.save as Record<string, string>)['tidehunter.meta.v1'], '{"pearls":800}');
r = await call('/api/load', {}, tokenB);
assert.equal(r.body.rev, 2);

// 密碼錯 10 次上鎖 5 分鐘
for (let i = 0; i < 10; i++) assert.equal((await call('/api/login', { name: '小明', password: 'wrong!' })).status, 401);
assert.equal((await call('/api/login', { name: '小明', password: 'abc123' })).status, 429);
now += 5 * 60000 + 1;
assert.equal((await call('/api/login', { name: '小明', password: 'abc123' })).status, 200);
// 不存在的帳號也回「帳號或密碼不對」（不洩漏有沒有這個帳號）
assert.equal((await call('/api/login', { name: '沒有這個人', password: 'abc123' })).body.error, '帳號或密碼不對');

// 假的憑證、登出後的憑證都不能用
assert.equal((await call('/api/load', {}, '小明.deadbeef')).status, 401);
await call('/api/logout', {}, tokenB);
assert.equal((await call('/api/load', {}, tokenB)).status, 401);
// 改密碼：舊密碼不能登入、其他裝置要重新登入
assert.equal((await call('/api/password', { password: 'abc123', newPassword: 'newpass1' }, tokenA)).status, 200);
assert.equal((await call('/api/login', { name: '小明', password: 'abc123' })).status, 401);
assert.equal((await call('/api/login', { name: '小明', password: 'newpass1' })).status, 200);
// 存檔裡看不到原本的密碼
const raw = JSON.stringify([...stores.values()].map((s) => s));
assert(!raw.includes('newpass1'));
// 專屬配發只在授權帳號成功驗證後執行，同一份存檔只追加一次。
const giftStore = memoryStore(), giftName = '測試配發帳號';
const originalMeta: Meta = { version: 1, pearls: 66, totalPearls: 99, runs: 6, bay: [newBayMon('water1')], recruits: [], upgrades: {} };
const originalSave = { ...local, [META_KEY]: JSON.stringify(originalMeta) };
const registration = await handleAccount(giftStore, 'register', { name: giftName, password: 'test123', save: originalSave }, null, now);
const giftToken = String(registration.body.token);
assert.equal((await handleAccount(giftStore, 'load', {}, 'fake-token', now, giftName)).status, 401);
assert.equal((await handleAccount(giftStore, 'load', {}, giftToken, now, '不同帳號')).body.rev, 1);
assert.equal((await handleAccount(giftStore, 'load', { pending: true }, giftToken, now, giftName)).body.rev, 1);
const delivered = await handleAccount(giftStore, 'load', {}, giftToken, now, giftName);
assert.equal(delivered.body.rev, 2);
const save = delivered.body.save as Record<string, string>;
const awarded: Meta = JSON.parse(save[META_KEY]);
assert.deepEqual(awarded.bay.map((b) => b.form), ['water1', 'godhand_companion', 'tide_moxu']);
assert.deepEqual({ ...awarded, bay: originalMeta.bay }, originalMeta);
assert.equal(save['tidehunter.dex.v1'], originalSave['tidehunter.dex.v1']);
assert.equal((await handleAccount(giftStore, 'save', { save: originalSave, baseRev: 1, force: true }, giftToken, now)).status, 409);
assert.equal((await handleAccount(giftStore, 'save', { save, baseRev: 2 }, giftToken, now, giftName)).body.rev, 3);
const again = await handleAccount(giftStore, 'login', { name: giftName, password: 'test123' }, null, now, giftName);
assert.equal(again.body.rev, 3);
assert.deepEqual(again.body.save, save);

// 隊伍版的大招消耗集氣、覺醒及還原；舊 Boss 行為使用自己的大招倒數。
const hand = monFromBay(awarded.bay[1]), moxu = monFromBay(awarded.bay[2]);
assert.deepEqual(hand.skills, [GODHAND_COMPANION_BASIC, 'gh_toss', 'gh_fire', 'counterscale']);
const baseSkills = [...moxu.skills];
const boss = makeMon('tide_moxu', 5, true, true, () => .5);
const fight = createBattle(makeRng(7), { team: [moxu, hand], name: '玩家' }, { team: [boss], name: '對手' }, false);
assert(!hasUlt(fight, 1));
assert(!canAfford(fight, 0, MOXU_TRANSFORM_SLOT));
moxu.ult = 100;
assert.equal(skillFor(moxu, -3).id, 'moxu_daybreak');
const daybreak: import('../../src/game/battle').BEvent[] = [];
doAction(fight, 0, { type: 'skill', slot: -3 }, daybreak);
assert(daybreak.some((e) => e.t === 'use' && e.skill === 'moxu_daybreak'));
// 默旭本身有水之結界。破曉仍會造成傷害，但兩個異常欄都受保護。
assert(daybreak.some(e => e.t === 'dmg' && e.side === 1 && e.amount > 0));
assert(!boss.status && !boss.status2);
{
  const caster = monFromBay(awarded.bay[2]);
  const target = makeMon('grass1', 30, false, false, () => .5);
  const normal = createBattle(makeRng(7), {team:[caster],name:'玩家'}, {team:[target],name:'對手'}, false);
  caster.ult = 100;
  doAction(normal, 0, { type:'skill', slot:-3 }, []);
  assert(target.status && target.status2 && target.status !== target.status2);
}
assert(moxu.ult < 100);
moxu.ult = 100;
const reveal: import('../../src/game/battle').BEvent[] = [];
const baseMax = battleMaxHp(fight, 0);
doAction(fight, 0, { type: 'skill', slot: MOXU_TRANSFORM_SLOT }, reveal);
assert(reveal.some((e) => e.t === 'moxuTransform'));
assert.equal(moxu.form, MOXU_ASCENDED);
assert.equal(moxu.ult, 0);
assert(battleMaxHp(fight, 0) > baseMax);
assert.equal(skillFor(moxu, -3).id, MOXU_ASCENDED_ULT);
assert(isBasicAttack(moxu.skills[0]));
assert(!canAfford(fight, 0, MOXU_TRANSFORM_SLOT));
const convergence: import('../../src/game/battle').BEvent[] = [];
moxu.ult = 100;
doAction(fight, 0, { type: 'skill', slot: -3 }, convergence);
assert(convergence.some((e) => e.t === 'convergence' && e.side === 1 && e.loss === 10));
restoreMoxuCompanion(fight);
assert.equal(moxu.form, 'tide_moxu');
assert.deepEqual(moxu.skills, baseSkills);
assert.equal(moxu.hp, baseMax);
console.log('帳號與專屬夥伴檢查全部通過');
