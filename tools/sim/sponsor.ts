// 贊助通知：檢查碼驗證、模擬付款、重送不重複、付款失敗不記錄、名稱清理、感謝牆。用法：npx tsx tools/sim/sponsor.ts
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cleanName, ecpayEncode, handleNotify, macSource, memorySponsorStore, parseForm, probeInfo, thanksList, verifyMac } from '../../server/sponsor';

const KEY = 'testHashKey0001', IV = 'testHashIV000001';
// 用 Node 自己的 SHA256 獨立算一次，確認跟伺服器的寫法一致
const sign = (p: Record<string, string>, algo: 'sha256' | 'md5' = 'sha256') =>
  ({ ...p, CheckMacValue: createHash(algo).update(macSource(p, KEY, IV)).digest('hex').toUpperCase() });

// 編碼規則：空白變 +、~ 和 ' 要編碼、全部小寫、-_.!*() 保留
assert.equal(ecpayEncode("a b~'(x)*!-_."), "a+b%7e%27(x)*!-_.");
assert.equal(ecpayEncode('潮汐'), '%e6%bd%ae%e6%b1%90');
// 排序不分大小寫
assert.equal(macSource({ b: '2', A: '1', c: '3' }, 'K', 'V'), 'hashkey%3dk%26a%3d1%26b%3d2%26c%3d3%26hashiv%3dv');

const base = { MerchantID: '3002607', MerchantTradeNo: 'T001', RtnCode: '1', RtnMsg: '交易成功', TradeNo: '2412011234567890', TradeAmt: '50', PaymentDate: '2026/12/02 10:00:00', PaymentType: 'Credit_CreditCard', SimulatePaid: '0' };
const store = memorySponsorStore();

// 檢查碼正確（SHA256 和 MD5 都接受）
assert.equal(await verifyMac(sign(base), KEY, IV), 'sha256');
assert.equal(await verifyMac(sign(base, 'md5'), KEY, IV), null, 'Node 的 WebCrypto 不支援 MD5，這裡不會對上（Cloudflare 上可以）');
// 檢查碼錯、沒有金鑰：拒絕，也不記錄
assert.equal((await handleNotify(store, { ...sign(base), TradeAmt: '5000' }, KEY, IV)).text, '0|CheckMacValue Error', '改過金額就驗證不過');
assert.equal((await handleNotify(store, sign(base), '', '')).status, 400, '沒設定金鑰時不能接受');
assert.deepEqual(await thanksList(store), []);

// 模擬付款：只記欄位名稱，不上感謝牆
const sim = sign({ ...base, SimulatePaid: '1', TradeNo: 'SIM1', CustomField1: '測試名字' });
assert.equal((await handleNotify(store, sim, KEY, IV)).text, '1|OK');
const probe = await probeInfo(store);
assert(probe && probe.verified && probe.matched === 'sha256');
assert.equal(probe.fields.TradeAmt, 'filled'); assert.equal(probe.fields.CustomField1, 'filled');
assert.equal(probe.nameField, 'CustomField1');
assert(!JSON.stringify(probe.fields).includes('3002607'), '測試結果不能洩漏欄位的值');
assert.deepEqual(await thanksList(store), [], '模擬付款不上感謝牆');

// 真的付款：記錄；綠界重送同一筆不重複
const real = sign({ ...base, PatronName: '  海上小霸王  ' });
assert.equal((await handleNotify(store, real, KEY, IV)).text, '1|OK');
assert.equal((await handleNotify(store, real, KEY, IV)).text, '1|OK', '重送也要回 1|OK，不然綠界會一直送');
assert.deepEqual(await thanksList(store), ['海上小霸王']);
// 付款失敗：回 1|OK 但不記錄
await handleNotify(store, sign({ ...base, TradeNo: 'FAIL1', RtnCode: '10100058', PatronName: '失敗的人' }), KEY, IV);
assert.deepEqual(await thanksList(store), ['海上小霸王']);
// 沒填名字 → 匿名；同名只出現一次；最新的在前面
await handleNotify(store, sign({ ...base, TradeNo: 'T2' }), KEY, IV);
await handleNotify(store, sign({ ...base, TradeNo: 'T3', PatronName: '海上小霸王' }), KEY, IV);
assert.deepEqual(await thanksList(store), ['海上小霸王', '匿名的獵手']);

// 名稱清理：控制字元、零寬字元、方向字元去掉，最多 12 個字
assert.equal(cleanName('a​b‮c\u0007'), 'abc');
assert.equal(cleanName('一二三四五六七八九十甲乙丙丁'), '一二三四五六七八九十甲乙');
assert.equal(cleanName('   '), '匿名的獵手');
// 表單解析（綠界用 application/x-www-form-urlencoded）
assert.deepEqual(parseForm('RtnMsg=%E4%BA%A4%E6%98%93%E6%88%90%E5%8A%9F&A=1+2'), { RtnMsg: '交易成功', A: '1 2' });
console.log('贊助通知檢查全部通過');
