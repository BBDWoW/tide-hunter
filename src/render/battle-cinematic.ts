import ascension from '../art/story/moxu-ascension.mp4';
import convergence from '../art/story/moxu-convergence.mp4';
import daybreak from '../art/story/moxu-daybreak.mp4';
import godhandPull from '../art/story/godhand-pull.mp4';

// 金藍斬波碰到地面時，戰鬥才開始顯示這一擊的結果。
export const MOXU_IMPACT_SECONDS = 4.083;
// 浪頭砸中對手後才顯示扣血及附帶的異常。
export const MOXU_DAYBREAK_IMPACT_SECONDS = 2.583;

export const GODHAND_PULL_IMPACT_SECONDS = 3.0;
// 這些是原影片從右往左施放時，受招者在 256×144 畫面上站的位置。
export const BATTLE_CINEMATIC_TARGET = {
  daybreak: { x: 56, y: 106 },
  convergence: { x: 96, y: 115 },
  godhandPull: { x: 62, y: 106 },
};
const CLIPS = { ascension, convergence, daybreak, godhandPull };

export function battleCinematicOpacity(video: HTMLVideoElement, holdEnd = false) {
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || (video.paused || video.ended) && !(holdEnd && video.ended)) return 0;
  const fadeOut = holdEnd ? 1 : (video.duration - video.currentTime) / .24;
  return Math.max(0, Math.min(1, video.currentTime / .24, fadeOut));
}

/** 影片保留原本比例，超寬畫面只延伸最外側像素。 */
export function drawBattleCinematic(ctx: CanvasRenderingContext2D, video: HTMLVideoElement, opacity: number, mirror: boolean, width: number, height: number, bleed: number) {
  ctx.save();
  ctx.globalAlpha *= opacity;
  if (mirror) { ctx.translate(width, 0); ctx.scale(-1, 1); }
  ctx.drawImage(video, 0, 0, width, height);
  if (bleed > 0) {
    const { videoWidth, videoHeight } = video;
    ctx.drawImage(video, 0, 0, 1, videoHeight, -bleed, 0, bleed, height);
    ctx.drawImage(video, videoWidth - 1, 0, 1, videoHeight, width, 0, bleed, height);
  }
  ctx.restore();
}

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
