import { DOMAINS, type DomainId } from '../data/domains';
import { drawSea, drawStoryFishingBoat, view, type ThemeId } from './scene';

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (p: number) => p * p * (3 - 2 * p);
const segment = (p: number, start: number, end: number) => smooth(clamp((p - start) / (end - start)));

export function drawPortalScene(c: CanvasRenderingContext2D, t: number, progress: number, zone: DomainId, from: ThemeId) {
  if (progress >= .85) {
    drawSea(c, t * .7, zone);
    drawStoryFishingBoat(c, 134 + Math.round(segment(progress, .85, 1) * 13), 91);
    return;
  }
  drawSea(c, t * .6, from);
  c.fillStyle = 'rgba(9,16,40,.28)';
  c.fillRect(-view.bleed, 0, 256 + view.bleed * 2, 144);

  const grow = segment(progress, 0, .34);
  const cross = segment(progress, .46, .85);
  const cx = 155 - Math.round(cross * 27), cy = 58 + Math.round(cross * 14);
  const rx = 9 + Math.round(grow * 36 + cross * (150 + view.bleed)), ry = 18 + Math.round(grow * 27 + cross * 86);

  // 門裡能先看見目的地，門框擴出畫面後接上那片海。
  c.save();
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.clip();
  drawSea(c, t * .7, zone);
  c.restore();

  const alpha = .88 * (1 - segment(progress, .66, .85));
  const color = DOMAINS[zone].color;
  for (let i = 0; i < 100; i++) {
    const angle = Math.PI * 2 * i / 100;
    const x = Math.round(cx + rx * Math.cos(angle)), y = Math.round(cy + ry * Math.sin(angle));
    c.globalAlpha = alpha;
    c.fillStyle = i % 6 === 0 ? '#f7ffff' : color;
    c.fillRect(x - 1, y - 1, 3 + Number(i % 4 === 0), 3);
    c.globalAlpha = alpha * .22;
    c.fillRect(x - 3, y - 3, 7, 7);
  }
  c.globalAlpha = 1;

  const approach = segment(progress, .08, .57);
  const disappear = segment(progress, .48, .69);
  c.globalAlpha = 1 - disappear;
  drawStoryFishingBoat(c, 50 + Math.round(approach * 85), 91 - Math.round(approach * 13) + Math.round(Math.sin(t * 2)));
  c.globalAlpha = segment(progress, .72, .85);
  drawStoryFishingBoat(c, 134, 91);
  c.globalAlpha = 1;
}
