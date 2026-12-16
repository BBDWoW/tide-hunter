import { godHandCompanionFx } from './godhand-companion-fx';
import { glow, cloudBank } from './dragonStorm';
import { flash, ring, shard } from './fx-details';
import { travel, type AnimatedFx, type FxPoint as P, type FxArena } from './skill-fx-helpers';
import { rise } from './ultimate-fx-shared';

type C = CanvasRenderingContext2D;
const tau = 2 * Math.PI, gold = '#ffbf46', moon = '#99dfff', ivory = '#fff9e3';
type Motif = 'strike' | 'love' | 'toss' | 'fire' | 'time' | 'lock' | 'wave' | 'swap';
const motifs: Record<string, Motif> = {
  moxu_eight_domains:'wave', moxu_exchange:'swap',
  gh_toss:'toss', gh_fire:'fire', gh_love:'love', gh_stay:'time',
  [godHandCompanionFx('godhand_finger')]:'strike',
  [godHandCompanionFx('gh_toss')]:'toss',
  [godHandCompanionFx('gh_fire')]:'fire',
  [godHandCompanionFx('gh_companion_love')]:'love',
  [godHandCompanionFx('gh_companion_stay')]:'lock',
};

function halo(c: C, p: P, radius: number, angle: number, color: string, count: number) {
  ring(c,p,radius,1,color,angle,4.8);
  ring(c,p,radius+2,1,ivory,angle+Math.PI,2.3);
  for (let i=0; i<count; i++) {
    const u = angle+i*tau/count;
    const at = { x:p.x+Math.cos(u)*radius, y:p.y+Math.sin(u)*radius };
    shard(c,at,u,i%3 ? 3 : 7,i%3 ? 1 : 2,color);
  }
}

// 偷天換日跟隨原日月球的緩入緩出，雙方同一格接收光環。
function exchange(c: C, a: P, b: P, q: number, t: number, dir: number) {
  const arc = Math.min(18,a.y-8,b.y-8);
  for (const reverse of [false,true]) {
    const start = reverse ? b : a, end = reverse ? a : b, color = reverse ? moon : gold;
    for (let i=0; i<11; i++) {
      const k = q-i*.026+Math.max(t,0)*.074;
      if (k<0 || k>1) continue;
      const p = travel(start,end,k*k*(3-2*k),reverse ? -arc : arc);
      if (i===0) glow(c,p,18,color,.8);
      else flash(c,p.x,p.y,3-i*.2,color);
    }
    if (t>=0) {
      halo(c,end,12+t*3,(reverse?-1:1)*dir*t*.18,color,12);
      glow(c,end,29,color,.7*rise(6-t,6));
    }
  }
}

function wave(c: C, a: P, b: P, f: number, t: number, dir: number) {
  const k = [0,.1,.25,.40,.61,.83,1,1.12,1.19][Math.min(f,8)];
  const p = travel(a,b,k);
  for (let i=0; i<8; i++) {
    const u = i*tau/8+f*.22*dir;
    shard(c,{x:p.x+Math.cos(u)*15,y:p.y+Math.sin(u)*19},u+dir*1.5,10,2,i%2?gold:moon);
  }
  glow(c,p,31,moon,.65);
  if (t<0) return;
  ring(c,{x:b.x,y:b.y+11},12+t*7,.26,ivory);
  for (let i=0; i<32; i++) {
    const x = b.x+(i%2?1:-1)*(7+i%11+t*(1+i%5));
    const y = b.y+8-(t+1)*(3+i%7)+t*t*.83;
    c.fillStyle = moon; c.fillRect(x,y,2,4);
    c.fillStyle = ivory; c.fillRect(x,y,1,2);
  }
}

// 背光只鋪在角色之後，避免亮柱蓋過目標與施術手勢。
function shafts(c: C, stage: FxArena, p: P, f: number, dir: number) {
  const g = c.createLinearGradient(0,stage.y,0,Math.max(stage.y+1,p.y+15));
  g.addColorStop(0,'#fff8d698'); g.addColorStop(1,'#ffc24a00');
  c.fillStyle = g;
  for (let i=-2; i<=2; i++) {
    const x = p.x+i*7+Math.sin(f*.26+i)*2;
    c.beginPath(); c.moveTo(x,stage.y); c.lineTo(x+3,stage.y);
    c.lineTo(x+i*6+9,p.y+15); c.lineTo(x+i*6-6,p.y+15); c.fill();
  }
  for (let i=0; i<2; i++) {
    const shift = i*81 + dir*f*(i?1:-1);
    for (let x=stage.x-192+shift;x<stage.x+stage.w;x+=192)
      c.drawImage(cloudBank(i),x,stage.y,192,27);
  }
}

// 讓錶盤位於雙方資訊欄之間，鎖鏈仍跟著目標移動。
function clockSpace(c: C, a: P, b: P) {
  const center = travel(a,b,.42,14), mid = travel(a,b,.5,7);
  c.translate(mid.x,mid.y);
  c.scale(.39,.39);
  c.translate(-center.x,-center.y);
}

function holy(c: C, motif: Motif, a: P, b: P, f: number, t: number, q: number, dir: number) {
  if (motif==='time' || motif==='lock') {
    const lock = motif==='lock';
    const p = lock ? travel(a,b,.42,14) : travel(a,b,.5);
    if (!lock) p.y-=7;
    c.save();
    if (lock) clockSpace(c,a,b);
    glow(c,p,46,moon,.66);
    halo(c,p,13+21*q,-f*.17,lock?gold:moon,24);
    c.restore();
    if (lock && t>=0) {
      for (const side of [-1,1]) {
        const x = b.x+side*(17+Math.max(0,4-t)*4);
        for (let j=-2;j<=2;j++) ring(c,{x,y:b.y+j*6},2,1.7,gold);
      }
    }
    return;
  }
  if (motif==='strike') {
    const tip = {x:a.x+dir*24,y:a.y-13};
    glow(c,tip,16,gold,.75*q);
    if (t>=0) {
      const u = Math.atan2(b.y-tip.y,b.x-tip.x);
      shard(c,tip,u,Math.hypot(b.x-tip.x,b.y-tip.y),3,gold);
      halo(c,b,12+4*t,t*.28,gold,12);
    }
  } else if (motif==='fire') {
    glow(c,b,39,'#ff682c',q*.8);
    for (let i=0;i<3;i++) {
      const age = t+3-i*2; if (age<0) continue;
      const p = {x:b.x,y:b.y+12-i*9};
      ring(c,p,10+age*3,.29,i===1?ivory:gold);
      for (let j=0;j<10;j++) {
        const x = p.x+(10+age*3)*Math.cos(j*tau/10+i*.23);
        shard(c,{x,y:p.y+Math.sin(j*tau/10)*4},-Math.PI/2,5+(j%3)*4,2,i===1?gold:'#ff7238');
      }
    }
  } else if (motif==='love') {
    const p = travel(a,b,q,11);
    glow(c,p,25,'#ff76b3',.75);
    for (let i=0;i<26;i++) {
      const u = i*tau/26, r = .53+.84*q+.05*Math.max(0,t);
      const x = 16*Math.sin(u)**3;
      const y = 13*Math.cos(u)-5*Math.cos(2*u)-2*Math.cos(3*u)-Math.cos(4*u);
      flash(c,p.x+x*r,p.y-y*r-3,i%3?1.4:2.6,i%2?ivory:'#ff81b9');
    }
  } else {
    const p = travel(a,b,q,12);
    glow(c,p,21,gold,.78);
    for (const s of [-1,1]) for (let i=0;i<6;i++) {
      const u = s*(.3+i*.16)-Math.PI/2;
      shard(c,{x:p.x+s*(10+i*2),y:p.y+9-i*4},u,9+i*1.8,2.2,i%2?ivory:gold);
    }
  }
}

export function addSacredEffects(table: Partial<Record<string,AnimatedFx>>) {
  for (const [id,motif] of Object.entries(motifs)) {
    const base = table[id]; if (!base) continue;
    table[id] = {...base,stage:true,draw(c,layer,f,a,b,miss,dir,stage,count) {
      if (stage.reduced || miss) return base.draw(c,layer,f,a,b,miss,dir,stage,count);
      const t = f-base.hitFrame, q = rise(f,base.hitFrame);
      const original = (part: typeof layer) => {
        c.save();
        if (motif==='lock') clockSpace(c,a,b);
        if (motif==='love' && id!=='gh_love') c.translate(0,-11*q);
        base.draw(c,part,f,a,b,false,dir,stage,count);
        c.restore();
      };
      if (layer==='back') {
        c.save(); c.globalAlpha *= rise(f+1,4)*rise(base.frames-f,5);
        c.fillStyle = motif==='wave' ? '#0c296344' : '#20133a66';
        c.fillRect(stage.x,stage.y,stage.w,stage.h);
        if (motif==='swap') exchange(c,a,b,q,t,dir);
        else if (motif==='wave') wave(c,a,b,f,t,dir);
        else {
          if (motif==='strike' || motif==='fire') shafts(c,stage,b,f,dir);
          holy(c,motif,a,b,f,t,q,dir);
        }
        c.restore();
      }
      // 日月碎片留在雙方背後，交換數值出現時仍看得見角色。
      if (motif==='swap' && t>=0) {
        if (layer==='back') original('particles');
        return;
      }
      const behind = (motif==='wave' || motif==='fire' || motif==='toss' || motif==='love') && t>=-1;
      if (!behind || layer!=='front') original(layer);
      if (behind && layer==='back') original('front');
    }};
  }
}
