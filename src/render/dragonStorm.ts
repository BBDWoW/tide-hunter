import { mix, rise, shade, strikeFrames, type UltimateFx, type UltPoint, type UltLayer } from './ultimate-fx-shared';
type C = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const rnd = (i: number) => { const n = Math.sin(i * 78.233 + 4.3) * 43758.5453; return n - Math.floor(n); };
const blue = '#468aff', gold = '#ffae2e', ice = '#aafaff';
export function glow(c: C, p: UltPoint, r: number, color: string, strength: number) {
  const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(.18, color + 'cb'); g.addColorStop(1, color + '00');
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= strength;
  c.fillStyle = g; c.fillRect(p.x - r, p.y - r, r * 2, r * 2); c.restore();
}
// 固定每段的亂數種子，讓電弧在同一格內保持形狀，側枝逐漸變細。
export function arc(c: C, a: UltPoint, b: UltPoint, seed: number, w: number, color: string) {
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
    const finale = v.hits === 3 ? rise(f - 27, 4) * rise(33 - f, 2) : 0;
    shade(c, v, '#070c2d', .66 * power + .2 * finale);
    c.save(); c.globalAlpha *= power;
    rain(c, stage, f, dir, target.x);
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
      glow(c, top, 29, col, .68 * rise(t + 6, 6) * rise(7 - t, 7));
      if (i === 2 && t >= 0 && t < 6) {
        c.save(); c.globalAlpha *= rise(6 - t, 6);
        const r = 7 + t * 2;
        const beam = c.createLinearGradient(x - r, 0, x + r, 0);
        beam.addColorStop(0, '#ff9f1600'); beam.addColorStop(.34, '#ffad23cf');
        beam.addColorStop(.5, '#ffffda'); beam.addColorStop(.66, '#ffad23cf'); beam.addColorStop(1, '#ff9f1600');
        c.fillStyle = beam; c.fillRect(x - r, top.y, r * 2, ground.y - top.y);
        c.restore();
      }
      if (t >= 0 && v.hits) {
        c.save(); c.globalAlpha *= rise(9 - t, 9);
        detonate(c, ground, t, i);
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

// 雲帶只生成一次。用不同尺度的週期雜訊切出雲緣和受光面，避免重複的橢圓形。
const banks: HTMLCanvasElement[] = [];
export function cloudBank(layer: number) {
  if (banks[layer]) return banks[layer];
  const tile = document.createElement('canvas');
  tile.width = 384; tile.height = 64;
  const ctx = tile.getContext('2d')!;
  const pixels = ctx.createImageData(tile.width, tile.height);
  const field = new Float32Array(64 * 384);
  for (const scale of [64, 32, 16, 8, 4, 2]) {
    const width = tile.width / scale;
    const values = Float32Array.from({ length: width * (64 / scale + 1) },
      (_, i) => rnd(4000 * layer + scale * 61 + i) - .5);
    for (let y = 0; y < 64; y++) {
      const row = Math.floor(y / scale) * width, dy = y % scale / scale;
      for (let x = 0; x < tile.width; x++) {
        const left = Math.floor(x / scale), right = (left + 1) % width, dx = x % scale / scale;
        const top = values[row + left] * (1 - dx) + values[row + right] * dx;
        const bottom = values[row + width + left] * (1 - dx) + values[row + width + right] * dx;
        field[y * 384 + x] += (top * (1 - dy) + bottom * dy) * scale ** .77;
      }
    }
  }
  const palette = [
    [9, 14, 45], [16, 25, 63], [27, 41, 87], [43, 65, 120],
    [61, 96, 163], [99, 147, 214], [154, 214, 255],
  ];
  for (let i = 0; i < field.length; i++) {
    const y = Math.floor(i / 384);
    const depth = 36 - layer * 9 + field[i] * 1.45 - y;
    if (depth < 0) continue;
    const bevel = field[i] - field[i + 384 * 4] || 0;
    const light = 3.8 - layer * .86 + bevel * .42 - depth * .092 + 3 * rise(4 - depth, 4);
    pixels.data.set(palette[Math.min(6, Math.max(0, Math.floor(light)))], i * 4);
    pixels.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  banks[layer] = tile;
  return tile;
}

// 落雷後，衝擊波沿海面展開。亮部放在角色背後，保留受擊輪廓。
function detonate(c: C, p: UltPoint, age: number, index: number) {
  const last = index === 2, size = last ? 1 : .47 + index * .14;
  const progress = 1 - (1 - rise(age, 10)) ** 3;
  const color = last ? gold : ice;
  c.save();
  c.translate(p.x, p.y);
  c.globalAlpha *= (1 - age / 10) * size;
  c.save();
  c.scale(1, .23);
  glow(c, { x: 0, y: 0 }, 92, color, .8);
  const radius = 11 + progress * 83 * size;
  for (let i = 0; i < 2; i++) {
    c.strokeStyle = i ? color : '#fffdf3';
    c.lineWidth = (i ? 1.4 : 4) * (1 - progress * .75);
    c.beginPath(); c.arc(0, 0, radius * (1 - i * .18), 0, tau); c.stroke();
  }
  c.restore();
  for (let i = 0; i < (last ? 46 : 18); i++) {
    const angle = rnd(111 + i) * Math.PI;
    const d = 12 + rnd(193 + i) * 61;
    const dx = Math.cos(angle) * d * size, dy = -Math.sin(angle) * d * size * .75;
    const t = rise(age + 1, 6 + i % 4);
    const x = dx * (t + .26), y = dy * (t + .26) + 19 * t * t;
    const len = (1 - t) ** 2 * .65;
    c.fillStyle = i % 3 === 0 ? color : '#fffcd8';
    c.beginPath(); c.moveTo(x, y - 1); c.lineTo(x + dx * len, y + dy * len);
    c.lineTo(x + 1.6, y + 1); c.fill();
    c.fillRect(Math.round(x), Math.round(y), 1.5, 1);
  }
  c.restore();
}

function rain(c: C, stage: UltPoint & { w: number; h: number }, f: number, dir: number, focus?: number) {
  const pulse = focus === undefined ? .4 : Math.max(0, ...thunderBeats.map(mark => 1 - Math.abs(mark - 1 - f) / 5));
  for (let i = 0; i < 3; i++) {
    const cloud = cloudBank(i);
    const shift = 192 + Math.round(dir * f * [.23, -.46, .9][i] + i * 51) % 192;
    const y = stage.y + Math.round(Math.sin(f * .19 + i) * 1.5);
    for (let x = stage.x - shift; x < stage.x + stage.w; x += 192)
      c.drawImage(cloud, x, y, 192, 32);
    if (i === 1 && pulse > 0) {
      const x = focus ?? stage.x + stage.w / 2;
      c.save(); c.globalAlpha *= pulse;
      glow(c, { x, y: 11 }, 41, f > 26 ? gold : blue, .86);
      for (const side of [-1, 1]) arc(c, { x, y: 11 }, { x: x + side * 52, y: 7 }, side * Math.floor(f / 2), .74, ice);
      c.restore();
    }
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
