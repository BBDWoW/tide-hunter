import { glow } from './dragonStorm';
import { flash, ring, shard } from './fx-details';
import { mirrorPlate, emberScale, sealLock, iceSpire } from './ultimate-fx-guardian';
import { ease, mix, rise, shade, type UltPoint as P, type UltStage } from './ultimate-fx-shared';
import type { Paint } from './ultimate-tides';

type C = CanvasRenderingContext2D;
const pi=Math.PI, ice='#72eaff', violet='#c78fff', hot='#ff5619', gold='#ffdd75';
const fade=(f:number)=>ease(rise(f,10))*ease(rise(47-f,10));

// The same sky fades from the cast into the live zone, independent of camera width.
export function nightSea(c:C,s:UltStage,t:number,k:number){
  if(k<=0)return;
  c.save();c.globalAlpha*=k;
  const {x,y,w,h}=s,mid=x+w/2;
  const sky=c.createLinearGradient(0,y,0,y+h);
  sky.addColorStop(0,'#080b32f5');sky.addColorStop(.49,'#3d2279cf');
  sky.addColorStop(.61,'#805dce72');sky.addColorStop(1,'#130e55da');
  c.fillStyle=sky;c.fillRect(x,y,w,h);
  for(let i=-5;i<=5;i++){
    const p={x:mid+32*i,y:y+h*.31-i*7+Math.sin(i*1.7+t*.16)*4};
    glow(c,p,32+i%3*4,i%2?'#7756ee':'#2e70f8',.39);
  }
  for(let i=0;i<192;i++){
    const px=mid+((i*113)%373)-186;
    const py=y+(i<90?(i*43%83)*h/144:h*.32-(px-mid)*.21+(i*17%29)-14);
    if(py<y||py>y+h*.6)continue;
    const a=.6+.34*Math.sin(t*1.6+i*7);
    c.fillStyle=i%3?'#adcfff':'#fff8da';
    c.fillRect(Math.round(px),Math.round(py),a+.38,1);
    if(i%12===0){
      flash(c,px,py,3*a,ice);
      for(let j=0;j<4;j++){
        c.fillStyle=j%2?'#abaaff8a':'#9beaff78';
        c.fillRect(px+Math.sin(t*2+i+j)*3-3,y+h*.65+(i*37%26)+j*3,a*(8-j),1);
      }
    }
  }
  c.restore();
}

function burst(c:C,p:P,age:number,color:string,r:number){
  if(age<0||age>=15)return;
  const u=age/15;
  c.save();c.globalAlpha*=1-u*u;
  glow(c,p,r,color,(1-u)**3);
  for(let i=0;i<43;i++){
    const a=i*2.4,d=r*(.38+i%9*.09)*Math.sqrt(u);
    const q={x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d*.66+r*u*(u-.8)};
    if(i%4)shard(c,q,a+u*2,(2+i%7)*(1-u),(.6+i%3*.54)*(1-u),color);
    else flash(c,q.x,q.y,3*(1-u),gold);
  }
  c.restore();
}

const mirror:Paint=(c,f,v,back,[hit],cue)=>{
  const age=f-hit,k=fade(f),{source,target,dir}=v;
  if(back){
    shade(c,v,'#180933',k*.75);
    if(v.hits)burst(c,target,age,violet,65);
  }
  c.globalAlpha*=k;
  for(let i=-2;i<=2;i++){
    const u=ease(rise(age+9-Math.abs(i),9-Math.abs(i)));
    const q=mix({x:source.x+dir*(27-Math.abs(i)*8),y:source.y+i*14},target,u);
    q.y-=Math.sin(pi*u)*i*11;
    if(age<0 && back===(i!==0)){
      const scale=(.66-Math.abs(i)*.12)*rise(f-2*Math.abs(i),8);
      glow(c,q,23,violet,.62);
      mirrorPlate(c,q.x,q.y,dir,scale);
      flash(c,q.x+dir*6,q.y-16+f%12*2,3,ice);
      if(u>0)shard(c,q,dir===1?pi:0,23*Math.sin(u*pi),1.5,violet);
    }
    if(v.cue && !back && Math.abs(i)===1 && age>1){
      const t=ease(rise(age-1,cue-hit-1));
      const p=mix(target,{x:source.x+dir*28,y:source.y+i*12},t);
      p.y+=i*21*Math.sin(pi*t);
      mirrorPlate(c,p.x,p.y,i,.24+t*.19);
      flash(c,p.x,p.y-9,4*t,violet);
    }
  }
};

function crown(c:C,p:P,k:number){
  if(k<=0)return;
  c.save();c.translate(p.x,p.y);c.scale(k,k);
  for(let i=-2;i<=2;i++){
    c.save();c.translate(i*9,Math.abs(i)*2);c.rotate(i*.24);
    iceSpire(c,0,-5,i<0?-1:1,.46-.09*Math.abs(i));
    c.restore();
  }
  c.fillStyle='#3761b0';c.fillRect(-20,2,40,5);
  c.fillStyle=ice;c.fillRect(-19,2,38,1);c.fillRect(-17,6,34,1);
  for(let i=-2;i<=2;i++)flash(c,i*8,4,i?1.5:4,gold);
  c.restore();
}

const frost:Paint=(c,f,v,back,[hit],cue)=>{
  const age=f-hit,k=fade(f),{target,ground,source}=v;
  c.globalAlpha*=k;
  if(back){
    shade(c,v,'#092569',.68);
    for(let i=0;i<78;i++){
      const x=v.stage.x+(i*67+f*1.4)%v.stage.w,y=v.stage.y+(i*31+f*(i%3+1))%v.stage.h;
      if(i%8){c.fillStyle='#d6feff';c.fillRect(x,y,1,1)}
      else flash(c,x,y,2,ice);
    }
    if(v.hits){
      burst(c,target,age,ice,57);
      for(let i=-4;i<=4;i++){
        const height=rise(age+2-Math.abs(i)*.6,4)*rise(16-age,7);
        c.save();c.translate(ground.x+i*8,ground.y);c.rotate(i*.13);
        iceSpire(c,0,-22*height,i<0?-1:1,height*(.94-Math.abs(i)*.1));c.restore();
      }
    }
    return;
  }
  const u=ease(rise(age+10,10)),p=mix(source,target,u);
  p.y-=Math.min(24,p.y-v.stage.y-23)*(1-u)+26*Math.sin(u*pi);
  p.y=Math.max(v.stage.y+31,p.y);
  if(age<0){glow(c,p,42,ice,.7);crown(c,p,rise(f,9))}
  if(v.cue && age>0){
    const body={x:v.origin.x,y:v.origin.y-30};
    const q={x:body.x,y:Math.max(v.stage.y+31,body.y-32)};
    crown(c,q,ease(rise(f-cue+6,6)));
    const g=rise(age,7);
    ring(c,body,34*g,1.05,ice,f*.2,pi*1.55);
    glow(c,q,25,ice,g*.4);
  }
};

const scales:Paint=(c,f,v,back,[hit],cue)=>{
  const age=f-hit,{source,target,dir}=v;
  c.globalAlpha*=fade(f);
  if(back){
    shade(c,v,'#380b24',.74);
    if(v.hits)burst(c,target,age,hot,72);
    for(let i=0;i<50;i++){
      const x=v.stage.x+(i*73)%v.stage.w,y=v.stage.y+v.stage.h-(i*29+f*(1+i%4))%v.stage.h;
      shard(c,{x,y},-1.3,1+i%4,.65,i%2?gold:hot);
    }
  }
  for(let i=-4;i<=4;i++){
    const a=i*.59+f*.19,u=ease(rise(age+10-Math.abs(i),10-Math.abs(i)));
    if(back!==(Math.sin(a)<0))continue;
    if(age<0){
      const p=mix({x:source.x+dir*34*Math.sin(a),y:source.y+26*Math.cos(a)},target,u);
      p.y+=i*5*Math.sin(u*pi);
      glow(c,p,21,hot,.83);
      if(u>0)shard(c,p,dir===1?pi:0,35*Math.sin(u*pi),3,hot);
      emberScale(c,p.x,p.y,dir,.3+u*.06);
      flash(c,p.x+dir*5,p.y-2,2,gold);
    }else if(v.cue){
      const g=rise(f-cue+8,8);
      const p={x:v.origin.x+Math.cos(a)*34,y:v.origin.y-23+Math.sin(a)*17};
      glow(c,p,18,hot,g);emberScale(c,p.x,p.y,dir,.26*g);
    }
  }
};

const scan:Paint=(c,f,v,back,[hit],cue)=>{
  const age=f-hit,{target,source}=v;
  c.globalAlpha*=fade(f);
  const p=mix(source,target,ease(rise(f-4,11)));
  const color=age<0?ice:'#ff5798';
  if(back){
    shade(c,v,'#011c34',.88);
    for(let i=0;i<110;i++){
      const x=v.stage.x+i*17%v.stage.w,y=v.stage.y+(i*43+f*(i%4+1))%v.stage.h;
      c.fillStyle=i%4?'#2dd9ec68':'#66ffdeb0';c.fillRect(x,y,1+i%3,1);
    }
    if(v.hits)burst(c,target,age,ice,53);
    return;
  }
  if(age<9){
    const r=28+12*(1-ease(rise(f-10,13)));
    c.fillStyle=color;
    for(const dx of [-1,1])for(const dy of [-1,1]){
      const x=p.x+r*dx,y=p.y+r*dy;
      c.fillRect(x,y,-dx*10,-dy*2);c.fillRect(x,y,-dx*2,-dy*10);
    }
    const y=p.y+Math.sin((f-hit)*.36)*r;
    glow(c,{x:p.x,y},26,color,.45);
    c.fillStyle=color;c.fillRect(p.x-r,y,2*r,1);
    for(let i=0;i<16;i++){
      c.fillStyle=i%3?color:'#ffffff';
      c.fillRect(p.x-r+i*3.5,p.y+r+3,2,1+(i*7+Math.floor(f))%5);
    }
    if(v.hits&&age>=0)for(let i=0;i<19;i++){
      c.fillStyle=i%2?'#ff459ac0':'#38fff5aa';
      c.fillRect(p.x+Math.sin(i+f)*34,p.y+i*3-26,5+i%9,1.5);
    }
  }
  if(v.cue && f>cue-6){
    const k=ease(rise(f-cue+6,6));
    sealLock(c,target.x,target.y-21*k,1,k);
  }
};

const stars:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit,{target,source,dir}=v;
  if(back){
    nightSea(c,v.stage,f*.1,fade(f));
    if(v.hits)burst(c,target,age,violet,85);
    return;
  }
  c.globalAlpha*=fade(f);
  for(let i=-4;i<=4;i++){
    const u=ease(rise(f-Math.abs(i),12)),fall=rise(age+9,9)**2;
    const p=mix(source,{x:target.x-dir*58+i*14,y:v.stage.y+13+Math.abs(i)*4},u);
    const q=mix(p,target,fall);
    if(age>=0)continue;
    const r=i?3:8;
    glow(c,q,r*4,i?ice:violet,.68);
    if(fall>0)shard(c,q,Math.atan2(p.y-target.y,p.x-target.x),42*Math.sqrt(fall),r*.55,violet);
    flash(c,q.x,q.y,r,gold);
    if(!i)ring(c,q,12,.53,ice,f*.19,pi*1.6);
  }
};

export function ward(c:C,p:P,dir:number,t:number,mirror:boolean,heat:number,seal:number){
  const x=p.x+dir*28,y=p.y-11+Math.sin(t*2)*1.5;
  if(mirror)mirrorPlate(c,x,y-8,dir,.32);
  if(heat)for(let i=0;i<Math.min(3,heat);i++){
    const q={x:p.x+dir*(14+i*7),y:p.y-3-i*2};
    glow(c,q,9,hot,.68);emberScale(c,q.x,q.y,dir,.15);
  }
  if(seal){
    sealLock(c,x,y-(mirror?28:7),1,.62);
    c.fillStyle=ice;
    for(let i=0;i<Math.min(3,seal);i++)c.fillRect(x-5+i*4,y-(mirror?19:0),3,1.5);
  }
}

export const astralEffects:Record<string,Paint>={
  ult_shardfox_2:mirror,ult_frostking:frost,ult_lavadragon:scales,
  ult_mainframe_leviathan:scan,ult_nether_whale:stars,
};
