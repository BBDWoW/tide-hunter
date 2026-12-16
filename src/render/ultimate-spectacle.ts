import { glow } from './dragonStorm';
import { flash, ring, shard } from './fx-details';
import { mix, rise, type UltimateFx, type UltPoint as P, type UltVisual } from './ultimate-fx-shared';

type C = CanvasRenderingContext2D;
type Backdrop = (c: C, f: number, v: UltVisual) => void;
const pi = Math.PI;
const pulse = (age: number, peak: number, end: number) => rise(age, peak) * rise(end-age, end-peak);

// Equal seeds on both clients. Gravity returns each fragment to the local floor.
function burst(c: C, p: P, age: number, color: string, size: number) {
  if (age < 0 || age >= 18) return;
  c.save();
  c.globalAlpha *= rise(18-age, 8);
  const t = age / 18;
  ring(c, p, size * Math.sqrt(t), .21, color);
  for (let i=0; i<32; i++) {
    const vx = (i%2 ? 1 : -1) * (.12 + i*17%31/35);
    const vy = .75 + i*13%29/13;
    const x = p.x + vx * size * t, y = p.y - size*t*(vy-3*t);
    if (y>p.y) continue;
    shard(c, {x,y}, Math.atan2(6*t-vy,vx), 1+(1-t)*(i%6+1), .6+i%3*.35, color);
  }
  c.restore();
}

// 依每片岩層的寬度、傾角與落地時間畫出斷面。
function rock(c:C, x:number,y:number,r:number,angle:number) {
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(r,r);
  const face=(color:string,...points:number[])=>{
    c.beginPath();
    for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
    c.fillStyle=color;c.fill();
  };
  face('#402d42',-1,-.1,-.48,-.84,.5,-.76,1,-.28,.77,.52,-.42,.71);
  face('#794451',-1,-.1,.18,-.23,.4,.57,-.42,.71);
  face('#bb6550',.18,-.23,1,-.28,.77,.52,.4,.57);
  face('#eb975d',-1,-.1,-.48,-.84,.5,-.76,1,-.28,.18,-.23);
  face('#ffde90',-1,-.1,-.48,-.84,.5,-.76,-.4,-.62);
  face('#593747',-.72,-.1,-.2,.1,-.32,.5,-.34,.16);
  c.restore();
}
const quake: Backdrop = (c,f,v) => {
  const {origin,ground,source,hits} = v;
  const jump=pulse(f-7,6,12);
  if(jump) {
    c.fillStyle='#351c39aa';
    c.beginPath(); c.ellipse(origin.x,origin.y,24+jump*10,5,0,0,2*pi);c.fill();
    glow(c,origin,47,'#ff7025',jump*.65);
    if(f>=14)for(let i=-3;i<=3;i++) {
      c.fillStyle='#ffeda1bb'; c.fillRect(source.x+i*8,source.y-46+i*i,1,9+f%3*4);
    }
  }
  burst(c,origin,f-18,'#ffb755',54);
  if(!hits)return;
  const age=f-18;
  // 斷層沿地面推進，先亮出裂縫，再掀起碎石與塵土。
  for(let i=0;i<32;i++){
    const p=mix(origin,ground,i/31), t=age-i*6/31;
    if(t<0||t>=19)continue;
    const k=pulse(t,2,19), y=p.y+Math.sin(i*12.1)*7;
    c.save(); c.globalAlpha*=k;
    glow(c,{x:p.x,y},16,'#ff690d',.48);
    c.fillStyle='#522936';c.fillRect(p.x-4,y-1,8,3);
    c.fillStyle='#ffdf72';c.fillRect(p.x-4,y,9,1.5);
    if(i%3)for(let b=0;b<3;b++){
      const size=(i*7%9+5)*(1+t/22);
      c.fillStyle=['#64374799','#ce785799','#ffcd89aa'][b];
      c.beginPath();c.ellipse(p.x+Math.cos(i*7.5)*t*1.6,y-t*(.6+i%4*.31)-b*2,size,size*.65,0,0,pi*2);c.fill();
    }
    c.restore();
    const u=t/(9+i%8);
    if(u>=1)continue;
    const height=4*u*(1-u)*(8+i*13%29+(i>24?24:0));
    rock(c,p.x+Math.sin(i*9)*u*42,y-height,(2+i*13%8)*rise(1-u,.32),i+t*.18*(i%2?1:-1));
  }
};

const tsunami: Backdrop = (c,f,v) => {
  for(let i=0;i<Math.min(v.hits,2);i++){
    const age=f-(i?34:18), k=pulse(age+12,11,25);
    if(!k)continue;
    const p=mix(v.origin,v.ground,rise(age+11,11)**1.55);
    c.save(); c.translate(p.x+v.dir*Math.max(0,age)*5,p.y); c.scale(v.dir,1);
    c.globalAlpha*=Math.min(1,1.5*k);
    // 浪峰越過浪底，沿內側翻捲，白沫在浪頂分離。
    for(let j=0;j<2;j++){
      const h=(54+i*5-j*18)*k, dx=-j*36;
      const curl=rise(age+7,11);
      // 以水平切片連接浪腹與浪唇，避免浪峰出現垂直斷面。
      for(let y=0;y<h;y++){
        const u=y/h;
        const edge=dx-2*k-19*k*Math.sin(u*pi)+5*k*u**6;
        const width=150*(1-u)**1.65+23*Math.sin(pi*u)+6*k;
        const left=Math.min(edge-width,dx-150*(1-u)**1.45);
        const jitter=Math.sin(f*.82+y*.87)*1.4;
        c.fillStyle=['#113e7d','#09508e','#0c6ca2','#128bba','#17b8d2','#4aebec'][Math.floor(u*5.99)];
        c.fillRect(left, -y,edge-left+1,1.2);
        c.fillStyle='#22bfd4';c.fillRect(edge-width*.26,-y,width*.26+1,1.2);
        c.fillStyle='#b4f9ff'; c.fillRect(edge-2,-y,3,1.2);
        c.fillStyle='#ebffff';c.fillRect(left+jitter,-y,4,1.2);
        for(let m=1;m<=4;m++){
          const x=left+(edge-left)*(.16*m+.035*Math.cos(y*.18+f*.42+m));
          c.fillStyle=m%2?'#a0faff66':'#00478455';c.fillRect(x,-y,1+width*.035,1.2);
        }
      }
      // 浪唇沿弧面落下，浪冠解體成向前飛散的水珠。
      for(let n=0;n<76;n++){
        const t=n/75, a=t*(1.48+curl*1.46)-pi/2;
        const x=dx+(Math.cos(a)*19-3)*k,y=-h+(1+Math.sin(a))*h*.39;
        const r=(8-4*t+2.3*Math.sin(n*2.7+f))*k;
        c.fillStyle='#26c7db';c.fillRect(x-r,y-r,r*2,r*2);
        c.fillStyle='#a0faff';c.fillRect(x-r*.5,y-r,r*1.6,r*1.4);
        c.fillStyle='#fff';c.fillRect(x-r*.3,y-r,r*1.25,r*.75);
        if(n%2===0) c.fillRect(x+(n%11-5)*2,y-4-(n*7+f*3)%13,1+n%3,2);
      }
    }
    c.restore();
  }
};
function projectiles(c:C,f:number,v:UltVisual,fire:boolean) {
  const hit=fire?24:26, count=v.markPoints?.length??0;
  if(f<6||f>=hit+12)return;
  const gold=count===3;
  const tint=fire?'#ff4b0e':gold?'#ffb921':'#27e9ee';
  const center={x:v.source.x+v.dir*19,y:v.source.y+(fire?4:-11)};
  if(!fire && f<19) for(const [i,at] of (v.markPoints??[]).entries()){
    const t=rise(f-6-2*i,8);
    const p=mix(at,center,t);
    p.y-=Math.sin(t*pi)*(9+i*6);
    glow(c,p,17,tint,.9);flash(c,p.x,p.y,4,'#fff7a5');
  }
  if(f<hit) {
    const start=fire?15:17;
    const k=rise(f-6,9), t=rise(f-start,hit-start);
    const pos=(u:number)=>{
      const p=mix(center,v.target,u);
      p.y-=Math.sin(u*pi)*(fire?12:21);
      return p;
    };
    const head=pos(t);
    glow(c,head,fire?44:26+count*7,tint,k);
    // 粒子沿施法軌跡留下短尾焰，末端逐顆消散。
    for(let n=0;n<86;n++){
      const u=n/86, p=pos(Math.max(0,t-u*.47));
      const theta=n*2.4+f*.43+Math.sin(n*17)*.55;
      const spread=(fire?16:5+count*3)*(1-u*.7)*k;
      p.x+=Math.cos(theta)*spread*.61;
      p.y+=Math.sin(theta)*spread-(fire?u*u*17:0);
      const r=(1-u)*k*(fire?2.8:1.5)+.32;
      c.fillStyle=fire?['#ec3028','#ff7315','#ffde37','#fffacc'][n%4]:[tint,'#fff9bf','#a6fff9'][n%3];
      c.fillRect(Math.round(p.x-r),Math.round(p.y-r),Math.ceil(2*r),Math.ceil(2*r));
    }
    if(fire && k) for(let i=-4;i<=4;i++) {
      const a=i*.18+.07*Math.sin(f+i);
      const p={x:head.x-v.dir*6,y:head.y+i*2};
      shard(c,p,v.dir>0?pi-a:a,(26-Math.abs(i)*3)*k,1.65*k,'#ff9224');
    }
    glow(c,head,16,tint,k);
    if(!fire && k) {
      for(let i=0;i<3;i++) {
        const a=f*.35+i*pi*2/3;
        ring(c,head,(8+count*3)*k,.82,'#fffddd',a,1.45);
      }
      flash(c,head.x,head.y,6*k,'#fffcdc');
    }
  } else if(v.hits) {
    const age=f-hit;
    glow(c,v.target,58,tint,rise(12-age,12));
    for(let i=0;i<42;i++){
      const a=i*2.4, r=(4+i%7)*age*.72;
      const x=v.target.x+Math.cos(a)*r, y=v.target.y+Math.sin(a)*r*.6-age*1.6;
      shard(c,{x,y},a,(fire?12:7)*(1-age/12),1.6,tint);
    }
  }
}
const phoenix: Backdrop = (c,f,v) => {
  const k=pulse(f,14,26)+(v.cue ? pulse(f-29,7,18)*.77 : 0);
  const p={x:v.source.x,y:v.source.y+14};
  if (k) {
    glow(c,p,82,'#ff4819',k*.85);
    for(const sign of [-1,1]) {
      c.save(); c.translate(p.x,p.y);c.scale(sign*k,Math.min(k,(Math.max(0,p.y-v.stage.y-9))/90));
      c.rotate(-.43*Math.sin(f*.24-1.6));
      for(let row=0;row<3;row++) for(let i=0;i<10;i++) {
        c.save(); c.rotate(-.77+i*.126);
        const len=86-row*19-i*3;
        c.fillStyle=['#cf263c','#ff7322','#ffde4b'][row];
        c.beginPath(); c.moveTo(0,0);c.lineTo(len*.63,-6);c.lineTo(len,-11+i*.9);
        c.lineTo(len*.76,1);c.lineTo(len*.45,5);c.fill();
        c.fillStyle=row===2?'#ffffda':'#ffb52a';
        c.beginPath();c.moveTo(len*.3,0);c.lineTo(len*.63,-6);c.lineTo(len,-11+i*.9);c.fill();
        c.restore();
      }
      c.restore();
    }
  }
};

const oracle: Backdrop = (c,f,v) => {
  const k=pulse(f,10,39);
  if (!k) return;
  c.save(); c.translate(v.source.x,v.source.y-7); c.rotate(Math.min(21,f)*pi/42);
  c.globalAlpha *= k;
  for(const r of [32,48]) {
    c.beginPath();
    for(let i=0;i<8;i++) {
      const a=(i+.5)*pi/4;
      c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    c.closePath(); c.strokeStyle=r===32?'#8ffff4':'#ffdd89'; c.lineWidth=1;c.stroke();
  }
  for (const bits of [5,0,3,7,2,4,1,6]) {
    c.fillStyle='#fff2a2';
    for(let j=0;j<3;j++) {
      const y=-42+j*4;
      if(bits & (1<<j)) c.fillRect(-8,y,16,2);
      else {c.fillRect(-8,y,6,2);c.fillRect(2,y,6,2);}
    }
    c.rotate(pi/4);
  }
  c.restore();
  if (!v.hits) return;
  for(let i=0;i<(v.markPoints?.length ?? 0);i++) {
    const t=rise(f-12-i*3,14-i*3);
    if (!t || f>=34) continue;
    const p={x:v.ground.x,y:v.ground.y-(1-t*t)*(76+i*9)};
    c.save(); c.globalAlpha *= rise(34-f,8);
    ring(c,p,23+i*8,.25,'#ffec9f');ring(c,{...p,y:p.y+2},23+i*8,.25,'#6ffff6');
    flash(c,p.x+(23+i*8)*Math.cos(t*pi*2+i),p.y,3,'#fffec6');
    c.restore();
  }
};

const storm: Backdrop = (c,f,v) => {
  const {ground,stage}=v;
  for(let i=0;i<Math.min(3,v.hits);i++) {
    const age=f-16-i*8, color=i===2?'#ffb02d':'#73bbff';
    if(age < -4 || age>15)continue;
    const light=pulse(age+5,5,11);
    const eye={x:ground.x+(i-1)*20,y:stage.y+14};
    if(light) {
      glow(c,eye,89,color,light);
      c.save(); c.globalAlpha*=light*.45;
      for(let j=-3;j<=3;j++) shard(c,eye,pi/2+j*.21,49+17*Math.cos(j*5),2,color);
      c.restore();
    }
    burst(c,ground,age,color,i===2?93:46);
    if(age>=0) glow(c,ground,62,color,rise(7-age,7)*.82);
  }
};

const backdrops: Record<string,Backdrop> = {
  ult_chubby2: quake, ult_whale: tsunami, ult_cinder_phoenix: phoenix,
  ult_oracle: oracle, ult_sky_thunder_dragon: storm,
};

export function addSpectacle(table: Partial<Record<string,UltimateFx>>) {
  for(const [id,paint] of Object.entries(backdrops)) {
    const spec=table[id];
    if(!spec) continue;
    const draw=spec.draw;
    spec.draw=(c,layer,f,v)=>{
      if(layer==='back' && !v.reduced) {
        c.save(); paint(c,f,v); c.restore();
      }
      // 保留低動態模式的簡化素材，正常模式只繪製新效果。
      if(v.reduced || paint===storm) draw(c,layer,f,v);
      if(!v.reduced && layer==='front' && (paint===oracle || paint===phoenix)) {
        projectiles(c,f,v,paint===phoenix);
      }
      if(layer==='front' && !v.reduced && v.hits) {
        if(paint===quake) burst(c,v.ground,f-24,'#ff9438',83);
        if(paint===phoenix) burst(c,v.ground,f-24,'#ff6523',90);
        if(paint===oracle) burst(c,v.ground,f-26,'#66ffea',70);
        if(paint===tsunami) {
          burst(c,v.ground,f-18,'#9affff',74);
          if(v.hits>1) burst(c,v.ground,f-34,'#9affff',92);
        }
      }
    };
  }
}
