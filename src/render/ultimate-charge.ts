import type { Rect } from './vfx';
import { glow } from './dragonStorm';
import { flash, ring, shard } from './fx-details';

// 蓄力時先收勢，光點從外往內聚集，最後讓位給原本的起手式。
export function drawCharge(c: CanvasRenderingContext2D, r: Rect, q: number, color: string, reduced: boolean) {
  const p = { x:r.x+r.w*.5, y:r.y+(r.h??r.w)*.62 };
  const size = Math.max(16,Math.min(34,r.w*.43));
  c.save();
  c.globalAlpha *= Math.min(1,q*5,(1-q)*7);
  glow(c,p,size*1.8,color,reduced ? .36 : .42+q*.5);
  const foot = { x:p.x, y:r.y+(r.h??r.w)*.94 };
  ring(c,foot,size*(reduced ? 1 : 1.5-.6*q),.23,color);
  if (!reduced) {
    for (let i=0; i<28; i++) {
      const t = (q*1.6+i*.37)%1;
      const u = i*2.4+q*.64;
      const radius = size*(.4+1.64*(1-t)**2);
      const v = { x:p.x+radius*Math.cos(u), y:p.y+radius*Math.sin(u)*.81 };
      if (i%3) shard(c,v,u+Math.PI,2+6*(1-t),1.2,color);
      else flash(c,v.x,v.y,1+2*t,'#fffee7');
    }
    for (let i=0; i<3; i++) ring(c,foot,size*(.8+q*.45),.29,'#fff6ce',i*2.094+q*4,1.1);
  }
  c.restore();
}
