import { arc, glow } from './dragonStorm';
import { flash, ring, shard } from './fx-details';
import { ease, mix, rise, shade, strikeFrames, type UltPoint as P } from './ultimate-fx-shared';
import type { Paint } from './ultimate-tides';

type C = CanvasRenderingContext2D;
const pi = Math.PI, cyan = '#6ffffa', gold = '#ffd354', violet = '#c982ff';
const pulse = (age:number,peak:number,end:number) => rise(age,peak)*rise(end-age,end-peak);

function scatter(c:C,p:P,age:number,color:string,span:number) {
  if(age<0 || age>=15)return;
  const t=age/15;
  c.save(); c.globalAlpha*=rise(15-age,8);
  glow(c,p,span,color,rise(7-age,7)*.8);
  for(let i=0;i<44;i++) {
    const a=i*2.4, r=span*(.4+i%7*.14)*Math.sqrt(t);
    const x=p.x+Math.cos(a)*r, y=p.y+Math.sin(a)*r*.72+span*t*(t-.79);
    if(i%5===0)flash(c,x,y,2.5*(1-t),color);
    else shard(c,{x,y},a+t,(1-t)*(2+i%9),.7+i%3*.42,color);
  }
  c.restore();
}

const stampede:Paint=(c,f,v,back,beats)=>{
  const strikes=strikeFrames(beats,v.hits);
  if(back)shade(c,v,'#0d2857',pulse(f,13,strikes[strikes.length-1]+15)*.6);
  for(const [i,hit] of strikes.entries()){
    const age=f-hit;
    if(age < -12 || age>=15)continue;
    const t=ease(rise(age+10,10)), k=pulse(age+12,12,25);
    const crest=mix(v.origin,v.ground,t);
    if(back){
      glow(c,crest,47,cyan,k*.78);
      // 前浪濺起的水滴先升後降。追擊時由金色雷柱貫穿浪峰。
      const width=Math.ceil(Math.abs(v.origin.x-crest.x));
      for(let n=0;n<width;n++){
        const u=n/width, p=mix(v.origin,crest,u);
        const h=(i?31:23)*k*(.15+u*u)*(.79+.15*Math.cos(n*.26-f)+.06*Math.sin(n*1.45));
        const x=Math.round(p.x),y=Math.round(p.y);
        c.fillStyle='#1062c9';c.fillRect(x,y-h,1.1,h+1);
        c.fillStyle='#0abfee';c.fillRect(x,y-h,1.1,h*.53);
        c.fillStyle='#86ffff';c.fillRect(x,y-h,1.1,h*.23);
        c.fillStyle='#edffff';c.fillRect(x,y-h-1,1.1,1+n%3);
        if(n%3===0){
          const spray=(n*13+f*3)%19*k;
          c.fillRect(x-v.dir*spray,y-h-spray,1+n%2,1+n%3);
        }
      }
      if(v.hits && age>=0){
        scatter(c,v.target,age,i?gold:cyan,i?67:49);
        if(i && age<6)for(let j=-1;j<=1;j++)
          arc(c,{x:v.target.x+j*28,y:v.stage.y},v.target,31*j+f,j===0?2.6:1,gold);
      }
    }else if(age<6){
      c.save();c.globalAlpha*=k;
      const end=mix(v.source,v.target,t);
      arc(c,v.source,end,f*11,i?2.1:1.4,gold);
      glow(c,end,23,gold,k);
      if(v.hits && age>=0)ring(c,v.ground,13+age*7,.23,cyan);
      c.restore();
    }
  }
};

const rail:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit, charge=pulse(f,18,28), blast=pulse(age+7,7,17);
  if(back){
    shade(c,v,'#06083b',pulse(f,16,46)*.82);
    if(v.hits)scatter(c,v.target,age,'#49deff',75);
    glow(c,v.source,60,cyan,charge*.87);
    // 過熱時由藍轉紅，火星跟隨俯身的施術者。
    if(age>6){
      const heat=pulse(age-6,5,16);
      glow(c,v.source,42,'#ff4328',heat*.76);
      c.fillStyle='#ff9c48';
      for(let i=0;i<25;i++)c.fillRect(v.source.x+Math.sin(i*4)*20,v.source.y-(i*7+age*2)%33,heat*2,heat*2);
    }
    return;
  }
  const {source:a,target:b}=v;
  c.translate(a.x,a.y); c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
  const len=Math.hypot(b.x-a.x,b.y-a.y);
  if(charge)for(let j=0;j<3;j++){
    c.save();c.globalAlpha*=charge;
    const r=12+j*7, x=6+j*13;
    c.translate(x,0);c.scale(.34,1);
    for(let i=0;i<8;i++){
      const angle=i*pi/4+f*(j%2 ? .18 : -.12);
      ring(c,{x:0,y:0},r,1,j===1?'#9a93ff':cyan,angle,.6);
      c.fillStyle=cyan;c.fillRect(r*Math.cos(angle),r*Math.sin(angle),3,2);
    }
    c.restore();
  }
  if(!blast)return;
  const end=len*ease(rise(age+7,7));
  c.globalAlpha*=rise(10-age,5);
  for(const sign of [-1,1]){
    for(let n=0;n<24;n++){
      const x=(n*31+f*7)%Math.max(1,end);
      shard(c,{x,y:sign*blast*(12+n%10)},0,3+n%8,1,'#48bcff');
    }
    arc(c,{x:0,y:0},{x:end,y:sign*blast*9},f+sign*42,1,'#945cff');
  }
  for(const [i,col] of ['#4752ff88','#338fff','#44f4ff','#ffffff'].entries()){
    const width=blast*(15-i*4);
    c.fillStyle=col;c.fillRect(0,-width,end,2*width);
  }
  for(let i=0;i<36;i++){
    const x=(i*37+f*11)%Math.max(1,end), y=blast*Math.sin(i*7+f*.14)*10;
    c.fillStyle=i%3?'#ffffffbb':'#0689fa99';
    c.fillRect(x,y,Math.min(3+i%19,end-x),.8);
  }
  glow(c,{x:end,y:0},43,cyan,blast);
};

const lure:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit,k=rise(f,10)*rise(47-f,12);
  const {x,y,w,h}=v.stage;
  if(back){
    shade(c,v,'#020c29',k*.88);
    c.save();c.globalAlpha*=k*.15;
    for(let i=0;i<7;i++){
      const px=x+i*w/6+Math.sin(f*.1+i)*8;
      c.save();c.translate(px,y);c.rotate(.26+.09*Math.sin(i*5.4));
      const g=c.createLinearGradient(-22,0,22,0);
      g.addColorStop(0,'#2179ad00');g.addColorStop(.5,cyan);g.addColorStop(1,'#2179ad00');
      c.fillStyle=g;c.fillRect(-22,0,44,h);c.restore();
    }
    c.restore();
    for(let i=0;i<46;i++){
      const px=x+(i*53)%w,py=y+(h*2+i*31-f*(1+i%2))%h;
      ring(c,{x:px,y:py},.6+i%3*.6,1,'#74dcff66');
    }
    if(v.hits)scatter(c,v.target,age,cyan,56);
    return;
  }
  const t=ease(rise(age+13,13)),p=mix(v.source,v.target,t);
  p.y-=Math.min(26,Math.max(0,p.y-15))*Math.sin(t*pi);
  const light=pulse(f,15,36);
  if(light){
    glow(c,p,49,'#26ffcc',light);
    for(let i=0;i<28;i++){
      const a=i*2.4+f*.18,r=(5+i%5*3)*light;
      const q={x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r};
      shard(c,q,a+pi/2,3,1.3,i%2?cyan:'#69ffa5');
    }
    flash(c,p.x,p.y,9*light,'#eaffc7');
  }
  if(!v.hits)return;
  if(age>=0 && age<8)for(let i=0;i<6;i++){
    const a=i*pi/3+age*.2;
    arc(c,p,{x:p.x+Math.cos(a)*39,y:p.y+Math.sin(a)*31},i*7+f,1,cyan);
  }
  if(age>=6 && age<21)for(let i=0;i<3;i++){
    const y=v.origin.y-3-(age-6)*2+i*5;
    const x=v.origin.x-v.dir*23;
    c.globalAlpha=pulse(age-5,5,16);
    for(const sign of [-1,1])shard(c,{x:x+sign*4,y},-pi/2-sign*.72,7,1.7,cyan);
  }
};

const bell:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit, k=pulse(f,16,42);
  if(back){
    shade(c,v,'#101443',k*.69);
    const p={x:v.source.x+v.dir*23,y:Math.max(39,v.source.y-24)};
    glow(c,p,59,'#7483ff',k*.63);
    // 鐘身由冰藍金屬切片構成，擺動到最低點時釋出音波。
    c.save();c.globalAlpha*=k;c.translate(p.x,p.y-27);
    c.rotate(.36*Math.sin(f*.42)*rise(25-f,8));
    ring(c,{x:0,y:0},4,1,gold);
    for(let y=0;y<46;y++){
      const r=18*Math.sqrt(Math.min(1,y/13))+10*(y/46)**5;
      c.fillStyle=y%34<2?'#ffd58e':'#5374c5';
      c.fillRect(-r,y,2*r,1.3);
      c.fillStyle='#212d73';c.fillRect(-r*.74,y,r*1.2,1);
      c.fillStyle='#a8fbff';c.fillRect(r*.61,y,r*.17,1);
    }
    for(const y of [13,16,36,39])ring(c,{x:0,y},y<20?18:21,.12,gold);
    for(let j=-2;j<=2;j++)shard(c,{x:j*7,y:28},-pi/2,6,2,cyan);
    ring(c,{x:0,y:46},29,.18,gold);c.restore();
    if(v.hits)scatter(c,v.target,age,'#9ccaff',59);
  }else{
    for(let i=0;i<4;i++){
      const u=rise(age+12-i*2,12);
      if(!u || age>10)continue;
      const p=mix(v.source,v.target,u);
      c.save();c.globalAlpha*=pulse(age+13-i*2,10,23-i*2);
      c.translate(p.x,p.y);c.scale(.42,1);
      ring(c,{x:0,y:0},13+u*21,1,i%2?cyan:gold);
      ring(c,{x:0,y:0},15+u*21,1,'#cdc2ff');
      c.restore();
    }
    if(v.hits && age>=0 && age<18){
      const freeze=pulse(age+1,5,19);
      for(let i=0;i<18;i++){
        const a=i*pi/9;
        shard(c,{x:v.target.x+Math.cos(a)*23,y:v.target.y+Math.sin(a)*19},a,(10+i%4*5)*freeze,3*freeze,'#8bb6ff');
      }
    }
  }
};

function iris(c:C,p:P,r:number,open:number){
  if(r<=0 || open<=0)return;
  c.save();c.translate(p.x,p.y);c.scale(r/40,open*r/40);
  for(let x=-40;x<=40;x++){
    const y=17*(1-(x/40)**2);
    c.fillStyle='#ffbf89';c.fillRect(x,-y-1,1.2,2*y+2);
    c.fillStyle='#341265';c.fillRect(x,-y,1.2,2*y);
  }
  for(const [i,color] of ['#a343ff','#ff8cda','#ffe687','#160739'].entries()){
    c.fillStyle=color;c.beginPath();c.ellipse(0,0,[15,12,8,3][i],[15,12,10,11][i],0,0,2*pi);c.fill();
  }
  flash(c,5,-5,3,'#fff');c.restore();
}

const eye:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit,k=rise(f,10)*rise(47-f,14);
  const p={x:v.stage.x+v.stage.w/2,y:v.stage.y+34};
  if(back){
    shade(c,v,'#180530',k*.85);
    glow(c,p,70,violet,k*.58);
    c.globalAlpha*=k;
    for(let i=0;i<24;i++){
      const a=i*pi/12+f*.033;
      const q={x:p.x+Math.cos(a)*51,y:p.y+Math.sin(a)*26};
      shard(c,q,a,i%3===0?13:5,1.4,i%3===0?gold:violet);
    }
    iris(c,p,46,rise(f-5,9)*rise(43-f,8));
    if(v.hits)scatter(c,v.target,age,violet,66);
  }else{
    const gaze=pulse(age+8,8,16);
    if(gaze){
      const end=mix(p,v.target,ease(rise(age+8,8)));
      const angle=Math.atan2(end.y-p.y,end.x-p.x);
      const len=Math.hypot(end.y-p.y,end.x-p.x);
      c.save();c.translate(p.x,p.y);c.rotate(angle);
      for(const [i,color] of ['#b839ff99','#ff63de','#fff3cc'].entries()){
        const size=(9-i*3)*gaze;
        c.fillStyle=color;c.beginPath();c.moveTo(0,0);c.lineTo(len,-size);c.lineTo(len,size);c.fill();
      }
      c.restore();
    }
    if(v.hits && age>=0 && age<17){
      const r=28+age*.9;
      c.globalAlpha*=rise(17-age,9);
      for(let i=0;i<8;i++)ring(c,v.target,r,1,i%2?gold:violet,i*pi/4+age*.07,.57);
    }
  }
};

export function drawSight(c:C,p:P,remaining:number,t:number) {
  c.save();
  glow(c,p,14,violet,.45);
  iris(c,p,10,.95+.05*Math.sin(t*3));
  c.fillStyle='#1e0d38';c.fillRect(p.x-10,p.y+5,21,4);
  for(let i=0;i<5;i++){
    c.fillStyle=i<remaining?gold:'#4e3963';
    c.fillRect(p.x-9+i*4,p.y+6,3,2);
  }
  c.restore();
}

export const abyssEffects: Record<string,Paint> = {
  ult_thunderfang:stampede, ult_zero_dragon:rail, ult_angler:lure,
  ult_drowned_bell_lord:bell, ult_abyss_eye:eye,
};
