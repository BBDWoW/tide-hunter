import { dragonFollow } from './dragonStorm';
import { ELEM, type Elem } from '../data/types';
import type { AnimatedFx, FxPoint } from './skill-fx-helpers';
import { pixel, pixelStroke, tile } from './skill-fx-helpers';
import type { UltimatePose } from './ultimate-fx-shared';
import type { Rect } from './vfx';

// 蓄力、釋放及回正跟著實際命中格，近戰本身已有逐格衝刺。
export function castingPose(fx: AnimatedFx, frame: number): UltimatePose | undefined {
  if (fx.dash || fx.hitFrame <= 0 || frame >= fx.hitFrame + 2) return;
  const elapsed = frame / fx.hitFrame;
  if (fx.stompHeight) {
    const air = Math.max(0, Math.min(1, (elapsed - .06) / .48));
    const compression = Math.max(0, 1 - Math.abs(frame - fx.hitFrame * .58) / 1.7);
    return {
      advance: 2 * Math.sin(air * Math.PI),
      lift: fx.stompHeight * Math.sin(air * Math.PI),
      heightScale: 1 - .12 * compression - .07 * Math.max(0, 1 - Math.abs(frame - 1)),
    };
  }
  const draw = Math.sin(Math.PI * Math.min(1, elapsed / .68));
  const release = Math.sin(Math.PI * Math.max(0, (frame - fx.hitFrame * .42) / (fx.hitFrame * .58 + 2)));
  const high = fx.socket === 'crown' || fx.socket === 'wing';
  return {
    advance: fx.self ? 0 : Math.round((fx.socket === 'mouth' ? -4 : -2) * draw + release * 3),
    lift: Math.round((high ? 4 : fx.self ? 2 : 1) * release),
    heightScale: 1 - draw * .075 + release * .035,
  };
}

export type Trace = FxPoint & {
  kind: 'wardBurst' | 'dragonBolt' | 'shards' | 'hit' | 'critical' | 'recall' | 'fall' | 'ability';
  elem: Elem | null;
  age: number;
  radius: number;
  direction: number;
};

const abilitySigil = tile([
  '....d....',
  '...dad...',
  '..dawad..',
  '.daawaad.',
  'dawwwwwad',
  '.daawaad.',
  '..dawad..',
  '...dad...',
  '....d....',
], { d: '#254a67', a: '#48cabd', w: '#fffea9' });

const rays = Array.from({ length: 16 }, (_, i) => {
  const angle = (i + .11) * Math.PI / 8;
  return { x: Math.cos(angle), y: Math.sin(angle), speed: .65 + (7 * i % 11) / 20 };
});

// 只在命中時留下短暫的材質碎片。每個碎片依相同時間軸運動，低幀率也能落地。
export function drawTrace(ctx: CanvasRenderingContext2D, trace: Trace) {
  if (trace.kind === 'dragonBolt') return dragonFollow(ctx, trace, trace.age);
  const { x, y, radius, elem, kind, age, direction } = trace;
  const crystal = kind === 'shards' || elem === 'ice';
  const afloat = elem === 'fire' || elem === 'spirit' || elem === 'holy';
  const color = kind === 'shards' ? '#79e9ff' : elem ? ELEM[elem].color : '#f6ca90';
  const glint = kind === 'critical' ? '#fff19c' : '#fbffff';
  ctx.save();
  ctx.globalAlpha *= Math.min(1, 1.6 * (1 - age));
  if (kind === 'wardBurst') {
    // 盾面先沿六邊形開裂，外緣帶著亮面碎片向外翻落。
    const t = Math.max(0, (age - .12) / .88);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, r = radius * (1.15 + t * rays[i].speed);
      const cx = x + Math.cos(a) * r, cy = y + Math.sin(a) * r + 32*t*t - 14*t;
      const point = (angle: number, size: number) => ({
        x: cx + Math.cos(angle) * size, y: cy + Math.sin(angle) * size,
      });
      const spin = a + (i%2 ? -1 : 1) * t * 3;
      const a1 = point(spin - 1.3, radius*.34), a2 = point(spin + 1.3, radius*.31);
      const tip = point(spin + Math.PI, radius*(i%2 ? .42 : .73));
      pixelStroke(ctx, [a1, tip, a2], '#328ed6', 2);
      pixelStroke(ctx, [tip, a1, a2], t < .2 ? '#ffffff' : '#80ffff', 1);
      pixel(ctx, '#fff7aa', a1.x, a1.y, 2, 2);
    }
    ctx.restore();
    return;
  }
  if (kind === 'ability') {
    const left = x - direction * radius;
    const top = y - age * 9;
    abilitySigil(ctx, left, top, 1, 1.15);
    abilitySigil(ctx, left - 5 * direction, top + 6, 1, .55);
    ctx.restore();
    return;
  }
  for (let i = 0; i < rays.length; i += kind === 'hit' ? 2 : 1) {
    const ray = rays[i];
    const reach = radius * ray.speed * (kind === 'recall' ? 1 - age : .32 + age * 1.2);
    const dx = ray.x * reach + direction * age * (kind === 'recall' ? 29 : 6);
    let dy = ray.y * reach * .8;
    if (kind !== 'recall') dy += afloat ? -age * 18 : (age * age * 32 - age * 16);
    const px = x + dx, py = y + dy;
    if (crystal) {
      pixel(ctx, color, px - 1, py, 3, 2);
      pixel(ctx, glint, px, py - 1, 1, 4);
    } else if (elem === 'elec' || elem === 'data') {
      pixel(ctx, color, px - 1, py, 3, 1);
      pixel(ctx, glint, px + 1, py - 1, 2, 1);
    } else {
      pixel(ctx, color, px, py, 2, elem === 'water' || afloat ? 3 : 2);
      pixel(ctx, glint, px, py - 1);
    }
    if (kind === 'critical' && age < .34 && i % 4 === 0) {
      pixel(ctx, '#fff7b6', px - 3, py, 7, 1);
      pixel(ctx, '#ffffff', px, py - 4, 1, 9);
    }
  }
  ctx.restore();
}

export function drawWard(ctx: CanvasRenderingContext2D, rect: Rect, health: number, dir: number) {
  const radius = Math.round(rect.w * .39);
  const x = Math.round(rect.x + rect.w / 2), y = Math.round(rect.y + (rect.h ?? rect.w) * .57);
  // 護盾沿前側分成四片，受損時露出斷面與裂紋。
  const cracks = Math.min(4, Math.ceil((1 - health) * 4));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  for (let i = 0; i < 4; i++) {
    const step = radius * .4;
    const mid = (i - 1.5) * step;
    const edge = Math.round(Math.sqrt(radius * radius - mid * mid));
    const broken = [1, 3, 0, 2][i] < cracks;
    const half = Math.max(2, Math.round(step / 2));
    const cy = Math.round(mid);
    pixel(ctx, '#195f9899', edge, cy - half, 3, 2 * half - 1);
    pixel(ctx, broken ? '#ffc994' : '#96ecff', edge + 2, cy - half, 1, 2 * half - 1);
    pixel(ctx, '#f4ffff', edge, cy - half, 3, 1);
    if (broken) {
      pixel(ctx, '#ffefd3', edge - 2, cy, 4, 1);
      pixel(ctx, '#ffefd3', edge - 3, cy + 1, 2, 2);
      pixel(ctx, '#fff3c7', edge - 5, cy + 3, 3, 1);
    }
  }
  ctx.restore();
}
