import { pattern, weatherAt } from '../game/battlePatterns';
import type { BattleState } from '../game/battle';

// 天象在角色後方播放。位置只取決於時間，畫面更新不會改變戰鬥亂數。
export function drawBattleWeather(c: CanvasRenderingContext2D, s: BattleState, t: number, target?: { x: number; y: number; w: number; h?: number } | null) {
  const weather = weatherAt(s), boss = pattern(s);
  if (!weather && !boss) return;
  const center = target ? Math.round(target.x + target.w / 2) : 182;
  const floor = target ? Math.round(target.y + (target.h ?? target.w)) : 69;
  const reach = target ? Math.round(target.w * 0.55) : 42;
  const middle = floor - Math.round(reach * .79);
  c.save();
  if (weather === 'rain') {
    for (let i = 0; i < 84; i++) {
      const y = Math.floor((t * (95 + i % 4 * 14) + 31 * i) % 147);
      const x = (i * 79) % 524 - 114 - Math.floor(y / 7);
      c.fillStyle = i % 3 ? '#b9e7ff80' : '#ffffffa0';
      c.fillRect(x, y, 1, 3);
      if (y >= 70 && y % 4 === 0) c.fillRect(x - 1, y + 2, 4, 1);
    }
  } else if (weather === 'mist') {
    c.fillStyle = '#f5ffff30';
    for (let i = 0; i < 36; i++) {
      const x = Math.floor((i * 83 + t * (6 + i % 4)) % 608) - 224;
      const y = 42 + i * 37 % 48;
      c.fillRect(x, y, 86, 3);
      c.fillRect(x + 21, y - 2, 34, 2);
    }
  } else if (weather === 'stars') {
    for (let i = 0; i < 7; i++) {
      const y = Math.floor((i * 37 + t * 44) % 100);
      const x = i * 67 - y * 2;
      for (let k = 0; k < 8; k++) {
        c.fillStyle = k < 2 ? '#fff9cf' : '#e5cfff70';
        c.fillRect(x + k * 2, y - k, 2, 1);
      }
    }
  } else if (boss === 'frostking' && !s.broken && s.turn % 3 !== 0) {
    for (let k = -4; k <= 4; k++) {
      const h = 7 + (k * k * 7) % 11 + (s.turn % 3 === 2 ? 5 : 0);
      const x = center + Math.round(k * reach / 4);
      for (let j = 0; j < h; j++) {
        const w = Math.min(5, Math.ceil((h - j) / 2));
        c.fillStyle = '#599dd8';
        c.fillRect(x - w, floor - j, 2 * w + 1, 1);
        c.fillStyle = j > h - 4 ? '#ffffff' : '#bbf7ff';
        c.fillRect(x - w, floor - j, w, 1);
      }
    }
  } else if (boss === 'vine_antler_deer' && !s.broken) {
    for (let k = 0; k < 12; k++) {
      const x = center + Math.round((k - 5.5) * reach / 5);
      const h = 4 + Math.round((k % 5) * 2 + 2 * Math.sin(t * 2 + k));
      c.fillStyle = '#327639';
      c.fillRect(x, floor - h, 2, h + 1);
      c.fillStyle = '#9fd85a';
      c.fillRect(x - 3, floor - h, 4, 2);
      c.fillRect(x + 1, floor - h + 2, 4, 2);
      c.fillStyle = '#d4f580';
      c.fillRect(x - 4, floor - h - 1, 2, 2);
    }
  } else if (boss === 'void_star_dragon') {
    // 兩側有幻影，只有一側有影子，與按鍵提示同步。
    for (const left of [true, false]) {
      const x = left ? center - reach - 3 : Math.min(245, center + reach + 3);
      const y = middle + Math.round(Math.sin(t * 2) * 2);
      c.fillStyle = '#dec9ff9c';
      for (let j = -8; j <= 8; j++) {
        const w = Math.round(7 * (1 - Math.abs(j) / 8));
        c.fillRect(x - w, y + j, 2 * w + 1, 1);
      }
      c.fillStyle = '#552982';
      c.fillRect(x - 4, y, 3, 2);
      c.fillRect(x + 2, y, 3, 2);
      if (left === s.shadow) {
        c.fillStyle = '#201449af';
        c.fillRect(x - 8, floor - 2, 17, 2);
        c.fillRect(x - 5, floor - 3, 11, 4);
      }
    }
  } else if (boss === 'nether_whale' && s.turn % 3 === 2) {
    c.fillStyle = '#dcfaffae';
    for (let k = 0; k < 4; k++) {
      const radius = Math.floor((t * 16 + k * 10) % 40);
      c.fillRect(center - radius, floor - 3 + Math.floor(radius / 4), radius * 2, 1);
    }
  } else if (boss === 'lavadragon') {
    c.fillStyle = '#ffbd71';
    for (let i = 0; i < [65, 14, 32][s.turn % 3]; i++) {
      const height = Math.floor((t * 24 + i * 31) % 72);
      c.fillRect(i * 53 % 256, 92 - height, 1, 2);
    }
  } else if (boss === 'domain_realm_core') {
    c.fillStyle = ['#a9ff96', '#ff9572', '#91e6ff'][s.turn % 3];
    for (let i = 0; i < 12; i++) {
      const angle = t + i * Math.PI / 6;
      c.fillRect(center + Math.round(Math.cos(angle) * reach), middle + Math.round(Math.sin(angle) * reach * .85), 3, 3);
    }
  }
  c.restore();
}
