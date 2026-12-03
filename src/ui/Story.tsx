import { useEffect, useRef, useState } from 'preact/hooks';
import { sfx } from '../audio/engine';
import { FORMS, recolorOf } from '../data/creatures';
import type { StoryPage } from '../data/story';
import { ZONES, type ZoneId } from '../game/run';
import { ensureSprite } from '../render/art';
import { fx } from '../render/fx';
import { animFrame, drawSprite, PAL, spriteSize } from '../render/pixel';
import { drawFishing, drawPort, drawSea, drawTitle, fisherCanvas, view, type FishView } from '../render/scene';
import idle from '../art/companions/ren-idle.webp';
import { GameScreen, SceneCanvas, Win, type Viewport } from './layout';
import { MenuItem } from './Screens';
import './Story.css';

const emptyWater: FishView = { phase: 'choose', power: 0, castT: 0, bobX: 170, shadows: [], sel: 0, spot: 'none', theme: 'sunset' };

function drawPage(c: CanvasRenderingContext2D, t: number, age: number, page: StoryPage, zone: ZoneId, partner?: string) {
  if (page.art === 'port' || (page.art === 'boarding' && age < 1.5)) {
    drawPort(c, t, []);
    const walk = page.art === 'boarding' ? Math.min(1, age / 1.4) : 0;
    const x = Math.round(104 + walk * 40);
    const y = 102 - Math.round(Math.abs(Math.sin(walk * Math.PI * 3)) * 3);
    c.drawImage(fisherCanvas(Math.floor(t * 6) % 25 === 0), x, y, 16, 24);
    if (page.art === 'boarding') {
      c.strokeStyle = '#f4cf86';
      c.beginPath(); c.moveTo(x + 10, y + 13); c.lineTo(x + 23, y - 9); c.stroke();
    }
  } else if (page.art === 'boarding' || page.art === 'renJump' || page.art === 'boat' || page.art === 'reunion') {
    drawFishing(c, t, 0, emptyWater);
    if (page.art === 'reunion' && partner) {
      const form = FORMS[partner], size = spriteSize(form.sprite);
      const rise = 1 - Math.min(1, age * 1.65);
      const y = 80 + Math.round(rise * rise * 12 + Math.sin(t * 2) * 2);
      drawSprite(c, form.sprite, PAL[form.pal], Math.round(150 - size / 2), y - size, {
        f: animFrame(form.sprite, t, 0), recolor: recolorOf(form.id, false),
      });
      c.strokeStyle = 'rgba(184,230,255,.55)';
      c.beginPath(); c.ellipse(150, 83, 13 + 6 * (t % 1), 3, 0, 0, Math.PI * 2); c.stroke();
    }
  } else {
    drawSea(c, t, ZONES[zone].theme);
    if (page.art === 'guardian') {
      const form = FORMS[ZONES[zone].boss];
      const scale = 1.15;
      const size = spriteSize(form.sprite) * scale;
      const by = 91 + Math.round(Math.sin(t * 2) * 2);
      drawSprite(c, form.sprite, PAL[form.pal], Math.round(128 - size / 2), Math.round(by - size), {
        f: animFrame(form.sprite, t, 0), scale, recolor: recolorOf(form.id, false),
      });
      c.fillStyle = 'rgba(139,218,253,.34)';
      for (let i = 0; i < 9; i++) c.fillRect(66 + i * 14, 92 + Math.round(Math.sin(t * 2 - i) * 3), 5, 1);
    }
  }
  c.fillStyle = 'rgba(6,12,36,.13)';
  c.fillRect(-view.bleed, 0, 256 + view.bleed * 2, 144);
}

function StoryRen({ jump }: { jump: boolean }) {
  return <div class={`story-ren${jump ? ' jumps' : ''}`} aria-hidden="true">
    <span class="ren-companion__sprite"><img src={idle} alt="" draggable={false} /></span>
  </div>;
}

export function StoryScene({ vp, pages, zone = 'shallows', partner, endLabel, onDone, onBack }: {
  vp: Viewport; pages: StoryPage[]; zone?: ZoneId; endLabel: string;
  partner?: string; onDone: () => void; onBack?: () => void;
}) {
  const [index, setIndex] = useState(0);
  const since = useRef(0);
  const page = pages[index];
  const last = index === pages.length - 1;
  useEffect(() => { void ensureSprite(FORMS[ZONES[zone].boss].sprite); }, [zone]);
  useEffect(() => { if (partner) void ensureSprite(FORMS[partner].sprite); }, [partner]);
  useEffect(() => { since.current = performance.now(); sfx(page.sound); }, [page]);
  const next = () => last ? onDone() : setIndex(index + 1);
  return (
    <GameScreen vp={vp} outsideClose={false} dockTall
      scene={<SceneCanvas draw={(c, t) => drawPage(c, t, fx.reduce ? 2 : (performance.now() - since.current) / 1000, page, zone, partner)} label="潮汐旅途" />}
      overlay={<>
        {(page.art === 'renJump' || page.art === 'boat' || page.art === 'reunion') && <StoryRen key={index} jump={page.art === 'renJump'} />}
        {onBack && <button class="tool-btn screen-back" onClick={onBack}>離開序章</button>}
      </>}
      dock={<Win class="finale journey-dialogue" title={page.speaker}>
        <div class="finale-text" key={index} aria-live="polite">
          {page.lines.map(line => <p key={line}>{line}</p>)}
        </div>
        <div class="finale-nav">
          <span class="small dim">{index + 1} / {pages.length}</span>
          <MenuItem hot onClick={next}>{last ? endLabel : '繼續'}</MenuItem>
        </div>
      </Win>} />
  );
}

export function StoryChoice({ vp, chapter, onChoose }: { vp: Viewport; chapter: string; onChoose: (watch: boolean) => void }) {
  return <GameScreen vp={vp} scene={<SceneCanvas draw={drawTitle} label={chapter} />} outsideClose={false} panel={
    <Win class="big-panel story-choice" title={chapter}>
      <p>聽聽這一章的故事嗎？</p>
      <MenuItem hot onClick={() => onChoose(true)}>觀看劇情</MenuItem>
      <MenuItem onClick={() => onChoose(false)}>略過本章劇情</MenuItem>
    </Win>
  } />;
}

const CREDITS = [
  ['原案與製作', 'BBDWoW'],
  ['開發協作', 'ChatGPT'],
  ['特別感謝', '每一位踏上潮汐旅途的玩家'],
];

export function StoryCredits({ vp, won, onDone }: { vp: Viewport; won: boolean; onDone: () => void }) {
  const [title, setTitle] = useState(false);
  useEffect(() => { if (title) sfx(won ? 'fanfare' : 'reveal'); }, [title, won]);
  return <GameScreen vp={vp} scene={<SceneCanvas draw={drawTitle} label="航程的最後一頁" />} overlay={
    <section class={`story-credits${title ? ' title-card' : ''}`}>
      {title ? <>
        <h1>潮汐獵手</h1>
        <button class="tool-btn" onClick={onDone}>前往結算</button>
      </> : <>
        <div class={`story-credits-roll${fx.reduce ? ' reduced' : ''}`} onAnimationEnd={() => setTitle(true)}>
          <h2>製作人員</h2>
          <dl>{CREDITS.map(([role, name]) => <div key={role}><dt>{role}</dt><dd>{name}</dd></div>)}</dl>
        </div>
        <button class="tool-btn" onClick={() => setTitle(true)}>顯示片尾標題</button>
      </>}
    </section>
  } />;
}
