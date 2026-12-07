// 神之手的光掌以象牙、淡紫和暖金塑形，掌印、心意與倒轉時鐘各有自己的素材。
import { facetTile, pixel, travel, type AnimatedFx, type FxPoint } from './skill-fx-helpers';

const GOLD=['#574468','#9d789f','#dcac82','#ffe4ae','#fff9d6'];
const ROSE=['#623b64','#ad5988','#e18a9f','#ffc0bc','#fff1da'];
const FIRE=['#63395b','#aa5366','#e28164','#ffb671','#fff4b4'];
const TIME=['#343d76','#5e6ba9','#8db4d5','#c0e1f1','#f2ffff'];
const SHARDS=[[-1,-.41],[-.71,-.82],[-.18,-1.04],[.4,-.88],[.92,-.51],[1,.08],[.56,.62],[-.54,.51]] as const;
type Draw=AnimatedFx['draw'];
type Stamp=ReturnType<typeof facetTile>;

const hand=facetTile(49,39,[
  [GOLD[0],[[0,13],[9,12],[13,7],[22,3],[28,0],[36,2],[42,7],[49,14],[47,21],[42,18],[40,13],[35,12],[40,19],[44,24],[43,29],[38,31],[33,24],[36,33],[32,37],[26,33],[22,25],[20,32],[15,39],[9,38],[9,33],[12,25],[4,23]]],
  [GOLD[1],[[1,14],[10,13],[14,8],[23,4],[28,1],[35,3],[41,8],[48,14],[46,19],[42,16],[39,12],[34,10],[33,14],[39,20],[43,24],[42,28],[38,29],[33,22],[31,25],[35,33],[32,35],[27,32],[22,23],[20,25],[19,32],[15,38],[10,37],[11,33],[14,24],[6,22]]],
  [GOLD[2],[[3,14],[11,14],[15,9],[24,5],[29,2],[34,4],[39,8],[43,12],[46,15],[45,17],[42,14],[39,10],[33,8],[29,10],[29,15],[35,19],[40,24],[40,27],[36,25],[33,20],[28,17],[24,20],[19,22],[17,28],[15,31],[14,25],[9,21],[5,21]]],
  [GOLD[3],[[12,17],[16,11],[24,7],[30,3],[35,5],[39,8],[33,7],[27,8],[24,12],[22,14],[18,18],[12,20]]],
  [GOLD[4],[[19,12],[24,8],[31,4],[34,5],[29,6],[25,9],[22,12]]],
  [GOLD[3],[[29,14],[33,15],[39,22],[37,22],[33,18],[29,17]]],
]);
const heart=facetTile(27,25,[
  [ROSE[0],[[0,6],[6,0],[11,0],[14,4],[19,0],[24,2],[27,7],[26,14],[21,20],[14,25],[7,20],[1,13]]],
  [ROSE[1],[[1,7],[6,1],[10,1],[14,6],[20,1],[24,3],[26,7],[25,13],[20,19],[14,24],[8,19],[2,13]]],
  [ROSE[2],[[3,7],[7,2],[10,3],[14,7],[20,2],[23,4],[25,8],[23,13],[18,16],[14,21],[9,17],[4,12]]],
  [ROSE[3],[[5,7],[7,4],[10,4],[12,7],[10,6],[8,6],[6,9]]],
  [ROSE[4],[[6,7],[8,4],[10,5],[7,8]]],
  [ROSE[3],[[19,12],[23,8],[22,12],[18,16],[16,16]]],
]);
const furnace=facetTile(36,34,[
  [FIRE[0],[[0,24],[4,15],[10,16],[13,8],[18,3],[23,0],[23,9],[28,13],[29,8],[34,15],[36,24],[30,31],[22,34],[9,32],[3,29]]],
  [FIRE[1],[[2,24],[6,16],[10,18],[15,8],[21,3],[21,10],[27,16],[30,11],[34,18],[35,24],[29,30],[21,33],[9,31],[4,28]]],
  [FIRE[2],[[5,24],[8,18],[12,20],[15,11],[20,5],[19,13],[25,19],[30,14],[32,20],[32,25],[27,29],[20,30],[12,28],[8,29]]],
  [FIRE[3],[[9,25],[13,22],[15,15],[19,9],[18,16],[22,20],[25,22],[29,17],[29,22],[27,25],[21,29],[14,28]]],
  [FIRE[4],[[14,24],[17,19],[19,16],[19,21],[23,24],[20,27],[17,27]]],
]);
const hourglass=facetTile(26,36,[
  [TIME[0],[[0,0],[26,0],[26,5],[23,6],[22,14],[17,18],[22,22],[23,30],[26,31],[26,36],[0,36],[0,30],[4,30],[5,22],[10,18],[5,14],[4,6],[0,5]]],
  [TIME[1],[[2,2],[24,2],[24,4],[21,6],[20,13],[14,18],[20,23],[21,31],[24,32],[24,34],[2,34],[2,32],[6,31],[7,22],[12,18],[7,14],[6,5],[2,4]]],
  [TIME[3],[[7,5],[21,5],[19,12],[14,17],[14,19],[19,24],[20,30],[7,30],[8,24],[12,20],[12,16],[8,12]]],
  [TIME[2],[[8,9],[11,11],[17,11],[19,9],[17,13],[14,16],[14,23],[17,27],[18,29],[9,29],[12,26],[13,21],[13,16],[10,13]]],
  [TIME[4],[[2,2],[24,2],[23,4],[3,4]]],
  [TIME[4],[[2,32],[23,32],[24,34],[2,34]]],
  [GOLD[3],[[10,11],[17,11],[14,16],[13,25],[17,28],[10,28],[13,25],[13,16]]],
]);
const card=facetTile(18,24,[
  [GOLD[0],[[0,3],[13,0],[18,4],[18,19],[4,24],[0,21]]],
  [GOLD[1],[[1,4],[13,1],[17,5],[17,18],[4,23],[1,20]]],
  [GOLD[2],[[3,5],[13,3],[15,5],[15,17],[4,21],[3,19]]],
  [GOLD[3],[[4,6],[12,4],[14,6],[14,16],[5,19]]],
  [GOLD[0],[[6,9],[8,6],[12,8],[12,13],[8,16],[6,14]]],
  [GOLD[4],[[7,9],[9,8],[11,10],[9,13],[8,15],[8,11]]],
]);
const impact=facetTile(36,16,[
  [GOLD[0],[[0,13],[6,8],[11,9],[14,3],[19,5],[23,0],[26,6],[31,4],[32,9],[36,11],[31,15],[21,13],[17,16],[11,13],[4,15]]],
  [GOLD[2],[[2,13],[8,9],[12,11],[16,4],[20,7],[23,2],[25,8],[30,6],[31,10],[34,11],[30,14],[21,12],[17,15],[12,12],[6,14]]],
  [GOLD[4],[[10,11],[15,9],[17,6],[20,9],[23,4],[24,9],[29,9],[30,11],[22,11],[17,13],[15,11]]],
]);

function disperse(ctx:CanvasRenderingContext2D,stamp:Stamp,point:FxPoint,age:number,radius:number){
  ctx.globalAlpha *= Math.max(0,1-age/9);
  for(const [i,[dx,dy]] of SHARDS.entries()){
    stamp(ctx,point.x+dx*(radius+age*4),point.y+dy*(radius*.64+age*3)-age,dx<0?-1:1,.20+i%3*.1);
  }
}

const GRAB=7;
const drawToss:Draw=(ctx,layer,frame,source,target,_missed,dir)=>{
  const age=frame-GRAB;
  if(layer==='particles'){
    if(age>=0)disperse(ctx,card,target,age,18);
    return;
  }
  const back=layer==='back';
  const point=travel(source,target,[0,.065,.18,.34,.51,.68,.86,1,1,1,1,1,1,1][frame],10);
  ctx.globalAlpha *= (back?.58:1)*(age<0?.57+frame*.061:1-age/7);
  if(back){
    hand(ctx,point.x-dir*9,point.y-12,dir,.55+Math.min(frame,7)*.084);
  } else {
    hand(ctx,point.x,point.y+3-Math.max(0,age)*2,dir,.67+Math.min(frame,7)*.09);
    if(age>=0&&age<=2)impact(ctx,target.x,target.y+12,dir,1.05);
  }
};
const drawTossImpact:Draw=(ctx,layer,frame,center,_target,_missed,dir)=>{
  if(layer==='front'){
    ctx.globalAlpha *= 1-frame/6;
    impact(ctx,center.x,center.y+13,dir,.92+frame*.1);
  } else if(layer==='particles')disperse(ctx,card,center,frame,13);
};

const LOVE=7;
const drawLove:Draw=(ctx,layer,frame,source,target,_missed,dir)=>{
  const age=frame-LOVE;
  if(layer==='particles'){
    if(age>=0)disperse(ctx,heart,target,age,20);
    return;
  }
  const back=layer==='back', q=travel(source,target,[0,.08,.2,.38,.56,.72,.87,1,1,1,1,1,1,1,1,1][frame],11);
  ctx.globalAlpha *= (back?.73:1)*(age<0?.62+frame*.052:1-age/9);
  if(age<0){
    heart(ctx,q.x,q.y-3,dir,.62+frame*.084);
    if(frame>=2)heart(ctx,q.x-dir*(back?14:20),q.y+(back?-6:9),-dir,.43+frame*.048);
  } else {
    const size=age<2?1.32+age*.13:1.47-age*.071;
    const gap=12+age*4;
    heart(ctx,target.x+(back?-dir:dir)*gap,target.y+(back?-16:4)-age*2,dir,size);
    if(!back)heart(ctx,target.x-dir*(gap-5),target.y-2-age*2,-dir,.54+age*.056);
  }
};

const PASSION=7;
const drawPassion:Draw=(ctx,layer,frame,source,target,_missed,dir)=>{
  const age=frame-PASSION;
  if(layer==='particles'){
    if(age>=0)disperse(ctx,furnace,target,age,21);
    return;
  }
  const back=layer==='back';
  if(age>7)return;
  ctx.globalAlpha *= (back?.74:1)*(age<0?.63+frame*.052:1-age/8);
  if(age<0){
    const p=[0,.07,.20,.37,.54,.71,.87][frame];
    const q=travel(source,target,p,13);
    furnace(ctx,q.x,q.y+(back?-8:3),dir,.48+frame*.123);
    if(frame>=3&&!back)furnace(ctx,q.x-dir*17,q.y+7,-dir,.53);
    return;
  }
  for(let i=0;i<(back?2:3);i++)
    furnace(ctx,target.x+dir*((i-1)*(14+age*3)+(back?5:0)),target.y+(back?-10:9)-age*4,i%2?dir:-dir,1.24-age*.052+i*.081);
  if(!back&&age===0)pixel(ctx,FIRE[4],target.x-4,target.y-2,9,4);
};

const REWIND=8;
const drawRewind:Draw=(ctx,layer,frame,source,target,_missed,dir,arena)=>{
  const age=frame-REWIND;
  if(layer==='particles'){
    if(age>=0)disperse(ctx,card,travel(source,target,.5),age,23);
    return;
  }
  const back=layer==='back',q=travel(source,target,.5),center={x:q.x,y:q.y-7};
  const alpha=age<0?.54+frame*.052:Math.max(0,1-age/10);
  if(back&&!arena.reduced){
    ctx.save();ctx.globalAlpha *= .28*alpha;
    pixel(ctx,TIME[0],arena.x,arena.y,arena.w,arena.h);
    ctx.restore();
  }
  ctx.globalAlpha *= (back?.67:1)*alpha;
  const radius=age<0?17+frame*3:40+age*3;
  for(let i=0;i<6;i++){
    const phase=i*Math.PI/3-frame*.46+(back?Math.PI/6:0);
    hourglass(ctx,center.x+Math.cos(phase)*radius,center.y+Math.sin(phase)*radius*.46,dir,.34+i%3*.12);
  }
  if(!back){
    const rotation=age<0?0:Math.min(Math.PI,(age+1)*Math.PI/5);
    ctx.translate(Math.round(center.x),Math.round(center.y));
    ctx.rotate(-rotation);
    hourglass(ctx,0,0,dir,1.12+Math.min(frame,9)*.09);
  }
};

const PULL = 12;
const drawPull: Draw = (ctx, layer, frame, source, target, _missed, dir, arena, resultCount = 2) => {
  const age = frame - PULL;
  if (layer === 'particles') {
    if (age < 0 || !resultCount) return;
    ctx.globalAlpha *= Math.max(0, 1 - age / 10);
    for (const [i, [dx, dy]] of SHARDS.entries()) {
      const x = target.x + dx * (9 + age * 3), y = target.y + dy * (7 + age * 2);
      pixel(ctx, i % 2 ? GOLD[3] : GOLD[4], x, y, i % 3 ? 2 : 3, 2);
    }
    return;
  }
  const back = layer === 'back';
  const opacity = age < 0 ? Math.min(1, frame / 6) : Math.min(1, (26 - frame) / 7);
  ctx.globalAlpha *= opacity * (back ? .7 : 1);
  if (age < 0) {
    const progress = (frame / PULL) ** 2;
    const point = travel(source, target, progress, 15);
    if (back || !arena.reduced) hand(ctx, point.x - dir * 7, point.y - (back ? 13 : 9), dir, .5 + progress * .85);
    return;
  }
  const progress = Math.min(1, Math.max(0, (age - 2) / 11));
  const returning = travel(target, source, progress ** 1.35, 23);
  if (back) {
    hand(ctx, returning.x - dir * 10, returning.y - 12, dir, 1.34 - progress * .52);
    if (resultCount && age < 7) impact(ctx, target.x, target.y + 11, dir, .8 + age * .12);
    return;
  }
  for (let i = 0; i < resultCount; i++) {
    const spread = (i - (resultCount - 1) / 2) * 24;
    card(ctx, returning.x + dir * spread, returning.y - 13 + spread * .17, dir, 1.15 + Math.min(age, 4) * .055);
  }
};

export const GODHAND_FX:Partial<Record<string,AnimatedFx>>={
  gh_toss:{frames:14,frameMs:55,hitFrame:GRAB,socket:'body',draw:drawToss},
  gh_toss_impact:{frames:5,frameMs:27,hitFrame:0,socket:'body',draw:drawTossImpact,self:true},
  gh_love:{frames:16,frameMs:56,hitFrame:LOVE,socket:'body',draw:drawLove},
  gh_fire:{frames:16,frameMs:56,hitFrame:PASSION,socket:'body',draw:drawPassion},
  gh_stay:{frames:18,frameMs:59,hitFrame:REWIND,socket:'body',draw:drawRewind,stage:true},
  gh_pull:{frames:26,frameMs:90,hitFrame:PULL,socket:'body',draw:drawPull},
};
