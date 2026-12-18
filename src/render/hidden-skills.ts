import { glow } from './dragonStorm';
import { pixel, type AnimatedFx } from './skill-fx-helpers';
import type { Rect } from './vfx';

type C = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const motifs = [
  ['verdigris_bell', '#34ddce', '#ffce57', 'bell_hit bell_mute bell_wall bell_repeat'],
  ['dawn_whale', '#ff9fb9', '#96ecff', 'cloud_wing cloud_dew cloud_reverse cloud_dive'],
  ['jade_eel', '#26ff9a', '#57e5ff', 'bone_bite bone_drain bone_bind bone_offer'],
  ['red_pupil', '#ff214d', '#cf7aff', 'gaze_ray gaze_drain gaze_fear gaze_peek'],
  ['hour_dragon', '#ffaa23', '#6bfff2', 'time_cut time_back time_stop time_future'],
];
function disc(c: C, x: number, y: number, r: number, color: string, squash = 1) {
  c.fillStyle = color;
  for (let i = -r; i <= r; i++) {
    const w = Math.round(Math.sqrt(r*r-i*i));
    c.fillRect(Math.round(x)-w, Math.round(y+i*squash), w*2+1, 1);
  }
}
// 以小圖騰表示累積量，亮心與暗邊在各海域都保留對比。
function emblem(c: C, k: number, x: number, y: number, phase: number) {
  const [,a,b] = motifs[k];
  glow(c,{x,y},10,a,.48);
  disc(c,x,y,4,'#191636',k === 3 ? .65 : 1);
  if (k === 0) {
    pixel(c,b,x-2,y-2,5,4); pixel(c,b,x-3,y+2,7); pixel(c,a,x,y+3);
  } else if (k === 1) {
    disc(c,x,y-1,2,b); disc(c,x,y+1,3,a,.5); pixel(c,'#fff',x-3,y,6);
  } else if (k === 2) {
    for(let i=0;i<7;i++) pixel(c,a,x-2+Math.floor(i/3)+Math.sin(phase+i*.6),y+2-i,5-Math.floor(i*.66));
    pixel(c,b,x-1,y,3,3);
  } else if (k === 3) {
    disc(c,x,y,3,a,.6); pixel(c,'#35042c',x,y-2,1,5);
  } else {
    disc(c,x,y,3,a); disc(c,x,y,2,'#53235a');
    pixel(c,b,x,y-2,1,3); pixel(c,b,x,y,3);
  }
  pixel(c,'#fff',x-1,y-1);
}
export function drawSeaMarks(c:C,r:Rect,form:string,n:number,t:number,alpha:number) {
  if (!n) return;
  const k=motifs.findIndex(row=>row[0]===form);
  if(k<0) return;
  c.save(); c.globalAlpha *= alpha;
  for(let i=0;i<n;i++) {
    const offset=i-(n-1)/2;
    emblem(c,k,r.x+r.w/2+offset*12,r.y+(r.h??r.w)*.99-offset*offset*1.4+Math.sin(t*3+i)*1.5,t*5+i);
  }
  c.restore();
}
export function drawSkySea(c:C,w:number,h:number,t:number,bleed:number) {
  c.save();
  const sky=c.createLinearGradient(0,0,0,h*.7);
  sky.addColorStop(0,'#594cbd99');sky.addColorStop(.48,'#ff92ab88');sky.addColorStop(1,'#ffe49b00');
  c.fillStyle=sky;c.fillRect(-bleed,0,w+2*bleed,h);
  for(let j=0;j<3;j++){
    c.globalAlpha=.28+j*.09;
    for(let x=-bleed-48+(t*(2+j))%48;x<w+bleed+48;x+=48){
      const y=h*(.19+j*.057);
      for(let i=0;i<5;i++){
        const r=[10,15,20,11,9][i];
        disc(c,x+i*10,y,r,'#fff3cf',.55);
        disc(c,x+i*10,y+2,r,['#cbabeb','#ffbbcc','#ffdec1'][j],.55);
      }
    }
  }
  c.restore();
}

export const seaFx: Record<string,AnimatedFx> = {};
motifs.forEach(([,a,b,list],k)=>list.split(' ').forEach((id,j)=>{
  const self=['bell_wall','cloud_dew','bone_offer','gaze_peek','time_back'].includes(id);
  const dash=['bone_bite','cloud_dive','time_cut','cloud_wing'].includes(id);
  const reverse=['bone_drain','cloud_reverse','gaze_drain','time_back'].includes(id);
  seaFx[id]={
    frames:20,frameMs:46,hitFrame:10,socket:'core',self,
    dash:dash ? f=>Math.sin(Math.PI*Math.max(0,1-Math.abs(f-10)/7)/2)*.36 : undefined,
    dashLift:dash ? f=>Math.max(0,Math.sin((f-3)*Math.PI/14))*(j===3?-9:1) : undefined,
    draw(c,layer,f,source,target,miss,face,arena){
      const end=self?source:target, p=Math.min(1,f/10), q=Math.max(0,(f-10)/10);
      const x=source.x+(end.x-source.x)*p,y=source.y+(end.y-source.y)*p-(miss?26*p:0);
      const dir=(reverse?-1:1)*face;
      c.save();
      c.globalAlpha*= (arena.reduced ? .55 : 1)*(1-q);
      if(layer==='back'){
        glow(c,{x,y},18+22*p,a,.65);
        if(k===4||self||j===2){
          const radius=9+p*20+q*9;
          for(let i=0;i<60;i++){
            const angle=tau*i/60+f*.05*dir;
            const dx=Math.cos(angle),dy=Math.sin(angle);
            pixel(c,i%5?a:b,x+dx*radius,y+dy*radius,i%5?1:3,i%5?1:3);
            if(i%10===0) emblem(c,k,x+dx*(radius+6),y+dy*(radius+6),angle);
          }
        }
      } else if(layer==='front'){
        if(f<=10 && !self){
          for(let i=0;i<18;i++){
            const d=Math.min(p,i*(id==='gaze_ray' ? .055 : .019));
            const tx=x-(end.x-source.x)*d,ty=y-(end.y-source.y)*d;
            pixel(c,i%3?a:b,tx,ty,3,2);
            if(i<8) pixel(c,'#fff',tx,ty,2);
          }
        }
        if(f<11) emblem(c,k,x,y,f);
        if(f>=9&&!miss) {
          glow(c,{x,y},22,a,.8);
          for(let i=0;i<42;i++){
            const angle=i/42*tau+q*dir, r=7+q*29;
            const dx=Math.cos(angle),dy=Math.sin(angle);
            if(k===0 || i%7<4) pixel(c,i%2?'#fff':b,x+r*dx,y+r*dy,2,2);
            if(k===2 && i%7===0) emblem(c,k,x+dx*r,y+dy*r-q*12,f+i);
          }
        }
      } else {
        for(let i=0;i<16;i++){
          const z=(i*.618+f*.05)%1,angle=tau*i/16+dir*j*.3;
          const distance=(reverse?1-z:z)*(f<10?17:39);
          const tx=x+Math.cos(angle)*distance,ty=y+Math.sin(angle)*distance-z*(k===2?17:5);
          pixel(c,i%2?a:b,tx-1,ty,3);pixel(c,'#fff',tx,ty-1,1,3);
        }
      }
      c.restore();
    },
  };
}));
