import type { AnimatedFx, FxPoint as P, FxArena } from './skill-fx-helpers';
import { flash, ring, shard } from './fx-details';
import { glow, cloudBank } from './dragonStorm';
import { mix, rise } from './ultimate-fx-shared';

type C = CanvasRenderingContext2D;
const sea = '#58dfff', mint = '#79ffbe', gold = '#ffc740', lilac = '#b194ff', pearl = '#fffde6';
const tau = 2 * Math.PI;
const seed = (i: number) => .5 + .5 * Math.sin(39.13*i + .54);
const colors = {
  bubblebarrage: sea, counterflow: sea, reefspikes: '#74bfff', sandtoss: '#ffc678',
  vinebind: '#95eb4a', drainvine: mint, seedleech: '#ceff6c', energydrain: gold,
  bonecurse: lilac, engulf: '#a967ff', scanlock: '#ff6974', virus: '#ef4efe', selfdestruct: '#ff6435',
  oracle_shell: gold, oracle_reflux: mint, moxu_choir: gold, moxu_palace: lilac,
  moxu_lens: gold, moxu_sun_glaive: '#ff9738', moxu_moon_prison: '#87a3ff',
};
type Id = keyof typeof colors;

// 以雙方實際位置為軸，潮鐘與光束的環面垂直於飛行方向。
function gates(c: C, a: P, b: P, q: number, t: number, id: Id) {
  c.save(); c.translate(a.x,a.y); c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
  const length = Math.hypot(b.x-a.x,b.y-a.y);
  const lens = id === 'moxu_lens';
  for (let i=0; i<3; i++) {
    const k = Math.min(1,q-i*.21+Math.max(0,t)*.09);
    if (k<=0) continue;
    const r = lens ? 7 + i * 2 : 7 + k * 18;
    const p = {x:length*k,y:0};
    ring(c,p,r*.32,3.1,colors[id]);
    ring(c,p,r*.32+1,3.1,pearl,i+t*.42,2.4);
    for (let j=0; j<6; j++) {
      const u = j*tau/6+t*.21;
      flash(c,p.x+Math.cos(u)*r*.32,Math.sin(u)*r,1.4,sea);
    }
  }
  c.restore();
}

function shore(c: C, id: Id, a: P, b: P, f: number, t: number, q: number, dir: number) {
  const p = mix(a,b,q);
  if (id === 'bubblebarrage') {
    for (let i=0; i<7; i++) {
      const k = Math.max(0,q-i*.06+Math.max(0,t)*.12);
      const v = mix(a,b,Math.min(k,1));
      const u = i*2.4+f*.5, r = 4+Math.max(0,t)*4;
      v.x += r*Math.cos(u); v.y += r*Math.sin(u)-6*Math.sin(k*Math.PI);
      ring(c,v,2+seed(i)*3,1,sea); flash(c,v.x-1,v.y-1,1.4,pearl);
    }
    return;
  }
  if (id === 'counterflow') {
    glow(c,p,29,sea,.68);
    for (let i=0; i<4; i++) ring(c,p,10+i*3+t*.6,.6,i%2?sea:pearl,dir*f*.48+i*1.57,2.2);
  }
  if (id === 'reefspikes') {
    for (let i=-4; i<=4; i++) {
      const k = rise(f-Math.abs(i),5);
      const v = {x:b.x+i*7,y:b.y+4};
      shard(c,v,-Math.PI/2+i*.09,k*(9+seed(i)*17),4,'#4070a2');
      if (k>.7) flash(c,v.x,v.y-9,2,sea);
    }
    return;
  }
  for (let i=0; i<30; i++) {
    const dust = id==='sandtoss', age = Math.max(0,t);
    const x = p.x + dir*((seed(i)-.5)*(18+age*7)-seed(i+4)*11);
    const y = p.y + (seed(i+7)-.5)*(q*26+4) - age*(2+seed(i)*4)+age*age*.68;
    c.fillStyle = i%3 ? colors[id] : pearl; c.fillRect(x,y,1+i%2,dust?1.5:3);
  }
}

// 吸取類招式在命中後才將光點送回施術者，寄生種子與能量各用不同形狀。
function harvest(c: C, id: Id, a: P, b: P, t: number, frames: number) {
  const color = colors[id];
  for (let i=0; i<9; i++) {
    const k = rise(t-i*.22,frames-2);
    if (k<=0 || k>=1) continue;
    const p = mix(b,a,k);
    p.y += Math.sin(k*Math.PI)*(i%2 ? 1 : -1)*(8+seed(i)*16);
    glow(c,p,7,color,.7);
    if (id==='energydrain') shard(c,p,-.8,5,2,gold);
    else if (id==='seedleech') ring(c,p,2.5,1,mint);
    else flash(c,p.x,p.y,3,color);
  }
  glow(c,a,21,color,.6*rise(t-2,4));
}

function codeBurst(c: C, id: Id, a: P, b: P, f: number, q: number, t: number) {
  const color = colors[id], blast = id==='selfdestruct';
  if (id==='scanlock') {
    const r = 31-14*q;
    for (let i=0; i<4; i++) {
      const u = i*tau/4;
      ring(c,b,r,1,color,u-.54,.98);
      shard(c,{x:b.x+(r+5)*Math.cos(u),y:b.y+(r+5)*Math.sin(u)},u+Math.PI,6,2,color);
    }
    return;
  }
  const center = blast ? (t<0?a:b) : mix(a,b,q*q);
  glow(c,center,blast?46:19,color,.8*q);
  for (let i=0; i<(blast?34:16); i++) {
    const u = i*2.4+f*.1, r = t<0 ? 6+(1-q)*27 : 12+t*(2+seed(i)*6);
    const p = {x:center.x+r*Math.cos(u),y:center.y+r*Math.sin(u)};
    if (blast && t>=0) shard(c,p,u,7+seed(i)*16,3,i%2?gold:color);
    else {
      c.fillStyle = i%2 ? color : '#47ffff'; c.fillRect(p.x,p.y,3,3);
      c.fillStyle = pearl; c.fillRect(p.x+1,p.y,1,1);
    }
  }
}

function celestial(c: C, id: Id, stage: FxArena, a: P, b: P, f: number, q: number, t: number, dir: number) {
  const color = colors[id], moon = id==='moxu_moon_prison', sun = id==='moxu_sun_glaive';
  if (sun || moon) {
    // 天幕淡入後遮住場景原有的日月，靠近海平線時漸透明。
    const sky = c.createLinearGradient(0,stage.y,0,stage.y+78);
    sky.addColorStop(0,moon ? '#080e32' : '#321c43');
    sky.addColorStop(.62,moon ? '#303979' : '#a24744');
    sky.addColorStop(1,moon ? '#35397500' : '#fa8a4200');
    c.fillStyle = sky;
    c.fillRect(stage.x,stage.y,stage.w,78);
    for (let i=0; i<2; i++) {
      const shift = (f*dir*(i+1)+i*75)%192;
      for (let x=stage.x-192+shift; x<stage.x+stage.w; x+=192)
        c.drawImage(cloudBank(i),x,stage.y,192,36);
    }
    const p = {x:a.x+(b.x-a.x)*.55,y:stage.y+26};
    glow(c,p,45,color,.95);
    c.fillStyle = moon?'#c5ebff':'#ffeb88';
    c.beginPath(); c.arc(p.x,p.y,13,0,tau); c.fill();
    if (moon) {
      c.fillStyle = '#202456'; c.beginPath(); c.arc(p.x+dir*5,p.y-3,11,0,tau); c.fill();
    } else for (let i=0;i<16;i++) {
      const u = i*tau/16 + f*.08;
      shard(c,{x:p.x+15*Math.cos(u),y:p.y+15*Math.sin(u)},u,4+seed(i)*9,1.4,gold);
    }
  }
  if (id==='moxu_choir'||id==='moxu_lens'||id==='oracle_reflux') gates(c,a,b,q,t,id);
  if (id==='oracle_shell'||id==='oracle_reflux') {
    for (let i=0; i<6; i++) {
      const u = i*tau/6+f*.09, r = 16+q*6;
      const p = {x:a.x+Math.cos(u)*r,y:a.y+Math.sin(u)*r};
      shard(c,p,u+Math.PI/2,9,3,color);
    }
  }
  if (id==='moxu_palace') {
    for (let i=0;i<5;i++) {
      const x = b.x+(i-2)*(23-q*13);
      const h = rise(f-i,5)*(33+seed(i)*34);
      shard(c,{x,y:b.y+13},-Math.PI/2,h,4,'#6d68d4');
      flash(c,x,b.y+13-h,3,pearl);
    }
  }
  if (t>=0) {
    glow(c,b,44,color,.72*rise(7-t,7));
    ring(c,{x:b.x,y:b.y+10},13+t*6,.27,color);
    for (let i=0; i<22; i++) {
      const u = i*2.4, r = 14+t*(2+seed(i)*4);
      shard(c,{x:b.x+r*Math.cos(u),y:b.y+r*Math.sin(u)+t*t*.26},u,4+seed(i)*9,1.7,i%3?color:sea);
    }
  }
}

export function addCurrentEffects(table: Partial<Record<string,AnimatedFx>>) {
  for (const id of Object.keys(colors) as Id[]) {
    const base = table[id]; if (!base) continue;
    const royal = id.startsWith('moxu_') || id.startsWith('oracle_');
    const wide = royal || id==='selfdestruct' || id==='engulf';
    const drain = ['seedleech','drainvine','energydrain','engulf'].includes(id);
    table[id] = {...base,stage:wide||base.stage,draw(c,layer,f,a,b,miss,dir,stage,count) {
      if (miss||stage.reduced) return base.draw(c,layer,f,a,b,miss,dir,stage,count);
      const t = f-base.hitFrame, q = rise(f,base.hitFrame);
      const original = (part: typeof layer) => {
        c.save(); base.draw(c,part,f,a,b,false,dir,stage,count); c.restore();
      };
      if (layer==='back') {
        c.save(); c.globalAlpha *= rise(f+1,4)*rise(base.frames-f,5);
        if (wide) {
          c.fillStyle = id==='selfdestruct'?'#37092599':'#10133277';
          c.fillRect(stage.x,stage.y,stage.w,stage.h);
        }
        if (royal) celestial(c,id,stage,a,b,f,q,t,dir);
        else if (id==='scanlock'||id==='virus'||id==='selfdestruct') codeBurst(c,id,a,b,f,q,t);
        else if (drain||id==='vinebind'||id==='bonecurse') {
          const dark = id==='engulf'||id==='bonecurse', p = mix(a,b,q);
          glow(c,p,25,colors[id],.66);
          for (let i=0; i<14; i++) {
            const u = i*tau/14+dir*f*.16, r = 28-q*10+Math.max(0,t)*1.5;
            const v = {x:p.x+Math.cos(u)*r,y:p.y+Math.sin(u)*r*.82};
            if (dark) shard(c,v,u+Math.PI,id==='engulf'?11:7,3,colors[id]);
            else shard(c,v,u+dir*1.95,7,2.2,i%2?colors[id]:pearl);
          }
        } else shore(c,id,a,b,f,t,q,dir);
        c.restore();
      }
      const behind = id!=='scanlock' && (t>=0 || (id==='moxu_sun_glaive' && t>=-2));
      if (!behind || layer!=='front') original(layer);
      if (behind && layer==='back') original('front');
      if (layer==='particles' && drain && t>0) {
        c.save(); c.globalAlpha *= rise(base.frames-f,3);
        harvest(c,id,a,b,t,base.frames-base.hitFrame-1); c.restore();
      }
    }};
  }
}
