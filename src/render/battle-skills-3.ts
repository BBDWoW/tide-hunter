import type { AnimatedFx, FxLayer, FxPoint as P } from './skill-fx-helpers';
import { ring, flash, shard } from './fx-details';
import { glow } from './dragonStorm';
import { mix, rise } from './ultimate-fx-shared';

type C = CanvasRenderingContext2D;
const tau = Math.PI * 2, pearl = '#ffffee', sea = '#40dfff', foam = '#affffd', gold = '#ffb432', coral = '#ff5321';
const spectrum = ['#8b91ff', '#fa9fff', '#82ffdf', '#63cfff'];
const seed = (i: number) => { const v = Math.sin(i * 72.61 + 1) * 14732; return v - Math.floor(v) };
type Cast = { c: C; layer: FxLayer; a: P; b: P; t: number; f: number; q: number; dir: number };
const water = ['azuretide', 'seagodbreath', 'waterspout', 'dragonpulse', 'whalecry', 'aquajet', 'sharkrend', 'surge', 'crabcannon', 'bubbleguard'] as const;
const volcanic = ['blaze', 'flareblitz', 'coreburst', 'scorch', 'obsidianedge'] as const;
const ice = ['aurorabeam', 'aurorawing', 'icewall', 'frostfang', 'frostcrack'] as const;

// 白浪沿彈道外翻，末段水滴受重力牽引。回復水珠另循弧線回到施術者。
function spray(c: C, p: P, t: number, n: number) {
  for (let i = 0; i < n; i++) {
    const x = p.x + (i % 2 ? 1 : -1) * (5 + seed(i) * 11 + t * (1 + seed(i + 8) * 3));
    const y = p.y + 9 - (t + 1) * (3 + seed(i + 3) * 6) + t * t * .85;
    c.fillStyle = sea; c.fillRect(x, y, 1.6, 3); c.fillStyle = pearl; c.fillRect(x, y, 1, 1.6);
  }
}
function tide(id: typeof water[number], { c, layer, a, b, t, f, q, dir }: Cast) {
  const guard = id === 'bubbleguard', heal = id === 'surge';
  if (guard || heal) {
    const radius = 12 + q * 12;
    if (layer === 'back') {
      glow(c, a, 35, heal ? '#44eea0' : sea, .7 * q);
      ring(c, { x: 0, y: 15 }, radius, .27, foam);
    }
    if (layer === 'front' && guard) {
      ring(c, a, radius, 1, '#86eaffcc');
      ring(c, a, radius - 2, 1, pearl, 3.5 + f * .04, .85);
      ring(c, a, radius + 1, 1, '#ffbfee', .24, 1.12);
    }
    if (layer === 'particles') for (let i = 0; i < 10; i++) {
      const angle = tau * i / 10 + f * .12;
      const x = Math.cos(angle) * (guard ? radius : 17), y = guard ? Math.sin(angle) * radius : 17 - (i * 9 + f * 3) % 40;
      if (heal) flash(c, x, y, 1 + seed(i) * 2, '#6affb5');
      else if (i % 2 === 0) ring(c, { x, y }, 1.6 + seed(i) * 1.3, 1, foam);
    }
    return;
  }
  const spout = id === 'waterspout', pulse = id === 'dragonpulse', cry = id === 'whalecry', cannon = id === 'crabcannon';
  const p = mix(a, b, q ** 1.45);
  if (layer === 'back') {
    if (id === 'aquajet' && t <= 0) {
      for (let i = 0; i < 12; i++)shard(c, { x: a.x - dir * (9 + i), y: a.y + i * 2 - 11 }, dir > 0 ? Math.PI : 0, 12 + seed(i) * 26, 1.3, i % 2 ? sea : foam);
    } else if (spout) {
      for (let i = 0; i < 7; i++) {
        const h = i / 6, angle = i * .62 + f * dir * .78;
        const v = { x: p.x + 3 * Math.cos(angle), y: p.y + 15 - h * 42 };
        ring(c, v, 7 + h * 21, .22, i % 2 ? foam : sea, angle, 4.7);
        c.fillStyle = '#158cd765'; c.beginPath(); c.ellipse(v.x, v.y, 7 + h * 21, 5, 0, 0, tau); c.fill();
      }
    } else if (pulse || cry || cannon) {
      c.save(); c.translate(a.x, a.y); c.rotate(Math.atan2(b.y - a.y, b.x - a.x));
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      for (let i = 0; i < 4; i++) {
        const k = q - i * .16; if (k < 0) continue;
        const x = d * k;
        const r = cannon ? 5 + k * 4 : 6 + k * (cry ? 22 : 15);
        c.save(); c.translate(x, 0); c.scale(.33, 1);
        ring(c, { x: 0, y: 0 }, r, 1, pulse ? spectrum[i] : foam);
        if (pulse) ring(c, { x: 0, y: 0 }, r + 3, 1, gold, f * .5, 2);
        c.restore();
      }
      c.restore();
    }
    if (t < 0) glow(c, p, cannon ? 14 : 23, pulse ? spectrum[0] : sea, .6);
    else {
      glow(c, b, 34, pulse ? spectrum[1] : sea, .64 * rise(6 - t, 6));
      ring(c, { x: b.x, y: b.y + 12 }, 12 + 5 * t, .24, foam);
    }
  }
  if (layer !== 'particles' || t < 0) return;
  if (id === 'seagodbreath' || id === 'azuretide') {
    for (let i = 0; i < 6; i++) {
      const u = rise(t - i * .33, 6), v = mix(b, a, u);
      v.y -= (9 + seed(i) * 18) * Math.sin(u * Math.PI);
      glow(c, v, 6, '#69ffc2', .65); flash(c, v.x, v.y, 1.6, pearl);
    }
  }
  if (id === 'sharkrend') {
    for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) {
      shard(c, { x: b.x + i * 6, y: b.y + s * (13 + t * 2 - Math.abs(i)) }, -s * Math.PI / 2, 8, 2.3, foam);
    }
  } else if (cry || pulse) {
    for (let i = 0; i < 12; i++) {
      const u = i * tau / 12;
      shard(c, { x: b.x + Math.cos(u) * (11 + t * 4), y: b.y + Math.sin(u) * (11 + t * 4) }, u, 6, 1.4, pulse ? spectrum[i % 4] : foam);
    }
  } else spray(c, b, t, id === 'azuretide' ? 26 : 14);
}

// 熔核先向心收束，亮部在落點背後展開，碎屑與火星分開退場。
function magma(id: typeof volcanic[number], { c, layer, a, b, t, f, q, dir }: Cast) {
  const core = id === 'coreburst', dash = id === 'flareblitz', slash = id === 'obsidianedge', burn = id === 'scorch';
  if (layer === 'back') {
    const p = core || dash ? a : mix(a, b, q * q);
    if (t < 0) {
      glow(c, p, core ? 42 : 24, coral, .9 * q);
      if (core) for (let i = 0; i < 24; i++) {
        const u = tau * i / 24 + f * .13, r = 12 + (-t) * (3 + seed(i) * 4);
        shard(c, { x: p.x + r * Math.cos(u), y: p.y + r * Math.sin(u) }, u + Math.PI, 9, 1.4, gold);
      }
      if (dash) for (let i = 0; i < 16; i++) {
        const y = i * 2 - 16;
        shard(c, { x: a.x - dir * 14, y: a.y + y }, dir > 0 ? Math.PI - y * .009 : y * .009, 14 + seed(i) * 34, 2.3, i % 3 ? coral : gold);
      }
    } else if (!slash) {
      const n = core ? 28 : burn ? 8 : 16;
      glow(c, b, core ? 62 : 36, coral, rise(7 - t, 7) * .87);
      for (let i = 0; i < n; i++) {
        const angle = tau * i / n, r = 10 + t * 4 + seed(i) * 9;
        const v = { x: b.x + Math.cos(angle) * r, y: b.y + Math.sin(angle) * r - t * 1.4 };
        if (burn) shard(c, v, -Math.PI / 2, 6 + seed(i) * 8, 3, coral);
        else shard(c, v, angle, (core ? 30 : 16) * rise(7 - t, 7) * (.42 + seed(i)), 2 + seed(i) * 3, i % 2 ? gold : coral);
      }
      if (core) {
        ring(c, a, 19 + t * 4, .74, coral);
        ring(c, b, 14 + t * 7, .68, pearl); ring(c, b, 17 + t * 7, .68, gold);
      }
    }
  }
  if (layer !== 'particles' || t < 0) return;
  if (slash && t < 3) {
    c.save(); c.translate(b.x, b.y); c.scale(dir, 1); c.rotate(-.83);
    c.fillStyle = '#251442'; c.beginPath(); c.moveTo(-27, 3); c.lineTo(0, -4); c.lineTo(32, -3); c.lineTo(2, 2); c.fill();
    shard(c, { x: -10, y: 0 }, 0, 41, 1.3, '#ff6f35'); c.restore();
  }
  for (let i = 0; i < (core ? 36 : 17); i++) {
    const u = i * 2.4, r = 10 + seed(i) * 11 + t * (1 + i % 4);
    const x = b.x + r * Math.cos(u), y = b.y + r * Math.sin(u) - t * 2.8;
    c.fillStyle = slash ? '#4c2869' : i % 2 ? gold : coral; c.fillRect(x, y, 2, 3);
    c.fillStyle = pearl; c.fillRect(x, y, 1, 1);
  }
}

function frost(id: typeof ice[number], { c, layer, a, b, t, f, q, dir }: Cast) {
  const wing = id === 'aurorawing', wall = id === 'icewall', beam = id === 'aurorabeam';
  if (wing || wall) {
    if (layer === 'back') {
      glow(c, a, 34, sea, q * .65);
      if (wing) for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
        const angle = side > 0 ? -.25 - i * .13 : Math.PI + .25 + i * .13;
        shard(c, { x: side * (11 + i), y: 8 - i * 2 }, angle, (13 + i) * q, 3, spectrum[i % 4]);
      }
    }
    if (layer === 'particles') for (let i = 0; i < 9; i++) {
      const x = wall ? dir * (17 + seed(i) * 12) : (i % 2 ? 1 : -1) * (20 + seed(i) * 19);
      const y = 15 - (f * 3 + i * 11) % 41;
      flash(c, x, y, 1 + i % 3, spectrum[i % 4]);
    }
    return;
  }
  if (layer === 'back') {
    if (beam) {
      for (let i = 0; i < 4; i++) {
        const u = q - i * .1; if (u < 0) continue;
        const p = mix(a, b, u);
        p.y -= Math.sin(u * Math.PI) * 12;
        glow(c, p, 16, spectrum[i], .58);
        ring(c, p, 6 + i * 2, 1, spectrum[i], f * .62 + i, 2.6);
      }
    }
    if (t >= 0) {
      glow(c, b, 37, sea, rise(6 - t, 6) * .74);
      if (id === 'frostcrack') for (let i = 0; i < 12; i++) {
        const angle = i * tau / 12;
        c.save(); c.translate(b.x, b.y); c.rotate(angle);
        c.strokeStyle = i % 2 ? pearl : sea; c.lineWidth = 1.3; c.beginPath(); c.moveTo(0, 0); c.lineTo(15, 4); c.lineTo(21, -1); c.lineTo(27 + t * 2, 2); c.stroke(); c.restore();
      }
    }
  }
  if (layer !== 'particles' || t < 0) return;
  if (id === 'frostfang') for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) {
    shard(c, { x: b.x + i * 9, y: b.y + s * (17 + t * 2) }, -s * Math.PI / 2, 8 + Math.abs(i) * 5, 3, sea);
  }
  for (let i = 0; i < 17; i++) {
    const angle = i * 2.4, r = 12 + seed(i) * 7 + t * (2 + i % 3);
    shard(c, { x: b.x + Math.cos(angle) * r, y: b.y + Math.sin(angle) * r + t * t * .3 }, angle + t * .15, 2 + i % 5, 1.6, beam ? spectrum[i % 4] : foam);
  }
}

function install<T extends string>(table: Partial<Record<string, AnimatedFx>>, ids: readonly T[], draw: (id: T, v: Cast) => void) {
  for (const id of ids) {
    const base = table[id]; if (!base) continue;
    const wide = ['azuretide', 'dragonpulse', 'whalecry', 'blaze', 'coreburst', 'aurorabeam', 'frostcrack'].includes(id);
    table[id] = {
      ...base, stage: wide || base.stage, draw(c, layer, f, a, b, miss, dir, arena, count) {
        if (miss || arena.reduced) return base.draw(c, layer, f, a, b, miss, dir, arena, count);
        const t = f - base.hitFrame, q = rise(f, base.hitFrame), alpha = rise(base.frames - 1 - f, 4);
        if (wide && layer === 'back') {
          c.save(); c.globalAlpha *= rise(f, 4) * alpha;
          c.fillStyle = id === 'coreburst' ? '#220c31a8' : '#06164258'; c.fillRect(arena.x, arena.y, arena.w, arena.h); c.restore();
        }
        const behind = t >= 0 && !base.self;
        const original = (part: FxLayer) => { c.save(); base.draw(c, part, f, a, b, miss, dir, arena, count); c.restore() };
        if (!behind || layer !== 'front') original(layer);
        if (behind && layer === 'back') original('front');
        c.save(); c.globalAlpha *= alpha * rise(f + 1, 3);
        draw(id, { c, layer, a, b, t, f, q, dir }); c.restore();
      }
    };
  }
}
export function addTidalEffects(table: Partial<Record<string, AnimatedFx>>) {
  install(table, water, tide);
  install(table, volcanic, magma);
  install(table, ice, frost);
}
