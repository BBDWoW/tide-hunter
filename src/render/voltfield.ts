import { glow } from './dragonStorm';

type C = CanvasRenderingContext2D;
type P = { x: number; y: number };
const GOLD = '#ffd84a', CYAN = '#7ff3ff', WHITE = '#fffbe8';

/** 鋸齒狀的電弧，每秒換 8 次形狀 */
function arc(c: C, a: P, b: P, seed: number, color: string) {
  const n = Math.max(3, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 5));
  let x = Math.round(a.x), y = Math.round(a.y);
  c.fillStyle = color;
  for (let i = 1; i <= n; i++) {
    const j = i < n ? Math.sin(seed * 12.9 + i * 78.2) * 4 : 0;
    const nx = Math.round(a.x + (b.x - a.x) * i / n + j * .5), ny = Math.round(a.y + (b.y - a.y) * i / n + j);
    const steps = Math.max(1, Math.abs(nx - x), Math.abs(ny - y));
    for (let k = 0; k < steps; k++) c.fillRect(Math.round(x + (nx - x) * k / steps), Math.round(y + (ny - y) * k / steps), 1, 1);
    x = nx; y = ny;
  }
}

function ring(c: C, p: P, rx: number, ry: number, t: number, color: string) {
  c.fillStyle = color;
  for (let i = 0; i < 64; i++) {
    if ((i + Math.floor(t * 14)) % 8 > 4) continue;
    const a = i / 64 * Math.PI * 2;
    c.fillRect(Math.round(p.x + Math.cos(a) * rx), Math.round(p.y + Math.sin(a) * ry), 2, 1);
  }
}

/** 共振電場：對手腳下兩圈反向轉動的環，偶爾竄起電弧 */
export function drawVoltField(c: C, p: P, t: number) {
  c.save();
  glow(c, p, 40, GOLD, .3);
  ring(c, { x: p.x, y: p.y - 5 }, 46, 11, t, GOLD);
  ring(c, { x: p.x, y: p.y - 5 }, 35, 7, -t * 1.3, CYAN);
  const beat = Math.floor(t * 8);
  for (let i = 0; i < 3; i++) {
    if ((beat + i * 3) % 7 > 2) continue;
    const a = (beat * 1.7 + i * 2.1) % (Math.PI * 2), x = p.x + Math.cos(a) * 42, y = p.y - 5 + Math.sin(a) * 10;
    arc(c, { x, y }, { x: x + Math.sin(beat + i) * 9, y: y - 24 - i * 4 }, beat + i, i % 2 ? CYAN : WHITE);
  }
  c.restore();
}

/** 身上累積的電荷：環繞的小電球，兩顆以上會互相放電 */
export function drawCharges(c: C, p: P, n: number, t: number) {
  const at = (i: number) => { const a = t * 2.4 + i * Math.PI; return { x: p.x + Math.cos(a) * 27, y: p.y - 24 + Math.sin(a) * 9 }; };
  c.save();
  if (n > 1) arc(c, at(0), at(1), Math.floor(t * 8), CYAN);
  for (let i = 0; i < n; i++) {
    const q = at(i), x = Math.round(q.x), y = Math.round(q.y);
    c.fillStyle = '#6b4a00'; c.fillRect(x - 3, y - 2, 7, 5); c.fillRect(x - 2, y - 3, 5, 7);
    c.fillStyle = GOLD; c.fillRect(x - 2, y - 1, 5, 3); c.fillRect(x - 1, y - 2, 3, 5);
    c.fillStyle = WHITE; c.fillRect(x - 1, y - 1, 2, 2);
  }
  c.restore();
}
