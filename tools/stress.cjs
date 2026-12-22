// 壓力測試：真的打開遊戲亂點、連點，找當機、空白、卡死、壞存檔，以及重要畫面被連點跳過的問題。
// 用法：先開 npm run dev（要登入的話再開 npx tsx server/dev.ts），再執行 npm run stress
//   npm run stress                     全部情境，每個 12 秒
//   npm run stress -- boss,full 30 7   只測這幾個情境、每個 30 秒、亂數種子 7（同一個種子的亂點順序一樣）
//   STRESS_ONLY=mash 或 monkey         只跑連點或只跑亂點
// 環境變數：STRESS_VIEW=L|P|D（手機橫向、手機直向、電腦）、STRESS_JOBS=同時開幾個瀏覽器（預設 2）
const { chromium } = require('playwright');
const URL_ = process.env.STRESS_URL || 'http://localhost:5173/', API = process.env.STRESS_API || 'http://localhost:8787';
const [only = '', secs = '12', seed = '1'] = process.argv.slice(2);
const VIEW = { L: [844, 390, true], P: [390, 844, true], D: [1280, 720, false] }[process.env.STRESS_VIEW || 'L'];

const fight = (form, lv) => `r.event={id:'',encounter:{mon:mk('${form}',${lv}),rarity:'SSR'}};`;
const lines = `const lines=r.party.slice(0,5).map(m=>({uid:m.uid,text:'獲得 236 經驗值'}));`;
// 字串＝放進存檔的冒險狀態；陣列＝從標題按哪個按鈕
const SCENES = {
  title: [], port: ['港口'], bay: ['棲息灣'], dex: ['圖鑑'], pvp: ['連線對戰'],
  map: '', shop: `pick('shop');`, fish: `pick('fish');`, battle: fight('magmacore', 20), weak: fight('gull1', 3),
  boss: `pick('boss');` + fight('magmacore', 24), event: `r.event={id:'altar'};`, detour: `r.adventure={pending:'ruins',friend:'fed',checked:3};`,
  oracle: `r.oracleQuest={stage:'purify',mon:mk('oracle',22),order:[2,0,1],answer:1};`,
  godhand: `r.godHand={stage:'offer',lv:20,boss:'magmacore',need:['N','B'],introSeen:true};`,
  after: lines + `r.after={review:{outcome:'win',step:'results',lines,tasks:[]},boons:['shake','breeze']};`,
  evolve: lines + `r.party[5]=mk('jelly1',16);r.after={review:{outcome:'win',step:'tasks',lines,tasks:[{k:'evolve',uid:r.party[5].uid,to:'jelly2'}]}};`,
  full: lines + `const n=mk('frost_qilin',20);r.after={review:{outcome:'caught',step:'caught',lines,tasks:[{k:'full',mon:n}],caught:{mon:n,first:true,recordedAt:'2026-01-01'}},boons:['shake','breeze']};`,
  soul: `r.soul={phase:'fight'};` + fight('soul_taker', 22), finale: `r.zone='abyss';r.zoneNo=3;r.finale='fight';`,
  end: `r.settlement={id:'x1',win:true,kept:[]};r.station=9;`,
};
// 這些情境另外測「同一個位置一直點」：每個重要畫面至少要停 MIN 毫秒
const MASH = ['after', 'full', 'evolve', 'event', 'godhand', 'detour', 'boss', 'weak'], MIN = 350;

const rng = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

async function open(scene, tag) {
  const [width, height, touch] = VIEW, browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch })).newPage();
  page.bad = [];
  page.on('pageerror', (e) => page.bad.push('當機：' + String(e.stack || e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|Failed to load resource|ERR_/.test(m.text())) page.bad.push('錯誤：' + m.text().slice(0, 300)); });
  const name = `q${Date.now().toString(36)}${scene.slice(0, 5)}${tag}`.slice(0, 12);
  await fetch(API + '/api/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, password: 'qa1234', save: {} }) }).catch(() => {});
  await page.goto(URL_); await page.waitForTimeout(1800);
  const box = page.locator('input');
  if (await box.count() >= 2) { await box.nth(0).fill(name); await box.nth(1).fill('qa1234'); await page.keyboard.press('Enter'); await page.waitForTimeout(2200); }
  await page.evaluate(async (code) => {
    const M = await import('/src/game/meta.ts'), C = await import('/src/game/creature.ts'), R = await import('/src/game/run.ts');
    const m = M.loadMeta(); m.pearls = 5000; m.runs = 8; m.starterForm = 'jelly1';
    m.bay = ['thunderfang', 'dragon', 'chubby2', 'aurorawhale'].map((f) => M.newBayMon(f, false)); m.selected = m.bay[0].id; M.saveMeta(m);
    if (code === null) return;
    const mk = (f, lv) => C.makeMon(f, lv, false, false, () => 0.7);
    const party = [['thunderfang', 22], ['dragon', 21], ['cinder_phoenix', 20], ['chubby2', 19], ['jelly2', 18], ['bubcrab', 7]].map(([f, lv]) => mk(f, lv));
    const r = R.newRun(party[0]); r.party = party; r.shells = 420; r.catchBait = 5; for (const k in r.items) r.items[k] = 2;
    delete r.story; r.adventure = { checked: 99 }; r.station = 3; r.path = [0, 0, 0]; r.picked = 0;
    const pick = (kind) => { r.station = 0; r.path = []; r.picked = kind === 'boss' ? 0 : null; r.route[0] = [{ kind, spot: 'shallow' }]; };
    new Function('r', 'mk', 'pick', code)(r, mk, pick); localStorage.setItem('tidehunter.run.v4', JSON.stringify(r));
  }, typeof SCENES[scene] === 'string' ? SCENES[scene] : null);
  await page.goto(URL_); await page.waitForTimeout(1800);
  await enter(page, scene);
  return { browser, page };
}
async function enter(page, scene) {
  const s = SCENES[scene], label = typeof s === 'string' ? /繼續冒險|繼續結算/ : s[0];
  if (label) await page.locator('button').filter({ hasText: label }).first().click({ force: true, timeout: 2500 }).catch(() => page.bad.push(`進不去：找不到「${label}」`));
}

const CHECK = () => {
  const bad = [], app = document.querySelector('#app'), text = app?.innerText || '';
  if (!app?.childElementCount || (!document.querySelector('canvas') && text.trim().length < 3)) bad.push('畫面空白');
  if (document.querySelector('.recover')) bad.push('出現補救畫面：' + text.replace(/\s+/g, ' ').slice(0, 60));
  if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('橫向跑版');
  const odd = text.match(/.{0,20}(NaN|undefined|\[object).{0,20}/); if (odd) bad.push('錯誤文字：' + odd[0]);
  const r = JSON.parse(localStorage.getItem('tidehunter.run.v4') || 'null');
  if (r) {
    if (r.shells < 0 || r.catchBait < 0 || Object.values(r.items).some((n) => n < 0)) bad.push('貝殼幣或道具變成負的');
    if (!r.party.length || r.party.length > 6 || new Set(r.party.map((m) => m.uid)).size !== r.party.length) bad.push('隊伍數量不對或有重複的夥伴');
  }
  const can = [...document.querySelectorAll('button,[role=button],[role=dialog]')].some((e) => !e.disabled && e.getBoundingClientRect().width > 1);
  return { bad, can };
};

async function monkey(scene) {
  const { browser, page } = await open(scene, 'a'), R = rng(+seed * 7919 + scene.length), [W, H] = VIEW, found = new Set(page.bad.splice(0)), end = Date.now() + secs * 1000;
  let n = 0, alive = Date.now();
  while (Date.now() < end) {
    n++; const x = R();
    if (x < .62) {
      const p = await page.evaluate((q) => { const l = [...document.querySelectorAll('button,[role=button],summary')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 2 && b.top < innerHeight && b.bottom > 0 && !/登出|刪除/.test(e.innerText); }); if (!l.length) return null; const b = l[Math.floor(q * l.length)].getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, R()).catch(() => null);
      if (p) for (let i = R() < .35 ? 3 : 1; i > 0; i--) await page.mouse.click(...p);
    } else if (x < .82) { const X = R() * W, Y = R() * H; for (let i = 1 + Math.floor(R() * 4); i > 0; i--) await page.mouse.click(X, Y); }
    else if (x < .92) await page.keyboard.press(['Escape', 'Enter', 'Space', 'Tab', '1', '2'][Math.floor(R() * 6)]);
    else if (x < .95) {
      // 手機返回鍵；在主選單按會離開遊戲（正常），再開回來繼續測
      await page.evaluate(() => { if (history.state?.tide) history.back(); }).catch(() => {}); await page.waitForTimeout(400);
      if (!page.url().startsWith('http')) { await page.goto(URL_); await page.waitForTimeout(1500); }
    }
    else if (x < .975) { await page.setViewportSize({ width: H, height: W }); await page.waitForTimeout(120); await page.setViewportSize({ width: W, height: H }); }
    else { await page.reload(); await page.waitForTimeout(1500); }
    await page.waitForTimeout(40 + R() * 160);
    const s = await page.evaluate(CHECK).catch(() => ({ bad: [], can: true }));
    for (const b of [...s.bad, ...page.bad.splice(0)]) found.add(b);
    if (s.can) alive = Date.now(); else if (Date.now() - alive > 9000) { found.add('卡住：9 秒沒有任何能按的東西'); alive = Date.now(); }
  }
  await browser.close();
  return [`亂點 ${scene}（${n} 次）`, [...found]];
}

async function mash(scene) {
  const { browser, page } = await open(scene, 'b');
  await page.evaluate(() => {
    const sig = () => [...document.querySelectorAll('.boss-intro,.panel-layer .win,.lower-panel .win,.dock .msg-text')].filter((e) => !e.closest('.battle-dock') && e.getBoundingClientRect().width).map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 40)).pop() || '';
    let now = sig(), at = performance.now(); window.__quick = [];
    document.addEventListener('click', (e) => { const b = e.target.closest('button,[role=button]'), s = sig(); if (b && !b.disabled && s && s === now && !e.defaultPrevented) window.__quick.push([s, Math.round(performance.now() - at), b.innerText.replace(/\s+/g, ' ').slice(0, 20)]); }, true);
    new MutationObserver(() => { const s = sig(); if (s !== now) { now = s; at = performance.now(); } }).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  const at = await page.evaluate(() => { const b = (document.querySelector('.battle-main .cmd-grid .mi') || document.querySelector('.mi.hot') || document.querySelector('.panel-layer .mi, .lower-panel .mi'))?.getBoundingClientRect(); return b ? [b.x + b.width / 2, b.y + b.height / 2] : [innerWidth / 2, innerHeight / 2]; });
  let n = 0; for (const end = Date.now() + secs * 1000; Date.now() < end; n++) { await page.mouse.click(...at); await page.waitForTimeout(100); }
  const quick = await page.evaluate((min) => window.__quick.filter((q) => q[1] < min), MIN);
  await browser.close();
  return [`連點 ${scene}（${n} 下）`, [...page.bad, ...quick.map(([s, ms, b]) => `「${s}」出現 ${ms} 毫秒就被按掉（${b}）`)]];
}

(async () => {
  const names = only ? only.split(',') : Object.keys(SCENES);
  for (const n of names) if (!(n in SCENES)) throw new Error(`沒有「${n}」這個情境。可用：${Object.keys(SCENES).join('、')}`);
  const part = process.env.STRESS_ONLY;
  const jobs = [...(part === 'mash' ? [] : names.map((n) => () => monkey(n))), ...(part === 'monkey' ? [] : names.filter((n) => MASH.includes(n)).map((n) => () => mash(n)))];
  let failed = 0;
  await Promise.all(Array.from({ length: +(process.env.STRESS_JOBS || 2) }, async () => {
    for (let job; (job = jobs.shift());) {
      const [name, bad] = await job().catch((e) => ['測試本身沒跑完', [e.message.slice(0, 200)]]);
      console.log(`${bad.length ? '✗' : '✓'} ${name}`); for (const b of bad) console.log('    ' + b.replace(/\n/g, ' '));
      if (bad.length) failed++;
    }
  }));
  console.log(failed ? `✗ ${failed} 項有問題` : '✓ 壓力測試全部通過'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(2); });
