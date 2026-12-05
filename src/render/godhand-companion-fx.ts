// 夥伴的手勢與聖焰取自 Higgsfield 預覽，去背後接到戰鬥的施術、命中與連擊節點。
import { dashProgress, pixel, pixelArc, pixelStroke, travel, type AnimatedFx, type FxPoint } from './skill-fx-helpers';
import type { UltimatePose } from './ultimate-fx-shared';

const GOLD = '#ffc667', IVORY = '#fff5cb', VIOLET = '#b29ee1';
const TAU = Math.PI * 2;
const SKILL_EFFECTS = {
  tackle: 'godhand_companion_strike',
  gh_toss: 'godhand_companion_toss',
  gh_fire: 'godhand_companion_fire',
  counterscale: 'godhand_companion_guard',
} as const;
type HandFx = (typeof SKILL_EFFECTS)[keyof typeof SKILL_EFFECTS];
export const godHandCompanionFx = (skill: string) => SKILL_EFFECTS[skill as keyof typeof SKILL_EFFECTS];
export const GODHAND_COMPANION_TOSS_FX = SKILL_EFFECTS.gh_toss;

let poses: HTMLImageElement | undefined;
let fire: HTMLImageElement | undefined;

export function loadGodHandCompanionArt() {
  if (poses) return;
  poses = new Image();
  poses.src = new URL('../art/vfx/godhand-companion/poses.webp', import.meta.url).href;
  fire = new Image();
  fire.src = new URL('../art/vfx/godhand-companion/fire.webp', import.meta.url).href;
}

export function drawGodHandCompanionSprite(ctx: CanvasRenderingContext2D, cell: number, rect: { x: number; y: number; w: number }, flip: boolean, opacity: number) {
  if (!poses?.naturalWidth) return false;
  const width = Math.round(rect.w), x = rect.x + (flip ? width : 0);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha *= opacity;
  ctx.translate(x, rect.y);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(poses, cell % 5 * 192, Math.floor(cell / 5) * 192, 192, 192, 0, 0, width, width);
  ctx.restore();
  return true;
}

const TRACKS: Record<HandFx, { cells: number[]; advance: number[]; lift: number[] }> = {
  [SKILL_EFFECTS.tackle]: {
    cells: [0, 1, 1, 2, 2, 3, 3, 7, 6, 9, 0],
    advance: [0, -3, -7, -8, 6, 30, 25, 17, 8, 2, 0],
    lift: [0, 0, 2, 3, 5, 6, 4, 2, 0, 0, 0],
  },
  [SKILL_EFFECTS.gh_toss]: {
    cells: [0, 0, 3, 3, 5, 4, 4, 4, 5, 6, 7, 9, 0],
    advance: [0, -3, 4, 9, 11, 10, 7, 5, 4, 2, 1, 0, 0],
    lift: [0, 0, 2, 3, 5, 7, 11, 11, 6, 0, 3, 1, 0],
  },
  [SKILL_EFFECTS.gh_fire]: {
    cells: [0, 0, 1, 1, 2, 2, 2, 8, 8, 8, 8, 8, 2, 1, 9, 0],
    advance: [0, 0, -2, -4, -4, 2, 5, 8, 5, 4, 3, 2, 0, 0, 0, 0],
    lift: [0, 0, 2, 4, 5, 6, 7, 8, 6, 6, 6, 3, 2, 1, 0, 0],
  },
  [SKILL_EFFECTS.counterscale]: {
    cells: [0, 1, 1, 4, 4, 4, 4, 5, 6, 9, 0],
    advance: [0, -2, -4, -6, -6, -5, -5, -4, -3, -1, 0],
    lift: [0, 1, 3, 6, 8, 8, 7, 5, 3, 1, 0],
  },
};

export function godHandCompanionPose(code: string, frame: number, reduced: boolean, missed: boolean, bounce?: number): (UltimatePose & { cell: number }) | undefined {
  const track = TRACKS[code as HandFx];
  if (!track) return undefined;
  const cell = code === GODHAND_COMPANION_TOSS_FX && bounce != null
    ? (bounce < 0.5 ? 4 : 5)
    : track.cells[Math.floor(frame)] ?? 0;
  return {
    cell,
    advance: dashProgress(track.advance, frame, missed) * (reduced ? 0.3 : 1),
    lift: dashProgress(track.lift, frame, missed) * (reduced ? 0.5 : 1),
    heightScale: 1,
  };
}

function cross(ctx: CanvasRenderingContext2D, point: FxPoint, size: number, color = IVORY) {
  pixel(ctx, color, point.x - size, point.y, size * 2 + 1, 1);
  pixel(ctx, color, point.x, point.y - size, 1, size * 2 + 1);
}

function rings(ctx: CanvasRenderingContext2D, p: FxPoint, radius: number, age: number) {
  const offset = age * 0.16;
  pixelArc(ctx, p, radius, radius * 0.31, offset, TAU, '#8f663f', 2);
  pixelArc(ctx, { x: p.x, y: p.y - 1 }, radius - 2, radius * 0.3, offset + 0.35, Math.PI * 1.45, GOLD, 1);
  pixelArc(ctx, { x: p.x, y: p.y - 2 }, radius - 2, radius * 0.3, offset + 0.6, Math.PI * 0.54, IVORY, 1);
}

function sparks(ctx: CanvasRenderingContext2D, p: FxPoint, age: number, radius: number) {
  const a = Math.max(0, Math.min(1, 1 - age / 7));
  ctx.globalAlpha *= a;
  for (let i = 0; i < 8; i++) {
    const angle = i * TAU / 8 + 0.17;
    const x = p.x + Math.cos(angle) * (radius + age * 3);
    const y = p.y + Math.sin(angle) * (radius * 0.6 + age * 2) - age;
    if (i % 2) cross(ctx, { x, y }, age < 3 ? 2 : 1, GOLD);
    else pixel(ctx, IVORY, x, y, 2, 2);
  }
}

const strike: AnimatedFx['draw'] = (ctx, layer, frame, source, target, _missed, dir) => {
  const age = frame - 5;
  if (layer === 'particles') {
    if (age >= 0) sparks(ctx, target, age, 13);
    return;
  }
  if (age < 0) {
    if (layer === 'front') cross(ctx, { x: source.x + dir * 22, y: source.y - 3 }, 2 + frame);
    return;
  }
  ctx.globalAlpha *= Math.max(0, 1 - age / 6);
  if (layer === 'back') {
    rings(ctx, { x: target.x, y: target.y + 11 }, 12 + age * 4, age);
    return;
  }
  const p = travel(source, target, 0.8 + Math.min(age, 2) * 0.1, 6);
  const ends = [{ x: p.x - dir * 34, y: p.y + 5 }, { x: p.x - dir * 9, y: p.y - 6 }, { x: p.x + dir * 8, y: p.y - 2 }];
  pixelStroke(ctx, ends, '#a27251', 6);
  pixelStroke(ctx, ends, GOLD, 3);
  cross(ctx, { x: p.x + dir * 5, y: p.y - 3 }, Math.max(2, 8 - age));
};

const toss: AnimatedFx['draw'] = (ctx, layer, frame, source, target) => {
  const age = frame - 6;
  if (layer === 'particles') {
    if (age >= 0) sparks(ctx, target, age, 14);
    return;
  }
  if (age < 0) {
    if (layer === 'front') {
      const p = travel(source, target, frame / 6, 12);
      cross(ctx, p, 2 + Math.floor(frame / 2), IVORY);
    }
    return;
  }
  ctx.globalAlpha *= Math.max(0, 1 - age / 7);
  if (layer === 'back') rings(ctx, { x: target.x, y: target.y + 11 }, 14 + age * 4, age);
  else cross(ctx, { x: target.x, y: target.y - 7 }, Math.max(2, 7 - age), GOLD);
};

const holyFire: AnimatedFx['draw'] = (ctx, layer, frame, source, target, _missed, dir, arena) => {
  const age = frame - 7;
  if (layer === 'particles') {
    if (age >= 0) sparks(ctx, target, age, 22);
    return;
  }
  if (age < 0) {
    if (layer === 'front') cross(ctx, { x: source.x + dir * 22, y: source.y - 8 }, Math.min(7, frame + 1));
    return;
  }
  const radius = 23 + Math.min(age, 5) * 3;
  if (layer === 'back') {
    ctx.globalAlpha *= Math.max(0, 1 - age / 9);
    rings(ctx, { x: target.x, y: target.y + 13 }, radius, age);
    return;
  }
  const cell = Math.min(7, age + 1), w = arena.reduced ? 70 : 92, h = Math.round(w * 0.75);
  if (fire?.naturalWidth) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(fire, cell % 4 * 192, Math.floor(cell / 4) * 144, 192, 144, Math.round(target.x - w / 2), Math.round(target.y + 14 - h), w, h);
  } else {
    ctx.globalAlpha *= Math.max(0, 1 - age / 9);
    for (let i = -2; i <= 2; i++) cross(ctx, { x: target.x + i * 8, y: target.y - 9 - (2 - Math.abs(i)) * 6 }, 4, i % 2 ? GOLD : IVORY);
  }
};

const guard: AnimatedFx['draw'] = (ctx, layer, frame, center, _target, _missed, dir) => {
  const p = { x: center.x + dir * 22, y: center.y - 7 };
  const age = frame - 5;
  if (layer === 'particles') {
    if (age >= 0) sparks(ctx, p, age, 18);
    return;
  }
  ctx.globalAlpha *= age < 0 ? Math.min(1, (frame + 1) * 0.2) : Math.max(0, 1 - age / 6);
  if (layer === 'back') {
    rings(ctx, { x: center.x + dir * 3, y: center.y + 19 }, 27, frame);
    return;
  }
  const corners = [{ x: p.x, y: p.y - 22 }, { x: p.x + dir * 14, y: p.y },
    { x: p.x, y: p.y + 22 }, { x: p.x - dir * 14, y: p.y }, { x: p.x, y: p.y - 22 }];
  ctx.save();
  ctx.globalAlpha *= 0.32;
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (const corner of corners.slice(1)) ctx.lineTo(corner.x, corner.y);
  ctx.fillStyle = VIOLET;
  ctx.fill();
  ctx.restore();
  pixelStroke(ctx, corners, GOLD, 2);
  pixelStroke(ctx, [corners[3], { x: p.x + dir * 9, y: p.y - 7 }], '#e5dcff', 2);
  cross(ctx, { x: p.x + dir * 2, y: p.y - 7 }, age >= 0 ? Math.max(2, 7 - age) : 2);
};

export const GODHAND_COMPANION_FX: Record<HandFx, AnimatedFx> = {
  [SKILL_EFFECTS.tackle]: { frames: 11, frameMs: 74, hitFrame: 5, socket: 'body', draw: strike },
  [SKILL_EFFECTS.gh_toss]: { frames: 13, frameMs: 76, hitFrame: 6, socket: 'body', draw: toss },
  [SKILL_EFFECTS.gh_fire]: { frames: 16, frameMs: 74, hitFrame: 7, socket: 'body', draw: holyFire },
  [SKILL_EFFECTS.counterscale]: { frames: 11, frameMs: 79, hitFrame: 5, socket: 'body', self: true, draw: guard },
};
