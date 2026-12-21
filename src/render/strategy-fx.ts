import { glow } from './dragonStorm';
import { pixel, pixelArc, pixelStroke, type AnimatedFx } from './skill-fx-helpers';

const tau = Math.PI * 2;
const palette = {
  baton: ['#34cb93', '#fff792'], ward_pass: ['#398fff', '#9affff'],
  tide_exit: ['#0c80ee', '#8ffff6'], pursue: ['#8141df', '#ff77bc'],
  last_ember: ['#f44224', '#ffdb56'], spark_bank: ['#ee9415', '#fff17e'],
  surge_dump: ['#1266d7', '#86fff4'],
};
export const strategyFx: Record<string, AnimatedFx> = {};
for (const [id, [shade, light]] of Object.entries(palette)) {
  const self = id === 'baton' || id === 'ward_pass';
  const dash = ['tide_exit', 'pursue', 'last_ember'].includes(id);
  const wave = id === 'surge_dump';
  strategyFx[id] = {
    frames: 21, frameMs: 43, hitFrame: 10, socket: 'core', self,
    dash: dash ? f => .55 * Math.max(0, Math.sin((f - 4) * Math.PI / 12)) : undefined,
    dashLift: dash ? f => Math.max(0, Math.sin((f - 2) * Math.PI / 14)) * -7 : undefined,
    draw(c, layer, f, src, target, miss, face, arena) {
      const t = Math.min(1, Math.max(0, (f - 3) / 7)), fade = Math.max(0, (f - 10) / 11);
      const x = src.x + (target.x - src.x) * t, y = src.y + (target.y - src.y - (miss ? 28 : 0)) * t;
      const center = { x, y };
      c.save();
      c.globalAlpha *= (1 - fade) * (arena.reduced ? .6 : 1);
      if (layer === 'back') {
        glow(c, center, (wave ? 30 : 17) + t * 9, shade, .75);
      } else if (layer === 'front' && self) {
        // 接力的上升箭羽與守護交接的六面盾。
        for (let i = 0; i < 6; i++) {
          const a = i * tau / 6 + f * .085, r = 12 + t * 8 + fade * 10;
          const px = x + r * Math.cos(a), py = y + r * .8 * Math.sin(a) - fade * 13;
          if (id === 'baton') {
            pixelStroke(c, [{x:px-3,y:py+3},{x:px,y:py},{x:px+3,y:py+3}],light,2);
          } else {
            pixelArc(c, center, r, r, a, .85, shade, 3);
            pixelArc(c, center, r, r, a, .65, light, 1);
          }
          pixel(c,'#ffffff',px,py,2,2);
        }
      } else if (layer === 'front' && dash) {
        const n = id === 'pursue' ? 3 : 2;
        for (let i = 0; i < n; i++) {
          const at = { x:x-face*i*5, y:y+i*4-3 };
          const start = (face < 0 ? Math.PI : 0) - 1.5 + .5 * t;
          pixelArc(c, at, 8+t*5, 11+t*6, start, 2.1, shade, 3);
          pixelArc(c, at, 9+t*5, 12+t*6, start, 1.85, light, 1);
        }
      } else if (layer === 'front') {
        for (let i=0;i<3;i++) {
          const r = (wave ? 9 : 3) + 4*i + 7*t + 12*fade;
          pixelArc(c, center, r, r, f*.3+i*tau/3, 3.4, i===1 ? light : shade, wave ? 4 : 2);
        }
        if (!wave) pixelStroke(c,[{x:x+4,y:y-10},{x:x-4,y:y+1},{x:x+3,y:y-1},{x:x-4,y:y+10}],'#fffde9',3);
        else pixelArc(c,center,8,8,f*.4,5,'#ffffff',2);
      } else if (layer === 'particles') {
        for (let i=0;i<(arena.reduced ? 6 : 20);i++) {
          const a = i*2.4, r = 5+i%9 + fade*(18+i%5*3);
          const px = x+Math.cos(a)*r-(self ? 0 : face*(1-t)*i);
          const py = y+Math.sin(a)*r*.8 + (wave ? 16*fade*fade : -8*fade);
          pixel(c,i%3 ? light : '#fff',px,py,1+i%3,1+i%2);
        }
      }
      c.restore();
    },
  };
}
