// 深淵的暗部用冷色描邊，骨骼、墨汁與吸收的光粒各有不同輪廓。
import { dashProgress, drawJawPair, facetTile, pixel, tile, travel, type AnimatedFx, type FxPoint } from './skill-fx-helpers';

const BONE = ['#35263f', '#8d7297', '#d7c5b8', '#fff0ce'];
const SHADE = ['#211e3c', '#483c70', '#806cab', '#bea4ed'];
const SOUL = ['#173141', '#326c78', '#65c3b4', '#d9ffe6'];
const WINE = ['#421c42', '#923857', '#d65972', '#ffad9e'];
const SPREAD = [[-1,-.42],[-.68,-.91],[-.22,-1],[.37,-.81],[.88,-.64],[1,.1],[.67,.53],[-.48,.48]] as const;

const rib = facetTile(16, 13, [
  [BONE[0], [[0,9],[2,5],[7,1],[12,0],[16,4],[14,8],[10,7],[7,12],[2,13]]],
  [BONE[1], [[2,8],[8,3],[13,1],[15,4],[13,7],[10,5],[6,11],[2,11]]],
  [BONE[2], [[2,8],[8,2],[13,1],[14,4],[11,4],[5,10],[2,11]]],
  [BONE[3], [[4,7],[9,2],[13,2],[12,4],[9,4],[6,8]]],
]);
const seal = tile([
  '....dddddd....','..ddggggggdd..','.dghgghhgghgd.','dghggddgggghgd',
  'dgggdhhdgggggd','dggdhddhdgggd','dggdhddhdgggd.','.dgdhdhddgdg..',
  '..dggddgggd...','...ddddddd....',
], { d: '#302b4a', g: '#8971a6', h: '#eaddc8' });
const wisp = facetTile(13, 17, [
  [SOUL[0], [[1,10],[4,6],[4,1],[7,4],[8,0],[12,7],[13,12],[10,16],[5,17],[1,14]]],
  [SOUL[1], [[2,10],[6,6],[5,3],[8,7],[9,3],[11,8],[12,12],[9,15],[5,16],[2,13]]],
  [SOUL[2], [[4,11],[8,6],[8,9],[10,7],[11,12],[8,15],[5,15]]],
  [SOUL[3], [[5,12],[8,9],[9,11],[9,13],[7,15],[5,14]]],
]);
const ember = tile(['..d..','.dhd.','dhwhd','.dhd.','..d..'], { d: SOUL[0], h: SOUL[2], w: SOUL[3] });
const bloodPearl = tile(['..dd...','.drrd..','drwrrd.','drwrmmd','drmmmmd','.dmmmd.','..ddd..'],
  { d: WINE[0], m: WINE[1], r: WINE[2], w: WINE[3] });
const jaw = facetTile(46, 18, [
  [SHADE[0], [[0,14],[6,6],[13,3],[22,0],[33,0],[41,4],[46,11],[43,16],[38,14],[36,18],[31,13],[26,17],[22,13],[18,15],[14,12],[7,17]]],
  [SHADE[1], [[3,13],[9,6],[22,2],[32,2],[40,5],[44,11],[40,12],[32,8],[22,8],[14,10],[8,14]]],
  [SHADE[2], [[6,10],[16,4],[27,2],[36,3],[42,7],[31,5],[21,5],[11,9]]],
  [BONE[1], [[9,9],[15,7],[18,12],[13,12],[11,15],[10,12]]],
  [BONE[2], [[17,7],[23,6],[22,14],[19,11]]],
  [BONE[3], [[23,6],[29,6],[26,15],[24,11]]],
  [BONE[2], [[30,6],[36,7],[35,16],[32,12]]],
  [BONE[3], [[37,8],[43,10],[42,14],[39,12]]],
]);
const rift = facetTile(42, 34, [
  [SHADE[0], [[0,17],[3,9],[10,3],[20,0],[31,2],[38,7],[42,16],[39,25],[31,31],[20,34],[9,30],[3,25]]],
  [SHADE[2], [[1,14],[7,7],[15,3],[27,2],[35,6],[39,12],[39,18],[35,13],[31,9],[26,8],[19,10],[15,15],[10,16],[11,11],[5,13]]],
  [SHADE[1], [[40,19],[35,26],[27,31],[17,31],[8,27],[3,19],[10,21],[15,24],[23,25],[29,24],[31,19],[36,17],[35,23]]],
  [SHADE[3], [[7,8],[15,4],[27,3],[33,6],[25,5],[15,7],[11,10]]],
  [BONE[2], [[10,13],[15,9],[15,18],[12,17]]],
  [BONE[3], [[20,9],[25,8],[23,15]]],
  [BONE[2], [[27,9],[32,10],[33,17],[29,15]]],
  [BONE[1], [[16,25],[18,19],[21,25],[25,26],[29,19],[31,24],[24,29]]],
]);
const shard = facetTile(29, 24, [
  [BONE[0], [[0,24],[5,17],[13,10],[21,6],[29,0],[27,10],[21,16],[16,16],[13,20],[9,19]]],
  [BONE[1], [[3,22],[10,15],[20,9],[27,3],[25,10],[21,14],[16,14],[12,18],[9,17]]],
  [BONE[2], [[5,20],[11,13],[21,7],[27,3],[24,9],[20,11],[15,12]]],
  [BONE[3], [[11,14],[16,9],[26,4],[22,8],[17,10]]],
]);
const claw = facetTile(32, 26, [
  [SHADE[0], [[0,26],[5,17],[13,12],[22,7],[32,0],[30,10],[25,17],[16,21],[9,21]]],
  [SHADE[1], [[5,22],[9,16],[21,10],[31,2],[27,12],[22,16],[14,20],[9,19]]],
  [SHADE[3], [[6,21],[13,14],[22,10],[31,3],[26,11],[19,15],[12,17]]],
  ['#eed7f5', [[13,15],[21,11],[29,5],[25,10],[19,13]]],
]);
const ink = facetTile(27, 20, [
  [SHADE[0], [[0,13],[4,8],[9,7],[11,2],[16,0],[21,1],[26,6],[27,12],[23,17],[18,18],[14,20],[8,19],[6,16],[2,17]]],
  [SHADE[1], [[3,13],[8,9],[12,8],[13,3],[17,2],[22,4],[25,9],[24,13],[20,16],[15,15],[13,17],[8,16]]],
  [SHADE[2], [[11,10],[14,5],[19,3],[22,5],[19,6],[18,9],[15,8],[13,11]]],
  [SHADE[3], [[14,6],[17,4],[20,4],[18,6],[16,6]]],
]);
const fog = facetTile(48, 20, [
  ['#353850', [[0,16],[4,11],[10,8],[14,8],[18,3],[23,2],[27,0],[35,2],[39,5],[45,6],[48,11],[44,16],[34,19],[14,20],[6,18]]],
  ['#565c77', [[1,16],[8,11],[16,10],[19,5],[27,2],[35,3],[39,7],[45,8],[47,11],[41,13],[32,13],[26,16],[16,16],[12,18],[6,17]]],
  ['#75829a', [[6,14],[14,11],[19,10],[21,6],[28,4],[36,5],[39,8],[33,8],[28,7],[24,11],[19,12],[13,14]]],
  ['#a4aeb7', [[23,6],[29,4],[34,5],[29,6],[26,8],[22,9]]],
]);
const wave = facetTile(44, 24, [
  [WINE[0], [[0,21],[8,18],[15,13],[21,8],[28,3],[36,0],[44,2],[42,7],[36,10],[34,16],[28,20],[18,24],[6,24]]],
  [WINE[1], [[3,21],[11,18],[21,11],[28,5],[36,2],[42,3],[39,7],[33,8],[31,14],[27,18],[17,22]]],
  [WINE[2], [[10,20],[23,11],[29,6],[36,3],[41,3],[38,6],[33,6],[29,9],[26,13],[20,17]]],
  [WINE[3], [[22,12],[29,5],[36,2],[41,3],[35,4],[30,6],[27,10]]],
]);
const trench = facetTile(63, 24, [
  ['#12192f', [[0,17],[7,9],[17,4],[27,2],[35,3],[43,0],[55,5],[63,12],[59,20],[44,24],[34,20],[25,24],[12,22]]],
  ['#413958', [[1,16],[8,9],[18,5],[26,4],[31,6],[22,8],[19,11],[12,11],[10,15],[13,19],[6,18]]],
  ['#55446e', [[33,4],[43,1],[53,5],[60,11],[58,17],[52,19],[56,13],[52,10],[45,9],[41,6]]],
  ['#85729f', [[4,15],[10,10],[16,8],[23,7],[19,10],[13,11],[10,14]]],
  ['#85729f', [[42,3],[49,4],[56,9],[59,13],[53,10],[49,7]]],
  ['#4b4b75', [[14,20],[19,17],[24,19],[32,16],[36,19],[30,20],[26,22],[21,21]]],
]);
const trenchCrystal = facetTile(15, 22, [
  [SHADE[0], [[0,19],[4,12],[4,5],[10,0],[15,4],[14,13],[11,21],[5,22]]],
  [SHADE[1], [[2,19],[6,13],[5,6],[10,1],[14,4],[13,12],[10,20],[5,21]]],
  [SHADE[2], [[5,6],[10,2],[13,4],[10,8],[10,14],[7,17],[8,10]]],
  [SHADE[3], [[6,6],[10,2],[12,4],[9,7]]],
  [SOUL[2], [[7,17],[10,13],[12,12],[9,18],[6,20]]],
]);

type Draw = AnimatedFx['draw'];
type Stamp = ReturnType<typeof tile>;

function scatter(ctx: CanvasRenderingContext2D, stamp: Stamp, target: FxPoint, age: number, dir: number, radius = 12) {
  ctx.globalAlpha *= Math.max(0, 1 - age / 8);
  for (const [i, [x, y]] of SPREAD.entries()) {
    stamp(ctx, target.x + dir * x * (radius + age * 4), target.y + y * (radius * .65 + age * 3) + age * age * .26,
      i % 2 ? dir : -dir, .31 + i % 3 * .09);
  }
}

function returnMotes(ctx: CanvasRenderingContext2D, stamp: Stamp, source: FxPoint, target: FxPoint, age: number, dir: number, primary: boolean) {
  for (let i = primary ? 0 : 1; i < 6; i += 2) {
    const progress = (age - i * .49) / 5.5;
    if (progress < 0 || progress > 1.18) continue;
    const point = travel(target, source, Math.min(1, progress), 6 + i * 4);
    ctx.save();
    ctx.globalAlpha *= Math.min(1, (1.2 - progress) * 4);
    stamp(ctx, point.x, point.y - i * (1 - progress), -dir, .57 + i % 3 * .13);
    ctx.restore();
  }
}

const CURSE = 6;
const drawBonecurse: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - CURSE;
  if (layer === 'front' && age < 0) {
    const point = travel(source, target, [0,.08,.25,.47,.71,.9][frame], 9);
    seal(ctx, point.x, point.y - 3, dir, .55 + frame * .13);
  }
  if (missed || age < 0) return;
  if (layer === 'particles') {
    scatter(ctx, rib, target, age, dir);
  } else if (age <= 5) {
    ctx.globalAlpha *= (1 - age / 6) * (layer === 'back' ? .83 : 1);
    const back = layer === 'back';
    for (let i = 0; i < 3; i++) {
      const x = target.x + dir * ((i - 1) * (12 + age * 3) + (back ? 7 : -2));
      rib(ctx, x, target.y + (back ? -15 : 9) + (i % 2 ? -3 : 2), i % 2 ? -dir : dir, .85 - age * .045);
    }
    if (!back) seal(ctx, target.x, target.y - 2 - age * 2, dir, 1.25 + age * .12);
  }
};

const SIP = 5;
const drawSoulsip: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - SIP;
  if (layer === 'front' && (age < 0 || (missed && age < 2))) {
    if (age >= 0) ctx.globalAlpha *= .55 - age * .2;
    const point = travel(source, target, [0,.12,.31,.55,.79,1,1.18][frame], 7);
    wisp(ctx, point.x, point.y, dir, .67 + frame * .095);
    if (frame > 1) ember(ctx, point.x - dir * 8, point.y - 8, dir);
  } else if (!missed && age >= 0 && layer !== 'back') {
    returnMotes(ctx, ember, source, target, age, dir, layer === 'front');
    if (layer === 'front' && age <= 4) {
      ctx.globalAlpha *= 1 - age * .19;
      wisp(ctx, target.x, target.y - age * 4, dir, 1.42 - age * .12);
      wisp(ctx, target.x + dir * (9 + age * 3), target.y + 6 - age, -dir, .7);
    }
  }
};

const MAW = 6;
const drawAbyssmaw: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - MAW;
  if (layer === 'particles') {
    if (!missed && age >= 0) scatter(ctx, rib, target, age, dir, 18);
    return;
  }
  const point = travel(source, target, [0,.09,.24,.45,.69,.88,1,1.1,1.14][Math.min(frame, 8)]);
  if (age > (missed ? 2 : 5)) return;
  const gap = [7,9,12,15,17,15,6,4,5,7,9,10][frame] + (missed ? 5 : 0);
  const size = [.4,.53,.67,.81,.94,1.04,1.22,1.29,1.21,1.13,1,.86][frame];
  ctx.globalAlpha *= age < 1 ? .85 + Math.min(frame, 6) * .025 : 1 - age / (missed ? 3 : 6);
  const focus = !missed && age >= 0 ? target : point;
  if (layer === 'back') {
    ctx.globalAlpha *= .58;
    ink(ctx, focus.x - dir * 9, focus.y + 2, dir, size * 1.85);
  } else {
    drawJawPair(ctx, jaw, focus, dir, gap, size);
  }
};

const AMBUSH = 5;
const AMBUSH_STEPS = [0,-.06,.04,.18,.49,1,.85,.61,.34,.12,0];
const drawOpportunist: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - AMBUSH;
  if (layer === 'back' && age <= 0) {
    ctx.globalAlpha *= .68;
    ink(ctx, source.x - dir * 8, source.y + 9, -dir, .65 + frame * .13);
  } else if (layer === 'front' && age >= -1 && age <= 4) {
    const point = missed || age < 0 ? { x: source.x + dir * 11, y: source.y - 4 } : target;
    ctx.globalAlpha *= (1 - Math.max(0, age) / 5) * (missed ? .68 : 1);
    claw(ctx, point.x + dir * 5, point.y - 5 - age * 2, dir, age < 0 ? .65 : 1.38 + age * .08);
    claw(ctx, point.x - dir * 6, point.y + 3, -dir, .97);
  } else if (layer === 'particles' && !missed && age >= 0) scatter(ctx, ink, target, age, dir, 13);
};

const SNEAK = 4;
const drawShadowsneak: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - SNEAK;
  if (layer === 'back' && age <= 3) {
    ctx.globalAlpha *= .74 - Math.max(0, age) * .15;
    for (let i = 2; i >= 0; i--) {
      const p = Math.max(0, [0,.26,.56,.84,1,1.06,1.11,1.14][frame] - i * .17);
      const point = travel(source, target, p);
      ink(ctx, point.x, point.y + 11 + i, dir, .8 - i * .12);
    }
  } else if (layer === 'front' && !missed && age >= 0 && age <= 3) {
    ctx.globalAlpha *= 1 - age * .22;
    claw(ctx, target.x + dir * age * 3, target.y + 2 - age * 4, -dir, 1.04 + age * .11);
    if (age < 2) pixel(ctx, SHADE[3], target.x - 4, target.y - 2, 7, 2);
  } else if (layer === 'particles' && !missed && age >= 0) scatter(ctx, ink, target, age, dir, 9);
};

const INK = 5;
const drawInkshot: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - INK;
  if (layer === 'front' && (age < 0 || (missed && age < 2))) {
    const p = [0,.12,.29,.51,.76,1,1.15][frame];
    if (age >= 0) ctx.globalAlpha *= .68 - age * .28;
    const point = travel(source, target, p, 5);
    ink(ctx, point.x, point.y, dir, .46 + Math.min(frame, 5) * .093);
    if (frame >= 2) {
      const trail = travel(source, target, p - .18, 5);
      ink(ctx, trail.x, trail.y + 4, -dir, .31 + frame * .045);
    }
  } else if (!missed && age >= 0) {
    if (layer !== 'particles' && age <= 5) {
      const back = layer === 'back';
      ctx.globalAlpha *= (back ? .77 : 1) * (1 - age * .16);
      ink(ctx, target.x + dir * (back ? 10 + age * 2 : -2), target.y - (back ? 7 : -3) - age * 2, dir, 1.14 + age * .15);
      if (!back) ink(ctx, target.x - dir * (10 + age * 2), target.y - 7, -dir, .68 + age * .12);
    } else if (layer === 'particles') scatter(ctx, ink, target, age, dir, 11);
  }
};

const BLOOD = 6;
const drawBloodtide: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - BLOOD;
  if (layer === 'front' && (age < 0 || (missed && age < 2))) {
    const p = [0,.08,.21,.39,.59,.8,1,1.17][frame];
    if (age >= 0) ctx.globalAlpha *= .69 - age * .26;
    const point = travel(source, target, p, 4);
    wave(ctx, point.x, point.y + 5, dir, .59 + frame * .095);
    if (frame >= 2) wave(ctx, point.x - dir * 13, point.y + 10, dir, .43 + frame * .05);
  } else if (!missed && age >= 0 && layer !== 'back') {
    returnMotes(ctx, bloodPearl, source, target, age, dir, layer === 'front');
    if (layer === 'front' && age <= 4) {
      ctx.globalAlpha *= 1 - age * .2;
      wave(ctx, target.x + dir * age * 4, target.y - 2 - age * 2, dir, 1.4 + age * .09);
    }
  }
};

const FOG = 6;
const drawSeafog: Draw = (ctx, layer, frame, source, target, _missed, dir) => {
  const age = frame - FOG;
  if (layer === 'particles') return;
  const back = layer === 'back', center = travel(source, target, .5);
  const spread = 26 + Math.min(7, frame) * 15;
  ctx.globalAlpha *= (back ? .75 : .55) * (age < 0 ? .44 + frame * .09 : 1 - age / 10);
  for (let i = 0; i < 6; i++) {
    const x = center.x + dir * ((i - 2.5) * spread * .4 + frame * (back ? .9 : -1.35));
    const y = center.y + (back ? -18 : 24) + (i % 3 - 1) * (back ? 13 : 8);
    fog(ctx, x, y, i % 2 ? dir : -dir, 1.03 + Math.min(frame, 8) * .09);
  }
};

const REND = 5;
const REND_STEPS = [0,-.03,.09,.33,.69,1,.86,.62,.37,.16,0];
const drawBonerend: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - REND;
  if (layer === 'front' && age <= 4) {
    const point = age < 0 || missed ? { x: source.x + dir * 8, y: source.y } : target;
    ctx.globalAlpha *= age < 0 ? .42 + frame * .12 : (1 - age * .2) * (missed ? .65 : 1);
    shard(ctx, point.x + dir * Math.max(0, age) * 4, point.y - age * 2, dir, age < 0 ? .55 + frame * .12 : 1.24);
    if (age >= 0 && !missed) shard(ctx, point.x - dir * 11, point.y + 7 - age * 2, dir, .81);
  } else if (layer === 'particles' && age >= 0 && !missed) scatter(ctx, rib, target, age, dir, 15);
};

const ENGULF = 7;
const drawEngulf: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - ENGULF;
  if (!missed && age >= 0 && layer !== 'back') returnMotes(ctx, ember, source, target, age, dir, layer === 'front');
  if (layer === 'particles') return;
  const point = travel(source, target, [0,.07,.17,.31,.47,.64,.82,1,1.13,1.21][Math.min(frame, 9)], 4);
  if (age > (missed ? 2 : 6)) return;
  const size = [.23,.37,.52,.69,.89,1.07,1.24,1.5,1.46,1.31,1.12,.9,.66,.42][frame];
  ctx.globalAlpha *= age < 0 ? .57 + frame * .065 : 1 - age / (missed ? 3 : 7);
  if (layer === 'back') {
    ctx.globalAlpha *= .65;
    ink(ctx, point.x - dir * 10, point.y + 6, dir, size * 1.63);
  } else rift(ctx, point.x, point.y, dir, size);
};

const ABYSS = 7;
const drawAbyssveil: Draw = (ctx, layer, frame, source, target, _missed, dir) => {
  const age = frame - ABYSS, center = travel(source, target, .5);
  const extent = [0,.09,.24,.41,.59,.76,.91,1,1,1,1,1,1,1,1,1][frame];
  ctx.globalAlpha *= age < 1 ? .52 + frame * .065 : 1 - age / 9;
  if (layer === 'back' || layer === 'front') {
    const back = layer === 'back';
    ctx.globalAlpha *= back ? .73 : 1;
    for (let i = -2; i <= 2; i++) {
      if (Math.abs(i) * 2 > frame) continue;
      const x = center.x + i * (11 + 32 * extent);
      const y = center.y + (back ? -7 : 10) - Math.abs(i) * 4;
      const side = i % 2 ? dir : -dir;
      trench(ctx, x, y, side, .6 + extent * (back ? .65 : .83));
      if (frame >= Math.abs(i) * 2 + 2) {
        trenchCrystal(ctx, x + side * (back ? 13 : 20), y - (back ? 13 : 4), side, extent * (back ? .97 : .66));
      }
    }
  } else if (age >= 0) {
    for (let i = 0; i < 8; i++) {
      const x = center.x + (i - 3.5) * (16 + age * 2);
      ember(ctx, x, center.y - (i % 3) * 6 - age * (2.5 + i % 2), dir, .55 + i % 3 * .15);
    }
  }
};

export const ABYSS_FX: Partial<Record<string, AnimatedFx>> = {
  bonecurse: { frames: 14, frameMs: 55, hitFrame: CURSE, socket: 'crown', draw: drawBonecurse },
  soulsip: { frames: 14, frameMs: 55, hitFrame: SIP, socket: 'mouth', draw: drawSoulsip },
  abyssmaw: { frames: 14, frameMs: 55, hitFrame: MAW, socket: 'mouth', draw: drawAbyssmaw },
  opportunist: { frames: 13, frameMs: 52, hitFrame: AMBUSH, socket: 'claw', draw: drawOpportunist, dash: (frame, miss) => dashProgress(AMBUSH_STEPS, frame, miss) },
  shadowsneak: { frames: 12, frameMs: 49, hitFrame: SNEAK, socket: 'ground', draw: drawShadowsneak },
  inkshot: { frames: 13, frameMs: 53, hitFrame: INK, socket: 'mouth', draw: drawInkshot },
  bloodtide: { frames: 15, frameMs: 56, hitFrame: BLOOD, socket: 'mouth', draw: drawBloodtide },
  seafog: { frames: 16, frameMs: 57, hitFrame: FOG, socket: 'body', draw: drawSeafog },
  bonerend: { frames: 13, frameMs: 53, hitFrame: REND, socket: 'claw', draw: drawBonerend, dash: (frame, miss) => dashProgress(REND_STEPS, frame, miss) },
  engulf: { frames: 16, frameMs: 55, hitFrame: ENGULF, socket: 'mouth', draw: drawEngulf },
  abyssveil: { frames: 16, frameMs: 58, hitFrame: ABYSS, socket: 'ground', targetSocket: 'ground', draw: drawAbyssveil },
};
