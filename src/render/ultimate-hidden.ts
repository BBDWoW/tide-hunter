import { ease, envelope, mix, pose, rise, shade, type UltimateFx } from './ultimate-fx-shared';

const colors = {
  soul:['#0c0014','#8e0735','#ff2848','#fff1ba'],
  bell:['#0a2339','#188e92','#70ffd2','#fff3ad'],
  dawn:['#522f79','#ff769e','#ffcc95','#fffdeb'],
  bone:['#052c37','#05af96','#5aff9b','#f7ffcf'],
  gaze:['#20092e','#990944','#ff325e','#ffd3a4'],
  clock:['#211449','#b97524','#ffcf43','#fffad1'],
};
type Motif = keyof typeof colors;
const hit=25;
const tau=2*Math.PI;
const cast = (id:Motif):UltimateFx['draw'] => (c,layer,f,v) => {
  const [dark,mid,light,white]=colors[id], age=f-hit;
  const strength=envelope(f,0,9,48), fade=1-rise(age,18);
  const {source:s,target:t,stage,dir}=v;
  const box=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  };
  const glow=(x:number,y:number,r:number,color:string)=>{
    if (v.reduced || r<1) return;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color+'ea');g.addColorStop(.38,color+'80');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  };
  const facet=(x:number,y:number,w:number,h:number,a:number)=>{
    c.save();c.translate(Math.round(x),Math.round(y));c.rotate(a);
    for(let j=-h;j<=h;j++){
      const n=Math.ceil(w*(1-Math.abs(j)/h));
      box(-n,j,n,1,j<0?white:light);box(0,j,n,1,j<0?light:mid);
    }
    c.restore();
  };
  const orbit=(x:number,y:number,r:number,k:number,spin:number,n:number)=>{
    for(let i=0;i<160;i++){
      const a=spin+i*tau/160;
      if(i%20<17) box(x+Math.cos(a)*r,y+Math.sin(a)*r*k,1.6,1,i%5?light:white);
    }
    for(let i=0;i<n;i++){
      const a=spin+i*tau/n;
      facet(x+Math.cos(a)*r,y+Math.sin(a)*r*k,2,4,a+Math.PI/2);
    }
  };
  if(layer==='back'){
    shade(c,v,dark,strength*.75);
    c.globalAlpha=fade*rise(f,9);
    glow(s.x,s.y,46,mid);
    if(id==='soul'){
      const r=60-36*ease(rise(f,hit));
      orbit(t.x,t.y,r,1,f*.09,13);
      for(let i=0;i<9;i++){
        const a=i*tau/9+f*.035,x=t.x+Math.cos(a)*r,y=t.y+Math.sin(a)*r;
        glow(x,y,15,mid);
        for(let j=-4;j<=4;j++)box(x-8+Math.abs(j)*2,y+j,17-4*Math.abs(j),1,light);
        box(x-2,y-4,4,9,dark);box(x-1,y-2,2,3,white);
      }
      if(age>0)for(let i=0;i<23;i++){
        const p=ease(rise(age-i*.3,14)),q=mix(t,s,p);
        facet(q.x,q.y-Math.sin(p*3.14)*(10+i*2),2,5,p*4);
      }
    }else if(id==='dawn'){
      const y=stage.y+63-ease(rise(f,20))*36;
      glow(t.x,y,68,light);
      for(let j=-16;j<=16;j++){
        const w=Math.sqrt(256-j*j);
        if(j<6 || j%3!==0) box(t.x-w,y+j,w*2,1,j<2?white:light);
      }
      for(let i=0;i<40;i++){
        const x=stage.x+((i*79+f*dir+stage.w)%stage.w);
        const h=stage.y+19+Math.sin(i*12)*13+i%4;
        for(let j=0;j<4;j++)box(x+j*3,h-j*2,24-j*5,2,j===3?white:j===2?light:mid);
      }
    }else if(id==='gaze'){
      const y=stage.y+32, x=stage.x+stage.w/2;
      glow(x,y,60,mid);
      const open=Math.max(.1,rise(f,14)*fade);
      for(let j=-18;j<=18;j++){
        const w=(1-Math.abs(j)/19)*56;
        box(x-w,y+j*open,w*2,2,light);box(x-w*.84,y+j*open,w*1.68,2,dark);
        box(x-w*.24,y+j*open,w*.48,2,light);box(x-w*.09,y+j*open,w*.18,2,white);
      }
    }else if(id==='clock'){
      orbit(t.x,t.y,42,1,-f*.05,12);orbit(t.x,t.y,37,1,f*.025,4);
      for(const a of [Math.min(f,hit)*.25,Math.min(f,hit)*.5]){
        for(let j=0;j<36;j++)box(t.x+Math.sin(a)*j,t.y-Math.cos(a)*j,2,2,white);
      }
    }else if(id==='bell'){
      for(let i=0;i<3;i++)orbit(s.x,s.y,9+(f*2+i*13)%39,.4,f*.04,6);
    }else{
      for(let i=-4;i<=4;i++){
        const x=t.x+i*12;
        const h=(Math.abs(i)*8+8)*rise(f,18);
        for(let j=0;j<h;j++)box(x-Math.sign(i)*j*j*.009,v.ground.y-j,6*(1-j/h),2,j<h*.3?mid:white);
        glow(x-Math.sign(i)*h*h*.009,v.ground.y-h,12,light);
      }
    }
    return;
  }
  if(layer==='particles'){
    if(!v.hits || age<0 || v.reduced)return;
    c.globalAlpha=fade;
    for(let i=0;i<42;i++){
      const a=i*2.4,r=14+(1+i%6*.48)*age;
      const x=t.x+Math.cos(a)*r,y=t.y+Math.sin(a)*r-age+age*age*.065;
      facet(x,y,i%3+1,2+i%5,a+age*.2);
    }
    return;
  }
  c.globalAlpha=fade*rise(f,5);
  if(age<0){
    const n=v.reduced?1:id==='bone'?12:id==='dawn'?7:4;
    for(let i=n-1;i>=0;i--){
      const q=ease(rise(f-8-i*.42,17)), arc=Math.sin(Math.PI*q);
      const from=id==='gaze'?{x:stage.x+stage.w/2,y:stage.y+32}:s;
      const {x,y}=mix(from,t,q);
      const h=y-arc*(id==='dawn'?i*7:id==='bone'?28:id==='gaze'?0:13);
      glow(x,h,i?10:21,light);
      if(id==='bell')orbit(x,h,7+12*arc,.92,f*.18,4);
      else facet(x,h,i?3:6,id==='clock'?19:i?7:12,id==='dawn'?dir*.65:dir*(1.2+q*.9));
    }
  }else if(v.hits){
    c.globalAlpha=fade*(v.reduced ? .35 : .92);
    glow(t.x,t.y,53,light);
    orbit(t.x,t.y,8+age*3.5,1,age*.08,id==='clock'?12:8);
    if(id==='bell'||id==='bone')for(let i=-3;i<=3;i++){
      const r=Math.floor((32-Math.abs(i)*4)*envelope(age,0,5,18));
      if(r>0)facet(t.x+i*10,v.ground.y-r*.5,6,r,-i*.22);
    }
  }
};

export const hiddenUltimates:Record<string,UltimateFx>={
  ult_soul_taker:{socket:'core',impacts:[hit],pose:pose([9,-5,7],[17,-9,17,1.08],[25,16,3,.9],[38,0,4]),draw:cast('soul')},
  ult_verdigris_bell:{socket:'core',impacts:[hit],pose:pose([8,-5,0,.82],[15,4,15,1.06],[23,15,0,.8],[30,8,3,1.02]),draw:cast('bell')},
  ult_dawn_whale:{socket:'crown',impacts:[hit],cueFrame:34,pose:pose([9,-7,5],[17,8,21],[25,20,15],[34,6,19],[43,0,3]),draw:cast('dawn')},
  ult_jade_eel:{socket:'mouth',impacts:[hit],pose:pose([9,-10,0,.83],[17,4,9],[25,33,5,1.06],[35,5,1,.93]),draw:cast('bone')},
  ult_red_pupil:{socket:'core',impacts:[hit],pose:pose([10,-3,11],[18,0,19,1.05],[25,11,13,.91],[38,0,6]),draw:cast('gaze')},
  ult_hour_dragon:{socket:'wing',impacts:[hit],pose:pose([7,-7,0,.87],[14,0,14],[22,5,14],[25,32,2,.91],[32,7,6]),draw:cast('clock')},
};
