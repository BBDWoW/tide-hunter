// 水柱、水沫與牙齒分開畫，讓高速水流也保有清楚的體積與方向。
import { dashProgress, drawJawPair, facetTile, pixel, travel, type AnimatedFx, type FxPoint } from './skill-fx-helpers';

const SEA = ['#223d65', '#386d9e', '#58a8ce', '#99e7e8', '#effff6'];
const SURF = ['#293971', '#516fc0', '#619ddc', '#9fc4ff', '#f2e8ff'];
const LIGHT = ['#544870', '#9c72ae', '#edb261', '#ffe49d', '#fffbe4'];
const FOAM = [[-1,-.24],[-.67,-.69],[-.08,-1.11],[.45,-.88],[.91,-.53],[1.1,.03],[.66,.44],[-.52,.67]] as const;

const drop = facetTile(11, 13, [
  [SEA[0], [[0,8],[2,5],[5,5],[8,0],[10,4],[11,9],[8,13],[3,13]]],
  [SEA[2], [[1,8],[3,6],[6,6],[8,2],[10,5],[10,9],[7,12],[3,12]]],
  [SEA[3], [[3,8],[6,7],[8,3],[9,5],[7,8],[5,9],[4,11]]],
  [SEA[4], [[4,8],[7,6],[7,8],[5,9]]],
]);
const spindrift = facetTile(30, 17, [
  [SEA[0], [[0,14],[6,10],[12,7],[16,1],[22,0],[26,2],[23,5],[29,4],[30,7],[26,11],[20,12],[15,16],[8,17]]],
  [SEA[2], [[2,14],[9,10],[14,8],[17,3],[21,1],[25,2],[19,4],[20,6],[27,5],[29,7],[24,10],[19,10],[13,15],[8,16]]],
  [SEA[3], [[5,13],[11,10],[15,8],[17,4],[22,2],[19,5],[20,7],[27,6],[24,9],[18,9],[14,12]]],
  [SEA[4], [[11,11],[15,8],[17,5],[21,2],[19,6],[17,8],[25,7],[21,9],[17,10]]],
]);
const cannon = facetTile(55, 16, [
  [SEA[0], [[0,8],[6,5],[14,6],[23,3],[32,4],[42,0],[49,1],[55,5],[55,11],[48,16],[42,15],[34,13],[24,13],[17,11],[9,12]]],
  [SEA[1], [[1,8],[9,7],[16,7],[24,4],[33,5],[43,1],[49,2],[54,6],[54,11],[48,15],[41,14],[34,12],[24,12],[18,10],[9,11]]],
  [SEA[2], [[7,8],[18,7],[24,5],[34,6],[43,2],[49,3],[53,6],[52,11],[47,13],[40,12],[34,10],[23,11],[17,9]]],
  [SEA[3], [[13,8],[24,6],[34,6],[43,3],[48,3],[52,6],[50,10],[46,12],[41,11],[37,9],[25,9]]],
  [SEA[4], [[23,7],[34,7],[43,4],[48,4],[50,6],[48,8],[40,8],[34,8]]],
]);
const breaker = facetTile(49, 30, [
  [SURF[0], [[0,27],[8,24],[13,22],[20,14],[24,7],[34,1],[43,0],[49,4],[47,10],[40,10],[38,14],[40,19],[36,23],[25,23],[20,27],[10,30]]],
  [SURF[1], [[2,27],[10,25],[19,19],[25,9],[34,3],[42,1],[47,4],[45,9],[39,8],[35,12],[35,16],[38,19],[32,22],[23,22],[18,27],[10,29]]],
  [SURF[2], [[7,27],[16,23],[24,14],[30,7],[37,3],[44,3],[46,5],[42,6],[36,7],[31,11],[28,17],[22,20],[17,25]]],
  [SURF[3], [[16,23],[25,12],[30,7],[37,4],[44,3],[46,5],[39,5],[34,7],[30,12],[27,17],[23,19],[20,23]]],
  [SURF[4], [[29,10],[36,4],[43,3],[45,4],[38,5],[34,7]]],
  [SURF[2], [[25,21],[30,19],[35,19],[35,21],[30,22]]],
]);
const funnel = facetTile(48, 29, [
  [SEA[0], [[0,7],[6,3],[16,0],[33,0],[45,4],[48,9],[45,16],[36,20],[33,20],[29,25],[23,29],[15,29],[14,25],[19,20],[18,16],[7,14],[2,12]]],
  [SEA[1], [[2,7],[8,4],[18,1],[32,1],[44,5],[46,9],[43,15],[35,18],[32,18],[28,25],[22,27],[16,28],[16,25],[21,20],[21,16],[12,14],[5,11]]],
  [SEA[2], [[3,7],[10,4],[18,2],[32,2],[42,5],[45,8],[41,12],[32,14],[24,15],[19,19],[23,19],[26,16],[33,16],[41,14],[37,17],[30,20],[27,23],[22,24],[24,21],[22,21],[19,24],[18,26],[17,24],[20,20],[19,16],[12,13],[5,10]]],
  [SEA[3], [[5,7],[11,4],[20,3],[30,3],[40,5],[42,7],[34,9],[29,8],[34,7],[27,6],[19,6],[10,8],[11,10],[16,12],[10,12],[6,10]]],
  [SEA[4], [[9,7],[15,5],[24,4],[32,4],[35,5],[24,5],[18,6],[14,7]]],
  [SEA[3], [[23,15],[30,13],[39,12],[44,10],[41,13],[34,15],[27,16]]],
]);
const bait = facetTile(18, 19, [
  [LIGHT[0], [[0,10],[4,6],[6,1],[10,0],[15,4],[16,7],[18,10],[15,13],[12,14],[10,19],[7,17],[6,14],[2,13]]],
  [LIGHT[1], [[1,10],[6,7],[7,2],[10,1],[14,5],[14,8],[16,10],[13,12],[12,15],[10,17],[8,14],[5,12]]],
  [LIGHT[2], [[4,10],[8,7],[9,3],[11,4],[12,8],[15,10],[12,11],[10,14],[8,11]]],
  [LIGHT[3], [[6,10],[9,8],[10,5],[11,8],[13,10],[10,12],[8,12]]],
  [LIGHT[4], [[8,10],[10,8],[12,10],[10,11]]],
]);
function makeJaw(outline: string, shade: string, edge: string, enamel: string) {
  return facetTile(35, 16, [
    [outline, [[0,13],[2,7],[9,2],[23,0],[30,3],[35,7],[34,12],[29,15],[26,12],[22,16],[18,11],[14,14],[10,10],[5,14]]],
    [shade, [[2,12],[4,7],[11,3],[23,1],[29,4],[34,7],[32,11],[27,10],[22,7],[12,8],[6,12]]],
    [edge, [[5,7],[13,3],[23,2],[29,4],[22,4],[13,6],[8,9]]],
    [enamel, [[8,7],[13,6],[12,11],[9,10]]],
    [enamel, [[16,5],[22,4],[20,12],[18,10]]],
    [enamel, [[23,4],[29,6],[27,13],[25,10]]],
    [edge, [[29,7],[33,8],[32,11],[30,10]]],
  ]);
}
const electricJaw = makeJaw(LIGHT[0], LIGHT[1], LIGHT[2], LIGHT[4]);
const waterJaw = makeJaw(SEA[0], SEA[1], SEA[3], SEA[4]);
const bolt = facetTile(27, 40, [
  [LIGHT[0], [[12,0],[27,0],[22,9],[17,14],[22,15],[20,21],[15,26],[18,27],[7,39],[0,40],[4,32],[1,30],[7,24],[7,19],[0,20],[3,13],[8,9]]],
  [LIGHT[2], [[13,0],[25,0],[19,10],[13,16],[20,16],[17,21],[12,27],[16,28],[6,37],[2,38],[6,32],[3,30],[10,23],[9,18],[3,18],[6,12]]],
  [LIGHT[3], [[15,0],[23,0],[17,9],[11,17],[18,17],[14,21],[9,28],[12,28],[5,35],[8,29],[6,29],[12,23],[11,17],[5,17],[9,11]]],
  [LIGHT[4], [[16,0],[21,0],[16,8],[10,17],[15,18],[11,24],[12,19],[8,19],[9,12]]],
]);

type Draw = AnimatedFx['draw'];
function spray(ctx: CanvasRenderingContext2D, point: FxPoint, age: number, dir: number, radius: number, spark = false) {
  ctx.globalAlpha *= Math.max(0, 1 - age / 8);
  const stamp = spark ? bait : drop;
  for (const [i,[x,y]] of FOAM.entries()) {
    stamp(ctx, point.x + x * (radius + age * 5), point.y + y * (radius * .64 + age * 2.4) + age * age * .41,
      i % 2 ? dir : -dir, .28 + i % 3 * .091);
  }
}

const LURE = 6;
const LURE_STEPS = [0,0,-.025,.02,.26,.62,1,.88,.68,.41,.16,0];
const drawLuresnap: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - LURE;
  if (layer === 'back' && age <= 2) {
    ctx.globalAlpha *= .64;
    bait(ctx, source.x - dir * 5, source.y - 10, -dir, .67 + frame * .10);
  } else if (layer === 'front' && age < 0) {
    const point = travel({ x: source.x, y: source.y - 9 }, target, [0,.02,.07,.12,.18,.26][frame], 3);
    bait(ctx, point.x, point.y, dir, .55 + frame * .14);
  } else if (!missed && age >= 0) {
    if (layer === 'front' && age <= 4) {
      ctx.globalAlpha *= 1 - age * .20;
      drawJawPair(ctx, electricJaw, target, dir, 5 + age * 2, 1.04 + age * .04);
      if (age === 0) bait(ctx, target.x + dir * 4, target.y, -dir, .74);
    } else if (layer === 'particles') spray(ctx, target, age, dir, 11, true);
  }
};

const FANG = 7;
const FANG_STEPS = [0,-.052,.01,.1,.25,.49,.78,1,.93,.79,.51,.23,0];
const drawStormfang: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - FANG;
  if (layer === 'particles') {
    if (age >= 0 && !missed) spray(ctx, target, age, dir, 21, true);
    return;
  }
  const back = layer === 'back';
  if (age < -2 && back) {
    ctx.globalAlpha *= .66;
    bait(ctx, source.x, source.y - frame * 1.1, -dir, .59 + frame * .14);
  }
  if (age < -2 || age > 5) return;
  const anchor = age < 0 ? travel(source, target, .29 + (age + 2) * .28) : target;
  ctx.globalAlpha *= (back ? .83 : 1) * (age < 0 ? .70 + (age + 2) * .10 : 1 - age / 6) * (missed ? .72 : 1);
  if (back || (!missed && age === 0)) {
    const y = Math.round(anchor.y);
    ctx.save();
    ctx.beginPath();
    ctx.rect(anchor.x - 23, y - 55, 54, age === -2 ? 30 : age === -1 ? 43 : 58);
    ctx.clip();
    bolt(ctx, anchor.x + dir * 7, y - 24, dir, 1.18);
    ctx.restore();
  } else if (!missed) {
    drawJawPair(ctx, electricJaw, target, dir, age < 0 ? 14 - (age + 2) * 2 : 4 + age * 2, 1.24 + Math.max(0, age) * .06);
  }
  if (!missed && age === 0 && !back) drawJawPair(ctx, electricJaw, target, dir, 5, 1.31);
};

const CANNON = 5;
const drawCrabcannon: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - CANNON;
  if (layer === 'back' && frame <= 3) {
    ctx.globalAlpha *= .79 - frame * .13;
    spindrift(ctx, source.x - dir * frame * 4, source.y + 2 * frame, -dir, .69 + frame * .12);
  } else if (layer === 'front' && (age < 0 || (missed && age < 2))) {
    const point = travel(source, target, [0,.13,.34,.56,.78,1,1.18][frame]);
    if (age >= 0) ctx.globalAlpha *= .67 - age * .27;
    cannon(ctx, point.x, point.y, dir, [.41,.63,.83,.96,1.09,1.16,1.24][frame]);
  } else if (!missed && age >= 0) {
    if (layer === 'front' && age <= 4) {
      ctx.globalAlpha *= 1 - age * .215;
      spindrift(ctx, target.x + dir * age * 4, target.y - 4 - age * 2, dir, 1.48 + age * .14);
      spindrift(ctx, target.x + dir * (6 + age * 3), target.y + 8 + age, dir, .92 + age * .09);
      if (age === 0) pixel(ctx, SEA[4], target.x - 4, target.y - 1, 9, 4);
    } else if (layer === 'particles') spray(ctx, target, age, dir, 15);
  }
};

const COUNTER = 6;
const drawCounterflow: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - COUNTER;
  if (layer === 'back' && age < 2) {
    ctx.globalAlpha *= .78 - Math.max(0, frame - 2) * .12;
    breaker(ctx, source.x - dir * (8 + frame * 3), source.y + frame * .6, -dir, .87 + frame * .054);
    return;
  }
  if (layer === 'front' && (age < 0 || (missed && age <= 1))) {
    const point = travel(source, target, [0,.01,.10,.27,.52,.79,1,1.16][frame], 3);
    if (age >= 0) ctx.globalAlpha *= .67 - age * .26;
    breaker(ctx, point.x, point.y + 4, dir, .56 + frame * .11);
  } else if (!missed && age >= 0) {
    if (layer === 'front' && age <= 5) {
      ctx.globalAlpha *= 1 - age * .16;
      breaker(ctx, target.x + dir * (age * 6 + 2), target.y - 2 + age, dir, 1.28 + age * .12);
      if (age < 3) spindrift(ctx, target.x + dir * (13 + age * 9), target.y - 16 - age * 3, dir, .76);
    } else if (layer === 'particles') spray(ctx, target, age, dir, 20);
  }
};

const SHARK = 5;
const SHARK_STEPS = [0,-.06,.045,.3,.61,1,.89,.65,.39,.17,0];
const drawSharkrend: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - SHARK;
  if (layer === 'back' && age < 2) {
    ctx.globalAlpha *= .69;
    spindrift(ctx, source.x - dir * (10 + frame), source.y + 10, -dir, .75 + frame * .072);
  } else if (layer === 'front' && age >= -2 && age <= 4) {
    const point = age < 0 || missed ? {x:source.x + dir * 12,y:source.y - 2} : target;
    ctx.globalAlpha *= (1 - Math.max(0, age) * .19) * (missed ? .66 : 1);
    const size = age < 0 ? .66 + frame * .084 : 1.19 + age * .065;
    drawJawPair(ctx, waterJaw, point, dir, age < 0 ? 11 + frame : 4 + age * 2, size);
    if (age >= 0 && !missed) spindrift(ctx, point.x + dir * (12 + age * 3), point.y + 2, dir, .67 + age * .10);
  } else if (age >= 0 && !missed && layer === 'particles') spray(ctx, target, age, dir, 13);
};

const WOBBLE = 5;
const WOBBLE_STEPS = [0,-.029,.034,-.017,.022,0,0];
const drawWobble: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - WOBBLE;
  if (layer === 'back' && age < 0) {
    drop(ctx, source.x + ((frame % 2) * 2 - 1) * 13, source.y + 5 - frame * 3, dir, .6 + frame * .08);
  } else if (layer === 'front' && (age < 0 || (missed && age <= 1))) {
    if (age >= 0) ctx.globalAlpha *= .63 - age * .25;
    const p = [0,.12,.35,.57,.82,1,1.16][frame];
    for (let i = 0; i < 4; i++) {
      const point = travel(source, target, p - i * .028, 3 + i * 4);
      drop(ctx, point.x, point.y + (i % 2 ? 5 : -2), i % 2 ? dir : -dir, .49 + i % 3 * .11 + frame * .038);
    }
  } else if (!missed && age >= 0) {
    if (layer === 'front' && age <= 4) {
      ctx.globalAlpha *= 1 - age * .2;
      spindrift(ctx, target.x + dir * age * 3, target.y + 3 + age, dir, .92 + age * .085);
      drop(ctx, target.x + dir * (7 + age * 3), target.y - 8 - age * 3, dir, .77);
    } else if (layer === 'particles') spray(ctx, target, age, dir, 10);
  }
};

const SPOUT = 5;
const drawWaterspout: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - SPOUT;
  if (layer === 'particles') {
    if (age >= 0 && !missed) spray(ctx, target, age, dir, 17);
    return;
  }
  if (missed && age > 2) return;
  const back = layer === 'back';
  const point = travel(source, target, [0,.10,.30,.54,.78,1,1.09,1.16][Math.min(frame, 7)], 3);
  ctx.globalAlpha *= (back ? .67 : 1) * (age < 0 ? .69 + frame * .065 : (1 - age / 8) * (missed ? .72 : 1));
  const sway = ((frame % 4) - 1.5) * dir * 2.2;
  const scale = age < 0 ? .46 + frame * .11 : 1.09 + age * .072;
  funnel(ctx, point.x + (back ? -sway : sway), point.y + (back ? -12 : 2) - age * .6,
    (frame + (back ? 1 : 0)) % 2 ? dir : -dir, scale * (back ? .77 : 1));
  if (!back && age === 0 && !missed) pixel(ctx, SEA[4], target.x - 3, target.y - 2, 7, 3);
};

export const BREAKER_FX: Partial<Record<string, AnimatedFx>> = {
  luresnap: { frames: 14, frameMs: 54, hitFrame: LURE, socket: 'crown', draw: drawLuresnap, dash: (frame,miss) => dashProgress(LURE_STEPS,frame,miss) },
  stormfang: { frames: 16, frameMs: 55, hitFrame: FANG, socket: 'mouth', draw: drawStormfang, dash: (frame,miss) => dashProgress(FANG_STEPS,frame,miss) },
  crabcannon: { frames: 13, frameMs: 51, hitFrame: CANNON, socket: 'claw', draw: drawCrabcannon },
  counterflow: { frames: 15, frameMs: 56, hitFrame: COUNTER, socket: 'body', draw: drawCounterflow },
  sharkrend: { frames: 13, frameMs: 53, hitFrame: SHARK, socket: 'mouth', draw: drawSharkrend, dash: (frame,miss) => dashProgress(SHARK_STEPS,frame,miss) },
  wobble: { frames: 13, frameMs: 51, hitFrame: WOBBLE, socket: 'body', draw: drawWobble, dash: (frame,miss) => dashProgress(WOBBLE_STEPS,frame,miss) },
  waterspout: { frames: 13, frameMs: 45, hitFrame: SPOUT, socket: 'mouth', draw: drawWaterspout, repeat: true },
};
