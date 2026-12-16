import type { AnimatedFx, FxPoint as P, FxLayer } from './skill-fx-helpers';
import { glow } from './dragonStorm';
import { mix, rise } from './ultimate-fx-shared';
type C = CanvasRenderingContext2D;
const tau = Math.PI * 2, white = '#ffffec', mint = '#6affb4', cyan = '#52f6ff', violet = '#ac65ff', gold = '#ffba47';
const random = (i: number) => { const n = Math.sin(i * 31.77 + 12.38) * 8291; return n - Math.floor(n) };
type Scene = { c: C; layer: FxLayer; a: P; b: P; dir: number; t: number; f: number; q: number };
function ring(c: C, p: P, r: number, ratio: number, color: string, start = 0, span = tau) {
  c.beginPath(); c.ellipse(p.x, p.y, r, r * ratio, 0, start, start + span);
  c.strokeStyle = color; c.lineWidth = 1; c.stroke();
}
function shard(c: C, p: P, angle: number, len: number, w: number, color: string) {
  c.save(); c.translate(p.x, p.y); c.rotate(angle);
  c.fillStyle = color; c.beginPath(); c.moveTo(-len * .3, 0); c.lineTo(0, -w); c.lineTo(len, 0); c.lineTo(0, w); c.fill();
  c.fillStyle = white; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -w * .74); c.lineTo(len, 0); c.fill(); c.restore();
}
function flash(c: C, x: number, y: number, r: number, color: string) {
  c.fillStyle = color; c.fillRect(x - r, y - .5, r * 2, 1); c.fillRect(x - .5, y - r, 1, r * 2);
  c.fillStyle = white; c.fillRect(x - 1, y - 1, 2, 2);
}

const leaves = ['leafblade', 'photosynth', 'thornburst', 'sporecloud', 'petalstorm'] as const;
function garden(id: typeof leaves[number], { c, layer, a, b, t, f, q, dir }: Scene) {
  if (id === 'photosynth') {
    if (layer === 'back') {
      glow(c, a, 35, '#bdff51', q * .85);
      for (let i = -2; i <= 2; i++) {
        c.fillStyle = i % 2 ? '#edffaf60' : '#faffca96';
        c.beginPath(); c.moveTo(i * 9 - 4, -46); c.lineTo(i * 9 + 3, -46); c.lineTo(i * 6 + 5, 15); c.lineTo(i * 6 - 2, 15); c.fill();
      }
      ring(c, { x: 0, y: 15 }, 21 * q, .25, mint);
    } else if (layer === 'particles') for (let i = 0; i < 11; i++) {
      const y = 19 - (f * 3 + i * 9) % 48;
      flash(c, Math.sin(i * 5 + f * .09) * 20, y, 1 + random(i) * 2, '#eaff81');
    }
    return;
  }
  const flower = id === 'petalstorm', toxic = id === 'sporecloud', thorn = id === 'thornburst';
  const color = flower ? '#ff77c7' : toxic ? '#ba87ff' : mint;
  const p = mix(a, b, q * q);
  if (layer === 'back') {
    glow(c, p, flower ? 34 : 22, color, .55);
    if (thorn && t >= 0) {
      for (let i = -3; i <= 3; i++) {
        const height = (26 + random(i) * 14) * rise(t + 2, 3);
        shard(c, { x: b.x + i * 6, y: b.y + 13 }, -Math.PI / 2 + i * .16, height, 4.2, i % 2 ? '#29967c' : '#90dc39');
      }
    }
    if (flower || toxic) for (let i = 0; i < 20; i++) {
      const angle = i * 2.4 + f * .38 * dir, r = 12 + random(i) * 20;
      const x = p.x + Math.cos(angle) * r, y = p.y + Math.sin(angle) * r * .65;
      if (toxic) ring(c, { x, y: y - f * .65 }, 1 + random(i) * 3, .95, i % 3 ? color : '#d5ff63');
      else shard(c, { x, y }, angle + 1.57, 4 + i % 5, 2, i % 3 ? color : mint);
    }
  }
  if (layer === 'particles' && t >= 0) {
    if (id === 'leafblade' && t < 3) {
      c.save(); c.translate(b.x, b.y); c.scale(dir, 1); c.rotate(-.84);
      shard(c, { x: -12 + t * 7, y: 0 }, 0, 43 - t * 8, 2.6, mint); c.restore();
    }
    for (let i = 0; i < 14; i++) {
      const angle = i * 2.4 + f * .14, r = 9 + t * (1 + random(i) * 3);
      const x = b.x + r * Math.cos(angle), y = b.y + r * Math.sin(angle) - t;
      if (toxic) flash(c, x, y - t * 2, 1.4, '#d6ff63');
      else shard(c, { x, y }, angle + f * .28, 2 + i % 4, 1.4, color);
    }
  }
}

const abyss = ['darkbite', 'soulsip', 'abyssmaw', 'shadowsneak', 'bloodtide'] as const;
function shadow(id: typeof abyss[number], { c, layer, a, b, t, f, q, dir }: Scene) {
  const red = id === 'bloodtide', maw = id === 'abyssmaw', drain = id === 'soulsip', sneak = id === 'shadowsneak';
  const color = red ? '#ff3369' : violet;
  const p = { x: b.x, y: b.y + 13 };
  if (layer === 'back') {
    if (sneak || red) {
      for (let i = 0; i < 7; i++) {
        const u = q - i * .09;
        if (u < 0) continue;
        const v = mix(a, p, u);
        c.fillStyle = red ? '#901042af' : '#211635ce';
        c.beginPath(); c.ellipse(v.x, v.y, 10, 3 + i * .24, 0, 0, tau); c.fill();
        if (red) shard(c, v, -1.57 + dir * .4, 8 + Math.sin(i + f) * 5, 3, color);
      }
    }
    if (maw) {
      c.save();
      c.translate(0, -8 * q);
      const r = 3 + q * 22;
      c.fillStyle = '#1b0938ee'; c.beginPath(); c.arc(b.x, b.y, r, 0, tau); c.fill();
      for (let i = 0; i < 12; i++) {
        const angle = tau * i / 12 + dir * f * .083;
        ring(c, b, r + 2, 1, i % 2 ? color : '#ff91c7', angle, .4);
        shard(c, { x: b.x + r * Math.cos(angle), y: b.y + r * Math.sin(angle) }, angle + Math.PI, 6 + rise(t + 2, 2) * 9, 3, color);
      }
      c.restore();
    }
    glow(c, b, maw ? 42 : 26, color, .55 * q);
    if (drain && t > 2) glow(c, a, 22, mint, rise(t - 2, 4) * .8);
  }
  if (layer !== 'particles' || t < 0) return;
  if (drain) {
    for (let i = 0; i < 8; i++) {
      const u = rise(t - i * .28, 5);
      const v = mix(b, a, u);
      v.y += Math.sin(u * Math.PI) * (i % 2 ? 1 : -1) * (8 + random(i) * 11);
      glow(c, v, 6, mint, .58); flash(c, v.x, v.y, 2, mint);
    }
  } else if (sneak || id === 'darkbite') {
    for (let i = -1; i <= 1; i++) {
      const x = b.x + dir * (i * 7 + t * 3), y = b.y + i * 4;
      if (sneak) shard(c, { x: x - dir * 12, y: y + 13 }, dir > 0 ? -.83 : -2.31, 35, 1.7, color);
      else for (const s of [-1, 1]) shard(c, { x, y: y + s * (14 + t * 2) }, -s * Math.PI / 2, 10, 2, '#ff96cc');
    }
  } else for (let i = 0; i < 18; i++) {
    const angle = i * 2.4 + f * .11;
    const r = 17 + t * 2;
    shard(c, { x: b.x + Math.cos(angle) * r, y: b.y + Math.sin(angle) * r }, angle, 4, 1.3, color);
  }
}

const data = ['bitshot', 'glitchwave', 'datastorm', 'firewall', 'crash'] as const;
function digital(id: typeof data[number], { c, layer, a, b, t, f, q, dir }: Scene) {
  const wall = id === 'firewall', storm = id === 'datastorm', glitch = id === 'glitchwave', crash = id === 'crash';
  const magenta = '#ff5ac1';
  if (wall) {
    if (layer === 'particles') return;
    c.scale(dir, 1);
    if (layer === 'back') glow(c, a, 28, cyan, .53);
    if (layer === 'front' && t >= -3 && t < 5) {
      const y = 16 - (t + 3) * 4.5;
      glow(c, { x: 21, y }, 11, cyan, .65);
      c.fillStyle = white; c.fillRect(13, y, 14, .8);
    }
    for (let i = -2; i <= 2; i++)for (let j = -1; j <= 1; j++) {
      if ((j < 0) !== (layer === 'back') || f < Math.abs(i) + j + 1) continue;
      const x = 17 + j * 5, y = i * 8 + j * 2;
      c.fillStyle = '#07469b8c'; c.fillRect(x, y - 4, 4, 7);
      c.strokeStyle = (i + f) % 4 ? cyan : white; c.lineWidth = .62; c.strokeRect(x, y - 4, 4, 7);
    }
    return;
  }
  const p = mix(a, b, q * q);
  if (layer === 'back') {
    glow(c, p, storm ? 38 : 22, cyan, .58);
    if (storm) for (let i = 0; i < 16; i++) {
      const x = b.x + (i - 8) * 5, y = b.y - 56 + (f * 5 + i * 27) % 76;
      for (let j = 0; j < 6; j++) {
        c.fillStyle = j === 0 ? white : i % 3 ? '#68fffba6' : '#5599ff99';
        c.fillRect(x, y - j * 4, random(i + j) > .45 ? 2 : 1, 2);
      }
    }
    if (crash || glitch) {
      c.save(); c.translate(p.x, p.y); c.rotate(crash ? Math.PI / 4 : 0);
      for (let i = 0; i < 3; i++) {
        const r = 9 + i * 6 + (t < 0 ? -t : t);
        c.strokeStyle = i % 2 ? magenta : cyan; c.lineWidth = .86; c.strokeRect(-r, -r, r * 2, r * 2);
      }
      c.restore();
    }
    if (id === 'bitshot') for (let j = 1; j <= 6; j++) {
      const v = mix(a, b, Math.max(0, q * q - j * .06));
      c.fillStyle = j % 2 ? cyan : white; c.fillRect(v.x, v.y + j % 3 - 1, 4, 1.6);
    }
  }
  if (layer === 'particles' && t >= 0) for (let i = 0; i < (storm ? 32 : 16); i++) {
    const angle = i * 2.4, r = 11 + random(i) * 12 + t * 1.6;
    const x = b.x + Math.cos(angle) * r, y = b.y + Math.sin(angle) * r;
    c.fillStyle = i % 3 ? cyan : magenta;
    if (glitch || crash) {
      c.fillRect(x, y, 2 + random(f + i) * 12, 1 + i % 2);
      c.fillStyle = white; c.fillRect(x + dir * 4, y + 1, 3, 1);
    } else c.fillRect(x, y, 1 + i % 3, 2);
  }
}

const impacts = ['microquake', 'rollout', 'bodyslam', 'bigquake', 'stunslam'] as const;
function earth(id: typeof impacts[number], { c, layer, a, b, t, f, q, dir }: Scene) {
  const big = id === 'bigquake', quake = big || id === 'microquake', slam = id === 'bodyslam';
  const floor = { x: b.x, y: b.y + (quake ? 0 : 14) };
  if (layer === 'back') {
    if (t < 0 && quake && q >= .54) {
      const progress = (q - .54) / .46;
      glow(c, a, 27, gold, .78 * (1 - progress));
      for (let i = 0; i < 5; i++) {
        const u = progress - i * .1; if (u < 0) continue;
        const p = mix(a, b, u);
        ring(c, p, 8 + i * 3, .21, i ? gold : white);
        shard(c, p, -1.57, (big ? 10 : 4) + random(i) * 8, big ? 6 : 3, '#c47742');
      }
    }
    if (t < 0 && !quake) {
      if (id === 'rollout') {
        for (let i = 0; i < 4; i++)ring(c, a, 23, .86, i % 2 ? white : gold, f * dir + i * 1.57, 1.15);
      } else for (let i = 0; i < 12; i++) {
        const x = a.x - dir * (10 + random(i) * 16), y = a.y + i * 3 - 17;
        shard(c, { x, y }, slam ? -1.57 - dir * .4 : dir < 0 ? 0 : Math.PI, 12 + random(i) * 20, 1.1, gold);
      }
    }
    if (t >= 0) {
      glow(c, floor, big ? 49 : 31, gold, .68);
      const r = (9 + t * 6) * (big ? 1.35 : 1);
      ring(c, floor, r, .24, white); ring(c, floor, r + 5, .24, gold);
      if (big || slam) for (let i = 0; i < 14; i++) {
        const angle = i * tau / 14, x = Math.cos(angle), y = Math.sin(angle) * .32;
        c.beginPath(); c.moveTo(floor.x, floor.y);
        c.lineTo(floor.x + x * r * .45 + 3, floor.y + y * r * .45 - 2);
        c.lineTo(floor.x + x * r, floor.y + y * r);
        c.strokeStyle = '#502537'; c.lineWidth = 2.8; c.stroke();
        c.strokeStyle = gold; c.lineWidth = .91; c.stroke();
      }
    }
  }
  if (layer !== 'particles' || t < 0) return;
  if (id === 'stunslam') for (let i = 0; i < 5; i++) {
    const angle = i * tau / 5 + t * .65;
    flash(c, b.x + Math.cos(angle) * 16, b.y - 19 + Math.sin(angle) * 4, 3, gold);
  }
  for (let i = 0; i < (big ? 26 : 12); i++) {
    const x = floor.x + (i % 2 ? 1 : -1) * (8 + random(i) * 14 + t * (1 + i % 4));
    const y = floor.y - (t + 1) * (3 + random(i + 6) * (big ? 8 : 4)) + t * t * .99;
    const w = 1 + random(i + 19) * 3;
    c.fillStyle = '#613846'; c.fillRect(x, y, w, w);
    c.fillStyle = gold; c.fillRect(x, y, w, 1);
  }
}

// 保留既有位移、連打和命中格。大面積的爆發改在角色背後繪製。
function register<T extends string>(table: Partial<Record<string, AnimatedFx>>, ids: readonly T[], paint: (id: T, v: Scene) => void) {
  for (const id of ids) {
    const base = table[id]; if (!base) continue;
    const wide = ['petalstorm', 'abyssmaw', 'datastorm', 'bigquake', 'bodyslam'].includes(id);
    table[id] = {
      ...base, stage: wide || base.stage,
      stompHeight: id === 'bigquake' ? 13 : id === 'microquake' ? 5 : base.stompHeight,
      draw(c, layer, f, a, b, miss, dir, arena, count) {
        if (arena.reduced || miss) return base.draw(c, layer, f, a, b, miss, dir, arena, count);
        const t = f - base.hitFrame, q = rise(f, base.hitFrame), alpha = rise(base.frames - 1 - f, 4);
        if (wide && layer === 'back') {
          c.save(); c.globalAlpha *= alpha * rise(f, 4); c.fillStyle = '#090f3c66';
          c.fillRect(arena.x, arena.y, arena.w, arena.h); c.restore();
        }
        const behind = t >= 0 && ['petalstorm', 'bigquake', 'bodyslam', 'abyssmaw', 'datastorm', 'crash', 'thornburst', 'darkbite', 'bloodtide', 'rollout', 'stunslam', 'shadowsneak', 'glitchwave'].includes(id);
        const original = (part: FxLayer) => {
          c.save(); base.draw(c, part, f, a, b, miss, dir, arena, count); c.restore();
        };
        const rising = (id === 'bigquake' || id === 'microquake') && t < 0;
        if (!rising && id !== 'firewall' && !(id === 'soulsip' && t >= 0)) {
          if (!behind || layer !== 'front') original(layer);
          if (behind && layer === 'back') original('front');
        }
        c.save(); c.globalAlpha *= alpha * rise(f + 1, 3);
        paint(id, { c, layer, a, b, t, f, q, dir }); c.restore();
      }
    };
  }
}

export function addBattleEffects(table: Partial<Record<string, AnimatedFx>>) {
  register(table, leaves, garden);
  register(table, abyss, shadow);
  register(table, data, digital);
  register(table, impacts, earth);
}
