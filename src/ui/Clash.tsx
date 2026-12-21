import { useEffect, useRef } from 'preact/hooks';
import type { ClashCast } from '../game/battle';
import { glow } from '../render/dragonStorm';
import { pixel, pixelArc } from '../render/skill-fx-helpers';
import { Sprite } from './components';

export function Clash({ casts, ms, reduced }: {casts:[ClashCast,ClashCast]; ms:number; reduced:boolean}) {
  const sky=useRef<HTMLCanvasElement>(null);
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const c=ref.current!.getContext('2d')!, start=performance.now();
    const bg=sky.current!.getContext('2d')!;
    let raf=0;
    const draw=(now:number)=>{
      const t=reduced ? .72 : Math.max(0,Math.min(1,(now-start)/ms));
      const charge=Math.min(1,t/.4), travel=Math.min(1,Math.max(0,(t-.38)/.19));
      const burst=Math.max(0,(t-.57)/.43);
      const cx=192 + (casts[0].rate-75)*.92*Math.sin(Math.PI*burst);
      // 遠景星塵與折射光帶置於角色後方，直式延伸至上下邊界。
      bg.clearRect(0,0,256,384);
      for(const [i,{color}] of casts.entries()) {
        const dir=i?-1:1;
        bg.save();
        bg.globalAlpha=.34;
        glow(bg,{x:128-dir*92,y:185},133,color,.85);
        for(let j=0;j<112;j++){
          const u=(j*.618+j*j*.013+t*(.24+j%7*.05))%1, y=(j*79+31*i)%384;
          const x=128-dir*(1-u)*132;
          const len=1+Math.floor((1-u)*(5+charge*12));
          bg.globalAlpha=(.15+.52*Math.sin(u*Math.PI))*(j%3 ? .48 : 1);
          pixel(bg,j%7?color:'#fff',x,y,len,1);
          if(j%7===0) pixel(bg,color,x+1,y-1,1,3);
        }
        for(const sign of [-1,1]) for(let j=0;j<5;j++){
          const d=38+((t*100+34*j)%170);
          bg.globalAlpha=.24*(1-d/210);
          pixelArc(bg,{x:128,y:180},d*.8,d,sign*1.57-dir*.36,.72,color,2);
        }
        bg.restore();
      }
      c.clearRect(0,0,384,216);
      for (const [i,{color}] of casts.entries()) {
        const dir=i ? -1 : 1, origin=192-dir*53;
        const x=origin+(cx-origin)*travel;
        for (let j=0;j<40;j++) {
          const u=(t*2+j*.137)%1;
          const px=origin-dir*(68+u*52),py=102+Math.sin(j*45)*(35+j%58);
          pixel(c,color,px,py,1+u*8,1);
        }
        if (travel>0) {
          const left=Math.min(origin,x),w=Math.abs(origin-x);
          for(let j=0;j<11;j++){
            const y=102+Math.sin(j*12+now*.014)*j*.72;
            pixel(c,j<2?'#fff':color,left,y,w,1);
          }
        }
        glow(c,{x,y:102},10+charge*18,color,.56);
        for(let j=0;j<6;j++){
          const r=5+charge*9+j%3*3;
          pixelArc(c,{x,y:102},r*.73,r,j*1.047+dir*t*11,.82,j%2?color:'#fff',2);
        }
        for(let j=0;j<25;j++){
          const q=j*2.4+dir*t*5, d=(1-(t*3+j*.19)%1)*42;
          pixel(c,j%3?color:'#fff',x+Math.cos(q)*d*.6,102+Math.sin(q)*d,2,2);
        }
      }
      if (burst>0) {
        const u=Math.sqrt(burst);
        glow(c,{x:cx,y:102},42*(1-burst),'#fff4bf',.65);
        for(let j=0;j<72;j++) {
          const a=j*2.4, d=u*(45+j*13%122), color=j%3?casts[j%2].color:'#fff';
          const x=cx+Math.cos(a)*d*.68,y=102+Math.sin(a)*d*1.14;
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
    <canvas class="clash-sky" width={256} height={384} ref={sky}/>
    {casts.map((cast,i)=><div class={'clash-half side'+i} style={{'--aura':cast.color}} key={i}>
      <Sprite size={384} form={cast.form} flip={i===1} mutant={cast.mutant}/>
      <b>{cast.name}</b>
      <small><span>保留傷害</span> {cast.rate}%</small>
    </div>)}
    <canvas class="clash-impact" width={384} height={216} ref={ref}/>
    <strong>大招對撞</strong>
  </div>;
}
