// 岩盤先拱起再錯開，落地招式則用碎片與塵團表現重量。
import { dashProgress, facetTile, pixel, tile, travel, type AnimatedFx, type FxLayer, type FxPoint } from './skill-fx-helpers';

const ROCK = ['#483c55', '#785969', '#b28378', '#dfab86', '#ffe2ad'];
const DUST = ['#6a5674', '#9b7e8f', '#c9a997', '#f0cfad'];
const GEM = ['#574254', '#a77759', '#dda16b', '#ffdc9a', '#fff6cc'];
const TOXIN = ['#3d345c', '#705291', '#a65fbb', '#d897df', '#fae0f5'];
const REST = ['#354165', '#57648d', '#8a9fbd', '#d3e4e5'];

const slab = facetTile(34, 18, [
  [ROCK[0], [[0,13],[8,9],[13,3],[23,0],[34,7],[32,13],[22,18],[10,16]]],
  [ROCK[2], [[2,13],[9,10],[15,4],[23,1],[32,7],[24,10],[17,8],[12,12]]],
  [ROCK[1], [[2,13],[12,12],[17,9],[24,11],[32,8],[30,13],[23,17],[12,15]]],
  [ROCK[3], [[9,10],[16,4],[23,2],[30,6],[23,7],[21,5],[16,7],[14,10]]],
  [ROCK[4], [[17,4],[23,2],[27,4],[23,4],[20,5]]],
  [ROCK[0], [[17,9],[20,10],[17,13],[18,16],[15,15],[14,13]]],
]);
const pillar = facetTile(27, 30, [
  [ROCK[0], [[0,26],[3,19],[8,12],[9,5],[16,0],[26,11],[25,20],[27,24],[21,29],[8,30]]],
  [ROCK[2], [[2,25],[6,17],[10,11],[11,5],[16,2],[24,11],[18,15],[14,22],[11,28],[5,28]]],
  [ROCK[1], [[24,12],[23,20],[25,24],[20,28],[12,28],[15,22],[18,16]]],
  [ROCK[3], [[7,19],[12,11],[12,6],[16,3],[20,7],[15,9],[15,14],[12,16],[11,21]]],
  [ROCK[4], [[13,7],[16,3],[19,6],[17,8],[14,9]]],
  [ROCK[0], [[24,16],[19,18],[18,22],[15,24],[15,26],[19,24],[21,20],[24,19]]],
]);
const dust = facetTile(29, 15, [
  [DUST[0], [[0,11],[4,7],[9,6],[12,2],[17,0],[22,4],[26,4],[29,8],[26,13],[16,15],[6,14]]],
  [DUST[1], [[2,11],[6,8],[10,8],[13,4],[17,2],[21,5],[25,5],[27,9],[24,12],[15,14],[7,13]]],
  [DUST[2], [[4,10],[10,9],[14,5],[17,3],[20,6],[24,6],[26,8],[21,9],[17,8],[15,11],[9,12]]],
  [DUST[3], [[15,5],[17,3],[20,6],[18,6],[16,8],[13,8]]],
]);
const disk = facetTile(28, 26, [
  [ROCK[0], [[0,10],[5,3],[12,0],[22,1],[28,8],[28,17],[21,24],[12,26],[4,22],[0,17]]],
  [ROCK[1], [[2,10],[6,4],[14,1],[22,3],[26,8],[27,16],[20,23],[11,24],[4,20],[1,15]]],
  [ROCK[2], [[3,11],[8,5],[14,3],[21,4],[24,9],[22,15],[18,20],[11,22],[6,18]]],
  [ROCK[3], [[5,12],[9,6],[15,4],[20,6],[17,9],[13,8],[9,13],[7,16]]],
  [ROCK[0], [[10,14],[14,9],[19,10],[21,14],[16,19],[11,18]]],
  [ROCK[4], [[7,10],[10,6],[15,5],[12,8],[10,10]]],
  [ROCK[2], [[12,14],[16,11],[19,13],[17,16],[13,17]]],
]);
const strike = facetTile(42, 26, [
  [ROCK[0], [[0,24],[7,17],[12,15],[9,9],[18,13],[21,1],[25,0],[27,10],[34,7],[33,13],[42,17],[35,19],[35,24],[24,21],[14,26],[10,22]]],
  [ROCK[2], [[4,22],[13,17],[14,13],[19,16],[23,4],[25,2],[26,13],[31,9],[30,15],[39,17],[32,19],[32,21],[24,19],[15,24],[12,21]]],
  [ROCK[4], [[12,20],[18,18],[23,10],[25,5],[25,14],[29,12],[27,16],[34,17],[25,18],[21,22],[17,21]]],
]);
const gem = facetTile(12, 16, [
  [GEM[0], [[0,8],[5,0],[8,1],[12,7],[10,12],[6,16],[2,13]]],
  [GEM[2], [[1,8],[5,2],[8,2],[11,7],[8,12],[6,15],[3,12]]],
  [GEM[3], [[2,8],[6,2],[9,5],[7,8],[5,13]]],
  [GEM[4], [[4,8],[6,4],[8,6],[6,9]]],
]);
const toxin = facetTile(14, 16, [
  [TOXIN[0], [[0,10],[2,7],[5,7],[9,0],[12,5],[14,10],[11,15],[6,16],[2,14]]],
  [TOXIN[2], [[1,10],[3,8],[6,8],[9,2],[12,8],[12,11],[10,14],[6,15],[2,13]]],
  [TOXIN[1], [[7,13],[10,10],[12,7],[13,11],[10,14],[6,15],[3,13]]],
  [TOXIN[3], [[3,10],[7,8],[9,3],[10,6],[8,10],[6,12],[4,12]]],
  [TOXIN[4], [[5,9],[8,7],[8,9],[6,10]]],
]);
const miasma = facetTile(31, 20, [
  [TOXIN[0], [[0,13],[4,8],[8,9],[11,4],[18,1],[23,2],[26,6],[29,6],[31,12],[28,16],[21,19],[16,18],[10,20],[3,18]]],
  [TOXIN[1], [[2,13],[7,9],[9,10],[13,5],[18,3],[22,3],[26,8],[29,8],[29,12],[26,16],[21,17],[16,16],[11,19],[5,17]]],
  [TOXIN[2], [[5,13],[10,10],[14,6],[19,4],[22,5],[25,10],[28,10],[26,13],[22,14],[17,11],[14,14],[10,14],[8,16]]],
  [TOXIN[3], [[12,10],[16,6],[21,5],[23,7],[19,7],[17,9]]],
  [TOXIN[4], [[15,8],[19,6],[21,6],[19,7]]],
]);
const moon = facetTile(25, 28, [
  [REST[0], [[0,12],[4,4],[12,0],[18,0],[20,2],[15,5],[12,10],[13,16],[18,20],[25,19],[24,23],[19,27],[10,28],[3,23]]],
  [REST[1], [[2,12],[5,5],[12,1],[18,1],[13,5],[10,11],[11,17],[16,21],[23,21],[19,25],[11,27],[5,23]]],
  [REST[2], [[3,12],[6,6],[13,2],[17,2],[11,6],[8,12],[9,18],[14,22],[21,22],[17,25],[10,25],[5,21]]],
  [REST[3], [[5,12],[7,7],[14,3],[11,7],[8,9],[7,14],[8,19],[6,17]]],
]);
const star = tile(['....d....','....g....','...dgd...','..dgwgd..','dgwgggwgd','..dgwgd..','...dgd...','....g....','....d....'],
  { d: REST[0], g: REST[2], w: REST[3] });
const CHIPS = [[-1,-.4],[-.53,-.95],[.03,-1.07],[.48,-.84],[.91,-.48],[.82,.16],[-.68,.27]] as const;
type Draw = AnimatedFx['draw'];

function debris(ctx: CanvasRenderingContext2D, center: FxPoint, age: number, dir: number, force: number) {
  ctx.globalAlpha *= Math.max(0, 1 - age / 8);
  for (const [i,[x,y]] of CHIPS.entries()) {
    slab(ctx, center.x + x * (force + age * 5), center.y + y * (4 + age * 5) + age * age * .49,
      i % 2 ? dir : -dir, .17 + i % 3 * .04);
  }
}

function quake(ctx: CanvasRenderingContext2D, layer: FxLayer, age: number, source: FxPoint, target: FxPoint, missed: boolean, dir: number, strong: boolean) {
  if (layer === 'particles') {
    if (age >= 0 && !missed) debris(ctx, target, age, dir, strong ? 23 : 10);
    return;
  }
  const back = layer === 'back', count = strong ? 7 : 4;
  const rock = strong ? pillar : slab;
  for (let i = 0; i < count; i++) {
    const spread = i / (count - 1);
    const local = age + Math.round((1 - spread) * (count - 1));
    if (local < -2 || local > 5) continue;
    const point = travel(source, target, spread);
    const size = [.26,.55,1,1.12,1.02,.83,.64,.41][local + 2] * (strong ? .85 + spread * .38 : .64 + spread * .28);
    ctx.save();
    ctx.globalAlpha *= Math.min(1, (6 - local) / 5) * (back ? .72 : 1);
    if (back) {
      rock(ctx, point.x + dir * (i % 2 ? 5 : -4), point.y - 6 - size * (strong ? 15 : 6), i % 2 ? -dir : dir, size);
    } else {
      slab(ctx, point.x + dir * (i % 2 ? -5 : 3), point.y + (i % 2 ? 5 : 1), dir, size * (strong ? 1.17 : 1));
      if (local >= 0) dust(ctx, point.x - dir * (6 + local * 4), point.y - local, -dir, .63 + size * .37);
    }
    ctx.restore();
  }
}

const MICROQUAKE = 5, BIGQUAKE = 7;
const drawMicroquake: Draw = (ctx, layer, frame, source, target, missed, dir) => quake(ctx, layer, frame - MICROQUAKE, source, target, missed, dir, false);
const drawBigquake: Draw = (ctx, layer, frame, source, target, missed, dir) => quake(ctx, layer, frame - BIGQUAKE, source, target, missed, dir, true);

const FOCUS = 5;
const drawFocus: Draw = (ctx, layer, frame, center, _target, _missed, dir) => {
  const age = frame - FOCUS;
  if (age > 1) ctx.globalAlpha *= Math.max(0, 1 - (age - 1) * .15);
  if (layer === 'particles') {
    if (age < 0) return;
    for (let i = 0; i < 6; i++) {
      const spread = Math.sin(i * 1.2) * (11 + age * 2);
      gem(ctx, center.x + spread, center.y - 12 - i % 3 * 6 - age * (2 + i % 2), dir, .24 + i % 2 * .1);
    }
    return;
  }
  const back = layer === 'back';
  if (back) ctx.globalAlpha *= .72;
  for (let i = -1; i <= 1; i++) {
    const spread = (17 - Math.min(frame, 5) * 1.9) * i + (back ? -8 : 8) * dir;
    const y = center.y + (back ? -7 : 12) - Math.min(frame, 6) * 2.1 - Math.abs(i) * 5 - Math.max(0, age) * 2;
    gem(ctx, center.x + spread, y, dir, .45 + Math.min(frame, 5) * .11 - Math.abs(i) * .14);
  }
  if (!back && age >= 0 && age <= 2) gem(ctx, center.x, center.y - 15, dir, 1.11 + age * .13);
};

const ROLL = 4;
const ROLL_STEPS = [0,.07,.32,.69,1,.7,.31,0];
const drawRollout: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - ROLL;
  if (layer === 'back' && age <= 2) {
    ctx.globalAlpha *= .74 - Math.max(0, age) * .17;
    dust(ctx, source.x - dir * (7 + frame * 2), source.y + 10, -dir, .59 + frame * .1);
  } else if (layer === 'front' && age < 0) {
    ctx.save();
    ctx.translate(Math.round(source.x + dir * (4 + frame * 2)), Math.round(source.y + 4));
    ctx.rotate(frame * dir * .82);
    disk(ctx, 0, 0, dir, .66 + frame * .11);
    ctx.restore();
  } else if (age >= 0 && !missed) {
    if (layer === 'front' && age <= 3) {
      ctx.globalAlpha *= 1 - age * .23;
      disk(ctx, target.x + age * dir * 4, target.y + 2, dir, 1.06 - age * .12);
      slab(ctx, target.x - dir * 3, target.y + 12, -dir, .79 + age * .08);
    } else if (layer === 'particles') debris(ctx, target, age, dir, 12);
  } else if (layer === 'front' && missed && age <= 1) {
    ctx.globalAlpha *= .63 - age * .25;
    disk(ctx, source.x + dir * 9, source.y + 1, dir, .85);
  }
};

const SMALL_TOXIN = 5, LARGE_TOXIN = 6;
function drawToxin(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean, dir: number, dense: boolean) {
  const age = frame - (dense ? LARGE_TOXIN : SMALL_TOXIN);
  if (layer === 'front' && (age < 0 || (missed && age <= 1))) {
    const steps = dense ? [0,.08,.25,.45,.65,.83,1,1.15] : [0,.14,.33,.55,.79,1,1.18];
    if (age >= 0) ctx.globalAlpha *= .64 - age * .28;
    const point = travel(source, target, steps[frame], dense ? 7 : 13);
    const stamp = dense ? miasma : toxin;
    stamp(ctx, point.x, point.y, dir, .57 + frame * .093);
    if (frame > 1) toxin(ctx, point.x - dir * (dense ? 14 : 8), point.y + 5, -dir, dense ? .78 : .45);
    return;
  }
  if (age < 0 || missed) return;
  if (layer === 'particles') {
    ctx.globalAlpha *= Math.max(0, 1 - age / 9);
    for (const [i,[x,y]] of CHIPS.entries()) {
      if (!dense && i % 2) continue;
      toxin(ctx, target.x + x * ((dense ? 23 : 12) + age * 3), target.y + y * (10 + age * 2) - age * 2,
        i % 2 ? dir : -dir, .3 + i % 3 * .08);
    }
  } else if (age <= 5) {
    const back = layer === 'back';
    ctx.globalAlpha *= (back ? .71 : 1) * (1 - age * .16);
    if (dense) {
      miasma(ctx, target.x + dir * (back ? 12 : -6), target.y - (back ? 12 : -5) - age * 2, -dir, 1.21 + age * .15);
      miasma(ctx, target.x - dir * (back ? 8 : -11), target.y - (back ? 2 : 7) - age * 3, dir, .7 + age * .1);
    } else if (!back) {
      toxin(ctx, target.x, target.y - 4 - age * 3, dir, 1.13 + age * .08);
      toxin(ctx, target.x + dir * (8 + age), target.y + 4 + age, -dir, .61);
    }
  }
}

const drawMicrotoxin: Draw = (ctx, layer, frame, source, target, missed, dir) => drawToxin(ctx, layer, frame, source, target, missed, dir, false);
const drawMegatoxin: Draw = (ctx, layer, frame, source, target, missed, dir) => drawToxin(ctx, layer, frame, source, target, missed, dir, true);

const SLAM = 6;
const SLAM_STEPS = [0,-.04,.04,.2,.48,.79,1,.89,.71,.53,.32,.14,0];
const SLAM_LIFT = [0,-3,-9,-21,-31,-24,0,-2,-5,-5,-3,-2,0];
const STUN = 5;
const STUN_STEPS = [0,-.08,.04,.25,.63,1,.88,.66,.41,.18,0];

function drawSlam(ctx: CanvasRenderingContext2D, layer: FxLayer, age: number, source: FxPoint, target: FxPoint, missed: boolean, dir: number, heavy: boolean) {
  if (age < 0 || missed) {
    if (layer === 'back' && age <= 2) {
      ctx.globalAlpha *= .64;
      dust(ctx, source.x - dir * 11, source.y + 9, -dir, heavy ? .96 : .75);
    }
    return;
  }
  if (layer === 'particles') {
    debris(ctx, target, age, dir, heavy ? 27 : 17);
  } else if (age <= 5) {
    const back = layer === 'back';
    ctx.globalAlpha *= (back ? .72 : 1) * (1 - age / 6);
    if (heavy) {
      for (const x of [-1,1]) dust(ctx, target.x + x * (15 + age * 7), target.y + (back ? 0 : 12) - age, x, 1 + age * .1);
      if (!back) strike(ctx, target.x, target.y + 6, dir, 1.34 + age * .14);
    } else if (back) {
      slab(ctx, target.x + dir * 13, target.y + 8 - age * 3, dir, .81 + age * .08);
    } else {
      strike(ctx, target.x - dir * 6 + dir * age * 3, target.y, dir, .94 + age * .1);
      for (let i = 0; i < 3; i++) gem(ctx, target.x + dir * (i - 1) * (12 + age * 3), target.y - 12 - (i % 2) * 5 - age * 4, dir, .48);
    }
  }
}

const drawBodyslam: Draw = (ctx, layer, frame, source, target, missed, dir) => drawSlam(ctx, layer, frame - SLAM, source, target, missed, dir, true);
const drawStunslam: Draw = (ctx, layer, frame, source, target, missed, dir) => drawSlam(ctx, layer, frame - STUN, source, target, missed, dir, false);

const SLEEP = 6;
const drawDeepsleep: Draw = (ctx, layer, frame, center, _target, _missed, dir) => {
  const age = frame - SLEEP;
  const life = frame < 3 ? .45 + frame * .18 : age < 3 ? 1 : 1 - (age - 2) * .116;
  ctx.globalAlpha *= life;
  if (layer === 'back') {
    moon(ctx, center.x - dir * (16 + age * .74), center.y - 13 - Math.max(0, age), dir, .48 + Math.min(frame, 8) * .103);
  } else if (layer === 'front') {
    const lift = Math.max(0, age);
    dust(ctx, center.x + dir * 10, center.y + 10, dir, .65 + Math.min(frame, 8) * .073);
    for (let i = 0; i < Math.min(4, frame + 1); i++) {
      star(ctx, center.x + dir * (3 + i * 5 + lift * (1 + i % 2) * .8), center.y - 8 - i * 5 - lift * 2.2,
        dir, .48 + i % 3 * .18);
    }
  } else if (age >= 0) {
    for (const [i,[x,y]] of CHIPS.entries()) {
      if (i % 2) continue;
      pixel(ctx, REST[3], center.x + x * 21, center.y + y * 16 - age * 2, 2, 2);
    }
  }
};

export const KINETIC_FX: Partial<Record<string, AnimatedFx>> = {
  focus: { frames: 13, frameMs: 54, hitFrame: FOCUS, socket: 'body', draw: drawFocus, self: true },
  microquake: { frames: 13, frameMs: 53, hitFrame: MICROQUAKE, socket: 'ground', targetSocket: 'ground', draw: drawMicroquake },
  rollout: { frames: 8, frameMs: 44, hitFrame: ROLL, socket: 'body', draw: drawRollout, dash: (frame,miss) => dashProgress(ROLL_STEPS,frame,miss), repeat: true },
  microtoxin: { frames: 13, frameMs: 52, hitFrame: SMALL_TOXIN, socket: 'mouth', draw: drawMicrotoxin },
  bodyslam: { frames: 15, frameMs: 56, hitFrame: SLAM, socket: 'body', draw: drawBodyslam, dash: (frame,miss) => dashProgress(SLAM_STEPS,frame,miss), dashLift: (frame) => dashProgress(SLAM_LIFT,frame,false) },
  deepsleep: { frames: 17, frameMs: 60, hitFrame: SLEEP, socket: 'body', draw: drawDeepsleep, self: true },
  bigquake: { frames: 16, frameMs: 58, hitFrame: BIGQUAKE, socket: 'ground', targetSocket: 'ground', draw: drawBigquake },
  stunslam: { frames: 13, frameMs: 54, hitFrame: STUN, socket: 'body', draw: drawStunslam, dash: (frame,miss) => dashProgress(STUN_STEPS,frame,miss) },
  megatoxin: { frames: 15, frameMs: 56, hitFrame: LARGE_TOXIN, socket: 'mouth', draw: drawMegatoxin },
};
