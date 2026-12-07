// 夥伴的手勢與聖焰取自 Higgsfield 預覽，去背後接到戰鬥的施術、命中與連擊節點。
import { GODHAND_COMPANION_BASIC, GODHAND_COMPANION_LOVE, GODHAND_COMPANION_STAY } from '../data/godhand';
import { dashProgress, pixel, pixelArc, pixelStroke, travel, type AnimatedFx, type FxPoint } from './skill-fx-helpers';
import type { UltimatePose } from './ultimate-fx-shared';

const GOLD = '#ffc667', IVORY = '#fff5cb', VIOLET = '#b29ee1';
const TAU = Math.PI * 2;
const SKILL_EFFECTS = {
  [GODHAND_COMPANION_BASIC]: 'godhand_companion_strike',
  gh_toss: 'godhand_companion_toss',
  gh_fire: 'godhand_companion_fire',
  [GODHAND_COMPANION_LOVE]: 'godhand_companion_love',
  [GODHAND_COMPANION_STAY]: 'godhand_companion_rewind',
  counterscale: 'godhand_companion_guard',
} as const;
type HandFx = (typeof SKILL_EFFECTS)[keyof typeof SKILL_EFFECTS];
export const godHandCompanionFx = (skill: string) => SKILL_EFFECTS[skill as keyof typeof SKILL_EFFECTS];
export const GODHAND_COMPANION_TOSS_FX = SKILL_EFFECTS.gh_toss;

let poses: HTMLImageElement | undefined;
let fire: HTMLImageElement | undefined;
let seals: HTMLImageElement | undefined;

export function loadGodHandCompanionArt() {
  if (poses) return;
  poses = new Image();
  poses.src = new URL('../art/vfx/godhand-companion/poses.webp', import.meta.url).href;
  fire = new Image();
  fire.src = new URL('../art/vfx/godhand-companion/fire.webp', import.meta.url).href;
  seals = new Image();
  seals.src = new URL('../art/vfx/godhand-companion/seals.webp', import.meta.url).href;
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

const TRACKS: Record<HandFx | 'gh_pull', { cells: number[]; advance: number[]; lift: number[] }> = {
  gh_pull: {
    cells: [0, 1, 1, 3, 3, 4, 4, 5, 5, 5, 5, 5, 6, 6, 7, 7, 7, 7, 6, 6, 9, 9, 4, 4, 1, 0],
    advance: [0, -1, -2, -3, -2, 0, 1, 3, 5, 6, 7, 8, 8, 7, 6, 5, 3, 2, 1, 0, -1, -1, -1, 0, 0, 0],
    lift: [0, 1, 2, 3, 4, 5, 5, 6, 7, 7, 8, 9, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0, 0, 0, 0],
  },
  [SKILL_EFFECTS[GODHAND_COMPANION_BASIC]]: {
    cells: [0, 1, 4, 12, 12, 12, 12, 12, 5, 4, 0],
    advance: [0, -2, -4, 0, 4, 10, 7, 5, 3, 1, 0],
    lift: [0, 1, 2, 3, 4, 4, 4, 3, 2, 1, 0],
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
  [SKILL_EFFECTS[GODHAND_COMPANION_LOVE]]: {
    cells: [0, 1, 4, 10, 10, 11, 11, 11, 11, 11, 10, 10, 4, 0, 0],
    advance: [0, -2, -4, -4, 1, 4, 6, 8, 8, 7, 4, 1, 0, 0, 0],
    lift: [0, 1, 2, 4, 5, 6, 5, 4, 3, 3, 2, 2, 1, 0, 0],
  },
  [SKILL_EFFECTS[GODHAND_COMPANION_STAY]]: {
    cells: [0, 1, 4, 5, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 5, 4, 1, 0],
    advance: [0, -1, -3, -5, -5, -3, 1, 3, 4, 4, 3, 3, 2, 1, 0, 0, 0, 0],
    lift: [0, 1, 3, 5, 6, 6, 6, 7, 6, 6, 5, 4, 3, 2, 2, 1, 1, 0],
  },
  [SKILL_EFFECTS.counterscale]: {
    cells: [0, 1, 1, 4, 4, 4, 4, 5, 6, 9, 0],
    advance: [0, -2, -4, -6, -6, -5, -5, -4, -3, -1, 0],
    lift: [0, 1, 3, 6, 8, 8, 7, 5, 3, 1, 0],
  },
};

export function godHandCompanionPose(code: string, frame: number, reduced: boolean, missed: boolean, bounce?: number): (UltimatePose & { cell: number }) | undefined {
  const track = TRACKS[code as keyof typeof TRACKS];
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

function seal(ctx: CanvasRenderingContext2D, cell: number, point: FxPoint, size: number) {
  if (!seals?.naturalWidth) return false;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(seals, cell * 128, 0, 128, 128, Math.round(point.x - size / 2), Math.round(point.y - size / 2), size, size);
  return true;
}

export const GODHAND_COMPANION_ENTRY_MS = 1200;

export function drawGodHandCompanionEntry(ctx: CanvasRenderingContext2D, layer: 'back' | 'front', point: FxPoint, progress: number) {
  const opening = Math.min(1, progress * 6);
  const lingering = Math.min(1, (1 - progress) * 3.2);
  const width = 8 + 22 * opening;
  const landing = { x: point.x, y: point.y - 2 };
  ctx.save();
  ctx.globalAlpha *= opening * lingering;
  if (layer === 'back') {
    const light = ctx.createLinearGradient(0, 1, 0, landing.y);
    light.addColorStop(0, '#fff3c5');
    light.addColorStop(.65, '#edbd67b3');
    light.addColorStop(1, '#d9954526');
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(landing.x - 6, 0);
    ctx.lineTo(landing.x + 6, 0);
    ctx.lineTo(landing.x + width, landing.y);
    ctx.lineTo(landing.x - width, landing.y);
    ctx.fill();
    pixelStroke(ctx, [{ x: landing.x, y: 0 }, { x: landing.x, y: 23 + opening * 8 }], IVORY, 2);
    rings(ctx, landing, 12 + opening * 17, progress * 16);
  } else {
    ctx.globalAlpha *= Math.min(1, progress * 4.5);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = landing.x + side * (10 + i * 5 + progress * 22);
        const y = landing.y - (i % 2) * 3 + progress * 2;
        pixel(ctx, '#9b8bbc', x - 7, y, 14, 4);
        pixel(ctx, '#dbcae2', x - 6, y - 3, 12, 5);
        pixel(ctx, '#f4e6e9', x - 3, y - 6, 7, 4);
      }
      cross(ctx, { x: landing.x + side * (10 + progress * 26), y: landing.y - 9 - progress * 20 }, 2, GOLD);
    }
  }
  ctx.restore();
}

const love: AnimatedFx['draw'] = (ctx, layer, frame, source, target, _missed, dir) => {
  const contact = 8, age = frame - contact;
  const point = age < 0 ? travel(source, target, Math.max(0, (frame - 1) / (contact - 1)), 16)
    : { x: target.x, y: target.y - 7 };
  ctx.globalAlpha *= Math.min(1, (frame + 1) / 3, (15 - frame) / 5);
  if (layer === 'particles') {
    if (age >= 0) sparks(ctx, point, age, 12);
    return;
  }
  const radius = age < 0 ? 5 + frame : 18 + age * 2;
  if (layer === 'back') {
    if (frame >= 3) pixelArc(ctx, point, radius, radius * .52, -1.8 - frame * .22, Math.min(TAU, frame * .95), '#f6acbd', 2);
    return;
  }
  if (!seal(ctx, 0, point, Math.round(Math.min(39, 15 + frame * 3)))) cross(ctx, point, 4, '#ffafbd');
  if (age >= 0) {
    pixelArc(ctx, { x: point.x, y: point.y + 1 }, radius + 2, radius * .52, .1, Math.PI * .86, GOLD, 2);
    cross(ctx, { x: point.x + dir * radius, y: point.y - 2 }, 2, IVORY);
  }
};

const rewind: AnimatedFx['draw'] = (ctx, layer, frame, source, target, _missed, _dir, arena) => {
  const point = travel(source, target, .42, 14);
  const contact = 8, age = frame - contact;
  ctx.globalAlpha *= Math.min(1, (frame + 1) / 4, (18 - frame) / 6);
  if (layer === 'particles') {
    if (age >= 0) sparks(ctx, point, age, 23);
    return;
  }
  const r = Math.min(33, 17 + frame * 2);
  if (layer === 'back') {
    pixelArc(ctx, { x: point.x, y: point.y + 18 }, r + 7, 9, -frame * .33, Math.PI * 1.65, '#7da5d9', 1);
    return;
  }
  const tick = age < 0 ? 1 : Math.min(4, 2 + Math.floor(age / 2));
  const size = arena.reduced ? 46 : 23 + Math.min(7, frame) * 7;
  ctx.save();
  ctx.fillStyle = '#172652b3';
  ctx.beginPath();
  ctx.arc(Math.round(point.x), Math.round(point.y), size * .445, 0, TAU);
  ctx.fill();
  ctx.restore();
  if (!seal(ctx, tick, point, size)) pixelArc(ctx, point, r, r, 0, TAU, '#afd9ff', 2);
  if (age >= 0) pixelArc(ctx, point, r + 3, r + 3, .3 - age * .31, Math.PI * .84, '#afd9ff', 1);
};

const strike: AnimatedFx['draw'] = (ctx, layer, frame, source, target, _missed, dir) => {
  const age = frame - 5, fingertip = { x: source.x + dir * 24, y: source.y - 13 };
  if (layer === 'particles') {
    if (age >= 0) sparks(ctx, target, age, 13);
    return;
  }
  if (age < 0) {
    if (layer === 'front' && frame > 1) cross(ctx, fingertip, frame);
    return;
  }
  ctx.globalAlpha *= Math.max(0, 1 - age / 6);
  if (layer === 'back') {
    rings(ctx, { x: target.x, y: target.y + 11 }, 12 + age * 4, age);
    return;
  }
  if (age < 3) {
    pixelStroke(ctx, [fingertip, target], '#ad825b', 4 - age);
    pixelStroke(ctx, [fingertip, target], IVORY, 1);
  }
  cross(ctx, target, Math.max(2, 8 - age));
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
  [SKILL_EFFECTS[GODHAND_COMPANION_BASIC]]: { frames: 11, frameMs: 74, hitFrame: 5, socket: 'body', draw: strike },
  [SKILL_EFFECTS.gh_toss]: { frames: 13, frameMs: 76, hitFrame: 6, socket: 'body', draw: toss },
  [SKILL_EFFECTS.gh_fire]: { frames: 16, frameMs: 74, hitFrame: 7, socket: 'body', draw: holyFire },
  [SKILL_EFFECTS[GODHAND_COMPANION_LOVE]]: { frames: 15, frameMs: 72, hitFrame: 8, socket: 'body', draw: love },
  [SKILL_EFFECTS[GODHAND_COMPANION_STAY]]: { frames: 18, frameMs: 74, hitFrame: 8, socket: 'body', draw: rewind },
  [SKILL_EFFECTS.counterscale]: { frames: 11, frameMs: 79, hitFrame: 5, socket: 'body', self: true, draw: guard },
};
