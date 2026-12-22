import { glow } from './dragonStorm';
import type { Rect } from './vfx';

type C = CanvasRenderingContext2D;
type P = { x: number; y: number };
const PINK = ['#ff79ad', '#ffa3c6', '#ffd1e0'];

function flower(c: C, x: number, y: number, k: number, i: number) {
  x = Math.round(x); y = Math.round(y);
  const stem = Math.round((5 + i % 3 * 2) * k);
  c.fillStyle = '#1c7a49'; c.fillRect(x, y - stem, 1, stem);
  c.fillStyle = '#55c763'; c.fillRect(x + (i % 2 ? 1 : -2), y - Math.ceil(stem / 2), 2, 1);
  if (k < .6) return;
  const top = y - stem;
  c.fillStyle = PINK[i % 2]; c.fillRect(x - 2, top - 1, 5, 2); c.fillRect(x - 1, top - 2, 3, 4);
  c.fillStyle = '#ffe27a'; c.fillRect(x, top - 1, 1, 2);
}

/** 萬物復甦：施放方腳下開滿花、花瓣與綠光往上飄。k 是展開程度（0–1）。 */
export function drawVerdant(c: C, s: Rect & { h: number }, p: P, t: number, k: number) {
  if (k <= 0) return;
  c.save();
  c.globalAlpha *= k;
  const g = c.createLinearGradient(0, s.y, 0, s.y + s.h);
  g.addColorStop(0, '#5fd98a00'); g.addColorStop(.55, '#6fe08a2e'); g.addColorStop(1, '#1f8f5a66');
  c.fillStyle = g; c.fillRect(s.x, s.y, s.w, s.h);
  glow(c, p, 44, '#a9ff8a', .4);
  for (let i = 0; i < 13; i++) {
    const a = i / 12 * 2 - 1;
    flower(c, p.x + a * 44, p.y + 11 + Math.sin(i * 2.1) * 3 - Math.abs(a) * 4, Math.min(1, Math.max(0, k * 1.8 - Math.abs(a) * .8)), i);
  }
  for (let i = 0; i < 26; i++) {
    const u = (i * .137 + t * (.07 + i % 3 * .02)) % 1;
    const x = s.x + (i * 67 % s.w) + Math.sin(t * 1.3 + i) * 5, y = s.y + s.h * (1 - u);
    c.globalAlpha = k * Math.min(1, u * 6, (1 - u) * 4) * .85;
    if (i % 3) { c.fillStyle = i % 2 ? '#d5ffb0' : '#8df59a'; c.fillRect(Math.round(x), Math.round(y), 1, 1 + i % 2); }
    else { c.fillStyle = PINK[i % 3 + i % 2]; c.fillRect(Math.round(x), Math.round(y), 2, 1); c.fillRect(Math.round(x) + 1, Math.round(y) + 1, 1, 1); }
  }
  c.restore();
}
