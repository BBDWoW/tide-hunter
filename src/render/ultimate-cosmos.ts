import { ELEM } from '../data/types';
import { glow } from './dragonStorm';
import { flash, ring, shard } from './fx-details';
import { ease, mix, rise, shade, strikeFrames, type UltPoint as P, type UltVisual } from './ultimate-fx-shared';
import type { Paint } from './ultimate-tides';

type C = CanvasRenderingContext2D;
const pi=Math.PI, cyan='#6cffff', gold='#ffdc73', fire='#ff6226', violet='#ad61ff';
const colors=['#ff527e','#ff9632',gold,'#66f995',cyan,'#659aff',violet];
const pulse=(age:number,peak:number,end:number)=>rise(age,peak)*rise(end-age,end-peak);
function face(c:C,color:string,...xy:number[]){
  c.beginPath();
  for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
  c.fillStyle=color;c.fill();
}

function nova(c:C,p:P,age:number,color:string,r:number){
  if(age<0 || age>=14)return;
  c.save();
  const t=age/14;
  c.globalAlpha*=rise(14-age,8);
  glow(c,p,r,color,.78*rise(7-age,7));
  for(let i=0;i<32;i++){
    const a=i*2.4,d=r*(.34+i%7*.13)*Math.sqrt(t);
    const x=p.x+d*Math.cos(a),y=p.y+d*Math.sin(a)*.72+t*(t-.76)*r;
    if(i%4===0)flash(c,x,y,2.4*(1-t),color);
    else shard(c,{x,y},a+t,(2+i%7)*(1-t),.7+i%3*.42,color);
  }
  c.restore();
}

function sky(c:C,v:UltVisual,f:number,k:number){
  const {x,y,w,h}=v.stage;
  shade(c,v,'#08052c',k*.89);
  c.save();c.globalAlpha*=k;
  for(let i=0;i<85;i++){
    const px=x+(i*79+f*(1+i%3)*.2)%w,py=y+(i*41+i*i)%h;
    c.fillStyle=i%3?'#83aaff':'#fffde6';
    if(i%8===0)flash(c,px,py,1.3+Math.sin(i+f*.31),cyan);
    else c.fillRect(px,py,1,1);
  }
  c.restore();
}

const prism:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit,k=rise(f,12)*rise(44-f,11);
  const element=v.strikes?.[0]?.elem;
  const color=element?ELEM[element].color:cyan;
  const p={x:v.source.x+v.dir*29,y:Math.max(v.stage.y+25,v.source.y-7)};
  if(back){
    shade(c,v,'#191453',k*.67);
    glow(c,p,56,color,k);
    if(v.hits)nova(c,v.target,age,color,65);
    return;
  }
  c.globalAlpha*=k;
  const focus=ease(rise(f-8,10));
  // 扇形七色光羽折射到稜鏡中央，出射光取實際剋制屬性。
  for(let i=0;i<7;i++){
    const a=(i-3)*.38;
    const q={x:p.x-v.dir*(18+Math.cos(a)*29)*(1-focus),y:p.y+Math.sin(a)*37*(1-focus)};
    shard(c,q,v.dir===1?a+pi:-a,22*k*(1-focus),3*(1-focus),colors[i]);
    flash(c,q.x,q.y,3*(1-focus),colors[i]);
  }
  c.save();c.translate(p.x,p.y);c.scale(k,k);
  for(let i=0;i<7;i++){
    const a=i*2*pi/7+f*.09,b=a+2*pi/7;
    const x=Math.cos(a)*15,y=Math.sin(a)*17;
    face(c,colors[i],0,0,x,y,Math.cos(b)*15,Math.sin(b)*17);
    face(c,'#ffffff88',0,0,x,y,x*.6,y*.3);
  }
  c.restore();
  const beam=pulse(age+7,7,15);
  if(!beam)return;
  const end=mix(p,v.target,ease(rise(age+7,7)));
  const len=Math.hypot(end.x-p.x,end.y-p.y);
  c.translate(p.x,p.y);c.rotate(Math.atan2(end.y-p.y,end.x-p.x));
  for(const [i,tint] of [color+'66',color,'#ffffec'].entries()){
    const r=beam*[16,10,4][i];
    face(c,tint,0,-r*.26,len,-r,len,r,0,r*.26);
  }
  for(let i=0;i<18;i++){
    const t=(i*11+f*3)%31/31;
    shard(c,{x:t*len,y:Math.sin(i*4)*t*beam*18},0,5,1,colors[i%7]);
  }
};

function cube(c:C,p:P,r:number,angle:number,color:string){
  c.save();c.translate(p.x,p.y);c.rotate(angle);c.scale(r,r);
  face(c,color,-1,-.5,0,-1,1,-.5,1,.5,0,1,-1,.5);
  face(c,'#ffffff99',-1,-.5,0,-1,1,-.5,0,0);
  face(c,'#180d555e',0,0,1,-.5,1,.5,0,1);
  face(c,'#ffffffcc',-1,-.5,0,0,1,-.5,0,.15);
  c.restore();
}
const galaxy:Paint=(c,f,v,back,beats)=>{
  const marks=strikeFrames(beats,v.hits);
  const k=rise(f,7)*rise(marks[marks.length-1]+9-f,8);
  if(back){
    sky(c,v,f,k);
    c.globalAlpha*=k;
    for(let i=0;i<3;i++){
      c.save();c.translate(v.source.x,v.source.y);c.rotate(i*.83-.83);
      ring(c,{x:0,y:0},39+i*4,.38,'#8dadff99',f*.12+i,4.4);c.restore();
    }
  }
  for(const [i,hit] of marks.entries()){
    const age=f-hit, strike=v.strikes?.[i];
    const color=strike?ELEM[strike.elem].color:colors[i%7];
    if(age>=0){
      if(back && v.hits)nova(c,v.target,age,color,strike?.boosted?46:19);
      if(!back && strike?.boosted && age<5)ring(c,v.target,17+age*6,1,color);
      continue;
    }
    const a=i*pi/4+Math.min(f,hit-7)*.13;
    if((age < -7 && Math.sin(a)<0)!==back)continue;
    const t=ease(rise(age+7,7));
    const start={x:v.source.x+Math.cos(a)*41,y:v.source.y+Math.sin(a)*24};
    const p=mix(start,v.target,t);
    p.y+=Math.sin(pi*t)*(i%2?19:-19);
    glow(c,p,18,color,k*.85);
    if(t>0)for(let n=1;n<=6;n++){
      const q=mix(start,v.target,Math.max(0,t-n*.045));
      q.y+=Math.sin(pi*Math.max(0,t-n*.045))*(i%2?19:-19);
      c.fillStyle=color;c.fillRect(q.x,q.y,5-n*.6,5-n*.6);
    }
    cube(c,p,k*(6+4*t),f*.14+i,color);
  }
};

const starfall:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit,k=rise(f,10)*rise(47-f,13);
  const gate={x:v.target.x-v.dir*72,y:v.stage.y+29};
  const t=rise(age+11,11)**2, p=mix(gate,v.target,t);
  if(back){
    sky(c,v,f,k);
    c.globalAlpha*=k;
    glow(c,gate,66,violet,.62);
    c.save();c.translate(gate.x,gate.y);c.rotate(-.26*v.dir);
    c.scale(rise(f,13)*rise(9-age,10),rise(f,13)*rise(9-age,10));
    for(let j=0;j<4;j++)for(let n=0;n<7;n++){
      ring(c,{x:0,y:0},24+j*4,.43,[violet,'#f8bcff','#697dff','#bf77f9'][j],n*.9+f*.18+j,.72);
    }
    c.fillStyle='#090621';c.beginPath();c.ellipse(0,0,23,10,0,0,pi*2);c.fill();c.restore();
    if(v.hits){
      nova(c,v.target,age,violet,85);
      if(age>=0 && age<18){
        c.globalAlpha*=rise(18-age,10);
        ring(c,v.ground,15+age*6,.22,'#c784ff');
        for(let i=-5;i<=5;i++)shard(c,{x:v.ground.x+i*5,y:v.ground.y},-pi/2+i*.2,pulse(age+1,4,17)*(37+i%3*9),3,violet);
      }
    }
    return;
  }
  const scale=rise(f-6,10)*rise(5-age,5);
  if(!scale)return;
  const angle=Math.atan2(v.target.y-gate.y,v.target.x-gate.x);
  if(t>0)for(let i=-4;i<=4;i++)
    shard(c,{x:p.x,y:p.y+i*2},angle+pi,scale*t*(69-Math.abs(i)*9),3,i%2?violet:'#425cff');
  glow(c,p,39,violet,scale);
  c.translate(p.x,p.y);c.rotate(f*.22);c.scale(scale,scale);
  for(let i=0;i<6;i++){
    c.rotate(pi/3);
    face(c,i%2?'#9866ff':'#5634a6',0,0,9,-6,22,0,9,6);
    face(c,'#e9baff',9,-6,22,0,7,-2);
  }
  c.fillStyle='#170929';c.beginPath();c.arc(0,0,8,0,2*pi);c.fill();
  flash(c,0,0,6,'#fff');
};

// 領域只在受傷方腳下裂開，與一般熔岩地面的全場紅色濾鏡區隔。
export function drawRift(c:C,p:P,t:number,strength:number){
  c.save();c.globalAlpha*=strength;
  glow(c,p,52,fire,.42);
  c.translate(p.x,p.y+2);
  for(let j=0;j<11;j++){
    c.save();c.scale(1,.31);c.rotate(j*2*pi/11);
    const length=45+Math.sin(j*7)*9;
    face(c,'#401e32',4,-4,25,-9,length,-2,32,1,21,7);
    face(c,'#a83927',4,-4,25,-9,length,-2,22,-4);
    face(c,fire,0,0,24,-6,length,-2,29,-3,18,2);
    face(c,gold,0,0,23,-4,33,-4,15,1);
    c.restore();
    const u=(j*.37+t*.48)%1;
    c.fillStyle=j%2?gold:fire;c.fillRect(40*Math.cos(j*3)-3*u,-u*25,2,3*(1-u));
  }
  c.restore();
}

const magma:Paint=(c,f,v,back,[hit],cue)=>{
  const age=f-hit,k=rise(f,14)*rise(47-f,14);
  if(back){
    shade(c,v,'#431125',k*.68);
    glow(c,v.source,62,fire,pulse(f,16,28));
    if(!v.hits)return;
    if(age<cue-hit)drawRift(c,v.ground,f*.08,rise(age+9,9));
    if(age>=0){
      nova(c,v.target,age,fire,73);
      for(let i=0;i<38;i++){
        const t=rise(age-i%4,16+i%5);
        if(t<=0 || t>=1)continue;
        const x=v.ground.x+Math.sin(i*2.4)*t*93,y=v.ground.y-4*t*(1-t)*(24+i*13%59);
        const r=2+i%5;
        face(c,'#652437',x-r,y,x,y-r,x+r,y+1,x,y+r);
        face(c,fire,x-r,y,x,y-r,x+r,y+1,x,y-1);
        c.fillStyle=gold;c.fillRect(x,y-r,2,2);
      }
    }
  }else{
    const t=ease(rise(age+10,10)), p=mix(v.source,v.ground,t);
    const heat=pulse(age+16,15,24);
    if(heat){
      glow(c,p,35,fire,heat);
      for(let i=0;i<18;i++){
        const a=i*2.4+f*.2;
        shard(c,{x:p.x+Math.cos(a)*11*heat,y:p.y+Math.sin(a)*11*heat},a+pi/2,8*heat,2,fire);
      }
      flash(c,p.x,p.y,9*heat,gold);
    }
    if(v.hits && age>=0 && age<12){
      for(let i=-9;i<=9;i++){
        const h=pulse(age+1,4,13)*(36+Math.sin(i*7)*16);
        shard(c,{x:v.ground.x+i*3,y:v.ground.y},-pi/2+i*.065,h,3,i%2?gold:fire);
      }
    }
  }
};

function mushroom(c:C,p:P,r:number,color:string){
  c.save();c.translate(Math.round(p.x),Math.round(p.y));c.scale(r,r);
  c.fillStyle='#fff4b6';c.fillRect(-1,-6,2,6);
  c.fillStyle='#392055';c.fillRect(-5,-6,10,2);
  c.fillStyle=color;c.fillRect(-5,-8,10,3);c.fillRect(-3,-10,6,3);
  c.fillStyle='#fffcc9';c.fillRect(-2,-9,2,2);c.fillRect(2,-7,1,1);
  c.restore();
}

export function drawSeed(c:C,p:P,t:number){
  glow(c,{x:p.x,y:p.y-7},12,'#83f967',.48);
  mushroom(c,p,1.25,'#87e753');
  mushroom(c,{x:p.x+6,y:p.y+2},.75,'#d47bff');
  for(let i=0;i<4;i++){
    c.fillStyle='#ddff96';c.fillRect(p.x+Math.cos(i+t)*7,p.y-(i*5+t*5)%20,1,1);
  }
}

const spores:Paint=(c,f,v,back,[hit],cue)=>{
  const age=f-hit,k=rise(f,12)*rise(47-f,10);
  if(back){
    shade(c,v,'#0c343b',k*.68);
    for(let i=0;i<19;i++){
      const x=v.stage.x+(i*73)%v.stage.w,y=v.stage.y+v.stage.h*.65+Math.sin(i*3)*21;
      const r=rise(f-4-i%7,9)*rise(45-f,11)*(1.2+i%5*.46);
      if(!r)continue;
      glow(c,{x,y:y-7*r},18,'#77d964',r*.14);
      mushroom(c,{x,y},r,['#5daaaa','#bf70ff','#74c543'][i%3]);
    }
    if(v.hits)nova(c,v.target,age,'#b1ff62',51);
    return;
  }
  c.globalAlpha*=k;
  for(let i=0;i<72;i++){
    const t=ease(rise(f-10-i%8,hit-10-i%8)),p=mix(v.source,v.target,t);
    const a=i*2.4+f*.13,r=(6+i%9*3)*(1+.04*Math.max(age,0));
    p.x+=r*Math.cos(a);p.y+=r*Math.sin(a)-Math.sin(t*pi)*16-Math.max(0,age);
    const size=1+i%3*.65;
    c.fillStyle=i%3?'#d2ff72':'#7bffe8';c.fillRect(p.x,p.y,size,size);
    if(i%6===0)glow(c,p,9,'#aaff53',.55);
  }
  if(v.cue && f>=cue){
    const t=ease(rise(f-cue,14));
    for(let i=0;i<14;i++){
      const p=mix(v.target,v.origin,t);
      p.y-=Math.sin(pi*t)*(18+i%4*7);
      p.x+=Math.sin(i*3)*11;
      flash(c,p.x,p.y,2,'#96ff82');
    }
  }
};

export const cosmosEffects:Record<string,Paint>={
  ult_prismbird_2:prism,ult_cubegalaxy_2:galaxy,ult_void_star_dragon:starfall,
  ult_magmacore:magma,ult_mycobear_2:spores,
};
