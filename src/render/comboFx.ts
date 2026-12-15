import { dragonMark } from './dragonStorm';
import type { Cue } from '../game/combo';
import type { Rect } from './vfx';

const colors: Record<Cue, [string, string]> = {
  spark: ['#7f77ff', '#ffe170'], bolt: ['#7361ed', '#ffdd56'], drop: ['#ad6257', '#ffc37b'],
  tide: ['#3589eb', '#6bfff6'], bloom: ['#3dc793', '#ffe89f'], heat: ['#fb4940', '#ffd55b'],
  guard: ['#2f85eb', '#acfaff'], burst: ['#ed785b', '#ffda83'], charge: ['#ba63ff', '#ffde8c'],
};

// 用攻擊本身的命中格定位，像素碎片只在角色輪廓外展開。
export function drawCombo(ctx: CanvasRenderingContext2D, cue: Cue, a: Rect, b: Rect,
  frame: number, impact: number, reduced: boolean, sprite?: string) {
  const [dark, light] = colors[cue];
  const q = frame - impact;
  if (q > 6) return;
  if (!reduced && sprite === 'sky_thunder_dragon' && (cue === 'spark' || cue === 'bolt')) {
    dragonMark(ctx, { x: b.x + b.w / 2, y: b.y + (b.h ?? b.w) / 2 }, q, cue === 'bolt');
    return;
  }
  const self = cue === 'guard', r = self || q < -1 ? a : b;
  const x = r.x + r.w / 2, y = r.y + (r.h ?? r.w) / 2;
  const box = (px: number, py: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color; ctx.fillRect(Math.round(px), Math.round(py), w, h);
  };
  ctx.save();
  ctx.globalAlpha *= Math.min(1, (6 - q) / 3, (frame + 1) / 3);
  if (reduced) {
    if (q >= 0) for (const dir of [-1, 1]) box(x + dir * r.w * .43, y - 2, 2, 5, light);
    ctx.restore(); return;
  }
  if ((cue === 'bolt' || cue === 'spark') && q >= -2 && q < 2) {
    for (const dir of [-1, 1]) {
      const start = b.x + b.w / 2, end = b.y + (b.h ?? b.w) * .52;
      for (let i = 0; i < 22; i++) {
        const dx = dir * (22 - i + (i % 6) * 1.8);
        const dy = end - (22 - i) * (cue === 'bolt' ? 4 : 2);
        if (i > 0 && i % 6 === 0) {
          const corner = start + dx + (dir === -1 ? -10 : 0);
          box(corner, dy - 1, 11, 4, dark);
          box(corner, dy, 11, 2, light);
          box(corner, dy + 1, 10, 1, '#fffde0');
        }
        box(start + dx - 2, dy, 5, 5, dark);
        box(start + dx - 1, dy, 3, 4, light);
        box(start + dx, dy, 1, 4, '#fffde0');
      }
    }
  }
  const k = Math.max(0, q);
  const count = cue === 'bolt' || cue === 'heat' ? 22 : 14;
  for (let i = 0; i < count; i++) {
    const angle = i * Math.PI * 2 / count + frame * (cue === 'tide' || cue === 'charge' ? .21 : .055);
    const radius = r.w * .36 + (q < 0 ? -q * 1.6 : k * (2 + i % 4));
    const px = x + Math.cos(angle) * radius;
    let py = y + Math.sin(angle) * radius * (self ? 1 : .66);
    if (cue === 'drop') py = y + r.w * .38 - Math.sin(k * .56) * (i % 5) * 3;
    if (cue === 'heat' || cue === 'bloom') py -= k * 2;
    const size = i % 3 === 0 ? 3 : 2;
    box(px - 1, py, size + 1, size, dark);
    box(px, py - 1, size, cue === 'heat' ? 5 : size, light);
    if (cue === 'bloom') box(px + 2, py - 2, 2, 2, '#fda3ba');
    if (i % 3 === 0) {
      box(px + 1, py - 2, 1, 5, '#fffce2'); box(px - 1, py, 5, 1, '#fffce2');
    }
  }
  ctx.restore();
}
