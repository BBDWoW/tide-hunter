// 蒼龍的潮水、護盾的晶面和近身裂痕分別使用不同輪廓。
import { dashProgress, facetTile, pixel, travel, type AnimatedFx, type FxPoint } from './skill-fx-helpers';

const TIDE = ['#253c69','#426eb3','#64a8d4','#a4eae9','#effff6'];
const MINT = ['#2a4b69','#518f9f','#78c6bd','#baf5d0','#fbffdf'];
const SILVER = ['#3d4274','#6f7cae','#a5a2d6','#c9deef','#faf5ff'];
const GOLD = ['#583b56','#955b70','#c68177','#f3bc90','#fff0c8'];
const VENOM = ['#382c55','#674b87','#a26bb0','#e0a8d3','#f9e5da'];
const RAYS = [[-1,-.33],[-.69,-.8],[-.16,-1],[.51,-.84],[.91,-.47],[1,.08],[.68,.49],[-.55,.47]] as const;
type Draw = AnimatedFx['draw'];
type Stamp = ReturnType<typeof facetTile>;

function crystal(colors: string[]) {
  const [dark,side,middle,edge,light] = colors;
  return facetTile(13, 18, [
    [dark,[[0,8],[5,0],[10,2],[13,8],[10,13],[7,18],[2,15]]],
    [side,[[1,8],[5,2],[10,3],[12,8],[9,12],[7,16],[3,14]]],
    [middle,[[2,8],[5,2],[9,4],[11,8],[8,10],[7,15],[4,13]]],
    [edge,[[3,7],[5,3],[8,5],[7,9],[5,12],[4,9]]],
    [light,[[4,7],[5,4],[7,6],[6,9]]],
  ]);
}
const sprayDrop = crystal(TIDE), seaPearl = crystal(MINT), iceChip = crystal(SILVER), sunPearl = crystal(GOLD);
const tidecrest = facetTile(59, 32, [
  [TIDE[0],[[0,31],[8,26],[17,24],[24,15],[29,6],[37,2],[47,0],[59,4],[57,10],[48,11],[43,16],[46,21],[50,23],[48,28],[39,32],[26,30],[16,32]]],
  [TIDE[1],[[2,30],[12,27],[22,22],[26,17],[31,7],[38,3],[47,1],[57,5],[55,9],[47,9],[41,15],[42,20],[48,24],[47,27],[37,30],[25,28],[14,31]]],
  [TIDE[2],[[7,30],[18,25],[25,20],[33,7],[40,4],[49,3],[55,6],[50,7],[43,8],[38,12],[36,19],[31,22],[29,27],[22,27],[15,30]]],
  [TIDE[3],[[17,26],[24,20],[30,13],[35,7],[43,4],[50,4],[54,6],[47,6],[41,8],[36,13],[34,18],[30,21],[26,25]]],
  [TIDE[4],[[28,18],[35,8],[43,5],[51,5],[44,7],[39,9],[35,13]]],
  [TIDE[3],[[36,24],[40,22],[45,23],[48,25],[44,27],[39,26]]],
]);
const plume = facetTile(39, 23, [
  [MINT[0],[[0,17],[4,12],[9,11],[12,6],[16,4],[25,5],[28,0],[34,2],[36,5],[39,8],[34,13],[31,13],[27,18],[23,22],[16,20],[11,23],[4,21]]],
  [MINT[1],[[2,17],[7,13],[11,13],[14,8],[18,6],[25,7],[29,2],[34,3],[37,7],[34,11],[28,12],[26,18],[22,20],[15,18],[11,21],[5,20]]],
  [MINT[2],[[3,17],[11,15],[16,9],[22,8],[27,9],[31,3],[36,6],[33,10],[27,11],[22,11],[19,15],[13,16],[9,19]]],
  [MINT[3],[[11,15],[17,8],[24,8],[29,7],[32,4],[35,6],[30,8],[24,10],[18,10],[15,14]]],
  [MINT[4],[[15,12],[18,9],[24,9],[21,10],[18,11]]],
]);
const pulse = facetTile(45, 31, [
  [GOLD[0],[[0,15],[8,10],[15,10],[20,4],[31,0],[38,4],[45,11],[44,20],[36,26],[25,31],[22,26],[13,24],[7,23]]],
  [GOLD[1],[[2,15],[9,11],[16,11],[21,6],[31,1],[38,5],[43,11],[42,19],[35,25],[26,29],[23,25],[14,23],[8,22]]],
  [GOLD[2],[[4,15],[11,12],[17,12],[22,7],[31,2],[38,6],[41,11],[40,18],[34,23],[25,27],[24,23],[30,21],[33,17],[33,11],[30,8],[25,8],[20,13],[15,16],[8,18]]],
  [GOLD[3],[[14,13],[21,8],[31,3],[37,7],[40,11],[38,15],[37,11],[33,7],[28,6],[24,8],[20,12]]],
  [GOLD[4],[[22,9],[28,5],[32,5],[35,7],[31,6],[27,7],[24,9]]],
]);
const wing = facetTile(39, 41, [
  [SILVER[0],[[0,39],[3,27],[10,18],[15,12],[21,9],[30,1],[39,0],[36,8],[38,13],[31,19],[36,19],[31,26],[26,27],[26,32],[19,36],[11,39],[5,41]]],
  [SILVER[1],[[2,38],[5,27],[11,19],[16,13],[22,10],[31,2],[37,1],[34,8],[36,13],[29,20],[34,20],[30,25],[24,27],[24,32],[18,35],[10,38],[5,40]]],
  [TIDE[2],[[4,37],[7,27],[15,19],[23,13],[32,4],[37,1],[33,8],[30,11],[34,12],[28,17],[25,20],[31,21],[26,25],[21,26],[20,31],[14,35]]],
  [MINT[2],[[6,36],[11,26],[19,18],[26,14],[23,18],[27,17],[23,22],[17,26],[17,30],[13,33]]],
  [MINT[3],[[6,36],[11,28],[17,22],[20,20],[18,24],[12,29],[11,32]]],
  [SILVER[4],[[19,16],[26,10],[32,5],[35,2],[33,7],[29,10],[24,13]]],
]);
const mirror = facetTile(20, 27, [
  [SILVER[0],[[0,8],[12,0],[20,4],[20,19],[8,27],[0,23]]],
  [SILVER[1],[[1,8],[12,1],[19,5],[19,18],[8,26],[1,22]]],
  [SILVER[2],[[3,9],[12,3],[17,6],[17,18],[8,24],[3,21]]],
  [SILVER[3],[[3,10],[11,4],[16,5],[17,9],[10,11],[4,17]]],
  [SILVER[4],[[4,11],[11,5],[14,6],[10,9],[5,12]]],
  [SILVER[3],[[9,19],[13,15],[17,14],[17,17],[10,22]]],
]);
const slash = facetTile(45, 29, [
  [GOLD[0],[[0,29],[7,20],[15,14],[26,9],[36,2],[45,0],[42,8],[35,16],[28,19],[22,19],[17,24],[8,25]]],
  [GOLD[1],[[3,26],[9,20],[17,14],[27,10],[37,3],[43,1],[40,8],[34,15],[27,18],[21,18],[16,23],[8,24]]],
  [GOLD[2],[[7,23],[13,17],[25,12],[34,6],[42,2],[38,8],[33,12],[26,15],[22,16],[17,20]]],
  [GOLD[4],[[18,17],[25,12],[34,7],[41,3],[36,8],[30,11],[25,14]]],
]);
const quill = facetTile(36, 22, [
  [VENOM[0],[[0,20],[8,12],[15,10],[20,3],[24,6],[36,0],[33,10],[31,13],[34,16],[26,16],[20,21],[14,18],[7,22]]],
  [VENOM[1],[[3,19],[10,13],[17,11],[21,5],[24,8],[34,2],[31,10],[28,13],[31,15],[24,15],[20,19],[14,17],[8,20]]],
  [VENOM[2],[[6,18],[14,13],[19,11],[23,9],[33,3],[30,9],[26,12],[22,12],[18,17],[14,16],[10,19]]],
  [VENOM[3],[[16,14],[22,10],[32,4],[29,8],[25,10],[21,14]]],
  [VENOM[4],[[24,9],[31,5],[29,7],[25,9]]],
]);

function fragments(ctx: CanvasRenderingContext2D, stamp: Stamp, point: FxPoint, age: number, radius: number) {
  ctx.globalAlpha *= Math.max(0,1-age/9);
  for(const [i,[x,y]] of RAYS.entries()) {
    stamp(ctx, point.x + x*(radius+age*5), point.y + y*(radius*.65+age*3)+age*age*.31, x<0?-1:1, .31+i%3*.10);
  }
}
function returnPearls(ctx: CanvasRenderingContext2D, stamp: Stamp, source: FxPoint, target: FxPoint, age: number, dir: number, foreground: boolean) {
  for(let i=foreground?0:1;i<6;i+=2) {
    const progress=(age-i*.53)/6.2;
    if(progress<0||progress>1.12)continue;
    const point=travel(target,source,Math.min(1,progress),7+i*4);
    stamp(ctx,point.x,point.y,-dir,.43+i%3*.1);
  }
}

const TIDAL = 7;
const drawAzuretide: Draw = (ctx,layer,frame,source,target,missed,dir) => {
  const age=frame-TIDAL;
  if(layer==='front'&&(age<0||(missed&&age<2))) {
    const p=[0,.055,.151,.295,.464,.638,.833,1,1.15][frame];
    if(age>=0)ctx.globalAlpha *= .71-age*.32;
    const point=travel(source,target,p,7);
    tidecrest(ctx,point.x,point.y+2,dir,.51+frame*.09);
    if(frame>=3)tidecrest(ctx,point.x-dir*21,point.y+9,dir,.71);
  } else if(age>=0&&!missed) {
    if(layer!=='back')returnPearls(ctx,sprayDrop,source,target,age,dir,layer==='front');
    if(layer!=='particles'&&age<=5) {
      const back=layer==='back';
      ctx.globalAlpha *= (back?.68:1)*(1-age*.158);
      tidecrest(ctx,target.x+dir*((back?-12:3)+age*5),target.y+(back?-10:5)-age*2,dir,(back?1.23:1.57)+age*.075);
    }
  }
};

const BREATH = 6;
const drawBreath: Draw = (ctx,layer,frame,source,target,missed,dir) => {
  const age=frame-BREATH;
  if(layer==='front'&&(age<0||(missed&&age<=1))) {
    if(age>=0)ctx.globalAlpha *= .68-age*.31;
    const p=[0,.09,.235,.429,.615,.818,1,1.15][frame];
    for(let i=Math.min(3,frame);i>=0;i--) {
      const point=travel(source,target,Math.max(0,p-i*.13));
      plume(ctx,point.x,point.y+((i%2)*2-1)*(2+i*2),i%2?-dir:dir,.62+frame*.11-i*.095);
    }
  } else if(age>=0&&!missed) {
    if(layer!=='back')returnPearls(ctx,seaPearl,source,target,age,dir,layer==='front');
    if(layer!=='particles'&&age<=5) {
      const back=layer==='back';
      ctx.globalAlpha *= (back?.74:1)*(1-age*.158);
      plume(ctx,target.x+dir*(back?8+age*2:age*4),target.y+(back?-9:4)-age*3,dir,1.36+age*.15);
      if(!back&&age<=2)plume(ctx,target.x-dir*11,target.y+7,-dir,.79);
    }
  }
};

const PULSE = 6;
const drawDragonpulse: Draw = (ctx,layer,frame,source,target,missed,dir) => {
  const age=frame-PULSE;
  if(layer==='front'&&(age<0||(missed&&age<2))) {
    if(age>=0)ctx.globalAlpha *= .66-age*.26;
    const p=[0,.09,.265,.447,.634,.827,1,1.16][frame];
    const point=travel(source,target,p,4);
    if(frame>=3)pulse(ctx,point.x-dir*17,point.y+3,dir,.57+frame*.076);
    pulse(ctx,point.x,point.y,dir,.52+frame*.103);
  } else if(age>=0&&!missed) {
    if(layer==='front'&&age<=5) {
      ctx.globalAlpha *= 1-age*.16;
      pulse(ctx,target.x+dir*(5+age*7),target.y-age*1.8,dir,1.47+age*.14);
      if(age===0)pixel(ctx,GOLD[4],target.x-3,target.y-1,8,3);
    } else if(layer==='particles')fragments(ctx,sunPearl,target,age,17);
  }
};

const WING = 6;
const drawWings: Draw = (ctx,layer,frame,center,_target,_missed,dir) => {
  const age=frame-WING;
  if(age>2)ctx.globalAlpha *= 1-(age-2)*.137;
  if(layer==='particles') {
    if(age>=0)fragments(ctx,iceChip,center,age,18);
    return;
  }
  const back=layer==='back', reach=[4,7,11,15,20,24,27,29,27,26,25,24,23,22,20,18][frame];
  ctx.globalAlpha *= back?.75:1;
  wing(ctx,center.x+(back?-dir:dir)*reach,center.y-8-Math.min(frame,7)*1.3,back?-dir:dir,.48+Math.min(frame,7)*.128);
  if(frame>=3)wing(ctx,center.x+(back?-dir:dir)*(reach-7),center.y+6,back?-dir:dir,.40+Math.min(frame,7)*.07);
  if(!back&&age>=0&&age<=2)mirror(ctx,center.x,center.y-2,dir,.57+age*.06);
};

const COUNTER = 5;
const drawCounterscale: Draw = (ctx,layer,frame,center,_target,_missed,dir) => {
  const age=frame-COUNTER;
  if(age>1)ctx.globalAlpha *= 1-(age-1)*.14;
  if(layer==='particles') {
    if(age>=0)fragments(ctx,iceChip,{x:center.x+dir*13,y:center.y},age,15);
    return;
  }
  const back=layer==='back';
  ctx.globalAlpha *= back?.68:1;
  const size=.53+Math.min(frame,6)*.132;
  mirror(ctx,center.x+dir*(back?-10:16),center.y+(back?-10:4),dir,size);
  if(!back&&frame>=2)mirror(ctx,center.x+dir*26,center.y-9,-dir,size*.68);
  if(!back&&age===0)pixel(ctx,SILVER[4],center.x+dir*15-3,center.y-6,7,3);
};
const drawMirrorRebound: Draw = (ctx,layer,frame,center,_target,_missed,dir) => {
  if(layer==='front') {
    ctx.globalAlpha *= 1-frame/9;
    mirror(ctx,center.x,center.y-frame*2,-dir,1.38+frame*.087);
    mirror(ctx,center.x+dir*(15+frame*4),center.y+7,dir,.75-frame*.04);
  } else if(layer==='particles')fragments(ctx,iceChip,center,frame,13);
};

const CLAW = 5, STING = 5;
const CLAW_STEPS = [0,-.055,.052,.27,.64,1,.87,.62,.34,.12,0];
const STING_STEPS = [0,-.04,.05,.23,.52,1,.88,.71,.46,.27,.1,0];
const drawRendclaw: Draw = (ctx,layer,frame,source,target,missed,dir) => {
  const age=frame-CLAW;
  if(layer==='front'&&age>=-2&&age<=4) {
    const point=age<0||missed?{x:source.x+dir*11,y:source.y-2}:target;
    ctx.globalAlpha *= (1-Math.max(0,age)*.195)*(missed?.66:1);
    for(let i=0;i<(age<0?1:3);i++)slash(ctx,point.x+dir*(age*4+i*6),point.y+(i-1)*7-age*2,dir,.74+Math.min(frame,5)*.076-i*.09);
  } else if(layer==='particles'&&age>=0&&!missed)fragments(ctx,sunPearl,target,age,12);
};
const drawVenomstrike: Draw = (ctx,layer,frame,source,target,missed,dir) => {
  const age=frame-STING;
  if(layer==='back'&&age<1)quill(ctx,source.x-dir*8,source.y+9,-dir,.58+frame*.08);
  if(layer==='front'&&age>=-2&&age<=5) {
    const point=age<0||missed?{x:source.x+dir*12,y:source.y}:target;
    ctx.globalAlpha *= (age<0?.79:1-age*.154)*(missed?.62:1);
    quill(ctx,point.x+dir*Math.max(0,age)*2,point.y-age*2,dir,age<0?.92:1.29+age*.10);
    if(age>=0&&!missed)quill(ctx,point.x-dir*11,point.y+9-age*2,-dir,.74);
  } else if(layer==='particles'&&age>=0&&!missed)fragments(ctx,quill,target,age,13);
};

const PURE = 6;
const drawPurify: Draw = (ctx,layer,frame,center,_target,_missed,dir) => {
  const age=frame-PURE;
  if(age>1)ctx.globalAlpha *= 1-(age-1)*.116;
  if(layer==='particles') {
    if(age>=0)fragments(ctx,seaPearl,center,age,17);
    return;
  }
  const back=layer==='back';
  ctx.globalAlpha *= back?.71:1;
  const radius=frame<6?23-frame*2.6:8+age*3.2;
  for(let i=0;i<4;i++){
    const phase=i*Math.PI*.5+frame*.44+(back?Math.PI*.25:0);
    const x=center.x+Math.cos(phase)*radius, y=center.y+Math.sin(phase)*radius*.69-Math.max(0,age)*2;
    seaPearl(ctx,x,y,dir,.52+i*.105);
  }
  if(!back&&age>=0&&age<=4)seaPearl(ctx,center.x,center.y-3-age*4,dir,1.29+age*.085);
};

export const LEGEND_FX: Partial<Record<string,AnimatedFx>> = {
  azuretide:{frames:17,frameMs:57,hitFrame:TIDAL,socket:'mouth',draw:drawAzuretide},
  seagodbreath:{frames:16,frameMs:54,hitFrame:BREATH,socket:'mouth',draw:drawBreath},
  dragonpulse:{frames:15,frameMs:55,hitFrame:PULSE,socket:'mouth',draw:drawDragonpulse},
  aurorawing:{frames:16,frameMs:57,hitFrame:WING,socket:'body',draw:drawWings,self:true},
  counterscale:{frames:14,frameMs:55,hitFrame:COUNTER,socket:'body',draw:drawCounterscale,self:true},
  counterscale_rebound:{frames:8,frameMs:43,hitFrame:0,socket:'body',draw:drawMirrorRebound,self:true},
  rendclaw:{frames:13,frameMs:53,hitFrame:CLAW,socket:'claw',draw:drawRendclaw,dash:(f,miss)=>dashProgress(CLAW_STEPS,f,miss)},
  purify:{frames:16,frameMs:55,hitFrame:PURE,socket:'body',draw:drawPurify,self:true},
  venomstrike:{frames:14,frameMs:54,hitFrame:STING,socket:'crown',draw:drawVenomstrike,dash:(f,miss)=>dashProgress(STING_STEPS,f,miss)},
};
