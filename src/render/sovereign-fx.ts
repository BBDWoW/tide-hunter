// 統領者以日金、月晶和潮紋區分各招。靈龜的三道卜紋沿用龜殼的青金色。
import { facetTile, pixel, travel, type AnimatedFx, type FxArena, type FxPoint } from './skill-fx-helpers';

const SUN = ['#563652','#965364','#d58966','#fbc782','#fff5bd'];
const MOON = ['#30335d','#586ba3','#81a4d8','#bcddf4','#edfaff'];
const TIDE = ['#274064','#426da2','#629dca','#94dcd9','#f2ffea'];
const ABYSS = ['#241f45','#54416e','#8c62a2','#c1a2d1','#f4d9f5'];
const JADE = ['#263e56','#4b7782','#75aaa4','#aaddc2','#f1ffdd'];
const SPREAD = [[-1,-.35],[-.72,-.8],[-.17,-1.12],[.43,-.84],[.92,-.5],[1.08,.09],[.69,.51],[-.54,.57]] as const;
type Draw = AnimatedFx['draw'];
type Stamp = ReturnType<typeof facetTile>;

const bell = facetTile(40, 38, [
  [SUN[0],[[0,33],[6,28],[10,21],[12,10],[16,7],[16,2],[23,0],[27,6],[29,8],[32,19],[34,26],[40,31],[38,36],[30,38],[10,38]]],
  [SUN[1],[[2,33],[7,29],[12,21],[13,11],[18,7],[17,3],[23,1],[26,7],[28,10],[30,20],[33,28],[38,32],[35,36],[27,37],[10,37]]],
  [SUN[2],[[7,30],[12,24],[15,13],[19,9],[25,8],[28,13],[31,24],[34,28],[29,32],[18,31]]],
  [SUN[3],[[11,29],[15,20],[16,13],[20,10],[23,9],[24,12],[21,15],[19,23],[18,28]]],
  [SUN[4],[[16,17],[17,13],[20,10],[23,10],[21,12],[19,15],[19,18]]],
  [TIDE[2],[[8,30],[15,31],[22,33],[30,33],[36,31],[34,33],[28,35],[20,35],[12,33]]],
  [TIDE[3],[[13,29],[18,30],[25,31],[31,30],[28,32],[21,32],[17,31]]],
  [SUN[1],[[18,35],[22,34],[26,35],[25,37],[21,38],[18,37]]],
]);
const ripple = facetTile(47, 24, [
  [TIDE[0],[[0,16],[7,10],[15,5],[24,1],[36,0],[44,4],[47,9],[44,15],[39,19],[30,23],[19,24],[9,22]]],
  [TIDE[1],[[3,16],[9,11],[17,6],[25,2],[36,1],[43,5],[45,9],[42,15],[37,19],[29,22],[20,23],[10,21]]],
  [TIDE[3],[[8,13],[17,7],[26,3],[36,2],[42,5],[44,9],[41,13],[37,15],[39,11],[37,8],[32,7],[25,8],[18,10]]],
  [SUN[3],[[23,5],[31,3],[36,3],[41,5],[36,5],[31,5],[27,6]]],
  [TIDE[2],[[9,19],[18,20],[28,19],[38,16],[35,19],[26,22],[16,22]]],
]);
const obelisk = facetTile(20, 39, [
  [ABYSS[0],[[0,33],[3,24],[5,8],[12,0],[18,5],[20,34],[15,39],[7,39]]],
  [ABYSS[1],[[2,33],[5,25],[7,8],[12,2],[17,6],[19,34],[14,37],[8,38]]],
  [ABYSS[2],[[5,26],[7,9],[12,3],[16,7],[15,18],[12,23],[9,31],[4,34]]],
  [ABYSS[3],[[8,10],[12,3],[15,6],[12,11],[11,17],[8,18]]],
  [ABYSS[4],[[9,11],[12,6],[14,6],[12,9],[11,12]]],
  [TIDE[1],[[17,24],[15,26],[13,30],[10,32],[7,35],[12,35],[14,32],[17,31]]],
]);
function facetOrb(colors: string[]) {
  const [d,s,m,e,l]=colors;
  return facetTile(47, 44, [
    [d,[[0,19],[5,9],[13,4],[25,0],[37,3],[44,10],[47,19],[46,28],[40,38],[32,43],[18,44],[8,40],[2,31]]],
    [s,[[2,19],[6,10],[14,5],[25,1],[36,4],[43,11],[46,19],[44,28],[39,37],[31,41],[18,42],[9,39],[4,31]]],
    [m,[[4,19],[8,11],[15,6],[25,2],[35,5],[42,11],[44,18],[41,25],[35,28],[28,29],[20,35],[14,39],[8,35],[5,29]]],
    [e,[[7,17],[11,11],[18,6],[25,3],[32,6],[37,10],[32,11],[25,11],[18,15],[15,20],[11,22]]],
    [l,[[11,14],[15,10],[23,6],[29,6],[24,8],[19,11],[16,13]]],
    [s,[[36,23],[41,21],[42,25],[39,31],[34,36],[25,39],[20,40],[27,36],[32,33]]],
    [e,[[29,35],[34,32],[38,28],[36,33],[33,36],[27,39]]],
  ]);
}
const sunOrb=facetOrb(SUN), moonOrb=facetOrb(MOON), eclipse=facetOrb(ABYSS);
const longRay = facetTile(56, 22, [
  [TIDE[0],[[0,10],[6,5],[16,7],[24,3],[35,5],[45,0],[56,3],[56,19],[45,22],[35,18],[26,19],[17,15],[7,17]]],
  [TIDE[2],[[0,10],[7,7],[19,8],[26,5],[36,7],[46,2],[56,4],[56,18],[46,20],[35,16],[26,17],[17,13],[7,15]]],
  [TIDE[3],[[1,10],[8,8],[20,9],[29,6],[37,8],[47,4],[56,5],[56,16],[46,17],[36,14],[26,14],[18,12],[7,13]]],
  [SUN[3],[[3,10],[15,10],[28,8],[39,8],[50,6],[56,6],[56,15],[47,16],[34,13],[22,12],[8,12]]],
  [SUN[4],[[10,10],[25,10],[36,9],[47,8],[56,8],[56,12],[45,13],[30,12],[19,11]]],
]);
const glaive = facetTile(65, 44, [
  [SUN[0],[[0,42],[9,32],[18,29],[22,22],[34,17],[48,7],[65,0],[62,8],[56,15],[53,24],[40,30],[31,30],[22,37],[10,44]]],
  [TIDE[1],[[3,41],[10,33],[20,30],[25,23],[35,18],[50,8],[63,2],[59,9],[54,16],[51,23],[39,29],[30,28],[21,36],[9,43]]],
  [SUN[2],[[6,41],[13,34],[22,31],[27,24],[41,16],[51,9],[62,3],[58,9],[52,15],[48,19],[40,23],[33,24],[23,33],[15,36]]],
  [SUN[3],[[16,36],[26,29],[31,23],[43,16],[54,8],[61,4],[56,10],[48,16],[39,20],[33,25],[25,30]]],
  [SUN[4],[[29,24],[41,17],[53,9],[59,5],[53,11],[47,15],[39,19],[35,22]]],
  [TIDE[3],[[25,32],[32,27],[42,27],[49,23],[53,17],[51,23],[40,29],[32,29]]],
]);
const moonSpire = facetTile(21, 35, [
  [MOON[0],[[0,25],[4,18],[6,9],[11,0],[16,2],[21,12],[18,21],[17,29],[12,35],[5,31]]],
  [MOON[1],[[2,25],[5,19],[7,9],[12,1],[16,3],[20,12],[17,21],[16,29],[12,33],[6,30]]],
  [MOON[2],[[4,25],[7,18],[9,8],[12,3],[16,5],[18,12],[15,22],[11,28],[6,29]]],
  [MOON[3],[[7,20],[10,9],[13,4],[16,6],[15,11],[11,18],[10,24],[7,27]]],
  [MOON[4],[[10,11],[13,5],[15,6],[13,9],[12,13]]],
]);
const stormWave = facetTile(64, 37, [
  [TIDE[0],[[0,33],[10,28],[18,20],[22,12],[29,6],[35,8],[42,3],[49,0],[59,2],[64,7],[61,12],[53,12],[51,16],[54,23],[62,26],[57,33],[43,36],[30,34],[15,37]]],
  [TIDE[1],[[3,33],[12,28],[20,20],[24,13],[30,7],[35,9],[42,4],[50,1],[58,3],[63,7],[60,11],[53,11],[49,16],[51,22],[59,27],[55,32],[42,35],[29,33],[15,36]]],
  [TIDE[2],[[9,32],[19,26],[25,16],[30,9],[36,10],[43,5],[50,2],[57,4],[61,7],[55,8],[49,9],[44,14],[42,20],[37,24],[31,25],[23,31]]],
  [TIDE[3],[[18,28],[26,18],[30,11],[36,11],[43,6],[50,3],[58,5],[60,7],[54,7],[47,8],[42,13],[39,18],[35,21],[29,23],[24,27]]],
  [TIDE[4],[[30,15],[33,12],[38,11],[44,6],[51,4],[57,5],[51,6],[46,8],[41,12],[35,13]]],
  [MOON[3],[[41,28],[45,23],[49,24],[54,27],[53,29],[48,30],[44,30]]],
]);
const seal = facetTile(24, 23, [
  [JADE[0],[[0,8],[5,2],[14,0],[21,4],[24,12],[21,19],[14,23],[6,21],[1,16]]],
  [JADE[1],[[2,8],[6,3],[14,1],[20,5],[23,12],[20,18],[14,22],[7,20],[3,15]]],
  [JADE[2],[[4,8],[8,4],[14,2],[19,6],[21,11],[18,17],[13,21],[8,18],[5,15]]],
  [JADE[3],[[5,9],[9,5],[12,6],[14,4],[16,8],[19,9],[19,13],[15,14],[14,17],[10,17],[8,14],[5,13]]],
  [JADE[0],[[7,10],[10,10],[11,7],[14,7],[15,10],[18,10],[18,12],[14,12],[13,16],[11,16],[10,12],[7,12]]],
  [JADE[4],[[11,10],[13,8],[14,11],[12,14],[11,13]]],
]);

function particles(ctx:CanvasRenderingContext2D, stamp:Stamp, point:FxPoint, age:number, spread:number) {
  ctx.globalAlpha *= Math.max(0,1-age/10);
  for(const [i,[x,y]] of SPREAD.entries()){
    const scale=.19+i%3*.08;
    stamp(ctx,point.x+x*(spread+age*5),point.y+y*(spread*.65+age*3)+age*age*.28,x<0?-1:1,scale);
  }
}
function stageTint(ctx:CanvasRenderingContext2D, arena:FxArena, color:string, alpha:number) {
  if(arena.reduced)return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  pixel(ctx,color,arena.x,arena.y,arena.w,arena.h);
  ctx.restore();
}

const CHOIR=7;
const drawChoir:Draw=(ctx,layer,frame,source,target,missed,dir)=>{
  const age=frame-CHOIR;
  if(layer==='back'&&age<3){
    ctx.globalAlpha *= age<0?.69+frame*.038:1-age*.26;
    bell(ctx,source.x-dir*7,source.y-14,dir,.62+Math.min(frame,8)*.105);
  }
  if(layer==='front'&&(age<0||(missed&&age<2))){
    const lead=[0,.06,.17,.33,.5,.67,.84,1,1.17][frame];
    if(age>=0)ctx.globalAlpha *= .64-age*.27;
    for(let i=Math.min(2,frame);i>=0;i--){
      const q=travel(source,target,Math.max(0,lead-i*.204));
      ripple(ctx,q.x,q.y+i*3,dir,.57+frame*.079-i*.105);
    }
  } else if(!missed&&age>=0){
    if(layer==='front'&&age<=5){
      ctx.globalAlpha *= 1-age*.162;
      for(let i=0;i<3;i++){
        ripple(ctx,target.x+dir*((i-1)*13+age*5),target.y+(i-1)*8-age*2,dir,1.32+i*.11+age*.10);
      }
    } else if(layer==='particles')particles(ctx,seal,target,age,22);
  }
};

const PALACE=9;
const drawPalace:Draw=(ctx,layer,frame,source,target,missed,dir,arena)=>{
  const age=frame-PALACE;
  if(layer==='particles'){
    if(!missed&&age>=0)particles(ctx,obelisk,target,age,26);
    return;
  }
  const back=layer==='back';
  if(back)stageTint(ctx,arena,ABYSS[0],.27*Math.sin(Math.PI*frame/20));
  if(missed&&age>2)return;
  if(age>7)return;
  ctx.globalAlpha *= (back?.77:1)*(age<0?.59+frame*.041:1-age/8);
  if(back&&frame<5){
    seal(ctx,source.x,source.y-3,dir,.62+frame*.14);
    return;
  }
  const columns=back?[[-1,-.56],[0,-.88],[1,-.53]]:[[-.83,.57],[.68,.57]];
  const radius=age<0?38-Math.max(0,frame-5)*3.7:17+age*5;
  for(const [i,[dx,dy]] of columns.entries()){
    const rise=Math.min(1,(frame-(back?4:2)+i*.53)/6);
    if(rise<=0)continue;
    const x=target.x+dx*radius,y=target.y+dy*19+(1-rise)*18-age*.3;
    obelisk(ctx,x,y,dx<0?-dir:dir,.54+rise*.63);
  }
  if(!back&&!missed&&age>=0&&age<=3)ripple(ctx,target.x,target.y+8,dir,1.26+age*.12);
};

const LENS=8;
const drawLens:Draw=(ctx,layer,frame,source,target,missed,dir)=>{
  const age=frame-LENS;
  if(layer==='back'&&age<3){
    ctx.globalAlpha *= age<0?.62+frame*.045:1-age*.24;
    sunOrb(ctx,source.x,source.y,dir,.41+Math.min(frame,9)*.092);
    return;
  }
  if(layer==='front'&&age>=-3&&age<=4){
    const lead=[.35,.62,.85,1,1,1,1,1][age+3];
    const end=travel(source,target,lead);
    const dx=end.x-source.x,dy=end.y-source.y;
    const length=Math.max(8,Math.hypot(dx,dy));
    ctx.save();
    ctx.globalAlpha *= (age<0?.63+(age+3)*.13:1-age*.19)*(missed?.73:1);
    ctx.translate(Math.round((source.x+end.x)/2),Math.round((source.y+end.y)/2));
    ctx.rotate(Math.atan2(dy,dx));
    ctx.scale(length/56,1);
    longRay(ctx,0,0,1,1);
    ctx.restore();
    if(!missed&&age>=0){
      ctx.globalAlpha *= 1-age*.18;
      ripple(ctx,target.x+dir*age*5,target.y,dir,1.21+age*.11);
    }
  } else if(layer==='front'&&age<-3) {
    sunOrb(ctx,source.x,source.y,dir,.31+frame*.072);
  } else if(layer==='particles'&&!missed&&age>=0)particles(ctx,sunOrb,target,age,16);
};

const SUN_GLAIVE=9;
const drawSunGlaive:Draw=(ctx,layer,frame,source,target,missed,dir,arena)=>{
  const age=frame-SUN_GLAIVE;
  if(layer==='particles'){
    if(!missed&&age>=0)particles(ctx,sunOrb,target,age,23);
    return;
  }
  if(layer==='back')stageTint(ctx,arena,SUN[0],.16*Math.sin(Math.PI*frame/20));
  if(age>6||(missed&&age>2))return;
  const back=layer==='back';
  const p=[0,.04,.09,.18,.3,.45,.62,.77,.90,1,1.13,1.2][Math.min(frame,11)];
  const q=travel(source,target,p,age<0?8:0);
  ctx.globalAlpha *= (back?.7:1)*(age<0?.58+frame*.047:1-age/7)*(missed?.76:1);
  if(back&&frame<7)sunOrb(ctx,source.x,source.y-15,dir,.49+frame*.108);
  else if(back&&age>=0)ripple(ctx,q.x-dir*12,q.y+9,dir,1.29+age*.13);
  else {
    glaive(ctx,q.x+dir*Math.max(0,age)*3,q.y-3,dir,age<0?.51+frame*.096:1.57+age*.11);
    if(!missed&&age>=0&&age<4)glaive(ctx,q.x-dir*9,q.y+8,dir,.91+age*.051);
  }
};

const PRISON=10;
const CRYSTALS=[[-.98,-.28],[-.66,-.88],[.0,-1.09],[.65,-.87],[.98,-.25],[-.59,.55],[.47,.59]] as const;
const drawMoonPrison:Draw=(ctx,layer,frame,source,target,missed,dir,arena)=>{
  const age=frame-PRISON;
  if(layer==='particles'){
    if(!missed&&age>=0)particles(ctx,moonSpire,target,age,24);
    return;
  }
  const back=layer==='back';
  if(back)stageTint(ctx,arena,MOON[0],.22*Math.sin(Math.PI*frame/23));
  if(age>8||(missed&&age>2))return;
  ctx.globalAlpha *= (back?.74:1)*(age<0?.58+frame*.042:1-age/9);
  if(back&&frame<6)moonOrb(ctx,source.x,source.y-15,dir,.48+frame*.115);
  const progress=Math.min(1,frame/PRISON), radius=age<0?46-progress*25:21+age*3.9;
  for(const [i,[x,y]] of CRYSTALS.entries()){
    if((i<5)!==back || frame<i+1)continue;
    const at=travel(source,target,Math.min(1,.35+frame*.071));
    moonSpire(ctx,at.x+x*radius,at.y+y*(radius*.63+11),x<0?-dir:dir,.46+progress*.71+i%2*.094);
  }
  if(!back&&age>=0&&age<4&&!missed)moonOrb(ctx,target.x,target.y-4-age*2,dir,.65+age*.12);
};

const DOMAINS=6;
const drawDomains:Draw=(ctx,layer,frame,source,target,missed,dir,arena)=>{
  const age=frame-DOMAINS;
  if(layer==='particles'){
    if(age>=0&&!missed)particles(ctx,ripple,target,age,22);
    return;
  }
  const back=layer==='back';
  if(back)stageTint(ctx,arena,TIDE[0],.13*Math.sin(Math.PI*frame/13));
  if(missed&&age>2)return;
  const p=[0,.1,.25,.40,.61,.83,1,1.12,1.19][Math.min(frame,8)];
  const q=travel(source,target,p);
  ctx.globalAlpha *= (back?.71:1)*(age<0?.66+frame*.061:1-age/7)*(missed?.7:1);
  if(back){
    for(let i=0;i<4;i++){
      const point=travel(source,target,Math.max(0,p-i*.16));
      ripple(ctx,point.x,point.y+13+i%2*8,-dir,.55+frame*.086-i*.065);
    }
  } else {
    stormWave(ctx,q.x+dir*Math.max(0,age)*4,q.y+3-age*.6,dir,age<0?.57+frame*.132:1.49+age*.09);
    if(frame>=3)stormWave(ctx,q.x-dir*20,q.y+12,dir,.69+frame*.069);
    if(!missed&&age===0)pixel(ctx,TIDE[4],target.x-5,target.y-2,11,4);
  }
};

const CONVERGENCE=16;
const drawConvergence:Draw=(ctx,layer,frame,source,target,missed,dir,arena)=>{
  const age=frame-CONVERGENCE;
  if(layer==='particles'){
    if(!missed&&age>=0)particles(ctx,moonSpire,target,age,35);
    return;
  }
  const back=layer==='back';
  const charge=Math.min(1,frame/CONVERGENCE);
  const fade=age<0?.58+charge*.42:Math.max(0,1-age/10);
  if(back)stageTint(ctx,arena,ABYSS[0],(.23+charge*.17)*fade);
  ctx.globalAlpha *= (back?.67:1)*fade;
  if(age<-3){
    const focus=travel(source,target,.45+charge*.52);
    const gap=55-charge*46;
    if(back||frame>=5){
      sunOrb(ctx,focus.x+dir*gap,focus.y-29+charge*15,dir,.58+charge*.94);
      moonOrb(ctx,focus.x-dir*gap,focus.y-33+charge*13,-dir,.54+charge*.91);
    }
    return;
  }
  const q=travel(source,target,age<0?.89+(age+3)*.031:missed?1.1:1);
  if(back){
    sunOrb(ctx,q.x+dir*(8+Math.max(0,age)*3),q.y-11,dir,1.69+Math.max(0,age)*.093);
    moonOrb(ctx,q.x-dir*(15+Math.max(0,age)*3),q.y-15,-dir,1.5+Math.max(0,age)*.12);
  } else {
    const rise=Math.max(0,age);
    eclipse(ctx,q.x,q.y-9,dir,1.52+rise*.106);
    for(let i=0;i<6;i++){
      const phase=i*Math.PI/3+frame*.29,radius=30+rise*5.1;
      moonSpire(ctx,q.x+Math.cos(phase)*radius,q.y+Math.sin(phase)*radius*.52-11,i<3?dir:-dir,.37+i%3*.104);
    }
    if(age===0&&!missed)glaive(ctx,target.x,target.y,dir,1.46);
  }
};

const ORACLE=9;
const drawOracleTide:Draw=(ctx,layer,frame,source,target,missed,dir)=>{
  const age=frame-ORACLE;
  if(layer==='particles'){
    if(age>=0&&!missed)particles(ctx,seal,target,age,25);
    return;
  }
  const back=layer==='back';
  if(age < 0){
    ctx.globalAlpha *= back?.74:1;
    for(let i=0;i<3;i++){
      const local=frame-i;
      if(local<0)continue;
      const p=local<4?0:(local-3)/(6-i);
      const q=travel(source,target,p,11+i*5);
      seal(ctx,q.x+(i-1)*dir*13*(1-p),q.y-9-i%2*9-(back?5:0),dir,.57+local*.075);
    }
    return;
  }
  if(age>7||(missed&&age>2))return;
  const q=missed?travel(source,target,1+age*.11):target;
  ctx.globalAlpha *= (back?.73:1)*(1-age/8)*(missed?.66:1);
  const radius=11+age*4.6;
  for(let i=-1;i<=1;i++){
    seal(ctx,q.x+i*radius,q.y+(back?-19:6)-age*2-Math.abs(i)*7,dir,.86+age*.09);
  }
  if(!back&&!missed&&age<=4)ripple(ctx,q.x,q.y-6-age*2,dir,1.47+age*.14);
};

// 金日與銀月沿相反弧線交換位置，抵達時同步結算。
const EXCHANGE = 12;
const drawExchange: Draw = (ctx, layer, frame, source, target, missed, dir) => {
  const age = frame - EXCHANGE;
  const p = Math.min(1, frame / EXCHANGE);
  const progress = p * p * (3 - 2 * p);
  if (layer === 'front' && age < 0) {
    const arc = Math.min(18, source.y - 8, target.y - 8);
    const sun = travel(source, target, progress, arc);
    const moon = travel(target, source, progress, -arc);
    sunOrb(ctx, sun.x, sun.y, dir, .65);
    moonOrb(ctx, moon.x, moon.y, -dir, .65);
  } else if (layer === 'particles' && age >= 0 && !missed) {
    ctx.save();
    particles(ctx, moonOrb, source, age, 9);
    ctx.restore();
    particles(ctx, sunOrb, target, age, 9);
  }
};

export const SOVEREIGN_FX:Partial<Record<string,AnimatedFx>>={
  moxu_exchange:{frames:21,frameMs:52,hitFrame:EXCHANGE,socket:'body',draw:drawExchange},
  moxu_choir:{frames:17,frameMs:58,hitFrame:CHOIR,socket:'crown',draw:drawChoir},
  moxu_palace:{frames:20,frameMs:60,hitFrame:PALACE,socket:'body',draw:drawPalace,stage:true},
  moxu_lens:{frames:18,frameMs:58,hitFrame:LENS,socket:'core',draw:drawLens},
  moxu_sun_glaive:{frames:20,frameMs:61,hitFrame:SUN_GLAIVE,socket:'weapon',draw:drawSunGlaive,stage:true},
  moxu_moon_prison:{frames:23,frameMs:59,hitFrame:PRISON,socket:'weapon',draw:drawMoonPrison,stage:true},
  moxu_eight_domains:{frames:13,frameMs:52,hitFrame:DOMAINS,socket:'weapon',draw:drawDomains,stage:true,repeat:true},
  moxu_convergence:{frames:26,frameMs:64,hitFrame:CONVERGENCE,socket:'weapon',draw:drawConvergence,stage:true},
  oracle_tide:{frames:20,frameMs:62,hitFrame:ORACLE,socket:'body',targetSocket:'ground',draw:drawOracleTide},
};
