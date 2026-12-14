// 進化演出：閃爍 → 光柱 → 像素碎裂 → 重組 → 光環。華麗但元素不多。
import { fx } from './fx';
import { FORMS, recolorOf } from '../data/creatures';
import { drawSprite, PAL, spritePixels, spriteSize } from './pixel';

export const EVO_W = 96;
const off = (id: string) => { const n = spriteSize(id); return { x: (EVO_W - n) / 2, y: EVO_W - n - 18 }; };
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** 進化開始前的靜止畫面：背景格線加上原本的樣子 */
export function drawEvolutionStill(canvas: HTMLCanvasElement, from: string, mutant?: boolean) {
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(canvas.width / EVO_W, 0, 0, canvas.width / EVO_W, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#05081a'; ctx.fillRect(0, 0, EVO_W, EVO_W);
  ctx.fillStyle = '#0f1a3c';
  for (let i = 0; i < EVO_W; i += 8) { ctx.fillRect(i, 0, 1, EVO_W); ctx.fillRect(0, i, EVO_W, 1); }
  const ff = FORMS[from], o = off(ff.sprite);
  drawSprite(ctx, ff.sprite, PAL[ff.pal], o.x, o.y, { recolor: recolorOf(from, mutant) });
}

export function playEvolution(canvas: HTMLCanvasElement, from: string, to: string, onDone: () => void, onPhase?: (p: 'start' | 'reveal') => void, mutant?: boolean) {
  const ctx = canvas.getContext('2d')!;
  // 畫布是 EVO_W 的 2 倍解析度，進化後的高解析角色才不會糊掉
  ctx.setTransform(canvas.width / EVO_W, 0, 0, canvas.width / EVO_W, 0, 0); ctx.imageSmoothingEnabled = false;
  const ff = FORMS[from], ft = FORMS[to];
  const oa = off(ff.sprite), ob = off(ft.sprite);
  const A = spritePixels(ff.sprite, PAL[ff.pal], recolorOf(from, mutant)), B = spritePixels(ft.sprite, PAL[ft.pal], recolorOf(to, mutant));
  const scat = A.map((p) => {
    const ang = Math.random() * Math.PI * 2, sp = 14 + Math.random() * 30;
    return { x: p.x + oa.x, y: p.y + oa.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 14 };
  });
  const reduce = fx.reduce || !A.length || !B.length;
  const T = reduce ? { fl: 0.4, sc: 0.8, as: 1.2, end: 1.6 } : { fl: 1.2, sc: 2.0, as: 3.1, end: 3.8 };
  let raf = 0, done = false, revealed = false;
  const t0 = performance.now();
  onPhase?.('start');

  const bg = () => {
    ctx.fillStyle = '#05081a'; ctx.fillRect(0, 0, EVO_W, EVO_W);
    ctx.fillStyle = '#0f1a3c';
    for (let i = 0; i < EVO_W; i += 8) { ctx.fillRect(i, 0, 1, EVO_W); ctx.fillRect(0, i, EVO_W, 1); }
  };
  const pillar = (a: number, w: number) => {
    if (a <= 0) return;
    ctx.globalAlpha = a * 0.35; ctx.fillStyle = '#5ff1e0'; ctx.fillRect(EVO_W / 2 - w, 0, w * 2, EVO_W);
    ctx.globalAlpha = a * 0.7; ctx.fillStyle = '#e8fffb'; ctx.fillRect(EVO_W / 2 - Math.max(1, w / 3), 0, Math.max(2, (w / 3) * 2), EVO_W);
    ctx.globalAlpha = 1;
  };
  const stream = (k: number) => {
    ctx.fillStyle = '#5ff1e0';
    for (let i = 0; i < 6; i++) {
      const x = 10 + i * 15 + (i % 2) * 4, y = EVO_W - ((k * 70 + i * 23) % (EVO_W + 10));
      ctx.globalAlpha = 0.35; ctx.fillRect(x, Math.round(y), 1, 5); ctx.fillRect(x, Math.round(y) + 7, 1, 2);
    }
    ctx.globalAlpha = 1;
  };

  const frame = (now: number) => {
    if (done) return;
    const t = (now - t0) / 1000;
    bg();
    if (reduce && t < T.end) {
      const k = ease(Math.max(0, Math.min(1, (t - T.fl) / (T.as - T.fl))));
      drawSprite(ctx, ff.sprite, PAL[ff.pal], oa.x, oa.y, { alpha: 1 - k, recolor: recolorOf(from, mutant) });
      drawSprite(ctx, ft.sprite, PAL[ft.pal], ob.x, ob.y, { alpha: k, recolor: recolorOf(to, mutant) });
      if (k === 1 && !revealed) { revealed = true; onPhase?.('reveal'); }
    } else if (t < T.fl) {
      const k = t / T.fl;
      pillar(k, 2 + k * 10);
      drawSprite(ctx, ff.sprite, PAL[ff.pal], oa.x, oa.y, { recolor: recolorOf(from, mutant) });
      drawSprite(ctx, ff.sprite, PAL[ff.pal], oa.x, oa.y, { tint: '#ecffff', alpha: k ** 2 });
      // 逐圈向心匯聚，沿著舊形態的外緣收束。
      for (let i = 0; i < 22; i++) {
        const a = i * Math.PI / 11 + k * 1.6;
        const r = 48 - k * (i % 2 ? 27 : 18);
        ctx.fillStyle = i % 2 ? '#82f0ff' : '#ffdc83';
        ctx.fillRect(Math.round(48 + Math.cos(a) * r), Math.round(48 + Math.sin(a) * r * .83), 1, 2);
      }
    } else if (t < T.sc) {
      const k = t - T.fl;
      const dissolve = k / (T.sc - T.fl);
      pillar(1, 12); stream(k);
      drawSprite(ctx, ff.sprite, PAL[ff.pal], oa.x, oa.y, { tint: '#c0fff4', alpha: .65 * (1 - dissolve) });
      const spread = k * (1 - ease(dissolve));
      const converge = ease(dissolve);
      for (const [i, p] of scat.entries()) {
        ctx.fillStyle = i % 3 ? '#5ff1e0' : '#ffffff';
        ctx.fillRect(Math.round(p.x + p.vx * spread + (48 - p.x) * converge), Math.round(p.y + p.vy * spread + (48 - p.y) * converge), 1, 1);
      }
    } else if (t < T.as) {
      const k = ease((t - T.sc) / (T.as - T.sc)), kk = T.sc - T.fl;
      pillar(1, 12 - k * 4); stream(kk + (t - T.sc));
      drawSprite(ctx, ft.sprite, PAL[ft.pal], ob.x, ob.y, { alpha: k * .48, tint: '#62fcff' });
      for (const [i, q] of B.entries()) {
        const sx = 48, sy = 48;
        ctx.fillStyle = k > 0.88 ? q.c : i % 3 ? '#5ff1e0' : '#ffffff';
        ctx.fillRect(Math.round(sx + (q.x + ob.x - sx) * k), Math.round(sy + (q.y + ob.y - sy) * k), 1, 1);
      }
    } else if (t < T.end) {
      if (!revealed) { revealed = true; onPhase?.('reveal'); }
      const k = (t - T.as) / (T.end - T.as);
      pillar(1 - k, 8 * (1 - k));
      drawSprite(ctx, ft.sprite, PAL[ft.pal], ob.x, ob.y, { recolor: recolorOf(to, mutant) });
      ctx.globalAlpha = Math.max(0, 0.9 - k * 1.3); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, EVO_W, EVO_W); ctx.globalAlpha = 1;
      const r = Math.round(8 + k * 44);
      ctx.fillStyle = '#ffcf4a';
      for (let a = 0; a < 90; a++) { const an = (a / 90) * Math.PI * 2; ctx.fillRect(Math.round(EVO_W / 2 + Math.cos(an) * r), Math.round(ob.y + 26 + Math.sin(an) * r * 0.75), 1, 1); }
    } else {
      done = true;
      drawSprite(ctx, ft.sprite, PAL[ft.pal], ob.x, ob.y, { recolor: recolorOf(to, mutant) });
      if (!revealed) onPhase?.('reveal');
      onDone();
      return;
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => { done = true; cancelAnimationFrame(raf); };
}
