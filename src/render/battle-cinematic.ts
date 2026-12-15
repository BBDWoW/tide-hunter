import ascension from '../art/story/moxu-ascension.mp4';
import convergence from '../art/story/moxu-convergence.mp4';
import daybreak from '../art/story/moxu-daybreak.mp4';
import godhandPull from '../art/story/godhand-pull.mp4';

// 金藍斬波碰到地面時，戰鬥才開始顯示這一擊的結果。
export const MOXU_IMPACT_SECONDS = 4.083;
// 浪頭砸中對手後才顯示扣血及附帶的異常。
export const MOXU_DAYBREAK_IMPACT_SECONDS = 2.583;
export const DAYBREAK_SURF_START = 2.39;
export const daybreakFilmOpacity = (time: number) => Math.max(0, Math.min(1, (MOXU_DAYBREAK_IMPACT_SECONDS + .03 - time) / .30));

export const GODHAND_PULL_IMPACT_SECONDS = 3.0;
// 這些是原影片從右往左施放時，受招者在 256×144 畫面上站的位置。
export const BATTLE_CINEMATIC_TARGET = {
  daybreak: { x: 56, y: 106 },
  convergence: { x: 96, y: 115 },
  godhandPull: { x: 62, y: 106 },
};
const CLIPS = { ascension, convergence, daybreak, godhandPull };

type CinematicFrame = { canvas: HTMLCanvasElement; ready: boolean; request?: number };
const frames = new WeakMap<HTMLVideoElement, CinematicFrame>();

function cacheVideoFrames(video: HTMLVideoElement) {
  if (typeof video.requestVideoFrameCallback !== 'function' || frames.has(video)) return;
  const canvas = document.createElement('canvas');

  const ctx = canvas.getContext('2d')!;

  const frame: CinematicFrame = { canvas, ready: false };
  frames.set(video, frame);
  const copy = () => {
    if (!frames.has(video)) return;
    // 首格回呼時才有影片尺寸。保留來源畫格，只在繪入戰場時縮放一次。
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }
    ctx.drawImage(video, 0, 0);
    frame.ready = true;
    frame.request = video.requestVideoFrameCallback(copy);
  };
  frame.request = video.requestVideoFrameCallback(copy);
}

function clearVideoFrames(video: HTMLVideoElement) {
  const frame = frames.get(video);
  if (frame?.request !== undefined) video.cancelVideoFrameCallback(frame.request);
  frames.delete(video);
}

export function battleCinematicOpacity(video: HTMLVideoElement, holdEnd = false) {
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || (video.paused || video.ended) && !(holdEnd && video.ended)) return 0;
  const fadeOut = holdEnd ? 1 : (video.duration - video.currentTime) / .36;
  return Math.max(0, Math.min(1, video.currentTime / .32, fadeOut));
}

/** 影片保留原本比例，超寬畫面只延伸最外側像素。 */
export function drawBattleCinematic(ctx: CanvasRenderingContext2D, video: HTMLVideoElement, opacity: number, mirror: boolean, width: number, height: number, bleed: number, lift = 0) {
  ctx.save();
  ctx.globalAlpha *= opacity;
  if (mirror) { ctx.translate(width, 0); ctx.scale(-1, 1); }
  const frame = frames.get(video), source = frame?.ready ? frame.canvas : video;
  // 僅影片層做線性取樣，避免非整數縮放時細線跳動。
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(source, 0, -lift, width, height);
  if (bleed > 0) {
    const [sw, sh] = source === video ? [video.videoWidth, video.videoHeight] : [frame!.canvas.width, frame!.canvas.height];
    ctx.drawImage(source, 0, 0, 1, sh, -bleed, -lift, bleed, height);
    ctx.drawImage(source, sw - 1, 0, 1, sh, width, -lift, bleed, height);
  }
  if (lift > 0) {
    ctx.fillStyle = '#0d1727';
    ctx.fillRect(-bleed, height - lift, width + bleed * 2, lift);
  }
  ctx.restore();
}

/** 海浪破開後向兩側落回海面，前景只畫腳邊泡沫，讓受擊角色的輪廓留在前面。 */
export function drawDaybreakSurf(ctx: CanvasRenderingContext2D, layer: 'back' | 'front', x: number, y: number, dir: number, time: number, opacity: number) {
  const age = time - DAYBREAK_SURF_START;
  if (age < 0 || age > 1.25 || opacity <= 0) return;
  const spread = 1 - Math.exp(-age * 5);
  const crest = Math.max(0, 1 - (age - .23) ** 2 * 4);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(dir, 1);
  ctx.globalAlpha *= opacity * Math.min(1, age / .11, (1.25 - age) / .46);
  if (layer === 'back') {
    const width = 20 + 53 * spread, height = 6 + 30 * crest;
    // 深色水體、透光的水冠和斷開的浪尖。
    for (const [index, color] of ['#15688e', '#3caec8', '#83dfe1', '#d7ffff'].entries()) {
      const w = width * (1 - index * .105), h = height * (1 - index * .16), lift = index * 3;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-w * .74, -lift);
      ctx.quadraticCurveTo(-w * .45, -h * .18 - lift, -w * .40, -h * .64 - lift);
      ctx.quadraticCurveTo(-w * .35, -h * 1.03 - lift, -w * .57, -h - lift);
      ctx.quadraticCurveTo(-w * .32, -h * 1.14 - lift, -w * .22, -h * .64 - lift);
      ctx.quadraticCurveTo(-w * .11, -h * .30 - lift, w * .18, -h * .34 - lift);
      ctx.quadraticCurveTo(w * .44, -h * .37 - lift, w * .56, -h * .80 - lift);
      ctx.quadraticCurveTo(w * .62, -h * .71 - lift, w * .54, -h * .41 - lift);
      ctx.quadraticCurveTo(w * .49, -h * .15 - lift, w * .96, -lift);
      ctx.quadraticCurveTo(w * .22, 8 - lift, -w * .74, -lift);
      ctx.closePath(); ctx.fill();
    }
  }
  // 水滴順著拋物線落下，亮邊與深色底避免變成同色雜點。
  for (let i = layer === 'back' ? 0 : 17; i < (layer === 'back' ? 17 : 30); i++) {
    const travel = age - (i % 5) * .035;
    if (travel <= 0) continue;
    const speed = 29 + i * 61 % 103, side = i % 2 ? -1 : 1;
    const px = Math.round((6 + i * 37 % 19 + travel * speed) * side);
    const py = Math.round(Math.min(5, travel * ((45 + i * 11 % 76) * -1 + 123 * travel)));
    if (layer === 'front' && py < -6) continue;
    const size = i % 3 === 0 ? 3 : 2;
    ctx.fillStyle = '#197998'; ctx.fillRect(px, py + 1, size + 1, size);
    ctx.fillStyle = i % 3 ? '#a2f4f0' : '#ebffff'; ctx.fillRect(px, py, size, size);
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
  clearVideoFrames(video);
  video.pause();
  video.removeAttribute('src');
  video.load();
}

export async function startBattleCinematic(video: HTMLVideoElement) {
  if (video.error) return false;
  clearVideoFrames(video);
  cacheVideoFrames(video);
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
