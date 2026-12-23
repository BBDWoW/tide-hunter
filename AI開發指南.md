# 潮汐獵手 Tide Hunter：給 AI 的開發指南

這份文件是給「接手開發的 AI」看的。開始改任何東西之前，請先讀完這份。
（`CLAUDE.md`、`AGENTS.md` 都指向這份文件，Claude Code、Codex、Cursor 等工具會自動讀到。）

---

## 1. 這是什麼

像素風網頁遊戲：**釣魚 × 收服養成 × 肉鴿（Roguelike）**。
手機橫放為主要遊玩方式，也支援直式與電腦。

- 線上版：https://bbdwow.github.io/tide-hunter/
- 儲存庫：GitHub `BBDWoW/tide-hunter`，`main` 分支推上去就會自動部署
- 技術：Vite 7 ＋ TypeScript ＋ Preact ＋ Canvas 2D，沒有其他執行期相依
- 目前版本：看 `src/data/changelog.json` 最上面一筆

## 2. 最重要的規則（一定要遵守）

1. **回覆與程式註解用繁體中文**。繁體中文為遊戲預設語言，加入玩家可見文字時，同步在 `src/i18n/en.json` 加上英文。動態訊息用 `{0}`、`{1}` 等標記參數，英文可以調換順序。語言設定存於裝置，遊戲狀態、玩家名稱與對戰協議沿用原資料。英文用語固定：棲息灣 Bay、港口 Harbor、圖鑑 Dex、潮靈 Tide Spirit、夥伴 companion、霸主 Overlord、統領者 Tide Sovereign、能力卡 Boon、攜帶道具 Held Item、貝殼幣 Shells、珍珠 Pearls、羈絆 Bond、異變 Variant、個體值 Potential、招募 Recruit、流派 Style、攻擊型 Striker、守護型 Guardian、精英 Elite、船隊 Fleet、大招 Ultimate、普攻 Basic Attack、潮位 Tide Level。`npm test` 的 i18n 檢查會擋下譯文殘留中文、佔位符不符，以及生物／技能／能力卡等資料缺譯。
2. **角色、劇情、美術都必須是原創**，不能模仿任何現有作品。
3. **每次改動都要發一個新版本**（見第 6 節），在 `changelog.json` 最上面加一筆，寫給玩家看得懂的說明。
4. **不要做這些事**（作者明確說過不要）：
   - 畫面切換的浪花轉場（已經拿掉了，不要再加回來）
   - 角色待機動畫太快：每格 0.3 秒（水母、星砂仔 0.36 秒），不要照美術建議改快
   - 霸主、守護者、統領者、神之手可以被抽到、抓到、孵出來（只有「神之手」事件能給霸主／守護者）
   - 角色跨區域出現：**每個角色只屬於一個區域**
5. **各區域的野生夥伴數量**：N 4–7、B 3–6、A 2–5、S 2–4、SSR 2–4（目前每區都是 13 種：4/3/2/2/2）。
6. **新美術匯入前一定要檢查瑕疵**：光暈、半透明邊、白色部分被吃掉、6 格底部沒對齊。匯入後要在戰鬥、圖鑑、棲息灣、港口實際截圖看過。
7. 需要**新角色設計**時，要先跟作者說清楚（數量、為什麼需要），寫成美術需求放在 `art-pack/`。

## 3. 指令

```bash
npm install
npm run dev        # 開發伺服器（http://localhost:5173/）
npm run build      # 型別檢查＋打包到 dist/（發版前一定要過）
npm run preview    # 預覽打包結果
```

檢查工具（在專案根目錄執行，見第 7 節）：

```bash
npx tsx tools/sim/fuzzdom.ts     # 4000 場隨機對戰，不能有錯誤
npx tsx tools/sim/audit2.ts      # 技能／角色／美術缺漏檢查
```

## 4. 程式架構

```
src/
  main.tsx              進入點：等 artReady 之後才 render
  styles.css            全部樣式（像素風 UI、--u 是一個場景像素在螢幕上的大小）
  data/                 純資料
    creatures.ts        角色表 FORMS、各區域野生名單 *_POOL、特性 ABILITIES
    evolutions2.ts      第二波進化（26 個）
    new44.ts            第三波：44 條區域專屬進化線（104 個形態）
    skills.ts           技能表 SKILLS、場地 FIELDS
    boons.ts            能力卡
    held.ts             攜帶道具
    domains.ts          神秘區域的領域效果
    changelog.json      更新紀錄（版本號就是第一筆；正式版前的舊紀錄在根目錄 changelog-history.json）
  game/                 遊戲規則（不碰畫面，可以在 Node 跑模擬）
    battle.ts           戰鬥引擎：createBattle、resolveTurn、aiChoose、傷害與異常（外面一律從這裡匯入）
    battleUlt.ts        大招：能量條、施放前後的效果、大招領域（battle.ts 會一起匯出）
    battleFinal.ts      最終決戰：resolveFinal、召喚、漁夫的釣竿、大絕招（battle.ts 會一起匯出）
    creature.ts         Mon、能力值、經驗、進化、makeMon
    run.ts              一趟冒險：海域 ZONES、航線、遭遇、商店、存檔
    meta.ts             永久進度：珍珠、棲息灣、設施、成就、招募
    eggs.ts / events.ts / guardian.ts / capture.ts / rng.ts
  render/               Canvas 繪圖
    scene.ts            所有場景（海面、戰鬥、釣魚、海圖、港口…）、站位 monSlot
    pixel.ts            角色繪製 drawSprite（快取、換色、色違、整體浮動）
    art.ts              美術載入（延後載入，見第 8 節）
    vfx.ts              技能特效（三層圖集＋定位）
    evo.ts / eventArt.ts / fx.ts
  ui/                   Preact 畫面
    App.tsx             畫面流程（Screen 狀態機）、背景音樂切換
    layout.tsx          GameScreen、SceneCanvas（2 倍解析度、兩側延伸 bleed）
    Battle.tsx          戰鬥畫面（事件播放、1 對 2、選單）
    BattleParts.tsx     戰鬥畫面的零件：血條框 HudBox、資料面板、霸主登場／打倒畫面、釣竿動畫
    lazy.tsx            用到才載入的畫面（戰鬥、抽卡、結局；App.tsx 會在背景預先下載）
    Screens.tsx         主畫面、海圖、港口、圖鑑、結算…
    其他：AfterBattle、Fishing、Gacha、Bay、Egg、GodHand、Finale、Special、Treasure
  audio/                Web Audio 即時合成的音樂與音效（沒有音檔）
  art/                  美術（見第 5 節）
dev/                    開發用頁面（美術匯出、特效總表、接縫檢查）
tools/sim/              Node 模擬與檢查腳本
art-pack/               給美術的需求文件與舊素材
```

### 畫面座標

- 場景邏輯大小是 **256×144**，畫布用 **2 倍解析度**（`RES = 2`）繪製。
- 寬螢幕時左右會延伸 `view.bleed` 像素。**全畫面的填色、變暗層一定要從 `-view.bleed` 畫到 `W + view.bleed`**，不然會出現黑邊。可以用 `dev/seams.html` 檢查。
- 戰鬥站位在 `scene.ts` 的 `BATTLE` 和 `monSlot()`。霸主專屬版（世界大小 96）會自動縮小並調整位置。

### 存檔（localStorage）

- `tidehunter.run.v4`：目前的冒險
- `tidehunter.meta.v1`：珍珠、棲息灣、設施、成就
- `tidehunter.dex.v1`：圖鑑、打倒過的霸主、傳說紀錄
- 改資料結構時要相容舊存檔（新欄位一律用可選欄位）

## 5. 資料與美術的規格

### 角色

- 一個形態一筆 `Form`（`creatures.ts` 的介面）：id、名字、稀有度 N/B/A/S/SSR、階段 1/2/3、屬性、種族值、特性、學習表 `learn`、進化 `evolve`。
- 學習表會**沿著進化線累積**（進化後的型態只要寫新學的招）。
- `secret: true` 的不會出現在圖鑑和招募（統領者、神之手）。
- 霸主與守護者列在 `meta.ts` 的 `ZONE_BOSSES`。8 隻的稀有度都是 SSR；`bossRarity` 記著原本的稀有度，當敵方霸主（`boss: true`）時能力值和經驗仍用它計算，所以霸主戰難度不變，玩家用神之手拿到後才是 SSR 能力值。

### 角色美術

- `src/art/sprites/<代號>.png`（主圖）、`src/art/shiny/<代號>.png`（色違），6 格橫排。
- 每格是世界大小的 **2 倍**：一般 96×96（世界 48）、完全體 128×128（世界 64）、霸主專屬版 192×192（世界 96）。
- `src/art/sprite_manifest.json`：每個代號的 `logical`（世界大小）、`frame`（每格像素）、`sockets`（特效定位點）、`idle`（整體上下浮動，可選）。
- 最低點貼齊每格底部往上 2 像素，6 格一致。

### 技能特效

- `src/art/vfx/<技能代號>/back.png、front.png、particles.png`，每張 768×312（192×104 × 4×3 格，100ms／格）。
- `src/art/vfx_skills.json`：定位方式（style、socket、位移）；`src`＋`hue` 代表借用別招的圖再換色；`r: 'eclipse'` 是統領者的特效。

## 6. 發版流程（每次改動都要做）

1. 在 `src/data/changelog.json` **最上面**加一筆：`{ "version": "x.y.z", "date": "YYYY-MM-DD", "items": ["給玩家看的說明", …] }`
   - **不要在更新通知（含英文翻譯）或遊戲裡的任何玩家看得到的文字，提到專屬夥伴、授權帳號、配發等內容**（神之手夥伴、默旭夥伴版只有特定帳號有）。相關改動寫成「連線對戰調整」「部分夥伴能力調整」這類籠統說法。
   - 更新通知只寫玩家看得到的重點，每項一句短句，**不超過 25 字左右**（不列招式效果細節、數值、內部做法），一版最多 3 項。
   - 更新通知中的神之手相關項目一律用通用說法。
   - 小修正加第三碼，新功能加第二碼，大改版加第一碼
   - **2026-12-03 起是正式版，版本號從 `1.0.0` 重新算**（下一版是 1.0.1、1.1.0……，不要再接 3.x）。正式版之前的 146 筆紀錄搬到專案根目錄的 `changelog-history.json`，只留在專案裡、不打包進遊戲，玩家看不到；不要再把舊紀錄放回 `changelog.json`。
   - 可以加 `"title"`（例如 `"正式版 v1.0.0"`），更新通知會用它當標題，沒有就顯示 `v版本號`。
2. `npm run build` 必須通過
3. `npm test` 必須通過（型別＋戰鬥、大招、最終決戰、結算、每日挑戰、霸主不外流、遭遇的檢查，約 20 秒）
4. commit 後推到 `main`，GitHub Actions 會**先跑 `npm test`**，通過才打包部署（約 1 分鐘）；失敗的話不會上線，到 GitHub 的 Actions 頁面看哪一項失敗
5. 玩家端會自動偵測新版本並提示更新

## 7. 測試與檢查工具

| 工具 | 用途 |
|---|---|
| `npm test` | **部署前一定要過**：型別檢查＋ fuzzdom、ults、final-phases、oracle、settlement、daily、bossaudit2、encsim、pvp、accounts、board 一起跑（`tools/test.sh`），任何一項失敗就停止 |
| `npm run stress` | 壓力測試：真的開瀏覽器亂點、連點各個畫面，抓當機、空白、卡死、壞存檔，以及重要畫面被連點跳過。要先開 `npm run dev` 和 `npx tsx server/dev.ts`；只測幾個畫面用 `npm run stress -- boss,full 30`，說明在 `tools/stress.cjs` 開頭 |
| `npx tsx tools/sim/fuzzdom.ts` | 4000 場隨機對戰（含領域），抓錯誤和無限迴圈 |
| `npx tsx tools/sim/audit2.ts` | 技能都有特效、都有人學、角色都有主圖和色違 |
| `npx tsx tools/sim/zonestat.ts` | 各區域各稀有度的野生夥伴數量 |
| `npx tsx tools/sim/encsim.ts` | 每區模擬釣魚 600 次，不能出錯、不能出現別區的形態 |
| `npx tsx tools/sim/bossaudit2.ts` | 霸主／守護者不會被抽到或孵出來 |
| `npx tsx tools/sim/evoaudit.ts` | 進化線檢查 |
| `npx tsx tools/sim/finalsim4.ts` | 最終決戰勝率（目標約 35–45%） |
| `npx tsx tools/sim/ghsim.ts` | 神之手存活率（目標約 90%） |
| `npx tsx tools/sim/accounts.ts` | 帳號系統：註冊（含繼承進度）、登入、密碼錯太多次上鎖、存檔衝突、登出、改密碼 |
| `npx tsx tools/sim/board.ts` | 排行榜：從存檔算成績、排序、同分先達成者在前、紀錄只會變快、假資料過濾、不露出帳號 |
| `npx tsx tools/sim/pvp.ts` | 連線對戰：兩個假玩家打完整場、逾時、認輸、斷線重連、道具與裝備、不合法的隊伍 |
| `npx tsx tools/sim/ults.ts` | 大招檢查：每招都能放、能量條會集滿、敵方只有霸主／守護者會放 |
| `npx tsx tools/sim/difficulty.ts` | 各海域霸主＋最終決戰在 ★0～★5 的勝率表（電腦操作、不用道具） |
| `dev/fxgrid.html` | 開發伺服器上打開，看所有技能特效的關鍵格（`?only=代號,代號`） |
| `dev/seams.html` | 自動找出場景兩側延伸區的接縫（黑邊） |
| `dev/export-all.html` | 匯出全部美術給美術調整 |

防誤觸與補救（新增畫面時要一起想）：
- 有重要訊息或選項的新畫面：加進 `App.tsx` 的 `HOLD_TAPS`；同一個畫面裡換步驟，放 `<TapGuard on={步驟} />`（`src/ui/tapGuard.ts`，剛出現約 0.4 秒不收點擊）。
- 手機返回鍵：`src/ui/BackKey.tsx`。會先關視窗（視窗要能用 Esc 關），冒險和對戰中會先問；一般選單加進 `BACK_HOME` 就直接回主選單。
- 畫面出錯或載不到：`src/ui/Recover.tsx` 顯示「重試」和「回主選單」。

畫面測試：專案用 Playwright（`require('playwright')`）開手機橫向尺寸實際點流程、截圖檢查。

開發用網址參數（只在 `npm run dev` 有效）：
- `?enc=形態代號&lv=等級`：下一次釣魚必定遇到這隻
- `?field=storm`：戰鬥直接顯示場地特效
- `?finalhp=1`：最終決戰統領者開場只剩 1 HP（測第二條血）
- `?godhand`：打倒霸主後必定出現神之手

## 8. 效能注意事項

- **角色圖是延後載入的**：開場只等存檔裡會看到的角色，其他在背景下載。`spriteArt(id)` 拿不到圖時會自動插隊下載；需要確定圖已經好了的地方用 `ensureSprite(id)`。
- **不要在每一格畫面逐像素 `fillRect`**（以前海圖迷霧這樣做，手機掉到 10 FPS）。要畫大量像素時，先寫進 `ImageData` 存成快取，再整張貼上。
- 用手機 CPU 慢 4 倍的條件量 FPS，目標每個畫面都在 55 FPS 以上。

## 9. 遊戲系統速查

- **一趟冒險**：碧藍淺灘 → 冰封峽灣／熔岩裂谷（二選一）→ 電子海域／深淵（二選一）→ 最終決戰「統領者・潮汐默旭」。每片海域 10 站，最後一站是霸主。
- **難度**：第二片海域對手攻防 +10%、第三片 +20%，神秘區域再 +10%。潮位每升一級，敵方傷害、防禦、生命各乘以 1.15。霸主與守護者的生命翻倍。
- **神秘區域**：聖林域、無稽區、域核區域，從航線上的入口進去，有領域效果（敵我都受影響，敵人效果較弱），打倒守護者拿獎勵。
- **最終決戰**：三條血。第二階段召喚霸主並獲得 500% 生命的護盾，護盾會吸收傷害，扣到 0 就會破裂，擊倒協戰霸主也會解除。打空第二條血並擊倒協戰霸主後進入第三階段。第三階段生命翻倍，有屬性攻擊對所有屬性都是 2 倍剋制。第一、二條血每 8 回合施放「五海歸一・默海破曉」（打中的那隻同時中兩種異常，異常存在 `status2`），第三條血每 5 回合施放「萬海歸寂」；兩個大招施放前都會出現招式大字。第二階段起可用「漁夫的釣竿」：進入第二條血時立即可用，之後每 15 回合一次，對手每一隻受到最大 HP 10% 傷害、攻擊防禦各 −2，我方全隊攻擊、防禦、速度各 +1。第三條血打到一半時各 50% 吸收太陽（曜日臨海：統領者火 ×1.3、灼傷機率加倍／我方水 ×1.3）或月亮（玄月沉海：統領者防禦 +20%、冰凍機率加倍／我方暗必中、暴擊 +15%），整場一次，存在 `FinalState.celestial`；背景由 `drawSunMoonSea` 的 tone（-1 全月～1 全日）與 eclipse 控制。最終決戰從第 40 回合起我方回復減半（其他戰鬥是第 20 回合）。
- **大招**：只有 S、SSR 完全體與霸主／守護者有（`src/data/ults.ts`，企劃在 `企劃/完全體大招清單.md`）。能量條存在 `Mon.ult`（0–100），命中 +8～12、暴擊或效果絕佳再 +5、被打依傷害 ×50%（至少 +5），同一趟冒險保留。集滿時我方血條框出現「大招」按鈕（`slot: -3`），施放前出現招式大字。敵方的 S、SSR、霸主、守護者都會集氣施放（收服時能量歸零）。特效暫時借用 `vfx_skills.json` 裡的 `ult_<角色代號>`（`src` 指到別招）。大招一定命中。敵方集氣速度 ×0.5（`ULT_GAUGE.enemy`）。大招領域（熔岩地面、星空、聖林庇護）存在 `BattleState.zones`，跟一般場地分開。39 招都已實作；新增有大招的角色時，把它加進 `ULTS` 才會有能量條。原初改寫用 `BattleState.nulled` 讓特性失效（battle.ts 裡的 `hasAb` 會檢查）；時之逆流用 `BattleState.hpLog`。
- **神之手**：打倒霸主後 0.5% 出現，可以犧牲兩隻夥伴換霸主，或撐過 20 回合。
- **潮汐卵**：打倒霸主／守護者／金寶箱時機率拿到，出海幾次後孵化，有失敗率，可用珍珠暖蛋。
- **港口**：設施升級、招募（抽夥伴）、成就與稱號；**棲息灣**：帶回來的夥伴，可選出航夥伴。

## 9.5 連線對戰（PVP）

- **規則與通訊格式**：`src/game/pvp.ts`（房間設定、隊伍檢查、建立夥伴、視角翻轉、訊息格式）。
- **房間＋裁判**：`src/game/pvpRoom.ts`。伺服器用同一份戰鬥引擎算結果，玩家只送「選了什麼」。時間到自動出招（30 秒）、斷線 60 秒內可以重連；沒有回合上限，第 20 回合起雙方回復量減半。霸主、守護者可以帶。
- **伺服器外殼**：`server/dev.ts`（本機測試，`npx tsx server/dev.ts`，ws://localhost:8787）、`server/worker.ts`（Cloudflare Workers ＋ Durable Objects，設定在 `wrangler.toml`）。
- **遊戲端**：`src/net/pvpClient.ts`（連線、自動重連）、`src/game/pvpLocal.ts`（存好的隊伍、珍珠押金、戰績）、`src/ui/Pvp.tsx`（選單、大廳、隊伍與技能設定、結果）。戰鬥畫面沿用 `Battle.tsx`，傳入 `pvp` 這個 driver 後改成由伺服器結算。
- **引擎的 `BattleState.pvp`**：雙方規則對等（敵方集氣 ×0.5、只有我方回復減半這類規則會關掉），訊息改成「玩家名的 夥伴名」，不分我方／對手。每個玩家收到的戰況都翻轉成自己是 side 0。
- **版本**：伺服器版本就是 `changelog.json` 第一筆，玩家版本不同會被擋下。所以伺服器跟著每次發版一起部署（`deploy.yml` 的 `pvp-server`）。
- **上線設定**（只要做一次）：GitHub → Settings → Secrets and variables → Actions
  - Secrets：`CLOUDFLARE_API_TOKEN`（權限：Workers Scripts 編輯）、`CLOUDFLARE_ACCOUNT_ID`
  - Variables：`PVP_URL` ＝ 伺服器網址改成 wss，例如 `wss://tide-hunter-pvp.<帳號>.workers.dev`
  - 沒設定的話伺服器不會部署，主畫面也不會出現「連線對戰」。
- **專屬夥伴（神之手夥伴 `godhand_companion`、潮汐・默旭 `tide_moxu`）**：只有授權帳號能帶進連線對戰。遊戲連線時 `hello.auth` 帶帳號登入憑證；伺服器（`server/hub.ts` 的 `accountAuthorizer`）向帳號系統的 `check` 確認憑證有效、帳號名稱等於環境變數 `TIDE_COMPANION_GIFT_ACCOUNT`，房間的玩家才會有 `exclusive`，`checkEntry` 才放行（`PVP_EXCLUSIVE`）。其他隱藏角色（神之手事件版、默旭第三形態）一律不能直接上場。
  - **始祖 `origin`**：帳號系統記下每隻的棲息灣編號與四枚結晶（`originGrants`），`check` 帶出 `origins`，房間用 `originsMatch` 逐隻核對，改存檔換結晶會被擋。公平競技不能用，也不能帶攜帶道具。
  - 連線對戰的默旭會設成 `moxuGift`，兩個大招都能用：五海歸一，以及日月御潮・覺醒（`MOXU_TRANSFORM_SLOT`，變成第三形態後有日月同天）。
- **本機測試**：`npx tsx server/dev.ts` 再 `npm run dev`，開兩個瀏覽器分頁互打。檢查：`npx tsx tools/sim/pvp.ts`（已包含在 `npm test`）。

## 9.6 帳號與雲端存檔

- **可免登入試玩一場**（有設定 `PVP_URL` 時）。登入頁 `src/ui/Login.tsx` 提供試玩入口，網址可加 `?lang=en` 直接顯示英文。試玩使用同一份本機進度，第一場戰後結算完成或全隊倒下時回到註冊頁。註冊可把試玩進度帶入新帳號並接著遊玩。
- **伺服器**：`server/accounts.ts`（規則全在這裡，可單獨測試）。Cloudflare 上每個帳號是一個 Durable Object `Account`（`wrangler.toml` 的 `ACCOUNTS`，migration `v2`）；本機 `server/dev.ts` 用記憶體。API 都是 `POST /api/<register|login|load|save|logout|password>`，登入後帶 `Authorization: Bearer <token>`。
  - 密碼用 PBKDF2-SHA256（加鹽、2 萬次）存；錯 10 次鎖 5 分鐘；一個帳號最多 8 個登入中的裝置；改密碼會讓其他裝置登出。
  - 存檔只收 `tidehunter.*` 的字串，最大 1.5MB。每次存檔 `rev` +1；送上來的 `baseRev` 跟雲端不同 → 409，遊戲端改用雲端的進度（避免兩台裝置互相蓋掉）。
- **遊戲端**：`src/net/account.ts`。進度照樣存 localStorage（離線也能玩），它攔截 `localStorage.setItem/removeItem`，同步清單 `SYNC_KEYS`（meta、dex、run、tips、pvp.name）有變就 3 秒後上傳；切到背景、每 30 秒也會補傳。開遊戲時先 `pull()` 拿雲端最新的。**新增需要跨裝置保留的存檔 key 時，記得加進 `SYNC_KEYS`**；音效、速度這類裝置設定不要加。
- 還沒上傳的變更會記在登入資料的 `dirty`（重新整理、關頁面也記得），下次開遊戲先補傳；關頁面時用 `keepalive` 送出。
- **公開暱稱**：玩家自己取的名字存在 `tidehunter.pvp.name`（`pvpLocal.ts` 的 `pvpName/setPvpName`，最多 12 字），會跟著帳號同步。首頁左上角可以改暱稱、改密碼、登出。排行榜和連線對戰使用公開暱稱。未取名或沿用舊版帳號預設值時會改用匿名暱稱。
- 登出會等現有的上傳完成，補送等待期間的變更，確認成功才清掉本機進度。網路上傳失敗時保留本機進度。忘記密碼目前沒辦法找回。

## 9.7 關於頁

- **關於頁** `public/about.html`（靜態頁，網址 `/tide-hunter/about.html`，截圖在 `public/about/`）：遊戲介紹、聯絡方式、服務條款、隱私權政策。註冊頁有連到這裡。**改了遊戲收集的資料（例如新增存檔欄位、加分析工具）要同步更新隱私權政策和頁尾日期。**

## 9.75 排行榜

- 兩個榜：**★5 最快通關**（遊玩時間）、**圖鑑收服數**。首頁「排行榜」（`src/ui/Board.tsx`）。
- **遊玩時間**：`src/game/playtime.ts`。畫面開著、而且最後一次點擊／按鍵後 90 秒內才計時；切到背景、關網頁、鎖屏暫停。每次 `saveRun` 把新增的時間加進 `run.playMs`；新冒險（`newRun`）會先 `resetPlayed()`，首頁的時間不算。打倒統領者（`finale` 變成 ending）那次存檔後時間固定（`playDone`）。只有新版開始的冒險有 `timed`；每日挑戰不計。
- 回港結算時，★5、非每日、`finale === 'won'` 的冒險把最快時間記到 `meta.best5`。
- **伺服器**：`server/board.ts`。帳號存檔成功（`save`／`register`）時，`Account` 從存檔算出名字、`best5`、圖鑑數，交給 Durable Object `Board`（migration `v4`）。`GET /board` 回傳兩個榜的前 50 名；帶登入憑證時先向帳號確認憑證（`check`），才附上自己的名次。只公開遊戲名字，不公開帳號。少於 5 分鐘的通關、超過 400 種的圖鑑視為假資料不列入。
- 成績是玩家自己的存檔算的，改存檔的作弊擋不完全，有明顯異常的再處理。

## 9.8 推廣素材

- `推廣/推廣文案.md`：各平台的發文文案；`推廣/素材/`：宣傳影片、動圖、海報、截圖。
- 分享預覽：`index.html` 的 `og:*` 標籤，圖片是 `public/og.jpg`（1200×630）。遊戲畫面大改時記得重新截圖。

## 10. 和另一個 AI 同時開發

- 兩邊都直接用同一個 GitHub 儲存庫，**開始工作前先 `git pull`**，做完馬上 commit、push。
- 版本號以 `changelog.json` 最上面一筆為準，push 前再確認一次有沒有被另一邊用掉。
- 同一時間盡量不要兩邊都改同一個大檔案（`Battle.tsx`、`scene.ts`、`creatures.ts`、`styles.css`），容易衝突。
- 如果拿到的是壓縮包而不是儲存庫：改完之後把整個資料夾（不含 `node_modules`、`dist`）壓縮傳回來，或直接推到儲存庫的新分支。
