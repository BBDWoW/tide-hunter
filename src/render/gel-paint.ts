// 史萊姆八族共用的畫筆：黏液、火舌、雪花、亂碼、花朵、鐮刃。座標以世界像素為準。
import { glow } from './dragonStorm';
import { flash, ring } from './fx-details';
import { rise, type UltPoint as P } from './ultimate-fx-shared';
import { facets, grain } from './ultimate-bloom';

export type C = CanvasRenderingContext2D;
export const tau = Math.PI * 2;

export const at = (p: P, a: number, rx: number, ry = rx): P => ({ x: p.x + Math.cos(a) * rx, y: p.y + Math.sin(a) * ry });
/** 拋物線上的一點，h 為正時往上拱 */
export const arcTo = (a: P, b: P, u: number, h: number): P => ({
  x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u - 4 * h * u * (1 - u),
});

function disc(c: C, x: number, y: number, r: number, color: string) {
  if (r <= 0) return;
  c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, tau); c.fill();
}

export type Gel = readonly [edge: string, body: string, light: string];
export const TOXIN: Gel = ['#321768', '#9238e8', '#e58bff'];
export const TEAL: Gel = ['#0a4a5c', '#1fc9a8', '#a4ffdc'];
export const FIRE: Gel = ['#8f1d12', '#ff6a1f', '#ffd76a'];

/** 帶厚度的膠質圓球：深色外緣、下方反光、左上高光 */
export function gel(c: C, p: P, r: number, [edge, body, light]: Gel) {
  if (r < .4) return;
  disc(c, p.x, p.y, r, edge);
  disc(c, p.x, p.y, r * .84, body);
  if (r < 2) return;
  c.save(); c.globalAlpha *= .75;
  c.strokeStyle = light; c.lineWidth = Math.max(.7, r * .17); c.lineCap = 'round';
  c.beginPath(); c.arc(p.x, p.y, r * .6, .35, 1.75); c.stroke();
  c.restore();
  c.save(); c.translate(p.x - r * .34, p.y - r * .4); c.rotate(-.6);
  c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, 0, r * .28, r * .16, 0, 0, tau); c.fill(); c.restore();
}

/** 一條火舌，由外到內三層顏色，尖端隨 phase 擺動 */
export const FLAME = ['#d8321a', '#ff8a24', '#ffe684'] as const;
export const HOLY = ['#ffa726', '#ffe078', '#fffef0'] as const;
export function tongue(c: C, p: P, h: number, w: number, phase: number, colors: readonly string[] = FLAME, angle = 0) {
  if (h >= 1) for (const i of colors.keys()) tongueLayer(c, p, h, w, phase, colors, angle, i);
}
/** 一整片火：先畫完所有外焰再畫內焰，火舌之間不會互相蓋掉亮部 */
export function blaze(c: C, list: readonly { p: P; h: number; w: number; phase: number; angle?: number }[], colors: readonly string[] = FLAME) {
  for (const i of colors.keys()) for (const n of list) if (n.h >= 1) tongueLayer(c, n.p, n.h, n.w, n.phase, colors, n.angle ?? 0, i);
}
function tongueLayer(c: C, p: P, h: number, w: number, phase: number, colors: readonly string[], angle: number, i: number) {
  const k = 1 - i * .29, H = h * k, W = w * k, tip = Math.sin(phase + i * .5) * w * .42;
  c.save(); c.translate(p.x, p.y); c.rotate(angle);
  c.fillStyle = colors[i]; c.beginPath(); c.moveTo(0, 0);
  c.bezierCurveTo(-W * 1.15, -H * .08, -W * .75, -H * .5, tip, -H);
  c.bezierCurveTo(W * .25 + tip * .3, -H * .62, W * 1.25, -H * .3, 0, 0);
  c.fill(); c.restore();
}

/** 六角雪花；squash 小於 1 時平放在地面 */
export function snowflake(c: C, p: P, r: number, spin: number, color = '#9fefff', squash = 1) {
  if (r < 1) return;
  c.save(); c.translate(p.x, p.y); c.scale(1, squash); c.rotate(spin);
  for (let i = 0; i < 6; i++) {
    c.rotate(tau / 6);
    facets(c, color, r * .1, -r * .05, r * .8, -r * .035, r, 0, r * .8, r * .035, r * .1, r * .05);
    for (const [at, len] of [[.42, .3], [.67, .2]]) for (const s of [-1, 1])
      facets(c, s < 0 ? '#ffffff' : color, r * at, 0, r * (at + len * .7), s * r * len, r * (at + len * .78), s * r * (len - .07), r * (at + .1), 0);
  }
  c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(.8, r * .035);
  c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(Math.cos(i * tau / 6) * r * .24, Math.sin(i * tau / 6) * r * .24); c.stroke();
  c.restore();
}

/** 一根有稜面的冰晶，底部在 p */
export function crystal(c: C, p: P, h: number, w: number, angle: number, clear = 1) {
  if (h < 1) return;
  c.save(); c.translate(p.x, p.y); c.rotate(angle); c.globalAlpha *= clear;
  facets(c, '#2a6fc4', -w, 0, -w * .92, -h * .62, 0, -h, w * .92, -h * .55, w, 0);
  facets(c, '#7ad9ff', -w, 0, -w * .92, -h * .62, 0, -h, 0, 0);
  facets(c, '#e9fdff', -w * .52, 0, -w * .5, -h * .58, 0, -h, -w * .12, -h * .3);
  c.restore();
}

/** 冰槍：尖端在 p，順著 angle 射出 */
export function lance(c: C, p: P, angle: number, len: number, w: number) {
  c.save(); c.translate(p.x, p.y); c.rotate(angle);
  facets(c, '#1f5fae', 0, 0, -len * .3, w, -len * .82, w * .45, -len, 0, -len * .8, -w * .4, -len * .3, -w);
  facets(c, '#69cfff', 0, 0, -len * .3, -w, -len * .8, -w * .4, -len, 0);
  facets(c, '#f2ffff', 0, 0, -len * .3, -w * .62, -len * .66, -w * .12, -len * .3, 0);
  for (const s of [-1, 1]) facets(c, s < 0 ? '#b8f3ff' : '#3e92e0', -len * .42, s * w * .8, -len * .74, s * w * 2.1, -len * .62, s * w * .5);
  c.restore();
}

/** 3×5 的亂碼字形，每隔幾格換一個字 */
export function glyph(c: C, x: number, y: number, seed: number, size: number, color: string) {
  c.fillStyle = color;
  for (let i = 0; i < 15; i++) if (grain(seed * 17 + i * 3) > .44) c.fillRect(x + i % 3 * size, y + Math.floor(i / 3) * size, size, size);
}

/** 等角方塊 */
export function cube(c: C, p: P, r: number, spin: number, top: string, left: string, right: string) {
  if (r < .5) return;
  c.save(); c.translate(p.x, p.y); c.rotate(spin);
  const w = r * .87, h = r * .5;
  facets(c, top, 0, -r, w, -h, 0, 0, -w, -h);
  facets(c, left, -w, -h, 0, 0, 0, r, -w, h);
  facets(c, right, w, -h, 0, 0, 0, r, w, h);
  c.restore();
}

/** 命中時的切片錯位，左右各一種顏色 */
export function tear(c: C, p: P, f: number, k: number, width = 44) {
  c.save(); c.globalAlpha *= k;
  for (let i = 0; i < 12; i++) {
    const s = grain(i * 7 + Math.floor(f) * 3), y = p.y - 24 + i * 4;
    c.fillStyle = i % 2 ? '#ff3d9a' : '#2ff5ff';
    c.fillRect(p.x - width / 2 + (s - .5) * 26, y, width * (.25 + s * .6), 1 + i % 3 * .7);
  }
  c.restore();
}

/** 多層花瓣的正面花朵，open 是綻放程度 */
export function blossom(c: C, p: P, r: number, spin: number, open: number, outer = '#e0408a', inner = '#ffb3d1') {
  if (r * open < 1) return;
  for (const [layer, n] of [[0, 8], [1, 7], [2, 5]]) {
    const size = r * open * (1 - layer * .27);
    for (let i = 0; i < n; i++) {
      c.save(); c.translate(p.x, p.y); c.rotate(spin + i * tau / n + layer * .4); c.scale(size, size);
      c.fillStyle = layer === 0 ? '#8f1f63' : layer === 1 ? outer : '#ff7fb2';
      c.beginPath(); c.moveTo(.08, 0); c.bezierCurveTo(.25, -.42, .8, -.42, 1, -.04); c.bezierCurveTo(.86, .36, .3, .36, .08, 0); c.fill();
      c.fillStyle = layer === 0 ? outer : inner;
      c.beginPath(); c.moveTo(.12, 0); c.bezierCurveTo(.3, -.34, .74, -.34, .92, -.05); c.bezierCurveTo(.7, .04, .36, .06, .12, 0); c.fill();
      c.restore();
    }
  }
  disc(c, p.x, p.y, r * open * .2, '#d88a1a'); disc(c, p.x, p.y - r * .02, r * open * .15, '#ffe680');
}

/** 帶刺的藤蔓。u 為伸展長度，wave 為左右擺幅 */
export function vine(c: C, a: P, b: P, u: number, wave: number, phase: number, thick = 3, thorns = false) {
  if (u <= 0) return;
  const n = 26, len = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len;
  const pt = (k: number): P => { const w = Math.sin(k * 7 + phase) * wave * Math.sin(k * Math.PI); return { x: a.x + (b.x - a.x) * k + nx * w, y: a.y + (b.y - a.y) * k + ny * w }; };
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [color, w, dy] of [['#0f4a3a', thick + 1.4, 0], ['#2fa85a', thick, 0], ['#a9f06c', thick * .32, -thick * .22]] as const) {
    c.strokeStyle = color; c.lineWidth = w; c.beginPath();
    for (let i = 0; i <= n * u; i++) { const p = pt(i / n); c.lineTo(p.x, p.y + dy); }
    c.stroke();
  }
  for (let i = 2; i < n * u; i += 3) {
    const p = pt(i / n), s = i % 2 ? 1 : -1;
    if (thorns) facets(c, i % 4 ? '#ffd9a0' : '#fff3d6', p.x - 1.6, p.y, p.x + 1.6, p.y, p.x + nx * s * (thick + 4) + .8, p.y + ny * s * (thick + 4));
    else leaf(c, p, Math.atan2(ny * s, nx * s) + .5 * s, 4.5 + i % 4, i % 2 ? '#3fc765' : '#74e070');
  }
}

export function leaf(c: C, p: P, angle: number, size: number, color: string) {
  c.save(); c.translate(p.x, p.y); c.rotate(angle); c.scale(size, size);
  c.fillStyle = '#14603f'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(.5, -.62, 1.08, 0); c.quadraticCurveTo(.5, .62, 0, 0); c.fill();
  c.fillStyle = color; c.beginPath(); c.moveTo(.06, -.02); c.quadraticCurveTo(.5, -.5, 1, 0); c.quadraticCurveTo(.5, .1, .06, -.02); c.fill();
  c.restore();
}

/** 鐮刀狀的彎刃 */
export function crescent(c: C, p: P, r: number, angle: number, thick: number, colors: readonly [string, string, string]) {
  if (r < 1) return;
  c.save(); c.translate(p.x, p.y); c.rotate(angle);
  for (const [i, color] of colors.entries()) {
    const k = thick * (1 - i * .34);
    c.fillStyle = color; c.beginPath();
    c.arc(0, 0, r, -1.32, 1.32); c.quadraticCurveTo(r * (1 - k * 1.9), 0, r * Math.cos(1.32), -r * Math.sin(1.32)); c.fill();
  }
  c.restore();
}

/** 撕裂空間的爪痕：中間寬、兩端尖 */
export function rip(c: C, p: P, len: number, w: number, angle: number, rim: string, core: string) {
  if (len < 1) return;
  c.save(); c.translate(p.x, p.y); c.rotate(angle);
  for (const [color, k] of [[rim, 1], ['#ffd6ff', .62], [core, .42]] as const) {
    c.fillStyle = color; c.beginPath(); c.moveTo(-len / 2, 0);
    c.quadraticCurveTo(-len * .06, -w * k, len / 2, 0); c.quadraticCurveTo(len * .1, w * k, -len / 2, 0); c.fill();
  }
  c.restore();
}

/** 直立或橫放的眼睛，open 為 0 時只剩一條縫 */
export function eye(c: C, p: P, r: number, open: number, look: number, iris: readonly [string, string], upright = false) {
  c.save(); c.translate(p.x, p.y); if (upright) c.rotate(Math.PI / 2);
  const h = Math.max(.5, r * .62 * open);
  const lid = () => { c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -h * 2, r, 0); c.quadraticCurveTo(0, h * 2, -r, 0); };
  lid(); c.fillStyle = '#190733'; c.fill();
  c.save(); c.clip();
  c.translate(look * r * .2, 0); if (upright) c.rotate(-Math.PI / 2);
  disc(c, 0, 0, r * .54, iris[1]); disc(c, 0, 0, r * .44, iris[0]);
  for (let i = 0; i < 18; i++) { const a = i * tau / 18; c.strokeStyle = iris[1]; c.lineWidth = r * .02; c.beginPath(); c.moveTo(Math.cos(a) * r * .2, Math.sin(a) * r * .2); c.lineTo(Math.cos(a) * r * .42, Math.sin(a) * r * .42); c.stroke(); }
  c.fillStyle = '#160429'; c.beginPath(); c.ellipse(0, 0, r * .1, r * .4, 0, 0, tau); c.fill();
  disc(c, -r * .15, -r * .17, r * .08, '#ffffff');
  c.restore();
  lid(); c.strokeStyle = iris[0]; c.lineWidth = Math.max(1, r * .06); c.stroke();
  c.restore();
}

/** 青綠燭火的提燈 */
export function lantern(c: C, p: P, r: number, light: number) {
  glow(c, p, r * 4.2, '#3af0c4', .75 * light);
  c.save(); c.translate(p.x, p.y);
  c.strokeStyle = '#6f86c9'; c.lineWidth = Math.max(1, r * .14);
  c.beginPath(); c.arc(0, -r * 1.35, r * .42, Math.PI, tau); c.stroke();
  facets(c, '#1b2350', -r * .9, -r * .95, 0, -r * 1.5, r * .9, -r * .95);
  facets(c, '#5a6fc0', -r * .9, -r * .95, 0, -r * 1.5, 0, -r * .95);
  c.fillStyle = '#0d3b4a'; c.fillRect(-r * .72, -r * .95, r * 1.44, r * 1.9);
  c.globalAlpha *= .35 + .65 * light;
  c.fillStyle = '#2fe0b8'; c.fillRect(-r * .6, -r * .85, r * 1.2, r * 1.7);
  c.globalAlpha = Math.min(1, c.globalAlpha * 1.4);
  tongue(c, { x: 0, y: r * .7 }, r * 1.4, r * .5, light * 9, ['#aaffdf', '#eafff6', '#ffffff']);
  c.restore();
  c.save(); c.translate(p.x, p.y); c.strokeStyle = '#8fa4e8'; c.lineWidth = Math.max(1, r * .13);
  for (const x of [-.66, 0, .66]) { c.beginPath(); c.moveTo(x * r, -r * .95); c.lineTo(x * r, r * .95); c.stroke(); }
  facets(c, '#1b2350', -r * .9, r * .9, r * .9, r * .9, r * .5, r * 1.3, -r * .5, r * 1.3);
  c.restore();
}

/** 有核心與四芒的星形電球 */
export function star(c: C, p: P, r: number, spin: number, color = '#ffd84a') {
  if (r < 1) return;
  glow(c, p, r * 2.4, color, .5);
  c.save(); c.translate(p.x, p.y); c.rotate(spin);
  for (const [n, k, fill] of [[8, .72, color === '#ffd84a' || color === '#ffb62e' ? '#e08a10' : color], [4, 1.35, color], [4, .8, '#fffef0']] as const) for (let i = 0; i < n; i++) {
    c.save(); c.rotate(i * tau / n + (n === 8 ? .39 : 0)); facets(c, fill, r * k, 0, r * .3, r * .22, 0, 0, r * .3, -r * .22); c.restore();
  }
  c.restore();
  disc(c, p.x, p.y, r * .3, '#ffffff');
}

/** 傾斜的環軌，front 決定畫近側還是遠側 */
export function orbit(c: C, p: P, r: number, ratio: number, tilt: number, spin: number, color: string, back: boolean, thick = 2.4) {
  if (r < 1) return;
  c.save(); c.translate(p.x, p.y); c.rotate(tilt);
  const start = back ? Math.PI : 0;
  c.lineCap = 'butt';
  for (const [w, col, al] of [[thick * 2.6, color, .22], [thick, color, 1], [thick * .36, '#ffffff', .9]] as const) {
    c.save(); c.globalAlpha *= al; c.strokeStyle = col; c.lineWidth = w;
    c.beginPath(); c.ellipse(0, 0, r, r * ratio, 0, start, start + Math.PI); c.stroke(); c.restore();
  }
  for (let i = 0; i < 6; i++) {
    const a = spin + i * tau / 6, s = Math.sin(a);
    if ((s < 0) !== back) continue;
    const q = { x: Math.cos(a) * r, y: s * r * ratio };
    if (i % 3 === 0) { disc(c, q.x, q.y, thick * 1.35, '#7a4b00'); disc(c, q.x, q.y, thick * 1.05, '#fff3a8'); } else flash(c, q.x, q.y, thick * 1.1, color);
  }
  c.restore();
}

/** 命中後往外擴的兩圈衝擊波 */
export function shock(c: C, p: P, age: number, color: string, span = 40, ratio = .62) {
  if (age < 0 || age > 12) return;
  c.save(); c.globalAlpha *= rise(12 - age, 9);
  c.lineWidth = 2; ring(c, p, 6 + span * Math.sqrt(age / 12), ratio, color); ring(c, p, 3 + span * .7 * Math.sqrt(age / 12), ratio, '#ffffff');
  c.restore();
}

/** 回復十字往上飄 */
export function healing(c: C, p: P, age: number, color: string, span = 26) {
  if (age < 0) return;
  for (let i = 0; i < 10; i++) {
    const u = ((age * .06 + i * .37) % 1), x = p.x + Math.sin(i * 3.8) * span, y = p.y + 16 - u * 42, s = Math.sin(u * Math.PI) * (2 + i % 3);
    c.fillStyle = i % 3 ? color : '#ffffff';
    c.fillRect(x - s, y - .8, s * 2, 1.6); c.fillRect(x - .8, y - s, 1.6, s * 2);
  }
}
/** 光點沿著弧線從 b 流回 a */
export function drainBack(c: C, b: P, a: P, age: number, span: number, n: number, draw: (p: P, i: number, u: number) => void) {
  for (let i = 0; i < n; i++) {
    const u = rise(age - i * .55, span);
    if (u <= 0 || u >= 1) continue;
    draw(arcTo(b, a, u * u * (3 - 2 * u), (i % 2 ? 1 : -.6) * (7 + grain(i) * 11)), i, u);
  }
}
