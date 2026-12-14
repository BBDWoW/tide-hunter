import { dashProgress, pixel, pixelArc, tile, travel, type AnimatedFx } from './skill-fx-helpers';

// 龜甲外緣的金縫與浪尖分色。中心留空，命中時仍看得見受擊者。
const scute = tile([
  '....ggg....',
  '..ggwwwgg..',
  '.gwbbbbbwg.',
  'ggbbaaabbgg',
  'g.baa.aab.g',
  'g.ba...ab.g',
  'g.baa.aab.g',
  'ggbbaaabbgg',
  '.gcbbbbbcg.',
  '..ggcccgg..',
  '....ggg....',
], {g:'#f3bd66',w:'#fff9cf',b:'#2588a6',a:'#95f6ea',c:'#314e86'});
const shard = tile([
  '..w...',
  '.wag..',
  'waagg.',
  '.aggc.',
  '..gc..',
], {w:'#fffbe5',a:'#f7db93',g:'#af724f',c:'#593f52'});
const shellSteps = [0,-.03,-.06,-.045,.07,.41,.83,1,.95,.76,.49,.23,.06,0];
const shell: AnimatedFx = {
  frames: 14, frameMs: 50, hitFrame: 7, socket: 'core',
  dash: (frame, miss) => dashProgress(shellSteps, frame, miss),
  dashLift: frame => -3 * Math.sin(Math.PI * frame / 14),
  draw(ctx, layer, frame, source, target, missed, face, arena) {
    if (layer === 'front' && frame < 9) {
      const edge = travel(source, target, Math.max(0, frame - 4) * .12);
      const spread = Math.min(1, (frame + 1) / 4);
      for (let i = -1; i <= 1; i++) {
        scute(ctx, edge.x + face * (9 - Math.abs(i) * 4), edge.y + i * 10 * spread, face, spread);
      }
    }
    const age = frame - 7;
    if (age < 0 || missed) return;
    if (layer === 'back') {
      ctx.globalAlpha *= 1 - age / 7;
      pixelArc(ctx, target, 9 + age * 4, 8 + age * 3, 0, Math.PI * 2, '#ffd491', 2);
    }
    if (layer === 'particles' && !arena.reduced) {
      for (let i = 0; i < 10; i++) {
        const x = target.x + face * (i - 3) * (age + 1);
        const y = target.y - (i % 4 + 3) * (age + 1) + age * age * .85;
        shard(ctx, x, y, i % 2 ? 1 : -1, 1 - age / 9);
        pixel(ctx, '#aff7ff', x - 2 * face, y + 5, 1, 3);
      }
    }
  },
};
const reflux: AnimatedFx = {
  frames: 18, frameMs: 48, hitFrame: 10, socket: 'core',
  draw(ctx, layer, frame, source, target, missed, face) {
    if (layer !== 'front') return;
    const age = frame - 10;
    if (age >= 0 && missed) return;
    const front = travel(source, target, Math.min(1, Math.max(0, (frame - 3) / 7)));
    const spread = age < 0 ? Math.min(12, 3 + frame) : 12 + age * 3;
    const stretch = age < 0 ? .42 : Math.min(1, .42 + age * .16);
    if (age >= 0) ctx.globalAlpha *= 1 - age / 8;
    const angle = frame * .21 * face;
    for (let i = 0; i < 6; i++) {
      const a = angle + i * Math.PI / 3;
      pixelArc(ctx, front, spread * stretch, spread, a, .80, i % 2 ? '#87fbff' : '#f2d9ff', 2);
      scute(ctx, front.x + Math.cos(a) * spread * stretch, front.y + Math.sin(a) * spread, face, age < 0 ? .45 : .72);
    }
    if (age < 0) scute(ctx, front.x, front.y, face, 1);
  },
};
export const ORACLE_SKILLS_FX = { oracle_shell: shell, oracle_reflux: reflux };
