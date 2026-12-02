// 數碼故障以錯位面板表現，重啟時則由外往內拼回完整核心。
import { facetTile, pixel, tile, travel, type AnimatedFx, type FxPoint } from './skill-fx-helpers';

const ERROR = { deep: '#392b51', side: '#74406c', face: '#b65489', edge: '#ff8e9e', light: '#ffe6c6' };
const CHIP = { deep: '#253d50', side: '#326b67', face: '#69ad72', edge: '#aae58e', light: '#e9ffbc' };
const BOOT = { deep: '#253b61', side: '#376f93', face: '#61bdbf', edge: '#9df0d0', light: '#e8ffdb' };
const CORE = { deep: '#512946', side: '#9b4f53', face: '#e56859', edge: '#ffb278', light: '#fff3be' };

const errorPane = facetTile(34, 22, [
  [ERROR.deep, [[0,5],[24,0],[34,4],[34,16],[8,22],[0,18]]],
  [ERROR.side, [[1,6],[24,1],[33,5],[9,10],[9,20],[1,17]]],
  [ERROR.face, [[9,9],[33,5],[33,9],[27,10],[27,13],[30,13],[30,16],[10,20],[10,16],[14,15],[14,13],[9,14]]],
  [ERROR.edge, [[1,6],[24,2],[29,4],[8,8]]],
  [ERROR.light, [[14,10],[25,8],[25,10],[20,11],[20,12],[14,13]]],
  [ERROR.deep, [[14,16],[25,14],[25,16],[14,18]]],
  [ERROR.edge, [[26,13],[31,12],[31,14],[26,15]]],
]);
const errorChip = tile([
  '..ddddd.','.dellld.','dellred.','derrrdd.','..dreeed','...dddd.',
], { d: ERROR.deep, r: ERROR.face, e: ERROR.edge, l: ERROR.light });
const parasite = facetTile(29, 16, [
  [CHIP.deep, [[0,4],[5,4],[5,1],[16,0],[19,2],[23,1],[24,5],[29,6],[27,11],[24,11],[23,15],[17,15],[14,16],[5,15],[4,12],[1,12],[0,9],[4,8]]],
  [CHIP.side, [[3,5],[9,5],[10,2],[16,1],[19,4],[23,3],[23,7],[27,7],[27,10],[22,10],[22,14],[15,14],[11,15],[6,13],[6,10],[2,10]]],
  [CHIP.face, [[6,6],[12,2],[17,2],[22,6],[22,10],[17,13],[10,14],[6,11]]],
  [CHIP.edge, [[7,6],[13,3],[18,4],[12,6],[10,10],[7,10]]],
  [CHIP.deep, [[12,7],[17,5],[20,7],[19,10],[14,12],[11,10]]],
  [CHIP.light, [[13,7],[17,6],[19,7],[17,9],[13,10]]],
]);
const infected = facetTile(18, 15, [
  [CHIP.deep, [[0,3],[5,3],[5,0],[11,0],[12,4],[17,4],[18,9],[14,10],[14,15],[8,15],[6,11],[0,12]]],
  [CHIP.side, [[1,4],[6,4],[6,1],[10,1],[12,5],[16,5],[17,8],[12,9],[13,14],[9,14],[7,10],[1,11]]],
  [CHIP.face, [[1,5],[6,5],[7,2],[10,2],[12,6],[16,6],[16,8],[11,8],[11,13],[8,11],[7,9],[2,10]]],
  [CHIP.light, [[6,6],[9,4],[12,7],[9,10]]],
]);
const bootCell = facetTile(27, 27, [
  [BOOT.deep, [[0,8],[13,0],[27,7],[27,20],[13,27],[0,20]]],
  [BOOT.side, [[1,8],[13,1],[26,8],[13,15],[13,25],[1,19]]],
  [BOOT.face, [[13,14],[26,8],[26,19],[13,26]]],
  [BOOT.edge, [[3,8],[13,2],[24,8],[13,13]]],
  [BOOT.light, [[8,8],[13,5],[18,8],[13,11]]],
  [BOOT.edge, [[15,18],[24,13],[24,16],[15,21]]],
  [BOOT.face, [[3,12],[10,16],[10,20],[3,16]]],
]);
const bootPanel = facetTile(14, 18, [
  [BOOT.deep, [[0,3],[11,0],[14,2],[14,15],[2,18],[0,16]]],
  [BOOT.side, [[1,4],[11,1],[13,3],[12,14],[2,17],[1,15]]],
  [BOOT.face, [[3,5],[11,3],[11,13],[3,15]]],
  [BOOT.light, [[4,6],[9,5],[9,7],[4,8]]],
  [BOOT.edge, [[4,11],[9,10],[9,12],[4,13]]],
]);
const core = facetTile(24, 24, [
  [CORE.deep, [[0,8],[7,1],[16,0],[22,5],[24,13],[19,21],[12,24],[3,20]]],
  [CORE.side, [[2,8],[8,2],[15,1],[22,6],[23,13],[18,20],[12,22],[4,19]]],
  [CORE.face, [[4,8],[9,3],[15,3],[20,7],[21,13],[18,18],[12,21],[7,18],[5,11]]],
  [CORE.edge, [[6,8],[10,4],[15,4],[19,8],[18,14],[14,18],[9,16],[7,12]]],
  [CORE.light, [[7,10],[12,6],[16,7],[18,10],[14,11],[13,16],[9,13]]],
  [CORE.deep, [[17,4],[22,8],[21,14],[19,13],[20,9]]],
]);
const shockDebris = facetTile(31, 21, [
  [CORE.deep, [[0,13],[7,10],[9,6],[18,5],[20,1],[29,0],[31,4],[27,8],[23,9],[21,14],[15,14],[12,20],[4,21]]],
  [CORE.face, [[2,14],[7,12],[12,7],[19,6],[23,2],[29,2],[29,4],[25,7],[22,7],[20,12],[14,13],[10,18],[5,19]]],
  [CORE.edge, [[8,12],[13,8],[20,7],[24,3],[29,2],[26,5],[21,6],[18,10],[13,11],[11,15],[6,17]]],
  [CORE.light, [[16,9],[21,5],[26,3],[24,6],[20,8],[18,10]]],
]);
const DEBRIS = [[-1,-.38],[-.83,-.81],[-.3,-1.04],[.26,-.9],[.81,-.7],[1.1,-.15],[.76,.4],[.18,.54],[-.64,.37]] as const;

type Draw = AnimatedFx['draw'];

const CRASH = 6;
const drawCrash: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - CRASH;
  if (layer === 'front' && (age < 0 || (missed && age < 2))) {
    if (age >= 0) ctx.globalAlpha *= .63 - age * .3;
    const p = [0,.1,.23,.43,.64,.84,1,1.15][frame];
    for (let i = 2; i >= 0; i--) {
      const point = travel(source, target, Math.max(0, p - i * .14), 3);
      errorPane(ctx, point.x + dir * (i % 2 ? -4 : 0), point.y + 4 - i * 6, dir, .54 + frame * .053 - i * .1);
    }
  } else if (age >= 0 && !missed) {
    if (layer === 'particles') {
      ctx.globalAlpha *= Math.max(0, 1 - age / 8);
      for (const [i, [x, y]] of DEBRIS.entries()) {
        errorChip(ctx, target.x + dir * x * (16 + age * 5), target.y + y * (17 + age * 3) + age * age * .27, dir, .58 + i % 3 * .15);
      }
    } else if (age <= 5) {
      const back = layer === 'back';
      ctx.globalAlpha *= (back ? .72 : 1) * (1 - age * .16);
      const shift = [0,7,-3,11,-6,15][age] * dir;
      errorPane(ctx, target.x + shift + (back ? dir * 13 : -dir * 9), target.y + (back ? -14 : 4), dir, 1.27 + age * .036);
      errorPane(ctx, target.x - shift + (back ? -dir * 9 : dir * 13), target.y + (back ? 8 : -7), -dir, .86 + age * .02);
      if (!back && age === 0) pixel(ctx, ERROR.light, target.x - 5, target.y, 11, 3);
    }
  }
};

const VIRUS = 5;
const drawVirus: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - VIRUS;
  if (layer === 'front' && (age < 0 || (missed && age < 2))) {
    if (age >= 0) ctx.globalAlpha *= .67 - age * .29;
    const point = travel(source, target, [0,.11,.31,.55,.79,1,1.15][frame], 10);
    parasite(ctx, point.x, point.y, dir, .68 + frame * .077);
    if (frame >= 2) infected(ctx, point.x - dir * 11, point.y + 5, dir, .43);
  } else if (!missed && age >= 0) {
    if (layer !== 'particles' && age <= 6) {
      const back = layer === 'back';
      ctx.globalAlpha *= (back ? .74 : 1) * (1 - age * .127);
      if (!back && age <= 2) parasite(ctx, target.x, target.y + age * 3, dir, 1.28 - age * .075);
      const spread = 5 + age * 3;
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * spread + (back ? dir * 8 : -dir * 3);
        infected(ctx, target.x + x, target.y + (back ? -9 : 6) + (i % 2 ? -spread : 5), i % 2 ? dir : -dir, .69 + age * .061);
      }
    } else if (layer === 'particles') {
      ctx.globalAlpha *= Math.max(0, 1 - age / 8);
      for (const [i, [x, y]] of DEBRIS.entries()) {
        if (i % 2 === 0) infected(ctx, target.x + x * (17 + age * 2), target.y + y * (10 + age), dir, .32);
      }
    }
  }
};

const OVERLOAD = 8;
const drawSelfdestruct: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - OVERLOAD;
  if (age < 0) {
    if (layer === 'back') {
      ctx.globalAlpha *= .75;
      const radius = 23 - frame * 2;
      for (let i = 0; i < 4; i++) {
        const angle = frame * .36 + i * Math.PI / 2;
        core(ctx, source.x + Math.cos(angle) * radius, source.y + Math.sin(angle) * radius * .55, dir, .25 + i * .05);
      }
    } else if (layer === 'front') {
      core(ctx, source.x, source.y, dir, [.44,.53,.66,.79,1,1.13,1.21,1.28][frame]);
      if (frame >= 5) {
        const point = travel(source, target, [0,.35,.72][frame - 5]);
        shockDebris(ctx, point.x + dir * 8, point.y, dir, .9 + (frame - 5) * .17);
      }
    }
    return;
  }

  if (age <= 5 && layer !== 'particles') {
    const back = layer === 'back';
    ctx.globalAlpha *= (back ? .72 : 1) * (1 - age * .16);
    core(ctx, source.x, source.y, dir, 1.68 + age * .23);
    const point = missed ? travel(source, target, 1 + age * .1) : target;
    shockDebris(ctx, point.x + dir * age * 5, point.y + (back ? -9 : 4), dir, 1.5 + age * .18);
    if (!back && !missed && age <= 1) pixel(ctx, CORE.light, target.x - 7, target.y - 2, 15, 5);
    if (age <= 3) {
      const middle = travel(source, target, .44 + age * .11);
      shockDebris(ctx, middle.x, middle.y + (back ? -12 : 12), dir, 1.18 + age * .08);
    }
  } else if (layer === 'particles') {
    ctx.globalAlpha *= 1 - age / 10;
    for (const [i, [x, y]] of DEBRIS.entries()) {
      const center: FxPoint = !missed && i % 3 === 0 ? target : source;
      shockDebris(ctx, center.x + x * (15 + age * 6), center.y + y * (9 + age * 5) + age * age * .38,
        x < 0 ? -1 : 1, .32 + i % 3 * .12);
    }
  }
};

const REBOOT = 6;
const drawReboot: Draw = (ctx, layer, frame, center, _target, _missed, dir) => {
  const age = frame - REBOOT;
  if (age >= 3) ctx.globalAlpha *= 1 - (age - 2) * .14;
  if (layer === 'back' || layer === 'front') {
    const back = layer === 'back', radius = [27,26,24,21,17,13,10,10,11,13,15,18,21,24,26][frame];
    ctx.globalAlpha *= back ? .74 : 1;
    for (let i = 0; i < 3; i++) {
      const x = center.x + (i - 1) * radius * .9 + (back ? -dir * 9 : dir * 9);
      bootPanel(ctx, x, center.y + (back ? -11 : 12) - i % 2 * 7 - Math.max(0, age), dir, .6 + Math.max(0, 1 - radius / 30) * .65);
    }
    if (!back && frame >= 3) {
      const size = [.48,.67,.86,1.15,1.22,1.19,1.14,1.09,1.04,.97,.9,.83][frame - 3];
      bootCell(ctx, center.x, center.y - 2 - Math.max(0, age) * 1.5, dir, size);
    }
  } else if (age >= 0) {
    for (const [i, [x, y]] of DEBRIS.entries()) {
      if (i % 2) continue;
      const p = center.x + x * (20 + age * 2);
      const q = center.y + y * 15 - age * (3 + i % 3);
      pixel(ctx, BOOT.deep, p - 1, q - 1, 5, 7);
      pixel(ctx, BOOT.light, p, q, 3, 5);
    }
  }
};

export const CIRCUIT_FX: Partial<Record<string, AnimatedFx>> = {
  crash: { frames: 15, frameMs: 54, hitFrame: CRASH, socket: 'core', draw: drawCrash },
  virus: { frames: 14, frameMs: 53, hitFrame: VIRUS, socket: 'core', draw: drawVirus },
  selfdestruct: { frames: 18, frameMs: 56, hitFrame: OVERLOAD, socket: 'core', draw: drawSelfdestruct },
  reboot: { frames: 15, frameMs: 56, hitFrame: REBOOT, socket: 'core', draw: drawReboot, self: true },
};
