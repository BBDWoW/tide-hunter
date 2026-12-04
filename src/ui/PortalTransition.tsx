import { useEffect, useRef } from 'preact/hooks';
import { sfx } from '../audio/engine';
import { DOMAINS, type DomainId } from '../data/domains';
import { ZONES } from '../game/run';
import { fx } from '../render/fx';
import { drawPortalScene } from '../render/portalScene';
import type { ThemeId } from '../render/scene';
import { GameScreen, SceneCanvas, type Viewport } from './layout';
import { useSceneVideo } from './sceneVideo';
import './PortalTransition.css';

const clips = import.meta.glob<string>('../art/story/portal-*.mp4', { eager: true, import: 'default', query: '?url' });

export function PortalTransition({ vp, zone, from = 'day', onDone }: {
  vp: Viewport; zone: DomainId; from?: ThemeId; onDone: () => boolean;
}) {
  const reduced = fx.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration = reduced ? .65 : 4.15;
  const film = useSceneVideo(!reduced ? clips[`../art/story/portal-${zone}.mp4`] : undefined);
  const complete = useRef(false);
  const start = useRef(performance.now());
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const finish = () => {
    if (!complete.current && onDoneRef.current()) complete.current = true;
  };

  useEffect(() => {
    start.current = performance.now();
    if (!reduced) sfx('story-portal');
    const arrive = reduced ? undefined : window.setTimeout(() => sfx('reveal'), 2800);
    const timer = window.setTimeout(finish, duration * 1000);
    return () => {
      window.clearTimeout(arrive);
      window.clearTimeout(timer);
    };
  }, [zone, duration, reduced]);

  return <GameScreen vp={vp} outsideClose={false} scene={
    <SceneCanvas label={ZONES[zone].name} draw={(c, t) => {
      const video = film.current;
      if (video && video.readyState >= 2 && !video.error) c.drawImage(video, 0, 0, 256, 144);
      else drawPortalScene(c, reduced ? 0 : t, reduced ? 1 : Math.min(1, (performance.now() - start.current) / (duration * 1000)), zone, from);
    }} />
  } overlay={
    <div class="portal-transition" style={{ '--portal-accent': DOMAINS[zone].color }}>
      <div class={`portal-arrival${reduced ? ' reduced' : ''}`}>
        <h1>{ZONES[zone].name}</h1>
        <p>{DOMAINS[zone].name}</p>
      </div>
      <button class="tool-btn screen-back" onClick={finish}>跳過動畫</button>
    </div>
  } />;
}
