import type { AnimatedFx, FxArena, FxPoint as P } from './skill-fx-helpers';
import { flash, ring, shard } from './fx-details';
import { glow } from './dragonStorm';
import { mix, rise } from './ultimate-fx-shared';

type C = CanvasRenderingContext2D;
const tau = Math.PI * 2, white = '#fffdec';
const seed = (n: number) => .5 + .5 * Math.sin(93.7 * n + 2);
const fields = { hightide:'#43ddff', lavafloor:'#ff6a22', sacredgrove:'#98ff73', datagrid:'#31ecff', abyssveil:'#ae73ff' };
const contact = { tackle:'#ffdc79', wobble:'#70faff', recklessram:'#ff8336', rendclaw:'#ff5872', opportunist:'#e663ff', bonerend:'#ffe4b8' };
const support = { harden:'#cfdbff', focus:'#ffed81', heatup:'#ff6623', thornarmor:'#a4ee4e', deepsleep:'#9085ff', counterscale:'#59dfff', purify:'#66ffba', tidecharge:'#35daff', reboot:'#52ffdf' };

// 場地光影跟著整個可見範圍延伸，角色站位只決定波前與落點。
function landscape(c: C, id: keyof typeof fields, stage: FxArena, a: P, b: P, f: number, q: number, dir: number) {
  const color = fields[id], mid = mix(a,b,.5), edge = mix(a,b,q);
  const {x,y,w,h} = stage;
  const g = c.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0, id === 'sacredgrove' ? '#10473edb' : id === 'lavafloor' ? '#3a1325aa' : '#0b1243dd');
  g.addColorStop(.62, color + '55'); g.addColorStop(1, '#10102cbf');
  c.fillStyle = g; c.fillRect(x,y,w,h);
  if (id === 'datagrid') {
    c.strokeStyle = '#70ffff9c'; c.lineWidth = .6; c.beginPath();
    for (let i = -12; i <= 12; i++) {
      c.moveTo(mid.x+i*6,mid.y-34); c.lineTo(mid.x+i*38,y+h);
    }
    for (let i=0; i<10; i++) {
      const line = mid.y-34+((i+f*.12)%10)**2;
      c.moveTo(x,line); c.lineTo(x+w,line);
    }
    c.stroke();
    for (let i=0; i<36; i++) {
      const dx = x+Math.floor(seed(i)*w), dy = mid.y-(i*13+f*3)%86;
      c.fillStyle = i%3 ? color : white; c.fillRect(dx,dy,2,3);
      c.fillStyle = '#33eaff66'; c.fillRect(dx,dy+4,2,8);
    }
  } else if (id === 'sacredgrove') {
    for (let i=0; i<12; i++) {
      const dx = x + w*seed(i) + f*.65;
      c.fillStyle = i%2 ? '#ebff8e38' : '#fffecf26'; c.beginPath();
      c.moveTo(dx,y); c.lineTo(dx+4+i%5,y); c.lineTo(dx-34,y+h); c.lineTo(dx-61,y+h); c.fill();
    }
    for (let i=0; i<38; i++) {
      const dx = x+seed(i)*w + Math.sin(i+f*.35)*8, dy = y+(i*27+f*(1+i%3))%h;
      shard(c,{x:dx,y:dy},f*.36+i,4,1.6,i%2 ? '#67cc46' : '#f7e65f');
    }
  } else if (id === 'abyssveil') {
    const p = { x:mid.x, y:mid.y-29 };
    glow(c,p,51,color,.55);
    c.fillStyle = '#0e0627'; c.beginPath(); c.arc(p.x,p.y,19*q,0,tau); c.fill();
    for (let i=0; i<6; i++) ring(c,p,(20+i*2.7)*q,1,i%2 ? '#9576ff' : '#fff0ff',f*dir*.34+i*2,2.2);
    for (let i=0; i<38; i++) {
      const u = i*2.4+f*.15*dir, r = 18+(i*17+96-f*5)%62;
      shard(c,{x:p.x+r*Math.cos(u),y:p.y+r*.7*Math.sin(u)},u+dir*1.9,5,1.1,color);
    }
  } else if (id === 'lavafloor') {
    for (let i=0; i<18; i++) {
      const dx = x+seed(i)*w, dy = mid.y+6+seed(i+3)*24;
      const height = (12+seed(i+5)*56)*rise(f-i%5,5);
      glow(c,{x:dx,y:dy},26,color,.58);
      shard(c,{x:dx,y:dy},-Math.PI/2+(seed(i)-.5)*.34,height,4+i%3,i%2 ? '#ff4f17' : '#ffbd33');
      c.fillStyle = '#ffec7f'; c.fillRect(dx,dy-height-4,2,3);
    }
  } else {
    glow(c,edge,52,color,.7);
    for (let i=0; i<42; i++) {
      const u = (f*.105+i*.27)%1, dx = edge.x+dir*(u*20-45*seed(i));
      const dy = edge.y-4*u*(1-u)*(12+seed(i+3)*37);
      c.fillStyle = color; c.fillRect(dx,dy,2,4); c.fillStyle = white; c.fillRect(dx,dy,2,2);
    }
    for (let i=0; i<15; i++) ring(c,{x:x+w*seed(i),y:mid.y+i*3},7+(f+i*5)%19,.14,'#b5ffffac');
  }
}

function impact(c: C, id: keyof typeof contact, a: P, b: P, t: number, dir: number) {
  const color = contact[id], heavy = id === 'recklessram';
  const cut = id === 'rendclaw' || id === 'bonerend' || id === 'opportunist';
  if (t < 0) {
    for (let i=0; i<9; i++) {
      const y = (i-4)*3;
      shard(c,{x:a.x-dir*(9+5*seed(i)),y:a.y+y},dir>0 ? Math.PI : 0,(heavy?34:17)*seed(i),1,color);
    }
    return;
  }
  glow(c,b,heavy ? 44 : 28,color,.8*rise(5-t,5));
  if (cut) {
    const n = id === 'rendclaw' ? 3 : 2;
    for (let i=0; i<n; i++) {
      const tilt = n===3 ? -.83 : (i ? .86 : -.86);
      const p = {x:b.x+dir*(i-1)*7,y:b.y};
      for (let s=0; s<2; s++) shard(c,p,dir*tilt+s*Math.PI,32+t*2,id==='bonerend'?5:3,color);
    }
  } else {
    ring(c,b,10+t*6,id==='wobble' ? .44 : 1,color);
    if (heavy) ring(c,b,16+t*7,.83,white);
  }
  for (let i=0; i<18; i++) {
    const u = i*2.4, r = 10+seed(i)*9+t*(2+seed(i+2)*4);
    const p = {x:b.x+Math.cos(u)*r,y:b.y+Math.sin(u)*r+t*t*.34};
    if (id==='wobble') ring(c,p,1+seed(i)*2,1,color);
    else shard(c,p,u,(heavy?15:8)*seed(i),1+seed(i),color);
  }
}

// 自身技能以身體或核心為局部原點。外圈保留空間給既有的狀態標記。
function mantle(c: C, id: keyof typeof support, f: number, q: number, dir: number) {
  const color = support[id], center = {x:0,y:0};
  glow(c,center,34,color,.62*q);
  if (id==='harden' || id==='thornarmor' || id==='counterscale') {
    const n = id==='harden' ? 6 : 12;
    for (let i=0; i<n; i++) {
      const u = i*tau/n + (id==='counterscale' ? f*.085*dir : 0);
      const p = {x:20*q*Math.cos(u),y:17*q*Math.sin(u)};
      if (id==='thornarmor') shard(c,p,u,12*q,3.6,color);
      else {
        c.save(); c.translate(p.x,p.y); c.rotate(u);
        c.fillStyle = id==='harden' ? '#425589' : '#1173ad'; c.fillRect(-3,-4,6,8);
        shard(c,center,Math.PI/2,n===6 ? 12 : 7,4,color); c.restore();
      }
    }
  } else if (id==='heatup' || id==='purify' || id==='reboot') {
    for (let i=0; i<14; i++) {
      const x = (i%2 ? 1 : -1)*(10+seed(i)*15), y = 20-(f*4+i*11)%44;
      if (id==='heatup') shard(c,{x,y},-Math.PI/2,5+seed(i)*11,2.6,i%2?color:'#ffb946');
      else if (id==='purify') flash(c,x,y,2+seed(i)*3,color);
      else { c.fillStyle = i%2 ? white : color; c.fillRect(x,y,3,3); }
    }
    if (id==='reboot') ring(c,{x:0,y:21-f*3},24,.24,color);
  } else if (id==='deepsleep') {
    for (let i=0; i<3; i++) ring(c,{x:0,y:14},12+(f*1.7+i*7)%20,.26,color);
    for (let i=0; i<10; i++) flash(c,Math.cos(i*2.4)*23,-12+Math.sin(i+f*.35)*9,2+seed(i)*2,white);
  } else {
    for (let i=0; i<16; i++) {
      const u = i*tau/16 + dir*f*.16, r = 11+(1-q)*22;
      const p = {x:Math.cos(u)*r,y:Math.sin(u)*r*.87};
      if (id==='focus') shard(c,p,u+Math.PI,9,1.4,color);
      else ring(c,p,2+seed(i)*2,1,i%2 ? color : white);
    }
  }
}

export function addFieldEffects(table: Partial<Record<string, AnimatedFx>>) {
  for (const id of Object.keys({...fields,...contact,...support})) {
    const base = table[id]; if (!base) continue;
    const field = Object.hasOwn(fields,id);
    table[id] = {...base, stage: field || base.stage, draw(c,layer,f,a,b,miss,dir,stage,count) {
      if (stage.reduced || miss) return base.draw(c,layer,f,a,b,miss,dir,stage,count);
      const t = f-base.hitFrame, q = rise(f,base.hitFrame);
      if (layer==='back') {
        c.save(); c.globalAlpha *= rise(f+1,4)*rise(base.frames-1-f,5);
        if (field) landscape(c,id as keyof typeof fields,stage,a,b,f,q,dir);
        else if (base.self) mantle(c,id as keyof typeof support,f,q,dir);
        else impact(c,id as keyof typeof contact,a,b,t,dir);
        c.restore();
      }
      const behind = field || (!base.self && t>=0);
      const original = (part: typeof layer) => {
        c.save();
        if (part === 'front' && (id === 'reboot' || id === 'counterscale' || id === 'purify')) c.globalAlpha *= .42;
        base.draw(c,part,f,a,b,false,dir,stage,count); c.restore();
      };
      if (!behind || layer!=='front') original(layer);
      if (behind && layer==='back') original('front');
    }};
  }
}
