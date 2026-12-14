// 只在生成快取時處理一次。原畫朝右，翻轉時連同輪廓一起翻轉。
const tailBase: Record<string, number> = { water1: 30, grass1: 27, water3a: 26, water3b: 20, fire1: 17 };
const eye: Record<string, [number, number, number, number]> = {
  water1: [63, 59, 13, 12], fire1: [59, 65, 10, 8], grass1: [62, 56, 14, 12],
};
const swing = [0, -2, -3, 0, 2, 3];

export function finishFrame(ctx: CanvasRenderingContext2D, id: string, frame: number, tint: boolean) {
  const n = ctx.canvas.width;
  const tail = n === 96 && tailBase[id];
  const jelly = n === 96 && (id === 'jelly1' || id === 'jelly2');
  if (tint && !tail && !jelly) return;
  const img = ctx.getImageData(0, 0, n, n);
  const d = img.data;
  const stroke = swing[frame % swing.length];
  // 以尾柄為軸，位移只作用在尾鰭。水母則讓觸鬚的末端比根部慢半拍。
  if (stroke && (tail || jelly)) {
    const pixels = new Uint32Array(d.buffer);
    const src = pixels.slice();
    if (tail) {
      for (let x = 0; x < tail; x++) {
        const dy = Math.round(stroke * (1 - x / tail));
        for (let y = 0; y < n; y++) pixels[y * n + x] = src[(y - dy) * n + x] ?? 0;
      }
    } else {
      for (let y = 60; y < n; y++) {
        const dx = Math.round(stroke * (y - 60) / 34);
        for (let x = 0; x < n; x++) pixels[y * n + x] = src[y * n + x - dx] ?? 0;
      }
    }
  }
  if (!tint) {
    // 保留深色描邊和白色亮點，只打亮輪廓內側迎光面，底部以偏藍環境光收邊。
    const reach = Math.ceil(n / 32) * n * 4;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 240 || d[i] + d[i+1] + d[i+2] < 165) continue;
      if (!d[i - reach + 3]) {
        d[i] += (255 - d[i]) * .19;
        d[i + 1] += (250 - d[i + 1]) * .17;
        d[i + 2] += (255 - d[i + 2]) * .12;
      } else if (!d[i + reach + 3]) {
        d[i] *= .9;
        d[i + 1] *= .96;
        d[i + 2] += (255 - d[i + 2]) * .09;
      }
    }
    if (frame === 4 && eye[id] && n === 96) {
      const [left, top, w, h] = eye[id];
      for (let y = 0; y < h; y++) {
        const line = (top + y) * n + left;
        const color = d.slice((line - 2) * 4, (line - 1) * 4);
        for (let x = 0; x < w; x++) {
          const lid = Math.floor(h * .56 - 3 * ((x - w / 2) / (w / 2)) ** 2);
          d.set(y === lid || y === lid + 1 ? [22, 22, 47, 255] : color, (line + x) * 4);
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}
