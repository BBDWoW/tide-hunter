// 電技保留明確的放電方向，個別使用落雷、接點、吸回能量和雷雲。
import { direction, pixel, tile, travel, type AnimatedFx, type FxLayer, type FxPoint } from './skill-fx-helpers';

const SPARK = { d: '#514582', m: '#8676bd', g: '#e9bb64', l: '#ffe4a0', w: '#fffddc' };
const cell = tile([
  '....dddd....','...dmggmd...','..dmglwgmd..','.dmglwwlgmd.',
  'dmglwwwlgdmd','dmglwwlgdmmd','dmgggldmmd..','.ddmmmmmdd..','...dddddd...',
], SPARK);
const fork = tile([
  '.........dd.........','....d...dgd....d....','....dg.ddgld..dgd...',
  '.....dlddlwdddlgd...','..d...dlwwwwdlgd....','..dgdddlwwwlgd..d..',
  '...dglwwwwwwldddgdd','....dddlwwwwlgdd...','..ddddglwdglgd.....',
  '.dggllddd.dld......','..ddd......dd.......',
], SPARK);
const flare = tile([
  '..........dd..........','..........dw..........','.........dwwd.........',
  '.....dd..dwwd..dd.....','......dddlwwlddd......','..dddddlwwwwwwlddddd..',
  'ddlwwwwwwwwwwwwwwwldd','..dddddlwwwwwwlddddd..','......dddlwwlddd......',
  '.....dd..dwwd..dd.....','.........dwwd.........','..........dd..........',
], SPARK);
const cloud = tile([
  '.........ddddd.................','.......ddmmmmddd...............',
  '.....ddmmmmmggmdd.....ddd......','....dmmggmggggmdd...ddmmgdd....',
  '..ddmmggggggggmmddddmgggmdd...','.dmmgggggmmgggdddmgggmmggmdd..',
  'dmmggmggmmmmmmmdmmggmmgmggmdd.','dmmmmmmmmddddmdmmmmmmddmmmmmd.',
  '.dddddddmmmmmdddmmmddmmmmmdd..','....ddddddddddddddddddddd.....',
], { ...SPARK, m: '#7776a5', g: '#a29fbb' });
const fallingBolt = tile([
  '.......................ddglwwlggddd....',
  '......................ddglwwlggddd.....',
  '....................dddgllwwlggddd.....',
  '...................dddgglwwlggddd......',
  '..................dddmglwwwlggdd.......',
  '................ddddmglwwwlggddd.......',
  '...............ddddmgllwwwlgddd........',
  '..............ddddmgllwwwlggdd.........',
  '..............dddmgllwwwwggdd..........',
  '.............ddddgglwwwwlgmdd..........',
  '............ddddmgllwwwwggdd...........',
  '...........ddddmgllwwwwlgmd............',
  '...........dddmgllwwwwwggddddddddd.....',
  '..........dddmggggglwwggmmmmmmmmmd.....',
  '.........ddddddmggllwwgmdmmggggggdd....',
  '.............ddmgglwwggddmmmgggggmd....',
  '............ddmggllwwgmdddmmmmggggdd...',
  '............ddmgglwwggddddddddmgggmd...',
  '...........ddmggllwlggggggggmddmgggdd..',
  '...........ddmgglwwggggggggmddddmmgmd..',
  '..........ddmggllwlllllllggmddddddmgdd.',
  '.........dddmgglwwwwwwwlggmddd..ddddmd.',
  '........dddmggllwwwwwwllgmdddd.....dddd',
  '.......ddddmgglwwwwwwwlgmmddd.........d',
  '.......dddmggllwwwwwwlggmdddd..........',
  '......dddmggglwllllwwlgmddd............',
  '.....dmmmggglgggggwwlgmmdd.............',
  '....ddmgggggggggggwwlgmd...............',
  '....dmggggmmmmmmmlwlgmd................',
  '.....gggdddddddmmwwlgdd................',
  '....mgggdddddddmgwlgmd.................',
  '....mgggd.....dmgllgdd.................',
  '....gggmd.....dmllgdd..................',
  '...dgggmd....dmmllgdd..................',
  '...dgggmdd...dmmlldd...................',
  '..ddggmddd...dmglgdd...................',
  '..dggmddd....dmllgd....................',
  '.ddgmdd.....ddmlgdd....................',
  '.dmmdd......ddmlgd.....................',
  '.dmdd.......ddmgdd.....................',
  '.ddd........ddggd......................',
  'dd..........dmgdd......................',
  'd...........dmgd.......................',
  '............dmdd.......................',
  '............dmd........................',
  '............ddd........................',
  '............dd.........................',
  '............dd.........................',
  '............d..........................',
  '............d..........................',
], SPARK);
const contactBolt = tile([
  '.....................d..', '...................dmd..', '.........d.......dmgd...',
  '........ddmddddddmgmd...', '........dmmgmmmmmggd....', '.......ddmglllllggmd....',
  '......ddmllwwwwwlllggmdd', 'ddmggggllwwwwwwlggmmdd..', '....dddddmlmmmmgmmddd...',
  '........dggdddddddd.....', '........mgd.............', '.......dm...............',
  '.......d................',
], SPARK);

const RAYS = [[-.9,-.5],[-.5,-1],[-.17,-1.24],[.32,-1.18],[.82,-.81],[1.11,-.28],[.67,.38],[-.7,.28]] as const;
function glints(ctx: CanvasRenderingContext2D, p: FxPoint, hit: number, dir: number, radius: number) {
  ctx.globalAlpha *= 1-hit/10;
  for(const [i,[x,y]] of RAYS.entries()){
    const px=p.x+dir*x*(radius+hit*3.7), py=p.y+y*(radius+hit*2.3);
    if(i%3===0) fork(ctx,px,py,dir,.29+i*.016);
    else pixel(ctx,i%2?SPARK.l:SPARK.m,px,py,2);
  }
}

const THUNDER = 6;
function drawThunder(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean, dir: number) {
  const hit = frame - THUNDER;
  if (layer === 'back' && hit <= 4) {
    const center = travel(source, target, .44 + Math.min(6, frame) * .09);
    ctx.globalAlpha *= hit < 0 ? .5 + frame * .05 : [.77, .68, .52, .36, .18][hit];
    cloud(ctx, center.x + dir * 12, center.y - 47, dir, 1.03 + Math.min(frame, 7) * .11);
  } else if (layer === 'front') {
    if (frame <= 2) cell(ctx, source.x, source.y, dir, .8 + frame * .18);
    if (frame >= 4 && hit <= 1) {
      // 固定的分岔與稜面從雲底向下露出，命中後裂成短小的電片。
      const height = [20, 36, 51, 51][frame - 4];
      ctx.save();
      ctx.beginPath();
      ctx.rect(target.x - 34, target.y - 49, 68, height);
      ctx.clip();
      if (hit === 1) ctx.globalAlpha *= .84;
      fallingBolt(ctx, target.x + dir * 7, target.y - 24, dir);
      ctx.restore();
    }
    if (hit >= 0 && hit <= 4 && !missed) {
      ctx.globalAlpha *= [1, .93, .72, .46, .23][hit];
      contactBolt(ctx, target.x - dir * (5 + hit * 4), target.y + 2, -dir, .84 + hit * .08);
      fork(ctx, target.x + dir * (4 + hit * 2), target.y - 4, dir, 1.33 - hit * .15);
      if (hit === 0) pixel(ctx, SPARK.w, target.x - 3, target.y - 1, 8, 5);
    }
  } else if (layer === 'particles' && hit >= 0 && !missed) glints(ctx, target, hit, dir, 16);
}

const CONDUCT = 5;
function drawConduct(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean) {
  const hit=frame-CONDUCT, dir=direction(source,target);
  if(layer==='front'&&(hit<0||(missed&&hit<2))){
    const lead=[0,.1,.29,.52,.78,1,1.14][frame];
    if(hit>=0) ctx.globalAlpha *= hit?.37:.72;
    for(let i=0;i<Math.min(4,frame+1);i++){
      const point=travel(source,target,Math.max(0,lead-i*.14));
      cell(ctx,point.x,point.y+i%2*3,dir,1.02-i*.15);
      if(i===0&&frame>=2) fork(ctx,point.x+dir*4,point.y-3,dir,.53);
    }
  } else if(hit>=0&&!missed){
    if(layer==='front'&&hit<=4){
      ctx.globalAlpha *= [1,.9,.71,.49,.24][hit];
      fork(ctx,target.x,target.y,dir,1.24+hit*.07);
      const near={x:target.x-dir*(7+hit*3),y:target.y+8};
      const far={x:target.x+dir*(5+hit*4),y:target.y-8};
      contactBolt(ctx,near.x,near.y,-dir,.66+hit*.06);
      contactBolt(ctx,far.x,far.y,dir,.81+hit*.06);
      if(hit===0) pixel(ctx,SPARK.w,target.x-2,target.y,6,4);
    } else if(layer==='particles') glints(ctx,target,hit,dir,13);
  }
}

const DRAIN=6;
function drawEnergydrain(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean) {
  const hit=frame-DRAIN, dir=direction(source,target);
  if(layer==='front'&&(hit<0||(missed&&hit<2))){
    const lead=[0,.1,.22,.38,.58,.8,1,1.14][frame];
    if(hit>=0) ctx.globalAlpha *= hit?.36:.68;
    for(let i=0;i<(frame<2?1:3);i++){
      const q=travel(source,target,Math.max(0,lead-i*.11),i%2?5:-5);
      fork(ctx,q.x,q.y+i*5-5,dir,.54+frame*.065-i*.07);
    }
  } else if(hit>=0&&!missed){
    if(layer==='front'){
      if(hit<=3) {
        ctx.save();
        ctx.globalAlpha *= [1,.94,.65,.38][hit];
        fork(ctx,target.x,target.y,dir,1.35+hit*.14);
        if(hit===0) pixel(ctx,SPARK.w,target.x-2,target.y-2,5,5);
        ctx.restore();
      }
      for(let i=0;i<3;i++){
        const age=hit-i*.8;
        if(age<0||age>6.5) continue;
        const progress=Math.min(1,age/5.2);
        const q=travel({x:target.x,y:target.y-5},{x:source.x,y:source.y+1},progress,5+i*4);
        ctx.save();
        if(age>5.2) ctx.globalAlpha *= 1-(age-5.2)/1.3;
        cell(ctx,q.x,q.y,-dir,.68+i*.08);
        ctx.restore();
      }
    } else if(layer==='particles'&&hit<=4) glints(ctx,target,hit,dir,9);
  }
}

const FLASH=5;
function drawFlash(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean, dir: number) {
  const hit=frame-FLASH;
  if(layer==='front'&&hit<0){
    const point=travel(source,target,[0,.09,.26,.49,.75][frame]);
    cell(ctx,point.x,point.y,dir,.73+frame*.128);
    if(frame>=2) flare(ctx,point.x-dir*6,point.y+1,dir,.45+frame*.065);
  } else if(hit>=0&&!missed) {
    if(layer==='front'&&hit<=4){
      ctx.globalAlpha *= [1,.9,.69,.5,.24][hit];
      flare(ctx,target.x,target.y-5,dir,1.18+hit*.15);
      if(hit===0) pixel(ctx,SPARK.w,target.x-4,target.y-6,9,3);
    } else if(layer==='particles') glints(ctx,target,hit,dir,15);
  }
}

const STORM=7;
function drawThunderstorm(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, _miss: boolean, dir: number) {
  const hit=frame-STORM, center=travel(source,target,.5);
  if(layer==='back'){
    ctx.globalAlpha *= hit<0?.37+frame*.07:[.92,.86,.76,.62,.49,.37,.26,.18,.08][hit];
    for(let i=0;i<3;i++){
      const q=travel(source,target,.13+i*.37);
      cloud(ctx,q.x,q.y-48+i%2*5,i%2?dir:-dir,.84+Math.min(frame,8)*.12);
    }
  } else if(layer==='front'){
    ctx.globalAlpha *= hit<0?.55+frame*.05:Math.max(.17,1-hit*.103);
    for(let i=0;i<3;i++){
      const q=travel(source,target,.19+i*.34);
      if(frame>=i*2) fork(ctx,q.x,q.y-37+(frame%3)*2,dir,.49+Math.min(frame,7)*.1);
    }
    if(hit===0) pixel(ctx,SPARK.w,center.x-5,center.y-35,11,3);
  } else if(hit>=0) glints(ctx,{x:center.x,y:center.y-39},hit,dir,25);
}

export const CURRENT_FX: Partial<Record<string,AnimatedFx>> = {
  thunder: {frames: 15, frameMs: 55, hitFrame: THUNDER, socket: 'crown', draw: drawThunder},
  conduct: {frames: 13, frameMs: 52, hitFrame: CONDUCT, socket: 'core', draw: drawConduct},
  energydrain: {frames: 15, frameMs: 56, hitFrame: DRAIN, socket: 'core', draw: drawEnergydrain},
  flash: {frames: 13, frameMs: 54, hitFrame: FLASH, socket: 'crown', draw: drawFlash},
  thunderstorm: {frames: 16, frameMs: 58, hitFrame: STORM, socket: 'ground', targetSocket: 'ground', draw: drawThunderstorm},
};
