// 舞台、前景與碎片分開繪製，近身與連擊在各自的生效格落點。
import { facetTile } from './facet-tile';

export const ULTIMATE_FX_FRAMES = 48, ULTIMATE_FX_FRAME_MS = 50;
export type UltPoint = { x: number; y: number };
export type UltStage = UltPoint & { w: number; h: number };
export type UltLayer = 'back' | 'front' | 'particles';
export interface UltVisual {
  source: UltPoint;
  origin: UltPoint;
  target: UltPoint;
  ground: UltPoint;
  dir: number;
  stage: UltStage;
  hits: number;
  reduced: boolean;
}
export interface UltimatePose {
  advance: number;
  lift: number;
  heightScale: number;
}
type PoseKey = readonly [frame: number, advance: number, lift: number, heightScale?: number];
interface UltimateFx {
  socket: string;
  impacts: readonly number[];
  switchFrame?: number;
  pose: (frame: number, hits: number) => UltimatePose;
  landingShake?: (frame: number) => number;
  rearLift?: number;
  rearCompression?: number;
  draw: (ctx: CanvasRenderingContext2D, layer: UltLayer, frame: number, visual: UltVisual) => void;
}

const STORM = ['#343658', '#665f8c', '#c59a67', '#ffdb91', '#fffadc'] as const;
const CORAL = ['#66344e', '#b75b64', '#e38975', '#ffc393', '#fff0c4'] as const;
const SEA = ['#234765', '#2c7eac', '#58bed2', '#a6f4e6', '#f0ffe8'] as const;
const DEEP = ['#1c3868', '#4a6eaf', '#6ba8d3', '#a6e1ed', '#effcfd'] as const;
const STONE = ['#473d56', '#76585e', '#ab7b6d', '#ddaa81', '#ffe5b4'] as const;

const thunderCloud = facetTile(57, 24, [
  [STORM[0], [[0,18],[7,12],[15,9],[19,5],[28,2],[36,0],[45,4],[50,10],[57,14],[55,20],[48,24],[27,23],[15,24],[5,21]]],
  [STORM[1], [[2,17],[11,12],[18,9],[21,6],[29,3],[36,1],[44,5],[48,11],[55,15],[53,18],[46,21],[41,17],[33,20],[22,16],[15,20],[6,19]]],
  ['#a19db2', [[7,15],[15,10],[20,9],[23,6],[36,2],[44,6],[46,10],[40,8],[33,8],[28,12],[22,12],[17,15]]],
  ['#cec3c8', [[21,9],[26,6],[35,3],[40,5],[36,6],[31,6],[27,8]]],
  ['#8e7693', [[16,19],[23,16],[31,18],[37,16],[41,18],[47,18],[51,20],[47,22],[33,21],[25,22]]],
]);
const lightning = facetTile(45, 63, [
  [STORM[0], [[24,0],[45,0],[39,10],[30,21],[40,23],[33,32],[27,40],[35,40],[24,51],[11,63],[2,62],[9,51],[5,47],[12,38],[8,32],[0,35],[6,23],[17,15]]],
  [STORM[2], [[26,0],[42,0],[36,10],[27,22],[37,24],[30,33],[23,42],[31,41],[22,51],[9,62],[5,61],[12,50],[8,46],[15,37],[12,29],[4,32],[8,25],[19,16]]],
  [STORM[3], [[28,0],[39,0],[33,10],[24,23],[33,25],[27,33],[19,43],[27,43],[19,51],[8,60],[15,49],[11,45],[18,36],[14,27],[7,30],[13,23],[21,15]]],
  [STORM[4], [[29,0],[35,0],[31,10],[22,23],[28,25],[24,31],[18,39],[21,31],[18,28],[14,28],[18,22],[24,14]]],
]);
const shock = facetTile(42, 22, [
  [STORM[0], [[0,17],[7,11],[12,12],[14,5],[22,7],[28,0],[31,9],[37,7],[36,13],[42,15],[37,19],[29,18],[20,22],[14,19],[6,21]]],
  [STORM[2], [[3,17],[8,13],[14,13],[16,7],[22,10],[27,2],[29,11],[34,9],[33,14],[39,16],[35,18],[28,16],[20,21],[14,17],[8,19]]],
  [STORM[3], [[10,17],[16,13],[18,10],[22,12],[26,6],[26,13],[32,12],[30,16],[25,17],[21,19],[17,16]]],
  [STORM[4], [[19,14],[23,13],[26,9],[25,15],[29,15],[24,17],[21,16]]],
]);
const spear = facetTile(65, 24, [
  [CORAL[0], [[0,14],[6,9],[12,10],[19,4],[21,8],[28,8],[31,2],[37,0],[35,6],[43,7],[50,4],[65,8],[58,15],[48,18],[40,16],[34,21],[32,17],[25,19],[20,24],[14,20],[8,21]]],
  [CORAL[1], [[3,14],[7,11],[13,12],[19,6],[22,10],[30,9],[33,4],[35,2],[34,8],[43,9],[51,5],[62,8],[57,14],[48,16],[40,14],[35,19],[33,15],[25,17],[19,23],[15,18],[8,19]]],
  [CORAL[2], [[6,14],[15,13],[20,9],[23,12],[31,10],[36,10],[44,10],[51,6],[62,8],[50,13],[44,13],[37,14],[30,15],[25,15],[18,19],[15,16],[9,18]]],
  [CORAL[3], [[21,13],[30,11],[39,11],[47,9],[52,6],[62,8],[55,10],[48,12],[39,12],[31,14],[24,14]]],
  [CORAL[4], [[41,11],[50,8],[55,7],[61,8],[54,9],[49,11]]],
  [SEA[3], [[9,16],[16,14],[22,14],[18,17],[13,17]]],
]);
const coralBranch = facetTile(27, 31, [
  [CORAL[0], [[7,31],[6,24],[9,17],[3,15],[0,9],[2,4],[5,5],[7,11],[12,12],[12,5],[15,0],[19,3],[18,8],[18,14],[22,13],[25,9],[27,12],[26,17],[20,21],[15,22],[13,31]]],
  [CORAL[1], [[8,28],[8,24],[11,17],[4,14],[1,9],[3,6],[6,12],[13,14],[14,7],[16,2],[18,4],[17,9],[17,16],[22,15],[25,11],[26,13],[24,17],[19,20],[14,21],[12,29]]],
  [CORAL[2], [[9,26],[11,21],[14,16],[15,8],[17,3],[17,8],[16,15],[15,18],[21,16],[24,14],[22,18],[17,21],[13,22],[11,27]]],
  [CORAL[3], [[5,12],[3,8],[4,7],[6,11],[9,13]]],
  [CORAL[4], [[15,7],[16,3],[17,4],[16,7]]],
]);
const wave = facetTile(76, 47, [
  [DEEP[0], [[0,43],[9,36],[19,32],[24,22],[30,15],[39,7],[49,1],[60,0],[71,4],[76,11],[71,15],[62,14],[56,19],[54,28],[62,32],[71,34],[67,41],[57,44],[40,42],[28,46],[11,47]]],
  [DEEP[1], [[2,42],[12,36],[21,33],[27,23],[31,16],[41,8],[49,2],[59,1],[69,5],[74,11],[70,14],[62,12],[55,18],[52,27],[60,33],[69,35],[65,40],[55,43],[40,40],[27,45],[10,46]]],
  [DEEP[2], [[7,42],[19,37],[26,32],[31,22],[37,15],[49,5],[58,2],[68,6],[72,10],[62,8],[53,10],[44,15],[41,24],[39,30],[30,34],[25,39],[15,43]]],
  [DEEP[3], [[20,37],[27,31],[34,20],[42,12],[50,5],[58,3],[67,6],[71,10],[63,8],[57,7],[50,10],[42,16],[37,24],[32,32]]],
  [DEEP[4], [[39,17],[46,10],[51,6],[58,4],[66,6],[69,8],[62,7],[57,5],[53,8],[47,11]]],
  [DEEP[2], [[43,37],[49,31],[55,32],[62,35],[65,37],[59,40],[52,38]]],
  [SEA[3], [[27,41],[35,38],[43,38],[49,39],[44,40],[36,40],[31,43]]],
]);
const jet = facetTile(73, 30, [
  [SEA[0], [[0,14],[8,10],[19,11],[32,6],[42,7],[51,2],[63,0],[73,6],[73,25],[65,30],[53,29],[43,24],[30,25],[18,20],[7,20]]],
  [SEA[1], [[1,14],[8,11],[20,12],[33,7],[42,8],[52,3],[62,1],[72,7],[72,24],[64,29],[54,28],[42,23],[29,24],[18,19],[7,19]]],
  [SEA[2], [[2,14],[8,12],[19,13],[34,8],[44,9],[55,4],[62,3],[71,8],[70,22],[64,27],[55,25],[47,21],[33,22],[18,18],[9,18]]],
  [SEA[3], [[4,14],[12,13],[20,14],[34,10],[43,11],[54,6],[63,5],[70,10],[68,19],[61,23],[52,21],[45,18],[33,19],[20,16],[9,17]]],
  [SEA[4], [[16,15],[28,13],[36,12],[44,13],[54,8],[63,7],[68,11],[66,15],[59,18],[50,17],[44,16],[34,17],[25,16]]],
  ['#3386aa', [[48,22],[56,22],[62,25],[60,26],[54,25]]],
]);
const foam = facetTile(33, 20, [
  [SEA[0], [[0,17],[6,12],[13,8],[16,0],[21,2],[20,7],[26,5],[31,7],[33,12],[26,17],[18,19],[9,20]]],
  [SEA[2], [[2,17],[8,12],[15,9],[17,2],[20,3],[19,9],[25,7],[30,8],[32,12],[25,16],[17,18],[10,19]]],
  [SEA[3], [[7,16],[13,11],[17,9],[18,4],[19,6],[17,11],[22,9],[27,8],[31,11],[27,12],[23,11],[18,13],[15,16]]],
  [SEA[4], [[15,13],[19,10],[24,9],[27,9],[25,11],[20,11],[17,14]]],
]);
const slab = facetTile(43, 29, [
  [STONE[0], [[0,23],[6,16],[12,14],[14,7],[24,1],[32,0],[43,9],[41,20],[35,25],[25,29],[13,27],[5,28]]],
  [STONE[1], [[2,23],[7,17],[13,15],[16,7],[25,2],[32,1],[41,9],[40,19],[34,24],[25,28],[13,26],[6,27]]],
  [STONE[2], [[3,22],[10,17],[15,15],[17,8],[26,3],[32,2],[39,9],[33,13],[25,13],[22,17],[13,19],[8,24]]],
  [STONE[3], [[14,15],[18,8],[26,4],[32,3],[36,6],[29,6],[25,8],[22,9],[20,14]]],
  [STONE[4], [[21,10],[26,5],[31,4],[34,5],[29,6],[25,7]]],
  [STONE[0], [[32,11],[38,9],[39,10],[33,14],[30,17],[32,22],[27,25],[30,22],[28,17]]],
]);
const pillar = facetTile(28, 43, [
  [STONE[0], [[0,35],[4,24],[9,13],[9,8],[17,0],[25,6],[28,21],[24,31],[25,38],[18,43],[6,42]]],
  [STONE[1], [[2,35],[6,24],[10,14],[11,8],[17,2],[24,7],[26,21],[23,31],[23,38],[17,41],[7,40]]],
  [STONE[2], [[4,36],[7,25],[11,15],[12,9],[17,3],[23,8],[22,16],[17,21],[15,30],[10,39]]],
  [STONE[3], [[8,28],[11,21],[13,12],[17,4],[22,8],[18,11],[16,19],[13,24],[11,31]]],
  [STONE[4], [[14,11],[17,5],[20,7],[18,8],[16,12]]],
  [STONE[0], [[23,23],[22,31],[18,34],[17,39],[15,37],[16,32],[20,28]]],
]);
const dust = facetTile(43, 19, [
  [STONE[0], [[0,14],[6,9],[12,8],[15,3],[24,0],[31,3],[35,8],[40,8],[43,13],[39,17],[26,19],[13,18],[6,19]]],
  [STONE[1], [[2,14],[8,10],[14,9],[17,4],[24,2],[30,4],[34,9],[39,9],[41,13],[37,16],[26,18],[14,17],[7,18]]],
  [STONE[2], [[5,14],[13,11],[18,5],[24,3],[29,6],[34,11],[39,11],[37,14],[29,14],[25,11],[21,12],[16,15],[9,16]]],
  [STONE[3], [[15,11],[20,6],[25,4],[28,6],[25,7],[22,9],[19,10]]],
]);

const fracture = facetTile(64, 14, [
  [STONE[0], [[0,8],[8,4],[21,4],[28,0],[35,3],[44,2],[50,6],[64,7],[54,11],[40,11],[31,14],[22,11],[10,12]]],
  [STONE[1], [[2,8],[18,6],[28,1],[31,5],[26,8],[14,9],[22,11],[10,11]]],
  [STONE[2], [[34,4],[44,3],[50,6],[61,7],[54,9],[37,8],[31,13],[25,10],[32,8]]],
  [STONE[3], [[18,6],[28,1],[27,4],[22,7],[13,8]]],
  [STONE[3], [[39,5],[44,3],[50,6],[58,7],[46,7],[43,5]]],
]);

type Stamp = ReturnType<typeof facetTile>;
const BITS = [[-1,-.42],[-.71,-.78],[-.32,-.91],[.12,-1.06],[.56,-.84],[.88,-.57],[1.04,-.18],[.83,.31],[.30,.54],[-.76,.47]] as const;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const mix = (a: UltPoint, b: UltPoint, t: number): UltPoint => ({ x: a.x + (b.x-a.x)*t, y: a.y + (b.y-a.y)*t });
const rise = (age: number, frames: number) => clamp(age / frames);

function shade(ctx: CanvasRenderingContext2D, v: UltVisual, color: string, alpha: number) {
  if (v.reduced) return;
  const {x,y,w,h} = v.stage;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color;
  ctx.fillRect(x,y,w,h); ctx.restore();
}

function scatter(ctx: CanvasRenderingContext2D, stamp: Stamp, point: UltPoint, age: number, size: number, duration: number) {
  if (age < 0 || age >= duration) return;
  ctx.save();
  ctx.globalAlpha *= 1 - age/duration;
  for (const [i,[x,y]] of BITS.entries()) {
    stamp(ctx, point.x+x*(size+age*4), point.y+y*(size*.7+age*3)+age*age*.39, x<0?-1:1, .13+i%4*.065);
  }
  ctx.restore();
}

function strikeFrames(impacts: readonly number[], hits: number) {
  // 招式仍會在成功落點前蓄力。對手提早倒下時，收掉後續的攻擊。
  return impacts.slice(0, Math.max(1, hits));
}

const ease = (t: number) => t * t * (3 - 2 * t);

function poseAt(keys: readonly PoseKey[], frame: number): UltimatePose {
  let left = keys[0];
  for (let i = 1; i < keys.length; i++) {
    const right = keys[i];
    if (frame <= right[0]) {
      const t = ease(rise(frame - left[0], right[0] - left[0]));
      return {
        advance: left[1] + (right[1] - left[1]) * t,
        lift: left[2] + (right[2] - left[2]) * t,
        heightScale: (left[3] ?? 1) + ((right[3] ?? 1) - (left[3] ?? 1)) * t,
      };
    }
    left = right;
  }
  return { advance: left[1], lift: left[2], heightScale: left[3] ?? 1 };
}

function strikeMotion(frame: number, marks: readonly number[], hits: number, windup: number, release: number) {
  let pulse = 0;
  for (let i = 0; i < Math.max(1, hits) && i < marks.length; i++) {
    const age = frame - marks[i];
    const strength = age < 0 ? 1 + age / windup : 1 - age / release;
    pulse = Math.max(pulse, ease(clamp(strength)) * (i === 4 ? 1.21 : 1));
  }
  return pulse;
}

const THUNDER = [16,24,32] as const;
const THUNDER_POSE: readonly PoseKey[] = [[0,0,0],[5,-3,3,.96],[13,1,19,1.06],[32,6,15],[41,2,5],[47,0,0]];
const thunderPose: UltimateFx['pose'] = (frame, hits) => {
  const pose = poseAt(THUNDER_POSE, frame);
  const beat = strikeMotion(frame, THUNDER, hits, 2.5, 3.7);
  return { advance: pose.advance + beat * 8, lift: pose.lift + beat * 6, heightScale: pose.heightScale - beat * .08 };
};
const drawThunder: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {target,stage,dir} = v;
  const alpha = Math.sin(Math.PI * frame / ULTIMATE_FX_FRAMES);
  if (layer === 'back') {
    shade(ctx,v,'#171d45',alpha*.35);
    ctx.globalAlpha *= .84*alpha;
    const top = Math.max(stage.y+9,target.y-59);
    for (let i=-1;i<=1;i++) {
      thunderCloud(ctx,target.x+i*31+dir*(frame-20)*.34,top+Math.abs(i)*8,i===1?-dir:dir,.74+alpha*.45-Math.abs(i)*.13);
    }
    thunderCloud(ctx,v.source.x-dir*9,Math.max(stage.y+5,v.source.y-49),dir,.71+alpha*.36);
    return;
  }
  const hits = strikeFrames(THUNDER,v.hits);
  if (layer === 'front') {
    for (const mark of hits) {
      const age = frame - mark;
      if (age < -4 || age > 1) continue;
      ctx.save(); ctx.globalAlpha *= (1 - rise(age,2)) * rise(age+5,5);
      shock(ctx,v.source.x,v.source.y-5,dir,.27+rise(age+4,4)*.25);
      ctx.restore();
    }
  }
  for (const [i,mark] of hits.entries()) {
    const age = frame-mark, x = target.x+[-8,10,1][i]*dir, point = {x,y:target.y};
    if (layer === 'particles') {
      if (v.hits) scatter(ctx,shock,point,age,16+i*4,10);
      continue;
    }
    if (age < -4 || age > 5) continue;
    const face = i===1?-dir:dir, size = [.87,1.05,1.30][i], base = target.y+1, top = base-63*size;
    const height = (base-top)*rise(age+5,5);
    ctx.save(); ctx.globalAlpha *= age<1?1:1-age/6;
    ctx.beginPath(); ctx.rect(x-42,top,84,height); ctx.clip();
    lightning(ctx,x+face*14,base-31.5*size,face,size);
    ctx.restore();
    if (v.hits && age >= 0) {
      ctx.save(); ctx.globalAlpha *= 1-age/6;
      shock(ctx,x,target.y+4,face,1.06+i*.18+age*.075);
      ctx.restore();
    }
  }
};

const LANCER = [13,19,25,31,37] as const;
const lancerPose: UltimateFx['pose'] = (frame, hits) => {
  const last = LANCER[Math.max(0, Math.min(hits, LANCER.length) - 1)];
  const lean = ease(rise(frame, 8)) * (1 - ease(rise(frame - last - 1, 8)));
  const thrust = strikeMotion(frame, LANCER, hits, 2.7, 3.3);
  return { advance: -11 * lean + 41 * thrust, lift: 4 * thrust, heightScale: 1 - .10 * lean + .14 * thrust };
};
const drawLancer: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source,target,dir} = v;
  if (layer === 'back') {
    const alpha = Math.sin(Math.PI * frame / ULTIMATE_FX_FRAMES);
    shade(ctx,v,'#5d2a4c',alpha*.19);
    ctx.globalAlpha *= alpha*.70;
    for (let i=0;i<4;i++){
      const p = mix(source,target,.08+i*.26);
      coralBranch(ctx,p.x,p.y+16+5*(i%2),i%2?dir:-dir,.51+.36*alpha);
    }
    return;
  }
  const offsets = [[-6,2],[2,-8],[-5,7],[8,-3],[3,-2]];
  for (const [i,mark] of strikeFrames(LANCER,v.hits).entries()) {
    const age=frame-mark, [dx,dy]=offsets[i];
    const point={ x:target.x+dir*dx, y:target.y+dy };
    if (layer === 'particles') {
      if(v.hits)scatter(ctx,coralBranch,point,age,11+i*1.5,7);
      continue;
    }
    if (age < -4 || age > 4) continue;
    const start={x:source.x-dir*(7+i%2*3), y:source.y+(i%2?10:-9)};
    const tip=mix(start,point,rise(age+4,4));
    ctx.save(); ctx.globalAlpha *= age<0?.61+rise(age+4,4)*.39:1-age/5;
    ctx.translate(Math.round(tip.x),Math.round(tip.y));
    ctx.rotate(Math.atan2(point.y-start.y,(point.x-start.x)*dir)*dir);
    const size=(i===4?1.29:1)+Math.max(0,age)*.05;
    spear(ctx,-dir*28*size,0,dir,size);
    ctx.restore();
    if(age>=0 && v.hits) {
      ctx.save(); ctx.globalAlpha *= 1-age/5;
      foam(ctx,point.x+dir*age*4,point.y+4,dir,.57+i*.065+age*.06);
      ctx.restore();
    }
  }
};

const BREATH = 25;
const BREATH_POSE: readonly PoseKey[] = [
  [0,0,0],[8,-7,5,.96],[17,-11,15,1.10],[21,10,19,1.05],[BREATH,17,15,1.02],
  [29,10,12,.98],[35,4,10],[42,0,3],[47,0,0],
];
const drawBreath: UltimateFx['draw'] = (ctx, layer, frame, v) => {
  const {source,target,dir} = v;
  const age = frame-BREATH, charge = rise(frame-1,18);
  if (layer === 'particles') {
    if (v.hits) scatter(ctx,foam,target,age,25,15);
    return;
  }
  if (layer === 'back') {
    const alpha = Math.sin(Math.PI*frame/ULTIMATE_FX_FRAMES);
    shade(ctx,v,'#14375d',alpha*.28);
    ctx.globalAlpha *= alpha*.72;
    const origin = {x:source.x-dir*12,y:source.y+9};
    for (let i=0;i<3;i++) {
      foam(ctx,origin.x-dir*i*9,origin.y-12+i*10-frame*.105,dir,.60+charge*.55-i*.13);
    }
    return;
  }
  if (frame < 18) {
    for (let i=0;i<4;i++) {
      const angle=i*Math.PI/2+frame*.43, radius=25-charge*18;
      foam(ctx,source.x+Math.cos(angle)*radius,source.y+Math.sin(angle)*radius*.67,dir,.28+charge*.36);
    }
    return;
  }
  if (age <= 9) {
    const end=mix(source,target,rise(frame-17,8));
    const start=age>2?mix(source,end,rise(age-2,9)*.74):source;
    const dx=end.x-start.x,dy=end.y-start.y;
    const length=Math.max(5,Math.hypot(dx,dy));
    ctx.save(); ctx.globalAlpha *= age<=1?1:1-(age-1)*.082;
    ctx.translate(Math.round((start.x+end.x)/2),Math.round((start.y+end.y)/2));
    ctx.rotate(Math.atan2(dy,dx)); ctx.scale(length/73,.68+charge*.46);
    jet(ctx,0,0,1);
    ctx.restore();
  }
  if (age>=0 && age<=12 && v.hits) {
    ctx.globalAlpha *= 1-age/13;
    foam(ctx,target.x+dir*(4+age*3),target.y-6-age*2,dir,1.52+age*.09);
    foam(ctx,target.x-dir*(7+age*2),target.y+10+age*.2,-dir,1.08+age*.071);
  }
};

const QUAKE_LAND = 18, QUAKE = 24;
const QUAKE_POSE: readonly PoseKey[] = [
  [0,0,0],[4,0,0,.92],[8,0,0,.76],[10,0,14,1.06],[13,0,36,1.02],
  [15,0,31,.98],[17,0,14,1.06],[QUAKE_LAND,0,0,.75],[20,0,0,.81],
  [23,0,2,1.035],[27,0,0,.97],[32,0,0],
];
const landingShake = (frame: number) => frame < QUAKE_LAND ? 0 : 3.8 * (1 - rise(frame - QUAKE_LAND, 6));
const drawQuake: UltimateFx['draw'] = (ctx,layer,frame,v) => {
  const {origin,ground,dir}=v;
  const age=frame-QUAKE, land=frame-QUAKE_LAND;
  if(layer==='particles'){
    scatter(ctx,slab,origin,land,18,12);
    if(v.hits)scatter(ctx,slab,ground,age,24,15);
    return;
  }
  const back=layer==='back';
  if(back)shade(ctx,v,'#3b263d',Math.sin(Math.PI*frame/ULTIMATE_FX_FRAMES)*.22);
  if(land<0){
    const push=rise(frame-8,1) * (1-rise(frame-9,5));
    if(!back && push>0){
      ctx.globalAlpha *= push*.60;
      for(const side of [-1,1])dust(ctx,origin.x+side*(12+(frame-8)*2),origin.y+6,side,.56+(frame-8)*.08);
    }
    return;
  }
  if(land<11){
    ctx.save(); ctx.globalAlpha *= 1-land/11;
    if(back)fracture(ctx,origin.x,origin.y+4,dir,.74+land*.15);
    else {
      for(const side of [-1,1]){
        slab(ctx,origin.x+side*(15+land*3),origin.y+4-land*(6-land)*.41,side,1.10-land*.056);
        dust(ctx,origin.x+side*(18+land*4),origin.y+10+land*.38,side,.84+land*.09);
      }
    }
    ctx.restore();
  }
  for(let i=0;i<7;i++){
    const travelAt=.14+i*.14, local=land-i;
    if(local<0||local>20)continue;
    const q=mix(origin,ground,travelAt);
    const peak=Math.min(rise(local+1,4),1-rise(local-7,13));
    const size=.43+peak*(i>=4?1.03:.76);
    ctx.save(); ctx.globalAlpha *= Math.min(1, (21-local)/10)*(back?.74:1);
    if(back) {
      pillar(ctx,q.x+dir*(i%2?5:-3),q.y-peak*(13+i%3*6),i%2?-dir:dir,size);
    } else {
      slab(ctx,q.x,q.y+3-peak*4,dir,.82+peak*.28+(i%3)*.1);
      if(local>4) dust(ctx,q.x-dir*local*.87,q.y+7+local*.27,-dir,.67+peak*.49);
    }
    ctx.restore();
  }
  if(!back && age>=0 && age<10 && v.hits) {
    ctx.globalAlpha *= 1-age/10;
    for(const side of [-1,1]) {
      slab(ctx,ground.x+side*(10+age*5),ground.y+3-age*2.4,side,1.1-age*.053);
      dust(ctx,ground.x+side*(18+age*6),ground.y+9+age*.28,side,.97+age*.1);
    }
  }
};

const TSUNAMI=[18,34] as const;
const WHALE_POSE: readonly PoseKey[] = [
  [0,0,0],[8,-6,-3,.90],[13,-9,-6,.91],[16,7,12,1.08],[TSUNAMI[0],14,16,1.08],
  [23,6,6],[28,0,0],
];
const WHALE_RETURN: readonly PoseKey[] = [
  [23,6,6],[28,-8,-5,.92],[31,3,7,1.02],[TSUNAMI[1],22,22,1.10],[38,12,13,1.03],
  [42,4,2,.93],[47,0,0],
];
const whalePose: UltimateFx['pose'] = (frame, hits) => poseAt(
  hits > 1 && frame >= WHALE_RETURN[0][0] ? WHALE_RETURN : WHALE_POSE, frame,
);
const drawTsunami: UltimateFx['draw'] = (ctx,layer,frame,v) => {
  const {source,target,ground,dir}=v;
  const back=layer==='back';
  if(back){
    const intensity=Math.sin(frame*Math.PI/ULTIMATE_FX_FRAMES);
    shade(ctx,v,'#21375e',intensity*.37);
    if(!v.reduced){
      const {x,y,w,h}=v.stage;
      ctx.save(); ctx.globalAlpha *= intensity*.17;
      ctx.fillStyle='#3d83b6';
      ctx.fillRect(x,y+h*.64,w,h*.36); ctx.restore();
    }
  }
  for(const [i,mark] of strikeFrames(TSUNAMI,v.hits).entries()){
    const age=frame-mark;
    if(layer==='particles'){
      if(v.hits)scatter(ctx,foam,{x:target.x,y:ground.y-5},age,25+i*8,13);
      continue;
    }
    const windup = i ? 8 : 9;
    if(age < -windup || age > 11)continue;
    const p=age<0?Math.pow(rise(age+windup,windup),1.55):1+age*.036;
    const q=mix({x:source.x-dir*18,y:source.y+7},ground,p);
    const alpha=age<0?.28+p*.72:1-age/12;
    ctx.save(); ctx.globalAlpha *= (back?.68:1)*alpha;
    const scale=.68+Math.min(1,p)*.66+i*.25+Math.max(0,age)*.04;
    wave(ctx,q.x-dir*(back?12:3),q.y-13-(back?15:0),dir,scale*(back?1.1:1));
    if(!back){
      wave(ctx,q.x-dir*29,q.y+8,dir,scale*.60);
      if(age>=0 && v.hits)foam(ctx,target.x+dir*age*5,ground.y+4-age*2,dir,1.15+i*.24+age*.07);
    }
    ctx.restore();
  }
};

const EFFECTS: Partial<Record<string, UltimateFx>> = {
  ult_sky_thunder_dragon: { socket: 'crown', impacts: THUNDER, pose: thunderPose, rearLift: .73, draw: drawThunder },
  ult_coral_lancer_2: { socket: 'weapon', impacts: LANCER, pose: lancerPose, draw: drawLancer },
  ult_dragon: { socket: 'mouth', impacts: [BREATH], pose: frame => poseAt(BREATH_POSE, frame), rearLift: .90, draw: drawBreath },
  ult_chubby2: { socket: 'ground', impacts: [QUAKE], pose: frame => poseAt(QUAKE_POSE, frame), landingShake, rearLift: .51, draw: drawQuake },
  ult_whale: { socket: 'mouth', impacts: TSUNAMI, switchFrame: 24, pose: whalePose, rearLift: .46, rearCompression: .012, draw: drawTsunami },
};

export const ultimateFx = (code: string) => Object.hasOwn(EFFECTS,code) ? EFFECTS[code] : undefined;

export function ultimatePose(spec: UltimateFx, frame: number, hits: number, reduced: boolean, rear = false): UltimatePose {
  const pose = spec.pose(frame, hits);
  // 後方沙洲更靠近畫面上緣，縮短上升動作以保留完整的身形。
  if (rear && pose.lift > 0) {
    pose.heightScale -= pose.lift * (spec.rearCompression ?? 0);
    pose.lift *= spec.rearLift ?? 1;
  }
  if (!reduced) return pose;
  return { advance: pose.advance * .45, lift: pose.lift * .48, heightScale: 1 + (pose.heightScale - 1) * .55 };
}
