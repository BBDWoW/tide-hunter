import {useEffect,useState} from 'preact/hooks';
import catUrl from '../art/companions/ren-idle.webp';
import {fisherCanvas,view} from '../render/scene';
import {bloodSea} from '../render/soul';
import {fx} from '../render/fx';
import {sfx} from '../audio/engine';
import {SceneCanvas} from './layout';

const cat=new Image();
cat.src=catUrl;
export function SoulEnding({done}:{done:()=>void}){
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    const timers=[setTimeout(()=>sfx('hit'),880),setTimeout(()=>sfx('hit'),1380),setTimeout(()=>setReady(true),3150)];
    return ()=>timers.forEach(clearTimeout);
  },[]);
  useEffect(()=>{if(ready)done();},[ready]);
  return <SceneCanvas label="取魂者" draw={(c,t)=>{
    const age=fx.reduce?t*4:t;
    bloodSea(c,fx.reduce?0:t,view.bleed,{player:{x:97,y:104},enemy:{x:158,y:104}});
    for(const catSide of [false,true]){
      const x=catSide?158:97,w=catSide?42:40,h=catSide?46:60,y=103-h;
      const elapsed=age-(catSide?1.38:.88);
      const head=Math.floor(h*(catSide ? .62 : .49));
      const image=catSide?cat:fisherCanvas(false);
      if(!image.width)continue;
      c.save();
      if(elapsed>=0){
        c.beginPath();c.rect(x-w/2,y+head,w,h-head);c.clip();
      }
      c.drawImage(image,0,0,catSide?48:16,catSide?52:24,x-w/2,y,w,h);
      c.restore();
      if(elapsed<0)continue;
      const p=Math.min(1,elapsed/.87);
      c.fillStyle='#ac0528';c.fillRect(x-7,y+head,14,4);
      for(let i=0;i<6;i++)c.fillRect(x-6+2*i,y+head,1,Math.floor(p*(8+i*2)));
      if(!fx.reduce)for(let i=0;i<90;i++){
        const a=i*2.4,d=(10+i%17*2.9)*p;
        const dx=x+Math.cos(a)*d,dy=y+head-9+Math.sin(a)*d-48*p+118*p*p;
        c.fillStyle=i%11===0?'#ffd498':i%3?'#e01036':'#730320';
        c.fillRect(Math.floor(dx),Math.floor(Math.min(dy,105+i%8)),i%4+1,dy>105?1:i%5+1);
      }
    }
    c.fillStyle='rgba(9,0,9,'+Math.max(0,Math.min(1,age-2.04))+')';
    c.fillRect(-view.bleed,0,256+2*view.bleed,144);
  }}/>;
}
