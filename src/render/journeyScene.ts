// 旅途過場沿用海面與漁船，額外的光與船影都以場景像素繪製。
import { drawSea, drawStoryFishingBoat, pxLine, view } from './scene';

type Ctx = CanvasRenderingContext2D;

export const TIDE_BELL_TIME = .62;
export const FLEET_HORN_TIME = .42;

const clamp = (x: number) => Math.max(0, Math.min(1, x));

export function drawTideBells(c: Ctx, age: number) {
  const since = Math.max(0, age - TIDE_BELL_TIME);
  drawSea(c, Math.min(age, .32) + since * .3, 'day');
  c.fillStyle = 'rgba(24,46,88,.20)';
  c.fillRect(-view.bleed, 0, 256 + view.bleed * 2, 144);
  for (const [x, y] of [[57, 66], [127, 57], [200, 70]]) {
    c.fillStyle = '#2b425e'; c.fillRect(x - 7, y, 14, 2); c.fillRect(x - 5, y + 2, 10, 2);
    c.fillRect(x - 3, y - 11, 1, 11); c.fillRect(x + 3, y - 11, 1, 11); c.fillRect(x - 3, y - 12, 7, 1);
    c.fillStyle = '#c29d70'; c.fillRect(x - 1, y - 9, 3, 5); c.fillRect(x - 2, y - 4, 5, 1);
    if (since > 0 && since < 1.45) {
      const radius = 7 + Math.round(since * 30);
      c.fillStyle = '#fdf2bf';
      c.globalAlpha = .78 * (1 - since / 1.45);
      for (let p = 0; p < 18; p++) {
        const a = p * Math.PI / 9;
        c.fillRect(Math.round(x + Math.cos(a) * radius), Math.round(y + 4 + Math.sin(a) * radius * .25), 2, 1);
      }
      c.globalAlpha = 1;
    }
  }
}

const STAR_MAP = [
  [-102, -22], [-87, 4], [-76, -16], [-55, -24], [-36, 10], [-30, -8], [-20, -18],
  [-4, 5], [11, -4], [21, -20], [35, 11], [56, -14], [72, -10], [89, 5], [105, -18],
] as const;

export function drawTurningStars(c: Ctx, age: number) {
  const p = clamp((age - .12) / 1.84);
  const angle = Math.PI * p * p * (3 - 2 * p);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  STAR_MAP.forEach(([x, y], i) => {
    const sx = Math.round(128 + x * cos - y * sin * 1.8);
    const sy = Math.round(34 + x * sin * .23 + y * cos);
    c.fillStyle = i % 3 ? '#c2b3fa' : '#f4eaff';
    c.fillRect(sx, sy, i % 3 ? 1 : 2, 1);
    if (i % 4 === 0) c.fillRect(sx, sy - 1, 1, 3);
  });
}

export function drawVoidArrival(c: Ctx, age: number) {
  drawSea(c, age * .44, 'void');
  drawTurningStars(c, age);
  // 港燈和倒影固定在同一個方向，讓翻轉的星空有明確的參照。
  const lx = 197;
  c.fillStyle = '#282641'; c.fillRect(lx - 10, 53, 21, 3); c.fillRect(lx - 2, 42, 4, 12);
  c.fillStyle = '#f8d08e'; c.fillRect(lx - 2, 41, 4, 2);
  c.fillStyle = '#fff0b9'; c.fillRect(lx - 1, 41, 2, 2);
  for (let i = 0; i < 8; i++) {
    c.globalAlpha = .66 - i * .062;
    const x = lx - i + Math.round(Math.sin(age * 1.5 + i) * i * .38);
    c.fillRect(x, 57 + i * 2, 3 + i, 1);
  }
  c.globalAlpha = 1;
  drawStoryFishingBoat(c, 77, 84 + Math.round(Math.sin(age * 1.6)));
}

function drawFleetShip(c: Ctx, x: number, y: number, near: boolean) {
  const w = near ? 29 : 16;
  c.fillStyle = '#22273e'; c.fillRect(x - w, y, w * 2, 3);
  c.fillRect(x - w + 4, y + 3, (w - 4) * 2, 2);
  c.fillStyle = '#808fa7'; c.fillRect(x - w + 3, y, (w - 3) * 2, 1);
  c.fillStyle = '#46526e';
  c.fillRect(x - 1, y - w, 2, w);
  for (let i = 0; i < w - 6; i++) c.fillRect(x + 1, y - w + 3 + i, 3 + Math.round(i * .68), 1);
  c.fillStyle = '#f6d795'; c.fillRect(x - 10, y - 3, 3, 2);
  c.fillStyle = 'rgba(255,214,136,.25)'; c.fillRect(x - 12, y + 6, 6, 1);
}

export function drawFogFleet(c: Ctx, age: number, departing: boolean) {
  drawSea(c, age * .38, 'day');
  const wide = 256 + view.bleed * 2;
  c.fillStyle = 'rgba(26,37,62,.46)';
  c.fillRect(-view.bleed, 0, wide, 144);
  const travel = clamp(age / 2.55);
  const x = departing ? 172 + travel * 54 : 215 - travel * 43;
  drawFleetShip(c, Math.round(x + 38), 58 + Math.round(Math.sin(age * 2)), false);
  drawFleetShip(c, Math.round(x), 71 + Math.round(Math.sin(age * 1.4)), true);
  drawStoryFishingBoat(c, 60, 84 + Math.round(Math.sin(age * 1.6)));
  pxLine(c, 131, 81, 139, 81, '#b5c3d1');
  for (let i = 0; i < 5; i++) {
    const y = 42 + i * 8;
    const offset = Math.round((age * (2 + i * .35) + i * 28) % 56);
    c.fillStyle = i % 2 ? 'rgba(198,217,231,.11)' : 'rgba(178,198,218,.15)';
    c.fillRect(-view.bleed, y, wide, 3);
    for (let x = -view.bleed - 56; x < 256 + view.bleed; x += 56) c.fillRect(x + offset, y + 3, 33, 1);
  }
  if (departing) {
    const sheetX = 82, sheetY = 69 + Math.round(Math.sin(age * 1.6));
    c.globalAlpha = clamp((age - .38) * 2.6);
    c.fillStyle = '#dbc386'; c.fillRect(sheetX, sheetY, 7, 5);
    c.fillStyle = '#8c786d'; c.fillRect(sheetX + 2, sheetY + 1, 3, 1);
    c.fillRect(sheetX + 3, sheetY + 2, 2, 1);
    c.globalAlpha = 1;
  }
}
