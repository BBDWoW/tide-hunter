// 幽靈船：別的玩家的隊伍偶爾會出現在航海圖上，由電腦操控，不用雙方同時在線。
// 伺服器從每個帳號的雲端存檔挑出隊伍（server/board.ts），遊戲在主畫面時先抓幾支存在裝置上，出航時放進航線的船隊點。
import { FORMS } from '../data/creatures';
import { ancestryOf } from './creature';

export interface GhostMon { form: string; mutant?: boolean }
export interface GhostCrew { name: string; crew: GhostMon[] }

/** 可以當幽靈船出現的夥伴：一般夥伴才行（隱藏角色、霸主、守護者都不行） */
export const ghostUsable = (form: unknown): form is string =>
  typeof form === 'string' && /^[a-z0-9_]{1,40}$/.test(form) && !!FORMS[form] && !FORMS[form].secret && !FORMS[form].bossRarity;
export const GHOST_MAX = 4;

export const GHOST_KEY = 'tidehunter.ghosts.v1';
/** 每片主海域出現幽靈船的機率（航線上要有船隊點） */
export const GHOST_CHANCE = 0.5;

export function cleanGhosts(list: unknown): GhostCrew[] {
  if (!Array.isArray(list)) return [];
  return list.flatMap((g): GhostCrew[] => {
    const name = typeof g?.name === 'string' ? [...g.name].slice(0, 12).join('') : '';
    const crew = (Array.isArray(g?.crew) ? g.crew : []).filter((m: GhostMon) => ghostUsable(m?.form)).slice(0, GHOST_MAX)
      .map((m: GhostMon): GhostMon => (m.mutant === true ? { form: m.form, mutant: true } : { form: m.form }));
    return name && crew.length >= 2 ? [{ name, crew }] : [];
  });
}
export function loadGhosts(): GhostCrew[] {
  try { return cleanGhosts(JSON.parse(localStorage.getItem(GHOST_KEY) || 'null')?.list); } catch { return []; }
}
export function saveGhosts(list: GhostCrew[]) {
  try { localStorage.setItem(GHOST_KEY, JSON.stringify({ at: Date.now(), list: cleanGhosts(list) })); } catch { /* 存不下就算了 */ }
}

/** 依等級退回合適的進化階段（第一片海域不會遇到 Lv5 的完全體） */
export function formForLevel(form: string, lv: number): string {
  const chain = ancestryOf(form);
  for (let i = chain.length - 1; i > 0; i--) {
    const need = chain[i - 1].evolve?.find(e => e.to === chain[i].id)?.level ?? 0;
    if (lv >= need) return chain[i].id;
  }
  return chain[0].id;
}

/** 在航線的船隊點裡挑一個換成幽靈船（同一趟不會遇到同一位玩家兩次） */
export function placeGhost(route: { kind: string; ghost?: GhostCrew }[][], met: string[], rand = Math.random, list = loadGhosts()): GhostCrew | null {
  const pool = list.filter(g => !met.includes(g.name));
  const spots = route.slice(2).flat().filter(n => n.kind === 'crew');
  if (!pool.length || !spots.length || rand() >= GHOST_CHANCE) return null;
  const g = pool[Math.floor(rand() * pool.length)];
  spots[Math.floor(rand() * spots.length)].ghost = g;
  return g;
}
