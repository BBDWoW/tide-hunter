import { pixel, type AnimatedFx } from './skill-fx-helpers';
import { pose, shade, type UltimateFx } from './ultimate-fx-shared';
type C = CanvasRenderingContext2D;
const mint='#60ffcb', gold='#f3ff95', white='#f8ffff', green='#009c71', tau=Math.PI*2;
function leaf(c:C,x:number,y:number,a:number,r:number,col:string){
  for(let i=-r;i<=r;i++){
    const w=Math.max(1,Math.round((r-Math.abs(i))*.62));
    const X=x+Math.cos(a)*i,Y=y+Math.sin(a)*i;
    pixel(c,green,X-w,Y-w,w*2,w*2);
    pixel(c,col,X-w,Y-w,w*2,w);
    pixel(c,white,X,Y);
  }
}
function core(c:C,x:number,y:number,r:number,col:string) {
  for(let i=-r;i<=r;i++){
    const w=Math.round(Math.sqrt(r*r-i*i)*.72);
    pixel(c,'#082742',x-w-1,y+i,w*2+3);
    pixel(c,i>r*.65?green:col,x-w,y+i,w*2+1);
    if(Math.abs(i)<r*.7)pixel(c,white,x-w*.37,y+i,w*.85+1);
  }
}
function halo(c:C,x:number,y:number,r:number,col:string){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col+'cc');g.addColorStop(1,col+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
export const forestFx: Record<string,AnimatedFx>={};
for(const id of ['ps_leaf','ps_thorn','ps_pulse','ps_break','ps_grow','ps_virus','ps_root','ps_will']){
  const will=id==='ps_will', grow=id==='ps_grow', root=id==='ps_root', digital=id==='ps_pulse'||id==='ps_break';
  const col=id==='ps_virus'?'#ed75ff':will?gold:digital?'#48edff':mint;
  const hit=will?29:13;
  forestFx[id]={socket:'core', self:grow||will, frames:will?39:27, hitFrame:hit,frameMs:54,
    draw(c,layer,f,s,t,miss,face,arena){
      const u=Math.min(1,f/hit),age=f-hit,fade=Math.max(0,1-Math.max(age,0)/13);
      if(layer==='back'&& !arena.reduced)halo(c,s.x,s.y,18,green);
      if(layer!=='front')return;
      c.globalAlpha*=fade;
      if(will||grow){
        for(let i=0;i<(will?60:18);i++){
          const a=i*2.4+f*.09,p=(i*17%41)/41;
          const x=Math.cos(a)*(10+12*p)+(will?-face*u*u*(20+55*p):0),y=15+Math.sin(a)*7-u*(18+p*26);
          if(will)pixel(c,i%3?col:white,x,y,2,2);
          else leaf(c,x,y,a,2,i%2?mint:gold);
        }
        return;
      }
      const at=(k:number)=>({x:s.x+(t.x-s.x)*k,y:s.y+(t.y-s.y)*k-Math.sin(k*Math.PI)*9});
      if(f<=hit){
        for(let i=7;i>=0;i--){
          const q=at(Math.max(0,u-i*.034));
          if(digital)pixel(c,i%2?white:col,q.x,q.y+(i%3-1)*3,6-i*.5,2);
          else if(i%3===0)leaf(c,q.x,q.y,f*.48+i,4,col);
        }
        const q=at(u);
        if(id==='ps_virus'||root)core(c,q.x,q.y,6,col);
      }else if(!miss){
        for(let i=0;i<18;i++){
          const a=i*2.4,r=age*(1+i%3),q=at(root?1-age/13:1);
          const X=q.x+Math.cos(a)*(root?6:r),Y=q.y+Math.sin(a)*(root?6:r);
          if(id==='ps_thorn')leaf(c,X,Y,a,6,gold);
          else pixel(c,i%3?col:white,X,Y,2,i%4+1);
        }
      }
    }};
}
export const forestUltimate:UltimateFx={
  socket:'core',frames:63,impacts:[36],pose:pose([10,-3,3,1.06],[21,-6,7,1.12],[30,6,4,.95],[38,2,1],[52,0,0]),
  draw(c,layer,f,v){
    const {source:s,target:t}=v,a=f-36,fade=Math.min(1,f/8,(63-f)/15);
    const u=Math.max(0,Math.min(1,(f-21)/15)),x=s.x+(t.x-s.x)*u,y=s.y+(t.y-s.y)*u-14*Math.sin(u*Math.PI);
    if(layer==='back'){
      if(!v.reduced)shade(c,v,'#021c2d',.68*fade);
      c.globalAlpha *= fade;
      if(a>0)for(let j=0;j<11;j++){
        const X=t.x+(j-5)*9,H=Math.min(60,a*4)*(1-(j%3)*.2);
        pixel(c,'#0b725c',X,t.y+19-H,3,H);
        pixel(c,mint,X,t.y+19-H,1,H);
        const top=t.y+19-H;
        for (const d of [-1,1]) {
          for(let k=0;k<6;k++)pixel(c,k%2?green:mint,X+k*d,top+8-k,2,3);
          core(c,X+d*5,top+3,2,gold);
          for(let k=0;k<5;k++)leaf(c,X+d*5+Math.sin(k*5)*4,top+k%2*3,k,4,k%2?green:gold);
        }
        core(c,X,top+9,2,mint);
      }
      return;
    }
    if(layer!=='front')return;
    c.globalAlpha*=fade;
    if(!v.reduced)halo(c,x,y,24+Math.min(22,Math.max(0,a*3)),a<0?green:mint);
    if(a<0){
      const r=Math.round(2+Math.min(f,19)*.58);
      for(let i=0;i<10;i++){
        const angle=i*tau/10+f*.11,R=8+Math.sin(f*.15)*7;
        leaf(c,x+Math.cos(angle)*R,y+Math.sin(angle)*R,angle,5,i%2?gold:mint);
      }
      core(c,x,y,r,mint);
      for (const d of [-1,1]) {
        leaf(c,x+d*r*.63,y+r*.24,d*.95,Math.max(1,Math.floor(r*.74)),gold);
        leaf(c,x+d*r*.39,y-r*.68,-d*.84,Math.max(1,Math.floor(r*.63)),mint);
      }
      core(c,x,y,Math.max(1,Math.floor(r*.42)),gold);
      for(let j=0;j<44;j++){
        const angle=j*tau/44+f*.08;
        pixel(c,j%4?mint:white,x+Math.cos(angle)*18,y+Math.sin(angle)*6,2,1);
      }
    }else{
      for(let i=0;i<(v.reduced?20:85);i++){
        const angle=i*2.4+a*.035,r=(1-Math.exp(-a*.18))*(16+i%15*3);
        const X=t.x+Math.cos(angle)*r,Y=t.y+Math.sin(angle)*r*.72+a*a*.017;
        if(i%4)pixel(c,i%3?mint:white,X,Y,2,i%5+1);
        else leaf(c,X,Y,angle+a*.11,4,i%2?mint:gold);
      }
      for(let j=0;j<7;j++)pixel(c,j%2?'#fa84fa':'#69ffff',t.x+Math.sin(j*19+f)*12-11,t.y+j*5-16,22,1);
    }
  }
};

export function seedMark(c:C,r:{x:number;y:number;w:number;h?:number},t:number,alpha:number) {
  c.save(); c.globalAlpha *= alpha;
  const x=r.x+r.w*.5,y=r.y+(r.h??r.w)*.23+Math.sin(t*3);
  core(c,x,y,3,'#f384ff');
  leaf(c,x-3,y-3,.5,3,mint);leaf(c,x+3,y-3,-.5,3,gold);
  for(let i=0;i<6;i++)pixel(c,i%2?mint:'#e669ff',x+Math.sin(i+t*4)*9,y+Math.cos(i+t*4)*3,2,1);
  c.restore();
}
