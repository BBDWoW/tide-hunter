// 史萊姆八族的大招：各自的場面、蓄力與命中。第 26 格與戰鬥結算同步。
import { prism } from './origin-glass';
import { crystals } from '../data/origin';
import { arc, glow } from './dragonStorm';
import { flash, ring, shard } from './fx-details';
import {
  arcTo, at, blaze, blossom, crystal, drainBack, eye, gel, glyph, healing, HOLY, lantern, leaf, orbit, rip, shock,
  snowflake, star, tau, TEAL, tear, tongue, TOXIN, vine, type C,
} from './gel-paint';
import { ease, mix, pose, rise, shade, type PoseKey, type UltimateFx, type UltPoint as P, type UltVisual } from './ultimate-fx-shared';
import { burst, facets, grain, petal, pulse } from './ultimate-bloom';

const HIT = 26, down = Math.PI / 2;
interface Beat { t: number; k: number; a: P; b: P; ground: P; feet: P; top: number }
type Draw = (c: C, f: number, v: UltVisual, back: boolean, n: Beat) => void;

function ult(paint: Draw, ...keys: PoseKey[]): UltimateFx {
  return {
    socket: 'core', impacts: [HIT], rearLift: .44, rearCompression: .004, pose: pose(...keys),
    landingShake: f => f >= HIT && f < HIT + 6 ? (HIT + 6 - f) * .36 : 0,
    draw(c, layer, f, v) {
      if (layer === 'particles') return;
      c.save();
      paint(c, f, v, layer === 'back', { t: f - HIT, k: rise(f, 8) * rise(47 - f, 11), a: v.source, b: v.target, ground: v.ground, feet: v.origin, top: v.stage.y });
      c.restore();
    },
  };
}
/** 對手頭上放得下就放頭上，站得太高時往施放者那側移，避免被畫面上緣切掉 */
const above = (b: P, top: number, dir: number, lift: number, room: number): P => { const y = Math.max(top + room, b.y - lift); return { x: b.x - dir * Math.max(0, y - b.y + lift) * 1.7, y }; };
const cast: PoseKey[] = [[7, -3, 0, .84], [16, 0, 9, 1.1], [23, 2, 11, 1], [26, 10, 0, .84], [32, 3, 2, 1.06], [41, 0, 0, 1]];
const bless: PoseKey[] = [[8, 0, 0, .82], [17, 0, 11, 1.12], [26, 0, 13, 1.04], [33, 0, 4, 1], [41, 0, 0, 1]];

// 劇毒解放：全身的毒聚成一顆毒星，砸下後掀起毒浪，骷髏從浪中浮現。
const release: Draw = (c, f, v, back, { t, k, a, b, ground, top }) => {
  const nest = { x: a.x, y: Math.max(top + 22, a.y - 46) }, r = 3 + ease(rise(f - 4, 14)) * 17, u = Math.pow(rise(f - 18, 8), 1.6), p = arcTo(nest, b, u, 10);
  if (back) {
    shade(c, v, '#160634', .8 * k); glow(c, t < 0 ? p : b, 86, '#9a34ff', (t < 0 ? .75 : rise(19 - t, 16)) * k);
    if (!v.reduced) for (let i = 0; i < 26; i++) { const y = (grain(i) * 150 + f * (1.4 + i % 3 * .7)) % 150, x = v.stage.x + grain(i + 33) * v.stage.w; c.save(); c.globalAlpha *= .4 * k; gel(c, { x: x + Math.sin(f * .2 + i) * 3, y: top + 144 - y }, 1.5 + i % 4, i % 4 ? TOXIN : TEAL); c.restore(); }
    if (t < 0 || !v.hits) return;
    burst(c, b, t, '#b04aff', 88); const w = 24 + 34 * Math.sqrt(rise(t, 8)); c.fillStyle = '#220a50'; c.beginPath(); c.ellipse(ground.x, ground.y, w, w * .24, 0, 0, tau); c.fill();
    c.fillStyle = '#8a32e0'; c.beginPath(); c.ellipse(ground.x, ground.y - 1, w * .9, w * .19, 0, 0, tau); c.fill();
    for (let i = 0; i < 4; i++) ring(c, ground, w * ((t * .06 + i / 4) % 1), .22, '#f0b8ff');
    for (let i = -6; i <= 6; i++) spout(c, { x: ground.x + i * 8, y: ground.y }, pulse(t + 3, 6, 21) * (62 - Math.abs(i) * 5), i * .12);
    const s = above(b, top, v.dir, 43, 34); skull(c, { x: s.x, y: s.y + 13 * (1 - rise(t, 8)) }, 19 * ease(rise(t - 1, 6)), rise(19 - t, 7) * .92); return;
  }
  if (t < 0) {
    // 毒泡從身上螺旋升起，被吸進毒星
    for (let i = 0; i < 30; i++) { const w = rise(f - 2 - i * .42, 8); if (!w || w >= 1) continue; const n = i * 2.4 + w * 5, s = (1 - w) * 24; gel(c, { x: a.x + (nest.x - a.x) * w + Math.cos(n) * s, y: a.y + 8 + (nest.y - a.y - 8) * w + Math.sin(n) * s * .4 }, 1.6 + i % 4, i % 5 ? TOXIN : TEAL); }
    for (let i = 7; i > 0; i--) if (u > i * .045) gel(c, arcTo(nest, b, u - i * .045, 10), r * (.8 - i * .09), TOXIN);
    gel(c, p, r + Math.sin(f) * .8, TOXIN);
    for (let i = 0; i < 9; i++) gel(c, at(p, i * 1.7 + f * .2, r * .56, r * .5), r * (.08 + i % 3 * .05), i % 3 ? ['#c46bff', '#efc2ff', '#ffffff'] : TEAL);
    skull(c, { x: p.x, y: p.y + 1 }, r * .62, .8 * rise(f - 10, 6)); return;
  }
  if (v.hits) {
    for (let i = -5; i <= 5; i++) if (Math.abs(i) > 1) spout(c, { x: ground.x + i * 9, y: ground.y + 5 }, pulse(t + 1, 4, 14) * (29 - Math.abs(i) * 2), i * .16);
    for (let i = 0; i < 34; i++) { const n = i * 2.4, s = (12 + i % 6 * 10) * Math.sqrt(rise(t, 14)); gel(c, { x: b.x + Math.cos(n) * s, y: b.y - 8 + Math.sin(n) * s * .6 + t * t * .13 }, (1.2 + i % 4) * rise(17 - t, 10), i % 5 ? TOXIN : TEAL); }
    shock(c, b, t, '#e58bff', 74); shock(c, b, t - 3, '#9238e8', 60);
  }
  if (!v.drained) return;
  drainBack(c, b, a, t - 3, 10, 16, (q, i) => { glow(c, q, 11, '#21d8b0', .6); gel(c, q, 2.6 + i % 3 * 1.2, TEAL); });
  glow(c, a, 40, '#21d8b0', .85 * pulse(t - 8, 5, 13)); if (t > 8) healing(c, a, t - 8, '#7dffcf', 27);
};
function spout(c: C, p: P, h: number, lean: number) {
  if (h < 2) return;
  c.save(); c.translate(p.x, p.y); c.rotate(lean);
  for (const [color, w, q] of [[TOXIN[0], 6.6, 1], [TOXIN[1], 5, .95], [TOXIN[2], 1.7, .86]] as const) {
    c.fillStyle = color; c.beginPath(); c.moveTo(-w, 0); c.bezierCurveTo(-w * .5, -h * .4, -w * .7, -h * .8, 0, -h * q); c.bezierCurveTo(w * .7, -h * .75, w * .4, -h * .4, w * (w < 2 ? .1 : 1), 0); c.fill();
  }
  c.restore(); gel(c, { x: p.x + Math.sin(lean) * h, y: p.y - Math.cos(lean) * h }, 3.4, TOXIN);
}
function skull(c: C, p: P, r: number, alpha: number) {
  if (r < 2 || alpha <= 0) return;
  c.save(); c.globalAlpha *= alpha; c.translate(p.x, p.y); c.scale(r, r);
  c.fillStyle = '#4a1a90'; c.beginPath(); c.arc(0, -.14, .96, 0, tau); c.fill(); c.fillRect(-.62, .3, 1.24, .74);
  c.fillStyle = '#f3dcff'; c.beginPath(); c.arc(0, -.16, .84, 0, tau); c.fill(); c.fillRect(-.52, .3, 1.04, .6);
  c.fillStyle = '#b781ee'; c.beginPath(); c.arc(.1, -.02, .74, -.4, 1.5); c.lineTo(.1, .3); c.fill();
  c.fillStyle = '#2a0c5c'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * .36, -.08, .25, .3, s * -.25, 0, tau); c.fill(); }
  facets(c, '#2a0c5c', 0, .18, .13, .42, -.13, .42); for (const x of [-.27, 0, .27]) c.fillRect(x - .035, .56, .07, .34);
  c.fillStyle = '#7dffcf'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * .34, -.06, .1, 0, tau); c.fill(); }
  c.restore();
}

// 絕對零度：巨大雪花在天上成形，落下的雪同時靜止，冰棺從地面合攏。
const zero: Draw = (c, f, v, back, { t, k, a, b, ground, top }) => {
  const grow = ease(rise(f - 3, 15)), close = ease(rise(f - 15, 11)), melt = v.hits || t < 0 ? rise(20 - t, 7) : rise(6 - t, 6);
  const sigil = { x: b.x, y: Math.max(top + 34, b.y - 18) }, tall = Math.min(62, ground.y - top - 5);
  if (back) {
    shade(c, v, '#051540', .82 * k);
    const sky = c.createLinearGradient(0, top, 0, top + 80); sky.addColorStop(0, '#2fb8ff66'); sky.addColorStop(.5, '#58ffd833'); sky.addColorStop(1, '#58ffd800');
    c.save(); c.globalAlpha *= k; c.fillStyle = sky; c.fillRect(v.stage.x, top, v.stage.w, 80); c.restore();
    glow(c, sigil, 82, '#4fc3ff', (.35 + .4 * grow) * k * (t < 0 ? 1 : melt));
    c.save(); c.globalAlpha *= k * (t < 0 ? 1 : melt); snowflake(c, sigil, 57 * grow, Math.min(f, HIT) * .045); c.lineWidth = 1.4; ring(c, sigil, 61 * grow, 1, '#d8fbff'); ring(c, sigil, 66 * grow, 1, '#4fb0ff', f * .03, 5.2); c.restore();
    c.save(); c.globalAlpha *= melt; for (const [i, x] of [-21, -9, 5, 18].entries()) crystal(c, { x: ground.x + x, y: ground.y + 2 }, tall * (i % 3 ? 1 : .74) * close, 9, x * .007); c.restore();
  } else {
    // 命中後雪停在空中：時間被凍住
    const clock = Math.min(f, HIT); if (!v.reduced) for (let i = 0; i < 46; i++) { const x = v.stage.x + (grain(i) * v.stage.w + clock * .8) % v.stage.w, y = top + (grain(i + 71) * 140 + clock * 2.4) % 140; c.save(); c.globalAlpha *= k * .85; if (i % 6 === 0) snowflake(c, { x, y }, 3.4, i); else { c.fillStyle = i % 2 ? '#ffffff' : '#9fe6ff'; c.fillRect(x, y, 1.4, 1.4); } c.restore(); }
    // 自身的冰盾
    if (t >= -4) for (let i = 0; i < 6; i++) { const n = i * tau / 6 + f * .06, p = at(a, n, 30, 24), g = rise(t + 4 - i * .4, 5) * rise(20 - t, 6); crystal(c, { x: p.x, y: p.y + 7 * g }, 15 * g, 4, 0); }
    if (t < -8) for (let i = 0; i < 18; i++) { const u = rise(f - i * .45, 9); if (u && u < 1) { const p = arcTo(a, sigil, u, 18); flash(c, p.x, p.y, 2.6, '#bff5ff'); } }
    c.save(); c.globalAlpha *= melt * .5; for (const [i, x] of [-26, 13, -13, 27].entries()) crystal(c, { x: ground.x + x, y: ground.y + 6 }, tall * (i % 2 ? .45 : .6) * close, 8, x * .01); c.restore();
    c.save(); c.globalAlpha *= melt; for (const x of [-32, -20, 21, 33]) crystal(c, { x: ground.x + x, y: ground.y + 7 }, 19 * close, 4.6, x * .017); c.restore();
  }
  if (t < 0 || !v.hits) return;
  if (back) { burst(c, b, t, '#7fe0ff', 88); return; }
  if (t < 4) { c.save(); c.globalAlpha *= .75 * rise(4 - t, 4); star(c, b, 34 - t * 4, 0, '#aef2ff'); c.restore(); }
  shock(c, b, t, '#d8fbff', 86); shock(c, ground, t - 2, '#7fe0ff', 80, .25);
  if (t > 9) for (let i = 0; i < 24; i++) { const n = i * 2.4, s = 13 + (t - 9) * (2.4 + i % 4); shard(c, { x: b.x + Math.cos(n) * s, y: b.y + Math.sin(n) * s * .7 + (t - 9) ** 2 * .15 }, n + t * .2, (4 + i % 5) * rise(21 - t, 9), 2, i % 3 ? '#9fefff' : '#ffffff'); }
};

// 永劫之火：三根火柱依序升起，合成王冠，化為不滅的金白火環。
const eternal: Draw = (c, f, v, back, { t, k, a, b, ground, top }) => {
  const pillars = [-33, 33, 0], tall = Math.max(40, ground.y - top - 2), fuse = ease(rise(f - 19, 7));
  if (back) {
    shade(c, v, '#2d0510', .78 * k); glow(c, b, 88, t < 0 ? '#ff4a1c' : '#ffb52e', (t < 0 ? .25 + fuse * .45 : rise(20 - t, 16) * .85) * k);
    // 施放者頭上的火冠
    blaze(c, [-2, -1, 0, 1, 2].map(i => ({ p: { x: a.x + i * 8, y: a.y - 9 }, h: (31 - Math.abs(i) * 6) * pulse(f - 1, 8, 28), w: 7, phase: f * .8 + i })), HOLY);
    for (const [i, x] of pillars.entries()) {
      const g = ease(rise(f - 7 - i * 4, 5)) * (v.hits || t < 0 ? rise(16 - t, 8) : rise(6 - t, 6)), px = ground.x + x * (1 - fuse * .62); if (!g) continue;
      ring(c, { x: px, y: ground.y }, 15 * g, .28, '#ffd76a');
      blaze(c, [-1, 1, 0].map(j => ({ p: { x: px + j * 6, y: ground.y }, h: tall * g * (j ? .72 : 1), w: j ? 9 : 13, phase: f * .8 + i * 2 + j })), t < 0 ? undefined : HOLY);
    }
  }
  // 火環繞著對手轉，前後分開畫
  const w = 41 * ease(rise(f - 13, 8)), hold = v.hits || t < 0 ? rise(20 - t, 7) : rise(6 - t, 6); const list = [];
  for (let i = 0; i < 18; i++) { const n = i * tau / 18 + f * .11, s = Math.sin(n); if ((s < 0) === back) list.push({ p: { x: ground.x + Math.cos(n) * w, y: ground.y - 1 + s * w * .27 }, h: (t < 0 ? 13 : 19 + Math.sin(f + i) * 3) * hold * rise(f - 13, 6), w: 5.4, phase: f * .9 + i }); }
  blaze(c, list, t < 0 ? undefined : HOLY);
  if (back) { if (t >= 0 && v.hits) burst(c, b, t, '#ffc94a', 90); return; }
  if (t < -2) for (let i = 0; i < 26; i++) { const u = (f * .06 + i * .17) % 1; c.fillStyle = i % 3 ? '#ff9a3a' : '#ffe9a0'; const s = 2.2 * Math.sin(u * Math.PI) * k; c.fillRect(ground.x + (grain(i) - .5) * 112, ground.y - u * 74, s, s); }
  if (t < 0 || !v.hits) return;
  // 烙在對手頭上的永燃印記
  const mark = above(b, top, v.dir, 35, 28), g = ease(rise(t - 2, 5)) * rise(20 - t, 6);
  c.save(); c.globalAlpha *= g; glow(c, mark, 29, '#ffc94a', .7); ring(c, mark, 13 * g, 1, '#ffe078', f * .15, 5.4); ring(c, mark, 16 * g, 1, '#ffffff', -f * .1, 4.4);
  blaze(c, [-1, 1, 0].map(i => ({ p: { x: mark.x + i * 5, y: mark.y + 8 }, h: (i ? 12 : 19) * g, w: 5, phase: f + i })), HOLY); c.restore();
  if (t < 3) star(c, b, 25 - t * 5, .4, '#ffe078'); shock(c, b, t, '#ffe078', 84); shock(c, b, t - 3, '#ff7a2a', 70);
  for (let i = 0; i < 34; i++) { const n = i * 2.4, s = 12 + Math.sqrt(t) * (11 + i % 5 * 4); shard(c, { x: b.x + Math.cos(n) * s, y: b.y + Math.sin(n) * s * .7 - t * .8 }, n, (4 + i % 6) * rise(18 - t, 13), 1.7, i % 3 ? '#ffc94a' : '#fffef0'); }
};

// 終焉病毒：網格空間張開，病毒體侵入，警告視窗接連彈出。
const virusEnd: Draw = (c, f, v, back, { t, k, a, b, top }) => {
  const { x, w } = v.stage, u = ease(rise(f - 9, 15)), home = { x: a.x, y: Math.max(top + 21, a.y - 39) }, p = arcTo(home, b, u, 12), r = 4 + rise(f - 2, 10) * 10;
  if (back) {
    shade(c, v, '#03121f', .86 * k); c.save(); c.globalAlpha *= .62 * k; c.strokeStyle = t < 0 ? '#1fb8a4' : '#d6347f'; c.lineWidth = .9; const h0 = top + 71;
    c.beginPath(); for (let i = -10; i <= 10; i++) { c.moveTo(x + w / 2 + i * 9, h0); c.lineTo(x + w / 2 + i * 52, top + 146); }
    for (let i = 0; i < 8; i++) { const q = ((i + f * .1) % 8) / 8, y = h0 + q * q * 76; c.moveTo(x, y); c.lineTo(x + w, y); } c.stroke(); c.restore();
    if (!v.reduced) for (let i = 0; i < w / 12; i++) for (let j = 0; j < 3; j++) { c.save(); c.globalAlpha *= (.16 + j * .16) * k; glyph(c, x + i * 12, top + (grain(i) * 90 + f * (2 + i % 3) + j * 9) % 78 - 8, i * 9 + j + Math.floor(f / 3), 1.2, t >= 0 ? '#ff6aa9' : '#35d8be'); c.restore(); }
    glow(c, t < 0 ? p : b, 66, t < 0 ? '#22d8c0' : '#ff3d8a', .7 * k); if (t >= 0 && v.hits) burst(c, b, t, '#ff4fa8', 82); return;
  }
  if (t < 0) { for (let i = 1; i < 6; i++) if (u > i * .06) { c.save(); c.globalAlpha *= .5 - i * .08; virion(c, arcTo(home, b, u - i * .06, 12), r * .82, f * .1 - i * .2, i % 2 ? '#35c8ff' : '#ff4fa8'); c.restore(); } virion(c, p, r, f * .13, '#32ffcc'); return; }
  if (!v.hits) return;
  tear(c, b, f, rise(18 - t, 9), 70); shock(c, b, t, '#ff4fa8', 78); shock(c, b, t - 3, '#32ffcc', 66);
  // 感染後分裂的病毒圍著目標
  for (let i = 0; i < 6; i++) { const n = i * tau / 6 + f * .13, g = ease(rise(t - 1 - i * .4, 5)) * rise(20 - t, 6); virion(c, at(b, n, 40 * g, 27 * g), 6.4 * g, -f * .15 + i, i % 2 ? '#ff4fa8' : '#32ffcc'); }
  for (const [i, [dx, dy, s]] of ([[-46, -23, 1], [27, -31, .86], [-39, 17, .8], [36, 14, .94]] as const).entries()) { const g = ease(rise(t - 1 - i * 1.6, 2.4)) * rise(20 - t, 5); alertBox(c, { x: b.x + dx, y: Math.max(top + 12, b.y + dy) }, s, g, f + i); }
};
function virion(c: C, p: P, r: number, spin: number, color: string) {
  if (r < 1.5) return;
  c.save(); c.translate(p.x, p.y); c.rotate(spin);
  for (let i = 0; i < 10; i++) { c.save(); c.rotate(i * tau / 10); c.fillStyle = '#0c4a58'; c.fillRect(0, -r * .1, r * 1.35, r * .2); c.fillStyle = i % 2 ? '#ff4fa8' : color; c.fillRect(r * 1.25, -r * .2, r * .36, r * .4); c.restore(); }
  const hex = (n: number, col: string) => facets(c, col, ...Array.from({ length: 6 }, (_, i) => [Math.cos(i * tau / 6) * n, Math.sin(i * tau / 6) * n]).flat());
  hex(r, '#073347'); hex(r * .86, '#127a86'); facets(c, color, -r * .86, 0, -r * .43, -r * .745, r * .43, -r * .745, 0, 0); facets(c, '#e2fff8', -r * .43, -r * .745, r * .43, -r * .745, 0, -r * .25);
  c.fillStyle = '#ff2f6d'; c.fillRect(-r * .44, -r * .06, r * .26, r * .3); c.fillRect(r * .18, -r * .06, r * .26, r * .3); c.restore();
}
function alertBox(c: C, p: P, s: number, g: number, f: number) {
  if (g <= 0) return;
  c.save(); c.translate(p.x, p.y); c.scale(s, s * g); c.fillStyle = '#04101c'; c.fillRect(-18, -12, 36, 24); c.fillStyle = '#ff3d7f'; c.fillRect(-17, -11, 34, 22); c.fillStyle = '#2a0820'; c.fillRect(-15.5, -5, 31, 14.5);
  c.fillStyle = '#ffd3e4'; c.fillRect(-15, -9.5, 12, 2); c.fillRect(11.5, -9.6, 3, 3); facets(c, '#ffd84a', -8, 7.5, 0, -4, 8, 7.5); c.fillStyle = '#2a0820'; c.fillRect(-1, -.6, 2, 4); c.fillRect(-1, 4.6, 2, 1.6);
  glyph(c, 9, -1, Math.floor(f / 2), 1.1, '#32ffcc'); glyph(c, -14, -1, Math.floor(f / 2) + 7, 1.1, '#32ffcc'); c.restore();
}

// 引魂燈：巨大提燈自深海垂下，光照之處魂火離體。
const soulLamp: Draw = (c, f, v, back, { t, k, a, b, ground, top }) => {
  const drop = ease(rise(f - 3, 13)), swing = Math.sin(f * .17) * 3 * rise(f - 12, 6), hang = above(b, top, v.dir, 40, 36), lamp = { x: hang.x + swing, y: top - 22 + drop * (hang.y - top + 22) }, lit = rise(f - 17, 8);
  if (back) {
    shade(c, v, '#020716', .88 * k);
    if (!v.reduced) for (let i = 0; i < 40; i++) { const y = (grain(i) * 146 + f * (.7 + i % 3 * .4)) % 146; c.save(); c.globalAlpha *= (.25 + i % 4 * .13) * k; c.fillStyle = i % 5 ? '#9fc4e8' : '#7affdc'; c.fillRect(v.stage.x + grain(i + 21) * v.stage.w + Math.sin(f * .1 + i) * 3, top + y, 1.2, 1.2); c.restore(); }
    // 燈光錐
    c.save(); c.globalAlpha *= lit * k * .82; const g = c.createLinearGradient(0, lamp.y, 0, ground.y + 5); g.addColorStop(0, '#d8fff2dd'); g.addColorStop(.45, '#4af0c277'); g.addColorStop(1, '#4af0c222');
    c.fillStyle = g; c.beginPath(); c.moveTo(lamp.x - 7, lamp.y + 8); c.lineTo(ground.x - 47, ground.y + 5); c.lineTo(ground.x + 47, ground.y + 5); c.lineTo(lamp.x + 7, lamp.y + 8); c.fill(); c.restore();
    ring(c, ground, 47 * lit, .22, '#7affdc'); ring(c, ground, 34 * lit, .22, '#5a78ff', f * .1, 5); if (t >= 0 && v.hits) burst(c, b, t, '#3af0c4', 72);
    c.save(); c.globalAlpha *= k; c.strokeStyle = '#53669f'; c.lineWidth = 1.6; for (let y = top - 4; y < lamp.y - 17; y += 5) { c.beginPath(); c.ellipse(lamp.x - swing * (1 - (y - top) / 60) * .5, y, y % 2 ? 2 : 1.2, 3, 0, 0, tau); c.stroke(); } lantern(c, lamp, 12.5, .25 + .75 * lit); c.restore(); return;
  }
  if (t < 0 || !v.hits) { for (let i = 0; i < 9; i++) { const u = rise(f - 5 - i, 12); if (u && u < 1) { const p = arcTo(a, lamp, u, 13); glow(c, p, 9, '#3af0c4', .6); flash(c, p.x, p.y, 2.4, '#aaffdf'); } } return; }
  shock(c, b, t, '#aaffdf', 70); if (t < 4) star(c, b, 24 - t * 4, 0, '#8affdf');
  // 魂火先被吸向燈，再回到自己身上
  for (let i = 0; i < 15; i++) {
    const u = rise(t - 1 - i * .5, 13); if (!u || u >= 1) continue;
    const p = u < .45 ? arcTo({ x: b.x + Math.sin(i * 3) * 17, y: b.y + 5 }, { x: lamp.x, y: lamp.y + 9 }, ease(u / .45), i % 2 ? 6 : -6) : arcTo({ x: lamp.x, y: lamp.y + 9 }, a, ease((u - .45) / .55), 15 + i % 3 * 7);
    ghost(c, p, 4.4 + i % 3, f + i);
  }
  glow(c, a, 41, '#3af0c4', .85 * pulse(t - 8, 5, 13)); if (t > 8) healing(c, a, t - 8, '#8affdf', 24);
  const e = { x: b.x, y: b.y + 1 }; c.save(); c.globalAlpha *= pulse(t, 4, 17); eye(c, { x: e.x - 9, y: e.y }, 8, 1 - rise(t - 2, 5) * .97, 0, ['#8affdf', '#1c8f86']); eye(c, { x: e.x + 9, y: e.y }, 8, 1 - rise(t - 2, 5) * .97, 0, ['#8affdf', '#1c8f86']); c.restore();
};
function ghost(c: C, p: P, r: number, f: number) {
  glow(c, p, r * 2.4, '#3af0c4', .6); tongue(c, { x: p.x, y: p.y + r * .7 }, r * 2.7, r * .85, f * .7, ['#17907f', '#7affdc', '#f2fffb']);
  c.fillStyle = '#0a3a44'; c.fillRect(p.x - r * .33, p.y - r * .28, r * .22, r * .34); c.fillRect(p.x + r * .12, p.y - r * .28, r * .22, r * .34);
}

// 萬物復甦：花冠在身後盛開，花毯沿著地面鋪滿整片海域。
const revive: Draw = (c, f, v, back, { t, k, a, feet, top }) => {
  const open = ease(rise(f - 6, 19)), heart = { x: a.x, y: Math.max(top + 41, a.y - 13) }, spread = ease(rise(f - 14, 16));
  if (back) {
    shade(c, v, '#07332e', .62 * k); glow(c, heart, 98, '#a9ff8a', (.35 + .35 * open) * k);
    // 從天而降的光
    c.save(); c.globalAlpha *= .5 * k * rise(f - 8, 8); for (let i = 0; i < 5; i++) { const x = heart.x + (i - 2) * 25 + Math.sin(f * .06 + i) * 4; const g = c.createLinearGradient(0, top, 0, feet.y); g.addColorStop(0, '#f4ffc9cc'); g.addColorStop(1, '#a9ff8a00'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 4, top); c.lineTo(x + 4, top); c.lineTo(x + 13 + (i - 2) * 8, feet.y); c.lineTo(x - 13 + (i - 2) * 8, feet.y); c.fill(); } c.restore();
    c.save(); c.globalAlpha *= rise(47 - f, 10);
    for (let i = 0; i < 9; i++) leaf(c, heart, -Math.PI + (i + .5) * Math.PI / 9 + Math.sin(f * .1 + i) * .03, 61 * ease(rise(f - 4 - Math.abs(i - 4), 11)), i % 2 ? '#3fc765' : '#74e070');
    blossom(c, heart, 49, -.35 + f * .006, open); c.restore();
  }
  // 藤蔓與花沿地面往兩側長
  c.save(); c.globalAlpha *= rise(47 - f, 9);
  if (back) for (const s of [-1, 1]) vine(c, { x: feet.x + s * 9, y: feet.y + 1 }, { x: feet.x + s * 142, y: feet.y - 3 }, spread, 5 * s, 1 + f * .02, 3.2);
  for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, d = 15 + Math.floor(i / 2) * 11.5, y = feet.y + Math.sin(i * 2.1) * 5; if ((Math.sin(i * 2.1) < 0) !== back) continue; const g = ease(rise(f - 15 - d * .1, 6)); if (!g) continue; const p = { x: feet.x + s * d, y }; c.fillStyle = '#1c7a49'; c.fillRect(p.x - .7, p.y - 8 * g, 1.5, 8 * g); blossom(c, { x: p.x, y: p.y - 9 * g }, 5.4 + i % 3, i, g, i % 3 ? '#e0408a' : '#ff9a2e', i % 3 ? '#ffb3d1' : '#ffe9a0'); }
  c.restore(); if (back) return;
  for (let i = 0; i < 30; i++) { const u = (f * .035 + i * .137) % 1, x = v.stage.x + grain(i) * v.stage.w + Math.sin(f * .12 + i) * 8, g = Math.sin(u * Math.PI) * k * rise(f - 10, 8); petal(c, { x, y: top + 132 - u * 118 }, f * .1 + i, (3 + i % 4) * g, 2 * g, i % 3 ? '#ff7fb2' : '#8df06a', '#fff0f6'); }
  if (t < 0) return;
  shock(c, a, t, '#d9ff9a', 88); shock(c, feet, t - 2, '#ffb3d1', 112, .22); healing(c, a, t, '#a8ff9a', 36); healing(c, { x: a.x, y: a.y - 8 }, t + 5, '#ffe27a', 24);
};

// 幻瞳開眼：夜空裂開一道縫，金色豎瞳睜開，三隻幻影依次現身。
const thirdEye: Draw = (c, f, v, back, { t, k, a, feet, top }) => {
  const crack = ease(rise(f - 4, 9)), open = ease(rise(f - 14, 9)) * rise(46 - f, 7), p = above(a, top, -v.dir, 37, 35);
  if (back) {
    shade(c, v, '#0d0326', .86 * k); glow(c, p, 88, open > .3 ? '#d94bff' : '#7a34ff', (.3 + open * .5) * k);
    if (!v.reduced) for (let i = 0; i < 30; i++) { c.save(); c.globalAlpha *= k * (.35 + .5 * Math.abs(Math.sin(f * .12 + i * 2))); flash(c, v.stage.x + grain(i) * v.stage.w, top + grain(i + 50) * 84, 1.3 + i % 3 * .5, i % 4 ? '#b48aff' : '#ffd95a'); c.restore(); }
    // 裂縫向外延伸，碎成鏡片
    c.save(); c.globalAlpha *= rise(46 - f, 8); for (let i = 0; i < 11; i++) { const n = i * tau / 11 + .3; c.save(); c.translate(p.x, p.y); c.rotate(n); const l = (39 + i % 3 * 17) * crack; facets(c, i % 2 ? '#8b3fff' : '#ff6be0', 13, 0, l * .5, 2.6, l * .7, -1.6, l, 0, l * .66, -3.2, l * .45, -.6); c.restore(); }
    for (let i = 0; i < 12; i++) { const n = i * tau / 12 + f * .02, s = 31 + open * (17 + i % 4 * 5), q = at(p, n, s, s * .82), g = crack * (4 + i % 3 * 2.4); c.save(); c.translate(q.x, q.y); c.rotate(n + f * .05); facets(c, '#4a2aa0', -g, 0, -g * .2, -g, g, -g * .3, g * .4, g * .8); facets(c, '#cfe6ff', -g * .75, 0, -g * .1, -g * .8, g * .5, -g * .4, -g * .2, g * .2); facets(c, '#ffd95a', g * .1, g * .5, g * .75, -g * .2, g * .3, 0); c.restore(); }
    for (let i = 0; i < 14; i++) { const n = i * tau / 14; shard(c, at(p, n, 16 + open * 9, 21 + open * 12), n, open * (i % 2 ? 9 : 17), 2.2, i % 2 ? '#ff8ae6' : '#ffd95a'); }
    eye(c, p, 32 * crack, open * .92, Math.sin(f * .2) * .5 * rise(38 - f, 6), ['#ffd95a', '#c23fff'], true); c.restore(); return;
  }
  if (f < 14) rip(c, p, 64 * crack, 5 * crack, down, '#ff6be0', '#ffffff');
  // 三隻幻影從三方現身，各帶一輪彎月
  for (const [i, [dx, dy]] of ([[-35, 3], [35, 0], [0, -29]] as const).entries()) { const g = ease(rise(t + 5 - i * 2.4, 5)) * rise(21 - t, 7); if (!g) continue; const q = { x: a.x + dx * g, y: a.y + dy * g }; c.save(); c.globalAlpha *= .9 * g; glow(c, q, 23, '#b04aff', .7); tongue(c, { x: q.x, y: q.y + 15 }, 36 * g, 12, f * .5 + i, ['#3b1470', '#8b3fff', '#e2b0ff']); for (const s of [-1, 1]) { c.fillStyle = '#ffd95a'; c.fillRect(q.x + s * 3.4 - 1.4, q.y - 1, 2.8, 2.2); } c.restore(); }
  if (t < 0) { for (let i = 0; i < 20; i++) { const u = rise(f - 2 - i * .8, 9); if (u && u < 1) shard(c, mix(at(p, i * 2.4, 72, 50), p, u), i * 2.4 + Math.PI, 8, 1.4, i % 3 ? '#c06bff' : '#ffd95a'); } return; }
  shock(c, p, t, '#ffd95a', 92, .8); shock(c, p, t - 2, '#ff6be0', 78, .8); shock(c, feet, t - 3, '#b04aff', 76, .24);
};

// 雙環共振：金、青兩道巨環套住對手，反向加速到極限後同時放電。
const resonance: Draw = (c, f, v, back, { t, k, a, b, ground, top }) => {
  const fly = ease(rise(f - 5, 11)), p = mix({ x: a.x, y: a.y - 8 }, b, fly), speed = f * .16 + (f / HIT) ** 3 * 5, r = 17 + 25 * ease(rise(f - 2, 15)), snap = t < 0 ? 1 : 1 + ease(rise(t, 12)) * .42, fade = rise(20 - t, 8);
  if (back) {
    shade(c, v, '#0a0a2c', .82 * k); glow(c, p, 84, '#ffb52e', (.25 + .45 * rise(f, 24)) * fade * k);
    for (const [w, col, dir] of [[52, '#ffd84a', 1], [39, '#7ff3ff', -1]] as const) { const g = ease(rise(f - 13, 9)) * fade; c.save(); c.lineWidth = 2; ring(c, ground, w * g, .25, col); for (let i = 0; i < 10; i++) { const q = at(ground, i * tau / 10 + speed * .3 * dir, w * g, w * .25 * g); flash(c, q.x, q.y, 3 * g, col); } c.restore(); }
    if (t >= 0 && v.hits) burst(c, b, t, '#ffd84a', 88);
  }
  c.save(); c.globalAlpha *= fade * rise(f, 5);
  orbit(c, p, r * snap, .3, .62, speed, '#ffd84a', back, 3.6); orbit(c, p, r * snap, .3, -.62, -speed, '#5fe6ff', back, 3.6); c.restore();
  if (back) return;
  const pole = { x: p.x, y: Math.max(top + 13, p.y - r - 9) };
  if (t < 0) {
    star(c, pole, 7 + rise(f - 12, 12) * 4, f * .2); const beat = Math.floor(f);
    if (f > 11) for (let i = 0; i < 2 + rise(f - 11, 14) * 5; i++) arc(c, at(p, i * 1.7 + beat, r, r * .7), at(p, i * 1.7 + beat + 2.7, r, r * .7), beat * 7 + i, .8, i % 2 ? '#ffd84a' : '#7ff3ff'); return;
  }
  if (!v.hits) return;
  if (t < 11) {
    const beat = Math.floor(t); c.save(); c.globalAlpha *= rise(11 - t, 6);
    for (let i = 0; i < 3; i++) arc(c, { x: b.x + (i - 1) * 9, y: top }, { x: b.x + (i - 1) * 6, y: ground.y }, beat * 13 + i * 5, 1.9 - i * .3, i % 2 ? '#7ff3ff' : '#ffd84a');
    for (let i = 0; i < 9; i++) arc(c, b, at(b, i * tau / 9 + beat * .5, 62, 43), i * 7 + beat * 17, 1, i % 2 ? '#ffd84a' : '#7ff3ff'); c.restore();
  }
  if (t < 4) star(c, b, 30 - t * 5, .3); shock(c, b, t, '#fff3a8', 90); shock(c, ground, t - 1, '#7ff3ff', 96, .25); shock(c, b, t - 4, '#ffd84a', 72);
  for (let i = 0; i < 30; i++) { const n = i * 2.4, s = 13 + Math.sqrt(t) * (11 + i % 5 * 4); shard(c, { x: b.x + Math.cos(n) * s, y: b.y + Math.sin(n) * s * .7 + t * t * .07 }, n, (5 + i % 6) * rise(18 - t, 12), 1.8, i % 2 ? '#ffd84a' : '#8ff4ff'); }
};

export const GEL_ULTIMATES: Record<string, UltimateFx> = {
  mi_release: ult(release, ...cast), bing_zero: ult(zero, ...cast), yan_special: ult(eternal, ...cast), xin_special: ult(virusEnd, ...cast),
  you_special: ult(soulLamp, ...cast), ya_special: { ...ult(revive, ...bless), self: true }, huan_special: { ...ult(thirdEye, ...bless), self: true }, hu_special: ult(resonance, ...cast),
};

let spiritImage: HTMLImageElement | undefined;
export function setOriginSpirit(img?: HTMLImageElement){spiritImage=img;}


// 四晶合流 → 神影推進 → 第 26 格命中 → 星雲回流。神影與爆心留在角色後方。
const genesis:Draw=(c,f,v,back,{a,b,t,top})=>{
  const center={x:v.stage.x+v.stage.w/2,y:top+v.stage.h*.46};
  const ids=v.materials?.length===4?v.materials:['mi3','yan3','bing3','huan3'];
  const k=rise(f+1,8)*rise(66-f,15), spin=f*.115;
  const p=mix(center,b,rise(f-17,9)**2);
  const focus=rise(f-9,13);
  c.globalAlpha*=k;
  if(back){
    shade(c,v,'#090420',.87);
    glow(c,p,88,'#833aff',.83);
    for(let j=0;j<(v.reduced?24:84);j++){
      const q=at(center,j*2.4+f*.017,(j*33)%159,(j*28)%82);
      c.fillStyle=j%3?'#ad8ee7':'#ffeeb2';c.fillRect(Math.round(q.x),Math.round(q.y),1,1);
    }
    const spirit=spiritImage;
    if(spirit&&f<36){
      const size=Math.min(v.stage.h*1.13,168)*(.72+.28*ease(rise(f,16)));
      c.save();c.globalAlpha*=rise(36-f,10);
      c.translate(center.x,center.y);c.scale(size/128,size/128);
      c.drawImage(spirit,0,0,128,128,-64,-52,128,128);
      for(const d of [-1,1])for(const h of [-1,1]){
        const reach=focus*(1-rise(t,8));
        c.drawImage(spirit,d<0?2:99,h<0?30:60,27,35,d*(68-46*reach)-15,h*(29-16*reach)+1,31,40);
      }
      c.restore();
    }
  }
  if(t<0){
    const r=48*rise(-t,11);
    for(let j=0;j<4;j++){
      const u=spin+j*tau/4+focus*1.7,q=mix(a,at(p,u,r,r*.63),ease(rise(f,12)));
      const color=crystals[ids[j]].color;
      orbit(c,p,10+r,.31,j*.77+spin*.3,u,color,back,1);
      if(!back)prism(c,q.x,q.y,ids[j],u,1.22*rise(-t,5),true);
    }
    if(!back){
      c.fillStyle='#090319';c.beginPath();c.arc(p.x,p.y,13*rise(f,9),0,tau);c.fill();
      star(c,p,5+focus*10,spin);
    }
    return;
  }
  if(v.hits && t<24){
    if(back){
      star(c,b,64*rise(15-t,14),.38,'#ffdd85');
      for(let j=0;j<32;j++){
        const u=j*2.4;
        shard(c,at(b,u,15+Math.sqrt(t)*(9+j%23)),u,32*rise(24-t,17),2,crystals[ids[j%4]].color);
      }
    }else if(!v.reduced){
      for(let j=0;j<4;j++)shock(c,b,t-j*2,crystals[ids[j]].color,96+j*13,.33+j*.19);
    }
  }
  if(t<8)return;
  const home=ease(rise(t-8,26));
  for(let j=0;j<4;j++){
    const id=ids[j], color=crystals[id].color, u=j*tau/4+spin;
    const q=mix(at(center,u,96,54),at(a,u,32,21),home);
    if(!back)prism(c,q.x,q.y,id,u,rise(t-8,6),true);
    if(!v.reduced)for(let i=0;i<8;i++){
      if((i%2===0)!==back)continue;
      const angle=u+i*.14;
      const pos=mix(at(center,angle,99-i*3,56-i),at(a,angle,34,17),ease(rise(t-8-i,25)));
      star(c,pos,(4-i*.35)*rise(t-8,5),angle,color);
    }
  }
  if(t>=24)orbit(c,a,34,.48,-.28,spin,'#ffdd94',back,rise(t-24,6)*1.6);
};
GEL_ULTIMATES.ult_origin={...ult(genesis,[7,-3,0,.82],[17,-1,13,1.12],[23,1,12,1],[26,11,0,.79],[32,4,3,1.09],[44,0,0,1]),frames:66};
