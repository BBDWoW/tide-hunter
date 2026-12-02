// 聖林的葉節與花苞以像素圖塊描繪，飛行招式以羽片及分段的氣流表現。
import { facetTile, pixel, tile, travel, type AnimatedFx } from './skill-fx-helpers';

const LEAF = ['#24464b', '#397859', '#7eb85e', '#b8de70', '#f2f8ae'];
const GOLD = ['#554354', '#9c7755', '#e4b870', '#fff3b2'];
const AIR = ['#34526b', '#588ca3', '#89c7ce', '#c5eee6', '#f6ffe6'];
const leaves = facetTile(25, 23, [
  [LEAF[0], [[0,22],[3,15],[7,12],[4,8],[3,2],[9,3],[13,8],[17,3],[25,0],[24,8],[19,14],[16,15],[19,18],[17,21],[10,20],[6,23]]],
  [LEAF[1], [[1,21],[7,14],[9,12],[6,8],[5,4],[10,6],[13,10],[16,5],[23,2],[22,8],[18,12],[14,15],[17,18],[16,20],[10,18],[5,22]]],
  [LEAF[2], [[8,16],[12,12],[16,7],[22,3],[20,8],[15,13],[11,14],[16,17],[16,18],[11,17],[6,21]]],
  [LEAF[2], [[6,5],[10,7],[12,11],[10,12],[8,9]]],
  [LEAF[3], [[13,11],[17,6],[22,3],[18,8],[16,9]]],
  [LEAF[4], [[19,5],[22,3],[21,5],[18,7]]],
]);
const bud = facetTile(17, 20, [
  [LEAF[0], [[7,20],[5,16],[5,12],[0,9],[1,5],[6,6],[8,0],[13,1],[15,5],[14,9],[17,11],[13,15],[9,15],[9,20]]],
  [GOLD[1], [[5,7],[8,1],[12,2],[14,5],[12,10],[9,12],[6,11]]],
  [GOLD[2], [[7,7],[9,2],[12,3],[13,5],[11,8],[9,10]]],
  [GOLD[3], [[8,5],[10,2],[12,4],[10,6]]],
  [LEAF[2], [[1,6],[5,8],[7,12],[9,13],[12,10],[15,11],[13,14],[9,15],[8,18],[7,16],[6,13],[3,11]]],
  [LEAF[3], [[1,6],[5,7],[7,11],[5,10]]],
]);
const seed = tile([
  '...ddds.....','..dsrgd.....','.dsrrgd.....','dswrrgd.....','dswrgdd.....',
  'dsrgdpdd...d','.dggddpdd.dd','..ddd.ddppdd','.......dddd.',
], { d: GOLD[0], s: GOLD[2], g: GOLD[1], r: GOLD[2], p: LEAF[2], w: GOLD[3] });
const petal = facetTile(9, 7, [
  [GOLD[0], [[0,5],[2,1],[7,0],[9,2],[7,6],[4,7]]],
  [GOLD[2], [[1,5],[3,2],[7,1],[8,2],[6,5],[4,6]]],
  [GOLD[3], [[2,4],[4,2],[7,1],[6,3],[4,4]]],
]);
const rootBed = facetTile(33, 11, [
  [LEAF[0], [[0,8],[6,4],[12,5],[16,2],[24,0],[33,5],[29,9],[19,11],[9,10]]],
  [LEAF[1], [[2,8],[8,5],[13,6],[17,3],[24,1],[31,5],[26,8],[21,7],[14,9],[9,8]]],
  [LEAF[2], [[9,7],[14,7],[19,3],[24,2],[29,5],[25,5],[21,4],[18,7],[14,8]]],
  [GOLD[2], [[7,6],[10,6],[10,8],[7,8]]],
  [LEAF[3], [[23,2],[26,2],[28,4],[24,4]]],
]);
const feather = facetTile(31, 18, [
  [AIR[0], [[0,18],[5,11],[12,7],[19,2],[30,0],[31,4],[27,9],[24,9],[26,11],[20,13],[15,13],[15,15],[8,16]]],
  [AIR[1], [[3,16],[6,11],[13,7],[20,3],[29,1],[29,5],[25,8],[21,9],[24,11],[19,12],[14,12],[13,14],[8,15]]],
  [AIR[2], [[4,15],[8,11],[14,7],[21,3],[30,1],[28,5],[23,8],[19,8],[20,10],[13,11],[10,13]]],
  [AIR[3], [[7,13],[14,7],[21,4],[28,2],[25,5],[21,6],[17,8],[14,9],[12,11]]],
  [AIR[4], [[14,8],[21,4],[29,2],[24,5],[20,6]]],
]);
const windSheet = facetTile(37, 15, [
  [AIR[0], [[0,12],[8,8],[14,6],[20,3],[29,0],[37,1],[32,6],[26,6],[21,9],[15,10],[9,13],[4,15]]],
  [AIR[1], [[2,12],[9,9],[15,7],[21,4],[29,1],[35,2],[31,5],[25,5],[20,8],[16,9],[8,12]]],
  [AIR[2], [[6,11],[13,8],[19,7],[24,4],[34,2],[29,4],[25,5],[19,8],[14,8]]],
  [AIR[3], [[17,7],[24,4],[32,2],[28,4],[24,5]]],
]);
const swirl = facetTile(49, 25, [
  [AIR[0], [[0,16],[5,10],[13,8],[17,3],[24,1],[34,0],[44,4],[49,10],[46,16],[38,19],[32,20],[23,25],[14,24],[8,21],[2,21]]],
  [AIR[1], [[2,17],[7,11],[14,9],[19,4],[30,1],[38,2],[45,6],[47,10],[44,15],[36,17],[30,20],[22,23],[14,22],[12,19],[5,20]]],
  [AIR[2], [[3,16],[9,12],[17,10],[21,5],[30,2],[37,3],[43,6],[45,10],[42,12],[35,13],[40,9],[37,7],[30,7],[23,9],[19,13],[13,15],[7,18]]],
  [AIR[2], [[14,21],[20,19],[25,15],[32,14],[38,14],[44,12],[41,15],[36,16],[30,18],[23,21],[19,22]]],
  [AIR[3], [[10,12],[17,10],[22,5],[28,3],[35,3],[41,5],[43,8],[38,6],[30,5],[24,7],[20,10],[15,12]]],
  [AIR[4], [[23,6],[29,3],[36,4],[33,5],[29,5]]],
]);
const DRAFT = [[-1,-.52],[-.7,-.94],[-.19,-1],[.49,-.81],[.97,-.59],[1.11,.06],[.67,.45],[-.43,.52]] as const;

type Draw = AnimatedFx['draw'];

const GROVE = 7;
const drawSacredgrove: Draw = (ctx, layer, frame, source, target, _missed, dir) => {
  const age = frame - GROVE, extent = Math.min(1, frame / GROVE);
  const center = travel(source, target, .5);
  ctx.globalAlpha *= age <= 2 ? .74 + Math.min(frame, 5) * .052 : 1 - (age - 2) / 8;
  if (layer === 'back' || layer === 'front') {
    const back = layer === 'back';
    for (let i = -3; i <= 3; i++) {
      const growth = Math.min(1, (frame + 1 - Math.abs(i) * 1.4) / 5);
      if (growth <= 0) continue;
      const p = travel(source, target, .5 + i * (.08 + extent * .135));
      const y = p.y + (back ? -6 : 6) + Math.abs(i) % 2 * 5;
      const face = i % 2 ? dir : -dir;
      if (!back) rootBed(ctx, p.x, y, face, .47 + growth * .62);
      leaves(ctx, p.x + (back ? 5 : -5), y - growth * (9 + (i + 3) % 3 * 4), face, growth * (back ? 1.26 : .81));
      if (back && growth > .51) bud(ctx, p.x - 4, y - growth * 23, -face, growth * .86);
    }
  } else if (age >= 0) {
    for (let i = 0; i < 10; i++) {
      const x = center.x + (i - 4.5) * (19 + age) + Math.sin(age * .65 + i) * 6;
      const y = center.y - (i % 4) * 5 - age * (2 + i % 3);
      petal(ctx, x, y, i % 2 ? dir : -dir, .53 + i % 3 * .15);
    }
  }
};

const SEED = 6;
const drawSeedleech: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - SEED;
  if (layer === 'front' && (age < 0 || (missed && age < 2))) {
    if (age >= 0) ctx.globalAlpha *= .63 - age * .29;
    const point = travel(source, target, [0,.09,.25,.46,.67,.86,1,1.16][frame], 19);
    seed(ctx, point.x, point.y, frame % 3 === 0 ? -dir : dir, .78 + frame * .077);
    if (frame > 2) petal(ctx, point.x - dir * 9, point.y - 5, -dir, .61);
  } else if (!missed && age >= 0) {
    if (layer !== 'back') {
      for (let i = layer === 'front' ? 0 : 1; i < 6; i += 2) {
        const p = (age - i * .64) / 5.9;
        if (p < 0 || p > 1.08) continue;
        const point = travel(target, source, Math.min(1, p), 8 + i * 3);
        petal(ctx, point.x, point.y, -dir, .64 + i % 3 * .13);
      }
    }
    if (layer !== 'particles' && age <= 5) {
      const back = layer === 'back';
      ctx.globalAlpha *= (back ? .78 : 1) * (1 - age * .16);
      if (!back) rootBed(ctx, target.x, target.y + 9, dir, .97 + age * .12);
      leaves(ctx, target.x + dir * (back ? 9 + age : -6 - age), target.y + 2 - age * 2, back ? dir : -dir, .64 + age * .14);
      if (!back && age <= 1) seed(ctx, target.x + dir * 3, target.y + 1, dir, 1.15);
    }
  }
};

const FEATHER = 5;
const drawFeatherblade: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - FEATHER;
  if (layer === 'front' && (age < 0 || (missed && age < 2))) {
    if (age >= 0) ctx.globalAlpha *= .66 - age * .29;
    const p = [0,.11,.31,.53,.78,1,1.18][frame];
    for (let i = 2; i >= 0; i--) {
      const point = travel(source, target, Math.max(0, p - i * .125), 8 + i * 7);
      feather(ctx, point.x, point.y + (i ? i * 7 - 10 : 0), dir, .7 + frame * .062 - i * .14);
    }
  } else if (!missed && age >= 0) {
    if (layer === 'front' && age <= 4) {
      ctx.globalAlpha *= 1 - age * .19;
      feather(ctx, target.x + dir * age * 4, target.y - 4 - age * 3, dir, 1.47 + age * .043);
      feather(ctx, target.x - dir * 11 + dir * age * 3, target.y + 9, dir, .84);
      if (age === 0) pixel(ctx, AIR[4], target.x - 3, target.y - 2, 7, 2);
    } else if (layer === 'particles') {
      ctx.globalAlpha *= 1 - age / 8;
      for (const [i, [x,y]] of DRAFT.entries()) {
        feather(ctx, target.x + dir * x * (13 + age * 5), target.y + y * (11 + age * 3), i % 2 ? dir : -dir, .24 + i % 3 * .06);
      }
    }
  }
};

const TAIL = 5;
const drawTailwind: Draw = (ctx, layer, frame, center, _target, _missed, dir) => {
  const age = frame - TAIL;
  ctx.globalAlpha *= age < 2 ? .56 + Math.min(frame, 5) * .088 : 1 - (age - 1) / 8;
  if (layer === 'back' || layer === 'front') {
    const back = layer === 'back';
    for (let i = 0; i < 3; i++) {
      const x = center.x + dir * ((i - 1) * 14 - 29 + Math.min(frame, 8) * 4.5 + (back ? -7 : 7));
      const y = center.y + (back ? -15 : 12) + (i % 2 ? 6 : -3) - Math.max(0, age) * 2;
      windSheet(ctx, x, y, dir, .66 + Math.min(frame, 7) * .115 - i * .09);
    }
    if (!back && age >= 0 && age <= 2) windSheet(ctx, center.x + dir * 3, center.y + 3 - age, dir, 1.17);
  } else if (age >= 0) {
    for (let i = 0; i < 5; i++) {
      feather(ctx, center.x + dir * ((i - 2) * 11 + age * (3 + i % 2)), center.y - 7 - i % 3 * 7 - age * 3, dir, .29 + i % 3 * .07);
    }
  }
};

const STORM = 7;
const drawHurricane: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - STORM;
  if (layer === 'particles') {
    if (missed || age < 0) return;
    ctx.globalAlpha *= 1 - age / 10;
    for (const [i, [x, y]] of DRAFT.entries()) {
      windSheet(ctx, target.x + dir * x * (15 + age * 5), target.y + y * (13 + age * 4) - age * 2, dir, .36 + i % 3 * .09);
    }
    return;
  }
  if (missed && age > 3) return;
  const back = layer === 'back';
  const drift = [0,.064,.16,.32,.49,.66,.85,1,1.09,1.16,1.22][Math.min(frame, 10)];
  const center = travel(source, target, age >= 0 && !missed ? 1 : drift);
  const size = age < 0 ? .36 + frame * .111 : 1.23 + age * .08;
  ctx.globalAlpha *= (back ? .68 : 1) * (age < 0 ? .63 + frame * .059 : (1 - age / (missed ? 4 : 10)) * (missed ? .68 : 1));
  for (let i = 0; i < 3; i++) {
    const phase = frame * 1.04 + i * 2.1 + (back ? Math.PI : 0);
    const x = center.x + Math.cos(phase) * (8 + i * 4) * size;
    const y = center.y + (1 - i) * 17 * size - Math.max(0, age);
    swirl(ctx, x, y, i % 2 ? -dir : dir, size * (.77 + i * .16));
  }
  if (!back && age === 0 && !missed) pixel(ctx, AIR[4], center.x - 6, center.y, 12, 3);
};

export const CANOPY_FX: Partial<Record<string, AnimatedFx>> = {
  sacredgrove: { frames: 17, frameMs: 57, hitFrame: GROVE, socket: 'ground', targetSocket: 'ground', draw: drawSacredgrove },
  seedleech: { frames: 15, frameMs: 53, hitFrame: SEED, socket: 'crown', draw: drawSeedleech },
  featherblade: { frames: 13, frameMs: 52, hitFrame: FEATHER, socket: 'wing', draw: drawFeatherblade },
  tailwind: { frames: 14, frameMs: 54, hitFrame: TAIL, socket: 'body', draw: drawTailwind, self: true },
  hurricane: { frames: 17, frameMs: 56, hitFrame: STORM, socket: 'wing', draw: drawHurricane },
};
