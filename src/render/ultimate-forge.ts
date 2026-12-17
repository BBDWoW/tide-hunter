import { glow } from './dragonStorm';
import { flash, ring, shard } from './fx-details';
import { ease, mix, rise, shade, type UltPoint as P } from './ultimate-fx-shared';
import type { Paint } from './ultimate-tides';

type C = CanvasRenderingContext2D;
const pi = Math.PI;
const pulse = (age:number, peak:number, end:number) => rise(age,peak)*rise(end-age,end-peak);
const fire='#ff6c23', gold='#ffd875', ice='#83efff';

// 碎片沿拋物線散開，靠近地面時收掉高光。
function debris(c:C,p:P,age:number,tint:string,span:number) {
  if(age<0 || age>=16)return;
  const t=age/16;
  c.save(); c.globalAlpha*=rise(16-age,8);
  glow(c,p,span,tint,rise(6-age,6)*.85);
  for(let i=0;i<38;i++){
    const a=i*2.4, r=span*(.56+i%8*.11)*t;
    const x=p.x+r*Math.cos(a),y=p.y+r*Math.sin(a)*.65+span*t*(t-.98);
    if(i%4===0)flash(c,x,y,2,tint);
    else shard(c,{x,y},a+t*1.6,(2+i%7)*(1-t),.6+i%3*.43,tint);
  }
  c.restore();
}

function snowflake(c:C,p:P,r:number,angle:number) {
  c.save();c.translate(p.x,p.y);c.rotate(angle);
  for(let j=0;j<6;j++){
    c.rotate(pi/3);
    shard(c,{x:r*.21,y:0},0,r*.79,r*.055,ice);
    for(const sign of [-1,1]) {
      shard(c,{x:r*.56,y:0},sign*.77,r*.31,r*.032,'#b4bcff');
      shard(c,{x:r*.76,y:0},sign*.77,r*.15,r*.021,ice);
    }
  }
  c.restore();
}

const hoof:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit, land=age+6;
  if(back){
    shade(c,v,'#142353',pulse(f,16,46)*.56);
    const jump=pulse(f,12,19);
    if(jump){
      glow(c,v.source,44,ice,jump);
      snowflake(c,v.source,22*jump,f*.1);
    }
    if(land>=0 && land<12){
      c.save(); c.globalAlpha*=1-land/12;
      ring(c,v.origin,9+land*5,.24,ice); c.restore();
    }
    if(!v.hits)return;
    for(let i=0;i<32;i++){
      const u=i/31, k=pulse(land-6*u+1,3,13);
      if(!k)continue;
      const p=mix(v.origin,v.ground,u);
      p.y+=Math.sin(i*2.3)*5;
      shard(c,p,-pi/2+Math.sin(i*4)*.72,k*(6+i%6*4),k*3.5,'#44acff');
    }
    const bloom=pulse(age+2,6,23);
    if(bloom){
      c.globalAlpha*=bloom;
      glow(c,v.target,69,'#39bfff',.65);
      snowflake(c,v.target,46*Math.sqrt(bloom),age*.024);
    }
  } else if(v.hits){
    debris(c,v.target,age,ice,66);
    if(age>=0 && age<20){
      const k=pulse(age+1,4,21);
      for(let i=-4;i<=4;i++){
        const p={x:v.ground.x+i*6,y:v.ground.y+3};
        shard(c,p,-pi/2+i*.11,(10+Math.abs(i)*7)*k,4*k,'#629aff');
      }
    }
  }
};

const jaws:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit, charge=pulse(f,15,24);
  if(back){
    shade(c,v,'#390f37',pulse(f,20,47)*.63);
    glow(c,v.source,48,fire,charge);
    if(v.hits)debris(c,v.target,age,fire,66);
  }
  if(!v.hits || age < -13 || age>=17)return;
  const reach=ease(rise(age+13,13)), close=ease(rise(age+5,5));
  c.globalAlpha*=rise(17-age,10);
  // 熾熱的骨牙先在目標四周張開，再交錯咬下。
  const heat=rise(age+13,8);
  if(back){
    for(let i=0;i<36;i++){
      const t=Math.max(0,reach-i/44);
      const p=mix(v.source,v.target,t);
      p.y+=Math.sin(i*2.4)*11-8*Math.sin(t*pi);
      shard(c,p,v.dir>0?0:pi,(1-i/36)*11,1.5,fire);
    }
    glow(c,v.target,47,fire,heat*.72);
    return;
  }
  c.globalAlpha*=heat;
  for(const sign of [-1,1]){
    for(let i=-4;i<=4;i++){
      const spread=(1-close)*10+Math.max(0,age-3)*1.3;
      const x=v.target.x+i*(7+spread*.15)+sign*1.5;
      const y=v.target.y+sign*(25+spread-i*i*.79);
      const a=-sign*pi/2-i*sign*.13;
      const h=(i%2===0?12:19)*heat;
      c.save();c.translate(x,y);c.rotate(a);
      c.fillStyle='#672438';c.fillRect(-4,-4,8,8);
      c.fillStyle='#f9551a';c.fillRect(-3,-3,6,6);
      shard(c,{x:2,y:0},0,h,3.7,'#ff9327');
      shard(c,{x:-2,y:0},pi,6+(i*17+f*3+100)%8,2,fire);
      c.restore();
    }
  }
};

function hex(c:C,x:number,y:number,r:number,fill:string,stroke:string){
  c.beginPath();
  for(let i=0;i<6;i++)c.lineTo(x+Math.cos(i*pi/3)*r,y+Math.sin(i*pi/3)*r);
  c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=.85;c.stroke();
}

const armor:Paint=(c,f,v,back,[hit],cue)=>{
  const age=f-hit, k=pulse(f,15,26);
  if(back){
    shade(c,v,'#3e1626',pulse(f,16,47)*.55);
    glow(c,v.source,48,fire,k);
    if(v.hits)debris(c,v.target,age,'#ff9638',66);
  }else if(age>=-9 && age<7){
    // 鉗刃由爪尖揮出，三層切面收束至同一落點。
    const t=ease(rise(age+9,9)), head=mix(v.source,v.target,t);
    head.y-=18*Math.sin(pi*t);
    c.globalAlpha*=rise(7-age,7);
    for(let j=-1;j<=1;j++){
      const x=head.x+j*v.dir*5, y=head.y+j*10;
      c.save(); c.translate(x,y); c.scale(v.dir,1);
      c.rotate(.7*t-.22);
      const len=10+44*t, h=j===0?8:5;
      for(let i=0;i<3;i++){
        const w=h*(1-i*.32);
        c.fillStyle=['#d43319','#ff9724','#fff7be'][i];
        c.beginPath();c.moveTo(6,0);c.lineTo(-len*.35,-w);c.lineTo(-len,-w*.5);
        c.lineTo(-len*.43,w*.44);c.lineTo(-len*.12,w);c.fill();
      }
      c.restore();
    }
    glow(c,head,29,fire,.88);
    for(let i=0;i<17;i++){
      const p=mix(v.source,head,i/17);
      p.y+=Math.sin(i*9+f)*15;
      shard(c,p,v.dir>0 ? .3 : pi-.3,2+i%5,1,gold);
    }
  }
  if(!v.cue || f<cue-9)return;
  const join=ease(rise(f-cue+9,9)), fade=rise(47-f,9);
  c.globalAlpha*=join*fade;
  const center={x:v.origin.x,y:v.origin.y-24};
  if(back)glow(c,center,60,gold,.7);
  for(let i=0;i<12;i++){
    const a=i*pi/6+(1-join)*.88;
    if((Math.sin(a)<0)!==back)continue;
    const x=center.x+Math.cos(a)*(34+32*(1-join)),y=center.y+Math.sin(a)*25;
    hex(c,x,y,7,'#972e19bf',gold);
    hex(c,x,y,4,'#ff8624cc','#fffbc2');
    if(f===cue || f===cue+1)flash(c,x,y,6,ivory);
  }
};
const ivory='#fff7ca';

const decode:Paint=(c,f,v,back,[hit],cue)=>{
  const age=f-hit, scan=pulse(f,12,33);
  if(back){
    shade(c,v,'#091244',pulse(f,14,47)*.69);
    if(v.hits)debris(c,v.target,age,'#38ecff',51);
    const {x,y,w,h}=v.stage;
    c.globalAlpha*=scan*.42;
    for(let i=0;i<50;i++){
      const px=x+i*47%w, py=y+(i*17+f*(1+i%3))%h;
      for(let j=0;j<6;j++){
        c.fillStyle=j?'#3fe6fc':'#fff';
        c.fillRect(px,py-j*6,1+(i+j)%3,3);
      }
    }
    return;
  }
  if(scan){
    c.save();c.globalAlpha*=scan;
    const r=25+15*(1-scan);
    for(const dx of [-1,1])for(const dy of [-1,1]){
      const x=v.target.x+dx*r,y=v.target.y+dy*r*.76;
      c.fillStyle=ice;c.fillRect(x,y,-dx*11,dy*2);c.fillRect(x,y,dx*2,-dy*8);
    }
    const beam=mix(v.source,v.target,ease(rise(age+11,11)));
    glow(c,beam,32,ice,.85);
    for(let i=-9;i<=9;i++){
      const width=3+(i*17+f*7+300)%12;
      c.fillStyle=i%2?'#58ebff':'#f0ffff';
      c.fillRect(beam.x-v.dir*width,beam.y+i*2,v.dir*width,1.35);
    }
    c.restore();
  }
  if(!v.cue || f<hit+1)return;
  for(let i=0;i<32;i++){
    const delay=i%6, t=ease(rise(age-1-delay,cue-hit-1-delay));
    const p=mix(v.target,v.source,t);
    p.y+=Math.sin(pi*t)*((i*17)%48-29);
    const r=(1+i%3)*rise(1-t,.18);
    c.fillStyle=i%3?'#75fff5':'#ffe879';c.fillRect(p.x-r,p.y-r,r*2,r*2);
  }
  glow(c,v.source,46,'#5dffda',pulse(f-cue+3,3,12));
};

const wall:Paint=(c,f,v,back,[hit],cue)=>{
  const age=f-hit;
  if(back){
    shade(c,v,'#2a1839',pulse(f,15,47)*.54);
    if(v.hits)debris(c,v.target,age,gold,63);
  }
  if(age>=-12 && age<8){
    const p=mix(v.source,v.target,ease(rise(age+12,12)));
    c.save();c.globalAlpha*=pulse(age+13,12,21);
    for(let i=-3;i<=3;i++){
      const x=p.x-v.dir*i*i*2.3, y=p.y+i*9;
      hex(c,x,y,5.7,'#ff581fbf',gold);
      hex(c,x,y,3.4,'#ffb828',ivory);
      shard(c,{x:x-v.dir*6,y},v.dir>0?pi:0,9+(i*7+f*3+100)%17,1.7,fire);
    }
    glow(c,p,40,fire,.65);
    c.restore();
  }
  if(!v.cue || f<hit || !back)return;
  const fade=rise(47-f,9);
  c.globalAlpha*=fade;
  const center={x:v.origin.x+v.dir*12,y:v.origin.y-32};
  glow(c,center,72,'#ff9021',.48*rise(age,10));
  for(let i=-5;i<=5;i++)for(let j=-2;j<=3;j++){
    const d=Math.abs(i)+Math.abs(j), on=rise(f-cue+10-d,3);
    if(!on)continue;
    const x=center.x+i*13.5, y=center.y+(j+(i%2)*.5)*15.59;
    hex(c,x,y,8.9*on,'#ff711b32',d>5?'#ff923d99':'#ffe39d');
    if(f-cue+3===d)flash(c,x,y,4,gold);
  }
};

export const forgeEffects:Record<string,Paint>={
  ult_frost_qilin:hoof, ult_cinderbone:jaws, ult_forgeclaw_2:armor,
  ult_cipher_whale:decode, ult_firewall_warden_2:wall,
};
