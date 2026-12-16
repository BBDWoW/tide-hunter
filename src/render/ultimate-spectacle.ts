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

const quake: Backdrop = (c,f,v) => {
  const {origin,ground,source,hits} = v;
  const jump = pulse(f-7,6,12);
  if (jump) {
    c.fillStyle = '#351c39aa';
    c.beginPath(); c.ellipse(origin.x,origin.y,24+jump*10,5,0,0,2*pi); c.fill();
    glow(c,origin,47,'#ff7025',jump*.65);
    if (f>=14) for(let i=-3;i<=3;i++) {
      c.fillStyle = '#ffeda1bb';
      c.fillRect(source.x+i*8,source.y-46+i*i,1,9+f%3*4);
    }
  }
  burst(c,origin,f-18,'#ffb755',54);
  if (!hits) return;
  for(let i=0;i<10;i++) {
    const age=f-18-Math.round(i*6/9), k=pulse(age+1,4,16);
    if (!k) continue;
    const p=mix(origin,ground,i/9), h=k*(12+(i*7)%13+(i>6?19:0));
    c.save(); c.translate(p.x,p.y); c.scale(v.dir,1); c.rotate((i%3-1)*.28);
    glow(c,{x:0,y:-h*.4},32,'#ff6720',k*.72);
    c.fillStyle='#392944';
    c.beginPath();c.moveTo(-9,0);c.lineTo(-9,-h*.78);c.lineTo(3,-h);
    c.lineTo(10,-h*.76);c.lineTo(8,0);c.fill();
    c.fillStyle='#ad5850';c.beginPath();c.moveTo(3,-h);c.lineTo(10,-h*.76);c.lineTo(4,0);c.fill();
    c.fillStyle='#ffba45';c.beginPath();c.moveTo(-9,-h*.78);c.lineTo(3,-h);
    c.lineTo(10,-h*.76);c.lineTo(2,-h*.84);c.fill();
    c.fillStyle='#fff1ad'; c.fillRect(-6,-h*.7,1,h*.6);
    c.restore();
  }
};

const tsunami: Backdrop = (c,f,v) => {
  for (let i=0;i<Math.min(v.hits,2);i++) {
    const age=f-(i?34:18), k=pulse(age+12,11,25);
    if (!k) continue;
    const p=mix(v.origin,v.ground,rise(age+11,11)**1.55);
    c.save(); c.translate(p.x+v.dir*Math.max(0,age)*5,p.y); c.scale(v.dir,1);
    c.globalAlpha *= k*.9;
    // Cross section of the swell. Stagger the crests to expose the deeper water.
    for(let j=0;j<2;j++) for(let x=-136;x<=20;x+=2) {
      const u=(x+15+j*33)/ (x<-15-j*33?58:19);
      const h=Math.round(k*((55+i*14-j*14)*Math.exp(-u*u)+10+3*Math.sin(x*.17-f*.4)));
      c.fillStyle=j?'#147eaf':'#124482'; c.fillRect(x,-h,2,h+8);
      c.fillStyle=j?'#20cadd':'#159cca'; c.fillRect(x,-h,2,Math.ceil(h*.41));
      c.fillStyle='#8df6f5'; c.fillRect(x,-h,2,2+Math.floor(h*.12));
      c.fillStyle='#fffdec'; c.fillRect(x,-h-1,2,1+(x+136)%5);
      if (h>26 && x%6===0) c.fillRect(x-4,-h-4-(x+136)%9,2,2);
    }
    c.restore();
  }
};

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
  if(!v.hits)return;
  if(f>15 && f<25) for(let i=-3;i<=3;i++) {
    const t=rise(f-16,8);
    const q=mix(p,v.target,t*t);
    q.y+=Math.sin(t*pi)*(i*8-14);
    shard(c,q,Math.atan2(v.target.y-q.y,v.target.x-q.x),9+Math.abs(i)*3,2,'#ff8026');
  }

  if(f>=24) glow(c,v.target,68,'#ff5722',pulse(f-23,2,15));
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
  for(let i=0;i<3;i++) {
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
      c.save(); draw(c,layer,f,v); c.restore();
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
