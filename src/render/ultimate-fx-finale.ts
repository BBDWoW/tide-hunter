// 最後四招與燼天凰真正復活時的演出，角色座標和戰鬥事件共用畫格。
import { ultimateTile as facetTile } from './facet-tile';
import { aimed, ease, envelope, hitShards, mix, pose, rise, scatter, shade, type UltimateFx } from './ultimate-fx-shared';

const FIRE = ['#442c42','#843d46','#c75b43','#ffad64','#fff3bc'] as const;
const SAND = ['#39304a','#795f72','#c29864','#f0d08c','#fff3cf'] as const;
const PRIMAL = ['#20364e','#365a79','#579da4','#8eebc5','#efffe3'] as const;
const RIFT = ['#282745','#485782','#698db0','#9edde7','#f3fff2'] as const;

const pinion = facetTile(70, 54, [
  [FIRE[0],[[0,48],[11,29],[23,22],[27,9],[38,12],[49,4],[63,0],[70,6],[61,19],[55,20],[60,27],[49,35],[43,34],[36,44],[25,43],[21,54],[9,51]]],
  [FIRE[1],[[3,47],[13,30],[25,23],[29,12],[39,14],[50,6],[63,3],[67,7],[59,18],[53,19],[57,26],[48,33],[42,32],[35,42],[24,41],[20,51],[11,49]]],
  [FIRE[2],[[7,46],[17,31],[28,25],[33,16],[41,17],[51,9],[62,5],[64,8],[57,17],[49,21],[53,26],[45,30],[40,29],[34,38],[23,38],[19,48],[12,47]]],
  [FIRE[3],[[15,41],[21,31],[31,27],[36,19],[44,20],[53,12],[61,8],[57,14],[49,18],[44,26],[36,28],[32,34],[23,36],[19,43]]],
  [FIRE[4],[[33,26],[38,21],[45,22],[54,15],[52,19],[46,24],[40,24]]],
  ['#dc7c83',[[38,38],[44,32],[53,27],[49,32],[45,35]]],
]);
const ember = facetTile(25, 26, [
  [FIRE[0],[[0,13],[7,4],[15,0],[24,8],[25,16],[18,24],[7,26],[2,21]]],
  [FIRE[2],[[2,13],[9,5],[15,2],[22,9],[22,16],[17,22],[8,23],[4,20]]],
  [FIRE[3],[[6,12],[12,7],[15,4],[20,10],[18,18],[14,20],[8,19]]],
  [FIRE[4],[[11,12],[15,7],[18,10],[15,15],[11,16]]],
  ['#f78b89',[[6,19],[10,21],[16,22],[12,23],[8,23]]],
]);
export const timeGlass = facetTile(46, 65, [
  [SAND[0],[[3,3],[27,0],[43,6],[45,12],[38,17],[35,26],[27,33],[37,42],[40,51],[46,55],[44,62],[25,65],[3,61],[0,54],[8,50],[11,43],[20,33],[12,25],[9,16],[2,13]]],
  [SAND[1],[[3,7],[26,3],[41,8],[41,12],[35,17],[33,25],[25,33],[35,43],[38,52],[43,56],[41,60],[25,63],[5,59],[3,54],[10,51],[13,44],[22,34],[14,25],[11,15],[5,12]]],
  [SAND[3],[[6,9],[26,5],[39,9],[35,12],[25,10],[11,13]]],
  ['#9195a7',[[13,16],[25,13],[33,16],[31,24],[23,32],[16,24]]],
  ['#afa1b4',[[14,47],[17,41],[23,35],[31,43],[34,50],[26,55],[15,52]]],
  [SAND[2],[[16,24],[28,23],[25,27],[23,31],[20,28]]],
  [SAND[4],[[23,32],[24,32],[24,42],[22,43]]],
  [SAND[3],[[15,48],[20,47],[24,43],[31,50],[26,53],[18,51]]],
  [SAND[3],[[7,55],[24,57],[39,54],[42,57],[26,61],[9,58]]],
  [SAND[4],[[23,7],[31,7],[35,9],[27,9]]],
]);
const dial = facetTile(73, 59, [
  [SAND[0],[[1,22],[10,7],[28,0],[49,1],[64,9],[73,23],[70,38],[58,51],[40,59],[19,57],[5,47],[0,35]]],
  [SAND[2],[[3,22],[12,9],[28,2],[48,3],[62,11],[70,23],[68,36],[56,49],[40,56],[20,54],[7,46],[2,34]]],
  [SAND[1],[[6,23],[14,12],[28,6],[47,7],[59,14],[66,24],[64,35],[54,46],[40,52],[21,50],[10,44],[5,34]]],
  [SAND[0],[[11,24],[17,16],[29,9],[46,10],[56,16],[62,25],[58,36],[52,43],[40,48],[22,47],[13,41],[9,34]]],
  [SAND[3],[[27,4],[39,5],[38,8],[28,7]]],
  [SAND[4],[[61,17],[66,22],[66,26],[62,24]]],
  [SAND[3],[[36,50],[45,48],[47,52],[37,54]]],
  [SAND[3],[[7,29],[11,30],[11,35],[7,34]]],
]);
export const script = facetTile(42, 45, [
  [PRIMAL[0],[[0,12],[17,1],[34,0],[42,11],[41,31],[28,44],[8,45],[1,34]]],
  [PRIMAL[2],[[2,13],[18,3],[33,2],[40,12],[39,30],[28,42],[9,43],[3,33]]],
  [PRIMAL[1],[[5,15],[18,7],[31,5],[36,13],[35,29],[27,38],[12,39],[7,31]]],
  [PRIMAL[3],[[8,15],[17,9],[25,8],[24,11],[18,13],[12,17],[11,21],[8,22]]],
  [PRIMAL[2],[[18,17],[25,13],[30,15],[29,19],[24,19],[21,23],[27,23],[29,27],[26,32],[18,35],[13,30],[16,28],[20,30],[24,28],[18,27],[16,24]]],
  [PRIMAL[4],[[19,20],[23,17],[25,17],[24,19],[21,22]]],
  [PRIMAL[3],[[30,34],[34,29],[35,25],[37,23],[36,30],[31,37]]],
]);
const fault = facetTile(81, 34, [
  [PRIMAL[0],[[0,18],[10,9],[22,9],[31,3],[49,4],[59,0],[72,8],[81,16],[73,27],[61,29],[56,34],[37,28],[23,32],[14,25],[4,27]]],
  [PRIMAL[2],[[2,18],[11,11],[24,11],[32,5],[50,6],[59,2],[71,9],[78,16],[72,25],[60,27],[55,32],[38,26],[24,30],[15,23],[5,25]]],
  [PRIMAL[1],[[5,18],[13,12],[25,14],[34,7],[51,9],[60,5],[69,11],[75,16],[70,22],[59,24],[54,29],[39,24],[25,28],[16,21],[7,22]]],
  [PRIMAL[3],[[8,18],[24,16],[33,10],[45,12],[53,9],[61,8],[70,14],[67,18],[54,18],[47,21],[36,17],[24,20],[15,20]]],
  [PRIMAL[4],[[33,14],[44,14],[56,11],[62,12],[64,15],[55,14],[43,17],[38,16]]],
  ['#b6a8e8',[[34,23],[39,20],[50,23],[57,21],[53,26],[42,24]]],
]);
export const portal = facetTile(59, 67, [
  [RIFT[0],[[0,24],[13,10],[31,0],[52,9],[59,23],[53,46],[40,61],[20,67],[4,55]]],
  [RIFT[2],[[2,24],[15,11],[31,3],[50,11],[56,23],[51,45],[39,59],[20,64],[7,54]]],
  [RIFT[1],[[6,24],[17,15],[31,7],[47,14],[52,24],[47,42],[37,55],[21,60],[10,52]]],
  ['#343555',[[11,25],[21,17],[31,11],[44,17],[48,25],[43,41],[33,53],[22,55],[15,50]]],
  [RIFT[3],[[8,26],[16,17],[26,12],[25,16],[18,20],[13,27],[12,38],[8,42]]],
  [RIFT[4],[[16,18],[23,13],[29,10],[25,14],[21,17]]],
  [RIFT[3],[[23,58],[32,54],[41,46],[41,50],[35,55],[27,59]]],
  ['#b69de2',[[25,47],[33,36],[43,22],[43,27],[37,37],[34,46],[30,48]]],
]);

const PHOENIX_HIT = 24, PHOENIX_CUE = 34;
const drawPhoenix: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source,target,origin,dir} = v, age = frame - PHOENIX_HIT;
  if (layer === 'particles') return hitShards(ctx, ember, v, age, 29, 13);
  const back = layer === 'back';
  if (back) shade(ctx, v, '#573449', envelope(frame, 0, PHOENIX_HIT, 47) * .29);
  const wings = envelope(frame, 5, 16, 29);
  if (back && v.reduced && wings > 0) {
    ctx.save(); ctx.globalAlpha *= wings * .71;
    for (const side of [-1, 1]) pinion(ctx, source.x + side * (15 + wings * 13), source.y - 9, side, .49 + wings * .47);
    ctx.restore();
  }
  const rush = envelope(age, -9, 0, 11);
  if (rush > 0 && (!back || v.reduced)) {
    const p = mix(source, target, ease(rise(age+8,8)));
    ctx.save(); ctx.globalAlpha *= rush * (back ? .67 : .96);
    pinion(ctx, p.x - dir * (back ? 15 : 4), p.y - (back ? 13 : 0), dir, .58 + rush * .58);
    if (!back && age >= 0 && v.hits) ember(ctx, target.x, target.y, dir, .78 + age * .073);
    ctx.restore();
  }
  const seed = v.cue ? envelope(frame, 28, PHOENIX_CUE, 47) : 0;
  if (seed <= 0 || back) return;
  ctx.globalAlpha *= seed;
  ember(ctx, origin.x + dir * 9, source.y + 6 - seed * 4, dir, .45 + seed * .49);
};

const REBORN = 13, REBIRTH_FRAMES = 25;
const drawRebirth: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {origin,source} = v, age = frame - REBORN;
  if (layer === 'particles') return scatter(ctx, ember, source, age, 23, 12);
  const fire = envelope(frame, 1, REBORN, REBIRTH_FRAMES);
  if (fire <= 0) return;
  if (layer === 'back') {
    shade(ctx, v, '#5e3c48', fire * .22);
    ctx.globalAlpha *= fire * .84;
    for (const side of [-1, 1]) pinion(ctx, origin.x + side * (12 + fire * 20), source.y - fire * 16, side, .51 + fire * .62);
  } else {
    ctx.globalAlpha *= fire * .93;
    for (let i=0;i<5;i++) {
      const t = ease(rise(frame-i,14));
      ember(ctx, origin.x + (i-2) * (8+t*7), origin.y - 8 - t * (22 + i%3*10), i%2?1:-1, .38 + fire * .45);
    }
  }
};

const TIME_CUE = 23, TIME_HIT = 34;
const drawRewind: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source,origin,target,dir} = v, age = frame - TIME_HIT;
  if (layer === 'particles') return hitShards(ctx, timeGlass, v, age, 21, 13);
  const back = layer === 'back';
  if (back) shade(ctx, v, '#40304e', envelope(frame, 0, TIME_CUE, 47) * .29);
  const rewind = envelope(frame, 4, TIME_CUE, 40);
  if (rewind > 0) {
    const center = {x:origin.x - dir * 2, y:source.y - 7};
    ctx.save(); ctx.globalAlpha *= rewind * (back ? .83 : .88);
    if (back) dial(ctx, center.x, center.y - 1, dir, .85 + rewind * .62);
    else {
      timeGlass(ctx, center.x - dir * 13, center.y - 4, dir, .49 + rewind * .34);
      const count = v.reduced ? 3 : 7;
      for (let i=0;i<count;i++) {
        const t = (frame * .055 + i / count) % 1;
        const x = center.x + (i - (count - 1) / 2) * 7;
        const y = origin.y - 5 - t * 42;
        ctx.fillStyle = SAND[2 + i % 3];
        ctx.fillRect(Math.round(x), Math.round(y), i%3 ? 2 : 3, 2);
      }
    }
    ctx.restore();
  }
  const recovery = v.cue ? envelope(frame, 18, TIME_CUE, 32) : 0;
  if (recovery > 0) {
    ctx.save(); ctx.globalAlpha *= recovery * (back ? .50 : .83);
    dial(ctx, origin.x, origin.y - (back ? 10 : 6) - recovery * 5, dir, .37 + recovery * .42);
    ctx.restore();
  }
  if (!v.hits || age < -6 || age >= 12) return;
  const t = ease(rise(age+6,6)), p = mix(source,target,t);
  ctx.globalAlpha *= envelope(age, -7, 0, 12) * (back ? .62 : 1);
  (back ? dial : timeGlass)(ctx, p.x, p.y, dir, .47 + t*.47 + Math.max(0,age)*.03);
};

const WRITE_HIT = 24, WRITE_CUE = 33;
const drawPrimal: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source,target,dir} = v, age = frame - WRITE_HIT;
  if (layer === 'particles') return hitShards(ctx, script, v, age, 22, 12);
  const back = layer === 'back';
  if (back) shade(ctx, v, '#253451', envelope(frame, 0, WRITE_HIT, 47) * .30);
  const ink = envelope(frame, 5, WRITE_HIT, 34);
  if (ink > 0) {
    const p = mix(source,target,ease(rise(frame-12,WRITE_HIT-12)));
    ctx.save(); ctx.globalAlpha *= ink * (back ? .64 : 1);
    if (!back && frame >= 16) {
      aimed(ctx, fault, {x:source.x-dir*4,y:source.y},p,81,.54+ink*.57);
      if (age >= 0 && v.hits) script(ctx,target.x,target.y,dir,.64+ink*.36);
    } else {
      for (const i of [-1,0,1]) script(ctx,p.x-dir*(10+Math.abs(i)*9),p.y+i*16,dir,.35+ink*.36);
    }
    ctx.restore();
  }
  const erasure = v.cue ? envelope(frame, 27, WRITE_CUE, 47) : 0;
  if (erasure <= 0) return;
  ctx.globalAlpha *= erasure * (back ? .68 : .86);
  for (let i=0;i<3;i++) {
    const t = rise(frame-31-i,13);
    script(ctx,target.x+dir*(i-1)*(12+t*21),target.y-(back?15:3)-t*(18+i*4),dir,.54-t*.27);
  }
};

const RIFT_HIT = 24, RIFT_CUE = 35;
const drawBoundary: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source,origin,target,dir,stage} = v, age = frame - RIFT_HIT;
  if (layer === 'particles') return hitShards(ctx, portal, v, age, 23, 13);
  const back = layer === 'back';
  if (back) shade(ctx, v, '#293251', envelope(frame, 0, RIFT_HIT, 47) * .34);
  const split = envelope(frame, 6, RIFT_HIT, 37);
  if (split > 0) {
    const travel = ease(rise(frame - 11, RIFT_HIT - 11)), p = mix(source,target,travel);
    ctx.save(); ctx.globalAlpha *= split * (back ? .58 : .92);
    const x = p.x + dir * (back ? 17 : 0);
    portal(ctx, x, p.y - (back ? 12 : 0), back ? -dir : dir, .43+split*.56);
    if (back && !v.reduced) {
      ctx.fillStyle = RIFT[2]; ctx.globalAlpha *= .36;
      ctx.fillRect(Math.round(x + dir * 11), stage.y + 3, 2, stage.h - 6);
    }
    ctx.restore();
  }
  const gain = v.cue ? envelope(frame, 27, RIFT_CUE, 47) : 0;
  if (gain <= 0) return;
  const t = ease(rise(frame - 27, RIFT_CUE - 27)), p = mix(target, source, t);
  ctx.globalAlpha *= gain * (back ? .65 : .91);
  if (back) portal(ctx, origin.x - dir * 19, source.y - 4, -dir, .51 + gain * .34);
  else {
    for (let i=0;i<4;i++) {
      script(ctx,p.x+(i-1.5)*11,p.y-Math.sin(t*Math.PI)*(8+i*6)-i%2*5,-dir,.30+gain*.19-i*.025);
    }
    if (v.stolenShield) portal(ctx, p.x + dir * (8+t*18), p.y-6, -dir, .46+gain*.35);
  }
};

export const FINALE_ULTIMATES = {
  ult_cinder_phoenix: {socket:'crown',impacts:[PHOENIX_HIT],cueFrame:PHOENIX_CUE,pose:pose([7,-5,2,.88],[16,7,18,1.06],[PHOENIX_HIT,31,8,.97],[30,10,3,.89],[PHOENIX_CUE,2,6,1.03],[43,0,0]),rearLift:.54,rearCompression:.012,draw:drawPhoenix},
  ult_hourglass_wyrm_2: {socket:'core',impacts:[TIME_HIT],cueFrame:TIME_CUE,pose:pose([6,-7,0,.91],[15,-1,13,1.02],[TIME_CUE,5,7,1.04],[30,0,9,.98],[TIME_HIT,16,8,1.02],[42,0,0]),rearLift:.65,draw:drawRewind},
  ult_primal_script_2: {socket:'core',impacts:[WRITE_HIT],cueFrame:WRITE_CUE,pose:pose([8,-7,0,.83],[16,1,11,.98],[WRITE_HIT,25,8,.96],[29,9,1,.88],[WRITE_CUE,2,4,.98],[43,0,0]),rearLift:.36,rearCompression:.014,draw:drawPrimal},
  ult_domain_realm_core: {socket:'core',impacts:[RIFT_HIT],cueFrame:RIFT_CUE,pose:pose([8,-7,0,.84],[17,5,12,.96],[RIFT_HIT,23,7,.98],[30,7,2,.88],[RIFT_CUE,-2,5,.95],[43,0,0]),rearLift:.30,rearCompression:.017,draw:drawBoundary},
  phoenix_rebirth: {socket:'core',impacts:[REBORN],frames:REBIRTH_FRAMES,pose:pose([5,0,0,.42],[9,0,0,.65],[REBORN,0,17,1.07],[18,0,9,1.03],[24,0,0]),rearLift:.46,rearCompression:.012,draw:drawRebirth},
} satisfies Record<string, UltimateFx>;
