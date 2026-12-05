import ascension from '../art/story/moxu-ascension.mp4';
import convergence from '../art/story/moxu-convergence.mp4';
import daybreak from '../art/story/moxu-daybreak.mp4';
import godhandPull from '../art/story/godhand-pull.mp4';

// 金藍斬波碰到地面時，戰鬥才開始顯示這一擊的結果。
export const MOXU_IMPACT_SECONDS = 4.083;
// 浪頭砸中對手後才顯示扣血及附帶的異常。
export const MOXU_DAYBREAK_IMPACT_SECONDS = 2.583;

export const GODHAND_PULL_IMPACT_SECONDS = 3.0;
const CLIPS = { ascension, convergence, daybreak, godhandPull };

export function loadBattleCinematic(scene: keyof typeof CLIPS) {
  const video = document.createElement('video');
  video.preload = 'auto';
  video.defaultMuted = video.muted = true;
  video.playsInline = true;
  video.src = CLIPS[scene];
  return video;
}

export function unloadBattleCinematic(video: HTMLVideoElement) {
  video.pause();
  video.removeAttribute('src');
  video.load();
}

export async function startBattleCinematic(video: HTMLVideoElement) {
  if (video.error) return false;
  video.currentTime = 0;
  const ready = await Promise.race([
    video.play().then(() => true, () => false),
    new Promise<boolean>(resolve => setTimeout(() => resolve(false), 1100)),
  ]);
  if (!ready) video.pause();
  return ready;
}

export function waitForBattleTime(video: HTMLVideoElement, seconds: number) {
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
