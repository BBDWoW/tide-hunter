import { chapterStory } from '../game/story';
// 最終大Boss：統領者・潮汐默旭的登場劇情、打倒後的結局劇情
import { ensureSprite } from '../render/art';
import { MOXU_ASCENDED } from '../data/moxu';
import { useEffect, useRef, useState } from 'preact/hooks';
import { sfx, type SfxId } from '../audio/engine';
import { FORMS, recolorOf } from '../data/creatures';
import { FINAL_BOSS, zoneOf, type RunState } from '../game/run';
import { formOf } from '../game/creature';
import { animFrame, drawSprite, PAL, spriteSize } from '../render/pixel';
import { drawSea, drawSunMoonSea, type ThemeId } from '../render/scene';
import { drawStoryHarbor } from '../render/storyScene';
import { fx } from '../render/fx';
import { GameScreen, SceneCanvas, Win, type Viewport } from './layout';
import { MenuItem } from './Screens';
import arrivalUrl from '../art/story/arrival.png';
import recognitionUrl from '../art/story/recognition.png';

type Ctx = CanvasRenderingContext2D;
const W = 256, H = 144;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** 畫統領者：置中、底部對齊 y；dark = 0..1 變成黑色剪影的程度 */
function moxu(c: Ctx, t: number, cx: number, by: number, scale: number, alpha = 1, dark = 0, form = FINAL_BOSS) {
  const f = FORMS[form], size = spriteSize(f.sprite);
  const foot = Math.min(by, 87);
  scale = Math.min(scale, (foot - 9) / size);
  const n = size * scale;
  const x = Math.round(cx - n / 2), y = Math.round(foot - n + Math.sin(t * 1.6) * 2);
  const fr = animFrame(f.sprite, t, 0);
  if (dark < 1) drawSprite(c, f.sprite, PAL[f.pal], x, y, { f: fr, scale, alpha: alpha * (1 - dark), recolor: recolorOf(form, false) });
  if (dark > 0) drawSprite(c, f.sprite, PAL[f.pal], x, y, { f: fr, scale, alpha: alpha * dark, tint: '#04060f' });
}

/** 合照依照體型縮放，在碼頭上為每位夥伴留出輪廓和落腳空間。 */
function drawPartyPortrait(c: Ctx, t: number, run: RunState) {
  const portraits = run.party.slice(0, 6).map(mon => {
    const form = formOf(mon), logical = spriteSize(form.sprite);
    return { mon, form, logical, size: Math.min(logical, 67) };
  });
  const foot = 82, gap = 6;
  const span = portraits.reduce((sum, actor) => sum + actor.size, 0);
  const gaps = gap * (portraits.length - 1);
  const scale = Math.min(1, (232 - gaps) / span);
  let left = (W - span * scale - gaps) / 2;

  c.fillStyle = '#563747'; c.fillRect(8, foot + 1, 240, 5);
  c.fillStyle = '#956558'; c.fillRect(8, foot - 2, 240, 3);
  c.fillStyle = '#c78f6b';
  for (let x = 10; x < 247; x += 8) c.fillRect(x, foot - 2, 6, 1);
  c.fillStyle = '#513345';
  for (let x = 15; x < 247; x += 32) c.fillRect(x, foot + 4, 3, 15);

  portraits.forEach(({ mon, form, logical, size }, index) => {
    const width = size * scale;
    c.fillStyle = '#453042aa';
    c.fillRect(Math.round(left + width * .15), foot - 1, Math.round(width * .7), 2);
    drawSprite(c, form.sprite, PAL[form.pal], left, foot - width + Math.sin(t * 1.8 + index) * 1.2, {
      f: animFrame(form.sprite, t, index), scale: width / logical, idle: false, recolor: recolorOf(mon.form, mon.mutant),
    });
    left += width + gap;
  });
}
/** 整個畫面蓋一層顏色 */
function veil(c: Ctx, col: string, a: number) { if (a <= 0) return; c.globalAlpha = a; c.fillStyle = col; c.fillRect(-200, 0, W + 400, H); c.globalAlpha = 1; }
/** 往上飄的光點 */
function motes(c: Ctx, t: number, n: number, col: string, x0 = 0, w = W) {
  for (let i = 0; i < n; i++) {
    const y = H - ((t * (10 + rnd(i) * 14) + rnd(i + 3) * H) % (H + 10));
    c.globalAlpha = 0.35 + 0.5 * rnd(i + 7); c.fillStyle = col;
    c.fillRect(Math.round(x0 + rnd(i + 1) * w + Math.sin(t + i) * 3), Math.round(y), rnd(i + 2) < 0.3 ? 2 : 1, rnd(i + 2) < 0.3 ? 2 : 1);
  }
  c.globalAlpha = 1;
}
/** 從海面升起的水牆 */
function waterWall(c: Ctx, t: number, p: number) {
  const top = 92 - ease(p) * 110;
  for (let x = -200; x < W + 200; x += 4) {
    const wob = Math.sin(x * 0.08 + t * 3) * 3 + Math.sin(x * 0.21 - t * 2) * 2;
    const y = Math.round(top + wob);
    if (y >= 92) continue;
    const g = c.createLinearGradient(0, y, 0, 92);
    g.addColorStop(0, 'rgba(160,235,255,0.95)'); g.addColorStop(0.15, 'rgba(40,120,190,0.85)'); g.addColorStop(1, 'rgba(8,30,70,0.9)');
    c.fillStyle = g; c.fillRect(x, y, 4, 92 - y);
  }
}

/** img：這一頁要疊上的劇情動畫（美術畫的 APNG，播一次） */
interface Page { art: (c: Ctx, t: number, run: RunState) => void; lines: string[]; speaker?: string; sound?: SfxId; img?: 'arrival' | 'recognition' }
const STORY: Record<'arrival' | 'recognition', string> = { arrival: arrivalUrl, recognition: recognitionUrl };

const VOID_CLUE = 'Ren 把船頭轉向那盞一直亮著的港燈：「海翻過來的時候，它也沒有移動。潮門打開後，我們就跟著它帶船回去。」';
const VOID_REPLY = '「那盞燈，我也記得。你們若能在浪裡守住彼此，我就打開潮門。」';
const MAIN_SEA_CLUE = {
  cyber: 'Ren：「主機海皇留下了祢的指令。系統回報平安，歸航紀錄卻是零艘。」',
  abyss: 'Ren：「冥海巨鯨還記得祢等船回港的那一夜。只要每座潮門都能再聽見自己的鐘聲，船就有路回來。」',
} as const;
const FOG_FLEET_HOME = '霧裡又響起熟悉的笛聲。Ren 抬起頭：「是霧笛團。他們找到回家的路了。」';

const CLUE = {
  forest: 'Ren 把刻著船名的樹皮放到船頭：「你看。岸上的人一直記得這些船。」',
  core: 'Ren 把核心的紀錄攤開：「這上面寫著，再多停一天，就有更多船找不到回港的路。」',
} as const;

const INTRO: Page[] = [
  { sound: 'debuff', lines: ['你沿著逆流來到潮門的交會處，海面忽然靜止。', '港口的燈還亮著，可是一艘回家的船也看不見。'],
    art: (c, t, run) => { drawSea(c, t * 0.05, zoneOf(run).theme as ThemeId); veil(c, '#050814', 0.35 + 0.2 * clamp(t / 2)); } },
  { sound: 'enrage', lines: ['五片海的浪同時往上倒流。', 'Ren 咬住你的袖口：「就是這裡。有人把五座潮門都拉回了同一刻。」'],
    art: (c, t, run) => { drawSea(c, t * 0.2, zoneOf(run).theme as ThemeId); veil(c, '#050814', 0.5); waterWall(c, t, t / 2.2); motes(c, t, 24, '#bdf2ff'); } },
  { sound: 'reveal', speaker: '？？？', img: 'arrival', lines: ['「你們跟著退潮的聲音，居然一路找到了這裡。」', '水牆的中央，有什麼巨大的東西睜開了眼睛。'],
    art: (c, t) => { c.fillStyle = '#06142e'; c.fillRect(-200, 0, W + 400, H); waterWall(c, t, 1); motes(c, t, 30, '#7fd8ff'); } },
  { sound: 'fanfare', speaker: '潮汐・默旭', lines: ['「我是潮汐・默旭。那場風暴差點吞了整個港口，所以我讓五座潮門停了下來。」', '「我聽見你們一路帶來的證詞。但若現在開門，風暴也會一起回來。你們憑什麼能引它離港？」'],
    art: (c, t) => { c.fillStyle = '#06142e'; c.fillRect(-200, 0, W + 400, H); waterWall(c, t, 1); moxu(c, t, W / 2, 92, 1.5, 1, Math.max(0, 0.85 - t * 0.9)); motes(c, t, 40, '#ffe7a0'); veil(c, '#ffffff', Math.max(0, 0.7 - t * 1.4)); } },
  { sound: 'heal', speaker: '潮汐・默旭', lines: ['「讓我看看，你們能不能在那股潮裡守住彼此。若能做到，我就和你們一起開門。」', '（夥伴們重新振作起來：全隊回復一半 HP，倒下的夥伴也醒了。）'],
    art: (c, t) => { c.fillStyle = '#06142e'; c.fillRect(-200, 0, W + 400, H); waterWall(c, t, 1); moxu(c, t, W / 2, 92, 1.5, 1); motes(c, t, 50, '#9cf5b8'); } },
];

const ZONE_ORBS = ['#7fe3ff', '#d8f4ff', '#ff8a3a', '#5ff1ff', '#9a7aff'];
const ENDING: Page[] = [
  { sound: 'reveal', lines: ['日月從默旭身後分離，兩座潮壁落回海面。', '日月御潮之姿隨著金色與銀藍的光退去。'],
    art: (c, t) => {
      const fade = ease(t / 2.8);
      drawSunMoonSea(c, t, 1 - fade);
      veil(c, '#06142e', fade * .55);
      moxu(c, t, W / 2, 80 + fade * 7, 1.45, 1 - fade, 0, MOXU_ASCENDED);
      moxu(c, t, W / 2, 92, 1.4, fade);
      motes(c, t, 24, '#ffdda0'); motes(c, -t - 8, 24, '#a9ddff');
    } },
  { speaker: '潮汐・默旭', lines: ['「最急的一道浪過來時，你仍回頭找你的夥伴。牠也回頭找你。」', '「我以為守住一個時刻，就能守住所有人。你們讓我想起，船是要回家的。」'],
    art: (c, t) => { drawSea(c, t * 0.3, 'abyss'); veil(c, '#0a1b3a', 0.35); moxu(c, t, W / 2, 92, 1.4, 0.75); motes(c, t, 30, '#ffe7a0'); } },
  { speaker: '潮汐・默旭', lines: ['「我去打開五座潮門。你們帶著浪往外海走，替歸航的船留出一條路。」', '「等港燈照到船帆的時候，替我向岸上的人說一聲：潮，回來了。」'],
    art: (c, t) => { drawSea(c, t * 0.3, 'day'); veil(c, '#0a1b3a', 0.25); moxu(c, t, W / 2, 92, 1.4, 0.6 - clamp(t / 6) * 0.3); motes(c, t, 40, '#ffe7a0'); } },
  { sound: 'heal', img: 'recognition', lines: ['潮門一座接一座亮起。默旭送出的潮光分成五道，沿著各自的航線回去。', '你把船頭迎向外海。夥伴們跟著你，最後一道風浪也越過了港口。'],
    art: (c, t) => {
      drawSea(c, t * 0.3, 'day'); veil(c, '#0a1b3a', 0.2);
      ZONE_ORBS.forEach((col, k) => {
        for (let i = 0; i < 14; i++) {
          const p = clamp((t * 0.45 - i * 0.04)), ang = -Math.PI + (k + 0.5) * (Math.PI / ZONE_ORBS.length);
          const x = W / 2 + Math.cos(ang) * p * 150 + Math.sin(i * 3 + t) * 4, y = 74 + Math.sin(ang) * p * 90 + i * 0.6;
          c.globalAlpha = (1 - p) * 0.9; c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), i % 4 ? 1 : 2, i % 4 ? 1 : 2);
        }
      });
      c.globalAlpha = 1;
    } },
  { sound: 'story-harbor', lines: ['天亮了。', '港口的燈照到第一艘回家的船。Ren 趴在船頭數著，一艘、兩艘、三艘。'],
    art: (c, t) => { drawStoryHarbor(c, t, t, 'return'); veil(c, '#090e24', Math.max(0, .36 - t * .27)); } },
  { lines: [], art: (c, t, run) => {
    drawStoryHarbor(c, t, 4, 'return'); veil(c, '#0a1430', 0.29);
    drawPartyPortrait(c, t, run);
    motes(c, t, 20, '#fff3c0');
  } },
];

const RETREAT: Page[] = [
  { sound: 'bossdown', speaker: "潮汐・默旭", lines: ["「這一回，潮還不能交給你們。」", "默旭把即將翻覆的小船托回浪面，鬆開一道只夠一艘船通過的水門。"],
    art: (c, t) => { drawSunMoonSea(c, t, -0.85); veil(c, '#101426', .45); moxu(c, t, W / 2, 92, 1.35, .7); } },
  { sound: 'reveal', speaker: "Ren", lines: ["「先回家。我會替你記住這條路，到港前一隻也不能少。」", "Ren 把鬆掉的纜繩繫回你的手邊，你和夥伴們順著那道水門返回。"],
    art: (c, t) => { drawSea(c, t * .7, 'abyss'); veil(c, '#0d1737', .3); motes(c, t, 21, '#a8d9ff'); } },
  { speaker: "旁白", lines: ["港燈只照到你們這一艘船。潮門仍然緊閉，遠處的船還沒有回家。", "Ren 跳回船頭：「等下一次潮水吧。」你握著釣竿，直到小船靠岸。"],
    art: (c, t) => { drawStoryHarbor(c, t, t, 'retreat'); } },
];

/** 劇情：一頁一頁播，點一下或按「繼續」換頁 */
export function Finale({ vp, run, mode, onDone }: { vp: Viewport; run: RunState; mode: 'intro' | 'ending' | 'retreat'; onDone: () => void }) {
  useEffect(() => {
    void ensureSprite(FINAL_BOSS);
    if (mode === 'ending') {
      void ensureSprite(MOXU_ASCENDED);
      run.party.forEach(mon => { void ensureSprite(formOf(mon).sprite, mon.mutant); });
    }
  }, [mode, run.party]);
  const pages = mode === 'intro' ? INTRO : mode === 'ending' ? ENDING : RETREAT;
  const [i, setI] = useState(0);
  const start = useRef(-1), page = pages[i];
  const reduced = fx.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fogFleetHome = mode === 'ending' && page.sound === 'story-harbor' && run.story?.fogFleet === true;
  useEffect(() => {
    start.current = -1;
    if (fogFleetHome) sfx('story-foghorn');
    else if (page.sound) sfx(page.sound);
  }, [page, fogFleetHome]);
  const nextPage = () => (i + 1 < pages.length ? setI(i + 1) : onDone());
  const last = i === pages.length - 1;
  const names = run.party.map((m) => formOf(m).name).join('、');
  const clue = run.story?.clue;
  const remembered = clue && clue in CLUE ? CLUE[clue as keyof typeof CLUE] : undefined;
  const hasVoidClue = run.story?.voidClue || clue === 'void';
  const seaClue = run.story && chapterStory(run) === 'watch' && (run.zone === 'cyber' || run.zone === 'abyss')
    ? MAIN_SEA_CLUE[run.zone] : undefined;
  const lines = mode === 'ending' && last
    ? [`你帶著 ${names} 回到早晨出發的地方。這次，港口在等你們。`, 'Ren：「明天還釣魚嗎？我先佔船頭的位置。」']
    : fogFleetHome ? [page.lines[0], FOG_FLEET_HOME]
    : mode === 'intro' && i === 3 && hasVoidClue ? [page.lines[0], VOID_CLUE, VOID_REPLY]
    : mode === 'intro' && i === 3 && seaClue ? [page.lines[0], seaClue, page.lines[1]]
    : mode === 'intro' && i === 2 && remembered && !hasVoidClue ? [...page.lines, remembered] : page.lines;
  return (
    <GameScreen vp={vp} outsideClose={false} dockTall
      overlay={page.img && <img key={`${mode}-${i}`} class="finale-img" src={STORY[page.img]} alt="" aria-hidden="true" />}
      scene={<SceneCanvas draw={(c, t) => { if (start.current < 0) start.current = t; page.art(c, reduced ? 4 : t - start.current, run); }} label={mode === 'intro' ? '統領者登場' : '結局'} />}
      dock={
        <Win class={`finale ${mode}`} title={mode === 'ending' && last ? '終章' : page.speaker ?? (mode === 'intro' ? '最終決戰' : '尾聲')}>
          <div class="finale-text" key={i} aria-live="polite">
            {lines.map((l, k) => <p key={k} style={{ animationDelay: `${k * 0.6}s` }}>{l}</p>)}
          </div>
          <div class="finale-nav">
            <span class="small dim">{i + 1} / {pages.length}</span>
            <MenuItem onClick={nextPage} hot>{last ? (mode === 'intro' ? '迎戰統領者！' : '觀看製作人員') : '繼續'}</MenuItem>
            {!last && run.story?.optional && <MenuItem onClick={onDone}>跳過劇情</MenuItem>}
          </div>
        </Win>
      } />
  );
}
