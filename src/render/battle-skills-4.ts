import type { AnimatedFx, FxArena, FxPoint as P } from './skill-fx-helpers';
import { cloudBank, dragonCast, glow } from './dragonStorm';
import { flash, ring, shard } from './fx-details';
import { mix, rise } from './ultimate-fx-shared';

type C = CanvasRenderingContext2D;
const storm = ['zap', 'conduct', 'stormfang', 'thunder', 'thunderstorm'];
const wind = ['peck', 'aircutter', 'featherblade', 'tailwind'];
const frost = ['hail', 'auroraveil', 'icepebble'];
const toxins = ['microtoxin', 'megatoxin', 'venomstrike', 'inkshot', 'seafog'];
const gold = '#ffd337', mint = '#67ffe1', snow = '#b7faff', violet = '#bc62ff';
const tau = Math.PI * 2;
const noise = (i: number) => .5 + .5 * Math.sin(i * 73.29 + 2);

// 依場地寬度平鋪同一組雲，底層霧氣往反方向漂移。
function sky(c: C, stage: FxArena, f: number, dir: number, fog: boolean) {
  for (let i = 0; i < 3; i++) {
    c.save();
    c.globalAlpha *= fog ? .47 : .8;
    c.translate(stage.x, stage.y + (fog ? stage.h : 0));
    if (fog) c.scale(1, -1);
    const shift = (i * 49 + f * dir * (i === 1 ? -1.3 : .5 + i)) % 192;
    for (let x = -192 + shift; x < stage.w; x += 192)
      c.drawImage(cloudBank(i), Math.floor(x), 0, 192, fog ? 68 + i * 12 : 30);
    c.restore();
  }
}

function curtain(c: C, stage: FxArena, f: number, dir: number) {
  for (let i = 0; i < 2; i++) {
    const g = c.createLinearGradient(0, 0, 0, 66);
    g.addColorStop(0, '#5940fd00'); g.addColorStop(.65, i ? '#85ffff80' : '#d499ff8c');
    g.addColorStop(1, i ? '#69ffce' : '#ada0ff');
    c.fillStyle = g;
    for (let x = stage.x; x < stage.x + stage.w; x += 2) {
      const u = x * .042 + f * dir * .18 + i * 2;
      const h = Math.round(36 + 10 * Math.sin(u) + 4 * Math.sin(2*u) + 13 * i);
      c.fillRect(x, 0, 2, h);
      if (noise(x) > .84) c.fillRect(x, h, 1, 1 + 5 * noise(x + i));
    }
  }
}

// 羽刃在飛行途中翻面，命中後散成較短的碎羽。
function vane(c: C, p: P, angle: number, len: number, color: string) {
  c.save(); c.translate(p.x, p.y); c.rotate(angle);
  shard(c, { x: 0, y: 0 }, 0, len, len * .18, color);
  for (let i = 0; i < 3; i++) {
    const x = len * (.18 + i * .2);
    shard(c, { x, y: 0 }, -2.6, len * .4, 1, snow);
  }
  c.restore();
}

function spores(c: C, p: P, t: number, id: string, dir: number) {
  const ink = id === 'inkshot', heavy = id === 'megatoxin';
  for (let i = 0; i < (heavy ? 22 : ink ? 16 : 10); i++) {
    const angle = i * 2.4, speed = 1 + noise(i) * 3;
    const r = (heavy ? 17 + noise(i+4) * 6 : 10) + speed * t;
    const x = p.x + Math.cos(angle) * r * dir;
    const y = p.y + Math.sin(angle) * r - (ink ? -t * t * .33 : t * 1.8);
    const size = (heavy ? 1.24 : 1) * (1.2 + noise(i + 7) * 2);
    if (id === 'venomstrike') {
      shard(c, {x,y}, dir > 0 ? angle : Math.PI - angle, size * 3, 1.6, '#a9ff54');
      continue;
    }
    c.fillStyle = ink ? '#211739' : '#5f238d';
    c.beginPath(); c.arc(x,y,size,0,tau); c.fill();
    if (!ink) ring(c, {x,y}, size, 1, i % 4 ? violet : '#bdff6e');
    c.fillStyle = ink ? '#8289ff' : '#fff1ff'; c.fillRect(x - size * .6,y - size * .6,1.3,1.3);
  }
}

export function addSkyEffects(table: Partial<Record<string, AnimatedFx>>) {
  for (const id of [...storm, 'paralywave', 'flash', 'luresnap', ...wind, ...frost, ...toxins]) {
    const base = table[id]; if (!base) continue;
    const bolt = storm.includes(id), veil = id === 'auroraveil', fog = id === 'seafog';
    const wide = veil || fog || ['thunder', 'thunderstorm', 'hail', 'megatoxin'].includes(id);
    const color = wind.includes(id) ? mint : frost.includes(id) ? snow : toxins.includes(id) ? violet : gold;
    table[id] = { ...base, stage: wide || base.stage,
      draw(c, layer, f, a, b, miss, dir, stage, count) {
        if (stage.reduced || miss) return base.draw(c, layer, f, a, b, miss, dir, stage, count);
        const t = f - base.hitFrame, q = rise(f, base.hitFrame);
        const p = mix(a, b, q * q);
        c.save();
        const alpha = rise(f + 1, 4) * rise(base.frames - f, 5);
        if (layer === 'back' && wide) {
          c.save(); c.globalAlpha *= alpha;
          c.fillStyle = veil ? '#141453ab' : '#16183777';
          c.fillRect(stage.x, stage.y, stage.w, stage.h);
          if (veil) curtain(c, stage, f, dir);
          if (fog || id === 'thunder' || id === 'hail') sky(c, stage, f, dir, fog);
          c.restore();
        }
        if (bolt) {
          dragonCast(c, layer, id, t, a, b, false, stage);
          c.restore(); return;
        }
        // 將撞擊主體放在角色背後，前景保留細碎的亮點。
        const behind = !base.self && (t >= 0 || veil || fog);
        const original = (part: typeof layer) => {
          c.save(); base.draw(c, part, f, a, b, false, dir, stage, count); c.restore();
        };
        if (!behind || layer !== 'front') original(layer);
        if (behind && layer === 'back') original('front');
        c.globalAlpha *= alpha;
        if (layer === 'back') {
          if (id === 'tailwind') {
            for (let i = 0; i < 8; i++) {
              const x = dir * ((f * 6 + i * 13) % 66 - 33);
              vane(c, { x, y: i * 6 - 21 }, (dir > 0 ? 0 : Math.PI) - dir * .32, 11, mint);
            }
          } else if (id === 'hail') {
            for (let i = 0; i < 10; i++) {
              const y = (f * 9 + i * 17) % 84;
              shard(c, { x: b.x + (i - 5) * 7 - dir * (b.y - y) * .35, y }, -Math.PI / 2 - dir * .34, 11, 2.5, snow);
            }
          } else if (id === 'paralywave') {
            c.save(); c.translate(a.x,a.y); c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
            const d = Math.hypot(b.y-a.y,b.x-a.x);
            for (let i = 0; i < 4; i++) {
              const k = rise(f - i, base.hitFrame);
              if (k > 0) ring(c, {x:k*d,y:0}, 3+4*k, 3, i%2 ? gold : snow, f*.6+i, 5.4);
            }
            c.restore();
          } else if (id === 'flash' || id === 'luresnap') {
            const center = id === 'flash' ? a : p;
            glow(c,center,42,gold,.85);
            for (let i = 0; i < 12; i++) shard(c,center,i*tau/12 + f*.08,(i%2?15:31)*q,2,gold);
          } else if (!veil && !fog && t < 0) {
            glow(c,p,19,color,.65);
            if (wind.includes(id) || id === 'icepebble') for (let i = -1; i <= 1; i++) {
              const angle = Math.atan2(b.y-a.y,b.x-a.x) + i * .22;
              vane(c, {x:p.x - dir * Math.abs(i)*7, y:p.y + i*8},angle,id === 'peck' ? 9 : 16,color);
            }
          }
          if (!veil && !fog && t >= 0) {
            glow(c,b,30,color,.75 * rise(6-t,6));
            if (!base.self) ring(c,b,9 + t*5,.74,color,f*.5,4.6);
          }
        }
        if (layer === 'particles') {
          if (veil || fog) {
            for (let i = 0; i < 28; i++) {
              const x = stage.x + noise(i) * stage.w + dir * f;
              const y = (veil ? .12 : .74) * stage.h + 26*noise(i+3) - f;
              flash(c,x,y,1 + noise(i+f)*2,veil ? mint : '#ad9bdc');
            }
          } else if (t >= 0 && toxins.includes(id)) spores(c,b,t,id,dir);
          else if (t >= 0) for (let i = 0; i < 12; i++) {
            const angle = i*tau/12 + .27, r = 14 + (2 + noise(i)*3)*t;
            const x = b.x + r*Math.cos(angle), y = b.y + r*Math.sin(angle) + t*t*.31;
            if (wind.includes(id)) vane(c,{x,y},angle+t*.25,4+noise(i)*5,mint);
            else if (frost.includes(id)) shard(c,{x,y},angle,6,2,snow);
            else flash(c,x,y,2+noise(i)*2,gold);
          }
        }
        c.restore();
      }
    };
  }
}
