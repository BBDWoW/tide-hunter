import ascension from '../art/story/moxu-ascension.mp4';
import convergence from '../art/story/moxu-convergence.mp4';

// 金藍斬波碰到地面時，戰鬥才開始顯示這一擊的結果。
export const MOXU_IMPACT_SECONDS = 4.083;

export function loadMoxuCinematic(scene: 'ascension' | 'convergence') {
  const video = document.createElement('video');
  video.preload = 'auto';
  video.defaultMuted = video.muted = true;
  video.playsInline = true;
  video.src = scene === 'ascension' ? ascension : convergence;
  return video;
}

export async function startMoxuCinematic(video: HTMLVideoElement) {
  if (video.error) return false;
  video.currentTime = 0;
  const ready = await Promise.race([
    video.play().then(() => true, () => false),
    new Promise<boolean>(resolve => setTimeout(() => resolve(false), 1100)),
  ]);
  if (!ready) video.pause();
  return ready;
}

export function waitForMoxuTime(video: HTMLVideoElement, seconds: number) {
  const deadline = performance.now() + (video.duration + 2) * 1000;
  return new Promise<boolean>(resolve => {
    const tick = () => {
      if (video.currentTime >= seconds || video.ended) resolve(true);
      else if (video.paused || video.error || performance.now() >= deadline) resolve(false);
      else requestAnimationFrame(tick);
    };
    tick();
  });
}
