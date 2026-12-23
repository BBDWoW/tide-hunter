// 史萊姆八族的專屬招式動畫。每招只有背景與前景兩層，火花直接畫在所屬圖層。
import { prism } from './origin-glass';
import { crystals } from '../data/origin';
import { arc, glow } from './dragonStorm';
import { flash, ring, shard } from './fx-details';
import {
  arcTo, at, blaze, blossom, crescent, crystal, cube, drainBack, eye, FIRE, gel, glyph, healing, lance, lantern, leaf, orbit, rip, shock,
  snowflake, star, tau, TEAL, tear, tongue, TOXIN, vine, type C,
} from './gel-paint';
import type { AnimatedFx, FxArena } from './skill-fx-helpers';
import { ease, mix, rise, type UltPoint as P } from './ultimate-fx-shared';
import { burst, facets, grain, petal, pulse } from './ultimate-bloom';

interface Shot { a: P; b: P; ground: P; dir: number; t: number; q: number; hit: boolean; stage: FxArena; drained: boolean }
type Draw = (c: C, f: number, v: Shot, back: boolean) => void;
const down = Math.PI / 2, up = -Math.PI / 2;

function dim(c: C, v: Shot, color: string, alpha: number) {
  if (v.stage.reduced) return;
  c.save(); c.globalAlpha *= alpha; c.fillStyle = color; c.fillRect(v.stage.x, v.stage.y, v.stage.w, v.stage.h); c.restore();
}

function move(frames: number, frameMs: number, hitFrame: number, paint: Draw, extra: Partial<AnimatedFx> = {}): AnimatedFx {
  return {
    frames, frameMs, hitFrame, socket: 'core', stage: true, ...extra,
    draw(c, layer, f, a, b, miss, dir, stage, count) {
      if (layer === 'particles') return;
      c.save(); c.globalAlpha *= rise(f + 1, 3) * rise(frames - f, 6);
      b = { x: b.x + dir * 5, y: b.y };
      paint(c, f, { a, b, ground: { x: b.x, y: b.y + 15 }, dir, t: f - hitFrame, q: rise(f, hitFrame), hit: !miss && f >= hitFrame, stage, drained: count !== 0 }, layer === 'back');
      c.restore();
    },
  };
}
const lunge = (steps: readonly number[]) => (f: number) => {
  const i = Math.floor(f), a = steps[i] ?? 0, b = steps[i + 1] ?? 0;
  return a + (b - a) * (f - i);
};

// ───── 泌：毒液 ─────
const brew: Draw = (c, f, v, back) => {
  const { t } = v, k = rise(f, 8), pool = { x: 0, y: 19 };
  if (back) {
    glow(c, { x: 0, y: 6 }, 40, t < 0 ? '#a640ff' : '#21d8b0', .7 * k);
    c.fillStyle = '#26104f'; c.beginPath(); c.ellipse(0, 19, 31 * k, 8 * k, 0, 0, tau); c.fill();
    c.fillStyle = '#7a2bd0'; c.beginPath(); c.ellipse(0, 18, 27 * k, 6 * k, 0, 0, tau); c.fill();
    for (let i = 0; i < 3; i++) ring(c, pool, (8 + (f * 1.4 + i * 9) % 27) * k, .24, i % 2 ? '#e58bff' : '#5cf0c8');
  }
  // 毒泡繞著身體上浮，越高越大，到頂破裂。
  for (let i = 0; i < 15; i++) {
    const u = (f / 19 + i * .137) % 1, a = i * 2.4 + u * 2.6, s = Math.sin(a);
    if ((s < 0) !== back) continue;
    const p = { x: Math.cos(a) * (18 + i % 3 * 5), y: 19 + s * 4 - u * 47 };
    if (u > .88) { ring(c, p, 3 + (u - .88) * 30, 1, i % 2 ? '#e58bff' : '#a4ffdc'); continue; }
    gel(c, p, (1.4 + i % 4 * .9) * (.55 + u * .7), t > 0 && i % 3 === 0 ? TEAL : TOXIN);
  }
  if (back || t < 0) return;
  // 毒液凝成護膜：防禦提升
  c.save(); c.globalAlpha *= pulse(t + 2, 4, 14); const w = 31 + (1 - ease(rise(t, 4))) * 9;
  const film = c.createRadialGradient(0, -4, w * .35, 0, -4, w); film.addColorStop(0, '#b266ff00'); film.addColorStop(.72, '#a855ff44'); film.addColorStop(1, '#e58bffcc');
  c.fillStyle = film; c.beginPath(); c.ellipse(0, -3, w, w * .92, 0, 0, tau); c.fill();
  c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.ellipse(0, -3, w * .84, w * .77, 0, 3.6, 4.5); c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, -3, w * .84, w * .77, 0, 4.65, 4.85); c.stroke();
  c.strokeStyle = '#7dffcf'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(0, -3, w * .9, w * .83, 0, .4, 1.5); c.stroke();
  c.restore();
  healing(c, { x: 0, y: 2 }, t, '#7dffcf');
};

const sap: Draw = (c, f, v, back) => {
  const { a, b, t, hit } = v, reach = rise(f - 2, 8), hold = rise(20 - f, 5);
  if (back) {
    glow(c, a, 24, '#a640ff', .7 * rise(9 - f, 6));
    glow(c, hit ? b : arcTo(a, b, reach, 17), 34, '#a640ff', .7);
    if (hit) { c.fillStyle = '#4a1a90'; c.beginPath(); c.ellipse(v.ground.x, v.ground.y, 26 * rise(t, 4), 6 * rise(t, 4), 0, 0, tau); c.fill(); }
    return;
  }
  // 毒珠分三道飛行，散落的微滴在命中前收束。
  for (let i=0;i<17;i++) {
    const u=rise(f-2-i*.38,8);
    if (u<=0 || u>=1) continue;
    const p=arcTo(a,b,u,[17,32,4][i%3]);
    const r=(i<3?5.6:1.6+grain(i)*2.2)*rise(18-f,6);
    p.y+=Math.sin(u*Math.PI)*Math.sin(i*4.3)*5;
    if(i<3) glow(c,p,12,'#a14bff',.52);
    gel(c,p,r,i%5?TOXIN:TEAL);
    if(!v.stage.reduced) flash(c,p.x-v.dir*(r+3),p.y+1,1.7,'#f9e3ff');
  }
  if (reach < 1 || !hit) { gel(c, arcTo(a, b, reach, 17), 7, TOXIN); return; }
  c.save(); c.globalAlpha *= hold;
  for (let i = 0; i < 13; i++) {
    const n = i * tau / 13, wide = 17 + 9 * Math.sqrt(rise(t, 6)), p = at(b, n, wide, wide * .8);
    if (Math.sin(n) < .35) gel(c, { x: p.x, y: p.y + t * t * .1 }, 3 + i % 3 * 1.4, TOXIN);
    else { c.fillStyle = TOXIN[1]; c.fillRect(p.x - 1.6, p.y - 4, 3.2, 5 + t * 1.2); gel(c, { x: p.x, y: p.y + 1 + t * 1.2 }, 2.8, TOXIN); }
  }
  c.restore();
  if (!v.drained) return;
  drainBack(c, b, a, t - 2, 9, 11, (p, i) => { glow(c, p, 9, '#21d8b0', .6); gel(c, p, 2.4 + i % 3, TEAL); });
  glow(c, a, 27, '#21d8b0', pulse(t - 6, 4, 10) * .9); if (t > 6) healing(c, a, t - 6, '#7dffcf', 18);
};

const melt: Draw = (c, f, v, back) => {
  const { a, b, t, hit, ground } = v, fly = ease(rise(f - 5, 8)), size = 4 + rise(f, 7) * 9;
  const p = t < 0 ? arcTo({ x: a.x, y: a.y - 12 * rise(f, 5) }, b, fly, 27) : b;
  if (back) {
    dim(c, v, '#1c0b3d', .5 * rise(f, 7) * rise(27 - f, 8));
    glow(c, p, 48, '#a640ff', .75 * rise(18 - t, 12));
    if (!hit) return;
    const w = 35 * Math.sqrt(rise(t, 6));
    c.fillStyle = '#250c55'; c.beginPath(); c.ellipse(ground.x, ground.y, w, w * .25, 0, 0, tau); c.fill();
    c.fillStyle = '#8a32e0'; c.beginPath(); c.ellipse(ground.x, ground.y - 1, w * .87, w * .19, 0, 0, tau); c.fill();
    for (let i = 0; i < 3; i++) ring(c, ground, w * ((t * .07 + i / 3) % 1), .22, '#f0b8ff');
    // 後方的酸液冠
    for (let i = -4; i <= 4; i++) crownSpike(c, { x: ground.x + i * 7, y: ground.y }, pulse(t + 1, 4, 13) * (34 - Math.abs(i) * 3), i * .15);
    return;
  }
  if (t < 0) {
    for (let i = 6; i > 0; i--) if (fly > i * .055) gel(c, arcTo({ x: a.x, y: a.y - 12 }, b, fly - i * .055, 27 - i), size * (.62 - i * .07), TOXIN);
    gel(c, p, size, TOXIN);
    for (let i = 0; i < 5; i++) gel(c, at(p, i * 1.9 + f * .3, size * .5, size * .45), size * (.12 + i % 3 * .05), i % 2 ? TEAL : ['#c46bff', '#e9b0ff', '#ffffff']);
    return;
  }
  if (!hit) return;
  for (let i = -3; i <= 3; i++) if (Math.abs(i) > 1) crownSpike(c, { x: ground.x + i * 9, y: ground.y + 3 }, pulse(t + 1, 4, 12) * (22 - Math.abs(i) * 2), i * .2);
  for (let i = 0; i < 22; i++) {
    const n = i * 2.4, r = (10 + i % 6 * 7) * Math.sqrt(rise(t, 12));
    gel(c, { x: b.x + Math.cos(n) * r, y: b.y - 6 + Math.sin(n) * r * .6 + t * t * .16 - r * .3 }, (1 + i % 4 * .8) * rise(15 - t, 9), i % 5 ? TOXIN : TEAL);
  }
  // 溶解後冒出的煙
  for (let i = 0; i < 7; i++) { const u = rise(t - 2 - i * .5, 12); if (u > 0 && u < 1) { c.save(); c.globalAlpha *= .5 * (1 - u); gel(c, { x: ground.x + (i - 3) * 8 + Math.sin(u * 6 + i) * 3, y: ground.y - u * 42 }, 3 + u * 6, ['#6a3aa8', '#a77ae0', '#d9b8ff']); c.restore(); } }
};
function crownSpike(c: C, p: P, h: number, lean: number) {
  if (h < 1) return;
  c.save(); c.translate(p.x, p.y); c.rotate(lean);
  facets(c, TOXIN[0], -5.5, 0, -3.4, -h * .55, 0, -h, 3.4, -h * .5, 5.5, 0);
  facets(c, TOXIN[1], -4.3, 0, -2.6, -h * .53, 0, -h * .95, 2, -h * .45, 3.4, 0);
  facets(c, TOXIN[2], -3, 0, -1.8, -h * .5, 0, -h * .9, -.3, -h * .35);
  c.restore(); gel(c, { x: p.x + Math.sin(lean) * h, y: p.y - Math.cos(lean) * h }, 2.6, TOXIN);
}

// ───── 氷：晶槍與雪花 ─────
const volley: Draw = (c, f, v, back) => {
  const { a, b, t, hit } = v, u = rise(f - 1, 4), n = Math.atan2(b.y - a.y, b.x - a.x);
  const p = mix(a, b, u);
  if (back) {
    glow(c, a, 21, '#4fc3ff', .8 * rise(6 - f, 5)); snowflake(c, a, 17 * pulse(f + 1, 3, 9), f * .16);
    glow(c, p, 29, '#4fc3ff', .75 * rise(8 - t, 7));
    if (hit) for (let i = 0; i < 9; i++) shard(c, b, i * tau / 9 + .2, 16 + 13 * rise(t, 3), 2.6, '#6fd4ff');
    return;
  }
  if (t < 1) {
    const q = mix(a, b, Math.max(0, u - .42)), L = Math.hypot(p.x - q.x, p.y - q.y);
    for (const s of [-1, 0, 1]) { c.save(); c.globalAlpha *= s ? .55 : .9; shard(c, { x: p.x - Math.sin(n) * s * 4, y: p.y + Math.cos(n) * s * 4 }, n + Math.PI, L, s ? 1 : 2.2, '#8fe6ff'); c.restore(); }
    for (let i = 0; i < 7; i++) { const w = mix(a, b, Math.max(0, u - .08 - i * .07)); flash(c, w.x, w.y + Math.sin(i * 7) * 6, 2.4 - i * .2, '#d8fbff'); }
    lance(c, { x: p.x + Math.cos(n) * 9, y: p.y + Math.sin(n) * 9 }, n, 30, 5);
  }
  if (!hit) return;
  shock(c, b, t, '#8fe6ff', 30);
  for (let i = 0; i < 12; i++) { const m = i * 2.4, r = 5 + t * (2.6 + i % 4), q = at(b, m, r, r * .75); shard(c, { x: q.x, y: q.y + t * t * .16 }, m + t * .25, 5 * rise(9 - t, 8), 1.7, i % 2 ? '#9fefff' : '#4d9df0'); }
};

const glide: Draw = (c, f, v, back) => {
  const k = rise(f, 7) * rise(22 - f, 6), feet = { x: 0, y: 21 };
  if (back) {
    glow(c, { x: 0, y: 7 }, 42, '#4fc3ff', .75 * k);
    snowflake(c, feet, 36 * ease(rise(f, 9)), f * .07, '#8fe9ff', .3);
    ring(c, feet, 37 * ease(rise(f, 9)), .3, '#d8fbff'); ring(c, feet, 41 * ease(rise(f, 9)), .3, '#4fb0ff');
  }
  // 兩條冰帶繞身而上，拖出速度線。
  const at2 = (n: number, j: number) => ({ x: Math.cos(n) * 27, y: 17 - rise(f, 13) * 36 + j * .75 + Math.sin(n) * 6 });
  for (const s of [0, Math.PI]) for (let i = 0; i < 30; i++) {
    const m = f * .5 + s - i * .11; if ((Math.sin(m) < 0) !== back) continue;
    const p = at2(m, i), q = at2(m - .13, i + 1), w = 5.5 * (1 - i / 30);
    c.save(); c.globalAlpha *= 1 - i / 34; facets(c, '#4db4f5', p.x, p.y - w, q.x, q.y - w, q.x, q.y + w * .7, p.x, p.y + w * .7); facets(c, '#d8fbff', p.x, p.y - w, q.x, q.y - w, q.x, q.y - w * .3, p.x, p.y - w * .3); c.restore();
  }
  if (back) return;
  for (let i = 0; i < 11; i++) {
    const u = (f * .11 + grain(i)) % 1, y = -24 + i * 4.4;
    c.save(); c.globalAlpha *= Math.sin(u * Math.PI) * .9; facets(c, i % 3 ? '#bff5ff' : '#ffffff', v.dir * (24 - u * 62), y, v.dir * (42 - u * 62), y - .8, v.dir * (42 - u * 62), y + .8); c.restore();
  }
  if (v.t >= 0) for (let i = 0; i < 8; i++) { const a = i * tau / 8, r = 14 + v.t * 3.2; crystal(c, { x: Math.cos(a) * r, y: 21 + Math.sin(a) * r * .28 }, 11 * rise(9 - v.t, 7), 2.4, Math.cos(a) * .5); }
};

const pierce: Draw = (c, f, v, back) => {
  const { a, b, t, hit, dir } = v, n = Math.atan2(b.y - a.y, b.x - a.x), form = ease(rise(f, 8)), shot = rise(f - 9, 3) * 1.0 + Math.max(0, t) * .16;
  const tip = { x: a.x + dir * 17 + (b.x - a.x) * shot, y: a.y - 6 * form * (1 - Math.min(1, shot)) + (b.y - a.y) * shot };
  if (back) {
    dim(c, v, '#071c4d', .48 * rise(f, 7) * rise(26 - f, 8));
    glow(c, a, 45, '#4fc3ff', .75 * rise(15 - f, 7));
    snowflake(c, { x: a.x - dir * 4, y: a.y - 5 }, 33 * form * rise(17 - f, 5), f * .08);
    if (!hit) return;
    glow(c, b, 58, '#58c8ff', .85 * rise(13 - t, 11));
    // 命中點往外綻開的冰花
    for (let i = 0; i < 11; i++) { const m = i * tau / 11 + .12; crystal(c, at(b, m, 7, 5), (26 + i % 3 * 9) * ease(rise(t + 1, 4)), 4.4, m + down, .95); }
    return;
  }
  if (f >= 10 && t < 9) {
    // 穿刺留下的直線冰痕
    const end = mix(a, b, Math.min(1.16, shot)); c.save(); c.globalAlpha *= rise(9 - t, 8); c.lineCap = 'round';
    for (const [w, col, al] of [[13, '#2f8fe8', .3], [6, '#7fe0ff', .7], [2, '#ffffff', 1]] as const) { c.globalAlpha = al * rise(9 - t, 8); c.strokeStyle = col; c.lineWidth = w * rise(9 - t, 9); c.beginPath(); c.moveTo(a.x + dir * 12, a.y); c.lineTo(end.x, end.y); c.stroke(); }
    c.restore();
  }
  if (t < 5) { c.save(); c.globalAlpha *= rise(5 - t, 4); lance(c, tip, n, 24 + 32 * form, 4 + 5 * form); c.restore(); }
  if (t < -3) for (let i = 0; i < 12; i++) { const m = i * 2.4 + f * .1, r = 34 * (1 - rise(f - i * .3, 7)); if (r > 1) shard(c, at(a, m, r), m + Math.PI, 6, 1.5, '#aef2ff'); }
  if (!hit) return;
  shock(c, b, t, '#a9f1ff', 48);
  for (let i = 0; i < 24; i++) { const m = i * 2.4, r = 9 + t * (3 + i % 5), q = at(b, m, r, r * .7); shard(c, { x: q.x, y: q.y + t * t * .13 }, m + t * .2, (4 + i % 5) * rise(14 - t, 11), 2, i % 3 ? '#8fe6ff' : '#3f8fe8'); }
};

// ───── 焰：火舌 ─────
const bubble: Draw = (c, f, v, back) => {
  const { a, b, t, hit } = v;
  if (back) {
    glow(c, a, 25, '#ff6a1f', .8 * rise(8 - f, 6)); if (t >= -2) glow(c, b, 42, '#ff6a1f', .85 * rise(11 - t, 10));
    if (hit) blaze(c, [-3, -2, -1, 0, 1, 2, 3].map(i => ({ p: { x: b.x + i * 7, y: b.y + 15 }, h: pulse(t + 1, 4, 14) * (48 - Math.abs(i) * 7), w: 8, phase: f * .9 + i })));
    return;
  }
  for (let i = 0; i < 4; i++) {
    const u = rise(f - i * .8, 9 - i * .8 + .01), p = arcTo(a, b, ease(u), 14 + (i % 2 ? -21 : 7)); p.y += Math.sin(f * .8 + i * 2) * 2;
    if (u >= 1 || t >= 0) continue;
    const r = (3 + i % 2 * 2 + (i === 0 ? 3 : 0)) * rise(f + 1, 3);
    for (let j = 1; j < 5; j++) flash(c, p.x - v.dir * j * 4, p.y + Math.sin(j * 3 + f) * 2, 2 - j * .3, j % 2 ? '#ffd76a' : '#ff6a1f');
    c.save(); c.globalAlpha *= .88; gel(c, p, r * 1.25, FIRE); c.restore(); tongue(c, { x: p.x, y: p.y + r * .75 }, r * 1.7, r * .55, f + i, ['#ffd23f', '#fff0a8', '#ffffff']);
  }
  if (!hit) return;
  for (let i = 0; i < 4; i++) { const m = i * 1.7 + .4, p = at(b, m, 11, 8); if (t < 6) ring(c, p, 4 + t * 3, 1, i % 2 ? '#ffd76a' : '#ff7a2a'); }
  for (const x of [-15, -6, 13]) tongue(c, { x: b.x + x, y: b.y + 18 }, pulse(t + 1, 4, 11) * 17, 5, f + x);
  for (let i = 0; i < 20; i++) { const m = i * 2.4, r = 8 + t * (1.5 + i % 4), p = at(b, m, r, r * .6); c.fillStyle = i % 3 ? '#ff9a3a' : '#fff0a8'; c.fillRect(p.x, p.y - t * 1.6, 2 * rise(12 - t, 9), 2 * rise(12 - t, 9)); }
};

const ignite: Draw = (c, f, v, back) => {
  const { a, b, t, hit, ground } = v, fuse = rise(f - 1, 10);
  const start = { x: a.x + v.dir * 8, y: a.y + 17 };
  if (back) {
    // 引線：火星沿著地面一路燒到對手腳下
    for (let i = 0; i < 26; i++) { const u = i / 26, p = arcTo(start, ground, u, -4); if (u > fuse || u < fuse - .55 || u < rise(t + 2, 5)) continue; tongue(c, p, 5 + 6 * (1 - (fuse - u) / .55), 3, f + i); }
    const s = arcTo(start, ground, fuse, -4); glow(c, s, 25, '#ff9a2a', .85 * rise(3 - t, 3));
    const w = ease(rise(f - 4, 8)) * 31; c.save(); c.globalAlpha *= rise(20 - t, 14);
    ring(c, ground, w, .28, '#ff8a24'); ring(c, ground, w * .78, .28, '#ffe684', f * .12, 4.6);
    for (let i = 0; i < 6; i++) { const p = at(ground, i * tau / 6 + f * .12, w * .9, w * .25); flash(c, p.x, p.y, 2.6, '#ffd76a'); } c.restore();
    if (!hit) return;
    glow(c, b, 56, '#ff5a18', .9 * rise(13 - t, 11));
    blaze(c, [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => ({ p: { x: ground.x + i * 6.8, y: ground.y }, h: pulse(t + 1, 3, 16) * (74 - Math.abs(i) * 9), w: 9.5, phase: f * .9 + i * 1.3 })));
    return;
  }
  if (t < 0) { const s = arcTo(start, ground, fuse, -4); star(c, s, 4 + Math.sin(f * 2), f * .7, '#ffb62e'); for (let i = 0; i < 6; i++) shard(c, s, up + (i - 2.5) * .45 + Math.sin(f + i) * .2, 5 + grain(i + f) * 5, 1, '#ffd76a'); return; }
  if (!hit) return;
  for (const [i, x] of [-19, 18, -9, 9].entries()) tongue(c, { x: ground.x + x, y: ground.y + 3 }, pulse(t + 1 - i * .4, 4, 12) * (25 - i * 3), 6, f + i * 2);
  for (let i = 0; i < 26; i++) { const u = rise(t - i % 6 * .6, 11); if (!u || u >= 1) continue; c.fillStyle = i % 3 ? '#ffb347' : '#fff3bd'; const s = 2.6 * (1 - u); c.fillRect(ground.x + (grain(i) - .5) * 58 + Math.sin(u * 7 + i) * 4, ground.y - u * (46 + grain(i * 3) * 26), s, s); }
};

const heartburn: Draw = (c, f, v, back) => {
  const { a, b, t, hit } = v, k = rise(f, 8) * rise(30 - f, 9);
  const beat = Math.max(pulse(f - 4, 2, 5), pulse(f - 8, 2, 5)), r = (8 + rise(f - 2, 8) * 8 + beat * 5);
  if (back) {
    dim(c, v, '#3a0a12', .58 * k); glow(c, t < 0 ? b : b, 62, '#ff4a18', (t < 0 ? .3 + beat * .5 : rise(17 - t, 14)) * .95);
    if (t < 0) for (let i = 0; i < 36; i++) { const u = rise(f - i % 9 * .8, 7); if (u >= 1) continue; const p = at(mix(a, b, u), i * 2.4 + f * .3, (1 - u) * 25, (1 - u) * 18); tongue(c, p, 6 + i % 4, 2.6, f + i, undefined, Math.sin(i) * .6); }
    if (!hit) return;
    // 心核炸開：十六道火舌，隨後兩次餘震
    blaze(c, Array.from({ length: 16 }, (_, i) => ({ p: at(b, i * tau / 16, 6), h: pulse(t + 1, 3, 15) * (i % 2 ? 39 : 56), w: 10, phase: f + i, angle: i * tau / 16 + down })));
    return;
  }
  if (t < 1) {
    // 燃燒的心核貼在對手身上跳動兩下
    c.save(); c.globalAlpha *= .92 * rise(f - 1, 4); c.translate(b.x, b.y + 1); c.scale(r / 16, r / 16);
    for (const [s, color] of [[1.3, '#7d1410'], [1.08, '#ff4a1c'], [.72, '#ffa62e'], [.4, '#fff2a6']] as const) {
      c.fillStyle = color; c.beginPath(); c.moveTo(0, 13 * s); c.bezierCurveTo(-19 * s, 0, -14 * s, -15 * s, 0, -6 * s); c.bezierCurveTo(14 * s, -15 * s, 19 * s, 0, 0, 13 * s); c.fill();
    }
    c.restore(); for (let i = -2; i <= 2; i++) tongue(c, { x: b.x + i * 5, y: b.y - r * .45 }, (12 + beat * 9 - Math.abs(i) * 2) * rise(f - 2, 4), 4.4, f * .9 + i);
    if (beat) ring(c, b, r + 13 * beat, .9, '#ffd76a');
  }
  if (!hit) return;
  for (const delay of [0, 4, 8]) shock(c, { x: b.x + (delay ? delay * 2 - 12 : 0), y: b.y }, t - delay, delay ? '#ffc24a' : '#ff7a2a', delay ? 32 : 56, .75);
  for (const [i, delay] of [4, 8].entries()) if (t >= delay) for (let j = 0; j < 7; j++) tongue(c, { x: b.x + (i ? 13 : -13), y: b.y + 5 }, pulse(t - delay + 1, 3, 9) * 19, 4.4, f + j, undefined, (j - 3) * .55);
  for (let i = 0; i < 30; i++) { const m = i * 2.4, d = 10 + Math.sqrt(t) * (8 + i % 5 * 3), p = at(b, m, d, d * .72); shard(c, { x: p.x, y: p.y + t * t * .1 }, m, (3 + i % 6) * rise(17 - t, 13), 1.5, i % 3 ? '#ff8a24' : '#ffe684'); }
};

// ───── 芯：亂碼 ─────
const CODE = ['#32ffcc', '#35c8ff', '#ff4fa8'] as const;
const garble: Draw = (c, f, v, back) => {
  const { a, b, t, hit } = v, u = ease(rise(f - 2, 7)), p = arcTo(a, b, u, 15), r = 5 + rise(f, 5) * 6;
  if (back) { glow(c, hit ? b : p, 37, '#22d8c0', .75 * rise(11 - t, 10)); return; }
  if (t < 0) {
    for (let i = 1; i < 7; i++) if (u > i * .07) { const q = arcTo(a, b, u - i * .07, 15); glyph(c, q.x - 2, q.y - 3 + Math.sin(i * 2) * 5, i + f * 2, 1.1, CODE[i % 3]); }
    // 泡膜以方格組成，裡面裝著會跳動的字
    for (let i = 0; i < 20; i++) { const q = at(p, i * tau / 20 + f * .1, r); c.fillStyle = i % 5 === f % 5 ? '#ffffff' : CODE[i % 3 ? 0 : 1]; c.fillRect(Math.round(q.x) - 1, Math.round(q.y) - 1, 2, 2); }
    c.save(); c.globalAlpha *= .4; c.fillStyle = '#0d5a6a'; c.beginPath(); c.arc(p.x, p.y, r - 1, 0, tau); c.fill(); c.restore();
    glyph(c, p.x - 5.5, p.y - 4, f * 3, 1.6, '#c8fff2'); glyph(c, p.x + 1, p.y - 4, f * 5 + 1, 1.6, CODE[2]); return;
  }
  if (!hit) return;
  tear(c, b, f, rise(10 - t, 7));
  for (let i = 0; i < 18; i++) { const m = i * 2.4, d = 8 + Math.sqrt(t) * (7 + i % 4 * 3), q = at(b, m, d, d * .72); c.save(); c.globalAlpha *= rise(13 - t, 8); if (i % 3) glyph(c, q.x - 2, q.y - 3, i + Math.floor(t / 2), 1.2, CODE[i % 3]); else cube(c, q, 3.2, 0, '#d9fff5', '#1aa893', '#0d6a74'); c.restore(); }
  for (let i = 0; i < 4; i++) glyph(c, b.x - 15 + i * 8, b.y - 25 - Math.sin(f + i) * 2, Math.floor(f / 2) * 7 + i, 1.5, i % 2 ? CODE[2] : CODE[0]);
};

const intercept: Draw = (c, f, v, back) => {
  const { a, b, t, hit } = v, lock = ease(rise(f, 9)), r = 46 - 23 * lock;
  if (back) {
    glow(c, b, 40, '#22d8c0', .6 * rise(14 - t, 10));
    c.save(); c.globalAlpha *= .85; c.fillStyle = '#35c8ff'; for (let i = 0; i < 24; i++) { const u = (i + f * .6) % 24 / 24, p = mix(a, b, u); if (u < lock) c.fillRect(p.x - 2, p.y - .6 + Math.sin(u * 16) * 2, 4, 1.3); } c.restore();
    if (hit) glow(c, a, 30, '#32ffcc', .85 * pulse(t - 5, 5, 13)); return;
  }
  c.save(); c.translate(b.x, b.y); c.rotate((1 - lock) * 1.1); c.globalAlpha *= rise(17 - t, 6);
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const [w, col] of [[3.4, '#0b4a58'], [1.7, hit ? '#ff4fa8' : '#5dffdc']] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x * r, y * (r * .82 - 9)); c.lineTo(x * r, y * r * .82); c.lineTo(x * (r - 9), y * r * .82); c.stroke(); }
  c.restore();
  if (!hit) { const y = b.y - 20 + (f * 5.4) % 40; c.save(); c.globalAlpha *= .8 * lock; c.fillStyle = '#c8fff2'; c.fillRect(b.x - r, y, r * 2, 1.4); c.fillStyle = '#32ffcc55'; c.fillRect(b.x - r, y - 6, r * 2, 6); c.restore(); return; }
  tear(c, b, f, rise(7 - t, 6), 38);
  if (!v.drained) return;
  // 資料封包沿著訊號線被抽回來
  drainBack(c, b, a, t - 1, 9, 10, (p, i, u) => { glow(c, p, 9, '#32ffcc', .6); if (i % 3) cube(c, p, 3.6 + i % 2, u * 3 + i, '#e2fff8', '#27c9ae', '#127a86'); else glyph(c, p.x - 2, p.y - 4, i + Math.floor(f / 2), 1.6, CODE[2]); });
  if (t > 7) for (let i = 0; i < 8; i++) { const p = at(a, i * tau / 8 + f * .1, 21); glyph(c, p.x - 2, p.y - 3, i, 1.2, CODE[i % 2]); }
};

const torrent: Draw = (c, f, v, back) => {
  const { a, b, t, hit, dir, stage } = v, n = Math.atan2(b.y - a.y, b.x - a.x), len = Math.hypot(b.x - a.x, b.y - a.y);
  const head = ease(rise(f - 5, 7)), tail = ease(rise(t - 5, 7)), flow = rise(f - 4, 4) * rise(12 - t, 5);
  if (back) {
    dim(c, v, '#04192e', .62 * rise(f, 7) * rise(29 - f, 9));
    c.save(); c.globalAlpha *= .55 * rise(f, 6); // 字雨
    if (!stage.reduced) for (let i = 0; i < stage.w / 13; i++) for (let j = 0; j < 4; j++) { const y = (grain(i) * 120 + f * (3 + i % 3) + j * 9) % 130; c.globalAlpha = (.18 + j * .13) * rise(f, 6) * rise(29 - f, 9); glyph(c, stage.x + i * 13, stage.y + y - 12, i * 9 + j + Math.floor(f / 3), 1.2, j === 3 ? '#c8fff2' : '#1fb8a4'); }
    c.restore(); glow(c, a, 38, '#22d8c0', .8 * rise(18 - f, 8)); if (hit) glow(c, b, 58, '#22d8c0', .85 * rise(15 - t, 12)); return;
  }
  c.save(); c.translate(a.x, a.y); c.rotate(n); const L = len * head, S = len * tail;
  for (const [h, col, al] of [[17, '#0b6f7c', .5], [11, '#22d8c0', .55], [4, '#eafffa', .9]] as const) { c.save(); c.globalAlpha *= al * flow; c.fillStyle = col; c.beginPath(); c.moveTo(S + 8, -h * .35); c.lineTo(L, -h); c.lineTo(L + 7, 0); c.lineTo(L, h); c.lineTo(S + 8, h * .35); c.fill(); c.restore(); }
  c.globalAlpha *= flow;
  for (let i = 0; i < 64; i++) { const x = 10 + (i * 37 + f * 15) % Math.max(1, len), k = x / len; if (x > L || x < S) continue; const y = (i % 7 - 3) * (1.7 + k * 4.4); if (i % 6 === 0) cube(c, { x, y }, 4.4, f * .3 + i, '#ffffff', '#27c9ae', '#127a86'); else glyph(c, x, y - 4, i + f, 1.3 + k * .5, i % 5 === 1 ? '#ff7cc0' : i % 2 ? '#d5fff4' : '#073b4c'); }
  c.restore();
  if (!hit) return;
  tear(c, b, f, rise(14 - t, 8), 62); shock(c, b, t, '#32ffcc', 52); shock(c, b, t - 4, '#ff4fa8', 44);
  for (let i = 0; i < 24; i++) { const m = i * 2.4, d = 11 + Math.sqrt(t) * (8 + i % 5 * 3), p = at(b, m, d, d * .72); cube(c, { x: p.x + dir * t, y: p.y + t * t * .08 }, (2 + i % 4) * rise(16 - t, 11), t * .3 + i, i % 4 ? '#d5fff4' : '#ffc2e0', i % 4 ? '#27c9ae' : '#ff4fa8', i % 4 ? '#127a86' : '#9b1f6a'); }
};

// ───── 幽：提燈與巨口 ─────
const lampFlash: Draw = (c, f, v, back) => {
  const { a, b, t, hit, dir } = v, lamp = { x: a.x + dir * 11 * rise(f, 5), y: a.y - 26 * ease(rise(f, 6)) }, charge = rise(f - 3, 6);
  if (back) {
    dim(c, v, '#050a24', .5 * rise(f, 5) * rise(22 - f, 8));
    const k = pulse(f - 7, 3, 13); if (!k) return;
    // 燈光成扇形照在對手身上
    c.save(); c.globalAlpha *= k * .8; const g = c.createLinearGradient(lamp.x, lamp.y, b.x + dir * 40, b.y); g.addColorStop(0, '#f2fffb'); g.addColorStop(.5, '#62f5d0aa'); g.addColorStop(1, '#62f5d000');
    c.fillStyle = g; c.beginPath(); c.moveTo(lamp.x, lamp.y); c.lineTo(b.x + dir * 44, b.y - 36); c.lineTo(b.x + dir * 44, b.y + 31); c.fill(); c.restore();
    for (let i = 0; i < 16; i++) shard(c, lamp, i * tau / 16 + f * .05, k * (i % 2 ? 22 : 36), 1.5, '#8affdf'); return;
  }
  c.strokeStyle = '#26346f'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(a.x, a.y - 9); c.quadraticCurveTo(a.x - dir * 6, a.y - 40, lamp.x, lamp.y - 9); c.stroke();
  lantern(c, lamp, 6.4, charge * (t < 0 ? .8 : rise(12 - t, 10)));
  if (!hit) return;
  // 殘光留在眼前，黑幕從兩側合攏
  const close = ease(rise(t - 1, 5)), fade = rise(13 - t, 6);
  c.save(); c.globalAlpha *= fade; glow(c, b, 40 * rise(7 - t, 6), '#a5ffe6', 1); star(c, { x: b.x, y: b.y - 3 }, 15 * rise(7 - t, 6), t * .12, '#7affdc');
  eye(c, { x: b.x, y: b.y - 25 }, 14 * rise(t, 3), 1 - close * .97, 0, ['#8affdf', '#1c8f86']);
  if (close > .5) { const g = rise(t - 3, 3); rip(c, { x: b.x, y: b.y - 25 }, 34 * g, 2.6, -.62, '#1c8f86', '#ffffff'); }
  c.restore();
};

function jaw(c: C, p: P, w: number, gap: number, k: number, dir: number, dots: boolean) {
  for (const s of [-1, 1]) {
    c.save(); c.translate(p.x, p.y); c.scale(dir * k, s * k);
    facets(c, '#0a1238', -w, 2, -w * .8, gap + 9, -w * .2, gap + 16, w * .5, gap + 14, w, gap - 2, w * .55, gap - 3, -w * .2, gap - 2);
    facets(c, '#2b3d96', -w * .9, 5, -w * .55, gap + 11, w * .1, gap + 14, w * .55, gap + 10, w * .94, gap - 1, w * .5, gap + 3, -w * .3, gap + 4);
    facets(c, '#6d86ea', -w * .3, gap + 12, w * .1, gap + 13, w * .5, gap + 9, w * .8, gap + 2, w * .3, gap + 8);
    for (let i = 0; i < 8; i++) { const x = -w * .55 + i * w * .19, h = 7 + (i * 5) % 4 * 2.4; facets(c, '#4bbfb0', x - 3, gap, x + 3, gap, x, gap - h); facets(c, '#e9fff8', x - 1, gap, x + 3, gap, x, gap - h); }
    if (dots) for (let i = 0; i < 6; i++) { c.fillStyle = '#7affdc'; c.fillRect(-w * .5 + i * w * .23, gap + 7 + Math.sin(i * 1.1) * 3, 2.4, 2.4); }
    c.restore();
  }
}
const deepBite: Draw = (c, f, v, back) => {
  const { a, b, t, hit, ground } = v, come = rise(f, 7), shut = ease(rise(f - 6, 4)), sink = Math.max(0, t - 3);
  if (back) {
    glow(c, b, 42, '#3a55ff', .7 * come * rise(15 - t, 10));
    c.save(); c.globalAlpha *= .85; c.fillStyle = '#070d2c'; c.beginPath(); c.ellipse(ground.x, ground.y, 32 * come, 8 * come, 0, 0, tau); c.fill(); c.restore();
    for (let i = 0; i < 3; i++) ring(c, ground, 33 * ((f * .06 + i / 3) % 1), .25, '#5a78ff');
    for (let i = 0; i < 9; i++) { const u = rise(f - i * .5, 8); if (u < 1) shard(c, mix(a, ground, u), .2 * v.dir + (v.dir < 0 ? Math.PI : 0), 7, 1.6, '#3a55ff'); } return;
  }
  c.save(); c.globalAlpha *= come * rise(11 - t, 5); jaw(c, { x: b.x, y: b.y + (1 - come) * 24 + sink * 1.5 }, 33, 1 + (1 - shut) * 24, 1, v.dir, true); c.restore();
  if (!hit) return;
  shock(c, b, t, '#7a96ff', 38);
  for (let i = 0; i < 16; i++) { const m = i * 2.4, r = 9 + t * (2 + i % 3), p = at(b, m, r, r * .6); shard(c, p, m, 6 * rise(8 - t, 7), 1.5, i % 2 ? '#6ff0d0' : '#5a78ff'); }
  // 往海底拖：水流線與氣泡
  for (let i = 0; i < 9; i++) { const u = (t * .12 + i * .31) % 1, x = b.x + (i - 4) * 8; c.save(); c.globalAlpha *= Math.sin(u * Math.PI) * rise(t, 3) * rise(14 - t, 5); facets(c, '#8fa8ff', x - 1, b.y - 24 + u * 34, x + 1, b.y - 24 + u * 34, x, b.y - 10 + u * 34); c.restore(); if (i % 2) ring(c, { x: x + 3, y: ground.y - u * 38 }, 1.5 + i % 3, 1, '#b9f5ff'); }
};

const devour: Draw = (c, f, v, back) => {
  const { a, b, t, hit } = v, k = rise(f, 8) * rise(30 - f, 9), open = ease(rise(f - 1, 8)), shut = ease(rise(f - 9, 4));
  if (back) {
    dim(c, v, '#030618', .72 * k); glow(c, b, 66, '#2f49e8', .7 * k);
    // 漩渦：旋臂往中心收緊，中央是全黑的洞
    for (let arm = 0; arm < 5; arm++) for (let i = 0; i < 22; i++) { const u = i / 22, m = arm * tau / 5 + u * 3.4 + f * .24, r = (56 - u * 40) * open; const p = at(b, m, r, r * .68); c.save(); c.globalAlpha *= .3 + u * .7; shard(c, p, m + down + .5, 6 + u * 3, 1.2 + u * 1.3, i % 4 ? '#3f5cf0' : '#5df0cc'); c.restore(); }
    c.fillStyle = '#02040f'; c.beginPath(); c.ellipse(b.x, b.y, 24 * open, 18 * open, 0, 0, tau); c.fill(); ring(c, b, 25 * open, .75, '#6ff0d0'); return;
  }
  c.save(); c.globalAlpha *= open * rise(9 - t, 5); jaw(c, b, 45, 2 + (1 - shut) * 27, 1, v.dir, true);
  c.restore();
  if (!hit) return;
  shock(c, b, t, '#6ff0d0', 52); if (t < 3) star(c, b, 17 - t * 4, .4, '#8affdf');
  if (!v.drained) return;
  drainBack(c, b, a, t - 2, 10, 14, (p, i, u) => { glow(c, p, 11, '#3af0c4', .7); tongue(c, { x: p.x, y: p.y + 3 }, 8 + i % 3 * 2, 3, f + i, ['#1fb8a0', '#8affdf', '#ffffff'], (v.dir * 1.2) * (1 - u)); });
  glow(c, a, 34, '#3af0c4', .9 * pulse(t - 7, 5, 13)); if (t > 7) healing(c, a, t - 7, '#8affdf', 20);
};

// ───── 芽：藤蔓與花 ─────
const parasite: Draw = (c, f, v, back) => {
  const { a, b, t, hit, dir } = v, u = ease(rise(f - 2, 7)), fade = rise(15 - t, 5);
  if (back) { glow(c, a, 25, '#7df07a', .75 * rise(9 - f, 7)); if (t >= -1) glow(c, b, 34, '#7df07a', .65 * rise(12 - t, 9)); return; }
  if (t < 3) for (const [i, bend] of [22, 4, -14].entries()) {
    const w = rise(u * 1.15 - i * .07, 1), p = arcTo(a, { x: b.x + (i - 1) * 8, y: b.y + (i - 1) * 5 }, w, bend), q = arcTo(a, { x: b.x + (i - 1) * 8, y: b.y + (i - 1) * 5 }, Math.max(0, w - .3), bend);
    if (!w) continue; const n = Math.atan2(p.y - q.y, p.x - q.x);
    c.save(); c.globalAlpha *= rise(3 - t, 3); vine(c, q, p, 1, 2, f, 1.8); c.restore();
    if (t >= 0) continue;
    c.save(); c.translate(p.x, p.y); c.rotate(n); facets(c, '#1c6a3a', 11, 0, 1, 4, -6, 2.6, -8, 0, -6, -2.6, 1, -4); facets(c, '#a6f26a', 11, 0, 1, -4, -6, -2.6, -2, 0); facets(c, '#fff3c4', 11, 0, 5, -1.8, 5, 1.2); c.restore();
  }
  if (!hit) return;
  shock(c, b, t, '#a6f26a', 30);
  // 刺扎進去後發芽
  for (const [i, [x, y]] of ([[-13, -9], [2, -17], [14, -6], [-4, 5], [11, 9]] as const).entries()) {
    const g = ease(rise(t - i * .7, 5)); if (!g) continue; const p = { x: b.x + x, y: b.y + y }; c.save(); c.globalAlpha *= fade;
    c.strokeStyle = '#1c6a3a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo(p.x + 2, p.y - 6 * g, p.x + Math.sin(f * .4 + i), p.y - 11 * g); c.stroke(); c.strokeStyle = '#8bea62'; c.lineWidth = 1.2; c.stroke();
    const top = { x: p.x + Math.sin(f * .4 + i), y: p.y - 11 * g }; leaf(c, top, -.5, 8 * g, '#7fe062'); leaf(c, top, Math.PI + .5, 8 * g, '#b6f57a'); gel(c, top, 1.8 * g, ['#a83a6c', '#ff7fb2', '#ffd1e2']); c.restore();
  }
  for (let i = 0; i < 12; i++) { const m = i * 2.4, r = 8 + t * (1.6 + i % 3), p = at(b, m, r, r * .65); leaf(c, { x: p.x, y: p.y + t * t * .08 }, m + t * .3, 5 * rise(13 - t, 9), i % 2 ? '#7fe062' : '#c4f58a'); } void dir;
};

const nectar: Draw = (c, f, v, back) => {
  const { a, b, t, hit, ground } = v, u = ease(rise(f, 10)), coil = ease(rise(f - 7, 6)) * rise(16 - t, 6), root = { x: a.x + v.dir * 9, y: a.y + 15 };
  if (back) {
    glow(c, hit ? b : root, 37, hit ? '#ff8fc0' : '#7df07a', .5);
    c.save(); c.globalAlpha *= rise(13 - t, 6); vine(c, root, ground, u, 9, f * .12, 3.4); vine(c, { x: root.x, y: root.y - 4 }, ground, u, -10, f * .12 + 2, 2.6); c.restore();
  }
  // 藤蔓在對手身上繞三圈，前後分開畫
  const ringAt = (i: number): P => { const m = i * .27 + f * .02; return { x: b.x + Math.cos(m) * (23 - i * .08), y: ground.y - i * .5 + Math.sin(m) * 5 }; };
  c.lineCap = 'round';
  for (const [w, color, dy] of [[5.2, '#0f4a3a', 0], [3.6, '#2fa85a', 0], [1.2, '#a9f06c', -1]] as const) {
    c.strokeStyle = color; c.lineWidth = w; c.beginPath();
    for (let i = 0; i < 74 * coil; i++) if ((Math.sin((i + .5) * .27 + f * .02) < 0) === back) { const p = ringAt(i), q = ringAt(i + 1); c.moveTo(p.x, p.y + dy); c.lineTo(q.x, q.y + dy); }
    c.stroke();
  }
  for (let i = 3; i < 74 * coil; i += 7) if ((Math.sin(i * .27 + f * .02) < 0) === back) leaf(c, ringAt(i), i * .9, 6.5, i % 2 ? '#74e070' : '#3fc765');
  if (back) return;
  for (const [i, [x, y]] of ([[-17, 3], [16, -8], [-9, -17], [12, 10]] as const).entries()) blossom(c, { x: b.x + x, y: b.y + y }, 7, f * .05 + i, ease(rise(f - 9 - i, 5)) * rise(16 - t, 6));
  if (!hit) return;
  if (!v.drained) return;
  drainBack(c, b, a, t - 1, 11, 15, (p, i) => { glow(c, p, 8, i % 3 ? '#ff8fc0' : '#ffe27a', .5); gel(c, p, 2.2 + i % 3, i % 3 ? ['#a8326c', '#ff8fc0', '#ffe0ec'] : ['#a86a10', '#ffd84a', '#fff6c4']); });
  const drink = pulse(t - 6, 5, 14); blossom(c, { x: a.x, y: a.y - 23 }, 13, f * .06, drink); glow(c, a, 32, '#ffa7cb', drink * .8); if (t > 6) healing(c, a, t - 6, '#a8ff9a', 20);
};

const briar: Draw = (c, f, v, back) => {
  const { a, b, t, hit, ground } = v, k = rise(f, 8) * rise(32 - f, 9), grow = ease(rise(f - 5, 8)), bloom = ease(rise(t + 2, 6)) * rise(18 - t, 7);
  const ratio = v.stage.essenceRatio ?? 0, scale = .65 + ratio * .62;
  const full = ratio >= 1 && hit && !v.stage.reduced;
  if (back) {
    dim(c, v, '#0b2b26', (.25 + ratio * .32) * k); glow(c, b, 66 * scale, hit ? '#ff6aa6' : '#7df07a', (hit ? .8 : .5) * k);
    // 生命精華先匯到對手腳下
    for (let i = 0; i < Math.ceil(20 * ratio); i++) { const u = rise(f - i * .35, 7); if (u && u < 1) { const p = arcTo(a, ground, u, (i % 2 ? 24 : 6)); glow(c, p, 9, '#7df07a', .8); flash(c, p.x, p.y, 3, '#d9ff9a'); } }
    for (const s of [-1, 1]) for (let i = 0; i < 1 + Math.round(2 * ratio); i++) vine(c, { x: ground.x + s * (8 + i * 9), y: ground.y + 3 }, { x: b.x + s * (31 + i * 8), y: b.y - 33 + i * 17 }, grow * rise(19 - t, 7), 9 * s, i * 2, 4.4 - i * .7, true);
    if (full) {
      const stage = v.stage;
      burst(c,b,t,'#ffe5a1',104);
      // 從命中點往兩側開花，保留角色輪廓。
      for(let i=0;i<9;i++){
        const x=stage.x+stage.w*(i+.5)/9;
        const age=t-Math.abs(x-b.x)/stage.w*8;
        const y=stage.y+stage.h*(.67+.14*Math.sin(i*2.4));
        const size=rise(age,4)*rise(14-age,8);
        if(size>0) blossom(c,{x,y},13+(i%3)*5,i+age*.04,size,'#ea6a9b','#fff5da');
      }
    }
    blossom(c, { x: b.x, y: b.y - 5 }, 47 * scale, -.3 + t * .014, bloom); return;
  }
  for (const s of [-1, 1]) vine(c, { x: ground.x + s * 31, y: ground.y + 7 }, { x: b.x - s * 13, y: b.y + 9 }, grow * rise(17 - t, 7), -7 * s, 1, 3.6, true);
  if (!hit) return;
  shock(c, b, t, '#ffb3d1', 58 * scale); if (t < 3) star(c, b, 18 - t * 4, .3, '#ffd1e2');
  for (let i = 0; i < 12; i++) { const m = i * tau / 12 + .2; shard(c, at(b, m, 10 + t * 2.4, 8 + t * 1.9), m, 14 * scale * rise(9 - t, 7), 2.2, i % 2 ? '#ffd9a0' : '#8bea62'); }
  for (let i = 0; i < 12 + 24 * ratio; i++) { const m = i * 2.4, r = 12 + Math.sqrt(t) * scale * (8 + i % 5 * 3); petal(c, { x: b.x + Math.cos(m) * r, y: b.y + Math.sin(m) * r * .6 + t * t * .07 }, m + t * .22, (4 + i % 4) * rise(18 - t, 10), 2.4, i % 3 ? '#e8508f' : '#a5df54', '#ffd3e2'); }
  if (full) {
    const {x,y,w,h}=v.stage;
    for(let i=0;i<76;i++){
      const u=rise(t-(i%6)*.6,15), q=1-(1-u)**3;
      const px=b.x+(x+w*grain(i+8)-b.x)*q+Math.sin(i+t*.42)*6;
      const py=b.y+(y+h*grain(i+89)-b.y)*q-Math.sin(u*Math.PI)*24+u*u*32;
      const a=i*2.4+t*.31, r=(3+i%7)*rise(t,3)*rise(19-t,9);
      if(i%5===0) flash(c,px,py,r*.55,'#fff7a4');
      else petal(c,{x:px,y:py},a,r,r*(.15+.24*Math.abs(Math.sin(a))),i%3?'#ff769c':'#ffcc80','#fff8ec');
    }
  }
};

// ───── 幻：裂痕與殘影 ─────
const SHADE = ['#3b1470', '#a045ff', '#ffc6ff'] as const;
const step: Draw = (c, f, v, back) => {
  const { a, b, t, hit, ground, dir } = v, u = ease(rise(f - 1, 5));
  if (back) {
    // 地面的影子先衝到對手腳下，再立起殘影
    const from = { x: a.x, y: a.y + 17 }; c.save(); c.globalAlpha *= .9 * rise(9 - t, 7);
    for (let i = 0; i < 20; i++) { const w = u - i * .035; if (w < 0) break; const p = mix(from, ground, w); c.fillStyle = i % 3 ? '#1b0838' : '#5a22a8'; c.beginPath(); c.ellipse(p.x, p.y, 13 - i * .4, 3.6 - i * .1, 0, 0, tau); c.fill(); }
    c.restore(); for (let i = 0; i < 4; i++) { const w = u - i * .17; if (w <= 0) continue; const p = mix(a, b, w); c.save(); c.globalAlpha *= (.75 - i * .15) * rise(7 - t, 6); crescent(c, p, 17, dir > 0 ? 0 : Math.PI, .3, SHADE); c.restore(); }
    glow(c, b, 38, '#a045ff', .75 * rise(f - 3, 4) * rise(10 - t, 8)); return;
  }
  for (let i = 0; i < 8; i++) { const w = rise(f - i * .3, 6); if (w < 1) shard(c, { x: a.x + (b.x - a.x) * w, y: a.y + (b.y - a.y) * w + (i - 4) * 4 }, dir > 0 ? 0 : Math.PI, 13, 1, i % 2 ? '#c98aff' : '#ff8ae6'); }
  if (!hit) return;
  for (const [i, n] of [-.75, -.95, -.55].entries()) { const g = pulse(t + 1 - i * .7, 2, 8); rip(c, { x: b.x + (i - 1) * 9, y: b.y + (i - 1) * 3 }, 54 * Math.min(1, g * 1.4), 4.6 * g, dir * n, '#b04aff', '#ffffff'); }
  for (let i = 0; i < 14; i++) { const m = i * 2.4, r = 8 + t * (2 + i % 4); shard(c, at(b, m, r, r * .7), m, 7 * rise(9 - t, 7), 1.5, i % 2 ? '#d58aff' : '#7a34e0'); }
};

const phantomBlade: Draw = (c, f, v, back) => {
  const { a, b, t, hit, dir } = v, u = ease(rise(f - 3, 6)), spin = f * 1.1;
  if (back) {
    glow(c, a, 30, '#a045ff', .8 * rise(8 - f, 6)); glow(c, b, 44, '#b04aff', .55 * rise(f - 6, 3) * rise(12 - t, 9));
    if (hit) for (let i = 0; i < 10; i++) { const m = i * 2.4, r = 9 + Math.sqrt(t) * (9 + i % 4 * 3), p = at(b, m, r, r * .7); mirrorShard(c, p, m + t * .2, (6 + i % 3 * 2) * rise(13 - t, 8)); } return;
  }
  // 一把實刃、一把鏡像殘刃，從上下兩側交會
  if (t < 0) for (const s of [1, -1]) for (let i = 3; i >= 0; i--) { const w = u - i * .06; if (w < 0) continue; const p = arcTo(a, b, w, s * 24); c.save(); c.globalAlpha *= (s > 0 ? 1 : .62) * (1 - i * .24); crescent(c, p, 8 + 7 * rise(f, 4), s * spin * dir, .42, s > 0 ? SHADE : ['#1f3a8f', '#5a9cff', '#d8f0ff']); c.restore(); }
  if (!hit) return;
  const cut = pulse(t + 1, 2, 10);
  for (const s of [-1, 1]) { rip(c, b, 76 * Math.min(1, cut * 1.5), 7 * cut, s * .72, s > 0 ? '#c84fff' : '#5a9cff', '#ffffff'); if (t < 5) { c.save(); c.globalAlpha *= .8 * rise(5 - t, 4); crescent(c, at(b, s * .72, 6 + t * 5), 21, s * .72, .16, s > 0 ? SHADE : ['#1f3a8f', '#5a9cff', '#d8f0ff']); c.restore(); } }
  if (t < 3) star(c, b, 15 - t * 4, .78, '#ffb8ff'); shock(c, b, t, '#e58bff', 42);
};
function mirrorShard(c: C, p: P, n: number, r: number) {
  if (r < 1) return; c.save(); c.translate(p.x, p.y); c.rotate(n);
  facets(c, '#4a2aa0', -r, 0, -r * .2, -r * .8, r, -r * .2, r * .3, r * .7); facets(c, '#cfe6ff', -r * .8, 0, -r * .15, -r * .65, r * .4, -r * .35, -r * .2, r * .2); facets(c, '#ff9df0', r * .1, r * .5, r * .75, -r * .12, r * .3, 0); c.restore();
}

const nightmare: Draw = (c, f, v, back) => {
  const { a, b, t, hit, dir } = v, k = rise(f, 8) * rise(30 - f, 9);
  if (back) {
    dim(c, v, '#12042b', .72 * k); glow(c, b, 66, '#c23fff', (hit ? .9 : .45) * k);
    // 三隻幻影的眼睛在暗處睜開，依序撲向對手
    for (let i = 0; i < 3; i++) { const u = ease(rise(f - 6 - i * 1.4, 5)), s = at(b, up + (i - 1) * 1.25, 52, 38), p = mix(s, b, u); if (u >= 1) continue; c.save(); c.globalAlpha *= rise(f - i, 4); glow(c, p, 21, '#8b3fff', .7); crescent(c, p, 15, Math.atan2(b.y - s.y, b.x - s.x), .55, SHADE); eye(c, p, 8, rise(f - 2 - i, 4), 0, ['#ffd95a', '#c23fff']); c.restore(); }
    if (hit) burst(c, b, t, '#e04fff', 70); return;
  }
  if (t < -1) for (let i = 0; i < 14; i++) { const u = rise(f - i * .4, 7); if (u < 1) shard(c, arcTo(a, b, u, (i % 2 ? 18 : -12)), dir > 0 ? 0 : Math.PI, 9, 1.4, i % 2 ? '#c98aff' : '#7a34e0'); }
  if (t < -1 || (!hit && t >= 0)) return;
  // 三道巨大的爪痕把畫面撕開，裂縫裡透出光
  for (const i of [0, 1, 2]) { const g = ease(rise(t + 2 - i * .9, 3)) * rise(16 - t, 8); rip(c, { x: b.x + (i - 1) * 17, y: b.y + Math.abs(i - 1) * 3 }, (90 - Math.abs(i - 1) * 16) * g, 10 * g, dir * -1.12, '#8b2fff', i === 1 ? '#fff2ff' : '#2a0752'); }
  for (let i = 0; i < 22; i++) { const m = i * 2.4, r = 12 + Math.sqrt(Math.max(0, t)) * (9 + i % 5 * 3); if (t >= 0) shard(c, { x: b.x + Math.cos(m) * r, y: b.y + Math.sin(m) * r * .7 }, m, (5 + i % 6) * rise(15 - t, 11), 2, i % 3 ? '#d58aff' : '#ffd95a'); }
  shock(c, b, t, '#ff9df0', 60); shock(c, b, t - 3, '#8b3fff', 52);
};

// ───── 弧：星軌與雷柱 ─────
const starPulse: Draw = (c, f, v, back) => {
  const { a, b, t, hit } = v, u = ease(rise(f - 3, 5)), p = arcTo(a, b, u, 11);
  if (back) {
    glow(c, a, 25, '#ffd84a', .8 * rise(8 - f, 6)); if (t >= -1) glow(c, b, 43, '#ffb52e', .5 * rise(11 - t, 9));
    if (t < 0) { orbit(c, p, 14 * rise(f, 4), .32, .4, f * .5, '#ffd84a', true, 1.5); for (let i = 1; i < 5; i++) { const w = u - i * .11; if (w > 0) { const q = arcTo(a, b, w, 11); ring(c, q, 4 + i * 2.6, 1, i % 2 ? '#7ff3ff' : '#ffd84a'); } } } return;
  }
  if (t < 0) { arc(c, a, p, Math.floor(f) * 5, .9, '#7ff3ff'); star(c, p, 9 * rise(f + 1, 4), f * .35); orbit(c, p, 14 * rise(f, 4), .32, .4, f * .5, '#ffd84a', false, 1.5); return; }
  if (!hit) return;
  for (const d of [0, 2, 4]) shock(c, b, t - d, d % 4 ? '#7ff3ff' : '#ffd84a', 40, 1);
  if (t < 9) for (let i = 0; i < 6; i++) arc(c, b, at(b, i * tau / 6 + Math.floor(t / 2) * .7, 28, 22), i * 9 + Math.floor(t / 2) * 13, .8, i % 2 ? '#ffd84a' : '#7ff3ff');
  star(c, b, 15 * rise(7 - t, 6), .2 + t * .1);
  for (let i = 0; i < 12; i++) { const m = i * 2.4, r = 9 + t * (2 + i % 3), q = at(b, m, r, r * .7); flash(c, q.x, q.y + t * t * .1, 3 * rise(11 - t, 8), i % 2 ? '#ffe27a' : '#9ff6ff'); }
};

const railDrain: Draw = (c, f, v, back) => {
  const { a, b, t, hit } = v, u = ease(rise(f - 3, 7)), p = mix(a, b, u), size = 15 + 10 * rise(f, 8), fade = rise(16 - t, 6);
  if (back) { glow(c, p, 42, '#ffb52e', .45 * fade); if (hit && v.drained) glow(c, a, 32, '#7ff3ff', .85 * pulse(t - 6, 5, 13)); }
  c.save(); c.globalAlpha *= fade; const tight = t >= 0 ? 1 - .12 * Math.sin(t * 1.4) : 1;
  orbit(c, p, size * tight, .3, .5, f * .42, '#ffd84a', back); orbit(c, p, size * tight, .3, -.5, -f * .42, '#6fe9ff', back); c.restore();
  if (back) return;
  if (t < 0) { for (const s of [-1, 1]) arc(c, a, { x: p.x, y: p.y + s * 8 }, Math.floor(f) * 7 + s, .7, s > 0 ? '#ffd84a' : '#7ff3ff'); return; }
  if (!hit) return;
  if (t < 9) for (let i = 0; i < 7; i++) { const m = i * tau / 7 + Math.floor(t) * .6; arc(c, at(b, m, 25, 17), at(b, m + 2.6, 23, 15), i * 5 + Math.floor(t) * 11, .85, i % 2 ? '#ffd84a' : '#7ff3ff'); }
  shock(c, b, t, '#ffe27a', 42);
  if (!v.drained) return;
  // 電量沿著殘餘電弧流回來
  if (t > 1 && t < 14) arc(c, b, a, Math.floor(t) * 3, .55, '#7ff3ff');
  drainBack(c, b, a, t - 2, 9, 9, (q, i) => star(c, q, 4.4 + i % 2 * 1.5, f * .3 + i, i % 2 ? '#7ff3ff' : '#ffd84a'));
  if (t > 7) orbit(c, a, 25 * pulse(t - 7, 4, 11), .3, 0, f * .5, '#7ff3ff', false, 1.8);
};

// 北斗七星，最後一顆是天樞，也是落雷的起點。
const DIPPER = [[-46, 3], [-32, -3], [-19, 1], [-7, 6], [-3, 17], [13, 17], [14, 3]] as const;
const polarBolt: Draw = (c, f, v, back) => {
  const { b, t, hit, ground, dir, stage } = v, k = rise(f, 7) * rise(30 - f, 9), top = stage.y + 11;
  const at7 = (i: number): P => ({ x: b.x + dir * (DIPPER[i][0] - 14), y: top + DIPPER[i][1] - 3 }), pole = at7(6);
  if (back) {
    dim(c, v, '#0b0d33', .66 * k); glow(c, pole, 34, '#ffc53a', .5 * rise(f - 7, 4) * rise(14 - t, 9));
    c.save(); c.globalAlpha *= rise(17 - t, 8); c.strokeStyle = '#8fdcff'; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < 7; i++) if (f > i * 1.2) { const p = at7(i); c.lineTo(p.x, p.y); } if (f > 9) { const p = at7(3); c.lineTo(p.x, p.y); } c.stroke();
    for (let i = 0; i < 7; i++) star(c, at7(i), rise(f - i * 1.2, 2) * (i === 6 ? 5 + 4 * rise(f - 8, 4) : 2.8), i + f * .04, i === 6 ? '#ffd84a' : '#a9eaff'); c.restore();
    const w = 34 * ease(rise(f - 6, 7)); c.save(); c.globalAlpha *= rise(15 - t, 8); ring(c, ground, w, .27, '#ffd84a'); ring(c, ground, w * .76, .27, '#7ff3ff', f * .2, 4.8); c.restore();
    if (hit) { glow(c, b, 66, '#ffb52e', .62 * rise(12 - t, 10)); } return;
  }
  if (!hit || t > 12) return;
  // 雷柱：外層金光、中層青光、白色核心，再纏上兩道電弧
  const g = rise(9 - t, 7); c.save(); c.globalAlpha *= g * .9;
  for (const [w, col, al] of [[17, '#ffb21a', .28], [9, '#ffe27a', .5], [3.6, '#ffffff', .95]] as const) { c.globalAlpha = al * g; facets(c, col, pole.x - w * .4, pole.y, pole.x + w * .4, pole.y, b.x + w * g, ground.y, b.x - w * g, ground.y); } c.restore();
  if (t < 8) for (let i = 0; i < 3; i++) arc(c, pole, { x: b.x + (i - 1) * 11, y: ground.y }, i * 17 + Math.floor(t) * 7, 1.7 - i * .3, i % 2 ? '#7ff3ff' : '#ffd84a');
  if (t < 9) for (let i = 0; i < 7; i++) arc(c, ground, at(ground, i * tau / 7 + .3, 45, 13), i * 5 + Math.floor(t / 2) * 19, .85, i % 2 ? '#ffd84a' : '#7ff3ff');
  shock(c, ground, t, '#fff3a8', 60, .3); shock(c, b, t, '#ffd84a', 48);
  for (let i = 0; i < 22; i++) { const m = i * 2.4, r = 10 + Math.sqrt(t) * (9 + i % 5 * 3); shard(c, { x: b.x + Math.cos(m) * r, y: b.y + Math.sin(m) * r * .65 + t * t * .1 }, m, (4 + i % 6) * rise(13 - t, 9), 1.7, i % 2 ? '#ffd84a' : '#8ff4ff'); }
};

export const GEL_FX: Record<string, AnimatedFx> = {
  mi_brew: move(26, 48, 12, brew, { socket: 'body', self: true }),
  mi_sap: move(27, 46, 10, sap),
  mi_melt: move(29, 46, 13, melt),
  bing_volley: move(13, 42, 5, volley, { repeat: true }),
  bing_glide: move(22, 48, 10, glide, { socket: 'body', self: true, dash: () => 0, dashLift: f => -Math.sin(Math.min(1, f / 22) * Math.PI) * 6 }),
  bing_pierce: move(27, 46, 12, pierce, { dash: lunge([0, -.02, -.04, -.05, -.06, -.06, -.06, -.06, -.05, .05, .16, .2, .2, .17, .13, .08, .04, .01]) }),
  yan_1: move(22, 46, 9, bubble),
  yan_2: move(27, 46, 11, ignite),
  yan_3: move(31, 47, 13, heartburn),
  xin_1: move(22, 46, 9, garble),
  xin_2: move(28, 46, 10, intercept),
  xin_3: move(30, 46, 12, torrent),
  you_1: move(23, 47, 9, lampFlash),
  you_2: move(25, 46, 10, deepBite),
  you_3: move(31, 47, 13, devour),
  ya_1: move(24, 46, 9, parasite),
  ya_2: move(31, 46, 12, nectar),
  ya_3: move(33, 47, 13, briar),
  huan_1: move(18, 45, 7, step),
  huan_2: move(23, 46, 9, phantomBlade),
  huan_3: move(31, 46, 13, nightmare),
  hu_1: move(20, 45, 8, starPulse),
  hu_2: move(28, 46, 10, railDrain),
  hu_3: move(30, 46, 13, polarBolt),
};

// 始祖的結晶先分離，再依素材展開。第 13 格才觸發命中，落空只留下飛行軌跡。

// 弧刃只在外緣收尖，中心留給受擊者。
function rimBlade(c:C,p:P,r:number,angle:number,colors:string[]){
  c.save();c.translate(p.x,p.y);c.rotate(angle);
  for(const [i,color] of colors.entries()){
    c.fillStyle=color;c.beginPath();
    c.arc(0,0,r,-1.15,1.15);
    c.quadraticCurveTo(r*1.51-10+i*4,0,r*Math.cos(1.15),-r*Math.sin(1.15));
    c.fill();
  }
  c.restore();
}

function resonance(id:string):Draw {
  const material=id+'3', color=crystals[material].color;
  return (c,f,v,back)=>{
    const {a,b,t,dir,hit,stage}=v, self=id==='ya', p=self?a:b;
    const k=rise(f+1,6)*rise(32-f,9), spin=f*.18;
    if(back){
      if(!self)dim(c,v,'#10092c',.34*k);
      glow(c,p,48,color,.54*k);
    }
    if(t<0){
      const u=ease(v.q);
      const q=self?at(a,spin-3,22,26):arcTo(a,b,u,Math.min(23,a.y*.25));
      if(!back){
        for(let j=1;j<=5;j++){
          const tail=self?at(a,spin-3-j*.24,22,26):arcTo(a,b,ease(rise(f-j*.6,13)),Math.min(23,a.y*.25));
          star(c,tail,5-j*.7,spin,color);
        }
        prism(c,q.x,q.y,material,self?spin:dir*1.25,1.25,true);
      }
      orbit(c,q,12,.42,spin,spin,color,back,1);
      if(!self)orbit(c,p,38-16*u,.36,0,-spin,color,back,1);
      return;
    }
    if(!hit)return;
    const open=rise(t+1,5), base={x:p.x,y:p.y+16};
    if(!back){
      shock(c,p,t,color,46,.58);
      for(let j=0;j<12;j++){
        const angle=j*tau/12, r=10+Math.sqrt(t)*(6+j%5);
        shard(c,at(p,angle,r,r*.75),angle,k*(4+j%4),1,color);
      }
    }
    switch(id){
      case 'mi':
        if(back)blossom(c,p,39,spin*.3,open,'#7321bc','#d993ff');
        for(let j=0;j<16;j++){
          if((j%2===0)!==back)continue;
          const u=(t+j*3)%18/18;
          const q=at(base,j*2.4+u,21+10*u,6);
          q.y-=u*49;
          gel(c,q,(3+j%4)*Math.sin(u*Math.PI),j%3?TOXIN:TEAL);
        }
        break;
      case 'bing':
        if(back)snowflake(c,p,43*open,spin*.24);
        for(let j=-4;j<=4;j++){
          if((Math.abs(j)<3)!==back)continue;
          const h=rise(t+1-Math.abs(j),4)*(47-4*Math.abs(j));
          crystal(c,{x:p.x+j*6,y:base.y},h,6,j*.13);
        }
        if(!back)shock(c,base,t-3,color,53,.22);
        break;
      case 'yan':
        if(back){
          glow(c,p,54,'#ff4119',.9);
          blaze(c,Array.from({length:13},(_,j)=>({
            p:{x:p.x+(j-6)*4,y:base.y},phase:j+f*.42,angle:(j-6)*.13,
            h:(54+9*Math.sin(j*2+t*.8)-Math.abs(j-6)*3)*open,w:9
          })));
        }else for(const d of [-1,1]){
          rimBlade(c,p,29+open*6,spin+d*1.57,['#f73b16','#ff9e32','#fffbab']);
        }
        break;
      case 'xin':
        if(!stage.reduced)tear(c,p,Math.floor(f/2),back?.84:.28,73);
        for(let j=0;j<10;j++){
          if((j%2===0)!==back)continue;
          const q=at(p,j*2.4+spin*.26,20+j%4*6,24);
          cube(c,q,3+j%4,spin+j,'#ceffff',j%3?color:'#fa4f99','#23547d');
          glyph(c,q.x,q.y-8,j,2,color);
        }
        break;
      case 'you':
        if(back){
          eye(c,p,46,open,Math.sin(spin),['#8123ea','#f7abff']);
        }else{
          orbit(c,p,27,.56,-.4,-spin,color,false,2);
          drainBack(c,p,a,t,12,12,(q,j)=>star(c,q,3+j%3,spin,j%2?color:'#fff2bf'));
          if(t>10)healing(c,a,t-10,color);
        }
        break;
      case 'ya':
        if(back){
          for(const d of [-1,1]){
            const q={x:p.x+d*17,y:p.y-22};
            vine(c,{x:p.x+d*10,y:p.y+19},q,open,6,d,4);
            blossom(c,q,11,d*spin*.22,rise(t-2,5),'#ffaa40','#fff495');
          }
        }else healing(c,p,t,color);
        orbit(c,p,30*open,.95,0,spin,color,back,1.4);
        for(let j=0;j<8;j++){
          const angle=spin*.54+j*tau/8;
          if((Math.sin(angle)<0)===back)leaf(c,at(p,angle,32,29),angle,6,color);
        }
        break;
      case 'huan':
        for(const d of [-1,1]){
          const q=at(p,d*.38,35*d,15);
          if(back){
            glow(c,q,27,'#fa65ff',.8);
            for(let j=0;j<3;j++)orbit(c,q,25-j*3,.36,d*1.24,spin,color,true,1.6);
          }else rimBlade(c,p,28+open*8,d*1.57-spin,['#803fdb','#fea2ff','#fffcff']);
        }
        break;
      case 'hu':
        if(back){
          if(!stage.reduced)for(let j=-2;j<=2;j++){
            const q={x:p.x+14*j,y:base.y};
            arc(c,{x:q.x+j*7,y:stage.y},q,j+Math.floor(t/2),j?2:4,color);
          }
          shock(c,base,t-3,color,48,.23);
        }else{
          for(const d of [-1,1])star(c,at(base,0,d*27),8*k,spin,color);
          drainBack(c,p,a,t,12,2,q=>star(c,q,5,spin,color));
        }
    }
  };
}

for(const [id,paint] of Object.entries({mi:melt,bing:pierce,yan:heartburn,xin:torrent,you:devour,ya:nectar,huan:nightmare,hu:polarBolt})){
  const color=crystals[id+'3'].color;
  GEL_FX['og_'+id]=move(32,47,13,resonance(id),{self:id==='ya'});
  GEL_FX['gift_'+id]=move(32,47,13,(c,f,v,back)=>{
    paint(c,f,v,back);
    const p=id==='ya'?v.a:v.b;
    orbit(c,p,13+Math.abs(v.t)*1.3,.45,-.48,f*.22,color,back);
    if(!back&&v.hit)shock(c,p,v.t,color,49);
  },{self:id==='ya'});
}
for(const [index,key] of ['snap','zero','eat','create'].entries()){
  GEL_FX['og_'+key]=move(33,46,14,(c,f,v,back)=>{
    const p=arcTo(v.a,v.b,v.q,index*5),color=['#ffe286','#99fbff','#b079ff','#ffb47a'][index];
    if(back){dim(c,v,'#110833',.42);glow(c,p,27+index*8,color,.65);}
    if(v.t<0){
      orbit(c,p,9+3*index,.4,f*.15,f*.26,color,back);
      if(!back)star(c,p,7+index*3,f*.2,color);
    }else if(v.hit){
      if(index===2)drainBack(c,v.b,v.a,v.t,16,9,(q,j)=>star(c,q,3,j,color));
      for(let j=0;j<=index;j++)shock(c,v.b,v.t-j*2,color,40+j*10,.32+j*.2);
      if(!back&&v.t<5)star(c,v.b,(5-v.t)*(4+index),f*.1,color);
    }
  });
}
