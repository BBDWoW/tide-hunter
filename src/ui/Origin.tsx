import { drawJelly, prism } from '../render/origin-glass';
import {useEffect,useRef,useState} from 'preact/hooks';
import {originScore,sfx} from '../audio/engine';
import {ensureSprite,spriteArt} from '../render/art';
import {crystals,ORIGIN} from '../data/origin';
import {fuse,glowing,fusionReady,canPickFusion} from '../game/fusion';
import {markSeen,saveRun,type RunState} from '../game/run';
import {Sprite} from './components';
import './Origin.css';

const clamp=(x:number)=>Math.min(1,Math.max(0,x));
export function OriginMovie({mode,forms,done}:{mode:'hint'|'join'|'split';forms:string[];done:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),canvas=useRef<HTMLCanvasElement>(null);
  const finish=useRef(done);finish.current=done;
  useEffect(()=>{
    const dlg=dialog.current!,cv=canvas.current!,c=cv.getContext('2d')!;
    dlg.showModal();
    let id=0,closed=false,stop:(()=>void)|undefined;
    const hint=mode==='hint',split=mode==='split';
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration=hint?2.8:split?3.3:15;
    let lastTime=0;
    const jelly={lunge:0,shake:0,flip:false,flash:0,enter:0};
    const paint=(t:number)=>{
      const w=cv.width,h=cv.height,x=w/2,y=h*.46;
      c.clearRect(0,0,w,h);c.imageSmoothingEnabled=false;
      const light=(px:number,py:number,r:number,color:string)=>{
        const g=c.createRadialGradient(px,py,0,px,py,r);
        g.addColorStop(0,color);g.addColorStop(1,color+'00');
        c.fillStyle=g;c.fillRect(px-r,py-r,r*2,r*2);
      };
      const sprite=(key:string,px:number,py:number,size:number,opacity=1)=>{
        const art=spriteArt(key);if(!art||opacity<=0)return;
        c.save();c.globalAlpha=clamp(opacity);
        const rect={x:Math.round(px-size/2),y:Math.round(py-size/2),w:size};
        jelly.enter=split?1:clamp((t-10.3)/1.1);
        const animated=key===ORIGIN&&drawJelly(c,rect,jelly,reduced?0:t,t-lastTime,false,Math.floor(t*2),spriteArt,reduced);
        if(!animated)c.drawImage(art.img,Math.floor(t*2)%art.frames*art.size,0,art.size,art.size,rect.x,rect.y,size,size);
        if(key===ORIGIN)lastTime=t;
        c.restore();
      };
      if(!hint){
        c.fillStyle='#06051c';c.fillRect(0,0,w,h);
        light(x,y,158,'#441e83');
        for(let i=0;i<300;i++){
          const a=i*2.4+t*.025,r=8+(i*7.73)%285;
          c.fillStyle=i%5?'#9489d8':'#ffe8ac';
          c.fillRect(Math.floor(x+Math.cos(a)*r),Math.floor(y+Math.sin(a)*r),1,1+Number(Math.sin(t*3+i)>.88));
        }
        for(let j=0;j<3;j++){
          c.save();c.translate(x,y);c.rotate(t*.18*(j===1?-1:1));c.strokeStyle=['#9677bf','#f6c36d','#8267ad'][j];
          c.setLineDash(j===1?[1,5]:[28,3]);c.beginPath();c.arc(0,0,89+j*13,0,Math.PI*2);c.stroke();c.restore();
        }
      }
      const crush=clamp((t-7.3)/2.05),nova=clamp((t-9.35)*1.65);
      if(split)sprite(ORIGIN,x,y,125,1-t);
      else if(!hint){
        sprite('origin_spirit',x,y,206+Math.round(crush*86),clamp(t-5.3)*(1-nova));
        if(t>7.3 && t<9.35){
          const spirit=spriteArt('origin_spirit');
          if(spirit)for(const dx of [-1,1])for(const dy of [-1,1]){
            const dist=(1-crush**2)*86;
            c.drawImage(spirit.img,dx<0?2:99,dy<0?30:60,27,35,x+dx*(dist+12)-24,y+dy*(dist*.42+12)-31,48,62);
          }
        }
        if(t>9.35 && t<11.5){
          for(let j=0;j<80;j++){
            const a=j*2.4,r=(t-9.35)*(55+j%22*7);
            c.fillStyle=j%2?'#ffe2a1':'#dad4ff';
            c.fillRect(Math.round(x+r*Math.cos(a)),Math.round(y+r*Math.sin(a)),2,2);
          }
        }
        if(t>10.3)sprite(ORIGIN,x,y+Math.sin(t*3)*3,Math.round(64+108*clamp((t-10.3)*.8)),(t-10.3)*2);
      }
      forms.slice(0,4).forEach((form,j)=>{
        const a=j*Math.PI/2+Math.PI/4+(hint||split||reduced?0:Math.min(t,9.35)**2*.15);
        const radius=hint?70:split?clamp(t-.2)*89:t>10?clamp(t-10.5)*103:88*(1-crush);
        const px=Math.round(x+Math.cos(a)*radius),py=Math.round(y+Math.sin(a)*radius);
        if(!hint&&!split&&t>10.3){
          if(t>10.55)prism(c,px,py+14,form,Math.sin(t+j)*.4,1.45*clamp(t-10.55),false);
          return;
        }
        const color=crystals[form].color;
        light(px,py,23+Math.sin(t*5+j)*5,color);
        if(hint)return;
        const dissolve=split?clamp(1.6-t):clamp(t-3.2-j*.24);
        sprite(form,px,py,56,1-dissolve);
        if(dissolve>0){
          c.save();c.globalAlpha=dissolve;c.translate(px,py);
          for(let k=0;k<24;k++){
            const ang=k*2.4+t,dist=8+((k+t*5)%17)*(1-dissolve)*2;
            c.fillStyle=color;c.fillRect(Math.round(Math.cos(ang)*dist),Math.round(Math.sin(ang)*dist),2,2);
          }
          prism(c,0,0,form,Math.sin(t+j)*.4,1.24,false);c.restore();
        }
      });
      if(!hint&&!split&&t>9.35&&t<10.9){
        c.globalAlpha=(1-clamp(t-9.9))*(reduced?.3:1);
        light(x,y,12+nova*470,'#fff5cf');c.globalAlpha=1;
      }
      dlg.classList.toggle('reveal',hint||split?t>.8:t>11.85);
    };
    Promise.all([...forms,ORIGIN,'origin_spirit','origin_guard','origin_body'].map(key=>ensureSprite(key))).then(()=>{
      if(closed)return;
      stop=originScore(mode);
      const start=performance.now();
      let boom=false;
      const frame=(now:number)=>{
        const t=(now-start)/1000;
        if(t>=duration){finish.current();return;}
        if(!boom&&t>=9.35){sfx('super');boom=true;}
        paint(t);id=requestAnimationFrame(frame);
      };frame(start);
    });
    return ()=>{closed=true;cancelAnimationFrame(id);stop?.();dlg.close();};
  },[]);
  return <dialog ref={dialog} class={'origin-film '+mode} onCancel={e=>e.preventDefault()}>
    <canvas width={320} height={400} ref={canvas}/>
    <div aria-live="polite">{mode==='hint'?'史萊姆看起來怪怪的……':mode==='split'?'✦ 始源祝福':<><small>萬物初生之時</small>UR 始祖。布格諾諾</>}</div>
  </dialog>;
}
export function FusionChoice({run,change}:{run:RunState;change:()=>void}){
  const list=glowing(run);
  const [pick,set]=useState<string[]>([]);
  const [error,fail]=useState(false);
  if(!fusionReady(run))return null;
  function join(ids:string[]){
    const next={...run};
    if(!fuse(next,ids))return;
    if(!saveRun(next)){fail(true);return;}
    Object.assign(run,next);delete run.glow;delete run.glowGroups;delete run.glowNotice;delete run.glowPaused;
    markSeen(ORIGIN);
    change();
  }
  return <div class="fusion-choice">
    {list.length>4 && list.map(m=><button key={m.uid} class="chip-btn" aria-pressed={pick.includes(m.uid)}
      disabled={!pick.includes(m.uid)&&!canPickFusion(run,[...pick,m.uid])}
      onClick={()=>set(pick.includes(m.uid)?pick.filter(x=>x!==m.uid):[...pick,m.uid])}><Sprite form={m.form} size={36}/></button>)}
    <button class="chip-btn origin-glow" disabled={list.length>4&&(pick.length!==4||!canPickFusion(run,pick))} onClick={()=>join(list.length===4?list.map(m=>m.uid):pick)}>？？？</button>
    {error&&<span>存檔失敗</span>}
  </div>;
}
