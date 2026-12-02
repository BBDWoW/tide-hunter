// 棘果、帶葉的藤節及花瓣各用自己的圖塊，縮小後也能辨識輪廓。
import { dashProgress, facetTile, pixel, travel, type AnimatedFx, type FxPoint } from './skill-fx-helpers';

const VINE = ['#26474e', '#437052', '#6f9c57', '#acce68', '#eef093'];
const THORN = ['#403752', '#77516e', '#a9798e', '#ddad9d', '#ffe9b4'];
const PETAL = ['#69446f', '#c16e98', '#e993a5', '#ffc5b2', '#fff2cc'];
const COMET = ['#4d426b', '#92679c', '#dc887f', '#ffca91', '#fff1b8'];

const husk = facetTile(27, 25, [
  [VINE[0], [[0,11],[5,7],[5,3],[10,4],[15,0],[18,5],[22,4],[23,9],[27,12],[23,16],[24,21],[18,21],[15,25],[10,21],[4,23],[4,17],[0,15]]],
  [VINE[1], [[2,11],[7,8],[7,5],[11,6],[15,2],[17,6],[21,6],[22,10],[25,12],[21,16],[22,20],[17,20],[15,23],[10,20],[6,21],[6,16],[2,14]]],
  [VINE[2], [[4,12],[9,8],[13,7],[15,3],[17,8],[21,8],[22,11],[19,13],[19,18],[14,21],[8,18],[7,15]]],
  [VINE[3], [[6,11],[11,8],[15,7],[15,4],[17,8],[20,9],[17,12],[14,11],[10,14],[8,16]]],
  [THORN[4], [[9,11],[13,9],[15,9],[14,11],[11,13]]],
  [VINE[0], [[10,15],[14,13],[16,15],[15,18],[11,18]]],
]);
const thorn = facetTile(21, 18, [
  [THORN[0], [[0,15],[3,10],[9,8],[14,3],[21,0],[19,7],[16,12],[12,15],[5,18]]],
  [THORN[2], [[2,15],[5,11],[10,9],[15,4],[20,1],[18,7],[15,12],[11,14],[5,17]]],
  [THORN[3], [[4,14],[11,9],[16,4],[19,2],[16,7],[12,11],[9,13],[6,15]]],
  [THORN[4], [[11,10],[15,5],[19,2],[16,6],[14,8]]],
]);
const sprig = facetTile(23, 27, [
  [VINE[0], [[0,26],[1,21],[5,15],[10,12],[5,10],[2,5],[4,0],[10,2],[13,7],[17,4],[23,4],[21,12],[16,16],[10,17],[7,21],[8,24],[4,27]]],
  [VINE[1], [[1,25],[4,20],[7,15],[12,12],[7,9],[4,5],[5,2],[9,3],[12,8],[14,10],[17,6],[21,5],[20,11],[15,15],[10,16],[6,22],[6,24],[4,26]]],
  [VINE[2], [[4,24],[8,17],[13,13],[17,7],[21,6],[19,10],[15,13],[14,15],[9,17],[6,23]]],
  [VINE[3], [[5,3],[8,4],[11,8],[12,11],[9,10],[7,7]]],
  [VINE[4], [[15,11],[18,7],[21,6],[18,9]]],
]);
const root = facetTile(31, 20, [
  [VINE[0], [[0,17],[6,13],[7,8],[11,6],[13,0],[19,1],[19,6],[24,5],[29,7],[31,13],[27,17],[20,16],[16,20],[10,17],[5,19]]],
  [VINE[1], [[3,16],[8,13],[8,9],[12,7],[14,1],[17,2],[18,8],[24,6],[28,8],[29,13],[26,16],[19,15],[16,18],[10,16],[5,17]]],
  [VINE[2], [[7,15],[11,13],[13,7],[15,2],[17,4],[15,11],[19,10],[24,7],[28,9],[25,12],[20,12],[16,15],[13,15]]],
  [VINE[3], [[12,12],[14,7],[15,3],[16,4],[15,8],[14,11]]],
]);
const pollen = facetTile(8, 9, [
  [VINE[0], [[0,4],[4,0],[8,4],[7,7],[4,9],[1,6]]],
  [VINE[3], [[1,4],[4,1],[7,4],[5,7],[3,7]]],
  [VINE[4], [[2,4],[4,2],[5,4],[4,6]]],
]);
const petal = facetTile(15, 13, [
  [PETAL[0], [[0,7],[3,3],[7,1],[12,0],[15,3],[14,8],[11,11],[6,13],[3,11]]],
  [PETAL[1], [[1,7],[4,4],[9,2],[12,1],[14,3],[13,8],[10,10],[5,12],[3,10]]],
  [PETAL[2], [[3,7],[6,4],[11,2],[13,3],[11,5],[10,7],[6,8],[4,10]]],
  [PETAL[3], [[5,6],[9,3],[12,2],[10,4],[7,5]]],
  [PETAL[4], [[9,3],[12,2],[11,3]]],
]);
const flower = facetTile(24, 22, [
  [PETAL[0], [[0,8],[5,4],[8,5],[12,0],[16,1],[19,6],[24,7],[24,12],[19,15],[17,21],[12,22],[8,18],[3,18],[1,15],[4,11]]],
  [PETAL[1], [[2,8],[6,6],[10,8],[10,4],[13,1],[16,2],[17,7],[22,7],[23,10],[20,13],[16,14],[17,19],[14,21],[10,20],[8,16],[5,17],[3,15],[6,11]]],
  [PETAL[2], [[3,8],[7,7],[11,9],[11,5],[13,2],[15,3],[16,7],[14,10],[18,8],[22,8],[21,11],[18,12],[14,13],[15,17],[14,19],[11,18],[10,14],[8,15],[5,15],[7,11]]],
  [PETAL[3], [[6,8],[9,8],[12,10],[12,6],[14,3],[14,8],[13,10],[18,9],[19,10],[15,11],[13,13],[15,17],[13,18],[11,14],[7,15],[8,12]]],
  [PETAL[4], [[10,11],[12,9],[15,10],[15,12],[13,14],[11,13]]],
]);
const meteor = facetTile(41, 47, [
  [COMET[0], [[0,45],[2,32],[7,25],[5,16],[15,20],[23,13],[23,7],[31,8],[41,0],[39,15],[34,23],[36,25],[31,34],[28,42],[15,47],[7,47]]],
  [COMET[1], [[2,44],[4,33],[10,24],[8,19],[16,22],[25,14],[25,10],[31,10],[39,3],[37,15],[32,24],[34,26],[29,34],[26,41],[15,46],[8,46]]],
  [COMET[2], [[5,43],[7,34],[13,24],[17,25],[25,17],[29,13],[36,8],[32,18],[29,21],[30,25],[27,32],[23,40],[13,44]]],
  [COMET[3], [[7,39],[12,32],[17,28],[21,27],[26,20],[31,17],[26,25],[24,32],[23,37],[17,42],[11,43]]],
  [COMET[4], [[8,40],[13,34],[17,33],[22,28],[21,35],[19,39],[15,42],[10,42]]],
]);
const groundBurst = facetTile(45, 19, [
  [COMET[0], [[0,17],[6,12],[14,10],[12,3],[21,8],[28,0],[30,8],[36,5],[34,11],[45,14],[38,18],[27,17],[16,19],[10,17]]],
  [COMET[2], [[4,16],[11,13],[17,12],[15,6],[21,9],[28,2],[28,10],[33,8],[31,12],[42,14],[35,17],[27,15],[16,17],[11,16]]],
  [COMET[3], [[11,15],[18,14],[20,12],[19,10],[22,11],[27,4],[26,12],[30,11],[34,14],[27,14],[23,16],[18,15]]],
  [COMET[4], [[20,15],[25,12],[27,7],[26,13],[30,14],[24,15]]],
]);
const SPREAD = [[-1,-.36],[-.64,-.9],[-.07,-1.13],[.53,-.88],[.97,-.49],[1.04,.16],[.76,.45],[-.59,.52]] as const;
type Draw = AnimatedFx['draw'];

const THORNS = 6;
const drawThornburst: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - THORNS;
  if (layer === 'front' && (age < 0 || (missed && age <= 1))) {
    const point = travel(source, target, [0,.08,.24,.45,.67,.86,1,1.14][frame], 9);
    if (age >= 0) ctx.globalAlpha *= .68 - age * .31;
    husk(ctx, point.x, point.y, frame % 2 ? -dir : dir, .54 + frame * .102);
    if (frame >= 2) thorn(ctx, point.x - dir * 12, point.y + 6, dir, .51);
    return;
  }
  if (age < 0 || missed) return;
  if (layer === 'back' && age <= 3) {
    ctx.globalAlpha *= .71 - age * .155;
    husk(ctx, target.x + dir * 10, target.y - 6, dir, 1.34 + age * .14);
  } else if (layer === 'front' && age <= 4) {
    ctx.globalAlpha *= 1 - age * .19;
    for (const i of [-1,0,1]) {
      const radial = (9 + age * 6) * i;
      thorn(ctx, target.x + radial, target.y - 4 + Math.abs(radial) * .38 - age * 3, i < 0 ? -dir : dir, 1.29 - Math.abs(i) * .16);
    }
    if (age === 0) pixel(ctx, THORN[4], target.x - 4, target.y - 1, 8, 3);
  } else if (layer === 'particles') {
    ctx.globalAlpha *= 1 - age / 9;
    for (const [i,[x,y]] of SPREAD.entries()) {
      thorn(ctx, target.x + x * (14 + age * 5), target.y + y * (12 + age * 3) + age * age * .46, x < 0 ? -dir : dir,
        .32 + i % 3 * .075);
    }
  }
};

const DRAIN = 6;
const drawDrainvine: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - DRAIN;
  if (layer === 'back' && age < 0) {
    const extent = [0,.12,.26,.49,.69,.88][frame];
    ctx.globalAlpha *= .65 + frame * .05;
    for (let i = 0; i <= frame; i++) {
      const point = travel(source, target, extent * (i + 1) / (frame + 1), 5);
      root(ctx, point.x, point.y + 13, i % 2 ? dir : -dir, .51 + i * .07);
      sprig(ctx, point.x + dir * 6, point.y + 7 - i * .71, i % 2 ? dir : -dir, .45 + i * .09);
    }
  } else if (layer === 'front' && age < 0) {
    const point = travel(source, target, [0,.12,.26,.49,.69,.88][frame], 5);
    sprig(ctx, point.x, point.y + 4, dir, .58 + frame * .105);
  } else if (!missed && age >= 0) {
    if (layer !== 'back') {
      for (let i = layer === 'front' ? 0 : 1; i < 6; i += 2) {
        const p = (age - i * .52) / 5.8;
        if (p < 0 || p > 1.13) continue;
        const q = travel(target, source, Math.min(p,1), 8 + i * 3);
        pollen(ctx, q.x, q.y, -dir, .7 + i % 3 * .17);
      }
    }
    if (layer !== 'particles' && age <= 5) {
      const back = layer === 'back';
      ctx.globalAlpha *= (1 - age * .16) * (back ? .78 : 1);
      root(ctx, target.x + dir * (back ? 8 : -6), target.y + (back ? 2 : 10), dir, .99 + age * .074);
      for (const i of [-1,1]) {
        sprig(ctx, target.x + i * (11 + age * 1.7) + (back ? 5 : -3) * dir,
          target.y + (back ? -9 : 4) - age * 2, i, .84 + age * .093);
      }
    }
  }
};

const PETALS = 7;
function windPetals(ctx: CanvasRenderingContext2D, center: FxPoint, frame: number, dir: number, outer: boolean) {
  const spread = outer ? 19 + frame * 2 : 11 + frame * 1.4;
  for (let i = 0; i < (outer ? 7 : 4); i++) {
    const phase = frame * (.63 + i % 2 * .13) + i * 1.92;
    const x = center.x + Math.cos(phase) * spread;
    const y = center.y + Math.sin(phase) * spread * .53 + i % 3 * 5 - frame * .65;
    const face = Math.cos(phase) < 0 ? -dir : dir;
    petal(ctx, x, y, face, .44 + i % 3 * .18);
  }
}
const drawPetalstorm: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - PETALS;
  const point = travel(source, target, [0,.045,.117,.238,.414,.624,.83,1,1.12,1.19][Math.min(frame,9)], 9);
  if (layer === 'particles') {
    if (age < 0 || missed) return;
    ctx.globalAlpha *= 1 - age / 10;
    for (const [i,[x,y]] of SPREAD.entries()) {
      petal(ctx, target.x + x * (19 + age * 5), target.y + y * (18 + age * 4) - age * 2, i % 2 ? dir : -dir, .42 + i % 3 * .10);
    }
    return;
  }
  if (missed && age > 2) return;
  const center = age >= 0 && !missed ? target : point;
  const back = layer === 'back';
  ctx.globalAlpha *= (back ? .70 : 1) * (age < 0 ? .64 + frame * .058 : (1 - age / 10) * (missed ? .66 : 1));
  windPetals(ctx, center, frame, dir, back);
  if (!back && age <= 4) {
    flower(ctx, center.x + dir * Math.max(0,age) * 4, center.y - Math.max(0,age) * 2,
      frame % 2 ? dir : -dir, age < 0 ? .40 + frame * .125 : 1.93 + age * .10);
  }
};

const SKYFALL = 7;
const FALL_X = [0,-.05,.01,.13,.29,.52,.79,1,.91,.72,.48,.25,.10,0];
const FALL_Y = [0,-12,-28,-44,-50,-43,-29,0,-2,-8,-7,-4,-2,0];
const drawSkyfall: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - SKYFALL;
  if (layer === 'particles') {
    if (age < 0 || missed) return;
    ctx.globalAlpha *= 1 - age / 10;
    for (const [i,[x,y]] of SPREAD.entries()) {
      groundBurst(ctx, target.x + x * (17 + age * 6), target.y + y * (9 + age * 4) + age * age * .22,
        i % 2 ? dir : -dir, .20 + i % 3 * .075);
    }
    return;
  }
  const back = layer === 'back';
  if (age < 0) {
    if (back) {
      ctx.globalAlpha *= .62;
      const point = travel(source, target, .36 + frame * .095);
      groundBurst(ctx, point.x, target.y + 13, dir, .39 + frame * .079);
    } else if (frame >= 2) {
      const size = .51 + frame * .11;
      meteor(ctx, source.x - dir * 9, source.y - 14, -dir, size);
      if (frame >= 5) meteor(ctx, source.x - dir * 19, source.y - 22, -dir, .54);
    }
    return;
  }
  if (age > 6 || (missed && age > 2)) return;
  const point = missed ? {x:source.x + dir * 12,y:source.y + 7} : target;
  ctx.globalAlpha *= (back ? .69 : 1) * (1 - age / 7) * (missed ? .57 : 1);
  if (!back && age <= 2) meteor(ctx, point.x - dir * (12 + age * 4), point.y - 19, -dir, 1.3 - age * .12);
  for (const side of [-1,1]) {
    groundBurst(ctx, point.x + side * (12 + age * 7), point.y + (back ? 0 : 11) - age,
      side, (back ? .81 : 1.07) + age * .104);
  }
  if (!missed && age === 0 && !back) pixel(ctx, COMET[4], point.x - 5, point.y + 1, 12, 4);
};

export const GROWTH_FX: Partial<Record<string, AnimatedFx>> = {
  thornburst: { frames: 15, frameMs: 54, hitFrame: THORNS, socket: 'crown', draw: drawThornburst },
  drainvine: { frames: 16, frameMs: 56, hitFrame: DRAIN, socket: 'body', draw: drawDrainvine },
  petalstorm: { frames: 17, frameMs: 56, hitFrame: PETALS, socket: 'crown', draw: drawPetalstorm },
  skyfall: { frames: 17, frameMs: 56, hitFrame: SKYFALL, socket: 'body', draw: drawSkyfall,
    dash: (frame,miss) => dashProgress(FALL_X,frame,miss),
    dashLift: (frame) => dashProgress(FALL_Y,frame,false) },
};
