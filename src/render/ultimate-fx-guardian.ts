// 靈龜、守護者與霸主的大招。傷害、刻紋、護盾與領域都依戰鬥事件落在各自的畫格。
import { ultimateTile as facetTile } from './facet-tile';
import { aimed, ease, envelope, hitShards, mix, pose, rise, scatter, shade, type UltimateFx } from './ultimate-fx-shared';

const TIDE = ['#233c56','#406c81','#6cadb1','#b6eddb','#fff5c5'] as const;
const VOID = ['#251b3e','#49335e','#7860a6','#bca1e2','#f4dffa'] as const;
const HEAT = ['#40283b','#783940','#bb5540','#fb9853','#fff0b0'] as const;
const GLASS = ['#2d385d','#53688e','#94a9d2','#c2e4ed','#fffff0'] as const;
const GROWTH = ['#2b3740','#406752','#78a45d','#b8d67b','#f2e8a3'] as const;

const seal = facetTile(43, 43, [
  [TIDE[0],[[0,18],[11,5],[25,0],[38,7],[43,21],[35,37],[20,43],[7,34]]],
  [TIDE[2],[[2,18],[12,7],[24,2],[36,8],[41,21],[34,35],[20,41],[9,33]]],
  [TIDE[1],[[6,18],[14,10],[24,6],[33,12],[37,21],[31,32],[20,36],[13,30]]],
  [TIDE[3],[[10,19],[16,12],[20,12],[15,19],[19,23],[23,21],[26,13],[31,15],[32,22],[27,29],[23,30],[28,24],[26,21],[22,26],[16,27]]],
  [TIDE[4],[[17,15],[19,13],[21,14],[20,18],[18,19]]],
  [TIDE[3],[[12,34],[20,38],[30,34],[25,38],[20,40],[16,39]]],
]);
const tideDisc = facetTile(91, 35, [
  [TIDE[0],[[0,19],[12,10],[33,4],[50,0],[69,3],[86,11],[91,19],[78,29],[54,35],[33,33],[13,29]]],
  [TIDE[2],[[3,19],[15,11],[33,6],[50,2],[68,5],[84,12],[88,19],[76,27],[53,32],[32,31],[14,27]]],
  [TIDE[1],[[11,19],[20,14],[36,10],[50,7],[64,9],[77,14],[80,19],[70,24],[53,28],[33,26],[19,23]]],
  [TIDE[3],[[5,18],[15,12],[31,8],[41,6],[37,9],[27,12],[18,14],[12,19]]],
  [TIDE[3],[[53,29],[67,25],[81,19],[84,14],[87,18],[80,23],[71,27],[58,30]]],
  [TIDE[4],[[12,15],[22,11],[27,10],[23,13],[16,15]]],
  [TIDE[4],[[67,26],[74,22],[80,21],[75,25],[69,27]]],
]);
const meteor = facetTile(65, 62, [
  [VOID[0],[[0,17],[16,13],[23,6],[38,0],[43,9],[56,15],[65,27],[61,44],[47,58],[29,62],[15,50],[13,37],[5,31]]],
  [VOID[1],[[4,18],[18,15],[25,8],[38,3],[42,12],[54,17],[62,28],[59,43],[45,55],[29,59],[18,49],[15,35],[8,29]]],
  [VOID[2],[[13,20],[23,16],[29,11],[40,9],[43,17],[53,20],[59,29],[52,36],[42,37],[37,47],[25,51],[21,37]]],
  [VOID[3],[[26,21],[31,15],[39,13],[47,22],[56,27],[50,31],[42,28],[38,34],[30,34]]],
  [VOID[4],[[33,21],[39,16],[45,22],[49,24],[43,24],[38,22],[35,28]]],
  ['#ca80b4',[[25,43],[27,37],[31,41],[38,36],[35,44],[29,48]]],
  [VOID[0],[[46,38],[55,34],[62,31],[57,41],[51,43],[48,49],[42,53]]],
]);
const basalt = facetTile(68, 38, [
  [HEAT[0],[[0,22],[10,11],[19,9],[30,3],[49,0],[63,6],[68,17],[56,28],[36,38],[15,35],[6,30]]],
  [HEAT[1],[[2,22],[12,12],[22,10],[31,5],[49,2],[62,7],[65,17],[54,27],[35,36],[16,33],[8,29]]],
  [HEAT[2],[[8,22],[17,14],[26,12],[31,7],[48,5],[59,10],[61,16],[52,23],[39,24],[35,32],[24,31],[16,28]]],
  [HEAT[0],[[16,31],[24,23],[29,24],[34,16],[45,12],[54,15],[42,19],[38,28],[29,33]]],
  [HEAT[3],[[16,28],[24,20],[28,21],[34,13],[44,10],[56,12],[46,15],[39,17],[36,24],[29,28],[26,26]]],
  [HEAT[4],[[30,20],[36,13],[44,11],[49,12],[40,14],[36,17],[34,22]]],
  [HEAT[3],[[47,27],[54,22],[61,18],[58,22],[54,26]]],
]);
const spore = facetTile(38, 43, [
  [GROWTH[0],[[1,23],[6,12],[14,6],[25,0],[34,4],[38,19],[29,27],[23,27],[23,36],[29,39],[26,43],[11,42],[10,38],[15,28],[6,28]]],
  [GROWTH[1],[[3,22],[8,13],[15,8],[25,3],[32,6],[35,19],[28,25],[22,25],[21,36],[26,39],[25,41],[13,40],[12,37],[17,26],[7,26]]],
  [GROWTH[2],[[5,22],[11,13],[25,5],[32,7],[34,18],[28,23],[20,22],[13,24],[7,24]]],
  [GROWTH[3],[[9,19],[13,13],[23,8],[29,7],[30,10],[24,10],[17,14],[14,19]]],
  [GROWTH[4],[[24,12],[28,11],[29,14],[26,16],[23,15]]],
  [GROWTH[3],[[16,34],[19,26],[21,26],[19,34],[20,38],[16,38]]],
  [GROWTH[4],[[11,20],[14,18],[16,19],[13,21]]],
]);
export const mirrorPlate = facetTile(47, 69, [
  [GLASS[0],[[3,16],[15,6],[35,0],[47,16],[43,48],[32,61],[11,69],[0,51]]],
  [GLASS[2],[[5,17],[17,7],[34,3],[44,17],[40,47],[31,59],[12,66],[3,50]]],
  [GLASS[1],[[8,19],[19,10],[33,6],[41,18],[37,46],[29,56],[13,62],[6,48]]],
  [VOID[2],[[10,33],[22,17],[34,11],[37,19],[23,36],[10,48]]],
  [GLASS[3],[[8,29],[19,14],[30,9],[28,15],[18,28],[10,34]]],
  [GLASS[4],[[9,25],[17,14],[21,11],[19,16],[14,23]]],
  ['#d0b7ed',[[15,45],[24,35],[37,26],[35,39],[26,46],[16,57]]],
  [GLASS[3],[[27,53],[34,45],[37,40],[35,49],[30,55]]],
]);
export const iceSpire = facetTile(41, 66, [
  [GLASS[0],[[0,53],[10,40],[10,18],[22,0],[33,8],[41,33],[36,49],[39,60],[26,66],[12,63]]],
  [GLASS[1],[[2,53],[12,41],[12,19],[22,3],[31,10],[38,33],[34,50],[36,59],[26,64],[13,61]]],
  ['#75b1d5',[[5,53],[16,40],[17,21],[22,5],[28,11],[34,31],[29,45],[27,62],[15,58]]],
  [GLASS[3],[[16,43],[20,24],[23,8],[27,12],[28,29],[24,40],[22,48],[18,55]]],
  [GLASS[4],[[21,30],[23,12],[25,14],[25,24],[23,31]]],
  [GLASS[2],[[28,57],[30,44],[34,41],[32,55],[34,58],[27,62]]],
]);
export const emberScale = facetTile(72, 45, [
  [HEAT[0],[[0,30],[9,18],[18,15],[24,4],[39,8],[46,0],[61,6],[72,16],[66,23],[57,26],[50,38],[41,36],[34,45],[21,41],[13,42]]],
  [HEAT[2],[[3,30],[11,20],[20,17],[26,6],[39,10],[47,3],[59,8],[69,16],[64,21],[56,24],[49,35],[40,33],[34,42],[22,39],[14,40]]],
  [HEAT[1],[[9,31],[19,22],[29,12],[38,15],[47,8],[58,12],[65,17],[55,19],[46,29],[32,35],[22,35],[14,37]]],
  [HEAT[3],[[15,28],[24,20],[32,14],[40,17],[48,9],[57,13],[63,17],[54,16],[46,23],[37,23],[30,30],[23,30]]],
  [HEAT[4],[[37,18],[47,11],[53,12],[47,16],[43,19]]],
  ['#f17a72',[[37,35],[45,30],[54,25],[50,31],[44,35]]],
]);
const scanner = facetTile(52, 41, [
  ['#203652',[[0,13],[13,0],[52,0],[52,29],[39,41],[0,41]]],
  ['#3e7896',[[2,14],[14,2],[50,2],[50,28],[38,39],[2,39]]],
  ['#263d60',[[5,16],[16,5],[47,5],[47,26],[36,36],[5,36]]],
  ['#66d1cb',[[7,17],[17,7],[29,7],[26,10],[18,10],[10,18],[10,26],[7,30]]],
  ['#56a2c5',[[13,26],[22,17],[38,16],[42,19],[37,23],[25,23],[21,27]]],
  ['#fff9d0',[[24,19],[33,18],[38,18],[35,20],[25,21]]],
  ['#77e7cb',[[33,32],[42,24],[45,24],[44,29],[37,35],[33,35]]],
  ['#aba3ed',[[13,30],[18,27],[21,28],[19,31],[13,32]]],
]);
export const sealLock = facetTile(22, 26, [
  ['#273752',[[2,9],[5,9],[5,5],[8,1],[15,0],[19,5],[19,9],[22,10],[22,22],[18,26],[3,26],[0,22],[0,12]]],
  ['#76d5cb',[[5,10],[6,5],[10,2],[15,2],[17,5],[17,10],[15,10],[15,6],[13,4],[9,5],[8,7],[8,10]]],
  ['#6b94a1',[[2,12],[6,10],[16,10],[20,12],[20,21],[17,24],[4,24],[2,21]]],
  ['#c5e6d1',[[3,13],[7,11],[17,11],[19,12],[17,15],[6,15],[4,18]]],
  ['#314461',[[9,16],[12,15],[14,17],[13,19],[13,22],[10,22],[10,19],[9,18]]],
  ['#f7edba',[[5,13],[8,12],[14,12],[13,13],[8,14]]],
]);
const nebula = facetTile(116, 47, [
  [VOID[0],[[0,27],[13,15],[28,12],[43,4],[58,0],[74,1],[89,5],[101,14],[115,21],[106,33],[89,37],[72,45],[53,46],[39,39],[20,42],[7,35]]],
  ['#493c70',[[4,27],[15,17],[28,15],[44,7],[59,3],[75,4],[89,9],[101,17],[110,23],[103,30],[86,35],[71,42],[54,43],[39,36],[22,39],[9,33]]],
  ['#6669a3',[[10,28],[19,21],[32,18],[46,11],[59,7],[75,8],[86,12],[97,19],[104,23],[98,28],[87,30],[72,37],[54,38],[40,32],[23,35],[14,32]]],
  ['#827bb6',[[24,26],[39,21],[55,13],[75,12],[89,16],[96,22],[89,25],[77,27],[63,34],[55,35],[44,28],[30,31]]],
  ['#b59dcb',[[42,23],[57,16],[74,15],[87,18],[93,22],[84,22],[73,24],[64,29],[56,29],[51,26]]],
  ['#e0ceea',[[54,21],[62,18],[76,18],[81,19],[70,20],[64,23],[59,24]]],
  ['#aba8cd',[[27,34],[34,31],[42,31],[45,33],[37,33],[32,36]]],
]);
export const antler = facetTile(52, 58, [
  [GROWTH[0],[[4,58],[4,40],[10,30],[7,17],[15,10],[17,0],[24,5],[20,17],[17,23],[19,31],[30,23],[33,10],[43,4],[44,15],[39,19],[38,28],[49,26],[52,35],[43,43],[31,46],[24,43],[20,49],[17,58]]],
  [GROWTH[1],[[6,56],[6,41],[12,30],[10,18],[17,11],[18,3],[22,6],[18,16],[15,23],[18,34],[31,25],[35,12],[41,7],[42,14],[37,17],[35,31],[48,29],[49,34],[42,40],[31,44],[24,40],[18,48],[15,56]]],
  [GROWTH[2],[[9,51],[9,41],[15,32],[12,21],[16,14],[14,22],[19,36],[31,29],[37,16],[35,34],[46,31],[43,36],[33,40],[23,37],[19,42],[14,49]]],
  [GROWTH[3],[[8,44],[15,34],[20,37],[17,42],[13,44],[10,49]]],
  [GROWTH[3],[[23,37],[33,31],[39,32],[35,36],[28,38]]],
  [GROWTH[4],[[37,14],[40,10],[41,11],[39,15]]],
]);

const ORACLE = 26;
const drawOracle: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source, origin, target, ground, dir} = v, age = frame - ORACLE;
  const marks = v.markPoints ?? [];
  if (layer === 'particles') return hitShards(ctx, seal, v, age, 19 + marks.length * 5, 14);
  const back = layer === 'back';
  if (back) {
    shade(ctx, v, '#20485a', envelope(frame, 0, ORACLE, 47) * .28);
    const gathered = envelope(frame, 5, 19, 34);
    if (gathered > 0) {
      ctx.save(); ctx.globalAlpha *= gathered * .76;
      tideDisc(ctx, origin.x, origin.y + 1, dir, .49 + gathered * .66);
      ctx.restore();
    }
  } else if (frame >= 8 && age < 6) {
    const intensity = envelope(frame, 7, ORACLE - 1, ORACLE + 6);
    ctx.save(); ctx.globalAlpha *= intensity;
    for (const [i, at] of marks.entries()) {
      const t = ease(rise(frame - 9 - i, ORACLE - 9 - i));
      const p = mix(at, {x:target.x + dir * (i - 1) * 11, y:target.y}, t);
      seal(ctx, p.x, p.y - Math.sin(t * Math.PI) * (16 + i * 9), dir, .34 + t * .16);
    }
    const t = ease(rise(frame - 17, ORACLE - 17)), q = mix(source, target, t);
    seal(ctx, q.x, q.y, dir, .50 + t * .28 + marks.length * .043);
    ctx.restore();
  }
  if (age < -6 || age > 16) return;
  const impact = envelope(age, -7, 0, 17);
  ctx.globalAlpha *= impact * (back ? .73 : .90);
  if (back) tideDisc(ctx, ground.x, ground.y, dir, .62 + impact * .45 + marks.length * .13);
  else if (v.hits) seal(ctx, target.x, target.y, dir, .76 + marks.length * .18 + Math.max(0, age) * .035);
};

const VOID_HIT = 24;
const drawVoidFall: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source,target,ground,stage,dir} = v, age = frame - VOID_HIT;
  if (layer === 'particles') return hitShards(ctx, meteor, v, age, 27, 13);
  if (layer === 'back') {
    shade(ctx, v, '#241b45', envelope(frame, 0, VOID_HIT, 47) * .36);
    const ring = envelope(frame, 7, 22, 40);
    ctx.globalAlpha *= ring;
    nebula(ctx, ground.x, ground.y - 3, -dir, .40 + ring * .47);
    if (frame < 21) meteor(ctx, source.x + dir * 5, source.y - 12, dir, .28 + ring * .28);
    return;
  }
  if (age < -12 || age > 10) return;
  const fall = rise(age + 12, 12);
  const start = {x:target.x - dir * 68, y:stage.y - 17};
  const p = mix(start, target, Math.pow(fall, 1.6));
  ctx.globalAlpha *= envelope(age, -13, 0, 11);
  if (age < 5) {
    const tail = mix(start, p, .65);
    ctx.save(); ctx.globalAlpha *= .53;
    nebula(ctx, tail.x, tail.y, dir, .42 + fall * .34);
    ctx.restore();
  }
  meteor(ctx, p.x, p.y, dir, .78 + fall * .25 + Math.max(0, age) * .033);
};

const MAGMA_HIT = 23, MAGMA_CUE = 33;
const drawMagma: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source,origin,target,ground,dir} = v, age = frame - MAGMA_HIT;
  if (layer === 'particles') return hitShards(ctx, basalt, v, age, 29, 13);
  const back = layer === 'back';
  if (back) shade(ctx, v, '#5d293d', envelope(frame, 0, MAGMA_HIT, 47) * .31);
  if (frame < MAGMA_HIT) {
    const heat = envelope(frame, 3, 18, MAGMA_HIT + 1);
    ctx.save(); ctx.globalAlpha *= heat * (back ? .62 : .79);
    basalt(ctx, source.x - dir * (back ? 11 : -4), source.y + (back ? -8 : 7), dir, .46 + heat * .66);
    ctx.restore();
  }
  for (let i=0;i<4;i++) {
    const a = age + 6 - i * 2, f = envelope(a, -3, 3, 15);
    if (f <= 0) continue;
    const p = mix(origin, ground, .16 + i * .28);
    ctx.save(); ctx.globalAlpha *= f * (back ? .69 : 1);
    basalt(ctx, p.x, p.y - (back ? 2 : 15) - f * 11, dir, .52 + f * .72);
    ctx.restore();
  }
  if (!back && v.hits && age >= 0 && age < 12) {
    ctx.save(); ctx.globalAlpha *= 1 - age / 12;
    basalt(ctx, target.x, target.y, dir, .80 + age * .054); ctx.restore();
  }
  const lava = v.cue ? envelope(frame, 26, MAGMA_CUE, 47) : 0;
  if (lava <= 0 || !back) return;
  ctx.globalAlpha *= lava * .76;
  for (let i=0;i<5;i++) {
    const x = v.stage.x + v.stage.w * (.12 + i * .19);
    basalt(ctx, x, ground.y + 15 + i % 2 * 9, i % 2 ? dir : -dir, .78 + lava * .42);
  }
};

const BEAR_LAND = 17, BEAR_HIT = 22, BEAR_CUE = 31;
const drawSpores: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {origin,target,ground,dir} = v, age = frame - BEAR_HIT;
  if (layer === 'particles') {
    scatter(ctx, spore, {x:origin.x + dir * 13, y:origin.y}, frame - BEAR_LAND, 13, 8);
    return hitShards(ctx, spore, v, age, 19, 12);
  }
  const back = layer === 'back';
  if (back) shade(ctx, v, '#2c4839', envelope(frame, 0, BEAR_HIT, 47) * .28);
  for (let i=0;i<5;i++) {
    const local = frame - BEAR_LAND - i, growth = envelope(local, -1, 3, 16);
    if (local < 0 || growth <= 0) continue;
    const p = mix({x:origin.x + dir * 13,y:origin.y},ground,i / 4);
    ctx.save(); ctx.globalAlpha *= growth * (back ? .81 : .90);
    spore(ctx, p.x + (back ? dir * 9 : -dir * 4), p.y - (back ? 12 : 3) - growth * 11, i % 2 ? -dir : dir, .44 + growth * .58);
    ctx.restore();
  }
  if (!back && v.hits && age >= 0 && age < 7) {
    ctx.save(); ctx.globalAlpha *= 1 - age / 8;
    spore(ctx, target.x - dir * 2, target.y + 4, dir, .84 + age * .07);
    ctx.restore();
  }
  const root = v.cue ? envelope(frame, 25, BEAR_CUE, 47) : 0;
  if (root <= 0) return;
  ctx.globalAlpha *= root * (back ? .64 : .89);
  for (let i=0;i<3;i++) {
    spore(ctx, target.x + (i - 1) * 14, ground.y - 10 - i % 2 * 9 - root * (back ? 7 : 2), i % 2 ? -dir : dir, .28 + root * .38);
  }
};

const MIRROR_HIT = 24, MIRROR_CUE = 34;
const drawMirror: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source,origin,target,dir} = v, age = frame - MIRROR_HIT;
  if (layer === 'particles') return hitShards(ctx, mirrorPlate, v, age, 19, 12);
  const back = layer === 'back';
  if (back) shade(ctx, v, '#343154', envelope(frame, 0, MIRROR_HIT, 47) * .29);
  const slash = envelope(frame, 10, MIRROR_HIT, 31);
  if (slash > 0) {
    const p = mix(source, target, ease(rise(frame - 14, MIRROR_HIT - 14)));
    ctx.save(); ctx.globalAlpha *= slash * (back ? .57 : 1);
    const lead = back ? 17 : 5;
    mirrorPlate(ctx, p.x - dir * lead, p.y - (back ? 8 : 1), dir, .43 + slash * .48);
    ctx.restore();
  }
  const ward = v.cue ? envelope(frame, 27, MIRROR_CUE, 47) : 0;
  if (ward <= 0) return;
  ctx.globalAlpha *= ward * (back ? .56 : .90);
  for (let i=0;i<2;i++) {
    const x = origin.x + dir * (back ? -19 - i * 11 : 20 + i * 14);
    mirrorPlate(ctx, x, source.y - i * 8, i ? -dir : dir, .46 + ward * .23 - i * .05);
  }
};

const FROST_HIT = 24, FROST_CUE = 33;
const drawIceCrown: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source,origin,target,ground,dir} = v, age = frame - FROST_HIT;
  if (layer === 'particles') return hitShards(ctx, iceSpire, v, age, 26, 12);
  const back = layer === 'back';
  if (back) shade(ctx, v, '#203b59', envelope(frame, 0, FROST_HIT, 47) * .33);
  const frost = envelope(frame, 6, FROST_HIT, 37);
  if (frost > 0) {
    const p = mix(source, {x:target.x,y:ground.y - 20}, ease(rise(frame - 13, FROST_HIT - 13)));
    ctx.save(); ctx.globalAlpha *= frost * (back ? .78 : 1);
    for (const i of back ? [-1, 1] : [0]) {
      iceSpire(ctx, p.x + i * 22, p.y + Math.abs(i) * 7, i === 1 ? -dir : dir, .55 + frost * .54 - Math.abs(i) * .21);
    }
    ctx.restore();
  }
  const shield = v.cue ? envelope(frame, 27, FROST_CUE, 47) : 0;
  if (shield <= 0) return;
  ctx.globalAlpha *= shield * (back ? .76 : .89);
  for (const i of back ? [-1, 0, 1] : [-1, 1]) {
    iceSpire(ctx, origin.x + i * (back ? 28 : 36), origin.y - (back ? 31 : 16) - shield * 7, i === 1 ? -dir : dir, .48 + shield * .32 - Math.abs(i) * .09);
  }
};

const SCALES_HIT = 23, SCALES_CUE = 34;
const drawScales: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source,origin,target,dir} = v, age = frame - SCALES_HIT;
  if (layer === 'particles') return hitShards(ctx, emberScale, v, age, 21, 13);
  const back = layer === 'back';
  if (back) shade(ctx, v, '#552a44', envelope(frame, 0, SCALES_HIT, 47) * .30);
  const surge = envelope(frame, 8, SCALES_HIT, 33);
  if (surge > 0) {
    const p = mix(source, target, ease(rise(frame - 14, SCALES_HIT - 14)));
    ctx.save(); ctx.globalAlpha *= surge * (back ? .67 : 1);
    emberScale(ctx, p.x - dir * (back ? 12 : 1), p.y - (back ? 9 : 0), dir, .49 + surge * .67);
    ctx.restore();
  }
  const burn = v.cue ? envelope(frame, 27, SCALES_CUE, 47) : 0;
  if (burn <= 0) return;
  ctx.globalAlpha *= burn * (back ? .73 : .84);
  for (let i=0;i<3;i++) {
    emberScale(ctx, origin.x + (i - 1) * 23 + dir * (back ? -11 : 20), origin.y - (back ? 31 : 13) + i % 2 * 9, i % 2 ? -dir : dir, .39 + burn * .28);
  }
};

const SCAN_HIT = 24, SCAN_CUE = 32;
const drawScan: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source,target,dir} = v, age = frame - SCAN_HIT;
  if (layer === 'particles') return hitShards(ctx, scanner, v, age, 24, 11);
  const back = layer === 'back';
  if (back) shade(ctx, v, '#203155', envelope(frame, 0, SCAN_HIT, 47) * .31);
  const power = envelope(frame, 5, SCAN_HIT, 34);
  if (power > 0) {
    const p = mix(source, target, ease(rise(frame - 12, SCAN_HIT - 12)));
    ctx.save(); ctx.globalAlpha *= power * (back ? .59 : 1);
    if (back) {
      for (let i=0;i<3;i++) scanner(ctx, p.x - dir * (i + 1) * 15, p.y - 8 + i * 7, dir, .50 + power * .34);
    } else if (frame >= 15) {
      aimed(ctx, scanner, {x:source.x - dir * 6,y:source.y}, p, 52, .44 + power * .36);
      if (age >= 0) scanner(ctx, target.x, target.y, dir, .63 + power * .38);
    } else scanner(ctx, source.x + dir * 6, source.y + 1, dir, .26 + power * .32);
    ctx.restore();
  }
  const lock = v.cue ? envelope(frame, 26, SCAN_CUE, 47) : 0;
  if (lock <= 0) return;
  ctx.globalAlpha *= lock * (back ? .77 : .92);
  for (const x of [-1, 1]) {
    scanner(ctx, target.x + x * (13 + (1 - lock) * 13), target.y + (back ? -16 : 13), x, .50 + lock * .28);
  }
  if (!back) sealLock(ctx, target.x, target.y - 6, 1, .75 + lock * .28);
};

const STARS_HIT = 24, STARS_CUE = 34;
const drawStars: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source,target,ground,stage,dir} = v, age = frame - STARS_HIT;
  if (layer === 'particles') return hitShards(ctx, meteor, v, age, 22, 12);
  const back = layer === 'back';
  if (back) shade(ctx, v, '#211c4e', envelope(frame, 0, STARS_HIT, 47) * .37);
  const launch = envelope(frame, 7, STARS_HIT, 39);
  if (launch > 0) {
    const p = mix(source, {x:target.x,y:back ? ground.y - 8 : target.y}, ease(rise(frame - 11, STARS_HIT - 11)));
    ctx.save(); ctx.globalAlpha *= launch * (back ? .73 : .94);
    nebula(ctx, p.x - dir * (back ? 10 : 0), p.y - (back ? 17 : 2), dir, .52 + launch * .53);
    meteor(ctx, p.x + dir * 8, p.y - (back ? 10 : 5), dir, .29 + launch * .23);
    ctx.restore();
  }
  const sky = v.cue ? envelope(frame, 26, STARS_CUE, 47) : 0;
  if (!back || sky <= 0) return;
  ctx.globalAlpha *= sky * .69;
  const width = stage.w;
  for (let i=0;i<(v.reduced ? 2 : 4);i++) {
    const x = stage.x + width * (.14 + i * .24), y = stage.y + 14 + i % 2 * 17;
    nebula(ctx, x, y, i % 2 ? dir : -dir, .68 + sky * .28);
    meteor(ctx, x + 12, y - 5, dir, .21 + sky * .11);
  }
};

const THORN_LAND = 17, THORN_HIT = 23, THORN_CUE = 34;
const drawGrove: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source,origin,target,ground,stage,dir} = v, age = frame - THORN_HIT;
  if (layer === 'particles') return hitShards(ctx, antler, v, age, 24, 12);
  const back = layer === 'back';
  if (back) shade(ctx, v, '#274b40', envelope(frame, 0, THORN_HIT, 47) * .29);
  if (back && frame < THORN_LAND) {
    const t = envelope(frame, 3, 11, THORN_LAND + 1);
    ctx.save(); ctx.globalAlpha *= t * .71;
    antler(ctx, source.x, source.y - t * 10, dir, .46 + t * .43);
    ctx.restore();
  }
  for (let i=0;i<4;i++) {
    const local = frame - THORN_LAND - i * 2, t = envelope(local, -1, 4, 18);
    if (local < 0) continue;
    const p = mix({x:origin.x + dir * 14,y:origin.y},ground,i / 3);
    ctx.save(); ctx.globalAlpha *= t * (back ? .86 : .91);
    antler(ctx, p.x + dir * (back ? 11 : -5), p.y - (back ? 19 : 9) - t * 9, i % 2 ? -dir : dir, .45 + t * .72);
    ctx.restore();
  }
  if (!back && v.hits && age >= 0 && age < 9) {
    ctx.save(); ctx.globalAlpha *= 1 - age / 9;
    antler(ctx, target.x, target.y + 3, dir, .82 + age * .038);
    ctx.restore();
  }
  const grove = v.cue ? envelope(frame, 27, THORN_CUE, 47) : 0;
  if (!back || grove <= 0) return;
  ctx.globalAlpha *= grove * .73;
  for (let i=0;i<5;i++) {
    const x = stage.x + stage.w * (.13 + i * .19);
    antler(ctx, x, ground.y - 5 - i % 2 * 14 - grove * 13, i % 2 ? -dir : dir, .53 + grove * .53);
  }
};

export const GUARDIAN_ULTIMATES = {
  ult_oracle: {socket:'core',impacts:[ORACLE],cueFrame:ORACLE,pose:pose([8,-4,0,.87],[15,1,6,.96],[21,7,11,1.06],[ORACLE,21,5,1.02],[31,9,1,.91],[41,0,0]),draw:drawOracle},
  ult_void_star_dragon: {socket:'crown',impacts:[VOID_HIT],pose:pose([9,-5,0,.93],[16,3,21,1.04],[VOID_HIT,25,11,.97],[30,16,3,.96],[42,0,0]),rearLift:.48,rearCompression:.015,draw:drawVoidFall},
  ult_magmacore: {socket:'core',impacts:[MAGMA_HIT],cueFrame:MAGMA_CUE,pose:pose([8,-5,0,.80],[16,3,11,1.09],[MAGMA_HIT,25,2,1.03],[26,-8,1,.84],[31,1,1,1.02],[41,0,0]),rearLift:.72,draw:drawMagma},
  ult_mycobear_2: {socket:'claw',impacts:[BEAR_HIT],cueFrame:BEAR_CUE,pose:pose([7,-6,0,.85],[13,8,15,1.03],[BEAR_LAND,14,0,.84],[BEAR_HIT,5,1,1.04],[31,1,0,.98],[41,0,0]),landingShake:frame=>2.6*envelope(frame,BEAR_LAND-1,BEAR_LAND,BEAR_LAND+6),rearLift:.46,rearCompression:.012,draw:drawSpores},
  ult_shardfox_2: {socket:'core',impacts:[MIRROR_HIT],cueFrame:MIRROR_CUE,pose:pose([7,-5,4,.86],[14,13,12,1.04],[18,11,9,.96],[MIRROR_HIT,35,3,.96],[29,7,0,.90],[MIRROR_CUE,-6,4,.99],[43,0,0]),rearLift:.59,rearCompression:.01,draw:drawMirror},
  ult_frostking: {socket:'crown',impacts:[FROST_HIT],cueFrame:FROST_CUE,pose:pose([7,-9,0,.84],[17,4,16,.98],[FROST_HIT,22,4,.94],[29,8,2,.87],[FROST_CUE,0,5,.99],[43,0,0]),rearLift:.37,rearCompression:.013,draw:drawIceCrown},
  ult_lavadragon: {socket:'mouth',impacts:[SCALES_HIT],cueFrame:SCALES_CUE,pose:pose([7,-6,0,.89],[15,8,14,1.01],[SCALES_HIT,30,7,.96],[29,12,2,.86],[SCALES_CUE,1,5,1],[43,0,0]),rearLift:.35,rearCompression:.015,draw:drawScales},
  ult_mainframe_leviathan: {socket:'core',impacts:[SCAN_HIT],cueFrame:SCAN_CUE,pose:pose([7,-7,0,.86],[15,0,13,.96],[SCAN_HIT,23,8,.98],[29,7,4,.90],[SCAN_CUE,1,4,.95],[44,0,0]),rearLift:.30,rearCompression:.015,draw:drawScan},
  ult_nether_whale: {socket:'mouth',impacts:[STARS_HIT],cueFrame:STARS_CUE,pose:pose([6,-7,-3,.91],[15,4,15,1.01],[STARS_HIT,18,9,1.03],[28,7,3,.93],[STARS_CUE,3,7,1.01],[44,0,0]),rearLift:.41,rearCompression:.012,draw:drawStars},
  ult_vine_antler_deer: {socket:'crown',impacts:[THORN_HIT],cueFrame:THORN_CUE,pose:pose([7,-4,0,.88],[12,9,13,.98],[THORN_LAND,15,0,.86],[THORN_HIT,18,3,.97],[28,5,1,.93],[THORN_CUE,0,4,.98],[43,0,0]),landingShake:frame=>2.1*envelope(frame,THORN_LAND-1,THORN_LAND,THORN_LAND+6),rearLift:.34,rearCompression:.015,draw:drawGrove},
} satisfies Record<string, UltimateFx>;
