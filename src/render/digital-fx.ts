// 數碼招式使用有厚度的方塊、格柵和像素故障，跟電系的放電區分。
import { direction, pixel, tile, travel, type AnimatedFx, type FxLayer, type FxPoint } from './skill-fx-helpers';

const DATA = { d: '#25294f', p: '#6253a0', m: '#7466d3', c: '#59b9d4', g: '#b0f7e2', w: '#f3ffe7' };
const ERROR = { ...DATA, m: '#a76ac8', c: '#6e9dde', g: '#f2a4e2', w: '#fff0ee' };
const WALL = { d: '#533149', p: '#955145', m: '#c96845', c: '#e58250', g: '#fbc987', w: '#fff3c9' };
const packet = tile([
  '..ddddddddddd.....','..dgggggggggdd....','dddgwwgwgwggcddd..',
  'dgggwwgggwggccpd..','dmmgcggwwgcccpmdd.','dppccgcggccccpppdd',
  'dmmcccccccccppmdd.','.ddddppppppppdd...','...ddddddddddd....',
], DATA);
const brokenPacket = tile([
  '..dddddddddd......','..dgggggmgdd.....d','dddcwwgwgmmmddddwd',
  'dccggggmggcddddd..','.....dddddd..dgdd.','..dgccgcgd....ddd.',
  '..dmmggggdd.dmd...','...dddddddd.dd....','..........dmddd...',
  '....ddd...ddddd...','....ddd...........',
], ERROR);
const panel = tile([
  '........ddddddddddddd....','......ddggggggggggggdd...',
  '....ddgwwgwwgwwgwwcgpdd..','..ddgcggggggggggggcggpdd.',
  '.dggcgggmcgcgmcgcgccgmpdd','dgggggmgccggmcgggccggpmdd',
  'dmgggccccggggccccccgmmddd','dppppmmccccccccccmmpppddd',
  '.ddddppppppppppppppdddd..','.....dddddddddddddd......',
], DATA);
const barrier = tile([
  '....dddddd.....','...dggwggdd....','..dgwwggcpdd...',
  '.dgggwwggpdd...','dgggwggggmpdd..','dgwwgggggppdd..',
  'dgggggwwgmppd..','dgwwgggggmppd..','dggggwgggmpdd..',
  'dggwgggggmppd..','dgggggwwgmppd..','dggwwwgggmpdd..',
  'dgwggggggmppd..','dgggggwwgmpdd..','dggwwggggppd...',
  '.dgggggggppd...','..ddddddddd....',
], WALL);
const floor = tile([
  '...........dddd...........','.........ddggggdd.........','.......ddgcggccggdd.......',
  '.....ddgcgggcgcggcgdd.....','...ddgcggcgggcggcggcgdd...',
  '.ddgcgggcggcggcgcgggcggdd.','ddgcgcggcgggcgggcgggcggcdd',
  '.ddmggcgcggcggcgcgcggmdd.','...ddmggggcggcggggmdd...',
  '.....ddmggcggcggmdd.....','.......ddmggggmdd.......','.........dddddd.........',
], DATA);
const BITS = [[-.89,-.48],[-.55,-1.04],[-.13,-1.17],[.41,-1.03],[.88,-.67],[1.14,-.22],[.8,.38],[-.69,.32]] as const;
function fragments(ctx: CanvasRenderingContext2D, point: FxPoint, hit: number, dir: number, radius: number, colors = DATA) {
  ctx.globalAlpha *= 1-hit/9;
  for(const [i,[x,y]] of BITS.entries()){
    const px=point.x+dir*x*(radius+hit*4), py=point.y+y*(radius+hit*2.5)+hit*hit*.34;
    pixel(ctx,colors.d,px-1,py-1,4,4);
    pixel(ctx,i%3===0?colors.w:colors.c,px,py,i%2+2,i%3+1);
  }
}

const BIT = 4;
function drawBitshot(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean) {
  const hit=frame-BIT, dir=direction(source,target);
  if(layer==='front'&&(hit<0||(missed&&hit<2))){
    const lead=[0,.17,.47,.77,1,1.15][frame];
    if(hit>=0) ctx.globalAlpha *= hit?.35:.71;
    for(let i=Math.min(frame,2);i>=0;i--){
      const point=travel(source,target,Math.max(0,lead-i*.145));
      packet(ctx,point.x,point.y+(i%2?5:-3),dir,.99-i*.17);
    }
  } else if(hit>=0&&!missed){
    if(layer==='front'&&hit<=4){
      ctx.globalAlpha *= [1,.92,.72,.52,.29][hit];
      packet(ctx,target.x+dir*hit*4,target.y-3,dir,1.2-hit*.105);
      pixel(ctx,DATA.g,target.x+dir*(5+hit*5),target.y+6,7,2);
      if(hit===0) pixel(ctx,DATA.w,target.x-2,target.y,6,3);
    } else if(layer==='particles') fragments(ctx,target,hit,dir,12);
  }
}

const GLITCH = 6;
function drawGlitchwave(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean, dir: number) {
  const hit=frame-GLITCH;
  if(layer==='front'&&(hit<0||(missed&&hit<2))){
    const lead=[0,.09,.23,.42,.62,.82,1,1.13][frame];
    if(hit>=0) ctx.globalAlpha *= hit?.34:.67;
    for(let i=Math.min(2,frame);i>=0;i--){
      const q=travel(source,target,Math.max(0,lead-i*.13));
      brokenPacket(ctx,q.x+dir*(i%2?3:-2),q.y+(i%2?5:-7),i%2?-dir:dir,.75+frame*.06-i*.11);
    }
  } else if(hit>=0&&!missed){
    if(layer==='front'&&hit<=5){
      ctx.globalAlpha *= [1,.95,.82,.68,.45,.25][hit];
      for(let i=0;i<4;i++){
        const x=target.x+dir*((hit*7+i*9)%23-11);
        brokenPacket(ctx,x,target.y-13+i*8,i%2?dir:-dir,.95+i*.068);
      }
      if(hit===0) pixel(ctx,ERROR.w,target.x-3,target.y-1,7,4);
    } else if(layer==='particles') fragments(ctx,target,hit,dir,13,ERROR);
  }
}

const DATASTORM = 7;
function drawDatastorm(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean) {
  const hit=frame-DATASTORM, dir=direction(source,target);
  if(layer==='front'&&hit<0){
    const progress=[0,.05,.15,.29,.47,.66,.83][frame];
    const front=travel(source,target,progress);
    panel(ctx,front.x,front.y-3,dir,.72+frame*.12);
    if(frame>=2) panel(ctx,front.x-dir*18,front.y+7,-dir,.56+frame*.1);
  } else if(hit>=0&&!missed){
    if((layer==='back'||layer==='front')&&hit<=5){
      const back=layer==='back';
      ctx.globalAlpha *= [1,.92,.81,.66,.47,.29][hit]*(back?.62:1);
      for(let i=0;i<(back?2:3);i++){
        const shift=(i%2?-1:1)*dir*(7+hit*4+i*5);
        panel(ctx,target.x+shift,target.y-21+i*15+(back?-3:3),i%2?dir:-dir,1.38+hit*.12-i*.14);
      }
      if(!back&&hit===0) pixel(ctx,DATA.w,target.x-5,target.y-1,11,5);
    } else if(layer==='particles') fragments(ctx,target,hit,dir,22);
  }
}

const WALL_HIT=5;
function drawFirewall(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, center: FxPoint, _target: FxPoint, _miss: boolean, dir: number) {
  const hit=frame-WALL_HIT, size=[.35,.5,.69,.88,1.02,1.23,1.3,1.27,1.25,1.22,1.14,1.07,.91][frame];
  if(hit>=2) ctx.globalAlpha *= [1,.9,.76,.58,.43,.23][hit-2];
  if(layer==='back'){
    ctx.globalAlpha *= .66;
    barrier(ctx,center.x+dir*11,center.y-8,dir,size);
  } else if(layer==='front'){
    barrier(ctx,center.x+dir*20,center.y-3,dir,size*1.23);
    if(frame>=3) barrier(ctx,center.x+dir*27,center.y+8,dir,size*.7);
    if(hit>=0&&hit<3) pixel(ctx,WALL.w,center.x+dir*16,center.y-9,5,6);
  } else if(hit>=0) fragments(ctx,{x:center.x+dir*16,y:center.y},hit,dir,14,WALL);
}

const SCAN = 6;
function drawScanlock(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, _miss: boolean, dir: number) {
  const hit=frame-SCAN;
  if(layer==='back'&&frame<4) packet(ctx,source.x,source.y,dir,.51+frame*.14);
  if(layer==='front'){
    const radius=[24,23,22,22,20,18,15,15,16,17,18,20,22,22][frame];
    ctx.globalAlpha *= frame<3?.46+frame*.13:hit<=2?1:[.86,.68,.5,.35,.23][hit-3];
    for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
      const px=target.x+x*radius, py=target.y+y*radius*.83;
      pixel(ctx,DATA.d,px+(x===1?-7:0),py,8,4);
      pixel(ctx,DATA.d,px,py+(y===1?-6:0),4,8);
      pixel(ctx,DATA.g,px+(x===1?-6:1),py+1,6,2);
      pixel(ctx,DATA.g,px+1,py+(y===1?-5:1),2,6);
    }
    if(frame>=3&&frame<=7) {
      const y=target.y-12+(frame-3)*5;
      pixel(ctx,'#b0f7e28c',target.x-radius+2,y,radius*2-4,2);
    }
    if(hit===0) pixel(ctx,DATA.w,target.x-2,target.y-2,5,5);
  } else if(layer==='particles'&&hit>=0) fragments(ctx,target,hit,dir,19);
}

const GRID = 7;
function drawDatagrid(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, _miss: boolean, dir: number) {
  const hit=frame-GRID, extent=[.1,.2,.32,.46,.6,.73,.86,1,1,1,1,1,1,1,1,1][frame];
  if(hit>=2) ctx.globalAlpha *= [1,.88,.73,.57,.41,.28,.16][hit-2];
  if(layer==='back'||layer==='front'){
    const back=layer==='back';
    for(let i=0;i<5;i++){
      const p=Math.min(1,extent*(i*.24+.04));
      const q=travel(source,target,p);
      floor(ctx,q.x,q.y+(back?-4:9)+(i%2?-2:2),dir,.51+Math.min(frame,7)*.17+(back?.13:0));
    }
    if(!back&&hit===0) pixel(ctx,DATA.w,target.x-6,target.y+3,13,3);
  } else if(hit>=0) fragments(ctx,travel(source,target,.58),hit,dir,23);
}

export const DIGITAL_FX: Partial<Record<string,AnimatedFx>> = {
  bitshot: {frames: 12, frameMs: 49, hitFrame: BIT, socket: 'mouth', draw: drawBitshot},
  glitchwave: {frames: 15, frameMs: 54, hitFrame: GLITCH, socket: 'core', draw: drawGlitchwave},
  datastorm: {frames: 16, frameMs: 57, hitFrame: DATASTORM, socket: 'core', draw: drawDatastorm},
  firewall: {frames: 13, frameMs: 56, hitFrame: WALL_HIT, socket: 'body', draw: drawFirewall, self: true},
  scanlock: {frames: 14, frameMs: 55, hitFrame: SCAN, socket: 'core', draw: drawScanlock},
  datagrid: {frames: 16, frameMs: 57, hitFrame: GRID, socket: 'ground', targetSocket: 'ground', draw: drawDatagrid},
};
