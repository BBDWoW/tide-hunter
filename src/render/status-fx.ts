import type { StatusId } from '../data/skills';
import type { Rect } from './vfx';
import { glow } from './dragonStorm';

type C = CanvasRenderingContext2D;
const colors: Record<StatusId, string> = {
  burn: '#ff6619', poison: '#b347ff', freeze: '#46ddff', para: '#ffdc35',
  bleed: '#ff284a', glitch: '#17edff', collapse: '#ff486d', sleep: '#80acff', blind: '#8757bb',
};
const fire = ['   r  ', '   ro ', ' orro ', ' royo r', 'royyyor', 'roywyor', ' royor ', '  rrr  '];
const spark = ['   dyyw', '  dyyw ', ' dyyw  ', 'dwwwwyd', '   wyd ', '  wyd  ', ' yd    ', 'd      '];
const drop = ['  d  ', ' drd ', ' drd ', 'drord', 'dowrd', 'drrrd', ' ddd '];
const z = ['wwwww','   w ','  w  ',' w   ','wwwww'];
const palette: Record<string, string> = { d:'#572448', r:'#df2440', o:'#ff7623', y:'#ffdf31', w:'#fffdd9' };

// 永燃：同一團火換成藍白色
const EVER = '#5fb4ff', everPalette: Record<string, string> = { d:'#1d3b86', r:'#2f7dff', o:'#66c2ff', y:'#c4edff', w:'#ffffff' };

function stamp(c: C, rows: string[], x: number, y: number, mirror = false, colors = palette) {
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j];
    for (let i = 0; i < row.length; i++) {
      if (row[i] === ' ') continue;
      c.fillStyle = colors[row[i]];
      c.fillRect(x + (mirror ? row.length - 1 - i : i), y + j, 1, 1);
    }
  }
}

// 以角色中心為原點，雙重異常各佔一側。位置跟隨每格的實際姿勢。
function drawOne(c: C, id: StatusId, t: number, half: number, ever = false) {
  const color = ever ? EVER : colors[id];
  const count = half ? 2 : 3;
  for (let i = 0; i < count; i++) {
    const u = (t * (id === 'sleep' ? .64 : id === 'burn' ? 1.7 : .95) + .18 + i * .37) % 1;
    const side = half || (i % 2 ? -1 : 1);
    const x = side * (half ? 11 + i * 8 : [18, 17, 6][i]);
    const y = Math.round(2 * Math.sin(u * Math.PI * 2));
    const fade = Math.min(1, u * 6, (1 - u) * 5);
    c.save();
    switch (id) {
      case 'burn': {
        const h = (i === 2 ? 12 : 10) + y;
        glow(c, { x, y: h }, 11, color, .55);
        stamp(c, fire, x - 3, h - 4, u > .5, ever ? everPalette : palette);
        c.globalAlpha *= fade;
        c.fillStyle = ever ? '#8fd6ff' : '#ff9f29'; c.fillRect(x + y, h - 5 - Math.round(12 * u), 2, 2);
        c.fillStyle = ever ? '#ffffff' : '#fff398'; c.fillRect(x - 3, h - 8 - Math.round(9 * u), 1, 2);
        break;
      }
      case 'poison': {
        const h = 11 - Math.round(u * 30), r = 2 + Math.floor(u * 3);
        c.globalAlpha *= fade;
        glow(c, { x, y: h }, 10, color, .4);
        c.translate(x + y, h);
        c.fillStyle = '#542277'; c.fillRect(-r, 1-r, 2*r, 2*r-2); c.fillRect(1-r, -r, 2*r-2, 2*r);
        c.fillStyle = '#cf62fa'; c.fillRect(1-r, 1-r, 2*r-2, 2*r-2);
        c.fillStyle = '#fff3ff'; c.fillRect(1-r, 1-r, 2, 1); c.fillRect(r+2, -r-2, 1, 1);
        break;
      }
      case 'freeze': {
        c.translate(x, i === 2 ? 13 : 11);
        c.scale(side, 1);
        const h = i === 2 ? 9 : 14;
        c.globalAlpha *= .88;
        c.fillStyle = '#1c69ab'; c.beginPath(); c.moveTo(-6,0); c.lineTo(-5,4); c.lineTo(4,3); c.lineTo(6,-h); c.closePath(); c.fill();
        c.fillStyle = '#82f6ff'; c.beginPath(); c.moveTo(-5,0); c.lineTo(5,-h); c.lineTo(1,1); c.fill();
        c.fillStyle = '#e6ffff'; c.fillRect(-4,0,5,1);
        c.globalAlpha *= fade; c.fillRect(1,-h+y,5,1); c.fillRect(3,-h+y-2,1,5);
        break;
      }
      case 'para': {
        const h = i === 2 ? 12 : -6 + y;
        c.globalAlpha *= .42 + .58 * Math.max(0, Math.cos(u * Math.PI * 4));
        glow(c,{x,y:h},10,color,.6);
        stamp(c,spark,x-3,h-4,side < 0);
        c.fillStyle = '#fff99c'; c.fillRect(x + 4, h - 6, 2, 2); c.fillRect(x - 5, h + 4, 2, 1);
        break;
      }
      case 'bleed': {
        const h = (i === 2 ? 0 : -8) + Math.round(u*u*13);
        c.globalAlpha *= fade;
        stamp(c,drop,x-2,h);
        c.fillStyle = '#ac123b'; c.fillRect(x-1,h-3,1,3);
        break;
      }
      case 'collapse':
        stamp(c,['r   r',' r r ','  w  ',' r r ','r   r'],x-2,y-5);
        c.fillStyle=color; c.fillRect(x-5,y+1,4,1); c.fillRect(x+3,y-6,3,2);
        break;
      case 'glitch': {
        const h = Math.floor(u * 5) * 5 - 12;
        c.fillStyle = '#311858'; c.fillRect(x-6,h,12,3);
        c.fillStyle = '#fc3c9a'; c.fillRect(x-7+y,h-1,9,2); c.fillRect(x+3,h+5,3,2);
        c.fillStyle = color; c.fillRect(x-3-y,h+2,10,2);
        c.fillStyle = '#efffff'; c.fillRect(x-4,h,5,1);
        break;
      }
      case 'sleep': {
        c.globalAlpha *= fade;
        c.translate(side * (8 + Math.round(12 * u)), -9 - Math.round(u*17));
        c.fillStyle = '#263274'; c.fillRect(-1,-1,7,7);
        stamp(c,z,0,0);
        break;
      }
      case 'blind': {
        const h = -13 + y;
        c.translate(x,h);
        c.fillStyle = '#251739c9'; c.fillRect(-6,-2,12,5); c.fillRect(-4,-4,7,9);
        c.fillStyle = '#633980'; c.fillRect(-4,-2,7,3);
        c.fillStyle = '#edb4ff'; c.fillRect(-2,-1,5,1); c.fillRect(0,-3,1,5);
        break;
      }
    }
    c.restore();
  }
}

export function drawStatusFx(c: C, r: Rect, d: { hp: number; status: StatusId | null; status2?: StatusId | null; ever?: boolean }, t: number, reduce: boolean, alpha: number, bodyY = .63, chill = 0) {
  const first = d.status ?? d.status2;
  if ((!first && !chill) || d.hp <= 0 || alpha <= 0) return;
  const second = d.status2 && d.status2 !== first ? d.status2 : null;
  const h = r.h ?? r.w;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(Math.round(r.x + r.w / 2), Math.round(r.y + h * bodyY));
  const scale = Math.min(1.25, r.w / 55);
  c.scale(scale, Math.min(scale, h * (1 - bodyY) / 17));
  if (chill === 5) drawOne(c, 'freeze', reduce ? .13 : t, 0);
  else for (let i = 0; i < chill; i++) {
    const x = (i % 2 ? 1 : -1) * (i < 2 ? 15 : 20);
    const y = (i < 2 ? 10 : -4) + (reduce ? 0 : Math.round(2 * Math.sin(t * 4 + i)));
    glow(c, { x, y }, 7 + chill, '#65cfff', .32);
    c.fillStyle = '#2479b7'; c.fillRect(x-2, y-2, 5, 5);
    c.fillStyle = '#90edff'; c.fillRect(x-1, y-4, 3, 9); c.fillRect(x-3, y-1, 7, 3);
    c.fillStyle = '#f3ffff'; c.fillRect(x, y-3, 1, 7); c.fillRect(x-2, y, 5, 1);
  }
  if (first) drawOne(c, first, reduce ? .13 : t, second ? -1 : 0, first === 'burn' && d.ever);
  if (second) drawOne(c, second, reduce ? .13 : t, 1, second === 'burn' && d.ever);
  c.restore();
}
