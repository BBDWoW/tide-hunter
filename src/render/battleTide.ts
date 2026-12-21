import type { tideAt } from '../game/tideCycle';
import { pixel } from './skill-fx-helpers';

export type TideName = ReturnType<typeof tideAt>['name'];

// 在地形及角色之前畫浪脊。以背景自己的水線定位，特殊海域保留原色。
export function battleTide(c:CanvasRenderingContext2D, phase:TideName, t:number,
  water:number, bleed:number, base:string, special:boolean) {
  if (phase==='平潮') return;
  const full=phase==='滿潮', ebb=phase==='退潮';
  const tint=full?'#ffc05b':ebb?'#ad84ee':'#40f8e6';
  const foam=full?'#fff6c0':ebb?'#e2ceff':'#b4fffc';
  const speed=ebb?-8:full?22:15;
  const x0=-bleed, width=256+bleed*2;
  c.save();
  c.globalAlpha=special ? .68 : 1;
  const sky=c.createLinearGradient(0,0,0,144);
  sky.addColorStop(0,tint+'48');
  sky.addColorStop(water/144,tint+'14');
  sky.addColorStop(1,ebb?'#29145555':full?'#146b9850':'#118e9e44');
  c.fillStyle=sky;
  c.fillRect(x0,0,width,144);
  const shadow=base+'2e', glint=foam+'99';
  for(let i=0;i<(full?5:3);i++) {
    const y=water+3+i*(full?15:23)+(ebb?8:0);
    const k=full?2+i*.4:ebb?1:2;
    for(let x=x0;x<x0+width;x+=3) {
      const u=(x-t*speed*(1+i*.1))*(.065+.007*i)+i*2.7;
      const swell=Math.cos(u)+.45*Math.sin(u*2-1)+.3*Math.sin(x*.13+t);
      const h=Math.round(y-k*swell);
      const breakUp=Math.sin(.16*x+3*i-t)+Math.cos(.09*x-i+t*.7);
      if (breakUp<-.65) continue;
      if(swell>-.4) pixel(c,shadow,x,h+1,3,2+i%2);
      if(swell>.26) pixel(c,glint,x,h,3,1);
      if(swell>.92 && breakUp>.2) {
        pixel(c,foam,x+1,h-1,2,1);
        if(!ebb && x%4===0) pixel(c,foam,x+2,h-2-Math.floor(2*Math.sin(u+t*2)),1,1);
      }
    }
  }
  // 金色飛沫向上揚起，退潮的碎光隨回流下沉。
  for(let i=0;i<(full?26:14);i++) {
    const z=(i*.618+t*.42)%1;
    const x=Math.floor(i*127%width+x0+z*speed);
    const y=water+12+i*29%56+(ebb?z:-z)*21;
    c.globalAlpha=.8*Math.sin(Math.PI*z);
    pixel(c,foam,x,y,3,1);
    if(full)pixel(c,foam,x+1,y-1,1,3);
  }
  c.restore();
}
