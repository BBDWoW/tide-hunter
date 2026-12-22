import { drawSprite, spriteRes, type Palette, type Recolor } from './pixel';

// 焰一族頭上與身側的火焰：對手灼傷時換成金白色，身體保持原色。橢圓是每一階的身體範圍（以圖寬為 1），外面的就是火焰。
const BODY: Record<string, [number, number, number, number]> = {
  yan1: [.52, .78, .33, .29], yan2: [.5, .74, .31, .31], yan3: [.51, .77, .33, .3],
};
const cache = new Map<string, HTMLCanvasElement>();

function flame(id: string, f: number, pal: Palette, recolor?: Recolor) {
  const key = `${id}:${f}:${recolor?.mutant ? 1 : 0}`, old = cache.get(key);
  if (old) return old;
  const [cx, cy, rx, ry] = BODY[id], n = spriteRes(id);
  const cv = document.createElement('canvas'); cv.width = cv.height = n;
  const x = cv.getContext('2d', { willReadFrequently: true })!;
  drawSprite(x, id, pal, 0, 0, { f, scale: 1, height: n, width: n, idle: false, recolor });
  const img = x.getImageData(0, 0, n, n), d = img.data;
  let any = false;
  for (let i = 0; i < n * n; i++) {
    const p = i * 4, u = (i % n + .5) / n, v = (Math.floor(i / n) + .5) / n;
    const light = d[p] * .3 + d[p + 1] * .59 + d[p + 2] * .11;
    if (d[p + 3] < 128) { d[p + 3] = 0; continue; }
    any = true;
    // 深色外框和身體保持不變
    if (light < 58 || v > .93 || ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 < 1) { d[p + 3] = 0; continue; }
    const c = light < 105 ? [255, 190, 58] : light < 150 ? [255, 222, 112] : light < 190 ? [255, 243, 190] : [255, 255, 255];
    d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2];
  }
  x.putImageData(img, 0, 0);
  if (any) cache.set(key, cv); // 圖還在下載時先不快取
  return cv;
}

export function drawGoldFlame(c: CanvasRenderingContext2D, id: string, pal: Palette, r: { x: number; y: number; w: number; h?: number }, o: { f: number; flip: boolean; alpha: number; recolor?: Recolor }) {
  if (!BODY[id] || r.w <= 0) return;
  const h = r.h ?? r.w, y = Math.round(r.y * 2) / 2;
  c.save();
  c.imageSmoothingEnabled = false;
  c.globalAlpha *= o.alpha;
  if (o.flip) { c.translate(Math.round(r.x) + r.w, y); c.scale(-1, 1); c.drawImage(flame(id, o.f, pal, o.recolor), 0, 0, r.w, h); }
  else c.drawImage(flame(id, o.f, pal, o.recolor), Math.round(r.x), y, r.w, h);
  c.restore();
}
