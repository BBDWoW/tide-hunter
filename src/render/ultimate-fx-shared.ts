import type { Elem } from '../data/types';
import type { facetTile } from './facet-tile';

export const ULTIMATE_FX_FRAMES = 48;
export { ULTIMATE_FRAME_MS as ULTIMATE_FX_FRAME_MS } from './ultimate-timing';
export type UltPoint = { x: number; y: number };
export type UltStage = UltPoint & { w: number; h: number };
export type UltLayer = 'back' | 'front' | 'particles';
export interface UltStrike {
  elem: Elem;
  boosted?: boolean;
}
export interface UltPresentation {
  materials?: readonly string[];
  hits: number;
  reduced: boolean;
  cue?: boolean;
  strikes?: readonly (UltStrike | undefined)[];
  marks?: readonly number[];
  stolenShield?: boolean;
  drained?: boolean;
}
export interface UltVisual extends Omit<UltPresentation, 'marks'> {
  markPoints?: readonly UltPoint[];
  source: UltPoint;
  origin: UltPoint;
  target: UltPoint;
  ground: UltPoint;
  dir: number;
  stage: UltStage;
}
export interface UltimatePose {
  advance: number;
  lift: number;
  heightScale: number;
}
export type PoseKey = readonly [frame: number, advance: number, lift: number, heightScale?: number];
export interface UltimateFx {
  socket: string;
  impacts: readonly number[];
  switchFrame?: number;
  frames?: number;
  cueFrame?: number;
  pose: (frame: number, hits: number) => UltimatePose;
  landingShake?: (frame: number) => number;
  rearLift?: number;
  rearCompression?: number;
  /** 只作用在自己身上：對手不顯示命中反光 */
  self?: boolean;
  draw: (ctx: CanvasRenderingContext2D, layer: UltLayer, frame: number, visual: UltVisual) => void;
}

export type Stamp = ReturnType<typeof facetTile>;
const BITS = [[-1,-.42],[-.71,-.78],[-.32,-.91],[.12,-1.06],[.56,-.84],[.88,-.57],[1.04,-.18],[.83,.31],[.30,.54],[-.76,.47]] as const;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const mix = (a: UltPoint, b: UltPoint, t: number): UltPoint => ({ x: a.x + (b.x-a.x)*t, y: a.y + (b.y-a.y)*t });
export const rise = (age: number, frames: number) => clamp(age / frames);

export function shade(ctx: CanvasRenderingContext2D, v: UltVisual, color: string, alpha: number) {
  if (v.reduced) return;
  const {x,y,w,h} = v.stage;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color;
  ctx.fillRect(x,y,w,h); ctx.restore();
}

// 以命中點為中心的短促反光，留空中央，避免蓋住受擊者。
let impactLight: HTMLCanvasElement | undefined;
function impactRim() {
  if (impactLight) return impactLight;
  const tile = document.createElement('canvas');
  tile.width = tile.height = 96;
  const c = tile.getContext('2d')!;
  const glow = c.createRadialGradient(48, 48, 6, 48, 48, 48);
  glow.addColorStop(0, '#fffce000');
  glow.addColorStop(.42, '#fff4cf4d');
  glow.addColorStop(.48, '#fffdeb8c');
  glow.addColorStop(.53, '#ffe8ac38');
  glow.addColorStop(1, '#ffe8ac00');
  c.fillStyle = glow;
  c.fillRect(0, 0, 96, 96);
  return impactLight = tile;
}

export function scatter(ctx: CanvasRenderingContext2D, stamp: Stamp, point: UltPoint, age: number, size: number, duration: number) {
  if (age < 0 || age >= duration) return;
  ctx.save();
  ctx.globalAlpha *= 1 - age/duration;
  for (const [i,[x,y]] of BITS.entries()) {
    stamp(ctx, point.x+x*(size+age*4), point.y+y*(size*.7+age*3)+age*age*.39, x<0?-1:1, .13+i%4*.065);
  }
  ctx.restore();
}

export function strikeFrames(impacts: readonly number[], hits: number) {
  // 招式仍會在成功落點前蓄力。對手提早倒下時，收掉後續的攻擊。
  return impacts.slice(0, Math.max(1, hits));
}

export const ease = (t: number) => t * t * (3 - 2 * t);

export function poseAt(keys: readonly PoseKey[], frame: number): UltimatePose {
  let left = keys[0];
  for (let i = 1; i < keys.length; i++) {
    const right = keys[i];
    if (frame <= right[0]) {
      const t = ease(rise(frame - left[0], right[0] - left[0]));
      return {
        advance: left[1] + (right[1] - left[1]) * t,
        lift: left[2] + (right[2] - left[2]) * t,
        heightScale: (left[3] ?? 1) + ((right[3] ?? 1) - (left[3] ?? 1)) * t,
      };
    }
    left = right;
  }
  return { advance: left[1], lift: left[2], heightScale: left[3] ?? 1 };
}

export function strikeMotion(frame: number, marks: readonly number[], hits: number, windup: number, release: number) {
  let pulse = 0;
  for (let i = 0; i < Math.max(1, hits) && i < marks.length; i++) {
    const age = frame - marks[i];
    const strength = age < 0 ? 1 + age / windup : 1 - age / release;
    pulse = Math.max(pulse, ease(clamp(strength)) * (i === 4 ? 1.21 : 1));
  }
  return pulse;
}

const rest: PoseKey = [47, 0, 0];
const start: PoseKey = [0, 0, 0];
export function pose(...keys: PoseKey[]): UltimateFx['pose'] {
  const timeline = [start, ...keys, rest];
  return frame => poseAt(timeline, frame);
}
export const envelope = (frame: number, begin: number, attack: number, end: number) =>
  rise(frame - begin, attack - begin) * (1 - rise(frame - attack, end - attack));

export function aimed(ctx: CanvasRenderingContext2D, stamp: Stamp, from: UltPoint, to: UltPoint, nominal: number, thickness: number) {
  const dx = to.x - from.x, dy = to.y - from.y;
  ctx.save();
  ctx.translate(Math.round((from.x + to.x) / 2), Math.round((from.y + to.y) / 2));
  ctx.rotate(Math.atan2(dy, dx));
  ctx.scale(Math.max(.05, Math.hypot(dx, dy) / nominal), thickness);
  stamp(ctx, 0, 0);
  ctx.restore();
}

export function hitShards(ctx: CanvasRenderingContext2D, stamp: Stamp, v: UltVisual, age: number, spacing: number, duration: number) {
  if (v.hits) scatter(ctx, stamp, v.target, age, spacing, duration);
}

// 先合併同一格的所有前景圖層，再讓受擊中心透出角色。
// 直接改每張貼圖的透明度，重疊的浪頭、石柱仍會把小型潮靈整隻蓋住。
let foreground: CanvasRenderingContext2D | undefined;
let aperture: HTMLCanvasElement | undefined;
function targetAperture() {
  if (aperture) return aperture;
  aperture = document.createElement('canvas');
  aperture.width = aperture.height = 128;
  const c = aperture.getContext('2d')!;
  const falloff = c.createRadialGradient(64, 64, 19, 64, 64, 64);
  falloff.addColorStop(0, 'rgba(0,0,0,.78)');
  falloff.addColorStop(.54, 'rgba(0,0,0,.59)');
  falloff.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = falloff;
  c.fillRect(0, 0, 128, 128);
  return aperture;
}

export function visibleImpact(draw: UltimateFx['draw'], impacts: UltimateFx['impacts']): UltimateFx['draw'] {
  return (ctx, layer, frame, v) => {
    if (layer !== 'front') {
      draw(ctx, layer, frame, v);
      return;
    }
    const { x, y, w, h } = v.stage;
    const fx = foreground ??= document.createElement('canvas').getContext('2d')!;
    const res = Math.max(2, Math.min(4, Math.round(Math.abs(ctx.getTransform().a))));
    const width = Math.ceil(w * res), height = Math.ceil(h * res);
    if (fx.canvas.width !== width || fx.canvas.height !== height) {
      fx.canvas.width = width;
      fx.canvas.height = height;
    }
    fx.clearRect(0, 0, width, height);
    fx.save();
    fx.setTransform(res, 0, 0, res, -x * res, -y * res);
    fx.imageSmoothingEnabled = false;
    draw(fx, layer, frame, v);
    fx.globalCompositeOperation = 'destination-out';
    const radius = Math.round(Math.max(26, Math.min(40, (v.ground.y - v.target.y) * 1.65)));
    fx.drawImage(targetAperture(), v.target.x - radius, v.target.y - radius, radius * 2, radius * 2);
    fx.restore();
    ctx.drawImage(fx.canvas, x, y, w, h);
    if (!v.reduced && v.hits) {
      for (let i = 0; i < Math.min(v.hits, impacts.length); i++) {
        const age = frame - impacts[i];
        if (age < 0 || age >= 5) continue;
        const r = 26 + age * 6;
        ctx.save();
        ctx.globalAlpha *= (1 - age / 5) * .72;
        ctx.drawImage(impactRim(), v.target.x - r, v.target.y - r, r * 2, r * 2);
        ctx.restore();
      }
    }
  };
}
