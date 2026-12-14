// 原創像素場景。背景依海域預繪，遠岸和近岸分開繪製，再依視差移動。
import { fx } from './fx';
import type { ThemeId } from './scene';

type Point = readonly [number, number];
type Palette = readonly [sky: string, haze: string, surface: string, deep: string, far: string, near: string, light: string];
const PALETTES: Record<ThemeId, Palette> = {
  day: ['#438ee2', '#c5efff', '#63c5e2', '#266eae', '#80bbd3', '#4590aa', '#fff4bf'],
  sunset: ['#5a3b9f', '#ffaf86', '#e58296', '#42448b', '#a86e9f', '#684e83', '#ffe3a7'],
  ice: ['#588fdc', '#dcf8ff', '#83c8e8', '#3a73b6', '#a9cfeb', '#699bc3', '#f4fdff'],
  lava: ['#70334c', '#ffc087', '#d36d4d', '#733753', '#b76e59', '#80424f', '#ffe0a1'],
  forest: ['#3a887b', '#d7efab', '#6ac5a0', '#246a67', '#8ab88b', '#4f9474', '#edffd0'],
  void: ['#43347d', '#c89ef0', '#946dcc', '#4f3982', '#9978bf', '#63518d', '#f5d9ff'],
  core: ['#2c608f', '#8de1df', '#4eb9bd', '#266899', '#66b1c7', '#387b9d', '#d5ffe8'],
  cyber: ['#4d469e', '#f2a9dd', '#a481d3', '#4a468b', '#aa78b6', '#645894', '#ffe2f6'],
  abyss: ['#233965', '#6a9ac7', '#487eaa', '#29426e', '#517ca3', '#395a84', '#adf4ff'],
};
const WIDTH = 256, HEIGHT = 144, EDGE = 128;
const cliffs = new Map<ThemeId, HTMLCanvasElement>();
const layers = new Map<ThemeId, HTMLCanvasElement>();
const fill = (c: CanvasRenderingContext2D, col: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
};

/** 整像素掃描線保留稜線與海岸的俐落階梯。 */
export function pixelShape(c: CanvasRenderingContext2D, color: string, vertices: readonly Point[]) {
  const top = Math.min(...vertices.map((p) => p[1])), bottom = Math.max(...vertices.map((p) => p[1]));
  c.fillStyle = color;
  for (let y = top; y < bottom; y++) {
    const mid = y + .5;
    const cuts: number[] = [];
    for (let i = 0; i < vertices.length; i++) {
      const [x0, y0] = vertices[i], [x1, y1] = vertices[(i + 1) % vertices.length];
      if (mid < Math.min(y0, y1) || mid >= Math.max(y0, y1)) continue;
      cuts.push(x0 + (x1 - x0) * (mid - y0) / (y1 - y0));
    }
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const x = Math.round(cuts[i]);
      c.fillRect(x, y, Math.round(cuts[i + 1]) - x, 1);
    }
  }
}

function coast(c: CanvasRenderingContext2D, h: number, p: Palette) {
  const far = p[4];
  const shape = (color: string, points: Point[]) => pixelShape(c, color, points);
  for (const [x, w, height] of [[-112, 95, 23], [-17, 97, 17], [64, 78, 9], [148, 148, 13], [296, 96, 24]]) {
    shape(far, [[x, h], [x + 13, h - 4], [x + 32, h - height], [x + 49, h - height + 4],
      [x + 64, h - 5], [x + w, h], [x + w, h + 2], [x, h + 2]]);
  }
}

function headlands(c: CanvasRenderingContext2D, theme: ThemeId, h: number) {
  const [, , , , far, near, light] = PALETTES[theme];
  const shape = (color: string, points: Point[]) => pixelShape(c, color, points);
  switch (theme) {
    case 'ice':
      shape(near, [[-26, h + 4], [-2, h - 18], [17, h - 20], [24, h - 32], [35, h - 24], [48, h - 21],
        [67, h + 3], [54, h + 3], [40, h - 11], [27, h - 14], [19, h - 4], [16, h + 4]]);
      shape(light, [[-1, h - 18], [17, h - 20], [24, h - 32], [36, h - 24], [28, h - 24], [27, h - 19], [13, h - 16]]);
      shape(far, [[223, h + 1], [251, h - 34], [263, h - 22], [277, h - 25], [299, h + 2]]);
      break;
    case 'lava':
      shape(near, [[-35, h + 4], [-5, h - 14], [9, h - 17], [24, h - 34], [41, h - 31], [53, h - 11],
        [81, h + 4]]);
      shape(light, [[26, h - 34], [36, h - 32], [34, h - 28], [41, h - 23],
        [38, h - 13], [47, h + 1], [39, h - 4], [33, h - 12], [36, h - 22], [29, h - 28]]);
      for (const [x, y, w] of [[21, h - 41, 12], [6, h - 44, 20], [-17, h - 48, 29]]) fill(c, far, x, y, w, 2);
      break;
    case 'forest':
      for (const [color, start, end, floor, height] of [[far, 209, 331, h + 2, 27], [near, -92, 58, h + 6, 33], [near, 243, 350, h + 5, 26]] as const) {
        for (let x = start; x < end; x += 7) {
          const a = height - Math.abs(x * 7 % 17);
          shape(color, [[x - 5, floor], [x - 1, floor - a + 7], [x + 3, floor - a], [x + 11, floor]]);
          fill(c, color, x - 1, floor, 2, 3);
        }
      }
      break;
    case 'void':
      for (const [x, y, size] of [[-17, 28, 36], [48, 19, 19], [223, 32, 26], [254, 21, 47], [310, 40, 27]]) {
        shape(near, [[x, y], [x + size, y], [x + size - 4, y + 5], [x + 10, y + 13]]);
        fill(c, far, x + 2, y, size - 3, 2);
        fill(c, far, x + 6, y - 7, 4, 7);
        fill(c, far, x + 15, y - 5, 3, 5);
      }
      break;
    case 'core':
      for (const [x, y, w] of [[-12, 20, 27], [18, 33, 16], [41, 42, 8], [235, 37, 14], [254, 18, 29], [293, 31, 20]]) {
        shape(near, [[x, h + 3], [x, y + 11], [x + w * .6, y], [x + w, y + 8], [x + w - 3, h + 3]]);
        shape(far, [[x + 2, h], [x + 2, y + 12], [x + w * .6, y + 2], [x + w * .55, h]]);
        fill(c, light, x + Math.round(w * .47), y + 10, 1, Math.round(w * .7));
      }
      break;
    case 'cyber':
      for (const [x, y, w] of [[-11, 25, 15], [7, 19, 12], [22, 33, 18], [44, 38, 12], [207, 41, 10], [221, 34, 14], [239, 25, 12], [255, 19, 16], [276, 34, 16]]) {
        fill(c, near, x, y, w, h + 3 - y);
        fill(c, far, x + 2, y + 2, w - 4, 2);
        for (let yy = y + 6; yy < h - 3; yy += 4) fill(c, yy % 3 === 0 ? light : far, x + 3, yy, 4, 1);
      }
      break;
    case 'abyss':
      for (const [x, y, w] of [[-15, 8, 32], [19, 27, 14], [39, 41, 12], [230, 38, 12], [245, 16, 31], [282, 27, 20]]) {
        shape(near, [[x, h + 5], [x + 2, y + 9], [x + w - 5, y], [x + w, y + 10], [x + w - 3, h + 3]]);
        fill(c, far, x + 3, y + 11, 2, 13);
        fill(c, light, x + w - 6, y + 9, 1, 2);
      }
      break;
    default:
      shape(near, [[-48, h + 6], [-16, h - 9], [-4, h - 19], [18, h - 18], [25, h - 12],
        [37, h - 5], [45, h - 3], [52, h + 3], [21, h + 7]]);
      shape(far, [[-8, h - 16], [17, h - 18], [25, h - 12], [37, h - 5], [20, h - 9], [10, h - 11], [1, h - 10]]);
      fill(c, near, 18, h - 27, 3, 10);
      fill(c, light, 18, h - 28, 3, 1);
      shape(near, [[230, h + 2], [248, h - 7], [264, h - 11], [281, h - 20], [310, h - 13], [335, h + 4]]);
  }
}

function layer(theme: ThemeId) {
  const existing = layers.get(theme);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH + 2 * EDGE;
  canvas.height = HEIGHT;
  const c = canvas.getContext('2d')!;
  c.translate(EDGE, 0);
  const p = PALETTES[theme], [sky, haze, surface, deep, far, , light] = p;
  const horizon = theme === 'sunset' ? 73 : 53;
  const field = c.createLinearGradient(0, 0, 0, HEIGHT);
  field.addColorStop(0, sky);
  field.addColorStop((horizon - 1) / HEIGHT, haze);
  field.addColorStop(horizon / HEIGHT, surface);
  field.addColorStop(1, deep);
  c.fillStyle = field;
  c.fillRect(-EDGE, 0, canvas.width, HEIGHT);
  const starX = theme === 'sunset' ? 178 : 119;
  const starY = horizon - (theme === 'sunset' ? 3 : 14);
  const halo = c.createRadialGradient(starX, starY, 0, starX, starY, 54);
  halo.addColorStop(0, light + '80');
  halo.addColorStop(1, light + '00');
  c.fillStyle = halo;
  c.fillRect(starX - 54, 0, 108, starY + 10);
  if (theme !== 'forest' && theme !== 'abyss') {
    const r = theme === 'sunset' ? 14 : 6;
    for (let dy = -r; dy <= r && starY + dy < horizon; dy++) {
      const half = Math.round(Math.sqrt(r * r - dy * dy));
      fill(c, light, starX - half, starY + dy, half * 2 + 1, 1);
    }
  }
  for (let i = 0; i < 42; i++) {
    const y = 12 + (i * 13) % (horizon - 15);
    const x = (i * 113) % canvas.width - EDGE;
    fill(c, i % 4 === 0 ? light + '39' : far + '55', x, y, 6 + i * 23 % 31, i % 7 === 0 ? 2 : 1);
  }
  // 日照海面以有斷點的色帶表現倒影，角色所在近岸保有輪廓。
  for (let i = 0; i < 24; i++) {
    const y = horizon + 3 + i * 2, reach = Math.round(8 + i * 1.08);
    const offset = Math.round(Math.sin(i * 2.4) * (2 + i * .43));
    const width = Math.round(reach * (i % 3 ? 1 : .53));
    fill(c, light + (i < 8 ? '50' : '30'), Math.round(starX + offset - width / 2), y, width, 1);
  }
  coast(c, horizon, p);
  const cliff = document.createElement('canvas');
  cliff.width = canvas.width;
  cliff.height = horizon + 12;
  const shore = cliff.getContext('2d')!;
  shore.translate(EDGE, 0);
  headlands(shore, theme, horizon);
  cliffs.set(theme, cliff);
  for (let i = 0; i < 105; i++) {
    const y = horizon + 4 + (i * 43) % (HEIGHT - horizon - 4);
    const x = (i * 131) % canvas.width - EDGE;
    fill(c, i % 4 === 0 ? light + '3d' : far + '55', x, y, 2 + i * 13 % 19, 1);
  }
  const shade = c.createLinearGradient(0, 95, 0, HEIGHT);
  shade.addColorStop(0, '#07112000');
  shade.addColorStop(1, '#12234446');
  c.fillStyle = shade;
  c.fillRect(-EDGE, 95, canvas.width, HEIGHT - 95);
  layers.set(theme, canvas);
  return canvas;
}

export function paintSeascape(c: CanvasRenderingContext2D, t: number, theme: ThemeId, bleed: number) {
  const art = layer(theme), h = theme === 'sunset' ? 73 : 53;
  c.drawImage(art, -bleed + EDGE, 0, WIDTH + bleed * 2, HEIGHT, -bleed, 0, WIDTH + bleed * 2, HEIGHT);
  const drift = fx.reduce ? 0 : Math.sin(t * .33);
  c.drawImage(cliffs.get(theme)!, -EDGE + Math.round(drift * 3), 0);
  const [, , , deep, , near, light] = PALETTES[theme];
  // 近景浪脊沿視野邊緣掠過，與遠岸錯開，避開角色與浮標。
  for (let i = 0; i < 8; i++) {
    const x = Math.round((i * 83) % 396 - 62 + drift * 7);
    const y = 103 + i * 21 % 39 + Math.round(Math.sin(i + t * .8));
    fill(c, deep + '50', x, y + 2, 35, 1);
    fill(c, near + '72', x + 9, y + 1, 23, 1);
    fill(c, light + '74', x + 13, y, 12, 1);
    fill(c, light + '64', x + 27, y + 1, 3, 1);
  }
  c.fillStyle = PALETTES[theme][6] + '48';
  for (let i = 0; i < 26; i++) {
    const x = ((i * 151 + Math.floor(t * (2 + i % 3))) % (WIDTH + EDGE * 2)) - EDGE;
    const y = h + 4 + (i * 31) % 79;
    c.fillRect(x, y, 4 + i * 7 % 12, 1);
  }
  return h;
}

type Ground = readonly [shadow: string, rock: string, ledge: string, rim: string];
const GROUNDS: Record<ThemeId, Ground> = {
  day: ['#3e809a', '#ad9670', '#e9ca8b', '#fff1ba'],
  sunset: ['#684779', '#a36887', '#e19c95', '#ffd6ad'],
  ice: ['#4879ad', '#83afcd', '#c1e7f2', '#f1ffff'],
  lava: ['#583848', '#874a50', '#c67b5c', '#ffb978'],
  forest: ['#3c7863', '#71945e', '#afd37e', '#e0efab'],
  void: ['#4c3680', '#8761a6', '#b18bcc', '#edc3f3'],
  core: ['#245c85', '#558da8', '#82bfbd', '#cdf4d3'],
  cyber: ['#4b3f86', '#8176af', '#a890cb', '#e6b9ed'],
  abyss: ['#294c74', '#5479a3', '#78a5bf', '#bde8e7'],
};
const grounds = new Map<string, HTMLCanvasElement>();
export function paintGround(c: CanvasRenderingContext2D, x: number, y: number, radius: number, theme: ThemeId) {
  const key = theme + radius;
  let art = grounds.get(key);
  if (!art) {
    art = document.createElement('canvas');
    art.width = 2 * radius + 4;
    art.height = 25;
    const g = art.getContext('2d')!;
    g.translate(radius + 2, 11);
    const [dark, rock, ledge, rim] = GROUNDS[theme], r = radius;
    const points: Point[] = [[-r, 1], [-r + 4, -4], [-r + 17, -7], [-12, -9], [9, -8], [r - 12, -6],
      [r - 4, -3], [r, 1], [r - 9, 6], [16, 8], [-16, 9], [-r + 14, 7]];
    pixelShape(g, dark, points.map(([a, b]) => [a, b + 4]));
    pixelShape(g, rock, points);
    pixelShape(g, ledge, [...points.slice(0, 8), [r - 14, 3], [7, 4], [-14, 4], [-r + 10, 3]]);
    pixelShape(g, rim, [[-r + 8, -5], [-r + 17, -7], [-12, -9], [9, -8], [r - 12, -6], [r - 10, -5],
      [8, -7], [-12, -8], [-r + 17, -6]]);
    for (let i = 0; i < r / 3; i++) {
      const a = -r + 12 + i * 19 % (2 * r - 24);
      fill(g, i % 5 ? rock : rim, a, -3 + i * 11 % 6, 1 + i % 4, 1);
    }
    grounds.set(key, art);
  }
  c.drawImage(art, x - radius - 2, y - 11);
}
