// 初始夥伴的技能特效。像素圖塊只繪製一次，戰鬥時貼到角色目前的定位點。
import { dashProgress, direction, pixel, pixelArc, tile, travel, type AnimatedFx, type FxLayer, type FxPoint } from './skill-fx-helpers';

// 泡膜的高光在左上方，折射的紫色落在下緣。中央透出海面。
export const waterBubble = tile([
  '.....ddddd.....',
  '...ddaaawwdd...',
  '..dawwrrraabd..',
  '.dawwrrriiiabd.',
  '.dawriiiiiirbd.',
  'dawrriii...irbd',
  'darriii....irbd',
  'dariii.....irbd',
  'dbrii.....iiawd',
  'dbrii....iiardd',
  '.dbaiiirrrawc..',
  '.dcbaaarraabd..',
  '..dccbbbccdd...',
  '....ddcccdd....',
  '......ddd......',
], {
  d: '#234e8e', a: '#73e6ff', w: '#ffffff', b: '#367cc5', c: '#c4adfc',
  r: '#cafbff99', i: '#4eaeeb4a',
});
const glint = tile([
  '..w..',
  '..w..',
  'wwwww',
  '..w..',
  '..w..',
], { w: '#fffbdc' });
const ember = tile([
  '............d......',
  '.....d.....drrd....',
  '......dd.ddroord...',
  '...dd...droooorrd..',
  '.....dddrooyyyorrd.',
  '..dddrrrooyywwyorrd',
  'drrrrooooyywwwyorrd',
  '...dddrrrooyyyorrd.',
  '.......ddrroorrd...',
  '.........ddddd.....',
], { d: '#572d3c', r: '#bd492d', o: '#f67a38', y: '#ffc15b', w: '#fff2a0' });
const flame = tile([
  '.........d.......',
  '........drd......',
  '.......drod......',
  '....d..drood..d..',
  '...drd.drooyddrd.',
  '..drooddroooyord.',
  '..drooordroyyord.',
  '.drooyoodoyyworod',
  '.drooyyyyoywwyorod',
  'drooywwyywwwyyorod',
  '.drooyyywyyyorrd.',
  '..ddrroooorrdd...',
  '....dddddddd.....',
], { d: '#572d3c', r: '#bc482d', o: '#f67a38', y: '#ffc15b', w: '#fff2a0' });
const leaf = tile([
  '.............ddddd.',
  '.........ddddggydd',
  '......dddgggyyyd.',
  '....ddgggyyyyld..',
  '..ddggyyywllld...',
  '.dyyywwlllldd....',
  'dwwyllllddd......',
  '.ddmllld.........',
  '...dddd..........',
], { d: '#1c5148', m: '#368e60', g: '#66ba68', l: '#9cde7d', y: '#c3e98a', w: '#f3ffd0' });
const slash = tile([
  '...................ddd..',
  '...............ddddgwd..',
  '............dddgggwwd...',
  '..........ddgggywwdd....',
  '........ddggywwwdd......',
  '......ddggywwwdd........',
  '.....dggywwydd..........',
  '...ddgywwydd............',
  '..dgywwydd..............',
  '.dgywydd................',
  '.dwdd...................',
  '.dd.....................',
], { d: '#236454', g: '#61ae63', y: '#a8ec7c', w: '#f4ffe0' });
const collision = tile([
  '.........d.............',
  '........dwd............',
  'd.......dwd.......dd...',
  '.dd....dywd....dddwd...',
  '..dyd..dywd.dddywdd....',
  '...dyd.dywwdywwdd......',
  '....dyddwwwwydd........',
  '..dddywwwwwwwdddddddd..',
  'ddyyywwwwwwwwwwwwyyydd.',
  '..dddywwwwwwwdddddddd..',
  '....dyddwwwwydd........',
  '...dyd.dywwdywwdd......',
  '..dyd..dywd.dddywdd....',
  '.dd....dywd....dddwd...',
  'd.......dwd.......dd...',
  '........dwd............',
  '.........d.............',
], { d: '#634752', y: '#e6ab75', w: '#fff1cb' });

const BUBBLE_HIT = 7;
const BUBBLES = [
  { start: 0, lift: 7, size: 1, x: -4, y: -3, delay: 0 },
  { start: 1, lift: -5, size: .78, x: -9, y: 6, delay: 1 },
  { start: 1, lift: 15, size: .66, x: 5, y: -9, delay: 1 },
  { start: 2, lift: 1, size: .54, x: 7, y: 2, delay: 2 },
  { start: 3, lift: 10, size: .42, x: -4, y: -10, delay: 2 },
];
const POP_SHARDS = [[-1, -1], [0, -1.2], [1.1, -.65], [1, .45], [.15, .95], [-.85, .6]];

function drawBubble(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean) {
  const dir = direction(source, target), hit = frame - BUBBLE_HIT;
  if (layer === 'front') {
    for (const b of BUBBLES) {
      if (frame < b.start) continue;
      const age = hit - b.delay;
      const end = { x: target.x + dir * b.x, y: target.y + b.y };
      if (age < 0 || missed) {
        if (age > 1) continue;
        const p = (frame - b.start) / (BUBBLE_HIT + b.delay - b.start);
        const q = travel(source, end, p, b.lift);
        ctx.save();
        if (age >= 0) ctx.globalAlpha *= age ? .23 : .56;
        waterBubble(ctx, q.x, q.y, 1, b.size * Math.min(1, .45 + p * 2));
        if (b.size > .7 && frame === b.start + 4) glint(ctx, q.x - 4, q.y - 5);
        ctx.restore();
      } else if (age < 4) {
        const radius = 6 * b.size + age * 2.6;
        ctx.save();
        ctx.globalAlpha *= 1 - age / 4;
        for (let i = 0; i < 3; i++) {
          const start = i * Math.PI * 2 / 3 + b.lift;
          const span = 1.6 - age * .31;
          pixelArc(ctx, end, radius, radius, start, span, '#376abe', 2);
          pixelArc(ctx, end, radius, radius, start, span, i ? '#b4faff' : '#fff5ff', 1);
        }
        if (age === 0) glint(ctx, end.x, end.y, 1, b.size * 1.5);
        ctx.restore();
      }
    }
  } else if (layer === 'particles' && hit >= 0 && !missed) {
    ctx.globalAlpha *= 1 - hit / 7;
    for (const [i, [x, y]] of POP_SHARDS.entries()) {
      const dx = target.x + dir * x * (9 + 3 * hit), dy = target.y + y * (10 + 2 * hit) + hit * hit * .55;
      if (i % 2 === 0) waterBubble(ctx, dx, dy, 1, .33 - hit * .03);
      else glint(ctx, dx, dy, 1, .8 - hit * .08);
    }
  }
}

const EMBER_HIT = 5;
const CINDERS = [[-1.5, -.8], [-.7, -1.6], [.1, -2], [.9, -1.8], [1.3, -.9], [1.5, .15], [-1.25, .1], [.35, -.95]];
function drawEmber(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean) {
  const dir = direction(source, target), hit = frame - EMBER_HIT;
  if (layer === 'front' && hit < 0) {
    const p = [0, .08, .25, .49, .76][frame];
    const q = travel(source, target, p, 5);
    // 火星沿彈道剝落，尾焰會隨射角偏轉。
    for (let i = 1; i <= 5 && i * .064 < p; i++) {
      const c = travel(source, target, p - i * .064, 5);
      const y = c.y + (i % 2 ? -i : i) - frame * .5;
      pixel(ctx, '#b73639', c.x, y, 3, 2);
      pixel(ctx, i % 2 ? '#ffac46' : '#ffef95', c.x, y, 2, 1);
    }
    if (frame >= 2) {
      const wake = travel(source, target, p - .14, 5);
      ember(ctx, wake.x, wake.y + 2, dir, .56);
    }
    ember(ctx, q.x, q.y, dir, frame ? 1.07 : .55);
    if (frame > 1) glint(ctx, q.x + 5 * dir, q.y);
  } else if (hit >= 0 && !missed) {
    if (layer === 'front' && hit <= 4) {
      ctx.globalAlpha *= [1, 1, .9, .68, .44][hit];
      const height = [0, 4, 8, 10, 11][hit];
      if (hit < 3) {
        flame(ctx, target.x - dir * (7 + hit * 2), target.y - height * .4, -dir, .8 - hit * .13);
        glint(ctx, target.x, target.y - 4, 1, 1.8 - hit * .5);
      }
      flame(ctx, target.x, target.y - height, dir, [1.15, 1.45, 1.36, 1, .64][hit]);
      flame(ctx, target.x + dir * (9 + hit), target.y + 3 - height, -dir, .65);
    } else if (layer === 'back' && hit < 4) {
      ctx.globalAlpha *= .44 - hit * .1;
      flame(ctx, target.x + dir * 4, target.y - 7 - hit * 3, -dir, 1.7);
    } else if (layer === 'particles') {
      ctx.globalAlpha *= 1 - hit / 7;
      for (const [i, [vx, vy]] of CINDERS.entries()) {
        const x = target.x + dir * vx * (5 + hit * 3);
        const y = target.y + vy * (5 + hit * 2) - hit;
        pixel(ctx, '#bd492d', x - 1, y + 1, 3);
        pixel(ctx, i % 3 ? '#ffc15b' : '#fff2a0', x, y, 2);
      }
    }
  }
}

const LEAF_HIT = 5;
const LEAVES = [[-9, 10, .95], [1, -13, .67], [-14, 0, .6]];
function drawLeafblade(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean) {
  const dir = direction(source, target), hit = frame - LEAF_HIT;
  if (layer === 'front' && hit <= 0) {
    const p = [0, .12, .3, .54, .79, 1][frame];
    for (const [i, [x, arc, size]] of LEAVES.entries()) {
      if (i > frame) continue;
      const q = travel(source, target, p, arc);
      const bladeX = q.x + x * p * dir;
      const bladeY = q.y + Math.sign(arc) * p * 5;
      if (frame > 1) {
        const trail = travel(source, target, p - .13, arc);
        pixel(ctx, '#5eaa64', trail.x + x * p * dir, trail.y, 3, 2);
        pixel(ctx, '#d7ff9d', trail.x + x * p * dir, trail.y, 2);
      }
      leaf(ctx, bladeX, bladeY, dir, size * (frame ? 1 : .55));
      if (frame === 2 + i) glint(ctx, bladeX + dir * 5, bladeY - 2);
    }
  }
  if (hit < 0 || missed) return;
  if (layer === 'front' && hit <= 4) {
    ctx.globalAlpha *= [1, .95, .74, .48, .26][hit];
    slash(ctx, target.x + dir * hit * 3, target.y - hit * 1.5, dir, [1, 1.45, 1.55, 1.5, 1.42][hit]);
    if (hit <= 2) {
      slash(ctx, target.x - dir * 8, target.y + 6, dir, .56);
      glint(ctx, target.x + dir * (6 * hit - 2), target.y - hit * 4, 1, 1.45 - hit * .34);
    }
  } else if (layer === 'particles') {
    ctx.globalAlpha *= 1 - hit / 7;
    for (const [i, [vx, vy]] of POP_SHARDS.entries()) {
      const x = target.x + dir * vx * (9 + hit * 3), y = target.y + vy * (6 + hit * 2) + hit * hit * .45;
      if (i % 2 === 0) leaf(ctx, x, y, dir * Math.sign(vx || 1), .24);
      else pixel(ctx, '#c3e98a', x, y, 2);
    }
  }
}

const TACKLE_HIT = 5;
const DASH_STEPS = [0, -.04, -.07, .13, .57, 1, .8, .51, .22, .05, 0];
function drawTackle(ctx: CanvasRenderingContext2D, layer: FxLayer, frame: number, source: FxPoint, target: FxPoint, missed: boolean, dir = direction(source, target)) {
  const hit = frame - TACKLE_HIT;
  if (layer === 'back' && frame >= 2 && frame <= 6) {
    const length = [5, 11, 21, 24, 10][frame - 2];
    ctx.globalAlpha *= [.44, .58, .88, .76, .4][frame - 2];
    for (const [shift, y, w] of [[14, -5, length], [20, 0, length + 4], [11, 6, length - 2]]) {
      const left = source.x - dir * shift - (dir > 0 ? w : 0);
      pixel(ctx, '#635f78', left, source.y + y + 1, w);
      pixel(ctx, '#e4e1d7', left + 2, source.y + y, w - 2);
    }
  }
  if (hit < 0 || missed) return;
  if (layer === 'front' && hit <= 3) {
    ctx.globalAlpha *= [1, .9, .6, .34][hit];
    collision(ctx, target.x + dir * hit * 2, target.y, dir, [1.12, 1.26, 1.38, 1.38][hit]);
    const radius = 8 + 3 * hit;
    const center = { x: target.x + dir * hit * 2, y: target.y };
    const start = dir > 0 ? -.95 : Math.PI - .95;
    pixelArc(ctx, center, radius, radius * 1.1, start, 1.9, '#ffeaa3', 1);
  } else if (layer === 'particles') {
    ctx.globalAlpha *= 1 - hit / 6;
    for (const [i, [vx, vy]] of POP_SHARDS.entries()) {
      const x = target.x + dir * vx * (11 + hit * 3);
      const y = target.y + vy * (7 + hit * 2) + hit * hit * .6;
      pixel(ctx, '#93747a', x - 1, y + 1, 3);
      pixel(ctx, i < 3 ? '#fff1cb' : '#e6ab75', x, y, 2);
    }
  }
}

export const STARTER_FX: Partial<Record<string, AnimatedFx>> = {
  bubble: { frames: 14, frameMs: 56, hitFrame: BUBBLE_HIT, socket: 'mouth', draw: drawBubble },
  tackle: { frames: 11, frameMs: 52, hitFrame: TACKLE_HIT, socket: 'body', draw: drawTackle, dash: (frame, missed) => dashProgress(DASH_STEPS, frame, missed) },
  ember: { frames: 12, frameMs: 58, hitFrame: EMBER_HIT, socket: 'mouth', draw: drawEmber },
  leafblade: { frames: 12, frameMs: 54, hitFrame: LEAF_HIT, socket: 'crown', draw: drawLeafblade },
};
