import { glow } from './dragonStorm';
import { flash, shard, ring } from './fx-details';
import { dragonMark } from './dragonStorm';
import type { Cue } from '../game/combo';
import type { Rect } from './vfx';

const colors: Record<Cue, [string, string]> = {
  conduct:['#1477fe','#fffa92'], sacrifice:['#a51156','#ff7e79'],
  overload:['#8256fb','#72fffc'], sprout:['#148c61','#bcff7e'],
  chill:['#328cdd','#cdffff'], shatter:['#657dba','#98edff'], ignite:['#c449e5','#ff983c'],
  spread:['#ff6026','#fff492'], eclipse:['#6931b5','#ffde8a'],
  spark: ['#7f77ff', '#ffe170'], bolt: ['#7361ed', '#ffdd56'], drop: ['#ad6257', '#ffc37b'],
  tide: ['#3589eb', '#6bfff6'], bloom: ['#3dc793', '#ffe89f'], heat: ['#fb4940', '#ffd55b'],
  guard: ['#2f85eb', '#acfaff'], burst: ['#ed785b', '#ffda83'], charge: ['#ba63ff', '#ffde8c'],
};

// 用攻擊本身的命中格定位，像素碎片只在角色輪廓外展開。
export function drawCombo(ctx: CanvasRenderingContext2D, cue: Cue, a: Rect, b: Rect,
  frame: number, impact: number, reduced: boolean, sprite?: string) {
  const [dark, light] = colors[cue];
  const q = frame - impact;
  if (q > 6) return;
  if (!reduced && sprite === 'sky_thunder_dragon' && (cue === 'spark' || cue === 'bolt')) {
    dragonMark(ctx, { x: b.x + b.w / 2, y: b.y + (b.h ?? b.w) / 2 }, q, cue === 'bolt');
    return;
  }
  const self = cue === 'guard', r = self || q < -1 ? a : b;
  const x = r.x + r.w / 2, y = r.y + (r.h ?? r.w) / 2;
  const box = (px: number, py: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color; ctx.fillRect(Math.round(px), Math.round(py), w, h);
  };
  ctx.save();
  ctx.globalAlpha *= Math.min(1, (6 - q) / 3, (frame + 1) / 3);
  if (reduced) {
    if (q >= 0) for (const dir of [-1, 1]) box(x + dir * r.w * .43, y - 2, 2, 5, light);
    ctx.restore(); return;
  }
  if (cue==='overload' || cue==='conduct' || cue==='sacrifice' || cue==='sprout') {
    if (q>=0) {
      const t=q/6, sx=a.x+a.w/2, sy=a.y+(a.h??a.w)/2;
      for(let i=0;i<16;i++) {
        const angle=i*Math.PI/8, dx=Math.cos(angle), dy=Math.sin(angle);
        const px=x+dx*r.w*.52, py=y+dy*r.w*.36;
        if (cue==='overload') {
          const step=(i%3-1)*t*20;
          box(px+step,py,4+i%7,2,dark);box(px+step+3,py-2,3,2,light);
        } else if (cue==='conduct') {
          if(i%2) continue;
          for(let j=0;j<12;j++){
            const d=j+4*t, k=(j%5-2)*1.2;
            box(px+dx*d-dy*k,py+dy*d+dx*k,2,2,j%5?light:dark);
          }
          flash(ctx,px,py,4*(1-t),light);
        } else if (cue==='sacrifice') {
          const u=Math.min(1,t*1.25), p={x:px+(sx-px)*u,y:py+(sy-py)*u-Math.sin(u*Math.PI)*(8+i%5*4)};
          glow(ctx,p,6,dark,.6);box(p.x,p.y,3,4,dark);box(p.x,p.y,1,2,light);
        } else {
          const leaf={x:sx+dx*(a.w*.37+7*t),y:sy+dy*10+9-t*(11+i%4*4)};
          shard(ctx,leaf,angle+t,6,2,dark);shard(ctx,leaf,angle+t,5,1,light);
          if (i%4===0) flash(ctx,leaf.x,leaf.y-3,3,light);
        }
      }
    }
    ctx.restore(); return;
  }
  // 只在命中後展開，讓碎片與月環留在受擊者輪廓外。
  if (cue==='chill' || cue==='shatter' || cue==='ignite' || cue==='spread' || cue==='eclipse') {
    if(q>=0){
      const t=q/6, radius=r.w*.42;
      if(cue==='eclipse'){
        ring(ctx,{x,y},radius+4*t,.98,light,-Math.PI*.4+t,4.4);
        ring(ctx,{x,y},radius+2+5*t,.98,dark,1-t,4);
      }
      for(let i=0;i<24;i++){
        const angle=i*Math.PI/12+(cue==='spread'?t*1.5:0);
        const d=radius+(cue==='chill'?1-t:Math.sqrt(t))*(6+i%6*3);
        const rise=cue==='ignite'||cue==='spread'?t*21:0;
        const p={x:x+Math.cos(angle)*d,y:y+Math.sin(angle)*d*(cue==='eclipse' ? .98 : .7)-rise};
        const color=i%2?light:dark;
        if(i%4===0)glow(ctx,p,12,color,.6*(1-t));
        if(cue==='eclipse'||(cue==='chill'&&i%2)) flash(ctx,p.x,p.y,3*(1-t),color);
        else shard(ctx,p,cue==='spread'?angle-1.2:angle, (4+i%6)*(1-t),1+i%3*.4,color);
      }
    }
    ctx.restore();return;
  }
  if ((cue === 'bolt' || cue === 'spark') && q >= -2 && q < 2) {
    for (const dir of [-1, 1]) {
      const start = b.x + b.w / 2, end = b.y + (b.h ?? b.w) * .52;
      for (let i = 0; i < 22; i++) {
        const dx = dir * (22 - i + (i % 6) * 1.8);
        const dy = end - (22 - i) * (cue === 'bolt' ? 4 : 2);
        if (i > 0 && i % 6 === 0) {
          const corner = start + dx + (dir === -1 ? -10 : 0);
          box(corner, dy - 1, 11, 4, dark);
          box(corner, dy, 11, 2, light);
          box(corner, dy + 1, 10, 1, '#fffde0');
        }
        box(start + dx - 2, dy, 5, 5, dark);
        box(start + dx - 1, dy, 3, 4, light);
        box(start + dx, dy, 1, 4, '#fffde0');
      }
    }
  }
  const k = Math.max(0, q);
  const count = cue === 'bolt' || cue === 'heat' ? 22 : 14;
  for (let i = 0; i < count; i++) {
    const angle = i * Math.PI * 2 / count + frame * (cue === 'tide' || cue === 'charge' ? .21 : .055);
    const radius = r.w * .36 + (q < 0 ? -q * 1.6 : k * (2 + i % 4));
    const px = x + Math.cos(angle) * radius;
    let py = y + Math.sin(angle) * radius * (self ? 1 : .66);
    if (cue === 'drop') py = y + r.w * .38 - Math.sin(k * .56) * (i % 5) * 3;
    if (cue === 'heat' || cue === 'bloom') py -= k * 2;
    const size = i % 3 === 0 ? 3 : 2;
    box(px - 1, py, size + 1, size, dark);
    box(px, py - 1, size, cue === 'heat' ? 5 : size, light);
    if (cue === 'bloom') box(px + 2, py - 2, 2, 2, '#fda3ba');
    if (i % 3 === 0) {
      box(px + 1, py - 2, 1, 5, '#fffce2'); box(px - 1, py, 5, 1, '#fffce2');
    }
  }
  ctx.restore();
}
