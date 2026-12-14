// 只在生成快取時處理一次。原畫朝右，翻轉時連同輪廓一起翻轉。
const tailBase: Record<string, number> = { water1: 30, water2: 30, grass1: 27, grass2: 19, water3a: 26, water3b: 20, fire1: 17 };
// 僅描第五格。每行記錄眼睛左右兩端（含邊線），用原圖兩側的皮膚補色，色違也用自己的色階。
type Blink = [top: number, bounds: [number, number][], lidX: number, lidY: number, arc: string];
const eyes: Record<string, Blink[]> = {
  water1: [[59, [[67,70],[65,71],[64,73],[64,74],[63,74],[63,74],[63,74],[63,74],[64,74],[65,74],[66,72],[67,70]], 63, 63, '011222222110']],
  fire1: [[63, [[58,61],[58,64],[59,66],[58,67],[58,68],[58,69],[58,68],[59,68],[59,68],[60,68],[62,66]], 58, 66, '001122333332']],
  grass1: [[55, [[66,71],[64,72],[63,74],[63,75],[62,75],[62,76],[62,76],[62,76],[62,76],[63,75],[63,74],[64,72],[66,72],[67,69]], 62, 60, '011222333222110']],
  water2: [[65, [[70,74],[70,76],[70,79],[71,79],[71,78],[72,77],[74,75]], 70, 67, '001122221']],
  fire2: [[63, [[61,65],[62,68],[63,69],[62,70],[61,72],[61,72],[62,71],[63,71],[64,71],[64,70]], 61, 66, '001122333332']],
  grass2: [[61, [[72,74],[72,76],[73,78],[73,79],[73,81],[73,81],[74,81],[75,80],[76,79]], 72, 64, '0011222221']],
  jelly1: [
    [37, [[62,64],[61,65],[60,65],[60,67],[59,66],[59,66],[60,66],[60,66],[60,66],[60,66],[62,65]], 60, 42, '1000001'],
    [36, [[75,76],[75,76],[74,77],[74,78],[74,78],[74,78],[74,78],[74,78],[74,78],[74,78],[75,77]], 74, 42, '10001'],
  ],
  jelly2: [
    [39, [[66,69],[65,70],[65,70],[65,71],[65,71],[65,71],[65,71],[65,70],[66,69]], 65, 43, '1000001'],
    [39, [[77,78],[76,78],[76,79],[76,79],[76,79],[76,79],[76,79],[76,79],[76,78]], 76, 43, '1001'],
  ],
};

function blink(d: Uint8ClampedArray, [top, bounds, lidX, lidY, arc]: Blink) {
  bounds.forEach(([left, right], y) => {
    const row = (top + y) * 96;
    for (let x = left; x <= right; x++) {
      const i = (row + x) * 4;
      if (d[i + 3] < 240) continue;
      const t = (x - left + 1) / (right - left + 2);
      const lid = lidY + Number(arc[x - lidX]);
      for (let c = 0; c < 3; c++) {
        const skin = d[(row + left - 1) * 4 + c] * (1 - t) + d[(row + right + 1) * 4 + c] * t;
        d[i + c] = top + y === lid || top + y === lid + 1 ? (c === 2 ? 47 : 22) : skin;
      }
    }
  });
}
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
        for (let x = 0; x < n; x++) {
          const sx = x - dx;
          pixels[y * n + x] = sx >= 0 && sx < n ? src[y * n + sx] : 0;
        }
      }
    }
  }
  if (!tint) {
    // 保留深色描邊和白色亮點，只打亮輪廓內側迎光面，底部以偏藍環境光收邊。
    const reach = Math.ceil(n / 32) * n * 4;
    for (let i = 0; i < d.length; i += 4) {
      const light = d[i] + d[i + 1] + d[i + 2];
      if (d[i + 3] < 240 || light < 165 || light > 705) continue;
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
    if (frame === 4 && n === 96) for (const eye of eyes[id] ?? []) blink(d, eye);
  }
  ctx.putImageData(img, 0, 0);
}
