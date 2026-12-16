// 沿用每招的命中格、位移與未命中判定。降特效模式使用原來的精簡演出。
import type { AnimatedFx, FxPoint } from './skill-fx-helpers';
import { glow, cloudBank } from './dragonStorm';
import { rise, mix } from './ultimate-fx-shared';

type C = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const mint = '#65ffdf', sky = '#68caff', amber = '#ffad38', pearl = '#f3ffff';
const hash = (n: number) => { const r = Math.sin(n * 74.3 + 1) * 41321; return r - Math.floor(r) };
const tones = {
  gust: mint, hurricane: mint, divebomb: sky, skyfall: amber, featherveil: sky, roar: amber,
  watergun: '#2bbaff', bubble: '#7fe9ff', waterpulse: '#3284fe', tidewave: '#25e5ef',
  ember: '#ff832a', flamebite: '#ff5824', lavaflow: '#ff461c', eruption: '#ff622a',
  iceshard: '#8edbff', icebeam: '#48cbff', blizzard: '#95a6ff',
  pebble: '#ffbe71', rockslide: '#ed8248', starshard: '#e28dff',
};
type Skill = keyof typeof tones;

// 尖端收細的風刃。兩個弧面組成一片，避開等寬描邊。
function blade(c: C, x: number, y: number, length: number, width: number, rotation: number, color: string) {
  c.save(); c.translate(x, y); c.rotate(rotation);
  const g = c.createLinearGradient(0, -width, 0, width);
  g.addColorStop(0, pearl); g.addColorStop(.5, color); g.addColorStop(1, color + '00');
  c.fillStyle = g; c.beginPath(); c.moveTo(-length, 0);
  c.quadraticCurveTo(0, -width * 2, length, 0); c.quadraticCurveTo(0, width * .5, -length, 0); c.fill();
  c.fillStyle = pearl; c.beginPath(); c.moveTo(-length, 0);
  c.quadraticCurveTo(0, -width * 2, length, 0); c.quadraticCurveTo(0, -width * 1.45, -length, 0); c.fill();
  c.restore();
}

function wave(c: C, p: FxPoint, r: number, flat: number, color: string, weight: number) {
  c.save(); c.translate(p.x, p.y); c.scale(1, flat);
  c.strokeStyle = color; c.lineWidth = weight;
  c.beginPath(); c.arc(0, 0, r, 0, tau); c.stroke(); c.restore();
}

function vane(c: C, x: number, y: number, size: number, a: number, color: string) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(size, size);
  c.fillStyle = color; c.beginPath(); c.moveTo(-2, 0); c.lineTo(4, -2); c.lineTo(9, -1); c.lineTo(14, -3);
  c.lineTo(10, 1); c.lineTo(5, 2); c.fill();
  c.fillStyle = pearl; c.fillRect(0, -.6, 9, .9); c.fillRect(3, -2, 3, 1); c.restore();
}

// 自身技使用角色局部座標。護壁在兩側開展，咆哮從嘴邊向前推。
function support(c: C, code: Skill, t: number, dir: number, layer: string) {
  const open = rise(t + 5, 5);
  c.scale(dir, 1); c.globalAlpha *= rise(7 - t, 6);
  if (code === 'featherveil') {
    if (layer === 'back') {
      glow(c, { x: 0, y: 0 }, 39, sky, .65 * open);
      for (const s of [-1, 1]) {
        c.save(); c.scale(s, 1);
        for (let i = 0; i < 8; i++)vane(c, 7 + i * 1.35, 12 - i * 1.8, (1.8 - i * .09) * open, (-1.44 + i * .16) * open - .24, i % 2 ? sky : mint);
        c.restore();
      }
    } else if (layer === 'front') {
      for (const s of [-1, 1]) blade(c, 0, s * (10 + open * 9), 22, 2.1, s < 0 ? 0 : Math.PI, sky);
      wave(c, { x: 0, y: 0 }, 13 + open * 11, .91, '#baffffaf', .7);
    } else if (t >= 0) for (let i = 0; i < 7; i++) {
      const a = i * tau / 7 + t * .11;
      vane(c, Math.cos(a) * 24, Math.sin(a) * 17 + t, .42, a + 1, mint);
    }
  } else if (layer === 'front') {
    for (let i = 0; i < 3; i++) {
      const q = t + 4 - i * 2;
      if (q < 0 || q > 7) continue;
      c.save(); c.globalAlpha *= rise(8 - q, 6);
      blade(c, 3 + q * 5, 0, 5 + q * 3.1, 2 + q * .8, Math.PI / 2, amber);
      c.restore();
    }
  } else if (layer === 'back') {
    glow(c, { x: 0, y: 0 }, 20, amber, open * .72);
    for (let i = 0; i < 9; i++)blade(c, -14 + i * 3, -open * (8 + 10 * hash(i)), open * 11, 1.2, Math.PI / 2, '#ff6321');
  }
}

function flight(c: C, code: Skill, t: number, a: FxPoint, b: FxPoint, dir: number, layer: string, miss: boolean) {
  const color = tones[code];
  if (code === 'gust') {
    if (layer !== 'front' || t > 1) return;
    for (let i = 0; i < 3; i++) {
      const q = rise(t + 5 - i * .62, 5);
      const p = mix(a, b, q);
      c.save(); c.globalAlpha *= rise(2 - t, 3) * (1 - i * .2);
      blade(c, p.x, p.y + (i - 1) * 7 - 7 * Math.sin(q * Math.PI), 13 - i * 2, 5 - i, dir * 1.28, color);
      c.restore();
    }
  } else if (code === 'hurricane') {
    const q = rise(t + 7, 7) + (miss ? rise(t, 4) * .3 : 0), p = mix(a, b, q);
    const strength = rise(t + 7, 4) * rise(9 - t, 7);
    c.globalAlpha *= strength * (miss ? rise(4 - t, 4) : 1);
    if (layer === 'back') {
      glow(c, p, 38, mint, .34);
      // 漏斗後緣連成一片，前緣斷開，讓受擊者的身體可見。
      for (let i = 0; i < 7; i++) {
        const angle = t * .61 + i * .66, r = 8 + i * 3.8;
        const x = p.x + Math.cos(angle) * 4, y = p.y + 16 - i * 7;
        c.save(); c.translate(x, y); c.rotate(-dir * .16);
        c.fillStyle = i % 2 ? '#239ec06b' : '#7dfce885';
        c.beginPath(); c.ellipse(0, 0, r, 6, 0, 0, tau); c.fill();
        c.strokeStyle = '#cdfff4'; c.lineWidth = 1.2;
        c.beginPath(); c.ellipse(0, 0, r, 6, 0, angle, angle + 2.6); c.stroke();
        c.restore();
      }
      wave(c, { x: p.x, y: p.y + 17 }, 19, .21, pearl, 1.6);
    }
    for (let i = 0; i < 22; i++) {
      const h = ((i * 7 + Math.floor(t + 7)) % 22) / 22;
      const theta = i * 2.4 + t * .56, radius = 8 + 22 * h;
      const front = Math.sin(theta) > 0;
      if (layer !== (front ? 'front' : 'back')) continue;
      const x = p.x + dir * Math.cos(theta) * radius, y = p.y + 18 - 46 * h + 5 * Math.sin(theta);
      if (i % 4 === 0) vane(c, x, y, .44, theta, pearl);
      else if (!front || Math.abs(y - p.y) > 7 || Math.abs(x - p.x) > 10)
        blade(c, x, y, 5 + 8 * h, 1 + h, dir * (.21 * Math.cos(theta) - .27), i % 2 ? mint : sky);
    }
  } else if (layer === 'back' && t <= 0) {
    const heavy = code === 'skyfall', s = rise(t + 6, 5);
    c.save(); c.translate(a.x, a.y); c.scale(dir, 1); c.rotate(t < -3 ? -.58 : heavy ? 1.04 : .72);
    glow(c, { x: 0, y: 0 }, heavy ? 35 : 25, color, s * .78);
    for (let i = 0; i < 14; i++) {
      const y = (hash(i) - .5) * 38, len = s * (12 + hash(i + 11) * 38);
      blade(c, -len * .75, y, len * .78, i % 3 === 0 ? 2.5 : .85, y * .009, i % 3 ? color : pearl);
    }
    c.restore();
    if (heavy && !miss) {
      wave(c, { x: b.x, y: b.y + 12 }, 10 - t * 3, .28, amber, 1.4);
      glow(c, b, 21, amber, s * .45);
    }
  }
}

function debris(c: C, code: Skill, p: FxPoint, t: number, color: string, size: number) {
  const fire = ['ember', 'flamebite', 'lavaflow', 'eruption'].includes(code);
  const water = ['watergun', 'bubble', 'waterpulse', 'tidewave'].includes(code);
  const ice = ['icebeam', 'iceshard', 'blizzard'].includes(code);
  const rock = code === 'pebble' || code === 'rockslide';
  for (let i = 0; i < Math.round(size * 17); i++) {
    const a = tau * hash(i + 31), speed = (2 + hash(i) * 3.8) * size;
    const x = p.x + Math.cos(a) * (8 + t * speed);
    const y = p.y + Math.sin(a) * (6 + t * speed * .75) + (fire ? -3 * t : water || rock ? .54 * t * t - 3 * t : 0);
    const r = (.7 + hash(i + 7) * 1.6) * size;
    if (water) {
      if (code === 'bubble') wave(c, { x, y }, r * 1.7, 1, color, .7);
      else { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), r, 1 + r); }
      c.fillStyle = pearl; c.fillRect(Math.round(x), Math.round(y) - 1, 1, 1);
    } else if (rock) {
      c.fillStyle = '#5c3842'; c.fillRect(x - r, y - r, r * 2, r * 2);
      c.fillStyle = color; c.fillRect(x - r, y - r, r * 1.6, r);
    } else if (ice || code === 'starshard') {
      c.save(); c.translate(x, y); c.rotate(a + t * .24);
      c.fillStyle = color; c.beginPath(); c.moveTo(-r, 0); c.lineTo(0, -2 * r); c.lineTo(r, 0); c.lineTo(0, 2 * r); c.fill();
      c.fillStyle = pearl; c.fillRect(0, -r, .8, 2 * r);
      if (code === 'starshard') c.fillRect(-2 * r, 0, 4 * r, .8);
      c.restore();
    } else if (fire) {
      c.fillStyle = i % 3 ? amber : color; c.fillRect(x, y, 1 + r * .5, r * 2);
      c.fillStyle = '#fff5b4'; c.fillRect(x, y + r, 1, 1);
    } else if (i % 3 === 0) vane(c, x, y, .42, a + t * .28, color);
    else blade(c, x, y, Math.max(1, 7 - t), 1, a, color);
  }
}

export function enrichSkills(table: Partial<Record<string, AnimatedFx>>) {
  for (const code of Object.keys(tones) as Skill[]) {
    const base = table[code];
    if (!base) continue;
    const color = tones[code];
    const wind = ['gust', 'hurricane', 'skyfall', 'divebomb'].includes(code);
    const heavy = ['skyfall', 'hurricane', 'tidewave', 'blizzard', 'rockslide', 'eruption', 'lavaflow'].includes(code);
    const size = heavy ? 1.34 : .88;
    table[code] = {
      ...base, stage: heavy || base.stage, draw(c, layer, f, a, b, miss, dir, arena, count) {
        if (arena.reduced) return base.draw(c, layer, f, a, b, miss, dir, arena, count);
        const t = f - base.hitFrame;
        if (base.self) return support(c, code, t, dir, layer);
        const fade = rise(base.frames - 1 - f, 4);
        if (layer === 'back') {
          if (heavy) {
            c.save(); c.globalAlpha *= rise(f, 4) * fade;
            c.fillStyle = '#0b164445'; c.fillRect(arena.x, arena.y, arena.w, arena.h);
            if (code === 'blizzard' || code === 'hurricane' || code === 'skyfall') {
              const tile = cloudBank(0);
              for (let x = arena.x - 2 * f; x < arena.x + arena.w; x += 192)c.drawImage(tile, x, arena.y, 192, 32);
            }
            c.restore();
          }
          if (t < 0) glow(c, a, 20 * size, color, rise(f, base.hitFrame) * .55);
          if (t >= 0 && !miss) {
            glow(c, b, 37 * size, color, .65 * rise(6 - t, 6) * fade);
            c.save(); c.globalAlpha *= fade * .78;
            const floor = base.targetSocket === 'ground' ? b.y : b.y + 14;
            if (heavy || code === 'waterpulse' || code === 'divebomb') wave(c, { x: b.x, y: floor }, (10 + t * 5) * size, .24, color, 2);
            if (code === 'eruption' || code === 'lavaflow') glow(c, { x: b.x, y: floor - 9 }, 35, '#ff5600', .57);
            c.restore();
          }
        }
        c.save();
        if (layer === 'back' && code === 'blizzard') {
          c.globalAlpha *= rise(f, 4) * fade;
          for (let i = 0; i < 58; i++) {
            const run = (hash(i) * arena.w + f * (4 + i % 6)) % arena.w;
            const x = arena.x + (dir > 0 ? run : arena.w - run);
            const y = arena.y + (hash(100 + i) * arena.h + f * 3) % arena.h;
            c.fillStyle = i % 4 ? '#c1e8ffbd' : pearl;
            c.fillRect(Math.round(x), Math.round(y), i % 4 ? 2 : 4, 1);
          }
        }
        if (layer === 'back' && code === 'skyfall' && !miss && t >= 0) {
          c.globalAlpha *= fade * rise(7 - t, 6);
          const foot = { x: b.x, y: b.y + 14 };
          for (const side of [-1, 1]) {
            for (let i = 0; i < 8; i++) {
              const dist = (11 + hash(i) * 15) * (1 + t * .18);
              const angle = .15 + hash(i + 5) * 1.1;
              blade(c, foot.x + side * dist * Math.cos(angle), foot.y - dist * Math.sin(angle),
                Math.max(1, 17 - t * 3), 2.6, -side * angle, amber);
            }
          }
          wave(c, foot, 13 + t * 7, .21, pearl, 2);
        }
        c.restore();
        c.save();
        if (wind) flight(c, code, t, a, b, dir, layer, miss);
        else if ((code === 'eruption' || code === 'blizzard') && t >= 0 && !miss) {
          if (layer === 'back') {
            c.save();
            base.draw(c, layer, f, a, b, miss, dir, arena, count);
            c.restore();
            base.draw(c, 'front', f, a, b, miss, dir, arena, count);
          } else if (layer === 'particles') {
            base.draw(c, layer, f, a, b, miss, dir, arena, count);
          } else if (t < 5) {
            c.globalAlpha *= rise(5 - t, 5);
            if (code === 'blizzard') {
              for (const side of [-1, 1]) blade(c, b.x + dir * (t - 2) * 6, b.y + 12 * side, 23, 3, -.28 * dir, sky);
            } else {
              for (let i = 0; i < 12; i++) {
                const x = b.x + (i - 5.5) * 4;
                const h = 2 + hash(i + t) * 6;
                c.fillStyle = '#ef4c16'; c.fillRect(x, b.y - h, 4, h);
                c.fillStyle = '#ffca49'; c.fillRect(x, b.y - h * .55, 3, h * .55);
              }
            }
          }
        } else base.draw(c, layer, f, a, b, miss, dir, arena, count);
        c.restore();
        if (layer === 'particles' && t >= 0 && !miss) {
          c.globalAlpha *= fade * rise(8 - t, 6);
          debris(c, code, b, t, color, size);
        }
      }
    };
  }
}
