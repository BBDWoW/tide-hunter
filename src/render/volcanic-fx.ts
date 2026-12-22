// 大型火技使用熔核、焰片和冷卻的岩殼。衝撞則用碎屑表現重量。
import { dashProgress, direction, pixel, tile, travel, type AnimatedFx, type FxLayer, type FxPoint } from './skill-fx-helpers';

const HOT = { d: '#572b43', c: '#963e49', r: '#d3593a', a: '#f08140', h: '#ffc377', w: '#fff1b3' };
const ASH = { d: '#584656', c: '#7b6171', r: '#a88885', a: '#c1a192', h: '#e7c69d', w: '#fff1cc' };
const coalRows = [
  '......ddd.......','....ddcahdd.....','..ddcahwahrdd...',
  '.dcrahwwhaward..','dcrahhhwhaahrddd','dcrararhhaarcdd.',
  '.ddcrrarararcd..','...ddccccccddd..','.....ddddddd....',
];
const coal = tile(coalRows, HOT);
const plumeRows = [
  '................dd.........','...............dhrd........','......d.......dhwrd...dd...',
  '.....dard....dhwhard.dhrd..','....darhd...dhwhaardhward..',
  '....darhhd.dhwwhaardhwhrd..','....darhwddhwwwhaadhwhrd...',
  '...dcrahwahrhwwhahhwhrd....','...dcrahwhhhhwhhwhwharrd...',
  '..dcrahwhwwwwhwhhwhhaard...', '.dcraaahwhwwwhhwhaaarardd.',
  'dcaarahhhhhwhhwharaarardddd','dcrraaaarhahahaaararaarcdc.',
  '.dccrrrarararrrrraraarcdcd.','..ddddcccccccccccccccddd...','.....ddddddddddddddddd.....',
];
const plume = tile(plumeRows, HOT);
const emberWingRows = [
  '.....................ddd.......','.................ddddhrd.......',
  '...dd.........dddraahwrdd......','..dard.....ddcraahhwhard....dd.',
  '...darhddddcraahwhwhaard...dhrd','....daraahhrhwhhwhhaard...dhrd.',
  'dddcaarahhwwwwwhaardddd..dhrd..','dcraahhwhwhaaharddd..dddhard...',
  '.ddcraraarardddd...dddraaard...','...dddccccdd...dddcaaarddd.....',
  '......ddddd..ddccraarddd.......','.............ddddddd...........',
];
const emberWing = tile(emberWingRows, HOT);
// 永劫之火：同樣的火焰換成藍白色
const EVER = { d: '#23366f', c: '#2f5fb5', r: '#3f8fe8', a: '#72c3ff', h: '#c3ecff', w: '#ffffff' };
const everFire = { coal: tile(coalRows, EVER), plume: tile(plumeRows, EVER), emberWing: tile(emberWingRows, EVER), colors: EVER };
const hotFire: typeof everFire = { coal, plume, emberWing, colors: HOT };
const slab = tile([
  '........dddddd...dd.......','......ddcahhadd.daard.....',
  '....ddcahrwhaardcahard....','..ddcahrhhaarddcaharardd..',
  '.dcaaahraarrdcahrhaaarardd','dcarraraarrdcaaahrararrrcd',
  'dccrrraaarcdaaarrrarrrccdd','.ddccrrrccdcaharrccccddd..',
  '...ddddddddddccccddddd....','...........ddddddd........',
], HOT);
const shock = tile([
  '........ddd..............','.......dwhd..............','..dd..dwhd.....ddd.......',
  '...ddhwhd...dddhwd.......','....drhwhddddhaarddd.....','..ddcahwhwhaaaahhddddddd.',
  'ddrcahwwwhwwwwwhhaaaaardd','..ddcahwhwhaaaahhddddddd.',
  '.....drhwhddddhaarddd....','....ddhwhd....dddd.......','.......dd................',
], ASH);
const dust = tile([
  '......ddd..........','...dddrrrddd.......','..drahahrarrddd....',
  '.drahwhhaarraardd..','drcaaaahhraraarrcd.','ddccrrraraaarrcddd.',
  '..dddccccccddd.....','.....ddddddd.......',
], ASH);

const MOTES = [[-.99,-.48],[-.54,-.92],[-.16,-1.16],[.47,-.99],[.88,-.68],[1.15,-.15],[.72,.4],[-.68,.43]] as const;
const FALL = [1,.96,.82,.63,.44,.28] as const;
function scatter(ctx: CanvasRenderingContext2D, target: FxPoint, hit: number, dir: number, radius: number, palette = HOT) {
  ctx.globalAlpha *= 1-hit/10;
  for (const [i,[x,y]] of MOTES.entries()) {
    const px=target.x+dir*x*(radius+hit*4), py=target.y+y*(radius+hit*2.4)+hit*hit*.48;
    pixel(ctx,palette.d,px-1,py+1,4,2);
    pixel(ctx,i%3===0?palette.w:palette.h,px,py,2,i%2+1);
  }
}

function fireImpact(ctx: CanvasRenderingContext2D, layer: FxLayer, target: FxPoint, hit: number, dir: number, size: number, { plume, emberWing, colors } = hotFire) {
  if (layer==='back'&&hit<=4) {
    ctx.globalAlpha *= .65*FALL[hit];
    plume(ctx,target.x+dir*13,target.y-13-hit*3,-dir,size*.83+hit*.08);
  } else if (layer==='front'&&hit<=5) {
    ctx.globalAlpha *= FALL[hit];
    plume(ctx,target.x+dir*hit*4,target.y-5-hit*3,dir,size+[.0,.3,.34,.21,.08,-.15][hit]);
    emberWing(ctx,target.x-dir*(9+hit*3),target.y+6,-dir,.77+hit*.08);
    if (hit===0) pixel(ctx,colors.w,target.x-4,target.y-3,10,5);
  } else if (layer==='particles') scatter(ctx,target,hit,dir,size*12,colors);
}

const BLAZE = 7;
function drawBlaze(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean, _dir?: number, art = hotFire) {
  const hit=frame-BLAZE, dir=direction(source,target);
  if (layer==='front'&&(hit<0||(missed&&hit<2))) {
    const p=[0,.05,.17,.32,.49,.67,.84,1,1.15][frame], point=travel(source,target,p,8);
    if(hit>=0) ctx.globalAlpha *= hit?.33:.68;
    art.coal(ctx,point.x,point.y,dir,.68+frame*.16);
    if(frame>=3) art.emberWing(ctx,point.x-dir*17,point.y+3,dir,.5+frame*.045);
  } else if(hit>=0&&!missed) fireImpact(ctx,layer,target,hit,dir,1.47,art);
}

const BLITZ = 5;
const BLITZ_STEPS = [0,-.06,-.08,.22,.67,1,.89,.65,.41,.19,.05,0];
function drawFlareblitz(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean, dir: number) {
  const hit=frame-BLITZ;
  if(layer==='back'&&frame<=8){
    ctx.globalAlpha *= frame<=5?.76:.36;
    emberWing(ctx,source.x-dir*(16+Math.min(frame,5)*2.7),source.y+6,dir,.8+Math.min(frame,5)*.16);
    if(frame>=2) plume(ctx,source.x-dir*5,source.y-11,dir,.71+Math.min(frame,5)*.17);
  } else if(layer==='front'&&hit<0) {
    emberWing(ctx,source.x-dir*3,source.y+8,dir,.72+frame*.12);
    coal(ctx,source.x+dir*11,source.y-7,dir,.65+frame*.085);
  }
  if(hit>=0&&!missed) fireImpact(ctx,layer,target,hit,dir,1.12);
}

const FLOOR = 7;
function drawLavafloor(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, _missed: boolean, dir: number) {
  const hit=frame-FLOOR, spread=[.06,.15,.26,.39,.53,.69,.84,1,1,1,1,1,1,1,1,1][frame];
  if(hit>=1) ctx.globalAlpha *= [1,.94,.83,.71,.54,.37,.26,.15][hit-1];
  if(layer==='back'||layer==='front'){
    const rear=layer==='back', last=rear?4:3;
    if(rear) ctx.globalAlpha *= .65;
    for(let i=0;i<last;i++){
      const p=spread*(.15+i*.27);
      const q=travel(source,target,p);
      slab(ctx,q.x,q.y+(rear?-3:8)+i%2*3,i%2?dir:-dir,.69+Math.min(frame,8)*.12+(rear?.21:0));
    }
    if(!rear&&hit===0) {
      pixel(ctx,HOT.w,target.x-6,target.y-3,13,4);
      emberWing(ctx,target.x-dir*7,target.y-6,dir,1.05);
    }
  } else if(hit>=0) scatter(ctx,travel(source,target,.53),hit,dir,28);
}

const CORE = 7;
function drawCoreburst(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean, dir: number) {
  const hit=frame-CORE;
  if (hit<0) {
    if(layer==='front') {
      const size=[.68,.88,1.02,1.19,1.33,1.52,1.77][frame];
      coal(ctx,source.x,source.y-2,dir,size);
      if(frame>=3) {
        slab(ctx,source.x,source.y+13,dir,.55+frame*.118);
        emberWing(ctx,source.x-dir*11,source.y+6,-dir,.56+frame*.1);
      }
    }
    return;
  }
  if(layer==='front'&&hit<=5){
    ctx.save();
    ctx.globalAlpha *= FALL[hit];
    plume(ctx,source.x,source.y-hit*3,dir,[1.75,2.25,2.18,1.95,1.57,1.16][hit]);
    ctx.restore();
  }
  if(!missed) fireImpact(ctx,layer,target,hit,dir,1.67);
}

const RAM = 5;
const RAM_STEPS = [0,-.05,-.09,.17,.65,1,.88,.58,.33,.13,0];
function drawRecklessram(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean, dir: number) {
  const hit=frame-RAM;
  if(layer==='back'&&frame>=2&&frame<=7){
    ctx.globalAlpha *= frame<=5?.71:.4;
    dust(ctx,source.x-dir*(17+Math.min(frame,5)*2),source.y+10,dir,.8+frame*.11);
    dust(ctx,source.x-dir*34,source.y+6,-dir,.56+frame*.05);
  } else if(layer==='front'&&hit<0){
    dust(ctx,source.x-dir*6,source.y+12,dir,.54+frame*.07);
  } else if(!missed&&hit>=0){
    if(layer==='front'&&hit<=4) {
      ctx.globalAlpha *= FALL[hit];
      shock(ctx,target.x+dir*hit*4,target.y,dir,1.25+Math.min(hit,2)*.2);
      dust(ctx,target.x+dir*(9+hit*3),target.y+12,dir,1.07+hit*.13);
      if(hit===0) pixel(ctx,ASH.w,target.x-4,target.y-1,9,4);
    } else if(layer==='particles') scatter(ctx,target,hit,dir,16,ASH);
  }
}

export const VOLCANIC_FX: Partial<Record<string,AnimatedFx>> = {
  blaze: {frames: 16, frameMs: 55, hitFrame: BLAZE, socket: 'mouth', draw: (c, layer, frame, source, target, missed) => drawBlaze(c, layer, frame, source, target, missed)},
  everblaze: {frames: 16, frameMs: 55, hitFrame: BLAZE, socket: 'mouth', draw: (c, layer, frame, source, target, missed) => drawBlaze(c, layer, frame, source, target, missed, 0, everFire)},
  flareblitz: {frames: 14, frameMs: 54, hitFrame: BLITZ, socket: 'body', draw: drawFlareblitz, dash: (frame,miss) => dashProgress(BLITZ_STEPS,frame,miss)},
  lavafloor: {frames: 16, frameMs: 58, hitFrame: FLOOR, socket: 'ground', targetSocket: 'ground', draw: drawLavafloor},
  coreburst: {frames: 17, frameMs: 58, hitFrame: CORE, socket: 'core', draw: drawCoreburst},
  recklessram: {frames: 13, frameMs: 54, hitFrame: RAM, socket: 'body', draw: drawRecklessram, dash: (frame,miss) => dashProgress(RAM_STEPS,frame,miss)},
};
