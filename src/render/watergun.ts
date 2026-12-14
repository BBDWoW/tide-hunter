// 水槍的所有流速線都沿著嘴部與命中點的同一條直線。水冠在撞擊後才翻開。
import { pixel, pixelArc, pixelStroke, tile, travel, type FxLayer, type FxPoint } from './skill-fx-helpers';

export const WATERGUN_FX = { frames: 12, frameMs: 64, hitFrame: 5 };
const INK = '#16417a', BLUE = '#177bc7', WATER = '#27c4f1', RIM = '#88f4ff', FOAM = '#f8ffff';
const colors = { d: INK, b: BLUE, c: WATER, r: RIM, w: FOAM };
const JET_HEAD = [.06, .2, .42, .65, .87, 1, 1, 1, 1, 1];
const JET_TAIL = [0, 0, 0, 0, 0, 0, 0, .07, .37, .74];
const spray = tile([
  '.................rrw....',
  '.........w.....rrww.....',
  '..ww....wr....rwcr......',
  '...wr...rw...rwcb.......',
  '...rwr..rrc.rwcb....ww..',
  '....rwc..wrrwcb...rrwc..',
  '....bwwr.wwrwb..rrwcb...',
  '.....bcwrwwrcb.rrccb....',
  '......bcwwwwccrwcb......',
  '...rr..crwwwwrrcb..rrw..',
  '....rwwwwwwwwwwrrwwrc...',
  '....bcwwwwwrrrccccbb....',
  '...bbrwwrrccbbbdd.......',
  '..bcwrccbbbdd...........',
  '...bbbbdd...............',
], colors);
const drop = tile([
  '..rw.',
  '.rwwc',
  'crrcb',
  'bccbd',
  '.bbd.',
], colors);
const sprayVectors = [
  [-2.4, -2.1], [-1.6, -3.6], [-.5, -2.8], [.3, -3.5], [1.6, -3.3], [2.6, -2.8],
  [3.5, -1.45], [2.9, -.7], [2.25, .45], [-1.25, .85], [-2.7, -.35],
] as const;

function drawJet(ctx: CanvasRenderingContext2D, frame: number, source: FxPoint, target: FxPoint) {
  const start = JET_TAIL[frame], end = JET_HEAD[frame];
  const tail = travel(source, target, start), tip = travel(source, target, end);
  const points = [tail, tip];
  const width = frame < 2 || frame >= 8 ? 5 : 7;
  const dx = target.x - source.x, dy = target.y - source.y;
  const length = Math.max(1, Math.hypot(dx, dy));
  const side = dx < 0 ? -1 : 1;
  const nx = side * dy / length, ny = -side * dx / length;
  // 高光與碎沫滑過水柱，包含陡角、近身、左右鏡像。
  const stripe = (a: number, b: number, offset: number, color: string, size: number) => {
    if (a >= b) return;
    const p = travel(source, target, a), q = travel(source, target, b);
    pixelStroke(ctx, [
      { x: p.x + nx * offset, y: p.y + ny * offset },
      { x: q.x + nx * offset, y: q.y + ny * offset },
    ], color, size);
  };
  if (frame >= 8) ctx.globalAlpha *= frame === 8 ? .82 : .52;
  pixelStroke(ctx, points, INK, width);
  pixelStroke(ctx, points, BLUE, width - 2);
  pixelStroke(ctx, points, WATER, width - 4);
  stripe(start, end, 1, RIM, 1);
  for (let s = (frame * 9) % 33 - 33; s < end * length; s += 33) {
    stripe(Math.max(start, s / length), Math.min(end, (s + 16) / length), 1, FOAM, 1);
    stripe(Math.max(start, (s + 9) / length), Math.min(end, (s + 18) / length), -2, RIM, 1);
    stripe(Math.max(start, (s + 23) / length), Math.min(end, (s + 28) / length), 4, RIM, 1);
  }
  if (frame < WATERGUN_FX.hitFrame) {
    pixel(ctx, FOAM, tip.x - 1, tip.y - 1, 3, 2);
    pixel(ctx, RIM, tip.x + side * 2, tip.y);
  }
}

export function drawWatergun(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed = false) {
  const dir = target.x >= source.x ? 1 : -1;
  const hit = frame - WATERGUN_FX.hitFrame;
  ctx.save();
  if (layer === 'front') {
    if (frame < JET_HEAD.length) drawJet(ctx, frame, source, target);
    if (!missed && hit >= 0 && hit < 5) {
      const scale = [.72, 1.06, 1.23, 1.18, 1][hit];
      ctx.globalAlpha *= [1, 1, .91, .62, .36][hit];
      spray(ctx, target.x + dir * (hit + 1), target.y - 4 * scale - hit, dir, scale);
      if (hit < 3) spray(ctx, target.x - dir * 4, target.y + 2, -dir, .45 + .13 * hit);
    }
  } else if (layer === 'back' && hit >= 0 && !missed) {
    ctx.globalAlpha *= (1 - hit / 7) * .85;
    const radius = 7 + hit * 4;
    const center = { x: target.x, y: target.y + 5 + hit };
    pixelArc(ctx, center, radius, radius * .42, .3, 2.5, RIM, 2);
    pixelArc(ctx, center, radius, radius * .42, 3.2, 2.7, WATER, 1);
  } else if (layer === 'particles' && hit >= 0 && !missed) {
    const age = 1.4 + hit * 1.28;
    ctx.globalAlpha *= 1 - hit / 8;
    for (const [i, [vx, vy]] of sprayVectors.entries()) {
      const x = target.x + dir * vx * age;
      const y = target.y + vy * age + hit * hit * .57;
      drop(ctx, x, y, vx > 0 ? dir : -dir, i % 3 ? .5 : .85 - hit * .05);
      if (i % 2) pixel(ctx, FOAM, x + dir * vx, y - 3);
    }
  }
  ctx.restore();
}
