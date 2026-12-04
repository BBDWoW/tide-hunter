import { useEffect, useRef, useState } from 'preact/hooks';
import { sfx } from '../audio/engine';
import { FORMS, recolorOf } from '../data/creatures';
import type { StoryPage } from '../data/story';
import { ZONES, type ZoneId } from '../game/run';
import { ensureSprite } from '../render/art';
import { fx } from '../render/fx';
import { animFrame, drawSprite, PAL, spriteSize } from '../render/pixel';
import { drawFishing, drawSea, drawTitle, view, type FishView } from '../render/scene';
import { drawRenBoarding, drawStoryHarbor, REN_LANDING } from '../render/storyScene';
import { drawFogFleet, drawTideBells, drawTurningStars, drawVoidArrival, FLEET_HORN_TIME, TIDE_BELL_TIME } from '../render/journeyScene';
import idle from '../art/companions/ren-idle.webp';
import { GameScreen, SceneCanvas, Win, type Viewport } from './layout';
import { MenuItem } from './Screens';
import './Story.css';

// 播到指定頁才載入影片。減少動態、載入失敗或瀏覽器擋住播放時沿用場景畫布。
const storyClips = import.meta.glob<string>('../art/story/journey-*.mp4', { eager: true, import: 'default', query: '?url' });

const emptyWater: FishView = { phase: 'choose', power: 0, castT: 0, bobX: 170, shadows: [], sel: 0, spot: 'none', theme: 'sunset' };

function drawPage(c: CanvasRenderingContext2D, t: number, age: number, page: StoryPage, zone: ZoneId, partner?: string) {
  if (page.art === 'port' || page.art === 'boarding') {
    drawStoryHarbor(c, t, age, page.art === 'port' ? 'opening' : 'boarding');
  } else if (page.art === 'renJump') {
    drawRenBoarding(c, t, age);
  } else if (page.art === 'tideBells') {
    drawTideBells(c, age);
  } else if (page.art === 'voidArrival') {
    drawVoidArrival(c, age);
  } else if (page.art === 'fogFleet' || page.art === 'fogFleetFarewell') {
    drawFogFleet(c, age, page.art === 'fogFleetFarewell');
  } else if (page.art === 'boat' || page.art === 'reunion') {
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

function StoryRen() {
  return <div class="story-ren" aria-hidden="true">
    <span class="ren-companion__sprite"><img src={idle} alt="" draggable={false} /></span>
  </div>;
}

export function StoryScene({ vp, pages, zone = 'shallows', partner, endLabel, onDone, onBack }: {
  vp: Viewport; pages: StoryPage[]; zone?: ZoneId; endLabel: string;
  partner?: string; onDone: () => void; onBack?: () => void;
}) {
  const [index, setIndex] = useState(0);
  const since = useRef(0);
  const film = useRef<HTMLVideoElement | null>(null);
  const reduced = fx.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const page = pages[index];
  const last = index === pages.length - 1;
  useEffect(() => { void ensureSprite(FORMS[ZONES[zone].boss].sprite); }, [zone]);
  useEffect(() => { if (partner) void ensureSprite(FORMS[partner].sprite); }, [partner]);
  useEffect(() => {
    since.current = performance.now();
    const delay = page.art === 'boarding' ? 650 : page.art === 'renJump' ? REN_LANDING * 1000
      : page.art === 'tideBells' ? TIDE_BELL_TIME * 1000 : page.art === 'fogFleet' ? FLEET_HORN_TIME * 1000 : 0;
    if (!delay || reduced) {
      sfx(page.sound);
      return;
    }
    const timer = window.setTimeout(() => sfx(page.sound), delay);
    return () => window.clearTimeout(timer);
  }, [page, reduced]);
  useEffect(() => {
    if (!page.clip || reduced) return;
    const url = storyClips[`../art/story/journey-${page.clip}.mp4`];
    if (!url) return;
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = url;
    film.current = video;
    void video.play().catch(() => {
      if (film.current === video) film.current = null;
    });
    return () => {
      if (film.current === video) film.current = null;
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [page, reduced]);
  const next = () => last ? onDone() : setIndex(index + 1);
  const lineIn = page.art === 'renJump' ? 1.04 : page.art === 'tideBells' ? TIDE_BELL_TIME + .28
    : page.art === 'fogFleet' ? FLEET_HORN_TIME + .28 : .15;
  return (
    <GameScreen vp={vp} outsideClose={false} dockTall
      scene={<SceneCanvas draw={(c, t) => {
        const video = film.current;
        if (video && video.readyState >= 2 && !video.error) {
          c.drawImage(video, 0, 0, 256, 144);
          if (page.art === 'voidArrival') drawTurningStars(c, video.currentTime);
          return;
        }
        drawPage(c, reduced ? 2 : t, reduced ? 2 : (performance.now() - since.current) / 1000, page, zone, partner);
      }} label="潮汐旅途" />}
      overlay={<>
        {(page.art === 'boat' || page.art === 'reunion') && <StoryRen />}
        {onBack && <button class="tool-btn screen-back" onClick={onBack}>離開序章</button>}
      </>}
      dock={<Win class="finale journey-dialogue" title={page.speaker}>
        <div class="finale-text" key={index} aria-live="polite">
          {page.lines.map((line, i) => <p key={line} style={{ animationDelay: `${lineIn + i * .45}s` }}>{line}</p>)}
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

export function StoryCredits({ vp, won, onDone }: { vp: Viewport; won: boolean; onDone: () => void }) {
  const [title, setTitle] = useState(false);
  const reduced = fx.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    if (title) return;
    const timer = window.setTimeout(() => setTitle(true), 4500);
    return () => window.clearTimeout(timer);
  }, [title]);
  return <GameScreen vp={vp} scene={<SceneCanvas draw={(c, t) => drawStoryHarbor(c, reduced ? 1 : t * .6, 4, won ? 'return' : 'retreat')} label="航程的最後一頁" />} overlay={
    <section class={`story-credits${title ? ' title-card' : ''}`}>
      {title ? <>
        <h1>潮汐獵手</h1>
        <button class="tool-btn" onClick={onDone}>前往結算</button>
      </> : <>
        <p class="story-credits-signature">一部由 Ren 製作的遊戲</p>
        <button class="tool-btn" onClick={() => setTitle(true)}>顯示片尾標題</button>
      </>}
    </section>
  } />;
}
