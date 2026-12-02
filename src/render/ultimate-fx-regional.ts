// 冰封峽灣、熔岩裂谷、電子海域的大招。光源沿著角色的動作移動，命中和附加效果各有自己的落點。
import { facetTile } from './facet-tile';
import { ease, mix, poseAt, rise, scatter, shade, strikeFrames, type PoseKey, type Stamp, type UltimateFx, type UltPoint, type UltVisual } from './ultimate-fx-shared';

const ICE = ['#284267', '#4b83aa', '#82c7e0', '#c5f1f2', '#fffdf0'] as const;
const FIRE = ['#462b42', '#8d3b42', '#ce5e38', '#ffa255', '#ffebaf'] as const;
const DATA = ['#24284d', '#3d5985', '#438fb8', '#7debd7', '#efffe2'] as const;
const LIGHT = ['#38334f', '#7862a9', '#c6a477', '#ffe78f', '#fffbe2'] as const;
const GOLD = ['#40323f', '#755746', '#bd8750', '#ffd181', '#fff2bb'] as const;

const frostedTusk = facetTile(61, 36, [
  [ICE[0], [[0,27],[6,14],[19,12],[38,8],[56,0],[61,3],[53,14],[38,25],[23,32],[9,36]]],
  [ICE[1], [[3,27],[8,16],[22,14],[38,10],[55,3],[58,3],[51,13],[37,23],[22,30],[9,34]]],
  [ICE[2], [[5,24],[15,18],[28,15],[41,11],[56,4],[49,12],[37,20],[27,23],[18,30],[10,30]]],
  [ICE[3], [[13,21],[28,16],[43,11],[56,4],[48,12],[33,17],[28,21],[21,20]]],
  [ICE[4], [[39,12],[54,5],[48,10],[44,13]]],
  [ICE[0], [[4,27],[15,24],[24,23],[18,27],[10,28],[7,31]]],
]);
const floe = facetTile(35, 19, [
  [ICE[0], [[0,10],[6,6],[14,0],[24,1],[35,8],[33,13],[25,18],[11,19],[3,16]]],
  [ICE[1], [[1,10],[12,6],[16,2],[25,3],[34,8],[28,13],[19,16],[6,15]]],
  [ICE[2], [[3,9],[11,5],[15,1],[23,2],[31,7],[24,8],[19,12],[10,13]]],
  [ICE[3], [[9,7],[15,2],[25,3],[28,6],[21,6],[17,9],[12,9]]],
  [ICE[4], [[14,5],[16,3],[22,4],[19,6],[15,6]]],
  [ICE[1], [[16,14],[23,10],[27,11],[20,15]]],
]);
const iceFlower = facetTile(50, 51, [
  [ICE[0], [[0,38],[11,33],[6,15],[17,22],[22,29],[22,11],[29,0],[36,10],[33,29],[44,17],[49,23],[45,42],[50,46],[34,49],[16,51]]],
  [ICE[1], [[2,38],[13,34],[9,18],[19,26],[24,36],[24,12],[29,3],[34,11],[30,36],[44,20],[47,23],[42,43],[47,46],[34,48],[17,49]]],
  [ICE[2], [[9,40],[15,34],[13,23],[21,31],[24,43],[26,13],[29,4],[32,12],[28,42],[44,22],[43,32],[37,41],[33,47],[19,47]]],
  [ICE[3], [[26,34],[26,13],[29,5],[30,10],[28,31]]],
  [ICE[3], [[13,25],[16,27],[22,36],[19,36],[16,33]]],
  [ICE[3], [[35,36],[44,23],[41,32],[38,36]]],
  [ICE[4], [[27,17],[28,7],[29,8],[28,15]]],
]);
const iceLance = facetTile(91, 38, [
  [ICE[0], [[0,26],[12,12],[25,9],[30,15],[41,10],[50,13],[66,8],[91,19],[66,27],[44,29],[31,25],[18,38],[10,32]]],
  [ICE[1], [[3,26],[14,14],[24,12],[29,17],[42,12],[51,15],[66,10],[86,19],[66,25],[45,27],[31,23],[18,35],[12,30]]],
  [ICE[2], [[8,24],[22,14],[28,18],[43,15],[51,17],[66,11],[85,19],[66,23],[47,24],[31,21],[19,31],[14,29]]],
  [ICE[3], [[22,22],[40,17],[54,18],[66,13],[82,19],[63,20],[51,22],[40,20],[30,23]]],
  [ICE[4], [[54,19],[67,14],[81,19],[64,18],[59,20]]],
  [ICE[3], [[13,25],[20,20],[24,19],[20,24],[15,27]]],
]);
const auroraVeil = facetTile(120, 42, [
  ['#333964', [[0,19],[21,13],[36,2],[58,0],[74,7],[94,6],[119,0],[115,13],[103,24],[88,26],[76,32],[63,26],[45,32],[35,42],[22,37],[9,40]]],
  ['#624d91', [[3,21],[24,14],[36,5],[55,3],[69,8],[92,8],[114,2],[108,13],[95,18],[80,20],[69,25],[54,22],[42,28],[32,36],[22,33],[10,35]]],
  ['#6386a7', [[4,24],[20,19],[32,13],[44,12],[54,8],[70,12],[86,11],[101,9],[112,5],[103,14],[88,18],[76,18],[67,22],[55,20],[42,25],[32,31],[23,29],[12,32]]],
  ['#64bbbc', [[5,26],[21,21],[35,15],[45,16],[57,11],[69,14],[83,14],[97,10],[106,9],[99,13],[81,17],[70,17],[65,20],[55,18],[48,21],[39,22],[30,25],[23,25],[12,28]]],
  ['#b2efd0', [[13,24],[30,19],[41,18],[55,14],[67,16],[81,15],[93,12],[88,15],[73,18],[66,17],[57,17],[44,21],[30,21],[22,25]]],
  ['#9b72a5', [[24,32],[33,29],[42,24],[49,24],[40,30],[33,34]]],
]);
const emberJaw = facetTile(61, 44, [
  [FIRE[0], [[0,36],[5,21],[12,18],[13,8],[24,2],[31,7],[40,0],[50,6],[61,23],[52,24],[45,44],[40,31],[37,21],[30,39],[26,29],[23,24],[16,36],[11,28]]],
  [FIRE[1], [[2,33],[7,22],[15,18],[16,10],[25,4],[31,9],[40,2],[49,7],[57,21],[50,22],[45,40],[41,28],[38,19],[31,35],[27,26],[23,22],[17,33],[12,26]]],
  [FIRE[2], [[7,25],[16,20],[18,11],[25,7],[32,12],[41,5],[47,10],[53,19],[47,19],[45,31],[40,18],[36,16],[31,29],[26,19],[22,17],[18,27],[15,23]]],
  [FIRE[3], [[16,18],[20,12],[26,10],[32,14],[42,7],[46,10],[49,16],[42,14],[36,14],[31,20],[25,15],[22,15]]],
  [FIRE[4], [[37,13],[41,8],[44,9],[45,11],[40,11]]],
  ['#f98578', [[40,20],[43,21],[46,38],[44,34]]],
]);
const hotPlate = facetTile(52, 40, [
  [FIRE[0], [[2,6],[15,1],[33,0],[51,8],[46,31],[34,39],[13,37],[0,24]]],
  [FIRE[2], [[4,8],[16,3],[33,2],[49,9],[44,30],[33,37],[14,35],[2,23]]],
  [FIRE[1], [[6,10],[16,6],[32,4],[46,10],[42,28],[33,34],[16,33],[5,22]]],
  [GOLD[0], [[9,12],[17,8],[31,7],[43,11],[39,26],[32,31],[17,30],[7,21]]],
  [GOLD[1], [[17,10],[30,9],[40,12],[38,22],[31,28],[19,26],[11,20]]],
  [FIRE[3], [[5,9],[15,4],[32,2],[43,6],[29,6],[16,8],[10,12]]],
  [FIRE[4], [[14,6],[23,3],[31,3],[26,5],[17,7]]],
  [FIRE[3], [[41,24],[44,14],[45,13],[43,27],[32,35],[28,35]]],
  [GOLD[2], [[16,17],[20,13],[29,12],[35,15],[30,23],[25,25],[19,21]]],
  [GOLD[4], [[20,16],[24,14],[28,14],[25,17]]],
]);
const decodedBit = facetTile(17, 19, [
  [DATA[0], [[0,5],[9,0],[17,4],[17,14],[9,19],[0,15]]],
  [DATA[2], [[1,6],[9,1],[16,5],[9,10]]],
  [DATA[1], [[1,7],[8,11],[8,17],[1,14]]],
  [DATA[3], [[10,10],[16,6],[16,13],[10,17]]],
  [DATA[4], [[7,4],[10,2],[13,4],[10,6]]],
  ['#b99df3', [[11,12],[15,10],[15,12],[11,14]]],
]);
const amberCell = facetTile(23, 26, [
  [GOLD[0], [[0,6],[11,0],[22,5],[23,19],[11,26],[0,20]]],
  [GOLD[2], [[1,7],[11,1],[21,6],[22,18],[11,25],[1,19]]],
  [GOLD[1], [[3,8],[11,3],[19,7],[20,18],[11,23],[3,18]]],
  [GOLD[3], [[2,8],[11,2],[20,6],[18,8],[11,5],[6,8],[6,15],[3,17]]],
  [GOLD[0], [[7,10],[11,7],[17,10],[16,17],[11,20],[7,17]]],
  [GOLD[4], [[8,10],[11,8],[14,9],[13,11]]],
  [GOLD[2], [[10,21],[17,17],[19,14],[19,18],[12,23]]],
]);
const thunderCrest = facetTile(76, 41, [
  [LIGHT[0], [[0,25],[14,17],[16,10],[31,12],[41,2],[55,0],[50,9],[75,15],[60,25],[70,27],[53,38],[39,33],[29,41],[22,32],[11,35]]],
  [LIGHT[1], [[4,25],[17,18],[19,12],[32,15],[42,4],[52,2],[47,11],[71,15],[56,25],[66,27],[53,35],[39,31],[30,37],[23,30],[12,32]]],
  [LIGHT[2], [[7,26],[20,19],[21,15],[34,17],[44,5],[49,4],[44,13],[67,16],[54,22],[49,27],[62,28],[53,33],[41,29],[30,34],[24,28],[13,30]]],
  [LIGHT[3], [[12,25],[23,18],[34,20],[44,11],[42,15],[63,16],[51,21],[45,26],[39,25],[31,29],[25,26]]],
  [LIGHT[4], [[28,23],[39,18],[55,17],[47,20],[38,22],[33,25]]],
]);
const railCore = facetTile(104, 32, [
  [DATA[0], [[0,13],[8,5],[27,4],[34,8],[70,2],[104,9],[102,24],[70,31],[47,23],[29,28],[23,24],[5,26]]],
  [DATA[1], [[2,14],[10,7],[26,6],[35,10],[70,4],[101,10],[98,22],[71,28],[47,21],[29,25],[23,21],[6,24]]],
  [DATA[2], [[6,14],[19,9],[32,12],[69,7],[98,11],[95,21],[71,25],[47,20],[28,22],[18,20],[7,21]]],
  [DATA[3], [[9,15],[24,12],[39,14],[69,9],[95,12],[92,19],[70,22],[47,18],[33,20],[21,18],[10,19]]],
  [DATA[4], [[15,16],[43,15],[70,11],[93,13],[90,17],[70,19],[46,17],[25,18]]],
  ['#9b9cdb', [[42,10],[54,6],[66,6],[58,9],[48,12]]],
]);
const spentCore = facetTile(28, 31, [
  [DATA[0], [[0,8],[12,0],[25,5],[28,20],[16,31],[3,25]]],
  [DATA[2], [[2,9],[12,2],[24,6],[26,19],[16,29],[5,24]]],
  [DATA[3], [[4,9],[12,4],[21,7],[23,12],[17,10],[10,14],[5,13]]],
  [DATA[1], [[6,16],[12,13],[19,12],[23,15],[23,19],[16,25],[9,23]]],
  [DATA[4], [[9,10],[13,7],[17,8],[14,11]]],
]);

const rest: PoseKey = [47, 0, 0];
const start: PoseKey = [0, 0, 0];
function pose(...keys: PoseKey[]): UltimateFx['pose'] {
  const timeline = [start, ...keys, rest];
  return frame => poseAt(timeline, frame);
}
const envelope = (frame: number, begin: number, attack: number, end: number) =>
  rise(frame - begin, attack - begin) * (1 - rise(frame - attack, end - attack));

function aimed(ctx: CanvasRenderingContext2D, stamp: Stamp, from: UltPoint, to: UltPoint, nominal: number, thickness: number) {
  const dx = to.x - from.x, dy = to.y - from.y;
  ctx.save();
  ctx.translate(Math.round((from.x + to.x) / 2), Math.round((from.y + to.y) / 2));
  ctx.rotate(Math.atan2(dy, dx));
  ctx.scale(Math.max(.05, Math.hypot(dx, dy) / nominal), thickness);
  stamp(ctx, 0, 0);
  ctx.restore();
}

function hitShards(ctx: CanvasRenderingContext2D, stamp: Stamp, v: UltVisual, age: number, spacing: number, duration: number) {
  if (v.hits) scatter(ctx, stamp, v.target, age, spacing, duration);
}

const TUSK_HIT = 23;
const drawTusk: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source, origin, target, ground, dir} = v, age = frame - TUSK_HIT;
  if (layer === 'particles') return hitShards(ctx, floe, v, age, 19, 12);
  if (layer === 'back') {
    shade(ctx, v, '#2d4d72', envelope(frame, 0, TUSK_HIT, 45) * .23);
    for (let i = 0; i < 5; i++) {
      const drag = envelope(frame, 7 + i * 2, 16 + i * 2, 23 + i * 3);
      if (drag <= 0) continue;
      const point = mix(origin, ground, .04 + i * .18);
      ctx.save(); ctx.globalAlpha *= drag * .82;
      floe(ctx, point.x, point.y - 2 + i % 2 * 5, dir, .65 + drag * .53); ctx.restore();
    }
    return;
  }
  const drive = envelope(frame, 12, TUSK_HIT, 33);
  if (drive > 0) {
    const point = mix(source, target, ease(rise(frame - 14, 9)));
    ctx.save(); ctx.globalAlpha *= drive;
    for (const sign of [-1, 1]) {
      const edge = {x: point.x + dir * 7, y: point.y + sign * (6 + (1 - drive) * 9)};
      aimed(ctx, frostedTusk, {x: source.x - dir * 13, y: source.y + sign * 7 + 3}, edge, 61, .65 + drive * .2);
    }
    ctx.restore();
  }
  if (v.hits && age >= 0 && age <= 13) {
    ctx.globalAlpha *= 1 - age / 14;
    floe(ctx, ground.x + dir * (9 + age * 2), ground.y + 2, dir, 1.17 + age * .04);
    iceFlower(ctx, target.x, target.y + 5, dir, .62 + age * .037);
  }
};

const LANCE_HIT = 22, LANCE_PIERCE = 21;
const drawIceLance: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source, target, dir} = v, age = frame - LANCE_HIT;
  if (layer === 'particles') return hitShards(ctx, floe, v, age, v.cue ? 32 : 20, 14);
  if (layer === 'back') {
    shade(ctx, v, '#223250', envelope(frame, 0, LANCE_HIT, 45) * .26);
    const trail = envelope(frame, 8, LANCE_HIT, 33);
    ctx.globalAlpha *= trail * .65;
    for (let i = 0; i < 3; i++) floe(ctx, source.x - dir * (16 + i * 13), source.y + 13 + i * 5, dir, .95 - i * .17);
    return;
  }
  const pierce = frame - LANCE_PIERCE;
  if (v.cue && frame >= 13 && pierce < 10) {
    if (pierce < 0) {
      ctx.save(); ctx.globalAlpha *= rise(frame - 13, 5) * .83;
      crystalGuard(ctx, target, 'rgba(119,180,209,.18)', ICE[3], 1);
      ctx.restore();
    } else {
      ctx.save(); ctx.globalAlpha *= 1 - pierce / 10;
      for (const [i, dx] of [-1, -.7, .8, 1].entries()) {
        floe(ctx, target.x + dx * (13 + pierce * 4), target.y + (i % 2 ? 1 : -1) * (9 + pierce * 2), dx < 0 ? -1 : 1, .57 - pierce * .027);
      }
      ctx.restore();
    }
  }
  const power = envelope(frame, 8, LANCE_HIT, 31);
  if (power <= 0) return;
  ctx.globalAlpha *= power;
  const end = mix({ x: source.x + dir * 12, y: source.y - 3 }, target, ease(rise(frame - 13, 9)));
  aimed(ctx, iceLance, { x: source.x - dir * 9, y: source.y + 2 }, end, 91, .57 + power * .48);
};

const AURORA_HIT = 22, AURORA_CUE = 34;
const drawAurora: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source, target, ground, stage, dir} = v, age = frame - AURORA_HIT;
  if (layer === 'particles') return hitShards(ctx, floe, v, age, 23, 16);
  if (layer === 'back') {
    shade(ctx, v, '#233657', envelope(frame, 0, 27, 47) * .34);
    const curtain = v.cue ? ease(rise(frame - 26, 8)) : 0;
    const glow = envelope(frame, 2, v.cue ? 35 : AURORA_HIT, 47);
    if (glow <= 0) return;
    ctx.globalAlpha *= glow * (v.reduced ? .60 : .90);
    const span = Math.min(stage.w * .4, 119);
    const center = mix({x:source.x - dir * 6,y:0}, {x:stage.x + stage.w / 2,y:0}, curtain).x;
    for (const n of v.reduced ? [0] : [-1, 0, 1]) {
      auroraVeil(ctx, center + n * (40 + curtain * span * .53), stage.y + 15 + Math.abs(n) * 7, n === 1 ? -dir : dir, .6 + glow * .3 + curtain * .35);
    }
    return;
  }
  const charge = envelope(frame, 6, 15, AURORA_HIT);
  if (charge > 0) {
    ctx.save(); ctx.globalAlpha *= charge;
    for (let i = 0; i < 5; i++) floe(ctx, source.x + (i-2) * (8 + charge * 5), source.y - 17 - (i%2)*5, dir, .20 + charge * .18);
    ctx.restore();
  }
  const fall = envelope(frame, AURORA_HIT - 6, AURORA_HIT, 36);
  if (fall <= 0) return;
  ctx.globalAlpha *= fall;
  for (let i = 0; i < 3; i++) {
    const y = age < 0 ? target.y + age * (4 + i) : ground.y - 9 + age * .4;
    iceFlower(ctx, target.x + (i - 1) * 15, y, i === 1 ? dir : -dir, .54 + fall * .38 - Math.abs(i - 1) * .15);
  }
};

const HOOF_LAND = 17, HOOF_HIT = 23;
const drawHoof: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {origin, source, target, ground, dir} = v, age = frame - HOOF_HIT;
  if (layer === 'particles') {
    scatter(ctx, floe, source, frame - HOOF_LAND, 13, 8);
    return hitShards(ctx, floe, v, age, 23, 13);
  }
  if (layer === 'back') shade(ctx, v, '#254867', envelope(frame, 0, HOOF_HIT, 44) * .26);
  for (let i = 0; i < 6; i++) {
    const local = frame - HOOF_LAND - i;
    const bloom = envelope(local, -1, 4, 16);
    if (local < 0 || bloom <= 0) continue;
    const p = mix({x:origin.x + dir * 13,y:origin.y}, ground, i / 5);
    ctx.save(); ctx.globalAlpha *= bloom * (layer === 'back' ? .84 : 1);
    if (layer === 'back') iceFlower(ctx, p.x, p.y - 9 - bloom * 10, dir, .45 + bloom * .57);
    else floe(ctx, p.x, p.y + (i % 2 ? 4 : 0), -dir, .45 + bloom * .6);
    ctx.restore();
  }
  if (layer === 'front' && v.hits && age >= 0 && age < 13) {
    ctx.globalAlpha *= 1 - age / 13;
    iceFlower(ctx, target.x - dir * 9, ground.y - 18, -dir, .69 + age * .027);
    iceFlower(ctx, target.x + dir * 8, ground.y - 14, dir, .61 + age * .020);
  }
};

const EEL_HIT = 24;
const drawEmberJaw: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source, target, dir} = v, age = frame - EEL_HIT;
  if (layer === 'particles') return hitShards(ctx, hotPlate, v, age, 20, 11);
  if (layer === 'back') shade(ctx, v, '#441e37', envelope(frame, 0, EEL_HIT, 45) * .31);
  const reach = ease(rise(frame - 12, 12));
  const intensity = envelope(frame, 8, EEL_HIT, 42);
  if (intensity <= 0) return;
  ctx.globalAlpha *= intensity * (layer === 'back' ? .78 : 1);
  const seal = v.hits ? 1 - Math.min(1, Math.abs(age) / 10) : 0;
  for (const side of layer === 'back' ? [-1] : [1]) {
    const p = mix(source, target, reach);
    const pos = {x:p.x + side * dir * (19 - seal * 14), y:p.y - 7 - side * (5 - seal * 4)};
    const scale = .61 + reach * .41 + seal * .23;
    emberJaw(ctx, pos.x, pos.y, -side * dir, scale);
    if (age >= 0 && v.hits) emberJaw(ctx, pos.x + side * dir * (12 + age * 1.8), pos.y + 9 - age * 1.3, side * dir, scale * .58);
  }
};

function crystalGuard(ctx: CanvasRenderingContext2D, center: UltPoint, fill: string, edge: string, size: number) {
  const {x, y} = center;
  const w = Math.round(size * 22), h = Math.round(size * 25);
  ctx.beginPath();
  ctx.moveTo(x, y - h); ctx.lineTo(x + w, y - Math.round(h * .48)); ctx.lineTo(x + w, y + Math.round(h * .51));
  ctx.lineTo(x, y + h); ctx.lineTo(x - w, y + Math.round(h * .51)); ctx.lineTo(x - w, y - Math.round(h * .48));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
}

const FORGE_HIT = 22, FORGE_CUE = 34;
const drawForge: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source, origin, target, dir} = v, age = frame - FORGE_HIT;
  if (layer === 'particles') return hitShards(ctx, hotPlate, v, age, 19, 13);
  const back = layer === 'back';
  if (back) shade(ctx, v, '#482748', envelope(frame, 0, FORGE_HIT, 47) * .28);
  const swing = envelope(frame, 7, FORGE_HIT, 29);
  if (swing > 0) {
    const p = mix(source, target, ease(rise(frame - 13, 9)));
    ctx.save(); ctx.globalAlpha *= swing * (back ? .54 : 1);
    hotPlate(ctx, p.x - dir * (back ? 20 : 7), p.y + (back ? 5 : 0), dir, .56 + swing * .56);
    ctx.restore();
  }
  const close = envelope(frame, FORGE_CUE - 7, FORGE_CUE, 47);
  if (!v.cue || close <= 0) return;
  ctx.globalAlpha *= close * (back ? .77 : 1);
  const merge = ease(rise(frame - FORGE_CUE + 8, 8));
  const center = {x:origin.x - dir * 2, y:source.y - 4};
  if (back) crystalGuard(ctx, center, 'rgba(178,89,64,.17)', FIRE[3], 1.12);
  for (const sign of [-1, 1]) {
    hotPlate(ctx, center.x + sign * (24 + (1 - merge) * 20), center.y + (back ? -17 : 15), sign, .43 + merge * .14);
  }
};

const DECODE_HIT = 22, DECODE_CUE = 34;
const drawDecode: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source, target, dir} = v, age = frame - DECODE_HIT;
  if (layer === 'particles') return hitShards(ctx, decodedBit, v, age, 17, 9);
  const lock = envelope(frame, 5, DECODE_HIT, v.cue ? 41 : 33);
  if (layer === 'back') {
    shade(ctx, v, '#251e4d', envelope(frame, 0, DECODE_HIT, 46) * .30);
    if (lock <= 0) return;
    ctx.globalAlpha *= lock * .71;
    const radius = Math.round(20 + (1 - lock) * 13);
    for (let row = 0; row < 5; row++) {
      const sweep = (row * 8 + frame * 3) % (radius * 2);
      ctx.fillStyle = row % 2 ? DATA[2] : DATA[1];
      ctx.fillRect(target.x - radius, target.y - radius + sweep, radius * 2, row % 2 ? 2 : 4);
    }
    return;
  }
  if (lock > 0) {
    ctx.save(); ctx.globalAlpha *= lock;
    const w = Math.round(18 + (1 - lock) * 14);
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      decodedBit(ctx, target.x + x * w, target.y + y * w * .7, x, .40 + lock * .23);
    }
    if(age >= -4 && age < 4) aimed(ctx, railCore, source, target, 104, .23 + lock * .22);
    ctx.restore();
  }
  if (!v.cue || frame < 24 || frame >= 43) return;
  const transfer = ease(rise(frame - 24, DECODE_CUE - 24));
  ctx.globalAlpha *= 1 - rise(frame - DECODE_CUE, 9);
  for (let i = 0; i < 5; i++) {
    const p = mix(target, source, ease(rise(frame - 24 - i, DECODE_CUE - 24 - i)));
    decodedBit(ctx, p.x, p.y - Math.sin(transfer * Math.PI) * (6 + i * 5), -dir, .79 - i * .08);
  }
};

const WALL_HIT = 21, WALL_CUE = 32;
const drawWall: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source, origin, target, dir} = v, age = frame - WALL_HIT;
  if (layer === 'particles') return hitShards(ctx, amberCell, v, age, 18, 11);
  const back = layer === 'back';
  if (back) shade(ctx, v, '#382941', envelope(frame, 0, WALL_HIT, 47) * .26);
  const punch = envelope(frame, 9, WALL_HIT, 29);
  if (punch > 0) {
    const p = mix(source, target, ease(rise(frame - 12, 9)));
    ctx.save(); ctx.globalAlpha *= punch * (back ? .61 : 1);
    for (const row of [-1, 0, 1]) {
      amberCell(ctx, p.x - dir * (back ? 15 : 0) - Math.abs(row) * dir * 6, p.y + row * 12, dir, 1.02 + punch * .3 - Math.abs(row) * .25);
    }
    ctx.restore();
  }
  const wall = envelope(frame, WALL_CUE - 8, WALL_CUE, 47);
  if (!v.cue || wall <= 0) return;
  const rows = back ? [-3, -2, -1] : [-2, -1, 0];
  const offset = (1 - ease(rise(frame - WALL_CUE + 8, 8))) * 9;
  ctx.globalAlpha *= wall * (back ? .65 : .79);
  for (const row of rows) {
    // 前翼只在角色面向對手的一側合攏，留出中央讓玩家看見角色。
    const columns = back ? [-1, 0, 1] : [0, 1];
    for (const column of columns) {
      const lead = back ? -10 : 14;
      const x = origin.x + dir * (lead + column * (17 + offset) + (row % 2 ? 5 : 0));
      amberCell(ctx, x, origin.y - 9 + row * (11 + offset*.6), dir, .90);
    }
  }
};

const STAMPEDE = [19, 32] as const;
const runUp = pose([9,-6,0,.83],[15,11,8,1.02],[STAMPEDE[0],33,3,.90],[24,6,0,.92],[27,0,0]);
const chase = pose([24,6,0,.92],[27,-6,0,.87],[STAMPEDE[1],41,6,.95],[39,9,1],[44,0,0]);
const drawStampede: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source, origin, target, ground, dir} = v;
  if (layer === 'back') shade(ctx, v, '#3e3659', envelope(frame, 0, 21, 47) * .26);
  for (const [i, mark] of strikeFrames(STAMPEDE, v.hits).entries()) {
    const age = frame - mark;
    if (layer === 'particles') {
      hitShards(ctx, thunderCrest, v, age, 19 + i * 4, 11);
      continue;
    }
    const pulse = envelope(age, -8, 0, 10);
    if (pulse <= 0) continue;
    if (layer === 'back') {
      ctx.save(); ctx.globalAlpha *= pulse * .77;
      for (let n = 0; n < 3; n++) {
        const p = mix(origin, ground, rise(age + 8 - n, 8) * (.67 + n * .11));
        thunderCrest(ctx, p.x - dir * n * 15, p.y + 5, dir, .58 + pulse * .35);
      }
      ctx.restore();
    } else {
      const p = mix(source, target, ease(rise(age + 6, 6)));
      ctx.save(); ctx.globalAlpha *= pulse;
      thunderCrest(ctx, p.x + dir * 5, p.y - (i ? 5 : 0), dir, .86 + i * .27 + pulse * .32);
      ctx.restore();
    }
  }
};

const RAIL_HIT = 25;
const drawRail: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source, target, dir} = v, age = frame - RAIL_HIT;
  if (layer === 'particles') return hitShards(ctx, decodedBit, v, age, 30, 13);
  const power = envelope(frame, 2, RAIL_HIT, 46);
  if (layer === 'back') {
    shade(ctx, v, '#1a2246', power * .33);
    const coil = envelope(frame, 5, 20, 34);
    if (coil <= 0) return;
    ctx.globalAlpha *= coil * .72;
    for (let i = 0; i < 3; i++) {
      const s = 1 + i * .22 + coil * .18;
      crystalGuard(ctx, {x:source.x - dir * (10 + i * 13),y:source.y - i * 4}, 'rgba(68,149,164,.08)', i % 2 ? DATA[3] : DATA[2], s * .59);
    }
    return;
  }
  const compression = envelope(frame, 9, 22, 31);
  if (compression > 0) {
    ctx.save(); ctx.globalAlpha *= compression;
    spentCore(ctx, source.x + dir * (8 + compression * 3), source.y, dir, .57 + compression * .62);
    ctx.restore();
  }
  if (age >= -4 && age < 9) {
    const tip = mix(source, target, ease(rise(age + 4, 4)));
    ctx.save(); ctx.globalAlpha *= 1 - rise(age, 9);
    aimed(ctx, railCore, {x:source.x - dir * 4,y:source.y}, tip, 104, .89 + rise(age + 4, 5) * .42);
    if (age >= 0 && v.hits) spentCore(ctx, target.x, target.y, dir, 1.28 + age * .13);
    ctx.restore();
  }
  const exhaust = envelope(frame, 27, 34, 47);
  if (exhaust <= 0) return;
  ctx.globalAlpha *= exhaust * .70;
  for (let i = 0; i < 4; i++) {
    const tail = rise(frame - 28 - i, 14);
    spentCore(ctx, source.x - dir * (13 + i * 5 + tail * 14), source.y - tail * (18 + i * 2), -dir, .36 + tail * .35);
  }
};

export const REGIONAL_ULTIMATES = {
  ult_walrus: { socket: 'mouth', impacts: [TUSK_HIT], pose: pose([8,-4,0,.86],[14,2,3,.93],[TUSK_HIT,29,6,1.05],[29,15,2,.91],[38,0,0]), draw: drawTusk },
  ult_avalanche_rhino_2: { socket: 'crown', impacts: [LANCE_HIT], cueFrame: LANCE_PIERCE, pose: pose([9,-10,0,.82],[16,4,3,1.03],[LANCE_HIT,39,4,1.04],[28,16,0,.93],[39,0,0]), draw: drawIceLance },
  ult_aurorawhale: { socket: 'crown', impacts: [AURORA_HIT], cueFrame: AURORA_CUE, pose: pose([7,-5,-3,.94],[17,6,21,1.06],[AURORA_HIT,10,25,1.03],[30,2,14],[AURORA_CUE,5,18,1.04],[41,0,4]), rearLift: .66, draw: drawAurora },
  ult_frost_qilin: { socket: 'foot', impacts: [HOOF_HIT], pose: pose([5,-6,0,.91],[11,1,17,1.10],[15,9,12,1.04],[HOOF_LAND,12,0,.82],[HOOF_HIT,5,1,.94],[33,0,0]), landingShake: frame => 2.2 * envelope(frame, HOOF_LAND - 1, HOOF_LAND, HOOF_LAND + 5), rearLift: .66, draw: drawHoof },
  ult_cinderbone: { socket: 'mouth', impacts: [EEL_HIT], pose: pose([8,-8,0,.86],[16,-3,7,1.06],[EEL_HIT,24,10,1.19],[29,15,4,1.05],[37,2,0,.94]), draw: drawEmberJaw },
  ult_forgeclaw_2: { socket: 'claw', impacts: [FORGE_HIT], cueFrame: FORGE_CUE, pose: pose([8,-7,0,.85],[15,2,9,1.05],[FORGE_HIT,30,2,.90],[28,7,0,.88],[FORGE_CUE,0,1,1.08],[41,0,0]), draw: drawForge },
  ult_cipher_whale: { socket: 'mouth', impacts: [DECODE_HIT], cueFrame: DECODE_CUE, pose: pose([9,-7,-5,.87],[16,4,6,1.05],[DECODE_HIT,18,11,1.04],[29,7,4,.90],[DECODE_CUE,-4,7,1.08],[42,0,0]), draw: drawDecode },
  ult_firewall_warden_2: { socket: 'claw', impacts: [WALL_HIT], cueFrame: WALL_CUE, pose: pose([8,-9,0,.83],[14,-2,4,.96],[WALL_HIT,26,4,1.10],[27,10,0,.88],[WALL_CUE,0,0,1.06],[42,0,0]), draw: drawWall },
  ult_thunderfang: { socket: 'mouth', impacts: STAMPEDE, pose: (frame, hits) => hits > 1 && frame >= 24 ? chase(frame, hits) : runUp(frame, hits), draw: drawStampede },
  ult_zero_dragon: { socket: 'mouth', impacts: [RAIL_HIT], pose: pose([8,-5,0,.92],[17,-9,8,1.02],[22,-1,15,1.11],[RAIL_HIT,11,13,1.08],[29,-8,9,.90],[35,-5,-2,.80],[41,0,0,.92]), rearLift: .86, draw: drawRail },
} satisfies Record<string, UltimateFx>;
