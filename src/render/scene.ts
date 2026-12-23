import { drawJelly, originBounds, orbitCrystals } from './origin-glass';
import { drawGoldFlame } from './gel-flame';
import { phantomPose } from './phantom';
import { battleTide, type TideName } from './battleTide';
// 場景繪製（256×144 像素）：海景全景、戰鬥地形、釣魚、標題、海圖、海底
import {hiddenSea, leviathan} from './hiddenSea';
import type { Sea } from '../data/hidden';
import type { UltimatePose } from './ultimate-fx';
import type { Rect } from './vfx';
import { FORMS, recolorOf } from '../data/creatures';
import { ELEM, type Elem } from '../data/types';
import { drawOmen } from './oracle';
import { drawGodHandCompanionSprite } from './godhand-companion-fx';
import { animFrame, spriteY, drawSprite, drawSpriteMini, PAL, spriteSize, miniSize } from './pixel';
import { sceneArt, spriteIdle, spriteArt } from './art';
import { shore, oceanLife } from './battle-life';
import { fx, partMul } from './fx';
import { paintGround, paintSeascape, pixelShape } from './seascape';
import { lightCone } from './lightCone';

export const W = 256, H = 144;
/** 橫向延伸：bleed = 左右各多畫幾個像素；wide = 這一格已經畫了延伸的背景 */
export const view = { bleed: 0, wide: false, tod: 'day' as 'day' | 'dusk' | 'night', night: 'cute' as 'cute' | 'spooky' };
/** 目前的時段與夜晚氣氛（App 依冒險進度設定；主畫面、港口固定白天） */
export function setTimeOfDay(tod: 'day' | 'dusk' | 'night', night: 'cute' | 'spooky' = 'cute') { view.tod = tod; view.night = night; }

/** 時段濾鏡：黃昏偏暖、夜晚變暗，夜裡再加上星星和螢光（可愛）或黑影與眼睛（恐怖）
 *  sky：有天空的場景（海面），否則是由上往下看的海圖 */
export function drawTimeTint(ctx: CanvasRenderingContext2D, t: number, hz: number, sky = true, darkTheme = false) {
  if (view.tod === 'day') return;
  const b = view.bleed, x0 = -b, w = W + b * 2;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (view.tod === 'dusk') { g.addColorStop(0, darkTheme ? '#ffe0c6' : '#ffc39a'); g.addColorStop(1, darkTheme ? '#edd7ea' : '#d3b1d8'); }
  else { g.addColorStop(0, darkTheme ? '#b0bce6' : '#7a96d8'); g.addColorStop(1, darkTheme ? '#8a9bce' : '#536eaa'); }
  ctx.fillStyle = g; ctx.fillRect(x0, 0, w, H);
  ctx.restore();
  if (view.tod === 'dusk') {
    // 地平線上一抹暖光
    if (sky) { const gl = ctx.createLinearGradient(0, hz - 14, 0, hz + 6); gl.addColorStop(0, 'rgba(255,150,90,0)'); gl.addColorStop(0.7, 'rgba(255,150,90,0.25)'); gl.addColorStop(1, 'rgba(255,150,90,0)'); ctx.fillStyle = gl; ctx.fillRect(x0, hz - 14, w, 20); }
    return;
  }
  // ── 夜晚 ──
  if (sky) for (let i = 0; i < 46; i++) {
    const x = x0 + ((i * 97) % w), y = (i * 37) % Math.max(8, hz - 4);
    const tw = Math.sin(t * (1.5 + (i % 5) * 0.4) + i) > 0.2 ? 0.9 : 0.35;
    ctx.fillStyle = `rgba(255,250,230,${tw})`; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  const top = sky ? hz + 4 : 0;
  if (view.night === 'cute') {
    // 螢光海：水面上一閃一閃的青綠色光點
    for (let i = 0; i < 40; i++) {
      const x = x0 + ((i * 61 + t * (2 + (i % 3))) % w), y = top + ((i * 43) % Math.max(10, H - top - 2));
      const a = Math.max(0, Math.sin(t * 1.8 + i * 1.7));
      if (a < 0.15) continue;
      ctx.fillStyle = i % 3 ? `rgba(110,255,220,${a * 0.9})` : `rgba(160,220,255,${a * 0.9})`;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      if (a > 0.8) { ctx.fillStyle = `rgba(110,255,220,${(a - 0.8) * 1.5})`; ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 3); }
    }
  } else {
    // 恐怖：水下飄過的黑影，偶爾睜開的眼睛
    for (let k = 0; k < 3; k++) {
      const x = x0 + ((k * 113 + t * (4 + k * 2)) % (w + 60)) - 30, y = top + 12 + ((k * 37) % Math.max(12, H - top - 20));
      ctx.fillStyle = 'rgba(0,0,10,0.35)';
      ctx.beginPath(); ctx.ellipse(x, y, 16 + k * 6, 4 + k, 0, 0, 7); ctx.fill();
    }
    for (let i = 0; i < 6; i++) {
      const ph = (t * 0.35 + i * 0.37) % 1; if (ph > 0.22) continue; // 只睜開一下下
      const open = Math.sin((ph / 0.22) * Math.PI);
      const x = x0 + ((i * 89 + 17) % w), y = top + 8 + ((i * 53) % Math.max(12, H - top - 14));
      const col = i % 2 ? '255,70,70' : '255,220,90';
      ctx.fillStyle = `rgba(${col},${open})`;
      ctx.fillRect(Math.round(x), Math.round(y), 2, Math.max(1, Math.round(open * 2))); ctx.fillRect(Math.round(x) + 5, Math.round(y), 2, Math.max(1, Math.round(open * 2)));
    }
  }
}

// ── 小工具 ──
type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => Math.round(v + (b[i] - v) * t)) as RGB;
const css = (c: RGB, a = 1) => (a >= 1 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`);
function seeded(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
// 多段漸層＋有序抖動，色階數 steps
function ditherGrad(stops: string[], t: number, x: number, y: number, steps = 10): RGB {
  const c = stops.map(hex), seg = Math.min(c.length - 2, Math.floor(t * (c.length - 1))), lt = t * (c.length - 1) - seg;
  const v = lt * steps, b = Math.floor(v), fr = v - b;
  const q = Math.min(steps, b + (fr > (BAYER[y % 4][x % 4] + 0.5) / 16 ? 1 : 0)) / steps;
  return mix(c[seg], c[seg + 1], q);
}
function offscreen(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

export function pxCircle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, col: string, maxY = 9999) {
  ctx.fillStyle = col;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.8 && cy + y < maxY) ctx.fillRect(cx + x, cy + y, 1, 1);
}
export function pxLine(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, col: string) {
  ctx.fillStyle = col; x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy;
  for (let i = 0; i < 2000; i++) { ctx.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
function pxEllipse(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, col: (x: number, y: number, nx: number, ny: number) => string | null) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
    if (nx * nx + ny * ny > 1) continue;
    const c = col(x, y, nx, ny);
    if (c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); }
  }
}

// ── 海景主題 ──
export type ThemeId = 'day' | 'sunset' | 'ice' | 'lava' | 'forest' | 'void' | 'core' | 'cyber' | 'abyss';
interface Theme { sky: string[]; sea: string[]; far: string; near: string; sun: string; glow: string; cloud: [string, string]; foam: string; glint: string; horizon: number; sunX: number; sunY: number; sunR: number }
const THEMES: Record<ThemeId, Theme> = {
  day: { sky: ['#2f7fd8', '#5fb0f0', '#c8f0ff'], sea: ['#7fd8f0', '#2fa4d6', '#0d5f9e', '#073a6e'], far: '#8cc4dc', near: '#5f9fc0', sun: '#fffbe0', glow: '#fff1a8', cloud: ['#ffffff', '#cfe4fa'], foam: '#f2fdff', glint: '#ffffff', horizon: 46, sunX: 206, sunY: 14, sunR: 7 },
  ice: { sky: ['#7aa8d8', '#b8daf4', '#eef8ff'], sea: ['#c8eef8', '#7ac0e0', '#2a72a8', '#103e6a'], far: '#e4f2fc', near: '#c4dcf0', sun: '#ffffff', glow: '#eaf6ff', cloud: ['#ffffff', '#d4e6f6'], foam: '#ffffff', glint: '#ffffff', horizon: 48, sunX: 62, sunY: 16, sunR: 6 },
  lava: { sky: ['#492437', '#854037', '#c96846', '#ffa76a'], sea: ['#e07c4e', '#9c4c40', '#682d38', '#422536'], far: '#743953', near: '#542b3b', sun: '#ffd08a', glow: '#ff6a2a', cloud: ['#a55858', '#743846'], foam: '#ffb070', glint: '#ffd08a', horizon: 54, sunX: 204, sunY: 30, sunR: 9 },
  forest: { sky: ['#2a6a4a', '#5aa86a', '#c8ecb0'], sea: ['#7ad8b0', '#2a9a7a', '#0e5a4a', '#063028'], far: '#3a7a4a', near: '#245a34', sun: '#fffbd0', glow: '#e8ffb0', cloud: ['#f4fff0', '#c8e8c0'], foam: '#e8fff0', glint: '#fffbd0', horizon: 50, sunX: 70, sunY: 18, sunR: 7 },
  void: { sky: ['#21193d', '#3d285e', '#713e99', '#aa6bc2'], sea: ['#8d5ab9', '#58368c', '#382759', '#211d40'], far: '#433662', near: '#31244c', sun: '#e8d8ff', glow: '#a86aff', cloud: ['#4a2a6a', '#2a1440'], foam: '#c89aff', glint: '#e8d8ff', horizon: 52, sunX: 200, sunY: 22, sunR: 8 },
  core: { sky: ['#020a1a', '#062a4a', '#0a5a7a', '#2ab0c8'], sea: ['#2ac8d8', '#0a6a8a', '#04304a', '#020e1e'], far: '#0a3a5a', near: '#062440', sun: '#e8ffff', glow: '#5ff1ff', cloud: ['#1a4a6a', '#0e2a44'], foam: '#8affff', glint: '#e8ffff', horizon: 50, sunX: 128, sunY: 20, sunR: 7 },
  cyber: { sky: ['#1b2354', '#3d327a', '#7753a6', '#ed81c5'], sea: ['#ff72ce', '#724eaf', '#422f7d', '#252352'], far: '#514485', near: '#372b65', sun: '#ffe0ff', glow: '#ff4ac8', cloud: ['#795da9', '#51427d'], foam: '#5ff1ff', glint: '#ffb0f0', horizon: 54, sunX: 128, sunY: 40, sunR: 12 },
  abyss: { sky: ['#131f3c', '#1d3153', '#2f4a6b', '#46658b'], sea: ['#406793', '#29476f', '#1f3357', '#152347'], far: '#273e60', near: '#182d4e', sun: '#d8f4ff', glow: '#4a8aff', cloud: ['#0e1430', '#080c20'], foam: '#3a5a9a', glint: '#9ad8ff', horizon: 46, sunX: 64, sunY: 8, sunR: 4 },
  sunset: { sky: ['#1d1d5c', '#6a2f7a', '#e0607a', '#ffb070'], sea: ['#f0a07a', '#a84e78', '#3a2a6a', '#141640'], far: '#8a4a7a', near: '#5a2f62', sun: '#fff0b0', glow: '#ffb070', cloud: ['#ffc4a8', '#c8708a'], foam: '#ffe0c8', glint: '#fff6c8', horizon: 74, sunX: 128, sunY: 70, sunR: 14 },
};

const cache = new Map<string, HTMLCanvasElement>();
function cached(key: string, w: number, h: number, paint: (x: CanvasRenderingContext2D) => void) {
  let c = cache.get(key);
  if (!c) { c = offscreen(w, h); paint(c.getContext('2d')!); cache.set(key, c); }
  return c;
}

function islands(x: CanvasRenderingContext2D, hz: number, col: string, seed: number, amp: number, from: number, to: number) {
  const r = seeded(seed);
  const p1 = r() * 6, p2 = r() * 6;
  x.fillStyle = col;
  for (let i = from; i < to; i++) {
    const env = Math.sin(((i - from) / (to - from)) * Math.PI);
    const h = Math.max(0, Math.round(env * amp * (0.7 + 0.3 * Math.sin(i * 0.09 + p1)) + Math.sin(i * 0.37 + p2) * 1.2));
    if (h > 0) x.fillRect(i, hz - h, 1, h);
  }
}

function fromArt(name: string, w: number, h: number) {
  const img = sceneArt(name);
  if (!img) return null;
  return cached('art-' + name, w, h, (x) => { x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, w, h); });
}
// 海圖與遠景共用同一對高低冰峰，保留峰頂裂口。
function twinPeaks(ctx: CanvasRenderingContext2D, x: number, y: number, height: number) {
  for (const [offset, h] of [[0, height], [height * 0.62, height * 0.65]]) {
    const top = Math.round(x + offset);
    for (let row = 0; row < h; row++) {
      const half = Math.floor(row * 0.45);
      ctx.fillStyle = '#d9f2fb'; ctx.fillRect(top - half, y - Math.ceil(h) + row, half + 1, 1);
      ctx.fillStyle = '#84b3cc'; ctx.fillRect(top + 1, y - Math.ceil(h) + row, half, 1);
      if (row > h / 5 && row < h * 0.65) {
        ctx.fillStyle = '#6195af'; ctx.fillRect(top - Math.floor(row / 5), y - Math.ceil(h) + row, 1, 1);
      }
    }
  }
}
function backdrop(id: ThemeId) {
  const art = fromArt('bg-' + id, W, H);
  if (art) return art;
  const th = THEMES[id];
  return cached('bg-' + id, W, H, (x) => {
    const img = x.createImageData(W, H), hz = th.horizon;
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      const c = y < hz ? ditherGrad(th.sky, y / hz, xx, y, 12) : ditherGrad(th.sea, Math.pow((y - hz) / (H - hz), 0.8), xx, y, 12);
      const i = (y * W + xx) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    // 太陽光暈（抖動同心圓）
    const g = hex(th.glow);
    for (let r = th.sunR * 3; r > th.sunR; r -= 1) {
      const a = 0.25 * (1 - (r - th.sunR) / (th.sunR * 2));
      for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) {
        const d = xx * xx + yy * yy;
        if (d > r * r || d < (r - 1) * (r - 1)) continue;
        const py = th.sunY + yy, px = th.sunX + xx;
        if (py >= hz || BAYER[py & 3][px & 3] / 16 > a * 2.2) continue;
        x.fillStyle = css(g); x.fillRect(px, py, 1, 1);
      }
    }
    pxCircle(x, th.sunX, th.sunY, th.sunR, th.glow, hz);
    pxCircle(x, th.sunX, th.sunY, th.sunR - 2, th.sun, hz);
    islands(x, hz, th.far, 3, 7, 0, 90);
    islands(x, hz, th.far, 9, 5, 150, 256);
    islands(x, hz, th.near, 4, 11, 168, 246);
    islands(x, hz, th.near, 7, 6, 18, 70);
    if (id === 'day') {
      pxLine(x, 149, hz, 147, hz - 11, '#516f7d');
      for (let k = 0; k < 3; k++) {
        x.fillStyle = '#d6cc9e'; x.fillRect(147, hz - 10 + k * 3, 3, 1);
        x.fillStyle = '#7193a0'; x.fillRect(140 - k * 3, hz - 2 + k, 6, 1);
      }
    }
    if (id === 'ice') {
      twinPeaks(x, 116, hz, 26);
      // 冰山
      for (const [cx, w, h] of [[30, 16, 18], [176, 12, 12], [236, 18, 20]] as const) {
        for (let yy = 0; yy < h; yy++) { const hw = Math.round((w * (yy + 1)) / h / 2); x.fillStyle = yy < h * 0.3 ? '#ffffff' : '#d8ecf8'; x.fillRect(cx - hw, hz - h + yy, hw * 2, 1); x.fillStyle = '#a8c8e4'; x.fillRect(cx, hz - h + yy, hw, 1); }
      }
    }
    if (id === 'lava') {
      // 火山與熔岩
      const vx = 128;
      for (let yy = 0; yy < 30; yy++) { const hw = 6 + yy * 1.6; x.fillStyle = '#2a0e0c'; x.fillRect(Math.round(vx - hw), hz - 30 + yy, Math.round(hw * 2), 1); }
      x.fillStyle = '#ff6a1a'; x.fillRect(vx - 6, hz - 30, 12, 2); x.fillStyle = '#ffd04a'; x.fillRect(vx - 3, hz - 31, 6, 1);
      for (let yy = 0; yy < 24; yy++) { x.fillStyle = yy % 3 ? '#ff6a1a' : '#ffb04a'; x.fillRect(vx - 2 + Math.round(Math.sin(yy * 0.6) * 2), hz - 28 + yy, 2, 1); }
      x.fillStyle = 'rgba(255,120,40,0.25)'; for (let r = 4; r < 22; r += 3) pxCircle(x, vx, hz - 32, r, 'rgba(255,120,40,0.06)', hz - 28);
    }
    if (id === 'forest') {
      // 葉脈形樹根
      pxLine(x, 147, hz, 161, hz - 10, '#376c44');
      pxLine(x, 151, hz - 5, 151, hz - 9, '#376c44');
      pxLine(x, 154, hz - 5, 161, hz - 5, '#376c44');
      // 巨樹剪影
      for (const [cx, h, w] of [[40, 38, 16], [96, 30, 12], [160, 44, 20], [224, 34, 14]] as const) {
        x.fillStyle = '#1e4a2a'; x.fillRect(cx - 2, hz - h + 10, 4, h - 10);
        pxCircle(x, cx, hz - h + 8, w / 2 + 2, '#1e4a2a', hz); pxCircle(x, cx - 6, hz - h + 14, w / 2 - 1, '#245a34', hz); pxCircle(x, cx + 6, hz - h + 13, w / 2 - 1, '#2a6a3a', hz);
      }
    }
    if (id === 'void') {
      // 兩道浮岩圍成眼形
      for (const dy of [-1, 1]) {
        pxLine(x, 91, 23, 104, 23 + dy * 5, '#673581');
        pxLine(x, 104, 23 + dy * 5, 117, 23, '#673581');
      }
      x.fillStyle = '#9859aa'; x.fillRect(103, 21, 2, 4);
      // 浮空碎石
      const r = seeded(91);
      for (let i = 0; i < 9; i++) { const cx = Math.floor(r() * W), cy = 8 + Math.floor(r() * (hz - 18)), w = 3 + Math.floor(r() * 7); x.fillStyle = '#2a1440'; x.fillRect(cx, cy, w, 3); x.fillRect(cx + 1, cy + 3, w - 2, 2); x.fillStyle = '#6a3a9a'; x.fillRect(cx, cy, w, 1); }
    }
    if (id === 'core') {
      // 遠方的方核遺構
      for (const dx of [-1, 1]) {
        pxLine(x, 69, hz - 17, 69 + dx * 8, hz - 13, '#4399aa');
        pxLine(x, 69 + dx * 8, hz - 13, 69, hz - 9, '#4399aa');
        pxLine(x, 69 + dx * 8, hz - 13, 69 + dx * 8, hz - 5, '#327685');
        pxLine(x, 69 + dx * 8, hz - 5, 69, hz - 1, '#327685');
      }
      pxLine(x, 69, hz - 9, 69, hz - 1, '#4399aa');
      // 海面網格
      x.fillStyle = 'rgba(95,241,255,0.18)';
      for (let k = 0; k < 8; k++) { const y = Math.round(hz + 2 + Math.pow(k / 8, 1.6) * (H - hz)); x.fillRect(0, y, W, 1); }
      for (let k = -12; k <= 12; k++) for (let y = hz; y < H; y += 2) x.fillRect(Math.round(W / 2 + k * 6 * (1 + (y - hz) / 12)), y, 1, 1);
    }
    if (id === 'cyber') {
      // 夕陽般的電子太陽：橫向切開的條紋
      for (let k = 0; k < 5; k++) { x.fillStyle = th.sky[0]; x.fillRect(th.sunX - 14, th.sunY + 2 + k * 2 + Math.floor(k / 2), 28, 1); }
      // 資料高塔的剪影，窗戶亮著燈
      const r = seeded(57);
      for (let i = 0; i < 16; i++) {
        const w = 6 + Math.floor(r() * 10), h = 8 + Math.floor(r() * 22), cx = Math.floor(r() * W);
        if (Math.abs(cx - th.sunX) < 20 && h > 14) continue;
        x.fillStyle = '#0a0628'; x.fillRect(cx, hz - h, w, h);
        x.fillStyle = '#5ff1ff'; x.fillRect(cx, hz - h, w, 1);
        for (let yy = hz - h + 3; yy < hz - 2; yy += 3) for (let xx = cx + 1; xx < cx + w - 1; xx += 2) if (r() < 0.35) { x.fillStyle = r() < 0.5 ? '#ff4ac8' : '#5ff1ff'; x.fillRect(xx, yy, 1, 1); }
      }
      // 霓虹網格海面
      for (let k = 0; k < 10; k++) { const y = Math.round(hz + 1 + Math.pow(k / 10, 1.7) * (H - hz)); x.fillStyle = k % 2 ? 'rgba(255,74,200,0.45)' : 'rgba(95,241,255,0.35)'; x.fillRect(0, y, W, 1); }
      x.fillStyle = 'rgba(95,241,255,0.35)';
      for (let k = -16; k <= 16; k++) for (let y = hz + 1; y < H; y++) x.fillRect(Math.round(W / 2 + k * 4 * (1 + (y - hz) / 6)), y, 1, 1);
    }
    if (id === 'abyss') {
      // 從上方照下來的微弱光束
      for (let k = 0; k < 4; k++) {
        const bx = 40 + k * 58;
        for (let y = 0; y < H; y++) { const w = 3 + y * 0.12, a = 0.07 * (1 - y / H); x.fillStyle = `rgba(120,170,255,${a})`; x.fillRect(Math.round(bx + y * 0.25 - w / 2), y, Math.round(w), 1); }
      }
      // 海底岩柱
      const r = seeded(77);
      for (let i = 0; i < 7; i++) { const cx = Math.floor(r() * W), w = 4 + Math.floor(r() * 8), h = 10 + Math.floor(r() * 24); for (let yy = 0; yy < h; yy++) { const hw = Math.max(1, Math.round(w * (0.4 + yy / h * 0.6) / 2)); x.fillStyle = '#04070f'; x.fillRect(cx - hw, hz - h + yy, hw * 2, 1); } }
      // 遠方巨大的鯨魚影子
      for (let i = 0; i < 70; i++) { const yy = Math.round(Math.sin((i / 70) * Math.PI) * 7); x.fillStyle = '#05091a'; x.fillRect(150 + i, 26 - yy, 1, yy * 2 + 2); }
      x.fillStyle = '#05091a'; x.fillRect(146, 22, 5, 4); x.fillRect(142, 18, 4, 4); x.fillRect(142, 28, 4, 4);
      x.fillStyle = '#9ad8ff'; x.fillRect(208, 25, 1, 1);
    }
    // 地平線亮線
    x.fillStyle = th.foam; x.globalAlpha = 0.6; x.fillRect(0, hz, W, 1); x.globalAlpha = 1;
  });
}

function cloudSprite(id: ThemeId, k: number) {
  const th = THEMES[id];
  return cached(`cloud-${id}-${k}`, 64, 24, (x) => {
    const r = seeded(100 + k), w = 30 + Math.floor(r() * 26);
    const puffs: [number, number, number][] = [];
    for (let i = 0; i < 6; i++) puffs.push([6 + r() * (w - 12), 14 - r() * 6, 4 + r() * 6]);
    const inside = (px: number, py: number) => py < 20 && puffs.some(([cx, cy, rr]) => (px - cx) ** 2 + (py - cy) ** 2 <= rr * rr);
    for (let y = 0; y < 24; y++) for (let xx = 0; xx < 64; xx++) {
      if (!inside(xx, y)) continue;
      x.fillStyle = !inside(xx, y + 2) || (!inside(xx, y + 3) && (xx + y) % 2) ? th.cloud[1] : th.cloud[0];
      x.fillRect(xx, y, 1, 1);
    }
  });
}

// 全景海面：背景、雲、波浪、太陽倒影
/** 畫背景圖，並往左右鏡射延伸（只有背景，前景的船和角色不會重複） */
function drawWideBg(ctx: CanvasRenderingContext2D, bg: CanvasImageSource) {
  ctx.drawImage(bg, 0, 0);
  const b = view.bleed;
  view.wide = true;
  if (b <= 0) return;
  const w = Math.min(b, W);
  ctx.save(); ctx.scale(-1, 1); ctx.drawImage(bg, 0, 0, w, H, 0, 0, w, H); ctx.restore();
  ctx.save(); ctx.translate(W * 2, 0); ctx.scale(-1, 1); ctx.drawImage(bg, W - w, 0, w, H, W - w, 0, w, H); ctx.restore();
}

const DARK_THEMES = new Set(['lava', 'void', 'core', 'cyber', 'abyss']);
export function drawSea(ctx: CanvasRenderingContext2D, t: number, id: ThemeId = 'day') {
  seaBase(ctx, t, id);
  if (id !== 'sunset') drawTimeTint(ctx, t, THEMES[id].horizon, true, DARK_THEMES.has(id));
}
function seaBase(ctx: CanvasRenderingContext2D, t: number, id: ThemeId = 'day') {
  const th = THEMES[id], hz = th.horizon;
  const b = view.bleed, WW = W + b * 2;
  drawWideBg(ctx, backdrop(id));
  for (let k = 0; k < (id === 'abyss' ? 0 : 5); k++) {
    const sp = 2 + k * 0.7, cx = ((k * 71 + t * sp) % (WW + 70)) - 64 - b, cy = 4 + ((k * 13) % (hz - 26));
    ctx.drawImage(cloudSprite(id, k), Math.round(cx), cy);
  }
  // 波浪：越近越粗、越快
  const foam = hex(th.foam);
  const rows = 16;
  for (let k = 0; k < rows; k++) {
    const p = k / rows, y = Math.round(hz + 2 + Math.pow(p, 1.6) * (H - hz - 2));
    const len = 2 + Math.round(p * 7), gap = 14 + Math.round(p * 18), speed = 4 + p * 14;
    ctx.fillStyle = css(foam, 0.18 + p * 0.45);
    const off = (t * speed + k * 37) % gap;
    for (let x = -gap + off - b; x < W + b; x += gap) {
      const wob = Math.round(Math.sin(x * 0.07 + t * 1.5 + k) * 1);
      ctx.fillRect(Math.round(x), y + wob, len, 1);
      if (p > 0.55) ctx.fillRect(Math.round(x) + 1, y + wob - 1, Math.max(1, len - 3), 1);
    }
  }
  // 太陽倒影閃光
  ctx.fillStyle = th.glint;
  for (let i = 0; i < 18; i++) {
    const y = hz + 2 + i * 2.6, spread = 3 + i * 1.2;
    if (Math.sin(t * 4 + i * 2.1) < -0.1) continue;
    const x = th.sunX + Math.sin(t * 1.3 + i * 1.7) * spread;
    ctx.globalAlpha = 0.85 - i * 0.035;
    ctx.fillRect(Math.round(x - 1 - i * 0.15), Math.round(y), 2 + Math.round(i * 0.25), 1);
  }
  ctx.globalAlpha = 1;
  if (id === 'ice') {
    // 雪花
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 40; i++) { const x = ((i * 47 + Math.sin(t + i) * 6 + t * 6) % WW) - b, y = (i * 29 + t * (10 + (i % 4) * 3)) % H; ctx.fillRect(Math.round(x), Math.round(y), i % 5 ? 1 : 2, i % 5 ? 1 : 2); }
    return;
  }
  if (id === 'forest') {
    // 螢火光點
    for (let i = 0; i < 26; i++) { const x = ((i * 41 + Math.sin(t * 0.8 + i) * 8) % WW) - b, y = (i * 23 + Math.cos(t * 0.6 + i) * 5) % (H - 10); if (Math.sin(t * 3 + i) < 0) continue; ctx.fillStyle = i % 3 ? 'rgba(230,255,150,0.9)' : 'rgba(255,255,220,0.9)'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
    return;
  }
  if (id === 'void') {
    // 錯亂方塊
    for (let i = 0; i < 14; i++) { if ((Math.floor(t * 6) + i * 7) % 5) continue; const x = ((i * 67 + Math.floor(t * 3) * 13) % WW) - b, y = (i * 37) % H; ctx.fillStyle = i % 2 ? 'rgba(200,154,255,0.7)' : 'rgba(95,241,255,0.5)'; ctx.fillRect(x, y, 2 + (i % 3) * 2, 1 + (i % 2)); }
    return;
  }
  if (id === 'core') {
    // 往上流動的資料光點
    for (let i = 0; i < 32; i++) { const x = ((i * 29) % WW) - b, y = H - ((i * 17 + t * (12 + (i % 4) * 4)) % H); ctx.fillStyle = i % 4 ? 'rgba(95,241,255,0.75)' : 'rgba(255,255,255,0.9)'; ctx.fillRect(x, Math.round(y), 1, i % 3 ? 2 : 1); }
    return;
  }
  if (id === 'cyber') {
    // 掃描線與往上飄的位元
    const sy = Math.floor((t * 30) % H); ctx.fillStyle = 'rgba(95,241,255,0.12)'; ctx.fillRect(-b, sy, WW, 2);
    for (let i = 0; i < 28; i++) { const x = ((i * 37) % WW) - b, y = H - ((i * 19 + t * (10 + (i % 4) * 5)) % H); if ((Math.floor(t * 4) + i) % 6 === 0) continue; ctx.fillStyle = i % 3 ? 'rgba(95,241,255,0.8)' : 'rgba(255,74,200,0.85)'; ctx.fillRect(x, Math.round(y), i % 4 ? 1 : 2, 1); }
    return;
  }
  if (id === 'abyss') {
    // 海雪往下飄、生物光一閃一閃
    for (let i = 0; i < 40; i++) { const x = ((i * 43 + Math.sin(t * 0.5 + i) * 5) % WW) - b, y = (i * 23 + t * (3 + (i % 4))) % H; ctx.fillStyle = 'rgba(200,220,255,0.35)'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
    for (let i = 0; i < 12; i++) { const a = Math.sin(t * 1.5 + i * 2.3); if (a < 0.3) continue; const x = ((i * 71) % WW) - b, y = 50 + ((i * 29) % (H - 60)); ctx.fillStyle = i % 2 ? `rgba(95,241,255,${a})` : `rgba(160,120,255,${a})`; ctx.fillRect(x, y, 1, 1); }
    return;
  }
  if (id === 'lava') {
    // 往上飄的火星
    for (let i = 0; i < 30; i++) { const x = ((i * 53 + Math.sin(t * 1.5 + i) * 4) % WW) - b, y = H - ((i * 31 + t * (8 + (i % 5) * 3)) % H); ctx.fillStyle = i % 3 ? 'rgba(255,140,40,0.8)' : 'rgba(255,220,120,0.9)'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
    return;
  }
  // 遠方海鳥
  const bx = ((t * 9) % (WW + 40)) - 20 - b, by = 18 + Math.sin(t * 0.7) * 3;
  ctx.fillStyle = id === 'sunset' ? '#2a1a40' : '#33506e';
  for (const [dx, dy] of [[0, 0], [9, 4], [-7, 5]]) {
    const wing = Math.floor(t * 4 + dx) % 2;
    ctx.fillRect(Math.round(bx + dx - 2), Math.round(by + dy - wing), 2, 1); ctx.fillRect(Math.round(bx + dx + 1), Math.round(by + dy - wing), 2, 1); ctx.fillRect(Math.round(bx + dx), Math.round(by + dy), 1, 1);
  }
}

// ── 戰鬥地形 ──
export const BATTLE = { player: { x: 64, y: 96 }, enemy: { x: 190, y: 75 }, back: { x: 208, y: 73 }, ally: { x: 151, y: 96 } };
const SHORT_BATTLE = { player: { x: 64, y: 83 }, enemy: { x: 190, y: 65 }, back: { x: 212, y: 60 }, ally: { x: 151, y: 79 } };

const PLAT: Record<string, { rim: [string, string]; top: [string, string]; side: [string, string]; mid: [string, string]; deco: string[]; grass: string | null; rtop: [string, string]; rtop2: [string, string]; rbot: [string, string]; rmid: [string, string] }> = {
  day: { rim: ['#8fd8e8', '#bfeff6'], top: ['#fff4d0', '#f6e2a8'], side: ['#b8915a', '#c9a468'], mid: ['#e0c080', '#ecd394'], deco: ['#fffaf0', '#ff9a8a'], grass: '#5fae5a', rtop: ['#7ab86a', '#5fa25a'], rtop2: ['#a6d48a', '#8cc474'], rbot: ['#5a6878', '#6a7888'], rmid: ['#a8b0b8', '#8c96a2'] },
  ice: { rim: ['#ffffff', '#c8f0fa'], top: ['#ffffff', '#eef8ff'], side: ['#8ac0e0', '#a8d4ee'], mid: ['#d8eefa', '#e8f6ff'], deco: ['#ffffff', '#9ad8ff'], grass: null, rtop: ['#ffffff', '#e4f2fc'], rtop2: ['#ffffff', '#eef8ff'], rbot: ['#4a6a8a', '#5a7a9a'], rmid: ['#8aa8c4', '#7a98b4'] },
  forest: { rim: ['#c8f4d8', '#9ae4b8'], top: ['#7ac85a', '#6ab84a'], side: ['#5a3a20', '#6a4a28'], mid: ['#5aa84a', '#4c9a40'], deco: ['#ffe08a', '#ff9ab0'], grass: '#2a7a3a', rtop: ['#4c9a40', '#3a8a34'], rtop2: ['#7ac85a', '#6ab84a'], rbot: ['#3a2a1a', '#4a3420'], rmid: ['#6a5a3a', '#5a4a30'] },
  void: { rim: ['#c89aff', '#8a5ad0'], top: ['#3a2a5a', '#2e2048'], side: ['#140a24', '#1c0e30'], mid: ['#24163c', '#2a1a44'], deco: ['#c89aff', '#5ff1ff'], grass: null, rtop: ['#4a2a7a', '#3a1a6a'], rtop2: ['#2a1a44', '#24163c'], rbot: ['#0a0414', '#120820'], rmid: ['#1e1034', '#18102c'] },
  core: { rim: ['#8affff', '#5ff1ff'], top: ['#1a4a6a', '#164060'], side: ['#062440', '#0a2a48'], mid: ['#0e3a5a', '#103e60'], deco: ['#5ff1ff', '#ffffff'], grass: null, rtop: ['#2ab0c8', '#1a90b0'], rtop2: ['#164060', '#1a4a6a'], rbot: ['#041828', '#062030'], rmid: ['#0a2a48', '#0e3050'] },
  cyber: { rim: ['#5ff1ff', '#ff4ac8'], top: ['#2a1a5a', '#24164e'], side: ['#0a0628', '#120a36'], mid: ['#1a1044', '#1e1250'], deco: ['#5ff1ff', '#ff4ac8'], grass: null, rtop: ['#3a2a7a', '#2e2068'], rtop2: ['#1a1044', '#24164e'], rbot: ['#06041a', '#0a0628'], rmid: ['#120a36', '#160c40'] },
  abyss: { rim: ['#3a5a9a', '#5f8ad0'], top: ['#1a2440', '#162036'], side: ['#05080f', '#0a0e1a'], mid: ['#0e1426', '#121a30'], deco: ['#5ff1ff', '#a87aff'], grass: null, rtop: ['#2a3456', '#222c4a'], rtop2: ['#121a30', '#162036'], rbot: ['#030509', '#05080f'], rmid: ['#0e1426', '#0a101e'] },
  lava: { rim: ['#ff8a3a', '#ffb070'], top: ['#5a4a4a', '#4a3a3a'], side: ['#2a1a1a', '#1a1010'], mid: ['#3a2a2a', '#443232'], deco: ['#ff7a1a', '#ffd04a'], grass: null, rtop: ['#ff6a1a', '#c84a1a'], rtop2: ['#3a2a2a', '#4a3434'], rbot: ['#1a0e0e', '#24140e'], rmid: ['#3a2a2a', '#2e2020'] },
};
function shoal(th = 'day') {
  const art = fromArt('shoal-' + th, 120, 30);
  if (art) return art;
  const P = PLAT[th] ?? PLAT.day;
  return cached('shoal-' + th, 120, 30, (x) => {
    pxEllipse(x, 60, 15, 58, 13, (px, py, nx, ny) => {
      const d = nx * nx + ny * ny, b = BAYER[py & 3][px & 3];
      if (d > 0.82) return (px + py) % 2 ? P.rim[0] : P.rim[1];
      if (ny < -0.45) return b > 9 ? P.top[0] : P.top[1];
      if (d > 0.6 && ny > 0) return b > 6 ? P.side[0] : P.side[1];
      return b > 12 ? P.mid[0] : P.mid[1];
    });
    const r = seeded(21);
    for (let i = 0; i < 9; i++) { const sx = 18 + r() * 84, sy = 8 + r() * 10; x.fillStyle = i % 3 ? P.deco[0] : P.deco[1]; x.fillRect(Math.round(sx), Math.round(sy), th === 'lava' ? 2 : 1, 1); }
    if (P.grass) for (const gx of [16, 22, 96, 101]) { x.fillStyle = P.grass; x.fillRect(gx, 6, 1, 4); x.fillRect(gx + 1, 4, 1, 6); x.fillRect(gx + 2, 7, 1, 3); }
  });
}
function reef(th = 'day') {
  const art = fromArt('reef-' + th, 80, 26);
  if (art) return art;
  const P = PLAT[th] ?? PLAT.day;
  return cached('reef-' + th, 80, 26, (x) => {
    pxEllipse(x, 40, 14, 36, 10, (px, py, nx, ny) => {
      const d = nx * nx + ny * ny, b = BAYER[py & 3][px & 3];
      if (d > 0.8) return (px + py) % 2 ? P.rim[0] : P.rim[1];
      if (ny < -0.15) return d > 0.55 ? (b > 8 ? P.rtop[0] : P.rtop[1]) : b > 10 ? P.rtop2[0] : P.rtop2[1];
      if (ny > 0.4) return b > 7 ? P.rbot[0] : P.rbot[1];
      return b > 11 ? P.rmid[0] : P.rmid[1];
    });
    const r = seeded(33);
    const deco = th === 'day' ? ['#ff6b8a', '#ffb05a', '#c87ae0', '#fffbe8'] : th === 'ice' ? ['#ffffff', '#9ad8ff', '#c8f4ff', '#ffffff'] : th === 'cyber' ? ['#5ff1ff', '#ff4ac8', '#ffffff', '#5ff1ff'] : th === 'abyss' ? ['#5ff1ff', '#a87aff', '#3a5a9a', '#9ad8ff'] : ['#ff7a1a', '#ffd04a', '#ff4a1a', '#ffb04a'];
    for (let i = 0; i < 7; i++) { const cx = 12 + r() * 56; x.fillStyle = deco[i % 4]; x.fillRect(Math.round(cx), 8 + Math.round(r() * 4), 2, 1); x.fillRect(Math.round(cx), 7, 1, 1); }
  });
}
function foamRing(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, t: number, col: string) {
  ctx.fillStyle = col;
  const r = rx + Math.sin(t * 2) * 1.5;
  for (let a = 0; a < 70; a++) {
    if ((a + Math.floor(t * 8)) % 4 === 0) continue;
    const an = (a / 70) * Math.PI * 2;
    if (Math.sin(an) < -0.2) continue;
    ctx.fillRect(Math.round(cx + Math.cos(an) * r), Math.round(cy + Math.sin(an) * (ry + Math.sin(t * 2) * 0.6)), 1, 1);
  }
}

export interface MonView { awake?:boolean; materials?:string[]; pulses?:Record<string,number>; awakening?:{start:number;duration:number}; phantoms?: number; mirage?: boolean; goldFlame?: boolean; gelStacks?: number; omenMarks?: number[]; omenElapsed?: number; castingOracle?: boolean; godHandCell?: number; form: string; x: number; y: number; flip: boolean; flash: number; shake: number; lunge: number; alpha: number; scale: number; tint?: string; aura?: string; mutant?: boolean; enter?: number; low?: boolean; ox?: number; oy?: number; base?: { x: number; y: number }; ultimatePose?: UltimatePose }
/** 戰鬥畫面的額外演出：場地、畫面震動、全畫面閃光 */
export interface BattleFx { tide?:TideName; sea?:Sea; opaqueCinematic?: boolean; stage?: typeof BATTLE; sunAndMoon?: boolean; celestial?: Celestial; field?: string | null; quake?: number; flash?: number; flashColor?: string; fxLayer?: (ctx: CanvasRenderingContext2D, which: 'back' | 'front', rects: (Rect | null)[]) => void }
export interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number; g?: number }
export interface Beam { x0: number; y0: number; x1: number; y1: number; life: number; color: string }

/** 角色站的位置。pos：最終決戰 1 對 2 時，統領者退到後面（back）、被召喚的霸主站在前面（ally） */
export const battleStage = (short: boolean) => short ? SHORT_BATTLE : BATTLE;

export function monSlot(side: 0 | 1, form: string, pos?: 'back' | 'ally', stage = BATTLE, portrait = true, headroom = 0) {
  const f = FORMS[form], native = spriteSize(f?.sprite ?? '');
  const base = side === 0 ? stage.player : pos ? stage[pos] : stage.enemy;
  const preferred = (f?.scale ?? 1) * (pos ? 0.72 : native > 64 && side === 0 ? 0.88 : 1);
  const safeTop = side === 0 && !portrait ? stage === SHORT_BATTLE ? 34 : 37 : 5;
  // 影魔以圖高 87% 為支點，甦醒後最高放大到 1.36 倍，扣除頂端留白。
  const overhead = form === "origin" ? .27 : 0;
  const sc = Math.min(preferred, (base.y - Math.max(safeTop, headroom)) / (native * (1 + overhead)));
  const size = native * sc;
  return { headTop: base.y - size * (1 + overhead) + 3, x: base.x - size / 2, y: base.y - size + 3, scale: sc, cx: base.x, cy: base.y - size / 2 + 2, bx: base.x, by: base.y };
}

export function drawBattleBg(ctx: CanvasRenderingContext2D, t: number, theme: ThemeId = 'day', duo = false, stage = BATTLE, sea?:Sea, tide?:TideName) {
  const water = sea ? 70 : paintSeascape(ctx, t, theme, view.bleed);
  view.wide = true;
  if(sea) hiddenSea(ctx,sea,t,view.bleed);
  else oceanLife(ctx,t,water,view.bleed,THEMES[theme].foam,DARK_THEMES.has(theme));
  if (tide) battleTide(ctx,tide,fx.reduce?0:t,water,view.bleed,THEMES[theme].sea[2],!!sea);
  const slots = duo ? [stage.back, stage.ally, stage.player] : [stage.enemy, stage.player];
  for (const b of slots) {
    const radius = b === stage.player ? 52 : duo ? 29 : 43;
    ctx.globalAlpha = .28;
    foamRing(ctx, b.x, b.y + 4, radius + 6, 10, t + b.x, THEMES[theme].foam);
    ctx.globalAlpha = 1;
    shore(ctx,b.x,b.y,radius,t,THEMES[theme].foam);
    paintGround(ctx, b.x, b.y, radius, theme);
  }
  if(!sea) drawTimeTint(ctx, t, water, true, DARK_THEMES.has(theme));
}

/** 第三條血的戰場：兩片倒懸潮壁、日月雙光源和水面的卜紋。 */
/** 日月的狀態：tone = -1 全月、0 日月並立、1 全日；eclipse = 0～1 日蝕（大絕招） */
export interface Celestial { tone: number; eclipse: number }
const rgbOf = (c: string) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
const mixC = (a: string, b: string, k: number) => { const x = rgbOf(a), y = rgbOf(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`; };
/** 三種配色之間內插：月（-1）、並立（0）、日（1） */
const tri = (moon: string, both: string, sun: string, tone: number) => (tone >= 0 ? mixC(both, sun, tone) : mixC(both, moon, -tone));
const STARS = Array.from({ length: 70 }, (_, i) => [((i * 97) % 331) / 331, ((i * 53) % 173) / 173 * 0.5, (i * 37) % 7] as const);

/** 統領者第三條血的戰場：日月並立／曜日臨海（全日）／玄月沉海（全月）／日月同天（日蝕） */
export function drawSunMoonSea(ctx: CanvasRenderingContext2D, t: number, light = 1, cel: Celestial = { tone: 0, eclipse: 0 }, stage = BATTLE) {
  view.wide = true;
  const left = -view.bleed - 10, width = W + 2 * view.bleed + 20, tone = Math.max(-1, Math.min(1, cel.tone)), sunK = Math.max(0, tone), moonK = Math.max(0, -tone);
  const HZ = 80; // 海平線
  // 天空
  const sky = ctx.createLinearGradient(0, 0, 0, HZ);
  sky.addColorStop(0, tri('#16254f', '#392668', '#f59a3c', tone));
  sky.addColorStop(0.55, tri('#2a477e', '#725691', '#ffc86a', tone));
  sky.addColorStop(1, tri('#5285b6', '#f3ae82', '#fff0c0', tone));
  ctx.fillStyle = sky; ctx.fillRect(left, -10, width, HZ + 10);
  // 星星（月越強越多）
  const starA = (0.25 + 0.75 * moonK) * (1 - sunK) * light;
  if (starA > 0.02) for (const [sx, sy, k] of STARS) {
    ctx.globalAlpha = starA * (0.4 + 0.6 * Math.abs(Math.sin(t * (1 + k * 0.3) + k)));
    ctx.fillStyle = k % 3 ? '#cfe4ff' : '#ffffff';
    ctx.fillRect(Math.round(left + sx * width), Math.round(sy * HZ), k === 0 ? 2 : 1, k === 0 ? 2 : 1);
  }
  ctx.globalAlpha = 1;
  // 雲（全日被染成橘紅、全月變成薄紗）
  ctx.fillStyle = tri('#1c2a55', '#6a4a7a', '#ff8a4a', tone);
  for (let k = 0; k < 5; k++) {
    const cx = ((k * 61 + t * (3 + k)) % (width + 60)) + left - 30, cy = 14 + k * 9;
    ctx.globalAlpha = (0.25 + 0.2 * sunK) * light;
    ctx.fillRect(Math.round(cx), cy, 28 + k * 6, 2); ctx.fillRect(Math.round(cx + 6), cy - 1, 16 + k * 3, 1);
  }
  ctx.globalAlpha = 1;
  // 太陽、月亮：並立時一左一右，被吸收的那邊移到正上方變大，另一邊沉下去淡出
  const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
  const sun = { x: lerp(W * 0.3, W * 0.5, sunK), y: lerp(30, 24, sunK) + moonK * 70, r: lerp(15, 24, sunK), a: (1 - moonK) * light };
  const moon = { x: lerp(W * 0.7, W * 0.5, moonK), y: lerp(32, 24, moonK) + sunK * 70, r: lerp(13, 23, moonK), a: (1 - sunK) * light };
  if (sun.a > 0.01) {
    ctx.save(); ctx.globalAlpha = sun.a;
    // 旋轉光芒
    ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2;
    const rays = 12;
    for (let k = 0; k < rays; k++) {
      const ang = t * 0.35 + (k / rays) * Math.PI * 2, r0 = sun.r + 3, r1 = sun.r + 6 + (k % 2 ? 4 : 9) * (0.5 + sunK);
      ctx.globalAlpha = sun.a * (0.35 + 0.35 * sunK);
      ctx.beginPath(); ctx.moveTo(sun.x + Math.cos(ang) * r0, sun.y + Math.sin(ang) * r0); ctx.lineTo(sun.x + Math.cos(ang) * r1, sun.y + Math.sin(ang) * r1); ctx.stroke();
    }
    ctx.globalAlpha = sun.a * 0.25; ctx.fillStyle = '#ffd36a'; ctx.beginPath(); ctx.arc(sun.x, sun.y, sun.r + 5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = sun.a; ctx.fillStyle = '#ffcf5a'; ctx.beginPath(); ctx.arc(sun.x, sun.y, sun.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sun.x - sun.r * 0.25, sun.y - sun.r * 0.25, sun.r * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (moon.a > 0.01) {
    ctx.save(); ctx.globalAlpha = moon.a * (0.2 + 0.25 * moonK);
    ctx.fillStyle = '#9fd8ff'; ctx.beginPath(); ctx.arc(moon.x, moon.y, moon.r + 6 + Math.sin(t * 1.5) * 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = moon.a; ctx.fillStyle = '#d9ecff'; ctx.beginPath(); ctx.arc(moon.x, moon.y, moon.r, 0, Math.PI * 2); ctx.fill();
    // 月面坑洞
    ctx.fillStyle = '#a9c4e6';
    for (const [dx, dy, rr] of [[-0.35, -0.2, 0.22], [0.25, 0.1, 0.16], [-0.05, 0.4, 0.12], [0.35, -0.35, 0.1]] as const) { ctx.beginPath(); ctx.arc(moon.x + dx * moon.r, moon.y + dy * moon.r, rr * moon.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  // 日蝕（大絕招）：黑色圓盤＋金藍雙層日冕
  if (cel.eclipse > 0.01) {
    const e = cel.eclipse, ex = W * 0.5, ey = 26, er = 22;
    ctx.save();
    ctx.globalAlpha = 0.55 * e; ctx.fillStyle = '#05030f'; ctx.fillRect(left, -10, width, HZ + 10);
    for (let k = 0; k < 3; k++) {
      ctx.globalAlpha = e * (0.5 - k * 0.12); ctx.strokeStyle = k % 2 ? '#7fd8ff' : '#ffd36a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ex, ey, er + 3 + k * 4 + Math.sin(t * 3 + k) * 1.5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = e; ctx.fillStyle = '#000000'; ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // 海面
  const sea = ctx.createLinearGradient(0, HZ, 0, H);
  sea.addColorStop(0, tri('#315c9b', '#5864a4', '#e58b4c', tone));
  sea.addColorStop(1, tri('#142752', '#263b69', '#7d382a', tone));
  ctx.fillStyle = sea; ctx.fillRect(left, HZ, width, H - HZ + 10);
  // 倒影：主天體正下方一條閃爍的光柱
  const refl = (x: number, col: string, a: number, wide: number) => {
    if (a <= 0.01) return;
    ctx.fillStyle = col;
    for (let i = 0; i < 14; i++) {
      const y = HZ + 2 + i * 4, wob = Math.sin(t * 3 + i * 1.7) * 3, w = Math.max(1, wide * (1 - i / 18) + Math.sin(t * 5 + i) * 3);
      ctx.globalAlpha = a * (0.75 - i * 0.04);
      ctx.fillRect(Math.round(x - w / 2 + wob), y, Math.round(w), 1);
    }
    ctx.globalAlpha = 1;
  };
  refl(sun.x, '#ffe08a', sun.a * (0.5 + 0.5 * sunK), 18 + 22 * sunK);
  refl(moon.x, '#cfe8ff', moon.a * (0.5 + 0.5 * moonK), 14 + 18 * moonK);
  // 波光
  const glints = [tri('#6ea8e0', '#f2c27a', '#ffe9a8', tone), tri('#9cc8ff', '#a9c8ff', '#ffd27a', tone)];
  for (let i = 0; i < 40; i++) {
    const x = left + ((i * 47 + t * 10 * (i % 3 ? 1 : -1)) % width + width) % width, y = HZ + 6 + ((i * 29) % 56);
    ctx.globalAlpha = 0.35 * light; ctx.fillStyle = glints[x < W / 2 ? 0 : 1];
    ctx.fillRect(Math.round(x), y, 3 + (i % 3), 1);
  }
  ctx.globalAlpha = 1;
  // 兩側岩壁
  const cliffs = [
    [tri('#0c1a38', '#1d3a5e', '#4a2410', tone), tri('#6a8ad0', '#e0a060', '#ffb050', tone)],
    [tri('#0c1a38', '#28285a', '#4a2410', tone), tri('#6a8ad0', '#8a90d8', '#ffb050', tone)],
  ];
  for (let x = left; x < left + width; x += 4) {
    const edge = Math.max(0, Math.abs(x - W / 2) - 70);
    if (edge <= 0) continue;
    const y = Math.max(8, HZ + 2 - edge * 1.1 + Math.sin(t * 2 + x / 8) * 6);
    const [face, edgeLight] = cliffs[x < W / 2 ? 0 : 1];
    ctx.fillStyle = face;
    ctx.fillRect(x, y, 4, HZ + 1 - Math.min(HZ + 1, y));
    ctx.fillStyle = edgeLight; ctx.fillRect(x, y, 4, 1);
  }
  // 火星（全日）往上飄、月光碎片（全月）往下落
  if (sunK > 0.05) for (let i = 0; i < 26; i++) {
    const x = left + ((i * 71) % width), y = H - ((t * (14 + (i % 5) * 4) + i * 23) % (H + 10));
    ctx.globalAlpha = sunK * 0.8 * light; ctx.fillStyle = i % 3 ? '#ffb347' : '#fff1a8'; ctx.fillRect(Math.round(x + Math.sin(t * 2 + i) * 3), Math.round(y), 1, i % 4 ? 1 : 2);
  }
  if (moonK > 0.05) for (let i = 0; i < 26; i++) {
    const x = left + ((i * 83) % width), y = ((t * (6 + (i % 4) * 2) + i * 19) % (H + 10)) - 5;
    ctx.globalAlpha = moonK * 0.7 * light; ctx.fillStyle = i % 2 ? '#d9ecff' : '#9fd8ff'; ctx.fillRect(Math.round(x + Math.sin(t + i) * 4), Math.round(y), i % 3 ? 1 : 2, 1);
  }
  ctx.globalAlpha = 1;
  // 雙方腳下的光圈（顏色跟著日月）
  ctx.save(); ctx.globalAlpha = .55 * light; ctx.lineWidth = 1;
  for (const [x, y, rx, ry, color] of [[stage.enemy.x, stage.enemy.y, 36, 9, tri('#9fd8ff', '#91ddff', '#ffd36a', tone)], [stage.player.x, stage.player.y, 53, 13, tri('#cfe8ff', '#e8bf86', '#ffe08a', tone)]] as const) {
    ctx.strokeStyle = color;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath(); ctx.ellipse(x, y, rx - i * 5, ry - i * 2, 0, t * .3 + i, t * .3 + i + Math.PI * 1.8); ctx.stroke();
    }
  }
  ctx.restore();
}

function shadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number) {
  ctx.fillStyle = 'rgba(20,30,50,0.32)';
  for (let y = -2; y <= 2; y++) { const hw = Math.round(w * Math.sqrt(1 - (y * y) / 6.5)); ctx.fillRect(cx - hw, cy + y, hw * 2, 1); }
}

// 使用固定色環，讓統領者的光環不會為連續變化的色相反覆烤圖。
const MOXU_AURA = Array.from({ length: 12 }, (_, i) => `hsl(${i * 30}, 90%, 68%)`);
const AURA_OFFSETS = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1]] as const;

// 懸浮生物有較長的漂移，重型生物腳跟留在地面。動作與技能共用定位矩形。
function restPose(m: MonView, clock: number) {
  const f = FORMS[m.form], still = { lift: 0, step: 0, breath: 0 };
  if (fx.reduce || m.ultimatePose || m.enter != null || m.lunge || m.shake || m.castingOracle || (!m.low && spriteIdle(f.sprite))) return still;
  const cycle = clock * (m.low ? 1.12 : 1.85 + f.stage * .12);
  const wave = Math.sin(cycle);
  if (m.low) return { lift: 0, step: 0, breath: Math.round(1.5*wave - 2) };
  switch (f.category) {
    case '水鳥': case '水母': case '抽象': case '神獸':
      return { lift: Math.round(2.4 * wave), step: Math.round(Math.cos(cycle * .5)), breath: 0 };
    case '魚類': case '海怪': case '龍':
      return { lift: Math.round(1.2 * wave), step: Math.round(1.5 * Math.cos(cycle * .5)), breath: 0 };
    case '機械': case '礦物':
      return { lift: Math.round(Math.max(0, wave)), step: 0, breath: 0 };
    default:
      return { lift: 0, step: 0, breath: Math.round(1.2 * wave) };
  }
}

function arrivalStars(ctx: CanvasRenderingContext2D, m: MonView, rect: Rect) {
  if (fx.reduce || m.enter === undefined) return;
  const f = FORMS[m.form];
  if (!m.mutant && f.rarity !== 'SSR' && !f.secret) return;
  const center = rect.x + rect.w / 2, level = rect.y + rect.w * .57;
  const color = m.mutant ? '#99ffed' : f.secret ? '#deb9ff' : '#ffda72';
  ctx.save();
  ctx.globalAlpha *= Math.sin(m.enter * Math.PI) * m.alpha;
  for (let i = 0; i < 9; i++) {
    const a = i * Math.PI * 2 / 9 + m.enter * (m.mutant ? .7 : .15);
    const d = rect.w * (.36 + .28 * m.enter);
    const x = Math.round(center + Math.cos(a) * d), y = Math.round(level + Math.sin(a) * d * .68);
    const ray = 1 + i % 3;
    pxLine(ctx, x - ray, y, x + ray, y, color);
    pxLine(ctx, x, y - ray - 1, x, y + ray + 1, '#fffbdf');
    if (m.mutant) pxLine(ctx, x - 1, y - 1, x + 1, y + 1, '#ffe0fa');
  }
  ctx.restore();
}

export function drawBattle(ctx: CanvasRenderingContext2D, t: number, dt: number, mons: (MonView | null)[], parts: Particle[], beams: Beam[], theme: ThemeId = 'day', bfx: BattleFx = {}) {
  // 畫面震動（減少特效時關掉）
  const reduce = fx.reduce;
  const q = reduce || bfx.opaqueCinematic ? 0 : Math.min(2.25, bfx.quake ?? 0);
  if (bfx.opaqueCinematic) view.wide = true;
  else {
    if (bfx.sunAndMoon) drawSunMoonSea(ctx, t, 1, bfx.celestial, bfx.stage);
    else drawBattleBg(ctx, t, theme, !!mons[2] && mons[2].alpha > 0, bfx.stage,bfx.sea,bfx.tide);
    if (bfx.sunAndMoon && bfx.tide) battleTide(ctx,bfx.tide,reduce?0:t,58,view.bleed,'#254077',true);
    if (bfx.field) drawFieldBack(ctx, t, bfx.field);
  }
  ctx.save();
  if (q > 0) ctx.translate(Math.round(Math.sin(t * 90) * q), 0);
  // 先算出每隻角色這一格實際畫在哪裡，技能特效用同一個矩形定位
  const pos = mons.map((m, i) => {
    if (!m || m.alpha <= 0) return null;
    const pose = m.ultimatePose;
    const forward = m.flip ? -1 : 1;
    const travel = (pose?.advance ?? 0) * forward;
    const sx = m.x + travel + m.lunge * forward + (!reduce && m.shake ? Math.round(Math.sin(t * 60) * 2) : 0) + (m.ox ?? 0);
    const idle = restPose(m, t + i * 1.7);
    const id = FORMS[m.form].sprite;
    const fr = m.castingOracle || reduce ? 0 : animFrame(id, t, i);
    const w = Math.round(spriteSize(id) * m.scale);
    const h = pose ? Math.round(w * pose.heightScale) : idle.breath ? Math.round(w + idle.breath) : undefined;
    const top = m.y - idle.lift + (m.oy ?? 0) - (pose?.lift ?? 0) + (h === undefined ? 0 : w - h);
    const x = sx + forward * idle.step;
    const sy = pose ? Math.max(0, Math.round(top)) : reduce ? Math.round(top) : spriteY(id, fr, top, m.scale);
    const rect={ x: Math.round(x), y: sy, w, h };
    return { sx: x, sy, fr, travel, rect: m.form==="origin"?originBounds(rect):rect };
  });
  const rects = pos.map((p) => p?.rect ?? null);
  bfx.fxLayer?.(ctx, 'back', rects);
  for (const [i, m] of mons.entries()) {
    if (!m || m.alpha <= 0) continue;
    const base = m.base ?? (i === 0 ? BATTLE.player : BATTLE.enemy);
    const w = Math.round((spriteSize(FORMS[m.form].sprite) / 48) * 15 * m.scale);
    const lift = Math.max(0, m.ultimatePose?.lift ?? 0);
    ctx.globalAlpha = m.alpha * (1 - Math.min(.42, lift / 86));
    shadow(ctx, base.x + Math.round(pos[i]!.travel), base.y, w - Math.round(Math.min(6, lift / 6)));
    ctx.globalAlpha = 1;
  }
  for (const [i, m] of mons.entries()) {
    if (!m || m.alpha <= 0) continue;
    const f = FORMS[m.form];
    const { sx, sy, fr, rect } = pos[i]!;
    // 軟光維持受擊前後的角色輪廓。
    const entranceLight = !reduce && m.enter !== undefined && m.enter < 0.26 ? 0.26 - m.enter : 0;
    const rc = recolorOf(m.form, m.mutant);
    if (!reduce && m.aura && (fx.quality !== 'standard' || m.aura === '#ff3040')) {
      const aura = m.form === 'tide_moxu' ? MOXU_AURA[Math.floor(t * 80 / 30) % MOXU_AURA.length] : m.aura;
      const n = spriteSize(f.sprite) * m.scale, pulse = (0.32 + 0.13 * Math.sin(t * 4 + i)) * (m.godHandCell == null ? 1 : 0.35);
      for (const [ox, oy] of AURA_OFFSETS) {
        drawSprite(ctx, f.sprite, PAL[f.pal], rect.x + ox, rect.y + oy, { f: fr, flip: m.flip, alpha: m.alpha * pulse, scale: m.scale, height: rect.h, idle: false, tint: aura });
      }
      if (Math.random() < dt * 7) parts.push({ x: sx + n * (0.15 + Math.random() * 0.7), y: sy + n * (0.5 + Math.random() * 0.4), vx: (Math.random() - 0.5) * 6, vy: -18 - Math.random() * 16, life: 0.9, max: 0.9, color: Math.random() < 0.5 ? aura : '#ffffff', size: Math.random() < 0.3 ? 2 : 1 });
    }
    if (m.phantoms && !m.tint) for (let k = m.phantoms - 1; k >= 0; k--) {
      const p = phantomPose(k, reduce ? 0 : t, m.flip, !!m.mirage);
      drawSprite(ctx, f.sprite, PAL[f.pal], rect.x + p.x, rect.y + p.y, { f: fr, flip: m.flip, alpha: m.alpha * p.alpha, scale: m.scale, height: rect.h, idle: false, tint: p.tint });
      drawSprite(ctx, f.sprite, PAL[f.pal], rect.x + p.x, rect.y + p.y, { f: fr, flip: m.flip, alpha: m.alpha * p.alpha * .6, scale: m.scale, height: rect.h, idle: false, recolor: rc });
    }
    arrivalStars(ctx, m, rect);
    const drewHand = m.godHandCell != null && drawGodHandCompanionSprite(ctx, m.godHandCell, rect, m.flip, m.alpha);
    let jelly=false;
    if(m.form==='origin'&&!m.tint){
      ctx.save();ctx.globalAlpha*=m.alpha;
      const wake = !reduce && m.awakening ? Math.min(1,(performance.now()-m.awakening.start)/m.awakening.duration) : 1;
      jelly=drawJelly(ctx,rect,m,reduce?0:t,dt,!!m.awake && wake>=.44,fr,spriteArt,reduce);
      if(m.materials)orbitCrystals(ctx,rect,reduce?0:t,m.materials,m.pulses,wake,reduce);
      ctx.restore();
    }
    if (!drewHand && !jelly) drawSprite(ctx, m.awake?'origin_awake':f.sprite, PAL[f.pal], rect.x, rect.y, { f: fr, flip: m.flip, alpha: m.alpha, scale: m.scale, height: rect.h, idle: false, tint: m.tint, recolor: rc });
    if (m.goldFlame && !m.tint) drawGoldFlame(ctx, f.sprite, PAL[f.pal], rect, { f: fr, flip: m.flip, alpha: m.alpha, recolor: rc });
    if (m.gelStacks && !m.tint) drawSprite(ctx, f.sprite, PAL[f.pal], rect.x, rect.y, { f:fr, flip:m.flip, alpha:m.alpha*(.12+.03*m.gelStacks), scale:m.scale, height:rect.h, idle:false, tint:"#af31fc" });
    const rim = Math.max(entranceLight, reduce ? 0 : Math.min(.22, m.flash));
    if (rim > 0 && !drewHand && !jelly && !m.tint) {
      drawSprite(ctx, f.sprite, PAL[f.pal], rect.x, rect.y, { f: fr, flip: m.flip, alpha: m.alpha * rim, scale: m.scale, height: rect.h, idle: false, tint: '#fff1d5' });
    }
    if (m.omenMarks?.length && m.form === 'oracle') {
      m.omenElapsed = (m.omenElapsed ?? 0) + dt;
      ctx.save(); ctx.globalAlpha *= m.alpha;
      drawOmen(ctx, m.omenMarks, m.omenElapsed, fr, pos[i]!.rect, m.flip);
      ctx.restore();
    }
  }
  bfx.fxLayer?.(ctx, 'front', rects);
  if (!reduce) for (const [i, m] of mons.entries()) {
    if (!m || m.alpha <= 0 || m.flash <= 0 || m.flash > .22) continue;
    const r = rects[i]!, progress = 1 - m.flash / .22;
    const cx = r.x + r.w * .5, cy = r.y + (r.h ?? r.w) * .57;
    const radius = 5 + progress * 14;
    ctx.globalAlpha = (1 - progress) * .85 * m.alpha;
    for (const [dx, dy] of [[-1, -.48], [-.82, .57], [.86, -.55], [1, .48]]) {
      pxLine(ctx, cx + dx * radius, cy + dy * radius, cx + dx * (radius + 5), cy + dy * (radius + 5), '#fff2cb');
      pxLine(ctx, cx + dx * (radius + 7), cy + dy * (radius + 7), cx + dx * (radius + 8), cy + dy * (radius + 8), '#ffd49c');
    }
    ctx.globalAlpha = 1;
  }
  for (const b of beams) {
    ctx.globalAlpha = Math.min(1, b.life * 4);
    for (let o = -1; o <= 1; o++) pxLine(ctx, b.x0, b.y0 + o, b.x1, b.y1 + o, o ? b.color : '#ffffff');
    b.life -= dt;
  }
  ctx.globalAlpha = 1;
  for (let i = beams.length - 1; i >= 0; i--) if (beams[i].life <= 0) beams.splice(i, 1);
  for (const p of parts) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g ?? 0) * dt; p.life -= dt;
    ctx.globalAlpha = Math.max(0, Math.min(1, (p.life / p.max) * 1.5));
    ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
  ctx.restore();
  if (bfx.field) drawFieldFront(ctx, t, dt, bfx.field, parts);
  // 光線停在畫面邊緣，中央保留兩隻夥伴的顏色和輪廓。
  if (!reduce && (bfx.flash ?? 0) > 0) {
    const glow = ctx.createLinearGradient(0, 0, 0, H);
    const color = bfx.flashColor ?? '#ffffff';
    glow.addColorStop(0, color);
    glow.addColorStop(.27, 'transparent');
    glow.addColorStop(.77, 'transparent');
    glow.addColorStop(1, color);
    ctx.save();
    ctx.globalAlpha = Math.min(.18, bfx.flash! * .45);
    ctx.fillStyle = glow;
    ctx.fillRect(-view.bleed, 0, W + view.bleed * 2, H);
    ctx.restore();
  }
}

// ── 場地特效 ──
function drawFieldBack(ctx: CanvasRenderingContext2D, t: number, id: string) {
  const L = -view.bleed, WW = W + view.bleed * 2;
  ctx.save();
  if (id === 'storm') { ctx.globalAlpha = 0.28; ctx.fillStyle = '#141a3a'; ctx.fillRect(L, 0, WW, H); }
  if (id === 'abyss') { ctx.globalAlpha = 0.42; ctx.fillStyle = '#120a2a'; ctx.fillRect(L, 0, WW, H); ctx.globalAlpha = 0.35; ctx.fillStyle = '#05020f'; for (let y = 0; y < H; y++) { const e = Math.max(0, 40 - y) + Math.max(0, y - 110); if (e) ctx.fillRect(L, y, WW, 1); } }
  if (id === 'lava') { ctx.globalAlpha = 0.24 + Math.sin(t * 2) * 0.05; ctx.fillStyle = '#ff4a1a'; ctx.fillRect(L, 60, WW, H - 60); ctx.globalAlpha = 0.5; ctx.fillStyle = '#ffb03a'; for (let x = L; x < W + view.bleed; x += 3) { if (Math.sin(x * 0.3 + t * 1.5) > 0.6) ctx.fillRect(x, 70 + ((x * 7) % 70), 2, 1); } }
  if (id === 'tide') { // 水位上漲：波浪線在畫面下半部起伏
    ctx.globalAlpha = 0.2; ctx.fillStyle = '#3a9be0'; ctx.fillRect(L, 98, WW, H - 98);
    for (const [yy, a] of [[98, 0.8], [112, 0.5], [126, 0.4]] as const) { ctx.globalAlpha = a; ctx.fillStyle = '#d8f4ff'; for (let x = L; x < W + view.bleed; x += 2) { const y = yy + Math.round(Math.sin(x * 0.09 + t * 2.2 + yy) * 2); ctx.fillRect(x, y, 2, 1); } }
  }
  if (id === 'aurora') { // 天空的極光帶
    for (let b = 0; b < 3; b++) {
      ctx.globalAlpha = 0.38 + Math.sin(t + b) * 0.08; ctx.fillStyle = ['#7fffd0', '#7fd8ff', '#c89aff'][b];
      for (let x = L; x < W + view.bleed; x += 2) { const y = 6 + b * 8 + Math.round(Math.sin(x * 0.04 + t * 0.8 + b) * 5); ctx.fillRect(x, y, 2, 5); }
    }
  }
  if (id === 'grid') { ctx.globalAlpha = 0.16; ctx.fillStyle = '#3affd0'; for (let x = (Math.floor(L / 16) * 16) + Math.round(t * 6) % 16; x < W + view.bleed; x += 16) ctx.fillRect(x, 50, 1, H - 50); for (let y = 54 + Math.round(t * 4) % 12; y < H; y += 12) ctx.fillRect(L, y, WW, 1); }
  if (id === 'grove') { ctx.globalAlpha = 0.16; ctx.fillStyle = '#7ee36a'; ctx.fillRect(L, 0, WW, H); ctx.globalAlpha = 0.3; ctx.fillStyle = '#fff6b0'; for (let i = 0; i < 4; i++) { const x = L + 30 + i * 70 + Math.round(Math.sin(t * 0.5 + i) * 6); for (let y = 0; y < 90; y += 2) ctx.fillRect(x + y * 0.3, y, 6, 2); } }
  ctx.restore();
}
function drawFieldFront(ctx: CanvasRenderingContext2D, t: number, dt: number, id: string, parts: Particle[]) {
  const L = -view.bleed, WW = W + view.bleed * 2, k = partMul();
  const spawn = (rate: number, mk: () => Particle) => { if (Math.random() < dt * rate * k) parts.push(mk()); };
  if (id === 'storm') {
    ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = '#c8d8ff';
    for (let i = 0; i < 40 * k; i++) { const x = (i * 37 + Math.floor(t * 220)) % (WW + 40) + L - 20, y = (i * 53 + Math.floor(t * 260)) % H; ctx.fillRect(x, y, 1, 4); }
    ctx.restore();
    if (!fx.reduce && (t % 4.3) < 0.08) { ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff8c0'; ctx.fillRect(L, 0, WW, H); ctx.globalAlpha = 1; }
  }
  if (id === 'fog') {
    ctx.save();
    for (let b = 0; b < 4; b++) { ctx.globalAlpha = 0.18; ctx.fillStyle = '#e4ecf6'; const y = 40 + b * 22, x = ((t * (6 + b * 3) + b * 70) % (WW + 120)) + L - 120; ctx.fillRect(Math.round(x), y, 120, 10); ctx.fillRect(Math.round(x) + 14, y - 3, 90, 16); }
    ctx.restore();
  }
  if (id === 'lava') spawn(26, () => ({ x: L + Math.random() * WW, y: H, vx: (Math.random() - 0.5) * 6, vy: -18 - Math.random() * 20, life: 2, max: 2, color: Math.random() < 0.5 ? '#ffb03a' : '#ff5a1a', size: 1 }));
  if (id === 'grove') spawn(10, () => ({ x: L + Math.random() * WW, y: -2, vx: 8 + Math.random() * 8, vy: 10 + Math.random() * 8, life: 6, max: 6, color: Math.random() < 0.5 ? '#7ee36a' : '#ffd0e8', size: 2 }));
  if (id === 'abyss') spawn(12, () => ({ x: L + Math.random() * WW, y: 60 + Math.random() * 80, vx: 0, vy: -4 - Math.random() * 4, life: 3, max: 3, color: Math.random() < 0.6 ? '#7a5ad0' : '#c89aff', size: 1 }));
  if (id === 'aurora') spawn(4, () => ({ x: L + Math.random() * WW, y: Math.random() * 40, vx: 0, vy: 3, life: 2.5, max: 2.5, color: '#ffffff', size: 1 }));
  if (id === 'grid') spawn(8, () => ({ x: L + Math.random() * WW, y: 50 + Math.random() * 90, vx: 0, vy: 0, life: 0.5, max: 0.5, color: Math.random() < 0.5 ? '#3affd0' : '#ffffff', size: 2 }));
  if (id === 'tide') spawn(5, () => ({ x: L + Math.random() * WW, y: 112 + Math.random() * 30, vx: 0, vy: -8, life: 1.2, max: 1.2, color: '#d8f4ff', size: 1 }));
}

export function burst(parts: Particle[], x: number, y: number, kind: 'hit' | 'splash' | 'buff' | 'heal' | 'beam' | 'faint', elem: Elem | null) {
  const col = elem ? ELEM[elem].color : '#ffffff';
  const n = Math.max(4, Math.round((kind === 'faint' ? 34 : 18) * partMul()));
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 24 + Math.random() * 56;
    if (kind === 'buff') parts.push({ x: x - 14 + Math.random() * 28, y: y + 12, vx: 0, vy: -26 - Math.random() * 20, life: 0.8, max: 0.8, color: i % 2 ? '#ffcf4a' : '#ffffff', size: 2 });
    else if (kind === 'heal') parts.push({ x: x - 14 + Math.random() * 28, y: y + 12, vx: 0, vy: -18 - Math.random() * 18, life: 0.9, max: 0.9, color: i % 2 ? '#7ee36a' : '#d6ffd0', size: i % 3 ? 1 : 2 });
    else if (kind === 'splash') parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, g: 140, life: 0.6, max: 0.6, color: i % 3 ? col : '#ffffff', size: 2 });
    else if (kind === 'faint') parts.push({ x: x - 16 + Math.random() * 32, y: y - 16 + Math.random() * 32, vx: (Math.random() - 0.5) * 20, vy: -10 - Math.random() * 30, life: 1, max: 1, color: i % 2 ? '#5ff1e0' : '#ffffff', size: 1 + (i % 2) });
    else parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4, max: 0.4, color: i % 2 ? col : '#ffffff', size: i % 4 ? 1 : 2 });
  }
  if ((kind === 'hit' || kind === 'splash' || kind === 'beam') && elem) elemBurst(parts, x, y, elem);
}
/** 屬性專屬的命中特效 */
export function elemBurst(parts: Particle[], x: number, y: number, e: Elem) {
  const n = Math.max(3, Math.round(14 * partMul())), r = Math.random;
  for (let i = 0; i < n; i++) {
    switch (e) {
      case 'fire': parts.push({ x: x - 10 + r() * 20, y: y + 4 - r() * 8, vx: (r() - 0.5) * 20, vy: -30 - r() * 40, life: 0.7, max: 0.7, color: ['#ffef7a', '#ffb03a', '#ff5a1a'][i % 3], size: i % 3 ? 1 : 2 }); break;
      case 'water': parts.push({ x, y, vx: (r() - 0.5) * 90, vy: -40 - r() * 50, g: 220, life: 0.8, max: 0.8, color: i % 2 ? '#7fd0ff' : '#ffffff', size: 2 }); break;
      case 'elec': { const a = r() * Math.PI * 2; for (let k = 0; k < 4; k++) parts.push({ x: x + Math.cos(a) * k * 4 + (r() - 0.5) * 3, y: y + Math.sin(a) * k * 4 + (r() - 0.5) * 3, vx: 0, vy: 0, life: 0.18 + k * 0.03, max: 0.3, color: k % 2 ? '#fff6a0' : '#ffd21a', size: 1 }); break; }
      case 'ice': parts.push({ x: x - 14 + r() * 28, y: y - 14 + r() * 20, vx: (r() - 0.5) * 30, vy: 10 + r() * 20, life: 0.9, max: 0.9, color: i % 2 ? '#dff8ff' : '#7fd8e8', size: 2 }); break;
      case 'grass': parts.push({ x, y, vx: (r() - 0.5) * 80, vy: -20 - r() * 30, g: 40, life: 1, max: 1, color: i % 2 ? '#7ee36a' : '#3aa84a', size: 2 }); break;
      case 'rock': parts.push({ x, y, vx: (r() - 0.5) * 100, vy: -50 - r() * 40, g: 260, life: 0.8, max: 0.8, color: i % 2 ? '#a08060' : '#6c5f50', size: 2 + (i % 2) }); break;
      case 'dark': parts.push({ x: x - 12 + r() * 24, y: y - 8 + r() * 16, vx: (r() - 0.5) * 14, vy: -6 - r() * 10, life: 1, max: 1, color: i % 2 ? '#5b3a9a' : '#2a1a4a', size: 3 }); break;
      case 'data': parts.push({ x: x - 16 + r() * 32, y: y - 16 + r() * 32, vx: 0, vy: 0, life: 0.2 + r() * 0.4, max: 0.6, color: ['#3affd0', '#ffffff', '#1fae9a'][i % 3], size: 2 + (i % 2) }); break;
      case 'fly': parts.push({ x: x - 20 + r() * 10, y: y - 12 + r() * 24, vx: 90 + r() * 60, vy: 0, life: 0.3, max: 0.3, color: '#ffffff', size: 1 }); break;
    }
  }
}

// ── 釣魚 ──
export type FishPhase = 'choose' | 'cast' | 'flying' | 'wait' | 'nibble' | 'bite' | 'hooked';
export interface ShadowView { x: number; size: 1 | 2 | 3; rarity?: import('../data/types').Rarity }
export interface FishView { sea?:Sea; hush?:number; phase: FishPhase; power: number; castT: number; bobX: number; shadows: ShadowView[]; sel: number; spot: string; theme?: ThemeId; ripple?: number }
const BOAT = { x: 46, y: 92 };
// 釣客：像素畫模板（每個字元一格）。坐在船上、面向右邊、手握釣竿
const FISHER = [
  '....oooooo......',
  '...oHHHHHHo.....',
  '..oHHLHHHHHo....',
  '..oHHHHHHHHo....',
  'oooobbbbbbboooo.',
  'ohhhhhhhhhhhhhho',
  '.oooKSSSSSSoooo.',
  '...oKSSSSeSo....',
  '...oKSSSSSSSo...',
  '...oKsSScSSo....',
  '....osSSSSo.....',
  '....ooYYYoo.....',
  '...oYYLYYYYo....',
  '..oYYLYYYYYYoo..',
  '..oYLYYYyYYSSSo.',
  '..oYYYYyyoooSSo.',
  '..oYYYYYyo..oo..',
  '..oYYYYYyo......',
  '..oyYYYYyo......',
  '..oyyyyyyo......',
  '..oPPPPPPPPPo...',
  '..oPPPPPPPPPPo..',
  '..oppppppppBBo..',
  '...ooooooooBBo..',
];
const FISHER_COL: Record<string, string> = {
  o: '#1b1a2e', H: '#e8c26a', h: '#b8903e', L: '#fff3b0', b: '#d23a5a', K: '#5a3a24', S: '#ffd9b8', s: '#e8a98a', e: '#1b1a2e', c: '#ff9a9a',
  Y: '#ffcf4a', y: '#d9962a', P: '#2a3a6a', p: '#1e2a50', B: '#3a2a20',
};
export const fisherCanvas = (blink: boolean) => cached(`fisher-${blink}`, 16, FISHER.length, (x) => {
  const art = sceneArt(blink ? 'fisher_blink' : 'fisher');
  if (art) { x.drawImage(art, 0, 0); return; }
  FISHER.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === '.') return;
    x.fillStyle = blink && ch === 'e' ? FISHER_COL.S : ch === 'L' && r >= 11 ? '#fff09a' : FISHER_COL[ch];
    x.fillRect(c, r, 1, 1);
  }));
  if (blink) { x.fillStyle = FISHER_COL.o; x.fillRect(9, 8, 1, 1); }
});
/** 釣竿握把的位置（相對於船） */
export const HAND = { dx: 14, dy: -14 };
function boat(ctx: CanvasRenderingContext2D, bob: number, lean = 0, lift = 0) {
  const x = BOAT.x, y = BOAT.y + bob;
  // 釣客（先畫，船身會蓋住腳）
  const blink = (performance.now() / 1000) % 4 < 0.14;
  const pose = cached(`fisher-pose-${Number(blink)}-${lean}`, 28, FISHER.length, c => {
    const fisher = fisherCanvas(blink);
    // 以髖部為支點移動肩膀，腳仍貼著船板。
    for (let row = 0; row < fisher.height; row++) {
      const shift = Math.round(lean * Math.max(0, 1 - row / 21));
      c.drawImage(fisher, 0, row, 16, 1, 6 + shift, row, 16, 1);
    }
  });
  ctx.drawImage(pose, x - 5, y - 28);
  const hx = x + HAND.dx + Math.round(lean / 3), hy = y + HAND.dy - lift;
  pxLine(ctx, hx - 4, y - 14, hx, hy, '#c28232');
  ctx.fillStyle = '#ffd9b8'; ctx.fillRect(hx - 1, hy, 3, 2);
  // 船身：深色外框、木板、亮邊
  ctx.fillStyle = '#2a160c'; ctx.fillRect(x - 33, y - 5, 70, 1); ctx.fillRect(x - 33, y - 4, 1, 4); ctx.fillRect(x + 36, y - 4, 1, 4);
  ctx.fillRect(x - 31, y + 3, 1, 3); ctx.fillRect(x + 34, y + 3, 1, 3); ctx.fillRect(x - 28, y + 6, 1, 2); ctx.fillRect(x + 31, y + 6, 1, 2); ctx.fillRect(x - 24, y + 8, 52, 1);
  ctx.fillStyle = '#c47a3e'; ctx.fillRect(x - 32, y - 4, 68, 1);
  ctx.fillStyle = '#8a5530'; ctx.fillRect(x - 32, y - 3, 68, 3);
  ctx.fillStyle = '#6a3c20'; ctx.fillRect(x - 30, y, 64, 3); ctx.fillRect(x - 27, y + 3, 58, 3); ctx.fillRect(x - 23, y + 6, 50, 2);
  ctx.fillStyle = '#4a2814'; ctx.fillRect(x - 27, y + 5, 58, 1); ctx.fillRect(x - 23, y + 7, 50, 1);
  ctx.fillStyle = '#e8e0c8'; ctx.fillRect(x - 26, y + 1, 54, 1);
  // 船頭的黃銅捲線器與纜繩。
  ctx.fillStyle = '#392d39'; ctx.fillRect(x + 22, y - 9, 8, 5); ctx.fillRect(x + 23, y - 11, 6, 6);
  ctx.fillStyle = '#d69a51'; ctx.fillRect(x + 24, y - 10, 4, 4);
  ctx.fillStyle = '#ffe7aa'; ctx.fillRect(x + 25, y - 9, 2, 2);
  pxLine(ctx, x + 29, y - 7, x + 34, y - 5, '#d7c49c');
  ctx.fillStyle = '#d23a5a'; ctx.fillRect(x - 24, y + 2, 4, 1); ctx.fillRect(x + 24, y + 2, 4, 1);
}
// 劇情沿用釣魚的小船與漁夫，可以在不同鏡位放置。
export function drawStoryFishingBoat(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x - BOAT.x, y - BOAT.y);
  boat(ctx, 0);
  const hx = BOAT.x + HAND.dx, hy = BOAT.y + HAND.dy;
  const tipY = hy - 9;
  pxLine(ctx, hx, hy, hx + 42, tipY, '#3a2a1a');
  pxLine(ctx, hx + 1, hy, hx + 43, tipY, '#e8d8a8');
  ctx.restore();
}
const SH_W = { 1: 12, 2: 20, 3: 32 } as const;
// 暗色海域的魚影和海水差不多暗：加一圈會呼吸的亮邊才看得到
const SHADOW_GLOW: Record<string, string> = { abyss: '#7fe6ff', cyber: '#ff9ef0', void: '#d6a8ff', night: '#9fd8ff' };
let shadowGlow: string | null = null;
function fishShadow(ctx: CanvasRenderingContext2D, x: number, y: number, size: 1 | 2 | 3, t: number, alpha = 0.45) {
  const w = SH_W[size], h = Math.max(2, Math.round(w * 0.2));
  const dir = Math.cos(t * 0.7) >= 0 ? 1 : -1;
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.translate(Math.round(x), Math.round(y)); ctx.scale(dir, 1);
  if (shadowGlow) {
    const a = ctx.globalAlpha;
    ctx.globalAlpha = Math.min(1, a * (1.5 + 0.4 * Math.sin(t * 3)));
    pxEllipse(ctx, 0, 0, w / 2 + 1, h + 1, () => shadowGlow!);
    const tail = -Math.floor(w / 2) - 1;
    ctx.fillStyle = shadowGlow;
    for (let i = 0; i < 5; i++) ctx.fillRect(tail - i, -i, 1, i * 2 + 1);
    ctx.globalAlpha = Math.min(1, a * 1.6);
  }
  pxEllipse(ctx, 0, 0, w / 2, h, () => '#061e46');
  ctx.fillStyle = '#061e46';
  const tail = -Math.floor(w / 2);
  for (let i = 0; i < 4; i++) ctx.fillRect(tail - i, -i, 1, i * 2 + 1);
  ctx.fillRect(0, -h - 1, 3, 2);
  ctx.restore();
}
function spotDecor(ctx: CanvasRenderingContext2D, spot: string, t: number) {
  if (spot === 'none') return;
  if (spot === 'deep') { ctx.fillStyle = 'rgba(4,16,48,0.28)'; ctx.fillRect(-view.bleed, 47, W + view.bleed * 2, H - 47); }
  if (spot === 'reef') {
    for (const [x, w] of [[150, 14], [232, 18]] as const) { ctx.fillStyle = '#6c5f50'; ctx.fillRect(x, 58, w, 4); ctx.fillStyle = '#8cc474'; ctx.fillRect(x + 2, 57, w - 4, 2); ctx.fillStyle = '#ff6b8a'; ctx.fillRect(x + 4, 55, 2, 2); ctx.fillStyle = '#ffb05a'; ctx.fillRect(x + w - 6, 55, 2, 2); }
  }
  if (spot === 'wreck') {
    const x = 236, sway = Math.round(Math.sin(t * 0.8));
    ctx.fillStyle = '#4a3020'; ctx.fillRect(x + sway, 30, 3, 32); ctx.fillRect(x - 8 + sway, 36, 18, 2);
    ctx.fillStyle = '#c8b898'; ctx.fillRect(x + 3 + sway, 32, 8, 6);
    ctx.fillStyle = '#3a2418'; ctx.fillRect(x - 14, 60, 30, 3);
  }
  if (spot === 'shallow') shallowBar(ctx, t); // 沙洲延伸到右側的延伸區，不會被切一刀
}

// 淺灘沙洲：不規則岸線、濕沙、會退的浪花和幾顆貝殼
function shallowBar(ctx: CanvasRenderingContext2D, t: number) {
  const right = W + view.bleed, wash = Math.round(Math.sin(t * 1.3) * 1.5);
  for (let y = 118; y < H; y++) {
    const k = y - 118;
    const edge = Math.round(236 - k * 3.4 + 4 * Math.sin(y * 0.55) + 2 * Math.sin(y * 1.7));
    // 淺水：沙洲外圍一圈透出來的淺綠
    ctx.fillStyle = 'rgba(150,226,214,0.55)'; ctx.fillRect(edge - 7, y, 7, 1);
    // 浪花：會前後推一點
    ctx.fillStyle = (y + Math.floor(t * 3)) % 3 === 0 ? '#f4fffb' : 'rgba(236,255,250,0.85)';
    ctx.fillRect(edge - 2 + wash, y, 3, 1);
    // 濕沙 → 乾沙
    ctx.fillStyle = '#d9bf86'; ctx.fillRect(edge + 1 + wash, y, 4, 1);
    ctx.fillStyle = k < 4 ? '#eed9a2' : '#f4e0ab'; ctx.fillRect(edge + 5 + wash, y, right - edge - 5, 1);
  }
  // 沙粒和陰影
  ctx.fillStyle = '#d8c08b';
  for (const [x, y] of [[214, 132], [228, 127], [241, 138], [252, 124], [205, 140], [233, 141], [247, 131], [222, 136]] as const) ctx.fillRect(x, y, 1, 1);
  ctx.fillStyle = '#fff4d0';
  for (const [x, y] of [[219, 130], [238, 134], [250, 140], [230, 124]] as const) ctx.fillRect(x, y, 1, 1);
  // 貝殼和小石頭
  ctx.fillStyle = '#f2a3a0'; ctx.fillRect(226, 132, 3, 2); ctx.fillStyle = '#c86f78'; ctx.fillRect(227, 133, 1, 1);
  ctx.fillStyle = '#9a8f80'; ctx.fillRect(244, 127, 3, 2); ctx.fillStyle = '#c3b8a5'; ctx.fillRect(244, 127, 2, 1);
}

export function drawFishing(ctx: CanvasRenderingContext2D, t: number, _dt: number, v: FishView) {
  const theme = v.theme ?? 'day';
  shadowGlow = SHADOW_GLOW[theme] ?? null;
  view.wide = true;
  const water=v.sea ? 70 : paintSeascape(ctx,t,theme,view.bleed);
  if(v.sea) hiddenSea(ctx,v.sea,t,view.bleed);
  else {
    drawTimeTint(ctx, t, water, true, DARK_THEMES.has(theme));
    spotDecor(ctx, v.spot, t);
  }
  if(v.hush!==undefined) leviathan(ctx,v.hush);
  const rocking=v.hush!==undefined && !fx.reduce && v.hush>2.3 && v.hush<5;
  const bob = Math.round(rocking?3*Math.sin(v.hush!*11):Math.sin(t*1.5));
  // 魚群的漣漪：標出選取的拋竿目標
  if (v.ripple && (v.phase === 'choose' || v.phase === 'cast')) {
    const rx = Math.round(v.ripple), ry = 83;
    for (let k = 0; k < 3; k++) {
      const r = ((t * 7 + k * 6) % 18) + 3, a = 1 - r / 21;
      ctx.globalAlpha = Math.min(0.55, a);
      for (let i = 0; i < 48; i++) { const an = (i / 48) * Math.PI * 2; if (i % 4 === 0) continue; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(rx + Math.cos(an) * r), Math.round(ry + Math.sin(an) * r * 0.32), 2, 1); }
    }
    ctx.globalAlpha = 1;
    if (Math.floor(t * 3) % 2) { ctx.fillStyle = '#e8fbff'; ctx.fillRect(rx - 4, ry - 3, 1, 1); ctx.fillRect(rx + 3, ry - 5, 1, 1); }
  }
  // 魚影
  v.shadows.forEach((sh, i) => {
    const unusual = sh.rarity === 'SSR' || sh.rarity === 'S';
    const swim = t * .7 + i * 2;
    const x = Math.round(sh.x + Math.sin(swim) * (unusual ? 9 : 6));
    const y = Math.round(82 + Math.sin(t * 1.6 + i) * (unusual ? 4 : 2));
    if (v.phase === 'choose' || v.phase === 'cast') {
      fishShadow(ctx, x, y, sh.size, swim / .7);
      if (unusual) {
        // 稀有魚影尾端拖著螢光浮游生物，保留種類揭曉的驚喜。
        for (let k = 0; k < 7; k++) {
          const p = ((fx.reduce ? 0 : t * .73) + k / 7) % 1;
          const dx = Math.cos(swim - p * .5) * (14 + p * 12);
          const dy = Math.round(Math.sin(k * 7) * 3 - p * 8);
          ctx.fillStyle = k % 2 ? '#fff8b4' : '#c0fff8';
          ctx.fillRect(Math.round(x - dx), y + dy, p < .3 ? 2 : 1, 1);
        }
      }
      if (i === v.sel) {
        const ax = x, ay = Math.round(y - 14 - Math.abs(Math.sin(t * 4)) * 3);
        ctx.fillStyle = '#ffcf4a'; ctx.fillRect(ax - 3, ay, 7, 2); ctx.fillRect(ax - 2, ay + 2, 5, 1); ctx.fillRect(ax - 1, ay + 3, 3, 1); ctx.fillRect(ax, ay + 4, 1, 1);
      }
    } else if (i === v.sel && v.phase !== 'hooked') {
      fishShadow(ctx, v.bobX + Math.sin(t * 2) * 3, 72 + Math.sin(t * 2) * 1, sh.size, t, 0.5);
    } else if (i !== v.sel) {
      fishShadow(ctx, sh.x + (sh.x > v.bobX ? 1 : -1) * Math.min(24, v.castT * 40), y, sh.size, t, 0.18);
    }
  });
  const pulling = v.phase === 'bite' || v.phase === 'hooked';
  const lean = pulling ? -5 : v.phase === 'cast' ? -Math.round(v.power * 5) : v.phase === 'flying' ? 3 : 0;
  const lift = pulling ? 3 : Math.max(0, -lean);
  boat(ctx, bob, lean, lift);
  const hx = BOAT.x + HAND.dx + Math.round(lean / 3), hy = BOAT.y + HAND.dy + bob - lift;
  let tipX = hx + (pulling ? 32 : 42), tipY = hy - (pulling ? 39 : 34);
  if (v.phase === 'cast') { const k = v.power; tipX = hx + 40 - k * 50; tipY = hy - 34 - k * 4; }
  // 拉力來自魚影體型，竿尾和浮標沿同一個節拍受力。
  const size = v.shadows[v.sel]?.size ?? 1;
  const tug = pulling ? (fx.reduce ? .5 : .5 + .5 * Math.sin(t * 13)) * size : 0;
  const bend = pulling ? 5 + tug * 2 : v.phase === 'nibble' ? 2 : 0;
  tipY += Math.round(tug * 2);
  let rx = hx, ry = hy;
  for (let i = 1; i <= 8; i++) {
    const k = i / 8, arc = 4 * k * (1 - k) * bend;
    const x = Math.round(hx + (tipX - hx) * k - arc * .42);
    const y = Math.round(hy + (tipY - hy) * k - arc);
    pxLine(ctx, rx, ry, x, y, '#3a2a1a');
    pxLine(ctx, rx + 1, ry, x + 1, y, i === 2 || i === 7 ? '#ef9256' : '#ffe6ad');
    rx = x; ry = y;
  }
  if (v.phase !== 'cast' && v.phase !== 'choose') {
    const wy = water + 9;
    let bx = Math.round(v.bobX + tug * 1.5), by = wy;
    if (pulling && !fx.reduce) {
      for (let i = 0; i < 6 + size * 2; i++) {
        const k = (t * 2.8 + i * .31) % 1;
        const sx = Math.round(bx + (i % 2 ? 1 : -1) * (2 + k * (7 + size * 2)));
        const sy = Math.round(wy + 3 - k * (1 - k) * (15 + i * 2));
        ctx.fillStyle = i % 3 ? '#e7fbff' : '#99e9fb';
        ctx.fillRect(sx, sy, 1, k < .4 ? 2 : 1);
      }
    }
    if (v.phase === 'flying') { const k = Math.min(1, v.castT / 0.6); bx = tipX + (v.bobX - tipX) * k; by = tipY + (wy - tipY) * k - Math.sin(k * Math.PI) * 30; }
    const dip = v.phase === 'bite' ? (Math.floor(t * 12) % 2 ? 3 : 1) : v.phase === 'nibble' ? (Math.floor(t * 8) % 2) : 0;
    by += dip + (v.phase === 'wait' ? Math.round(Math.sin(t * 2.2) * 0.6) : 0);
    ctx.globalAlpha = 0.85;
    const midX = Math.round((tipX + bx) / 2);
    const slack = v.phase === 'wait' ? 5 : v.phase === 'nibble' ? 2 : 0;
    const midY = Math.round((tipY + by) / 2) + slack;
    pxLine(ctx, tipX, tipY, midX, midY, '#ffffff');
    pxLine(ctx, midX, midY, bx + 1, by, '#ffffff');
    ctx.globalAlpha = 1;
    if (v.phase !== 'bite') {
      ctx.fillStyle = '#ff3a4a'; ctx.fillRect(bx, by, 3, 2);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, by + 2, 3, 1);
    }
    if (v.phase !== 'flying') { ctx.fillStyle = 'rgba(255,255,255,0.7)'; const r = 4 + ((t * 6) % 6); ctx.fillRect(Math.round(bx + 1 - r), wy + 3, 2, 1); ctx.fillRect(Math.round(bx + r), wy + 3, 2, 1); }
    if (v.phase === 'nibble') {
      ctx.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) ctx.fillRect(bx - 3 + i * 3, by - 8, 2, 2);
    }
    if (v.phase === 'bite') {
      const qx = bx - 5, qy = by - 22;
      ctx.fillStyle = '#141a33'; ctx.fillRect(qx - 1, qy - 1, 15, 16);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(qx, qy, 13, 14);
      ctx.fillStyle = '#e8304a'; ctx.fillRect(qx + 5, qy + 2, 3, 6); ctx.fillRect(qx + 5, qy + 10, 3, 2);
    }
  }
}

// 收服用的泡泡網：wob 為晃動角度（-1～1）
export function drawNet(ctx: CanvasRenderingContext2D, cx: number, cy: number, wob: number, glow = 0) {
  const r = 11, ox = Math.round(wob * 4), R = r + 1.5;
  // 深色外框與網線陰影，讓網子在亮背景和白色血條框前都看得清楚
  for (let y = -r - 2; y <= r + 2; y++) for (let x = -r - 2; x <= r + 2; x++) {
    const d = x * x + y * y;
    if (d > R * R) continue;
    const px = cx + x + Math.round((wob * (y + r)) / 6), py = cy + y;
    let c: string;
    if (d > r * r) c = '#141a33';
    else if (d > (r - 1.2) * (r - 1.2)) c = '#ffffff';
    else if ((x + y + 40) % 5 === 0 || (x - y + 40) % 5 === 0) c = '#e8fbff';
    else if ((x + y + 39) % 5 === 0 || (x - y + 39) % 5 === 0) c = 'rgba(20,26,51,0.75)';
    else c = 'rgba(40,110,170,0.4)';
    if (x < -3 && y < -3 && d < 30 && d > 12) c = '#ffffff';
    ctx.fillStyle = c; ctx.fillRect(px, py, 1, 1);
  }
  ctx.fillStyle = '#141a33'; ctx.fillRect(cx - 3 + ox, cy - r - 3, 7, 5);
  ctx.fillStyle = '#ffcf4a'; ctx.fillRect(cx - 2 + ox, cy - r - 2, 5, 3);
  if (glow > 0) {
    ctx.fillStyle = `rgba(255,236,150,${glow})`;
    for (let a = 0; a < 12; a++) { const an = (a / 12) * Math.PI * 2, rr = r + 4 + glow * 6; ctx.fillRect(Math.round(cx + Math.cos(an) * rr), Math.round(cy + Math.sin(an) * rr), 2, 2); }
  }
}

// ── 標題：安靜的夕陽海面與一艘小船 ──
// 首頁把帆船移到選單右側，Ren 的落腳點與船共用同一條水平線。
export const titleRenBerth = (wideEnglishMenu: boolean) => {
  const boatX = wideEnglishMenu ? 224 : 221;
  return { boatX, deckX: boatX - 10 };
};
export const titleBoatDeckY = (t: number) => 101 + Math.round(Math.sin(t * 1.1));

export function drawTitle(ctx: CanvasRenderingContext2D, t: number) {
  drawTitleScene(ctx, t, 186);
}

export function drawTitleWithRen(ctx: CanvasRenderingContext2D, t: number, boatX: number) {
  drawTitleScene(ctx, t, boatX);
}

function drawTitleScene(ctx: CanvasRenderingContext2D, t: number, x: number) {
  drawSea(ctx, t, 'sunset');
  // 遠處的雙鰭破浪，鷗群沿著牠的航跡掠過。
  const time = fx.reduce ? 8 : t;
  const finX = W + view.bleed + 34 - Math.floor(time * 6 % (W + 2 * view.bleed + 68));
  const finY = 81 + Math.round(Math.sin(time) * 2);
  ctx.save();
  ctx.translate(finX, finY);
  pixelShape(ctx, '#4a305c', [[-22, 0], [-12, -3], [-4, -4], [6, -13], [5, -5], [8, -3], [20, 0]]);
  pixelShape(ctx, '#72416a', [[-6, -3], [6, -13], [0, -4]]);
  pixelShape(ctx, '#49305c', [[18, 0], [26, -4], [24, 0]]);
  pxLine(ctx, -23, 0, -14, 0, '#ffe5a8');
  pxLine(ctx, 9, 1, 30, 1, '#ffd7a8');
  ctx.restore();
  for (let i = 0; i < 4; i++) {
    const x = finX + 5 * i, y = 56 + (i * 7 % 12) + Math.round(Math.sin(time + i) * 2);
    const wing = Math.round(1.4 * Math.sin(time * 4 + i));
    pxLine(ctx, x - 2, y + wing, x, y, '#442f5c');
    pxLine(ctx, x, y, x + 2, y + wing, '#442f5c');
  }
  const y = titleBoatDeckY(t);
  ctx.save();
  ctx.translate(x, y);
  pixelShape(ctx, '#24203a', [[-23, -1], [23, -1], [18, 5], [13, 9], [-13, 9], [-19, 5]]);
  pixelShape(ctx, '#654157', [[-22, 0], [22, 0], [19, 3], [10, 5], [-17, 5]]);
  pixelShape(ctx, '#deb083', [[-23, -2], [24, -2], [22, 0], [-22, 0]]);
  pxLine(ctx, 0, -1, 0, -31, '#2c253c');
  pxLine(ctx, 1, -2, 1, -31, '#ce9b72');
  pixelShape(ctx, '#ffdfaa', [[2, -28], [22, -7], [2, -7], [5, -12]]);
  pixelShape(ctx, '#c38787', [[2, -28], [9, -16], [12, -8], [2, -7], [5, -12]]);
  pxLine(ctx, 2, -7, 22, -7, '#75546b');
  pxLine(ctx, -17, -2, 0, -27, '#533850');
  pxLine(ctx, -20, 7, -28, 9, '#da9d83');
  pxLine(ctx, 18, 6, 27, 8, '#e8b589');
  ctx.fillStyle = '#ffc58d45';
  ctx.fillRect(-18, 11, 32, 1);
  ctx.fillRect(-10, 14, 22, 1);
  ctx.restore();
}

// ── 選初始夥伴：三座礁石台 ──
export const PEDESTALS = [{ x: 56, y: 104 }, { x: 128, y: 98 }, { x: 200, y: 104 }];
export function drawStarterScene(ctx: CanvasRenderingContext2D, t: number, forms: (string | null)[], sel: number) {
  drawSea(ctx, t, 'day');
  PEDESTALS.forEach((p, i) => {
    foamRing(ctx, p.x, p.y + 1, 38, 9, t + i, '#f2fdff');
    ctx.drawImage(reef(), p.x - 40, p.y - 13);
    const id = forms[i];
    if (!id) return;
    if (i === sel) {
      ctx.fillStyle = '#ffcf4a';
      const r = 26 + Math.sin(t * 4) * 1.5;
      for (let a = 0; a < 60; a++) { if (a % 3 === 0) continue; const an = (a / 60) * Math.PI * 2; ctx.fillRect(Math.round(p.x + Math.cos(an) * r), Math.round(p.y + Math.sin(an) * 6), 1, 1); }
    }
    const f = FORMS[id], n = spriteSize(f.sprite);
    const jump = i === sel ? Math.round(Math.abs(Math.sin(t * 3)) * -4) : 0;
    shadow(ctx, p.x, p.y, 13);
    drawSprite(ctx, f.sprite, PAL[f.pal], p.x - n / 2, p.y - n + 3 + jump, { f: animFrame(f.sprite, t, i), alpha: i === sel ? 1 : 0.85, recolor: recolorOf(id) });
  });
}

// ── 港口：棧橋、燈塔、棲息灣裡游動的夥伴 ──
export function drawPort(ctx: CanvasRenderingContext2D, t: number, bay: { id: string; mutant?: boolean }[], story = false, portrait = false) {
  if (story) drawSea(ctx, t, 'sunset');
  else { paintSeascape(ctx, t, 'day', view.bleed); view.wide = true; }
  // 遠方的補給船在燈塔後方通過。
  if (!story) {
    const ferry = Math.floor((t * 3 + 163) % (W + 2 * view.bleed + 54)) - 26 - view.bleed;
    ctx.fillStyle = '#f6fff3';
    ctx.fillRect(ferry - 9, 56, 13, 1);
    ctx.fillRect(ferry - 15, 57, 4, 1);
    ctx.fillStyle = '#50677b'; ctx.fillRect(ferry, 53, 22, 2); ctx.fillRect(ferry + 3, 55, 17, 2);
    ctx.fillStyle = '#eacda2'; ctx.fillRect(ferry + 4, 49, 7, 4);
    ctx.fillStyle = '#ae6253'; ctx.fillRect(ferry + 6, 46, 2, 3);
  }
  // 燈塔
  // 橫式左方是港口選單，讓塔台和碼頭工人出現在可見的海岸。
  const besideMenu = !story && !portrait;
  const lx = besideMenu ? 165 : 30;
  ctx.save();
  if (story) ctx.translate(0, 17);
  pixelShape(ctx, '#415766', [[lx - 15, 60], [lx - 10, 53], [lx + 8, 52], [lx + 15, 59], [lx + 18, 61], [lx - 14, 62]]);
  for (let y = 16; y < 53; y++) {
    const w = Math.round(5 + (y - 14) * .1), band = Math.floor(y / 7) % 2 === 0;
    ctx.fillStyle = band ? '#d77565' : '#fff1d7'; ctx.fillRect(lx - w, y, w * 2, 1);
    ctx.fillStyle = band ? '#ab5457' : '#c0c9d0'; ctx.fillRect(lx + 2, y, w - 2, 1);
  }
  ctx.fillStyle = '#405463'; ctx.fillRect(lx - 7, 14, 14, 2);
  ctx.fillStyle = '#333b4c'; ctx.fillRect(lx - 6, 8, 12, 7);
  pixelShape(ctx, '#594357', [[lx - 8, 9], [lx, 3], [lx + 8, 9]]);
  ctx.fillStyle = '#ffe6a0'; ctx.fillRect(lx - 4, 10, 8, 3);
  ctx.fillStyle = '#b99173'; ctx.fillRect(lx, 10, 1, 3);
  ctx.fillStyle = '#435b66'; ctx.fillRect(lx - 1, 25, 3, 4); ctx.fillRect(lx - 1, 41, 3, 5);
  // 光錐：網點由燈室往外變疏，亮度隨燈的轉動起伏
  lightCone(ctx, lx + 4, 11.5, -0.04, 46, 0.14, .55 + .4 * Math.max(0, Math.sin(t * 1.2)));
  ctx.fillStyle = '#fff6d0'; ctx.fillRect(lx - 3, 10, 6, 2);
  ctx.restore();
  if (story) {
    ctx.fillStyle = '#4b3f59'; ctx.fillRect(12, 72, 35, 4);
    ctx.fillStyle = '#342f4c'; ctx.fillRect(6, 76, 46, 3);
    ctx.save(); ctx.translate(0, -8);
  }
  if (besideMenu) {
    ctx.save();
    ctx.translate(70, 7);
  }
  // 棧橋
  ctx.fillStyle = '#976141'; ctx.fillRect(0, 118, 140, 4);
  for (let x = 4; x < 140; x += 12) { ctx.fillStyle = '#4a2a14'; ctx.fillRect(x, 122, 3, story ? 30 : 22); }
  ctx.fillStyle = '#cb9358'; for (let x = 0; x < 140; x += 6) ctx.fillRect(x, 116, 5, 2);
  // 倉庫
  ctx.fillStyle = '#b98056'; ctx.fillRect(4, 96, 40, 20); ctx.fillStyle = '#d96b55'; for (let i = 0; i < 9; i++) ctx.fillRect(0 + i * 2, 96 - i, 48 - i * 4, 1);
  ctx.fillStyle = '#3a2418'; ctx.fillRect(19, 104, 9, 12); ctx.fillStyle = '#ffe48a'; ctx.fillRect(8, 102, 6, 5); ctx.fillRect(33, 102, 6, 5);
  // 吊臂、吊鉤與等待裝船的木箱。
  ctx.fillStyle = '#493b40'; ctx.fillRect(61, 83, 3, 33);
  pxLine(ctx, 62, 84, 88, 68, '#594646'); pxLine(ctx, 62, 89, 88, 70, '#ae7959');
  pxLine(ctx, 62, 83, 88, 70, '#e2ab6a');
  const hook = 87 + Math.round(Math.sin(t * .6) * 2);
  pxLine(ctx, 87, 70, 87, hook, '#394b53'); ctx.fillRect(87, hook, 3, 1);
  for (const [cx, cy] of [[49, 109], [58, 109], [53, 102]]) {
    ctx.fillStyle = '#653f30'; ctx.fillRect(cx, cy, 9, 7);
    ctx.fillStyle = '#c48c53'; ctx.fillRect(cx + 1, cy + 1, 7, 5);
    pxLine(ctx, cx + 1, cy + 5, cx + 7, cy + 1, '#966339');
  }
  if (story) ctx.restore();
  else {
    // 搬運工在吊臂和碼頭間往返，去程帶著補給箱。
    const cycle = fx.reduce ? 2 : t % 14;
    const phase = Math.min(1, Math.max(0, (7 - Math.abs(cycle - 7) - .5) / 6));
    const step = phase > 0 && phase < 1 ? Math.floor(t * 4) % 2 : 0;
    ctx.save();
    ctx.translate(75 + Math.round(phase * (besideMenu ? 29 : 51)), 115);
    if (cycle > 7) ctx.scale(-1, 1);
    ctx.fillStyle = '#34263a';
    ctx.fillRect(-2 - step, -3, 2, 4);
    ctx.fillRect(1 + step, -3, 2, 4);
    ctx.translate(0, -step);
    ctx.fillStyle = '#244067'; ctx.fillRect(-3, -9, 6, 7);
    ctx.fillStyle = '#e4f2eb'; ctx.fillRect(-3, -8, 6, 2);
    ctx.fillStyle = '#ffbd86'; ctx.fillRect(-2, -13, 5, 4);
    ctx.fillStyle = '#292340'; ctx.fillRect(1, -12, 1, 2);
    ctx.fillStyle = '#ee6549'; ctx.fillRect(-3, -15, 5, 3); ctx.fillRect(2, -13, 3, 1);
    if (cycle <= 7) {
      ctx.fillStyle = '#653f30'; ctx.fillRect(2, -9, 7, 6);
      ctx.fillStyle = '#dda361'; ctx.fillRect(3, -8, 5, 4);
      ctx.fillStyle = '#ffeac0'; ctx.fillRect(5, -8, 1, 4);
    }
    ctx.restore();
  }
  if (besideMenu) ctx.restore();
  drawHarborPartners(ctx, t, bay, portrait ? [[114, 79], [158, 76], [202, 79], [223, 116]] : [[161, 83], [201, 72], [235, 80], [198, 106], [235, 116]]);
}

export function drawBay(ctx: CanvasRenderingContext2D, t: number, bay: { id: string; mutant?: boolean }[], portrait = false) {
  paintSeascape(ctx, t, 'day', view.bleed);
  view.wide = true;
  const shore = cached('bay-tidal-pool', W, H, x => {
    for (let y = 59; y < H; y++) {
      const edge = Math.round(112 - (y - 59) * .85 + 8 * Math.sin(y / 12));
      x.fillStyle = y < 93 ? '#6ecbb8' : '#98dbc5'; x.fillRect(edge, y, W - edge, 1);
      x.fillStyle = '#4aacb5'; x.fillRect(edge - 9, y, 9, 1);
      if (y > 100) {
        const sand = edge + Math.round((H - y) * 2.6 + 7 * Math.sin(y / 8));
        x.fillStyle = '#b5ddcc'; x.fillRect(sand - 3, y, 5, 1);
        x.fillStyle = y < 120 ? '#e3d7a1' : '#f7e0a7'; x.fillRect(sand + 2, y, W - sand - 2, 1);
        if (y % 3 === 0) { x.fillStyle = '#fff0bf'; x.fillRect(sand, y, 5, 1); }
      }
    }
    const rng = seeded(319);
    for (let i = 0; i < 80; i++) {
      const cx = Math.floor(rng() * W), cy = 79 + Math.floor(rng() * 65);
      if (cx < 120 - (cy - 59) * .85) continue;
      x.fillStyle = cy > 123 ? '#dbc795' : '#d0ede2';
      x.fillRect(cx, cy, 2 + Math.floor(rng() * 4), 1);
    }
    for (const [cx,cy,rx] of [[28,94,16],[66,112,12],[103,86,8],[209,69,13]]) {
      pxEllipse(x,cx,cy,rx,4,()=> '#649590');
      pxEllipse(x,cx-1,cy-2,rx-2,3,()=> '#b7cfb3');
    }
  });
  drawWideBg(ctx, shore);
  for (const [cx,cy] of [[28,98],[65,116],[104,90]]) {
    const shift = Math.round(Math.sin(t + cx) * 3);
    ctx.fillStyle = '#cae4cf'; ctx.fillRect(cx + shift, cy, 7, 1);
  }
  drawHarborPartners(ctx, t, bay, portrait ? [[49, 84], [97, 68], [147, 85], [197, 69], [224, 112], [178, 119], [109, 115], [65, 121]] : [[26, 73], [65, 63], [43, 110], [81, 105]]);
}

function drawHarborPartners(ctx: CanvasRenderingContext2D, t: number, bay: { id: string; mutant?: boolean }[], positions: [number, number][]) {
  positions.map(([x, y], i) => ({ x, y, mon: bay[i], i })).sort((a, b) => a.y - b.y).forEach(({ x, y, mon, i }) => {
    if (!mon) return;
    const f = FORMS[mon.id];
    if (!f) return;
    const n = miniSize(f.sprite);
    const clock = fx.reduce ? 0 : t;
    const phase = (clock + Math.floor(i / 2) * 6) % 18;
    const rest = phase > 13;
    const paired = !!bay[i ^ 1] && !!positions[i ^ 1];
    const chase = paired && phase < 9;
    const wave = chase ? phase * .7 - (i % 2 ? .5 : 0) : clock * .46 + i * 1.7;
    const range = Math.min(7, (40 - n) / 2);
    const cx = x + Math.round(Math.sin(wave) * range * (rest ? .12 : 1));
    const cy = y + Math.round(Math.sin(clock * (rest ? .75 : 1.8) + i) * (rest ? 1 : 3));
    if (rest && !fx.reduce) {
      const z = cy - n / 2 - 3 - Math.floor(clock * 3 % 6);
      pxLine(ctx, cx, z - 3, cx + 3, z - 3, '#ffffde');
      pxLine(ctx, cx + 3, z - 3, cx, z, '#ffffde');
      pxLine(ctx, cx, z, cx + 3, z, '#ffffde');
    }
    shadowMini(ctx, cx, cy + n / 2 - 1, n);
    drawSpriteMini(ctx, f.sprite, PAL[f.pal], Math.round(cx - n / 2), Math.round(cy - n / 2),
      { f: rest ? 4 : animFrame(f.sprite, clock, i), flip: chase ? Math.cos(wave) < 0 : i % 2 === 1, recolor: recolorOf(mon.id, mon.mutant) });
  });
}
function shadowMini(ctx: CanvasRenderingContext2D, cx: number, cy: number, n: number) {
  ctx.fillStyle = 'rgba(6,30,70,0.28)'; ctx.fillRect(Math.round(cx - n * 0.35), Math.round(cy), Math.round(n * 0.7), 1);
}

// ── 海圖：俯視的航線 ──
export type NodeKind = 'fish' | 'elite' | 'treasure' | 'camp' | 'shop' | 'event' | 'portal' | 'boss' | 'crew';
export interface ChartNode { kind: NodeKind; ghost?: unknown }
export function chartPos(step: number, idx: number, n: number): [number, number] {
  const x = 16 + step * 25, ys = n === 1 ? [60] : n === 2 ? [42, 80] : [30, 60, 90];
  return [x, ys[idx] + (step % 2 ? 4 : -2)];
}
const CHART_COL: Record<string, { sea: string[]; land: [string, string]; sand: string; foam: string }> = {
  day: { sea: ['#1768a8', '#258fc5', '#58c8df', '#a2ebec'], land: ['#7dc272', '#56a565'], sand: '#f7dfa6', foam: '#f0ffff' },
  ice: { sea: ['#285987', '#4e99d3', '#9fd9f1', '#e4f8ff'], land: ['#ffffff', '#eaf4ff'], sand: '#b9ddf1', foam: '#fffaff' },
  lava: { sea: ['#5c263f', '#874055', '#ba624e', '#ec946a'], land: ['#83454c', '#633b47'], sand: '#ffaf73', foam: '#ffda9f' },
  forest: { sea: ['#15635c', '#238777', '#62bf9b', '#a4e1ba'], land: ['#58a456', '#398c51'], sand: '#d6e5a5', foam: '#edfff0' },
  void: { sea: ['#3e2a76', '#5b419a', '#8964bb', '#c296e2'], land: ['#6e559f', '#563e86'], sand: '#c29be5', foam: '#e8bffb' },
  core: { sea: ['#1c6084', '#278ea4', '#64bccb', '#9ff2e9'], land: ['#397a97', '#286884'], sand: '#98e6dc', foam: '#d3fff3' },
  cyber: { sea: ['#362e79', '#60509d', '#9d72c2', '#e69ed4'], land: ['#655092', '#504787'], sand: '#a4ddf4', foam: '#ffd1f2' },
  abyss: { sea: ['#20395e', '#2b5a85', '#4581a9', '#76b9d1'], land: ['#426481', '#315573'], sand: '#81b2c3', foam: '#bff3f7' },
};
function chartBase(route: ChartNode[][], seed: number, theme = 'day') {
  const C = CHART_COL[theme] ?? CHART_COL.day;
  return cached('chart-' + seed + theme, W, H, (x) => {
    const img = x.createImageData(W, H), r = seeded(seed % 9973);
    const isl: { cx: number; cy: number; rr: number }[] = [];
    route.forEach((opts, i) => opts.forEach((_, j) => { const [cx, cy] = chartPos(i, j, opts.length); isl.push({ cx, cy, rr: i === route.length - 1 ? 11 : 6 + r() * 2 }); }));
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      let dmin = 99;
      for (const s2 of isl) dmin = Math.min(dmin, Math.hypot(xx - s2.cx, (y - s2.cy) * 1.3) - s2.rr);
      const shallow = Math.max(0, Math.min(1, 1 - dmin / 22));
      const deep = 0.5 + 0.5 * Math.sin(xx * 0.03 + y * 0.05) * Math.cos(y * 0.04 - xx * 0.01);
      let c = ditherGrad(C.sea, Math.min(1, shallow * 0.85 + deep * 0.2), xx, y, 10);
      if (dmin < 0) c = dmin < -3 ? (BAYER[y & 3][xx & 3] > 7 ? hex(C.land[0]) : hex(C.land[1])) : hex(C.sand);
      else if (dmin < 1.2) c = hex(C.foam);
      const i = (y * W + xx) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    // 微型地標沿著海岸排列，島心留給航點圖示。
    for (const { cx, cy, rr } of isl) {
      const edge = Math.round(cx - rr);
      x.fillStyle = C.land[1]; x.fillRect(edge, cy + 2, 5, 2);
      x.fillStyle = C.foam; x.fillRect(edge - 1, cy + 5, 7, 1);
      if (theme === 'forest' || theme === 'day') {
        x.fillStyle = '#76533d'; x.fillRect(edge, cy - 3, 1, 5);
        x.fillStyle = C.land[1]; x.fillRect(edge - 2, cy - 4, 5, 2);
        x.fillStyle = C.land[0]; x.fillRect(edge - 1, cy - 5, 3, 2);
      } else if (theme === 'cyber' || theme === 'core') {
        x.fillStyle = C.land[1]; x.fillRect(edge - 1, cy - 4, 3, 6);
        x.fillStyle = C.foam; x.fillRect(edge, cy - 5, 1, 4);
      } else {
        pixelShape(x, C.land[1], [[edge - 2, cy + 2], [edge, cy - 5], [edge + 3, cy + 2]]);
        x.fillStyle = C.foam; x.fillRect(edge, cy - 4, 1, 2);
      }
    }
    if (theme === 'ice') {
      const [firstX, firstY] = chartPos(0, 0, route[0].length);
      twinPeaks(x, firstX + 8, firstY + 4, 10);
    }
    const cx = 240, cy = 126;
    x.fillStyle = 'rgba(232,251,255,0.6)';
    for (let a2 = 0; a2 < 40; a2++) { const an = (a2 / 40) * Math.PI * 2; x.fillRect(Math.round(cx + Math.cos(an) * 8), Math.round(cy + Math.sin(an) * 8), 1, 1); }
    x.fillStyle = '#ff5a6e'; for (let i = 0; i < 6; i++) x.fillRect(cx, cy - 7 + i, 1, 1);
  });
}
const NODE_COL: Record<NodeKind, string> = { fish: '#f4f8ff', elite: '#c58cff', treasure: '#ffcf4a', camp: '#ff9a3a', shop: '#7ee3c8', event: '#9ad8ff', portal: '#c89aff', boss: '#e8304a', crew: '#ff7a8a' };
function nodeIcon(ctx: CanvasRenderingContext2D, k: NodeKind, x: number, y: number, ghost = false) {
  if (ghost) return ghostIcon(ctx, x, y);
  ctx.fillStyle = '#141a33'; ctx.fillRect(x - 6, y - 14, 13, 11);
  ctx.fillStyle = NODE_COL[k]; ctx.fillRect(x - 5, y - 13, 11, 9);
  ctx.fillStyle = k === 'boss' || k === 'elite' ? '#ffffff' : '#141a33';
  if (k === 'fish' || k === 'elite') { ctx.fillRect(x - 3, y - 9, 5, 2); ctx.fillRect(x - 2, y - 10, 3, 4); ctx.fillRect(x + 2, y - 10, 2, 1); ctx.fillRect(x + 2, y - 7, 2, 1); }
  if (k === 'elite') { ctx.fillStyle = '#ffcf4a'; ctx.fillRect(x - 4, y - 12, 1, 1); ctx.fillRect(x + 4, y - 12, 1, 1); }
  if (k === 'camp') { ctx.fillRect(x, y - 12, 1, 1); ctx.fillRect(x - 1, y - 11, 3, 1); ctx.fillRect(x - 2, y - 10, 5, 1); ctx.fillRect(x - 3, y - 9, 7, 2); }
  if (k === 'treasure') { ctx.fillRect(x - 3, y - 11, 7, 6); ctx.fillStyle = '#ffcf4a'; ctx.fillRect(x - 2, y - 10, 5, 2); ctx.fillRect(x, y - 8, 1, 2); }
  if (k === 'portal') { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 12, 3, 7); ctx.fillStyle = '#5ff1ff'; ctx.fillRect(x, y - 11, 1, 5); ctx.fillStyle = '#141a33'; ctx.fillRect(x - 3, y - 9, 1, 1); ctx.fillRect(x + 3, y - 9, 1, 1); }
  if (k === 'event') { ctx.fillRect(x - 2, y - 12, 5, 1); ctx.fillRect(x + 2, y - 11, 1, 2); ctx.fillRect(x, y - 9, 2, 1); ctx.fillRect(x, y - 8, 1, 1); ctx.fillRect(x, y - 6, 1, 1); }
  if (k === 'shop') { ctx.fillRect(x - 3, y - 11, 7, 1); ctx.fillRect(x - 2, y - 10, 1, 4); ctx.fillRect(x + 2, y - 10, 1, 4); ctx.fillRect(x - 3, y - 7, 7, 1); }
  // 船隊：小旗子＋船身
  if (k === 'crew') { ctx.fillRect(x - 1, y - 12, 1, 5); ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y - 12, 3, 2); ctx.fillStyle = '#141a33'; ctx.fillRect(x - 4, y - 7, 9, 1); ctx.fillRect(x - 3, y - 6, 7, 1); }
  if (k === 'boss') { ctx.fillRect(x - 3, y - 11, 7, 4); ctx.fillStyle = '#e8304a'; ctx.fillRect(x - 2, y - 10, 2, 2); ctx.fillRect(x + 1, y - 10, 2, 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 2, y - 7, 1, 2); ctx.fillRect(x, y - 7, 1, 2); ctx.fillRect(x + 2, y - 7, 1, 2); }
}
// 幽靈船：青白色的框，裡面是骷髏旗
function ghostIcon(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#141a33'; ctx.fillRect(x - 6, y - 14, 13, 11);
  ctx.fillStyle = '#8ff0dc'; ctx.fillRect(x - 5, y - 13, 11, 9);
  ctx.fillStyle = '#d8fff4'; ctx.fillRect(x - 5, y - 13, 11, 1);
  ctx.fillStyle = '#141a33';
  ctx.fillRect(x - 2, y - 12, 5, 4); ctx.fillRect(x - 1, y - 8, 3, 1);
  ctx.fillStyle = '#8ff0dc'; ctx.fillRect(x - 1, y - 11, 1, 1); ctx.fillRect(x + 1, y - 11, 1, 1);
  ctx.fillStyle = '#141a33'; ctx.fillRect(x - 4, y - 6, 9, 1);
}
let fogCache: { key: string; cv: HTMLCanvasElement } | null = null;
function drawFog(ctx: CanvasRenderingContext2D, t: number, fx: number, theme = 'day') {
  const dark = theme === 'lava' || theme === 'void' || theme === 'core' || theme === 'cyber' || theme === 'abyss';
  const FOG: Record<string, [string, string]> = {
    cyber: ['#65548d', '#50457d'], abyss: ['#365577', '#304463'], lava: ['#8d5762', '#754753'],
    void: ['#634b92', '#51407b'], core: ['#477d9c', '#3b6a8d'], forest: ['#e5f6e1', '#cbe8d0'],
  };
  const [f1, f2] = FOG[theme] ?? ['#e4edf8', '#c6d4e8'];
  // 黃昏、夜晚時霧也跟著變暗
  const dim = (c: RGB): RGB => view.tod === 'night' ? [Math.round(c[0] * 0.50 + 10), Math.round(c[1] * 0.53 + 12), Math.round(c[2] * 0.62 + 28)] : view.tod === 'dusk' ? [Math.round(c[0] * 0.92), Math.round(c[1] * 0.78), Math.round(c[2] * 0.8)] : c;
  const fog = dim(hex(f1)), fog2 = dim(hex(f2));
  // 效能：以前每格畫面逐像素 fillRect（3～4 萬次），手機會掉到 10 FPS。
  // 改成算進一張 ImageData，一秒只重算 12 次，其餘時間直接貼上同一張圖
  const fw = W + view.bleed, step = Math.floor(t * 12), key = `${step}|${Math.round(fx)}|${theme}|${view.tod}|${fw}`;
  if (!fogCache || fogCache.key !== key) {
    const tt = step / 12;
    const cv = fogCache?.cv.width === fw ? fogCache.cv : Object.assign(document.createElement('canvas'), { width: fw, height: H });
    const x2 = cv.getContext('2d')!, img = x2.createImageData(fw, H), px = img.data;
    for (let y = 0; y < H; y++) {
      const wave = Math.sin(y * 0.18 + tt * 0.6) * 3 + Math.sin(y * 0.05 - tt * 0.3) * 4;
      const x0 = Math.round(fx + wave);
      for (let x = Math.max(0, x0 - 10); x < fw; x++) {
        const d = x - x0;
        if (d < 0 && BAYER[y & 3][x & 3] > (d + 10) * 1.6) continue;
        const n = Math.sin(x * 0.07 + tt * 0.35) * Math.sin(y * 0.09 - tt * 0.2) + Math.sin((x - y) * 0.035 + tt * 0.25) * 0.6;
        const c = n > 0.55 + (BAYER[y & 3][x & 3] / 16) * 0.3 ? fog2 : fog, i = (y * fw + x) * 4;
        px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = d < 0 ? 204 : 255;
      }
    }
    x2.putImageData(img, 0, 0);
    fogCache = { key, cv };
  }
  ctx.drawImage(fogCache.cv, 0, 0);
  // 霧裡若隱若現的遠島剪影和飄動的亮霧帶，讓整片霧有前後層次（位置固定，不洩漏航點）
  const deep = fog2.map((v) => Math.round(v * 0.86)) as RGB, light = fog.map((v) => Math.min(255, v + 14)) as RGB;
  for (const [ix, iy, iw] of [[72, 46, 22], [150, 100, 30], [212, 34, 18], [246, 122, 26], [118, 128, 16], [190, 70, 14]] as const) {
    if (ix - iw < fx + 16) continue;
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = css(deep);
    for (let r = 0; r < 5; r++) {
      const half = Math.round(iw * (0.25 + 0.75 * Math.sin(((r + 1) / 6) * Math.PI / 1.2)) / 2);
      ctx.fillRect(ix - half, iy - 4 + r, half * 2, 1);
    }
  }
  ctx.fillStyle = css(light);
  for (let k = 0; k < 5; k++) {
    const y = 18 + k * 27, len = 30 + (k * 13) % 26;
    const x = fx + 10 + ((k * 53 + t * (2 + k % 3)) % Math.max(30, W + view.bleed - fx - 10));
    ctx.globalAlpha = 0.5; ctx.fillRect(Math.round(x), y, len, 1);
    ctx.globalAlpha = 0.3; ctx.fillRect(Math.round(x) + 6, y + 1, len - 12, 1);
  }
  ctx.globalAlpha = 1;
  // 霧上的雲團
  for (let k = 0; k < 6; k++) {
    const cx = fx + 14 + ((k * 37 + t * 3) % Math.max(20, W + view.bleed - fx)), cy = 14 + k * 22;
    if (view.tod === 'night' && !dark) continue; // 夜裡的霧不畫白雲
    ctx.drawImage(cloudSprite(dark ? (theme as ThemeId) : 'day', k % 5), Math.round(cx - 30), cy);
  }
}

/** 海圖動畫：sail = 小船正在開往下一站（0→1）；reveal = 剛到新的一站，霧散開、島浮出來（0→1） */
export interface ChartAnim { sail?: { from: [number, number]; to: [number, number]; p: number }; reveal?: number; preview?: number | null; weather?: { kind: 'storm' | 'fog'; x: number; y: number; nx: number; ny: number }[]; blocked?: number[] }
const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
function flag(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, t: number) {
  if (h <= 0) return;
  ctx.fillStyle = '#3a2210'; ctx.fillRect(x, y - h, 1, h);
  const wave = Math.floor(t * 4) % 2;
  ctx.fillStyle = '#ff5a6e'; ctx.fillRect(x + 1, y - h, 4, 2); ctx.fillRect(x + 1 + wave, y - h + 2, 3, 1);
}
export function drawChart(ctx: CanvasRenderingContext2D, t: number, route: ChartNode[][], station: number, picked: number | null, path: number[], seed: number, theme = 'day', anim: ChartAnim = {}) {
  drawWideBg(ctx, chartBase(route, seed, theme));
  drawTimeTint(ctx, t, 0, false, DARK_THEMES.has(theme));
  const b = view.bleed;
  ctx.fillStyle = 'rgba(232,251,255,0.35)';
  for (let i = 0; i < 30; i++) { const x = ((i * 53 + t * 5) % (W + b * 2 + 10)) - 5 - b, y = (i * 29) % H; ctx.fillRect(Math.round(x), y, 3, 1); ctx.fillRect(Math.round(x) + 3, y - 1, 2, 1); }
  // 已走過的航線（金色）
  const chosen = [...path, ...(picked !== null ? [picked] : [])];
  for (let i = 0; i < chosen.length - 1; i++) {
    const [x0, y0] = chartPos(i, chosen[i], route[i].length), [x1, y1] = chartPos(i + 1, chosen[i + 1], route[i + 1].length);
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3);
    ctx.fillStyle = '#ffcf4a';
    for (let k = 1; k < n; k++) ctx.fillRect(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 - 6 + ((y1 - y0) * k) / n), 2, 2);
  }
  // 從目前位置到下一站各岔路的虛線
  const from = chosen.length ? chartPos(chosen.length - 1, chosen[chosen.length - 1], route[chosen.length - 1].length) : null;
  if (from && picked === null && !anim.sail && station < route.length) {
    route[station].forEach((_, j) => {
      const [x1, y1] = chartPos(station, j, route[station].length), n = Math.ceil(Math.hypot(x1 - from[0], y1 - from[1]) / 4);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let k = 1; k < n; k++) if ((k + Math.floor(t * 6)) % 2) ctx.fillRect(Math.round(from[0] + ((x1 - from[0]) * k) / n), Math.round(from[1] - 6 + ((y1 - from[1]) * k) / n), 1, 1);
    });
  }
  route.forEach((opts, i) => opts.forEach((o, j) => {
    if (i > station) return; // 還沒探索的海域看不見
    const [x, y] = chartPos(i, j, opts.length);
    const past = i < station || (i === station && picked !== null && picked !== j);
    const onPath = chosen[i] === j;
    // 新揭開的一站：島從海面浮上來，冒出一圈水花
    const rise = i === station ? easeOut(((anim.reveal ?? 1) - 0.25 - j * 0.12) / 0.6) : 1;
    if (rise <= 0) return;
    ctx.globalAlpha = (i < station ? (onPath ? 0.75 : 0.25) : past ? 0.35 : 1) * rise;
    nodeIcon(ctx, o.kind, x, Math.round(y + (1 - rise) * 10), !!o.ghost);
    ctx.globalAlpha = 1;
    if (rise < 1) { const rr = 4 + rise * 10; ctx.fillStyle = `rgba(232,251,255,${1 - rise})`; for (let k = 0; k < 16; k++) { const an = (k / 16) * Math.PI * 2; ctx.fillRect(Math.round(x + Math.cos(an) * rr), Math.round(y - 2 + Math.sin(an) * rr * 0.4), 1, 1); } }
    if (i === station && (picked === null || picked === j)) {
      const edgeColor = picked === null && anim.preview === j ? '#ffc54a' : '#fff7bc';
      const cy = Math.round(y + (1 - rise) * 10) - 8;
      for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
        const edge = x + dx * 9, top = cy + dy * 7;
        pxLine(ctx, edge, top, edge - dx * 3, top, edgeColor);
        pxLine(ctx, edge, top, edge, top - dy * 3, edgeColor);
      }
    }
  }));
  // 走過的每一站插上小旗子（剛打完的那一站，旗子在揭開霧的時候升起來）
  const rv = anim.reveal ?? 1, re = easeOut(rv);
  for (let i = 0; i < Math.min(station, path.length); i++) {
    const [fx2, fy2] = chartPos(i, path[i], route[i].length);
    const latest = i === station - 1;
    flag(ctx, fx2 + 5, fy2 - 13, latest ? Math.round(8 * easeOut(rv * 1.6)) : 8, t);
    if (latest && rv < 0.8) for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, d = 4 + rv * 14; ctx.fillStyle = `rgba(255,224,122,${1 - rv / 0.8})`; ctx.fillRect(Math.round(fx2 + 6 + Math.cos(a) * d), Math.round(fy2 - 16 + Math.sin(a) * d * 0.7), 1, 1); }
  }
  // 迷霧：下一站之後的海域都被雲霧遮住；剛抵達新的一站時，霧從上一站的位置往後退開
  if (station < route.length - 1) {
    const fogNow = chartPos(station + 1, 0, 1)[0] - 13, fogPrev = chartPos(station, 0, 1)[0] - 13;
    const front = rv < 1 ? fogPrev + (fogNow - fogPrev) * re : fogNow;
    drawFog(ctx, t, front, theme);
    // 霧裡偶爾亮起引航燈，不揭露未探索的節點。
    for (let i = 0; i < 4; i++) {
      const x = 61 * i + 40, y = 22 + (37 * i) % 86;
      if (x < front + 23) continue;
      ctx.globalAlpha = fx.reduce ? .5 : .5 + .34 * Math.sin(t * 1.7 + i * 2);
      pxLine(ctx, x - 2, y, x + 2, y, '#fff1b7');
      pxLine(ctx, x, y - 3, x, y + 3, '#fff1b7');
    }
    ctx.globalAlpha = 1;
  }
  if (anim.weather?.length) drawSeaWeather(ctx, t, anim.weather);
  // 被暴風雨擋住的航點：打上紅色的叉
  if (picked === null) for (const j of anim.blocked ?? []) {
    const [x, y] = chartPos(station, j, route[station].length);
    for (const o of [0, 1]) { pxLine(ctx, x - 5 + o, y - 13, x + 4 + o, y - 4, '#ff5a6a'); pxLine(ctx, x + 4 + o, y - 13, x - 5 + o, y - 4, '#ff5a6a'); }
  }
  // 小船：在目前所在的位置；開船時沿著航線前進，後面拖著水波
  let at = picked !== null ? chartPos(station, picked, route[station].length) : from ?? chartPos(0, 0, 1);
  if (anim.sail) {
    const { from: a, to: c2, p } = anim.sail, e = easeOut(p * 0.9 + p * p * 0.1);
    at = [a[0] + (c2[0] - a[0]) * e, a[1] + (c2[1] - a[1]) * e];
    for (let k = 1; k <= 6; k++) {
      const q = Math.max(0, e - k * 0.05), wx = a[0] + (c2[0] - a[0]) * q, wy = a[1] + (c2[1] - a[1]) * q;
      ctx.fillStyle = `rgba(232,251,255,${0.7 - k * 0.1})`; ctx.fillRect(Math.round(wx) - 2, Math.round(wy) + 4, 2, 1); ctx.fillRect(Math.round(wx) + 1, Math.round(wy) + 5, 2, 1);
    }
  }
  // 船停在招牌左下方的水面，不蓋住節點圖示
  const [bx, by] = [Math.round(at[0]) - 4, Math.round(at[1]) + 5], bob = Math.round(Math.sin(t * 3));
  ctx.fillStyle = '#5a321c'; ctx.fillRect(bx - 5, by + 3 + bob, 11, 2); ctx.fillStyle = '#8a5530'; ctx.fillRect(bx - 6, by + 2 + bob, 13, 1);
  ctx.fillStyle = '#f4f8ff'; ctx.fillRect(bx, by - 5 + bob, 1, 7); ctx.fillRect(bx + 1, by - 4 + bob, 3, 4);
}

/** 會移動的天氣：暴風雨（烏雲、雨絲、閃電）或濃霧（白色霧團），旁邊的虛線箭頭指向下一站的位置 */
function drawSeaWeather(ctx: CanvasRenderingContext2D, t: number, fronts: NonNullable<ChartAnim['weather']>) {
  const px = (x: number) => 16 + x * 25;
  for (const f of fronts) {
    const cx = px(f.x), cy = f.y - 6, storm = f.kind === 'storm';
    if (cx < -30 || cx > W + 30) continue;
    // 雲團：幾個橢圓疊起來，輕輕飄動
    const puffs: [number, number, number][] = [[-9, 1, 7], [0, -2, 9], [9, 1, 7], [-4, 4, 7], [5, 4, 7]];
    for (const [dx, dy, r] of puffs) {
      const wob = fx.reduce ? 0 : Math.sin(t * 1.3 + dx) * 0.8;
      ctx.fillStyle = storm ? 'rgba(48,52,78,0.82)' : 'rgba(236,244,250,0.55)';
      for (let yy = -r; yy <= r; yy++) { const w2 = Math.round(Math.sqrt(r * r - yy * yy) * 1.4); ctx.fillRect(Math.round(cx + dx - w2 + wob), Math.round(cy + dy + yy * 0.6), w2 * 2, 1); }
    }
    if (storm) {
      ctx.fillStyle = 'rgba(160,200,255,0.75)';
      for (let k = 0; k < 9; k++) { const rx = cx - 12 + k * 3, ry = cy + 8 + ((t * 40 + k * 7) % 12); ctx.fillRect(Math.round(rx), Math.round(ry), 1, 3); }
      if (!fx.reduce && (Math.floor(t * 2.3) % 5) === 0) { ctx.fillStyle = '#fff3a0'; pxLine(ctx, cx + 2, cy + 2, cx - 1, cy + 8, '#fff3a0'); pxLine(ctx, cx - 1, cy + 8, cx + 3, cy + 8, '#fff3a0'); pxLine(ctx, cx + 3, cy + 8, cx, cy + 14, '#fff3a0'); }
    } else {
      ctx.fillStyle = 'rgba(236,244,250,0.28)';
      for (let k = 0; k < 4; k++) ctx.fillRect(Math.round(cx - 16 + ((t * 6 + k * 9) % 32)), Math.round(cy + 7 + k * 2), 10, 1);
    }
    // 下一站的方向：虛線＋箭頭
    const ex = px(f.nx), ey = f.ny - 6, dx = ex - cx, dy = ey - cy, len = Math.hypot(dx, dy);
    if (len > 1) {
      // 從雲的邊緣畫到下一站的位置，箭頭比較長、比較粗，才看得清楚
      const ux = dx / len, uy = dy / len, col = storm ? '#ff8a96' : '#ffffff', reach = Math.max(len, 18) + 10;
      ctx.fillStyle = 'rgba(10,20,40,0.5)';
      for (let k = 12; k < reach; k += 3) ctx.fillRect(Math.round(cx + ux * k) + 1, Math.round(cy + uy * k) + 1, 2, 2);
      ctx.fillStyle = col;
      for (let k = 12; k < reach; k += 3) ctx.fillRect(Math.round(cx + ux * k), Math.round(cy + uy * k), 2, 2);
      const hx = Math.round(cx + ux * reach), hy = Math.round(cy + uy * reach);
      for (const o of [0, 1]) {
        pxLine(ctx, hx + o, hy, Math.round(hx - ux * 5 - uy * 4) + o, Math.round(hy - uy * 5 + ux * 4), col);
        pxLine(ctx, hx + o, hy, Math.round(hx - ux * 5 + uy * 4) + o, Math.round(hy - uy * 5 - ux * 4), col);
      }
    }
  }
}

// ── 海底：圖鑑、說明、結算 ──
export function drawDeep(ctx: CanvasRenderingContext2D, t: number) {
  const bg = cached('deep', W, H, (x) => {
    const img = x.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      const c = ditherGrad(['#57cfe5', '#278fbc', '#22659e', '#194677'], y / H, xx, y, 12);
      const i = (y * W + xx) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    const r = seeded(5);
    for (let i = 0; i < 70; i++) { const xx = Math.floor(r() * W), h = 4 + Math.floor(r() * 10); x.fillStyle = r() > 0.5 ? '#184977' : '#1e5a80'; x.fillRect(xx, H - h, 3 + Math.floor(r() * 5), h); }
  });
  ctx.drawImage(bg, 0, 0);
  // 光束
  ctx.fillStyle = 'rgba(199,251,254,0.105)';
  for (let k = 0; k < 5; k++) {
    const x0 = ((k * 61 + t * 3) % (W + 60)) - 30;
    for (let y = 0; y < H; y += 2) ctx.fillRect(Math.round(x0 + y * 0.35), y, 8 + (k % 3) * 4, 2);
  }
  // 海草
  for (let k = 0; k < 9; k++) {
    const bx = 10 + k * 29;
    ctx.fillStyle = k % 2 ? '#1f6a4a' : '#2a8a5a';
    for (let y = 0; y < 26 + (k % 3) * 8; y++) ctx.fillRect(Math.round(bx + Math.sin(y * 0.25 + t * 1.6 + k) * 2), H - y, 2, 1);
  }
  // 氣泡
  ctx.fillStyle = 'rgba(232,251,255,0.7)';
  for (let i = 0; i < 24; i++) { const y = H - ((t * (8 + (i % 5) * 3) + i * 23) % (H + 10)); const x = (i * 41) % W + Math.sin(t * 2 + i) * 2; ctx.fillRect(Math.round(x), Math.round(y), i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
  // 遠方魚群剪影
  ctx.fillStyle = 'rgba(6,31,72,0.6)';
  for (let i = 0; i < 7; i++) { const x = ((t * 7 + i * 19) % (W + 40)) - 20, y = 40 + (i % 4) * 7 + Math.sin(t + i) * 2; ctx.fillRect(Math.round(x), Math.round(y), 5, 2); ctx.fillRect(Math.round(x) - 2, Math.round(y) - 1, 2, 4); }
}

export function auraColor(form: string, boss = false): string | undefined {
  const r = FORMS[form]?.rarity;
  if (form === 'godhand') return undefined;
  if (boss) return '#ff5a6e';
  return r === 'SSR' ? '#ffd84a' : r === 'S' ? '#c58cff' : undefined;
}

// 給美術匯出工具用：取得各場景的靜態圖層
export const sceneLayers = {
  backdrop: (id: ThemeId) => backdrop(id),
  shoal: (th: string) => shoal(th),
  reef: (th: string) => reef(th),
};

// ── 招募抽卡：像釣魚一樣拋竿，釣竿顏色代表稀有度 ──
export type GachaTier = 'broken' | 'N' | 'B' | 'A' | 'S' | 'SSR';
export const TIER_COLOR: Record<GachaTier, string> = { broken: '#7a6a5a', N: '#e8d8a8', B: '#5fdc6a', A: '#4aa8ff', S: '#ff4a5a', SSR: '#ffcf4a' };
export type GachaPhase = 'idle' | 'cast' | 'wait' | 'turn' | 'bite' | 'reveal' | 'miss';
export interface GachaView { phase: GachaPhase; since: number; rod: GachaTier; pool: GachaTier | null; form: string | null; mutant: boolean; parts: Particle[] }

const POOL = { x: 176, y: 94 }; // 夕陽海面的海平線在 74，水池要在海面上
function stepParts(ctx: CanvasRenderingContext2D, parts: Particle[], dt: number) {
  for (const p of parts) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt;
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * 1.4));
    ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
}

export function drawGacha(ctx: CanvasRenderingContext2D, t: number, dt: number, v: GachaView) {
  drawSea(ctx, t, 'sunset');
  const k = t - v.since, bob = Math.round(Math.sin(t * 1.5));
  // 變色的水池：光暈＋往上冒的粒子
  if (v.pool) {
    const col = TIER_COLOR[v.pool], pulse = 0.55 + Math.sin(t * 6) * 0.2;
    ctx.globalAlpha = pulse * 0.55;
    pxEllipse(ctx, POOL.x, POOL.y + 2, 26, 7, (x, y, nx, ny) => (nx * nx + ny * ny > 0.55 || (x + y) % 2 ? col : null));
    ctx.globalAlpha = 1;
    if (Math.random() < dt * 40) v.parts.push({ x: POOL.x - 22 + Math.random() * 44, y: POOL.y + 2, vx: (Math.random() - 0.5) * 6, vy: -16 - Math.random() * 22, life: 1, max: 1, color: Math.random() < 0.6 ? col : '#ffffff', size: Math.random() < 0.3 ? 2 : 1 });
  }
  boat(ctx, bob);
  // 釣竿：顏色＝稀有度
  const hx = BOAT.x + HAND.dx, hy = BOAT.y + HAND.dy + bob;
  const casting = v.phase === 'cast' ? Math.min(1, k / 0.5) : 1;
  const tipX = hx + 42 - (v.phase === 'cast' && k < 0.25 ? 40 : 0) * (1 - casting), tipY = hy - 34;
  const col = TIER_COLOR[v.rod];
  if (v.rod === 'SSR') { // 金色光芒
    ctx.globalAlpha = 0.35 + Math.sin(t * 5) * 0.15;
    for (const o of [-2, -1, 1, 2]) pxLine(ctx, hx + o, hy, tipX + o, tipY, '#fff2b0');
    ctx.globalAlpha = 1;
    if (Math.random() < dt * 30) { const q = Math.random(); v.parts.push({ x: hx + (tipX - hx) * q, y: hy + (tipY - hy) * q, vx: (Math.random() - 0.5) * 10, vy: -8 - Math.random() * 10, life: 0.8, max: 0.8, color: Math.random() < 0.5 ? '#ffcf4a' : '#ffffff', size: 1 }); }
  }
  if (v.rod === 'S' && Math.random() < dt * 26) { const q = Math.random(); v.parts.push({ x: hx + (tipX - hx) * q, y: hy + (tipY - hy) * q, vx: (Math.random() - 0.5) * 14, vy: -10 - Math.random() * 14, life: 0.7, max: 0.7, color: Math.random() < 0.6 ? '#ff4a5a' : '#ffb0a0', size: Math.random() < 0.3 ? 2 : 1 }); }
  pxLine(ctx, hx, hy, tipX, tipY, '#2a1a10');
  if (v.rod === 'broken') { // 破損：中間斷了一截，用膠帶纏著
    const mx = Math.round((hx + tipX) / 2), my = Math.round((hy + tipY) / 2);
    pxLine(ctx, hx + 1, hy, mx - 2, my + 2, col); pxLine(ctx, mx + 3, my - 3, tipX + 1, tipY, col);
    ctx.fillStyle = '#d8d0b8'; ctx.fillRect(mx - 1, my - 2, 4, 3);
  } else pxLine(ctx, hx + 1, hy, tipX + 1, tipY, col);
  ctx.fillStyle = col; ctx.fillRect(tipX - 1, tipY - 1, 3, 3);
  // 釣線與浮標
  if (v.phase !== 'idle') {
    let bx = POOL.x, by = POOL.y - 4;
    if (v.phase === 'cast') { const q = Math.min(1, k / 0.6); bx = tipX + (POOL.x - tipX) * q; by = tipY + (POOL.y - 4 - tipY) * q - Math.sin(q * Math.PI) * 30; }
    if (v.phase === 'bite') by += Math.floor(t * 12) % 2 ? 3 : 1;
    if (v.phase !== 'reveal' && v.phase !== 'miss') {
      ctx.globalAlpha = 0.8; pxLine(ctx, tipX, tipY, bx + 1, by, '#ffffff'); ctx.globalAlpha = 1;
      ctx.fillStyle = '#ff3a4a'; ctx.fillRect(bx, by, 3, 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, by + 2, 3, 1);
    }
    if (v.phase === 'miss') { // 線斷了
      ctx.globalAlpha = Math.max(0, 1 - k); pxLine(ctx, tipX, tipY, tipX + 10, tipY + 20 + k * 20, '#ffffff'); ctx.globalAlpha = 1;
    }
  }
  // 釣上來的生物：從水裡躍出，背後有稀有度光環
  if (v.phase === 'reveal' && v.form) {
    const f = FORMS[v.form], n = spriteSize(f.sprite), q = Math.min(1, k / 0.7);
    const cx = POOL.x + (128 - POOL.x) * q, cy = POOL.y + (50 - POOL.y) * q - Math.sin(q * Math.PI) * 20;
    const glow = TIER_COLOR[v.pool ?? v.rod];
    ctx.globalAlpha = 0.25 + q * 0.3;
    for (let r = 30; r > 8; r -= 4) pxCircle(ctx, Math.round(cx), Math.round(cy), r, r % 8 ? glow : '#ffffff');
    ctx.globalAlpha = 1;
    drawSprite(ctx, f.sprite, PAL[f.pal], Math.round(cx - n / 2), Math.round(cy - n / 2), { f: animFrame(f.sprite, t), recolor: recolorOf(v.form, v.mutant) });
    if (k < 0.1) for (let i = 0; i < 24; i++) { const a = Math.random() * Math.PI * 2, sp = 20 + Math.random() * 50; v.parts.push({ x: POOL.x, y: POOL.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, g: 120, life: 0.8, max: 0.8, color: i % 3 ? '#e8fbff' : glow, size: 2 }); }
  }
  stepParts(ctx, v.parts, dt);
}
