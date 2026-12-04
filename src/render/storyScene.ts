import renUrl from '../art/companions/ren-idle.webp';
import { drawPort, drawSea, drawStoryFishingBoat, fisherCanvas, pxLine, view } from './scene';

const ren = new Image();
ren.src = renUrl;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => 1 - Math.pow(1 - clamp(v), 3);

export const REN_LANDING = 1.12;

function drawRen(c: CanvasRenderingContext2D, x: number, y: number, t: number, jumping = false) {
  if (ren.naturalWidth === 0) return;
  const frame = jumping ? 0 : Math.floor(t / .3) % 6;
  c.drawImage(ren, frame * 96, 0, 96, 104, Math.round(x) - 10, Math.round(y) - 22, 20, 22);
}

function reflection(c: CanvasRenderingContext2D, x: number, y: number, t: number, length: number, amber = false) {
  c.fillStyle = amber ? 'rgba(255,207,128,.42)' : 'rgba(213,229,247,.34)';
  for (let i = 0; i < length; i++) {
    const w = 2 + (i % 4) * 2 + Math.round(i * .35);
    if (Math.sin(t * 2.2 + i * 2.8) > -.6) c.fillRect(Math.round(x - w / 2 + Math.sin(t * 1.7 + i) * 4), y + i * 2, w, 1);
  }
}

function distantBoat(c: CanvasRenderingContext2D, x: number, y: number, palette: [string, string], t: number) {
  const [sail, trim] = palette;
  const bob = y + Math.round(Math.sin(t * 2 + y) * .65);
  c.fillStyle = '#3b2945'; c.fillRect(x - 8, bob, 16, 2); c.fillRect(x - 6, bob + 2, 12, 1);
  c.fillRect(x, bob - 11, 1, 11);
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i < 6 ? sail : trim;
    c.fillRect(x + 1, bob - 9 + i, 2 + Math.floor(i * .58), 1);
  }
  c.fillStyle = '#ffe5aa'; c.fillRect(x - 4, bob - 2, 2, 2);
  reflection(c, x - 4, bob + 4, t, 3, true);
}

export function drawStoryHarbor(c: CanvasRenderingContext2D, t: number, age: number, shot: 'opening' | 'boarding' | 'return' | 'retreat') {
  drawPort(c, t, [], true);
  const retreat = shot === 'retreat';
  if (retreat) {
    c.fillStyle = 'rgba(10,19,62,.65)';
    c.fillRect(-view.bleed, 0, 256 + view.bleed * 2, 144);
  }
  const light = .61 + Math.sin(t * 1.75) * .21;
  c.fillStyle = `rgba(255,221,145,${light})`; c.fillRect(26, 26, 8, 4);
  reflection(c, 30, 79, t, 9, true);
  if (shot === 'return') {
    const sails: [number, number, number, string, string][] = [
      [93, 163, 77, '#f3dfb1', '#bd8667'],
      [168, 212, 82, '#e9afa0', '#b77282'],
      [206, 245, 87, '#d8c2e8', '#967fae'],
    ];
    sails.forEach(([to, from, y, sail, trim], i) => {
      distantBoat(c, Math.round(from + (to - from) * ease((age - i * .31) / 3.3)), y, [sail, trim], t);
    });
  }
  const bob = Math.round(Math.sin(t * 1.5));
  const docked = shot === 'opening' || shot === 'boarding';
  const x = docked ? Math.round(128 + 49 * ease((age - .65) / 1.9) * Number(shot === 'boarding')) : Math.round(183 - 55 * ease(age / 3.8));
  const y = 86 + bob;
  reflection(c, x + 1, y + 9, t, 5, retreat);
  if (shot === 'opening') {
    distantBoat(c, x, y, ['#ebc5a9', '#ae737b'], t);
    const walk = (age % 3.3) / 3.3;
    const fx = Math.round(18 + 40 * walk);
    const fy = 84 - Math.round(Math.abs(Math.sin(walk * Math.PI * 5)) * 2);
    c.drawImage(fisherCanvas(false), fx, fy, 16, 24);
    c.fillStyle = '#5f3b29'; c.fillRect(fx + 13, fy + 11, 9, 8);
    c.fillStyle = '#ca975b'; c.fillRect(fx + 14, fy + 12, 7, 5);
  } else {
    drawStoryFishingBoat(c, x, y);
    if (!docked) {
      const hop = retreat ? clamp((age - .55) / .78) : 1;
      drawRen(c, x + 14 + (1 - hop) * 16, y - 4 - Math.sin(hop * Math.PI) * 13, t, hop > 0 && hop < 1);
    }
    if (shot === 'boarding' && age < .9) pxLine(c, 94, 105, x - 27, y + 2, '#ebcc9c');
  }
}

export function drawRenBoarding(c: CanvasRenderingContext2D, t: number, age: number) {
  const y = 78 + Math.round(Math.sin(t * 1.5));
  const x = 109;
  const p = clamp((age - .26) / (REN_LANDING - .26));
  const after = Math.max(0, age - REN_LANDING);
  const dip = Math.round(Math.sin(after * 11) * Math.exp(-after * 4.4) * 5);
  drawSea(c, t, 'sunset');
  reflection(c, x, y + 11, t, 7);
  drawStoryFishingBoat(c, x, y + dip);
  if (age >= .26) drawRen(c, x + 17 + 49 * (1 - p), y - 5 - 26 * Math.sin(p * Math.PI) + (1 - p) * 11 + dip, t, p < 1);
  if (age >= REN_LANDING && after < 1) {
    const spread = Math.round(after * 34);
    c.fillStyle = `rgba(241,224,246,${(1 - after) * .62})`;
    for (const dir of [-1, 1]) {
      c.fillRect(x + dir * (30 + spread), y + 9, 4 + Math.round(after * 7), 1);
      c.fillRect(x + dir * (21 + spread), y + 13, 5 + Math.round(after * 5), 1);
    }
  }
}
