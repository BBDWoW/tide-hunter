// 深淵、聖林域、無稽區、域核區域的大招。
import { ELEM, STANDARD_ELEMS, type Elem } from '../data/types';
import { ultimateTile as facetTile } from './facet-tile';
import { aimed, ease, envelope, hitShards, mix, pose, rise, scatter, shade, strikeFrames, strikeMotion, type Stamp, type UltPoint, type UltimateFx } from './ultimate-fx-shared';

const BRINE = ['#28314d','#385e82','#56b8ca','#b9f7df','#ffffde'] as const;
const GHOST = ['#262942','#455277','#7d94b6','#acd5e6','#edf9e9'] as const;
const SHADE = ['#242035','#4a315d','#78538a','#cd88c6','#f6d9d8'] as const;
const LEAF = ['#283b3c','#416749','#70a756','#bdd57c','#f5f1b0'] as const;
const SUN = ['#542f44','#a85150','#e98652','#ffd083','#fff2bf'] as const;

const lens = facetTile(47, 33, [
  [BRINE[0],[[0,17],[10,6],[23,0],[35,5],[47,16],[37,25],[23,33],[10,29]]],
  [BRINE[1],[[2,17],[12,7],[23,2],[34,6],[44,16],[36,24],[23,31],[11,27]]],
  [BRINE[2],[[5,17],[13,9],[23,4],[33,8],[41,16],[34,22],[23,28],[13,25]]],
  [BRINE[3],[[11,17],[15,11],[24,6],[31,10],[37,16],[30,22],[22,25],[16,22]]],
  [BRINE[4],[[16,16],[22,9],[26,9],[31,16],[26,21],[21,22]]],
  [BRINE[2],[[8,17],[13,13],[14,15],[14,20],[9,19]]],
]);
const lanternRay = facetTile(89, 46, [
  [BRINE[1],[[0,20],[16,12],[39,8],[69,0],[89,11],[82,35],[67,46],[36,37],[15,33],[0,27]]],
  [BRINE[2],[[0,21],[18,15],[39,12],[70,6],[84,12],[78,31],[65,41],[38,32],[16,29],[0,25]]],
  [BRINE[3],[[2,22],[22,19],[48,15],[75,12],[79,15],[74,26],[66,35],[46,28],[21,26],[2,24]]],
  [BRINE[4],[[7,23],[35,20],[56,19],[74,16],[73,24],[65,28],[46,25],[25,24]]],
  [GHOST[2],[[38,35],[54,37],[69,42],[61,40],[52,39]]],
]);
const chime = facetTile(88, 42, [
  [GHOST[0],[[0,24],[8,16],[23,12],[30,6],[54,2],[72,3],[82,12],[88,24],[77,35],[61,41],[39,40],[21,35],[7,33],[0,28]]],
  [GHOST[2],[[2,24],[11,17],[29,14],[38,9],[56,6],[72,7],[80,14],[85,23],[75,32],[60,37],[37,37],[23,32],[9,31],[2,27]]],
  [GHOST[0],[[16,23],[31,18],[43,14],[58,11],[71,12],[79,20],[72,27],[58,31],[40,31],[28,28]]],
  [GHOST[3],[[33,15],[41,11],[56,8],[73,9],[76,12],[65,11],[52,13],[43,16]]],
  [GHOST[3],[[7,28],[21,28],[41,34],[58,34],[65,32],[68,34],[59,36],[37,36],[24,31],[11,30]]],
  [GHOST[4],[[57,9],[66,8],[72,9],[65,11],[59,11]]],
]);
const iris = facetTile(63, 42, [
  [SHADE[0],[[0,20],[12,8],[22,4],[35,0],[49,7],[63,20],[49,32],[34,42],[19,36],[10,28]]],
  [SHADE[1],[[3,20],[14,10],[24,6],[35,3],[47,9],[60,20],[48,30],[34,39],[20,34],[12,27]]],
  [SHADE[3],[[9,20],[19,13],[31,6],[38,7],[46,13],[55,20],[46,28],[34,35],[24,31],[17,27]]],
  [SHADE[2],[[17,20],[24,11],[34,8],[43,15],[46,22],[36,32],[27,31],[21,28]]],
  [SHADE[0],[[24,20],[32,12],[36,14],[41,22],[34,28],[28,26]]],
  [SHADE[4],[[31,15],[34,13],[37,16],[34,19],[31,18]]],
  [GHOST[3],[[38,27],[40,24],[42,24],[40,28]]],
]);
const shadowFangs = facetTile(72, 43, [
  [SHADE[0],[[0,32],[8,15],[17,11],[25,5],[39,0],[50,3],[58,10],[72,18],[65,32],[61,17],[56,15],[47,40],[43,26],[39,16],[31,35],[23,21],[15,39],[9,32]]],
  [SHADE[1],[[4,31],[11,17],[19,14],[27,7],[39,3],[49,5],[57,12],[69,19],[65,26],[62,16],[54,13],[48,36],[44,24],[39,13],[32,31],[25,18],[16,34],[10,30]]],
  [SHADE[2],[[13,18],[27,10],[39,5],[49,8],[57,13],[49,12],[45,11],[40,15],[35,19],[29,14],[24,16],[17,24]]],
  [SHADE[3],[[23,13],[31,9],[41,6],[49,9],[38,9],[34,12],[27,14]]],
  [GHOST[3],[[17,22],[22,17],[18,27],[16,33],[15,29]]],
  [SHADE[4],[[48,31],[48,21],[52,15],[50,24]]],
]);
const petals = facetTile(32, 22, [
  ['#57334e',[[0,17],[7,6],[17,2],[28,0],[32,5],[25,15],[14,22],[6,20]]],
  ['#aa668a',[[2,16],[8,8],[18,3],[28,2],[30,5],[24,14],[14,20],[7,19]]],
  ['#dd93ad',[[5,16],[10,8],[19,5],[28,3],[27,8],[22,12],[14,18],[7,18]]],
  ['#ffcfbc',[[10,13],[16,8],[24,5],[22,9],[17,12],[11,15]]],
  ['#fff2cf',[[20,8],[25,5],[24,8],[22,9]]],
  ['#795175',[[6,16],[13,15],[17,14],[14,17],[10,18]]],
]);
const roots = facetTile(74, 34, [
  [LEAF[0],[[0,24],[12,16],[23,15],[38,5],[59,0],[74,7],[65,16],[49,19],[40,29],[27,28],[22,34],[13,27]]],
  [LEAF[1],[[3,24],[13,18],[25,17],[39,7],[59,3],[71,7],[64,14],[47,17],[38,27],[27,25],[21,31],[15,25]]],
  [LEAF[2],[[8,24],[15,20],[26,20],[41,10],[58,5],[66,7],[61,11],[43,16],[36,24],[27,22],[21,26],[16,24]]],
  [LEAF[3],[[30,18],[42,11],[57,7],[64,7],[55,10],[49,12],[41,14],[36,18]]],
  [LEAF[4],[[56,8],[61,6],[64,7],[61,8]]],
  [LEAF[0],[[15,25],[25,23],[32,23],[35,25],[30,26],[24,25],[19,28]]],
]);
const solarBloom = facetTile(74, 67, [
  [SUN[0],[[0,33],[12,22],[9,12],[27,13],[34,0],[44,11],[62,5],[60,22],[74,30],[65,43],[68,56],[48,54],[42,67],[31,57],[17,63],[16,48],[5,47]]],
  [SUN[1],[[3,33],[16,23],[13,15],[29,16],[34,4],[43,14],[59,9],[56,24],[70,30],[62,42],[64,53],[46,51],[42,63],[32,54],[20,60],[19,46],[8,45]]],
  [SUN[2],[[11,32],[20,25],[18,18],[31,19],[35,9],[42,18],[54,13],[51,26],[61,30],[57,40],[59,48],[44,47],[41,57],[32,49],[24,55],[23,43],[13,43]]],
  [SUN[3],[[22,32],[30,20],[37,18],[47,20],[52,28],[51,38],[44,44],[35,47],[28,42]]],
  [SUN[4],[[28,32],[32,25],[41,23],[46,27],[47,33],[41,40],[33,40]]],
  [SUN[4],[[35,11],[37,17],[34,17]]],
  [SUN[3],[[49,16],[54,14],[51,20],[47,20]]],
  [SUN[1],[[21,47],[23,42],[28,42],[31,48],[26,46]]],
]);
const rupturedPane = facetTile(44, 38, [
  [SHADE[0],[[0,12],[16,1],[34,0],[44,10],[36,27],[23,38],[10,36],[12,27],[4,25]]],
  [SHADE[2],[[2,12],[17,3],[33,2],[41,10],[34,25],[22,35],[12,34],[14,26],[6,24]]],
  [SHADE[1],[[5,13],[17,7],[32,5],[37,10],[26,14],[24,21],[16,26],[12,24],[8,23]]],
  [SHADE[3],[[10,11],[17,5],[32,3],[37,7],[29,7],[25,9],[16,10]]],
  ['#62bca8',[[22,31],[31,24],[33,19],[31,27],[24,33]]],
  ['#d0a4ef',[[6,18],[11,17],[16,17],[13,20],[9,20]]],
  [SHADE[4],[[27,7],[31,5],[33,6],[31,7]]],
]);
const shellSeal = facetTile(45, 45, [
  [BRINE[0],[[0,19],[9,7],[19,0],[31,4],[43,14],[45,29],[33,42],[19,45],[7,37],[1,28]]],
  [BRINE[2],[[2,20],[11,9],[20,3],[31,6],[41,15],[42,28],[32,39],[19,42],[9,35],[4,27]]],
  [BRINE[1],[[6,20],[13,12],[21,6],[29,8],[38,16],[39,27],[30,36],[19,39],[12,33],[8,26]]],
  [BRINE[3],[[10,20],[22,8],[25,11],[13,23],[13,28],[21,34],[24,38],[19,37],[12,31]]],
  [BRINE[3],[[25,12],[33,15],[35,22],[32,29],[24,34],[23,30],[28,26],[30,22],[28,18],[23,17]]],
  [BRINE[4],[[19,20],[23,16],[27,18],[24,23],[21,24]]],
  [BRINE[4],[[31,12],[34,13],[36,16],[33,15]]],
]);

const COLORS = STANDARD_ELEMS;
const ENGRAVING: Partial<Record<Elem, Stamp>> = {}, CONSTELLATION: Partial<Record<Elem, Stamp>> = {};
function refraction(elem: Elem) {
  return ENGRAVING[elem] ??= facetTile(96, 38, [
    [SHADE[0],[[0,17],[18,11],[39,12],[53,2],[80,0],[96,15],[90,28],[76,37],[55,31],[41,23],[18,27],[0,23]]],
    [elem === 'dark' ? '#653f9d' : ELEM[elem].color,[[2,18],[19,14],[39,14],[54,5],[79,2],[93,15],[88,26],[75,34],[56,28],[40,21],[19,25],[2,22]]],
    ['#f4b3c8',[[27,19],[46,15],[58,8],[78,5],[91,15],[76,13],[61,14],[51,18],[42,20]]],
    ['#fff5ce',[[1,20],[23,19],[44,17],[58,14],[79,10],[89,15],[77,20],[60,19],[43,21],[20,22]]],
    ['#a3deee',[[42,22],[57,22],[76,24],[86,20],[87,25],[75,31],[62,27],[55,25]]],
  ]);
}
function cube(elem: Elem) {
  return CONSTELLATION[elem] ??= facetTile(25, 29, [
    [SHADE[0],[[0,7],[12,0],[24,6],[25,21],[12,29],[1,22]]],
    [ELEM[elem].color,[[2,8],[12,2],[22,7],[23,20],[12,27],[3,21]]],
    ['#efe4cb',[[3,8],[12,3],[21,7],[12,13]]],
    ['#fff9ed',[[10,6],[13,4],[16,6],[13,8]]],
    [SHADE[1],[[4,11],[11,15],[11,24],[4,20]]],
    [ELEM[elem].color,[[14,15],[21,11],[21,18],[14,23]]],
    ['#fffdf1',[[15,17],[19,14],[19,16],[15,19]]],
  ]);
}
function invert(ctx: CanvasRenderingContext2D, stamp: Stamp, at: UltPoint, dir: number, scale: number) {
  ctx.save(); ctx.translate(Math.round(at.x),Math.round(at.y)); ctx.scale(1,-1);
  stamp(ctx,0,0,dir,scale);
  ctx.restore();
}
const depth = '#251f53';
const ANGLE_HIT = 25;
const drawLure: UltimateFx['draw'] = (ctx,layer,frame,v) => {
  const {source,target,dir} = v, age = frame - ANGLE_HIT;
  if (layer === 'particles') return hitShards(ctx,lens,v,age,20,11);
  const charge = envelope(frame,3,21,38);
  if (layer === 'back') {
    shade(ctx,v,'#16284b',envelope(frame,0,22,47)*.38);
    if (charge > 0) {
      ctx.globalAlpha *= charge*.36;
      lens(ctx,source.x,source.y-3,dir,1.36+charge*.45);
    }
    return;
  }
  if (charge > 0) {
    ctx.save(); ctx.globalAlpha *= charge;
    lens(ctx,source.x,source.y-3,dir,.30+charge*.31);
    ctx.restore();
  }
  if (age < -5 || age > 12) return;
  ctx.globalAlpha *= envelope(age,-6,0,13);
  const tip = mix(source,target,ease(rise(age+6,6)));
  aimed(ctx,lanternRay,{x:source.x,y:source.y-3},tip,89,.60+rise(age+6,6)*.54);
  if (age >= 0 && v.hits) lens(ctx,target.x,target.y,dir,.64+age*.055);
};

const BELL_HIT = 22;
const drawBell: UltimateFx['draw'] = (ctx,layer,frame,v) => {
  const {source,target,ground,dir} = v, age = frame - BELL_HIT;
  if (layer === 'particles') return hitShards(ctx,chime,v,age,22,11);
  const back = layer === 'back';
  if (back) shade(ctx,v,'#1f2e4d',envelope(frame,0,BELL_HIT,47)*.33);
  if (back && frame < 15) {
    const swing = envelope(frame,2,9,16);
    ctx.save(); ctx.globalAlpha *= swing*.62;
    chime(ctx,source.x-dir*6,source.y+10,dir,.40+swing*.27);
    ctx.restore();
  }
  for (let i=0;i<3;i++) {
    const local = age - i * 3;
    const strength = envelope(local,-7,0,14);
    if (strength <= 0) continue;
    const p = mix({x:source.x,y:source.y+12},{x:target.x,y:ground.y-5},rise(local+7,7));
    ctx.save(); ctx.globalAlpha *= strength*(back?.41:.74);
    if (back) chime(ctx,p.x,p.y-3,dir,.54+rise(local+7,20)*.86);
    else chime(ctx,p.x,p.y+5+Math.max(0,local)*.36,dir,.49+rise(local+7,20)*.80);
    ctx.restore();
  }
  if (!back && age >= 0 && age < 10 && v.hits) {
    ctx.globalAlpha *= 1-age/10;
    shellSeal(ctx,target.x,target.y,dir,.64+age*.06);
  }
};

const EYE_HIT = 24;
const drawEye: UltimateFx['draw'] = (ctx,layer,frame,v) => {
  const {source,target,dir} = v, age = frame - EYE_HIT;
  if (layer === 'particles') return hitShards(ctx,rupturedPane,v,age,18,10);
  const gaze = envelope(frame,7,EYE_HIT,41);
  if (layer === 'back') {
    shade(ctx,v,depth,envelope(frame,0,EYE_HIT,47)*.34);
    ctx.globalAlpha *= gaze*.53;
    iris(ctx,target.x+2*dir,target.y,dir,.91+gaze*.33);
    return;
  }
  if (gaze <= 0) return;
  ctx.globalAlpha *= gaze;
  iris(ctx,source.x+dir*4,source.y,dir,.43+gaze*.43);
  if (age >= -4 && age < 7) {
    const tip = mix(source,target,ease(rise(age+5,5)));
    ctx.save(); ctx.globalAlpha *= 1-rise(age,7);
    aimed(ctx,refraction('dark'),source,tip,96,.23+gaze*.18);
    ctx.restore();
  }
  if (age >= 0 && v.hits) iris(ctx,target.x,target.y,dir,.69+gaze*.46);
};

const MAW_HIT = 24;
const drawMaw: UltimateFx['draw'] = (ctx,layer,frame,v) => {
  const {source,target,dir} = v, age = frame - MAW_HIT;
  if (layer === 'particles') return hitShards(ctx,shadowFangs,v,age,24,11);
  if (layer === 'back') shade(ctx,v,'#221a36',envelope(frame,0,MAW_HIT,47)*.35);
  const open = envelope(frame,9,MAW_HIT,41);
  if (open <= 0) return;
  const p = mix(source,target,ease(rise(frame-12,12)));
  const gap = envelope(age,-10,-4,5);
  ctx.globalAlpha *= open*(layer==='back'?.80:1);
  if (layer === 'back') {
    shadowFangs(ctx,p.x+dir*3,p.y-(13+gap*15),-dir,.75+open*.54);
  } else {
    invert(ctx,shadowFangs,{x:p.x-dir*3,y:p.y+13+gap*10},dir,.67+open*.51);
    if (age >= 0 && v.hits) rupturedPane(ctx,p.x-dir*13,p.y-1,dir,.37+rise(age,9)*.35);
  }
};

const PETAL_HIT = 23;
const drawPetal: UltimateFx['draw'] = (ctx,layer,frame,v) => {
  const {source,target,origin,dir} = v, age = frame - PETAL_HIT;
  if (layer === 'particles') return hitShards(ctx,petals,v,age,20,14);
  const back = layer === 'back';
  if (back) shade(ctx,v,'#442949',envelope(frame,0,23,47)*.25);
  for (let i=0;i<(v.reduced?5:9);i++) {
    const bloom = envelope(frame,5+i,19+i%3*2,34+i);
    if (bloom <= 0) continue;
    const path = ease(rise(frame-10-i*.6,13));
    const p = mix(source,target,path);
    const x = p.x+dir*((i%4-1.5)*(7+path*12)-(back?13:7));
    const y = p.y+(Math.floor(i/3)-1)*(10+path*11)+Math.sin(frame*.36+i*1.9)*4-(back?10:0);
    ctx.save(); ctx.globalAlpha *= bloom*(back?.58:.92);
    petals(ctx,x,y,i%2?dir:-dir,.31+i%3*.14+bloom*.25);
    ctx.restore();
  }
  if (!back && age >= 0 && v.hits && age < 17) {
    ctx.globalAlpha *= 1-age/18;
    petals(ctx,target.x+dir*age*3,target.y-age,dir,.94+age*.032);
    petals(ctx,origin.x-dir*(14+age*.8),source.y-age, -dir, .64+age*.023);
  }
};

const TREE_HIT = 23, TREE_CUE = 34;
const drawTree: UltimateFx['draw'] = (ctx,layer,frame,v) => {
  const {source,origin,target,ground,dir} = v, age = frame - TREE_HIT;
  if (layer === 'particles') return hitShards(ctx,roots,v,age,22,14);
  const back = layer === 'back';
  if (back) shade(ctx,v,'#294739',envelope(frame,0,26,47)*.28);
  for (let i=0;i<5;i++) {
    const local = frame-11-i*3;
    const growth = envelope(local,-3,2,18);
    if (growth <= 0) continue;
    const p = mix(origin,ground,i / 4);
    ctx.save(); ctx.globalAlpha *= growth*(back?.66:1);
    roots(ctx,p.x-dir*(back?6:0),p.y-(back?14:3)-growth*5,dir,.48+growth*.53);
    if (!back && i===4 && v.hits) roots(ctx,target.x,target.y+1,dir,.69+growth*.39);
    ctx.restore();
  }
  if (!v.cue) return;
  const heal = envelope(frame,26,TREE_CUE,47);
  if (heal <= 0) return;
  ctx.globalAlpha *= heal * (back?.53:.93);
  for (let i=0;i<(back?4:6);i++) {
    const flight = ease(rise(frame-26-i*.65,8));
    const p = back ? origin : mix(ground,source,flight);
    const x = p.x+(i-2.5)*(12-flight*5);
    const y = p.y-5-(i%3)*11-(back?flight*14:Math.sin(flight*Math.PI)*18);
    roots(ctx,x,y,i%2?dir:-dir,.23+heal*.16);
  }
};

const SUN_HIT = 24;
const drawSun: UltimateFx['draw'] = (ctx,layer,frame,v) => {
  const {source,target,dir} = v, age = frame - SUN_HIT;
  if (layer === 'particles') return hitShards(ctx,solarBloom,v,age,31,12);
  const back = layer === 'back';
  if (back) shade(ctx,v,'#633540',envelope(frame,0,25,47)*.30);
  const halo = envelope(frame,3,18,33);
  if (back && halo > 0) {
    ctx.save(); ctx.globalAlpha *= halo*.69;
    solarBloom(ctx,source.x-dir*10,source.y-13,dir,.4+halo*.81);
    ctx.restore();
  }
  if (age < -8 || age >= 15) return;
  const launch = ease(rise(age+8,8));
  const p = mix(source,target,launch);
  ctx.globalAlpha *= envelope(age,-9,0,15)*(back?.52:1);
  solarBloom(ctx,p.x+dir*(back?12:-1),p.y-(back?11:0),dir,.45+launch*.71+Math.max(0,age)*.039);
  if (!back && age >= 0 && v.hits) solarBloom(ctx,p.x-dir*19,p.y+9,-dir,.31+age*.022);
};

const CHAOS_HIT = 25;
const drawChaos: UltimateFx['draw'] = (ctx,layer,frame,v) => {
  const {source,target,dir} = v, age = frame - CHAOS_HIT;
  if (layer === 'particles') return hitShards(ctx,rupturedPane,v,age,24,14);
  const back = layer === 'back';
  if (back) shade(ctx,v,'#352345',envelope(frame,0,CHAOS_HIT,47)*.35);
  const field = envelope(frame,6,CHAOS_HIT,45);
  if (field <= 0) return;
  const p = mix(source,target,ease(rise(frame-10,15)));
  ctx.globalAlpha *= field*(back?.63:1);
  if (back) iris(ctx,p.x-3*dir,p.y+1,dir,.44+field*.67);
  for (let i=0;i<(v.reduced?4:7);i++) {
    const t = i*Math.PI*2/7+frame*.12+(back?.43:0);
    const spread = 14+Math.max(0,age)*3.7+Math.max(0,18-frame)*.22;
    const x = p.x+Math.cos(t)*spread+dir*(i%3-1)*3;
    const y = p.y+Math.sin(t)*spread*.72;
    rupturedPane(ctx,x,y,i%2?dir:-dir,.34+i%3*.17+field*.26);
  }
};

const PRISM_HIT = 24;
const drawPrism: UltimateFx['draw'] = (ctx,layer,frame,v) => {
  const {source,target,dir} = v, age = frame - PRISM_HIT;
  const elem = v.strikes?.[0]?.elem ?? 'fly';
  const crystal = cube(elem);
  if (layer === 'particles') return hitShards(ctx,crystal,v,age,26,13);
  const charge = envelope(frame,5,18,32);
  if (layer === 'back') {
    shade(ctx,v,'#273556',envelope(frame,0,PRISM_HIT,47)*.28);
    if (charge <= 0) return;
    ctx.globalAlpha *= charge*.84;
    for (let i=0;i<7;i++) {
      const a = i*Math.PI*2/7+frame*.18;
      cube(COLORS[i])(ctx,source.x+Math.cos(a)*(16+charge*17),source.y+Math.sin(a)*(11+charge*13),dir,.36+charge*.26);
    }
    return;
  }
  if (charge > 0) {
    ctx.save(); ctx.globalAlpha *= charge;
    crystal(ctx,source.x+dir*12,source.y+1,dir,.71+charge*.27);
    ctx.restore();
  }
  const flash = envelope(age,-7,0,11);
  if (flash <= 0) return;
  ctx.globalAlpha *= flash;
  const p = mix(source,target,ease(rise(age+7,7)));
  aimed(ctx,refraction(elem),source,p,96,.56+flash*.54);
  if (age >= 0 && v.hits) crystal(ctx,target.x,target.y,dir,1.03+age*.10);
};

const GALAXY = [11,15,19,23,27,31,35,39,42,45] as const;
const galaxyBase = pose([5,-4,1,.90],[10,1,9,.99],[31,4,9,.97],[41,2,4],[45,0,0]);
const drawGalaxy: UltimateFx['draw'] = (ctx,layer,frame,v) => {
  const {source,target,dir} = v;
  if (layer === 'back') {
    shade(ctx,v,'#2b2355',envelope(frame,0,23,47)*.31);
    const assembling = envelope(frame,1,8,41);
    if (assembling <= 0) return;
    ctx.globalAlpha *= assembling*.74;
    for (let i=0;i<(v.reduced?4:8);i++) {
      const t = i*Math.PI/4+.135*frame;
      const crystal = cube(v.strikes?.[i]?.elem ?? COLORS[(i*3)%COLORS.length]);
      crystal(ctx,source.x+Math.cos(t)*(20+i%3*4),source.y+Math.sin(t)*(13+i%3*3),dir,.27+i%3*.075);
    }
    return;
  }
  for (const [i,mark] of strikeFrames(GALAXY,v.hits).entries()) {
    const age = frame-mark;
    if (age < -6 || age >= 8) continue;
    const strike = v.strikes?.[i];
    const stamp = cube(strike?.elem ?? COLORS[(i*3)%COLORS.length]);
    const targetPoint = {x:target.x+dir*((i%3)-1)*6,y:target.y+((i%4)-1.5)*6};
    if (layer === 'particles') {
      if (v.hits && strike?.boosted) scatter(ctx,stamp,targetPoint,age,14,8);
      continue;
    }
    const t = ease(rise(age+6,6)), p = mix(source,targetPoint,t);
    ctx.save(); ctx.globalAlpha *= envelope(age,-7,0,8);
    stamp(ctx,p.x,p.y-Math.sin(Math.PI*t)*(14+i%3*6),dir,.44+t*(strike?.boosted?.62:.44));
    if (age >= 0 && v.hits && strike?.boosted) {
      for (const side of [-1,1]) stamp(ctx,p.x+side*(12+age*4),p.y+side*(8+age*2),side,.24+age*.017);
    }
    ctx.restore();
  }
};

export const DEEP_ULTIMATES = {
  ult_angler: {socket:'crown',impacts:[ANGLE_HIT],pose:pose([9,-6,-3,.85],[18,7,11,1.05],[ANGLE_HIT,23,12,1.03],[29,9,2,.91],[41,0,0]),draw:drawLure},
  ult_drowned_bell_lord: {socket:'core',impacts:[BELL_HIT],pose:pose([6,-7,2,.90],[13,7,13,1.02],[BELL_HIT,21,4,.91],[28,-6,7,.92],[35,3,3,.98],[44,0,0]),rearLift:.48,rearCompression:.01,draw:drawBell},
  ult_abyss_eye: {socket:'core',impacts:[EYE_HIT],pose:pose([7,-4,-2,.89],[16,4,14,1.03],[EYE_HIT,18,17,1.08],[32,5,5,.93],[43,0,0]),rearLift:.82,draw:drawEye},
  ult_lightless_wyrm_2: {socket:'mouth',impacts:[MAW_HIT],pose:pose([8,-9,0,.84],[17,5,8,1.03],[MAW_HIT,38,4,.98],[29,20,2,.87],[39,0,0]),rearLift:.65,rearCompression:.008,draw:drawMaw},
  ult_petalwing_2: {socket:'wing',impacts:[PETAL_HIT],pose:pose([7,-6,2,.92],[13,8,14,1.05],[18,13,5,.94],[PETAL_HIT,27,14,1.07],[32,5,11,.97],[42,0,0]),rearLift:.36,rearCompression:.015,draw:drawPetal},
  ult_worldtree_2: {socket:'ground',impacts:[TREE_HIT],cueFrame:TREE_CUE,pose:pose([7,-4,0,.86],[16,5,3,1.05],[TREE_HIT,17,0,1.05],[30,3,0,.94],[TREE_CUE,0,2,1.03],[42,0,0]),landingShake:frame=>1.7*envelope(frame,22,23,28),rearLift:.58,draw:drawTree},
  ult_sunpetal_2: {socket:'crown',impacts:[SUN_HIT],pose:pose([7,-5,0,.89],[16,3,12,1.06],[SUN_HIT,20,10,1.06],[28,10,5,.91],[41,0,0]),rearLift:.49,rearCompression:.010,draw:drawSun},
  ult_chaos_eye_realm: {socket:'core',impacts:[CHAOS_HIT],pose:pose([6,-8,1,.92],[13,-2,9,.83],[19,7,14,1.02],[CHAOS_HIT,21,9,1.06],[31,8,4,.90],[41,0,0]),rearLift:.72,draw:drawChaos},
  ult_prismbird_2: {socket:'crown',impacts:[PRISM_HIT],pose:pose([7,-6,0,.88],[16,7,17,1.05],[PRISM_HIT,24,13,1.07],[29,10,7,.97],[43,0,0]),rearLift:.43,rearCompression:.014,draw:drawPrism},
  ult_cubegalaxy_2: {socket:'core',impacts:GALAXY,pose:(frame,hits)=>{
    const base = galaxyBase(frame,hits), beat = strikeMotion(frame,GALAXY,hits,1.5,1.5);
    return {advance:base.advance+beat*12,lift:base.lift+beat*3,heightScale:base.heightScale+beat*.025};
  },rearLift:.40,rearCompression:.012,draw:drawGalaxy},
} satisfies Record<string, UltimateFx>;
