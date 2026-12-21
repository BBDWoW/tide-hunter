import { useEffect, useRef } from 'preact/hooks';
import type { ClashCast } from '../game/battle';
import { glow } from '../render/dragonStorm';
import { pixel, pixelArc } from '../render/skill-fx-helpers';
import { Sprite } from './components';

export function Clash({ casts, ms, reduced }: {casts:[ClashCast,ClashCast]; ms:number; reduced:boolean}) {
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const c=ref.current!.getContext('2d')!, start=performance.now();
    let raf=0;
    const draw=(now:number)=>{
      const t=reduced ? .72 : Math.max(0,Math.min(1,(now-start)/ms));
      const charge=Math.min(1,t/.4), travel=Math.min(1,Math.max(0,(t-.38)/.19));
      const burst=Math.max(0,(t-.57)/.43);
      const cx=192 + (casts[0].rate-75)*1.55*Math.sin(Math.PI*burst);
      c.clearRect(0,0,384,216);
      for (const [i,{color}] of casts.entries()) {
        const dir=i ? -1 : 1, origin=192-dir*76;
        const x=origin+(cx-origin)*travel;
        for (let j=0;j<40;j++) {
          const u=(t*2+j*.137)%1;
          const px=origin-dir*(68+u*52),py=102+Math.sin(j*45)*(35+j%58);
          pixel(c,color,px,py,1+u*8,1);
        }
        if (travel>0) {
          const left=Math.min(origin,x),w=Math.abs(origin-x);
          for(let j=0;j<15;j++){
            const y=102+Math.sin(j*12+now*.014)*j*.72;
            pixel(c,j<4?'#fff':color,left,y,w,2);
          }
        }
        glow(c,{x,y:102},22+charge*28,color,.85);
        for(let j=0;j<6;j++){
          const r=6+charge*11+j%3*4;
          pixelArc(c,{x,y:102},r*.73,r,j*1.047+dir*t*11,.82,j%2?color:'#fff',2);
        }
        for(let j=0;j<25;j++){
          const q=j*2.4+dir*t*5, d=(1-(t*3+j*.19)%1)*42;
          pixel(c,j%3?color:'#fff',x+Math.cos(q)*d*.6,102+Math.sin(q)*d,2,2);
        }
      }
      if (burst>0) {
        const u=Math.sqrt(burst);
        glow(c,{x:cx,y:102},86*(1-burst),'#ffffff',1);
        for(let j=0;j<72;j++) {
          const a=j*2.4, d=u*(40+j*13%119), color=j%3?casts[j%2].color:'#fff';
          const x=cx+Math.cos(a)*d,y=102+Math.sin(a)*d*.85;
          for(let k=0;k<8*(1-burst);k++)pixel(c,color,x-k*Math.cos(a),y-k*Math.sin(a),2,2);
        }
        pixelArc(c,{x:cx,y:102},115*u,79*u,0,Math.PI*2,'#fff',1);
      }
      if(t<1 && !reduced) raf=requestAnimationFrame(draw);
    };
    draw(start);
    return ()=>cancelAnimationFrame(raf);
  },[casts,ms,reduced]);
  return <div class={'tide-clash'+(reduced?' quiet':'')} style={{'--duration':ms+'ms'}}>
    {casts.map((cast,i)=><div class={'clash-half side'+i} style={{'--aura':cast.color}} key={i}>
      <Sprite size={430} form={cast.form} flip={i===1} mutant={cast.mutant}/>
      <b>{cast.name}</b>
      <small><span>保留傷害</span> {cast.rate}%</small>
    </div>)}
    <canvas width={384} height={216} ref={ref}/>
    <strong>大招對撞</strong>
  </div>;
}
