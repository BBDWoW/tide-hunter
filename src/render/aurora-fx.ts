// 極光和雪霧以色帶、稜面與風向區分，在亮色冰景也留有清楚的外緣。
import { direction, pixel, pixelStroke, tile, travel, type AnimatedFx, type FxLayer, type FxPoint } from './skill-fx-helpers';

const FROST = { d: '#365682', b: '#6495bf', a: '#96dced', w: '#ecffff' };
const snow = tile([
  '..........d..........', '.........dad.........', '........dawd.........',
  '...d...dawabd..d....', '..dad.dawahdddad....', '.dawadawahdaawad....',
  'dawaawaaawaaawad....', '.ddbbdawahddbbd.....', '......dawad.........',
  '.......dbd..........', '........d...........',
], { ...FROST, h: '#c6f1f4' });
const flurry = tile([
  '.........................dd....', '...........ddd.........ddad....',
  '.........ddaaadd...dddaawad....', '.....ddddaaawdd.ddaawaawabd....',
  '...ddbaaaawwd..daawwaawabd.....', '.ddbaawawabd...daawwaabdd..dd..',
  'dbaawaaabdd....daawabbdd..daad.', '.ddbbddddd..dddaabddd...bbawad.',
  '......dddddddabbddd...ddbabdd..', '...ddddbabbddddd...dddbaadd....',
  '......dddddd........dddddd.....',
], FROST);
const prism = tile([
  '........ddd..........', '......ddmwd.........', '....ddmmwhmd...d....',
  '..ddmmwwhmvdd.dhd...', 'ddmwhhhhmvvvddhmd...',
  'dhhhmdhhmvvddhmd....', '.dddddmhvd..ddd.....', '.....dvvdd..........',
  '......ddd...........',
], { d: '#4d5290', v: '#8f80c7', m: '#70bbce', h: '#bdedd5', w: '#fff2bc' });

const CRYSTALS = [[-.88,-.6],[-.62,-1.04],[-.14,-1.11],[.51,-1.02],[.99,-.58],[1.1,.03],[.55,.34],[-.72,.4]] as const;
function snowBurst(ctx: CanvasRenderingContext2D, p: FxPoint, hit: number, dir: number, span: number) {
  ctx.globalAlpha *= 1 - hit / 9;
  for (const [i, [x,y]] of CRYSTALS.entries()) {
    const px = p.x + dir * x * (span + hit * 3), py = p.y + y * (span + hit * 2) + hit * hit * .42;
    if (i % 3 === 0) snow(ctx, px, py, dir, .31 + i * .016);
    else pixel(ctx, i % 2 ? FROST.w : FROST.a, px, py, 2);
  }
}

const BEAM = 5;
function drawIcebeam(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean) {
  const hit = frame - BEAM, dir = direction(source, target);
  if (layer === 'front' && frame < 2) snow(ctx, source.x, source.y, dir, .49 + frame * .22);
  if (layer === 'front' && frame >= 2 && hit < 4) {
    const end = travel(source, target, [.22,.52,.78,1,1,1,.99][frame-2]);
    const start = travel(source, target, hit > 0 ? [.0,.16,.48,.7][hit] : 0);
    ctx.globalAlpha *= hit < 0 ? 1 : [1,.85,.64,.34][hit];
    pixelStroke(ctx, [start,end], FROST.d, 8);
    pixelStroke(ctx, [start,end], FROST.a, 5);
    pixelStroke(ctx, [start,end], FROST.w, 2);
    if (hit >= 0 && !missed) {
      snow(ctx, target.x, target.y, dir, 1.27 - hit * .12);
      if (hit === 0) pixel(ctx, FROST.w, target.x - 5, target.y - 2, 11, 4);
    }
  } else if (layer === 'particles' && hit >= 0 && !missed) snowBurst(ctx, target, hit, dir, 12);
}

const PRISM = 6;
function drawAurorabeam(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean) {
  const hit = frame - PRISM, dir = direction(source, target);
  if (layer === 'front' && (hit < 0 || (missed && hit < 2))) {
    const progress = [0,.07,.21,.4,.6,.81,1,1.13][frame];
    const lead = travel(source, target, progress, 10);
    if (hit >= 0) ctx.globalAlpha *= hit ? .33 : .68;
    prism(ctx, lead.x, lead.y, dir, .72 + frame * .12);
    if (frame >= 2) {
      const tail = travel(source, target, progress - .15, 3);
      prism(ctx, tail.x, tail.y + 4, dir, .72);
    }
  } else if (hit >= 0 && !missed) {
    if (layer === 'front' && hit <= 4) {
      ctx.globalAlpha *= [1,.95,.77,.55,.31][hit];
      for (const [i,[x,y]] of CRYSTALS.entries()) {
        if (i % 2 === 0) prism(ctx,target.x + dir*x*(7+hit*4),target.y+y*(7+hit*3),i%3?dir:-dir,.83-hit*.09);
      }
      if (hit === 0) pixel(ctx,'#fff2bc',target.x-3,target.y-2,7,4);
    } else if (layer === 'particles') snowBurst(ctx,target,hit,dir,14);
  }
}

const BLIZZARD = 7;
function drawBlizzard(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean) {
  const hit = frame-BLIZZARD, dir = direction(source,target);
  if (layer === 'front' && hit < 0) {
    const advance = [0,.05,.14,.25,.4,.59,.8][frame];
    const q = travel(source,target,advance);
    flurry(ctx,q.x,q.y-3,dir,.53+frame*.17);
    if (frame>1) flurry(ctx,q.x-dir*17,q.y+8,dir,.56+frame*.11);
  } else if (hit >= 0 && !missed) {
    if (layer === 'back' && hit <= 5) {
      ctx.globalAlpha *= .64 - hit*.075;
      flurry(ctx,target.x+dir*hit*5,target.y-14,dir,1.88+hit*.14);
    } else if (layer === 'front' && hit <= 5) {
      ctx.globalAlpha *= [1,.95,.84,.67,.48,.28][hit];
      for (const [i,y] of [-10,3,13].entries()) flurry(ctx,target.x+dir*(hit*6-i*13),target.y+y,dir,1.8-i*.26);
      if (hit===0) pixel(ctx,FROST.w,target.x-4,target.y-3,9,6);
    } else if (layer === 'particles') snowBurst(ctx,target,hit,dir,21);
  }
}

const CURTAIN = 7;
const CURTAIN_COLORS = [
  ['#706ab8', '#9992db', '#c8bdf0'],
  ['#4e81ba', '#77bfd7', '#b6e5e1'],
  ['#4c9f9e', '#7bd9b9', '#d3f2bd'],
] as const;
function drawAuroraveil(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, _miss: boolean, dir: number) {
  const hit = frame-CURTAIN;
  const center = travel(source,target,.5), width = Math.abs(target.x-source.x)*(.17+Math.min(frame,9)*.028);
  if (layer === 'back') {
    const strength = ctx.globalAlpha * (frame < 7 ? .44 + frame * .065 : [.89,.82,.71,.62,.53,.46,.32,.17,.1][hit]);
    // 主色帶以相鄰的像素列鋪開，淺色光緣留在下沿。
    for (let i = 0; i < 37; i++) {
      const t = i / 36, fold = Math.sin(i * .27 + frame * .23);
      const x = center.x + (2 * t - 1) * width;
      const bottom = center.y - 47 + Math.round(fold * 9);
      const height = 13 + Math.round((1 + fold) * 6 + Math.min(frame, 8) * 1.1);
      const block = Math.max(2, Math.ceil(width / 18));
      const [dim, mid, edge] = CURTAIN_COLORS[Math.min(2, Math.floor((i + frame % 3) / 12))];
      const taper = Math.min(1, Math.sin(Math.PI * t) * 2.2);
      ctx.globalAlpha = strength * taper * .29;
      pixel(ctx, dim, x, bottom - height, block, height);
      ctx.globalAlpha = strength * taper * .48;
      pixel(ctx, mid, x, bottom - height * .65, block, Math.ceil(height * .65));
      ctx.globalAlpha = strength * taper * .74;
      pixel(ctx, edge, x, bottom - 4, block, i % 4 === 1 ? 4 : 3);
    }
  } else if (layer === 'front') {
    ctx.globalAlpha *= hit<0 ? .56+frame*.06 : Math.max(.18,1-hit*.1);
    for (let i=0;i<4;i++) {
      const q=travel(source,target,.08+i*.27);
      prism(ctx,q.x+dir*(frame%3-1)*4,q.y-29+i*2,dir,.46+i*.06+Math.min(7,frame)*.045);
    }
    if (hit===0) pixel(ctx,'#e4ffd1',center.x-7,center.y-35,15,3);
  } else if (hit>=0) snowBurst(ctx,{x:center.x,y:center.y-32},hit,dir,19);
}

export const AURORA_FX: Partial<Record<string,AnimatedFx>> = {
  icebeam: { frames: 14, frameMs: 55, hitFrame: BEAM, socket: 'mouth', draw: drawIcebeam },
  aurorabeam: { frames: 15, frameMs: 54, hitFrame: PRISM, socket: 'crown', draw: drawAurorabeam },
  blizzard: { frames: 16, frameMs: 56, hitFrame: BLIZZARD, socket: 'mouth', draw: drawBlizzard },
  auroraveil: { frames: 16, frameMs: 56, hitFrame: CURTAIN, socket: 'ground', targetSocket: 'ground', draw: drawAuroraveil },
};
