// 帳號系統：註冊（含繼承進度）、登入、密碼錯誤上鎖、雲端存檔與衝突、登出、改密碼。用法：npx tsx tools/sim/accounts.ts
import assert from 'node:assert/strict';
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
console.log('帳號系統檢查全部通過');
