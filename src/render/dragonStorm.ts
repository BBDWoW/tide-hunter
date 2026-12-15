import { mix, rise, shade, strikeFrames, type UltimateFx, type UltPoint, type UltLayer } from './ultimate-fx-shared';
type C = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const rnd = (i: number) => { const n = Math.sin(i * 78.233 + 4.3) * 43758.5453; return n - Math.floor(n); };
const blue = '#468aff', gold = '#ffae2e', ice = '#aafaff';
function glow(c: C, p: UltPoint, r: number, color: string, strength: number) {
  const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(.18, color + 'cb'); g.addColorStop(1, color + '00');
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= strength;
  c.fillStyle = g; c.fillRect(p.x - r, p.y - r, r * 2, r * 2); c.restore();
}
// 固定每段的亂數種子，讓電弧在同一格內保持形狀，側枝逐漸變細。
function arc(c: C, a: UltPoint, b: UltPoint, seed: number, w: number, color: string) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
  if (d < 1) return;
  const n = Math.max(4, Math.ceil(d / 4)), path = new Path2D(), forks = new Path2D();
  path.moveTo(a.x, a.y);
  for (let i = 1; i <= n; i++) {
    const t = i / n, j = (rnd(seed + i) - .5) * Math.min(.22, 12 / d) * Math.sin(t * Math.PI);
    const x = a.x + t * dx - dy * j, y = a.y + t * dy + dx * j;
    path.lineTo(x, y);
    if (i % 4 === 2 && i < n - 1) {
      const side = (rnd(i + seed + 40) > .5 ? 1 : -1) * Math.min(.24, 17 / d);
      forks.moveTo(x, y);
      for (let k = 1; k <= 5; k++) {
        const u = side * k / 5, v = Math.abs(u) * (.5 + rnd(seed + k + i) * .85);
        forks.lineTo(x + dx * v - dy * u, y + dy * v + dx * u);
      }
    }
  }
  c.save(); c.lineJoin = 'bevel';
  const alpha = c.globalAlpha;
  for (const [size, opacity] of [[5, .13], [2.3, .54], [1, 1]]) {
    c.lineWidth = w * size; c.globalAlpha = alpha * opacity; c.strokeStyle = size === 1 ? '#fffef3' : color;
    c.stroke(path); c.lineWidth = w * size * .36; c.stroke(forks);
  }
  c.restore();
}
function seal(c: C, p: UltPoint, r: number, t: number, color: string) {
  c.save(); c.translate(p.x, p.y); c.scale(1, .31); c.rotate(t * .13);
  c.strokeStyle = color; c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, r, 0, tau); c.stroke();
  for (let i = 0; i < 12; i++) {
    c.rotate(tau / 12); c.beginPath(); c.arc(0, 0, r * .84, 0, .38); c.stroke();
    c.fillStyle = i % 3 ? '#fff9bd' : '#ffffff'; c.fillRect(r * .9, -.6, i % 3 ? 2 : 5, 1.2);
  }
  c.restore();
}
function burst(c: C, p: UltPoint, t: number, size: number, color: string) {
  if (t < 0 || t >= 8) return;
  c.save(); c.globalAlpha *= 1 - t / 8;
  glow(c, p, 18 * size, color, .32 / (1 + t));
  for (let i = 0; i < 24; i++) {
    const a = tau * rnd(i + 18), r = (3 + t * 3.3) * size * (.5 + rnd(i));
    const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r * .77 + t * t * .13;
    const len = (1 - t / 8) * size * (2 + 9 * rnd(i + 9));
    c.fillStyle = i % 3 === 0 ? color : '#fff8c1';
    c.beginPath(); c.moveTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    c.lineTo(x - Math.sin(a), y + Math.cos(a)); c.lineTo(x + Math.sin(a), y - Math.cos(a)); c.fill();
    c.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  c.restore();
}
export const thunderBeats = [16, 24, 32] as const;
export const dragonUltimate: UltimateFx['draw'] = (c, layer, f, v) => {
  const { source, target, ground, stage, dir } = v;
  const power = rise(f, 11) * rise(47 - f, 11);
  if (v.reduced) {
    if (layer === 'front' && v.hits) for (const mark of thunderBeats.slice(0, v.hits)) {
      if (f >= mark && f < mark + 4) seal(c, ground, 20 + f - mark, 0, ice);
    }
    return;
  }
  if (layer === 'back') {
    shade(c, v, '#080e39', .66 * power);
    c.save(); c.globalAlpha *= power;
    rain(c, stage, f, dir);
    glow(c, source, 43, blue, .84); glow(c, ground, 47, blue, .72);
    seal(c, ground, 33 * power + 2, f, ice);
    seal(c, ground, 24 * power + 1, -f, '#ffd568');
    if (f > 5 && f < 34) arc(c, source, { x: source.x + dir * 18, y: 4 }, Math.floor(f / 2), .78, blue);
    c.restore();
  }
  for (const [i, mark] of strikeFrames(thunderBeats, v.hits).entries()) {
    const t = f - mark;
    if (t < -6 || t >= 10) continue;
    const x = target.x + dir * [-14, 14, 0][i], top = { x: x + dir * [-27, 23, 0][i], y: 6 };
    const end = { x, y: target.y + 2 }, col = i === 2 ? gold : blue;
    if (layer === 'back') {
      glow(c, top, 33, col, rise(t + 6, 6) * rise(7 - t, 7));
      if (t >= 0 && v.hits) {
        c.save(); c.globalAlpha *= rise(9 - t, 9);
        seal(c, ground, 16 + t * 4, f, col);
        arc(c, end, { x, y: ground.y }, i + f, 1.6, col);
        for (const s of [-1, 1]) arc(c, { x, y: ground.y }, { x: x + s * (23 + 2 * t), y: ground.y + 2 }, s * f, .85, col);
        c.restore();
      }
    } else if (layer === 'front' && t < 5) {
      c.save(); c.globalAlpha *= rise(t + 6, 4) * rise(5 - t, 5);
      glow(c, source, 15, col, .8);
      const tip = mix(top, end, rise(t + 5, 5) ** 2);
      if (t < 0 || v.hits) {
        arc(c, top, tip, mark + Math.floor(t / 2), t < 0 ? .9 : 1.45 + i * .48, col);
        glow(c, tip, 10, col, t < 0 ? .7 : .22);
        if (i === 2 && t >= 0) for (const s of [-1, 1]) arc(c, { x: x + s * 31, y: 4 }, { x: x + s * 19, y: ground.y }, s * f, 1.15, blue);
      }
      c.restore();
    } else if (layer === 'particles' && v.hits) burst(c, end, t, 1 + i * .36, col);
  }
};

// 共用技能保留其他夥伴原本的演出。雷暴雲只改場地，不畫命中。
export function dragonCast(c: C, layer: UltLayer, code: string, age: number, a: UltPoint, b: UltPoint, miss: boolean, stage: UltPoint & { w: number; h: number }) {
  if (layer === 'particles') {
    if (!miss && code !== 'thunderstorm') burst(c, b, age, code === 'zap' ? .67 : 1, ice);
    return;
  }
  if (code === 'thunderstorm') {
    if (layer === 'back') {
      c.globalAlpha *= rise(age + 7, 6) * rise(8 - age, 6);
      rain(c, stage, age + 7, 1);
      for (let i = 0; i < 4; i++) {
        const p = { x: 38 + i * 60, y: 10 + Math.sin(age + i) * 4 };
        glow(c, p, 45, blue, .8);
        arc(c, p, { x: p.x + 49, y: p.y + 7 }, i + age, .95, blue);
      }
    }
    return;
  }
  if (layer === 'back') {
    if (age >= 0 && !miss) glow(c, b, 33, blue, .62 * rise(5 - age, 5));
    return;
  }
  if (age > 4) return;
  c.globalAlpha *= rise(5 - age, 5) * rise(age + 7, 4);
  if (age < 1) glow(c, a, 8 + rise(age + 6, 6) * 7, blue, .85);
  if (code === 'thunder' || code === 'stormfang') {
    const top = { x: b.x + (a.x < b.x ? -18 : 18), y: 0 };
    arc(c, top, mix(top, b, rise(age + 4, 4) ** 2), age, 1.7, blue);
    if (code === 'stormfang' && age >= -3) {
      for (const s of [-1, 1]) for (let j = -1; j <= 1; j++) {
        const x = b.x + 10 * j, y = b.y + s * (22 - Math.abs(j) * 4);
        c.fillStyle = '#bfffff'; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + 3, y);
        c.lineTo(x + 2, y - s * rise(age + 4, 4) * 16); c.fill();
      }
    }
    return;
  }
  const tip = mix(a, b, rise(age + 4, 4) ** 2);
  arc(c, a, tip, age + 19, 1.15, blue);
  if (code === 'conduct') {
    for (const s of [-1, 1]) {
      const mid = mix(a, tip, .56);
      mid.y += s * rise(age + 4, 4) * 11;
      arc(c, a, mid, age + s, .64, ice); arc(c, mid, tip, age + 6 * s, .7, ice);
    }
  }
  glow(c, tip, 9, ice, .58);
}

export function dragonMark(c: C, p: UltPoint, t: number, bolt: boolean) {
  if (t < -3 || t > 6) return;
  c.save(); c.globalAlpha *= rise(t + 3, 3) * rise(6 - t, 4);
  seal(c, { x: p.x, y: p.y + 15 }, 20 + Math.max(t, 0) * 2, t, gold);
  for (const s of [-1, 1]) {
    const a = { x: p.x + s * 23, y: p.y - (bolt ? 65 : 17) };
    const b = { x: p.x + s * 13, y: p.y + 12 };
    arc(c, a, mix(a, b, rise(t + 3, 3)), Math.floor(t) + s, bolt ? 1.3 : .68, gold);
  }
  c.restore();
}

function rain(c: C, stage: UltPoint & { w: number; h: number }, f: number, dir: number) {
  // 雲底分層，遠處雨絲與近處法陣分開。
  for (let i = 0; i < 26; i++) {
    const x = stage.x + (i + .5) * stage.w / 26 + Math.sin(i + f * .08) * 5;
    const y = stage.y + 3 + rnd(i) * 10;
    const g = c.createLinearGradient(x, 0, x, y + 10);
    g.addColorStop(0, '#0d1136'); g.addColorStop(.8, '#283876'); g.addColorStop(1, '#649cef');
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y - 3, Math.max(19, stage.w / 17), 12, 0, 0, tau); c.fill();
  }
  c.strokeStyle = '#99e8ff60'; c.lineWidth = .42; c.beginPath();
  for (let i = 0; i < 85; i++) {
    const x = stage.x + rnd(i) * stage.w, y = (rnd(i + 11) * stage.h + f * (5 + i % 4)) % stage.h;
    c.moveTo(x, y); c.lineTo(x - dir * 2, y + 7);
  }
  c.stroke();
}

// 追擊有獨立傷害事件，沿用戰鬥殘影的 540 毫秒時鐘，約 100 毫秒落雷。
export function dragonFollow(c: C, p: UltPoint, age: number) {
  const t = age * 10 - 1.85;
  const top = { x: p.x + 8, y: 0 };
  const tip = mix(top, p, rise(age, .185) ** 2);
  c.save();
  c.globalAlpha *= rise(4 - t, 4);
  arc(c, top, tip, Math.floor(t), 1.55, gold);
  glow(c, tip, 11, gold, .5);
  c.restore();
  burst(c, p, t, .92, gold);
}
