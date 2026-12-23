// 使用記憶體模擬正式 Worker 和帳號交易，絕不連線至正式站。
import assert from 'node:assert/strict';
import worker, { Account, Board } from '../../server/worker';
import { GIFT_ADMIN } from '../../server/gifts';
import { META_KEY } from '../../src/game/meta';

function storage() {
  const data = new Map<string, unknown>();
  let tail = Promise.resolve();
  const store = {
    async get<T>(k: string) { return structuredClone(data.get(k)) as T | undefined; },
    async put<T>(k: string, v: T) { data.set(k, structuredClone(v)); },
    async delete(k: string) { data.delete(k); },
    async list<T>({ prefix }: { prefix: string }) {
      return new Map([...data].filter(([k]) => k.startsWith(prefix))) as Map<string, T>;
    },
    async transaction<T>(fn: (tx: typeof store) => Promise<T>): Promise<T> {
      const result = tail.then(() => fn(store));
      tail = result.then(() => {}, () => {});
      return result;
    },
  };
  return store;
}
const board = new Board({ storage: storage() });
const accounts = new Map<string, Account>();
const env = {
  BOARD: { idFromName: String, get: () => board },
  ACCOUNTS: { idFromName: String, get(id: string) {
    if (!accounts.has(id)) accounts.set(id, new Account({ storage: storage() }, env as never));
    return accounts.get(id)!;
  } },
};
async function api(path: string, body: unknown, token = '', expected = 200) {
  const r = await worker.fetch(new Request('https://local.test/api/' + path, {
    method: 'POST', headers: { authorization: 'Bearer ' + token }, body: JSON.stringify(body),
  }), env as never);
  const out = await r.json();
  assert.equal(r.status, expected, JSON.stringify(out.error));
  return out;
}
const password = crypto.randomUUID();
const save = (name: string, dex: number, pearls = 12) => ({
  'tidehunter.pvp.name': name, 'tidehunter.run.v4': '{"station":5}',
  'tidehunter.dex.v1': JSON.stringify({ caught: Array.from({ length: dex }, (_, i) => String(i)) }),
  [META_KEY]: JSON.stringify({ version: 1, pearls, totalPearls: 100, bay: [{ id: 'old' }], selected: 'old', upgrades: {} }),
});
const register = (name: string, nickname: string, dex: number) => api('register', { name, password, save: save(nickname, dex) });
const admin = await register(GIFT_ADMIN, '測試船長', 0);
const a = await register('playerA', '測試漁夫', 42);
assert.equal((await api('load', {}, admin.token)).canGift, true);
assert.equal((await api('load', {}, a.token)).canGift, false);
const gift = { subject: '潮汐來信', message: '恭喜！\n這是你的禮物。', nickname: '測試漁夫', pearls: 500, form: 'sky_thunder_dragon', mutant: true, id: crypto.randomUUID() };
for (const token of ['', a.token, GIFT_ADMIN + '.invalid']) await api('gift', gift, token, 403);
for (const bad of [{ form: 'tide_moxu' }, { form: 'unknown' }, { pearls: -1 }, { pearls: .1 }, { pearls: 1e7 }, { id: '' }, { nickname: '' }])
  await api('gift', { ...gift, ...bad }, admin.token, 400);
await api('gift', { ...gift, nickname: '未使用的名字' }, admin.token, 404);
await api('inbox', {}, '', 401);
for (const bad of [{ message: 1 }, { message: 'a'.repeat(301) }, { subject: 'b'.repeat(41) }, { subject: 'x\ny' }])
  await api('gift', { ...gift, ...bad }, admin.token, 400);
const sent = await Promise.all([api('gift', gift, admin.token), api('gift', gift, admin.token)]);
const mail = async (token: string) => (await api('inbox', {}, token)).letters;
assert.deepEqual(await mail(admin.token), []);
assert.deepEqual(await api('inbox', { summary: true }, a.token), { unread: true });
const first = await mail(a.token);
assert.equal(first.length, 1);
assert.equal(first[0].message, gift.message);
assert.equal(first[0].pending, true);
assert.equal(first[0].read, false);
await api('inbox', { readId: gift.id }, admin.token, 404);
await api('gift', { ...gift, message: '改信' }, admin.token, 409);
await api('inbox', { readId: gift.id }, a.token);
assert.equal((await mail(a.token))[0].pending, true);
assert.equal(sent.filter(x => x.duplicate).length, 1);
await api('gift', { ...gift, pearls: 123 }, admin.token, 409);
assert.equal((await api('load', { pending: true }, a.token)).rev, 1);
await api('save', { baseRev: 1, save: save(gift.nickname, 42, 17) }, a.token);
const login = await api('login', { name: 'playerA', password });
const meta = JSON.parse(login.save[META_KEY]);
assert.equal(login.rev, 3);
assert.equal(meta.pearls, 517);
assert.equal(meta.totalPearls, 600);
assert.equal(meta.selected, 'old');
assert.equal(meta.bay.length, 2);
assert.equal(meta.bay[1].form, gift.form);
assert.equal(meta.bay[1].mutant, true);
assert.equal(login.save['tidehunter.run.v4'], '{"station":5}');
await api('save', { baseRev: 2, force: true, save: save(gift.nickname, 42) }, a.token, 409);
assert.equal((await api('gift', gift, admin.token)).duplicate, true);
assert.equal((await api('load', {}, login.token)).rev, 3);
assert.deepEqual(await api('inbox', { summary: true }, login.token), { unread: false });
const delivered = await mail(login.token);
assert.equal(delivered.length, 1);
assert.equal(delivered[0].pending, false);
assert.equal(delivered[0].read, true);
const text = { nickname: gift.nickname, message: ' <b>文字</b> 🌊 ', id: crypto.randomUUID() };
await api('gift', { ...text, message: '  ' }, admin.token, 400);
await api('gift', text, admin.token);
assert.equal((await mail(a.token))[0].message, text.message.trim());
assert.equal((await mail(a.token))[0].pending, false);
assert.equal((await api('load', {}, a.token)).rev, 3);
const b = await register('playerB', gift.nickname, 8);
const second = { nickname: gift.nickname, id: crypto.randomUUID(), pearls: 1 };
const options = await api('gift', second, admin.token);
assert.equal(options.choices.length, 2);
assert.ok(!JSON.stringify(options).includes('player'));
assert.equal((await api('load', {}, b.token)).rev, 1);
await api('gift', { ...second, choice: options.choices.find((x: { dex: number }) => x.dex === 8).key }, admin.token);
assert.equal(JSON.parse((await api('load', {}, b.token)).save[META_KEY]).pearls, 13);
assert.equal((await api('load', {}, a.token)).rev, 3);
const fresh = await api('register', { name: 'fresh', password, save: { 'tidehunter.pvp.name': '新人' } });
await api('gift', { nickname: '新人', pearls: 9, id: crypto.randomUUID() }, admin.token);
assert.equal(JSON.parse((await api('load', {}, fresh.token)).save[META_KEY]).pearls, 9);
const renamed = await register('renamed', '舊名', 3);
await api('save', { baseRev: 1, save: save('新名', 3) }, renamed.token);
await api('gift', { ...gift, nickname: '舊名', id: crypto.randomUUID() }, admin.token, 404);
const forest = { ...gift, nickname: '新人', form: 'pusen', id: crypto.randomUUID() };
await api('gift', forest, a.token, 403);
await api('gift', forest, admin.token);
await api('gift', forest, admin.token);
assert.equal(JSON.parse((await api('load', {}, fresh.token)).save[META_KEY]).bay.filter((m:{form:string})=>m.form==='pusen').length,1);
assert.equal((await mail(fresh.token))[0].form,'pusen');
assert.equal((await mail(fresh.token)).length,2);
// 始祖：要選四枚結晶、沒有異變，入帳後帳號會記住編號與結晶
const four = ['xin3', 'mi3', 'hu3', 'yan3'], sorted = ['mi3', 'yan3', 'xin3', 'hu3'];
const ur = { nickname: '新人', form: 'origin', materials: four, id: crypto.randomUUID() };
await api('gift', ur, a.token, 403);
for (const bad of [{ materials: undefined }, { materials: four.slice(1) }, { materials: [...four.slice(1), 'mi3'] }, { materials: [...four, 'ya3'] },
  { materials: ['mi1', 'yan3', 'xin3', 'hu3'] }, { mutant: true }, { form: 'pusen' }, { form: '', pearls: 5 }])
  await api('gift', { ...ur, ...bad }, admin.token, 400);
await api('gift', ur, admin.token);
await api('gift', ur, admin.token);
await api('gift', { ...ur, materials: ['ya3', 'mi3', 'hu3', 'yan3'] }, admin.token, 409);
const check = async () => (await handleCheck(fresh.token)).origins;
const handleCheck = async (token: string) => (await accounts.get('fresh')!.fetch(new Request('https://acct/check', { method: 'POST', body: JSON.stringify({ input: {}, token }) }))).json() as Promise<{ origins?: [string, string[]][] }>;
assert.equal(await check(), undefined);
const urBay = JSON.parse((await api('load', {}, fresh.token)).save[META_KEY]).bay.filter((m: { form: string }) => m.form === 'origin');
assert.equal(urBay.length, 1);
assert.deepEqual(urBay[0].materials, sorted);
assert.deepEqual(await check(), [[urBay[0].id, sorted]]);
await api('gift', { ...ur, id: crypto.randomUUID(), materials: ['bing3', 'you3', 'ya3', 'huan3'] }, admin.token);
await api('load', {}, fresh.token);
assert.equal((await check())!.length, 2);
await api('logout', {}, admin.token);
await api('inbox', {}, admin.token, 401);
await api('gift', second, admin.token, 403);
console.log('直接贈送通過權限、同名確認、重送、同步、存檔合併與過期版本檢查');
