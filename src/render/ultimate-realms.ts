import { glow } from './dragonStorm';
import { flash, ring, shard } from './fx-details';
import { antler } from './ultimate-fx-guardian';
import { portal, script, timeGlass } from './ultimate-fx-finale';
import { ease, mix, rise, shade, type UltPoint as P, type UltStage } from './ultimate-fx-shared';
import type { Paint } from './ultimate-tides';

type C=CanvasRenderingContext2D;
const pi=Math.PI, gold='#ffda74', leaf='#85ff94', cyan='#54edff', mint='#61ffda';
const envelope=(f:number)=>ease(rise(f,10))*ease(rise(47-f,10));

function spray(c:C,p:P,t:number,color:string,r:number){
  if(t<0||t>=1)return;
  c.save();c.globalAlpha*=1-t*t;
  glow(c,p,r,color,(1-t)**3);
  for(let i=0;i<42;i++){
    const a=i*2.4,d=r*(.37+i%8*.095)*Math.sqrt(t);
    const q={x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d*.62+r*t*(t-.88)};
    if(i%3)shard(c,q,a+t*2,(2+i%8)*(1-t),(.6+i%3*.55)*(1-t),color);
    else flash(c,q.x,q.y,3*(1-t),gold);
  }
  c.restore();
}

function bloom(c:C,p:P,r:number){
  c.save();c.translate(p.x,p.y);
  for(let i=0;i<6;i++){
    c.rotate(pi/3);
    c.fillStyle=i%2?'#ffb8bd':'#fff4cc';
    c.fillRect(-r*.3,-r,r*.6,r*.83);
  }
  c.fillStyle=gold;c.fillRect(-r*.32,-r*.32,r*.64,r*.64);c.restore();
}

// Follow the protected side across switches. Only the zone grants survival.
export function sanctuary(c:C,s:UltStage,p:P,t:number,k:number){
  if(k<=0)return;
  c.save();c.globalAlpha*=k;
  const g=c.createLinearGradient(0,s.y,0,s.y+s.h);
  g.addColorStop(0,'#083e3ed4');g.addColorStop(.53,'#558b4136');g.addColorStop(1,'#0051478c');
  c.fillStyle=g;c.fillRect(s.x,s.y,s.w,s.h);
  for(let i=0;i<72;i++){
    const x=s.x+(i*117)%s.w,y=s.y+(i*47)%13;
    c.fillStyle=['#154e44','#246549','#468c50','#84b65f'][i%4];
    c.fillRect(x,y-12,7+i%12,10+i%7);
    if(i%5===0)bloom(c,{x,y},2.3);
    const py=s.y+s.h-((i*31+t*7)%s.h);
    if(i%8===0)flash(c,x,py,2+Math.sin(i+t*2),gold);
    else{c.fillStyle='#fff6ad';c.fillRect(x,py,1,1)}
  }
  glow(c,p,45,leaf,.46);
  ring(c,p,36,.23,gold);
  for(const d of [-1,1]){
    antler(c,p.x+d*30,p.y-13,d,.53);
    bloom(c,{x:p.x+d*32,y:p.y-24},4+Math.sin(t*2));
  }
  c.restore();
}

const grove:Paint=(c,f,v,back,[hit])=>{
  const {source,target,ground,dir}=v,age=f-hit;
  c.globalAlpha*=envelope(f);
  if(back){
    shade(c,v,'#06372b',.64);
    if(v.hits){
      spray(c,target,age/15,leaf,68);
      for(let i=-3;i<=3;i++){
        const k=ease(rise(age+3-Math.abs(i),5))*rise(18-age,6);
        if(!k)continue;
        const p={x:ground.x+i*11,y:Math.max(v.stage.y+41,ground.y-(32-Math.abs(i)*4)*k)};
        antler(c,p.x,p.y,i<0?-1:1,k*(1.32-.16*Math.abs(i)));
        bloom(c,{x:p.x,y:p.y-19*k},6*k);
      }
    }
    return;
  }
  for(let i=-5;i<=5;i++){
    const u=ease(rise(age+11-Math.abs(i),11-Math.abs(i)));
    const p=mix({x:source.x+dir*(25-Math.abs(i)*4),y:source.y+i*6},target,u);
    p.y+=Math.sin(pi*u)*i*6;
    if(age<0){
      glow(c,p,14,leaf,.56);
      shard(c,p,dir===1?pi:0,8+u*7,2.3,leaf);
      bloom(c,p,3+Math.sin(f*.3+i));
    }
  }
};

const rewind:Paint=(c,f,v,back,[hit],cue)=>{
  const {source,target}=v;
  c.globalAlpha*=envelope(f);
  const center={x:v.origin.x,y:v.origin.y-31};
  if(back){
    shade(c,v,'#251442',.79);
    const radius=Math.max(0,Math.min(47,center.y-v.stage.y-9,v.stage.y+v.stage.h-center.y-6))*ease(rise(f,11))*rise(38-f,12);
    glow(c,center,63,gold,.46);
    ring(c,center,radius,.93,gold);
    for(let i=0;i<60;i++){
      const a=i*pi/30-f*.055;
      const p={x:center.x+radius*Math.cos(a),y:center.y+radius*.93*Math.sin(a)};
      shard(c,p,a,i%5?2:7,i%5?.45:1.6,gold);
    }
    if(v.hits)spray(c,target,(f-hit)/13,gold,61);
    return;
  }
  const focus={x:source.x+v.dir*30,y:Math.max(30,source.y-10)};
  const u=ease(rise(f-cue,hit-cue));
  const p=mix(focus,target,u);
  if(f<hit){
    c.save();c.translate(p.x,p.y);c.rotate(-pi*ease(rise(f-9,12))-u*pi*2);
    timeGlass(c,0,0,1,.68);c.restore();
    for(let i=0;i<46;i++){
      const a=i*2.4-f*.18,r=(1-(i*17+f*2)%50/50)*52;
      const x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r*.8;
      c.fillStyle=i%2?gold:'#fff4c5';c.fillRect(x,y,1+i%2,1);
    }
  }
  if(v.cue && f>=cue-2 && f<cue+9){
    for(let i=-2;i<=2;i++)flash(c,center.x+i*10,center.y+19-(f-cue)*4+Math.abs(i)*3,3,leaf);
  }
};

const rewrite:Paint=(c,f,v,back,[hit],cue)=>{
  const {source,target,dir}=v,age=f-hit;
  c.globalAlpha*=envelope(f);
  if(back){
    shade(c,v,'#071e36',.86);
    for(let i=0;i<70;i++){
      const x=v.stage.x+(i*31)%v.stage.w,y=(i*57+f*2)%v.stage.h;
      c.fillStyle=i%3?'#41e7b76b':'#98ffdbb0';
      c.fillRect(x,y,1,5);c.fillRect(x,y,4,1);c.fillRect(x+2,y+3,2,1);
    }
    if(v.hits)spray(c,target,age/14,mint,60);
    return;
  }
  if(age<0)for(let i=-2;i<=2;i++){
    const u=ease(rise(age+10-Math.abs(i),10-Math.abs(i)));
    const p=mix({x:source.x+dir*(31-i*i*4),y:source.y+i*13},target,u);
    p.y+=Math.sin(u*pi)*i*14;
    glow(c,p,20,mint,.48);
    script(c,p.x,p.y,dir,.49+u*.18);
  }
  if(v.cue && age>=0){
    const t=ease(rise(f-hit,cue-hit));
    for(let i=-1;i<=1;i++){
      const x=target.x+i*19,y=target.y-29+48*t;
      c.fillStyle='#ff728e';
      for(let j=0;j<6;j++)c.fillRect(x-6+j,y+j,13-j*2,1.5);
      c.fillStyle='#ffe2ab';c.fillRect(x-5,y,11,1);
    }
    for(let i=0;i<18;i++){
      const y=target.y-28+i*3;
      c.fillStyle=i%2?'#72ffddbf':'#fff9ccbf';
      c.fillRect(target.x+Math.sin(i*21+f)*31,y,2+9*(1-t),1.4);
    }
  }
};

const boundary:Paint=(c,f,v,back,[hit],cue)=>{
  const {source,target,dir}=v,age=f-hit;
  c.globalAlpha*=envelope(f);
  const a={x:source.x+dir*31,y:source.y},b={x:target.x-dir*25,y:target.y};
  if(back){
    shade(c,v,'#0b0c38',.84);
    for(const p of [a,b]){
      glow(c,p,48,cyan,.66);
      portal(c,p.x,p.y,p===a?dir:-dir,.95*rise(f,9));
      for(let i=0;i<24;i++){
        const angle=i*pi/12+f*.085;
        shard(c,{x:p.x+Math.cos(angle)*24,y:p.y+Math.sin(angle)*35},angle,4,1,cyan);
      }
    }
    if(v.hits)spray(c,target,age/14,cyan,74);
    return;
  }
  if(age<0){
    const p=mix(a,target,ease(rise(age+10,10)));
    for(let i=-4;i<=4;i++)shard(c,{x:p.x,y:p.y+i*4},dir===1?pi:0,31-i*i,1.8,i%2?cyan:'#ae87ff');
  }else if(v.cue){
    const t=ease(rise(age-1,cue-hit));
    const p=mix(target,a,t);
    p.y-=20*Math.sin(t*pi);
    for(let i=0;i<14;i++){
      const angle=i*2.4+f*.2;
      flash(c,p.x+Math.cos(angle)*14,p.y+Math.sin(angle)*14,2,gold);
    }
    if(v.stolenShield)portal(c,p.x,p.y,-dir,.49);
    else flash(c,p.x,p.y,7,cyan);
  }
};

export const realmEffects:Record<string,Paint>={
  ult_vine_antler_deer:grove,ult_hourglass_wyrm_2:rewind,
  ult_primal_script_2:rewrite,ult_domain_realm_core:boundary,
};

// Movie contact is in source seconds, so playback speed and hitstop stay aligned.
export function movieContact(c:C,p:P,dir:number,kind:'daybreak'|'convergence'|'godhandPull',age:number,opacity:number){
  if(age<-.45 || age>1.18)return;
  c.save();c.globalAlpha*=opacity*rise(age+.45,.4)*rise(1.18-age,.43);
  if(kind==='godhandPull'){
    // Two stolen skills, no damage flash. One-slot theft uses the normal battle renderer.
    for(const side of [-1,1]){
      const t=ease(rise(age,.88));
      const q={x:p.x-dir*(21+t*89),y:p.y-23-25*Math.sin(t*pi)+side*14};
      glow(c,q,19,gold,.75);
      c.save();c.translate(q.x,q.y);c.rotate(pi*.25+t*pi);
      c.fillStyle='#ffdf8d';c.fillRect(-6,-6,12,12);
      c.fillStyle=side<0?'#8250ba':'#306caf';c.fillRect(-5,-5,10,10);
      flash(c,0,0,4,gold);c.restore();
    }
  }else if(kind==='convergence'){
    for(const side of [-1,1]){
      const color=side<0?gold:cyan;
      const t=rise(age,1.17);
      const q={x:p.x+side*(14+32*t),y:p.y-6};
      spray(c,q,t,color,65);
      for(let i=0;i<16;i++){
        const a=(i/15-.5)*1.7-pi/2+side*.61;
        const d=(26+i%5*8)*Math.sqrt(t);
        shard(c,{x:q.x+Math.cos(a)*d,y:q.y+Math.sin(a)*d},a,(1-t)*(6+i%6),1.4,color);
      }
    }
  }else{
    for(let i=0;i<68;i++){
      const t=rise(age+.13-i%5*.04,1);
      if(!t||t===1)continue;
      const x=p.x+(i%2?1:-1)*(8+(32+i%9*5)*t);
      const y=p.y-4-(26+i%8*6)*4*t*(1-t);
      c.fillStyle=i%3?'#b9ffff':'#61c9ff';
      c.fillRect(Math.round(x),Math.round(y),1+i%2,1+Math.abs(t-.5)*5);
    }
  }
  c.restore();
}
