import type { FxPoint as P } from './skill-fx-helpers';
type C = CanvasRenderingContext2D;
const tau = Math.PI * 2, white = '#ffffec';
export function ring(c: C, p: P, r: number, ratio: number, color: string, start = 0, span = tau) {
  c.beginPath(); c.ellipse(p.x, p.y, r, r * ratio, 0, start, start + span);
  c.strokeStyle = color; c.lineWidth = 1; c.stroke();
}
export function shard(c: C, p: P, angle: number, len: number, w: number, color: string) {
  c.save(); c.translate(p.x, p.y); c.rotate(angle);
  c.fillStyle = color; c.beginPath(); c.moveTo(-len * .3, 0); c.lineTo(0, -w); c.lineTo(len, 0); c.lineTo(0, w); c.fill();
  c.fillStyle = white; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -w * .74); c.lineTo(len, 0); c.fill(); c.restore();
}
export function flash(c: C, x: number, y: number, r: number, color: string) {
  c.fillStyle = color; c.fillRect(x - r, y - .5, r * 2, 1); c.fillRect(x - .5, y - r, 1, r * 2);
  c.fillStyle = white; c.fillRect(x - 1, y - 1, 2, 2);
}
