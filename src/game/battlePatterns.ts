// 冒險限定。所有預告都使用回合開始時已知的資料，不讀取玩家本回合的指令。
import { SKILLS, type Skill } from '../data/skills';
import { formOf, isBasicAttack, type Mon } from './creature';
import type { BattleState, SideId } from './battle';

export type Weather = 'rain' | 'mist' | 'stars';
export function battleRole(m: Mon) {
  const moves = m.skills.map(id => SKILLS[id]).filter(Boolean);
  const { base } = formOf(m);
  if (moves.some(sk => sk.fx?.counter) || m.held === 'thornshell') return '反擊型';
  if (moves.some(sk => sk.fx?.heal || sk.fx?.field || sk.fx?.cleanse)) return '支援型';
  if (moves.some(sk => !sk.power && (sk.fx?.status || sk.fx?.trap || sk.fx?.stat?.self === false))) return '控制型';
  if (base.def > base.atk || moves.some(sk => sk.fx?.shield)) return '守護型';
  return '強攻型';
}

export function pattern(s: BattleState) {
  if (s.pvp || s.godhand || s.final || !s.sides[1].boss) return;
  return s.sides[1].team[0].form;
}

export function weatherAt(s: BattleState) {
  if (!s.pvp && !s.final && !s.godhand && !s.sides[1].boss && s.turn <= 3) return s.weather;
}

export function battleCue(s: BattleState): string | undefined {
  if (s.pvp || s.godhand || s.over) return;
  if (s.final) {
    if (s.final.phase === 2 && s.final.summonShield) return '破盾或擊倒援軍';
    if (s.final.phase === 3 && !s.final.celestial) return s.turn % 2 ? '日出・火招增強' : '月升・冰招增強';
    if (s.final.phase === 1 && s.final.ultIn === 0) return '大招將至・護盾減傷';
    return;
  }
  switch (pattern(s)) {
    case 'whale': return s.turn % 2 ? '鯨歌・水招增強' : '鯨歌・非水系加速';
    case 'frostking': return s.broken ? '冰晶已碎' : s.turn%3===0 ? '即將冰封！火招或連擊破晶' : s.crystalHits ? '冰晶裂開・再攻擊一次' : '冰晶・火招、連擊或攻擊兩次';
    case 'lavadragon': return ['熔壓 0/3・水冰降溫','熔壓 1/3・水冰降溫','即將噴發！水冰降溫'][s.heat ?? 0];
    case 'mainframe_leviathan': return s.turn%3===0 ? '即將封鎖技能兩回合' : '掃描・連用傷害減半';
    case 'nether_whale': return ['破浪侵蝕！護盾可擋', '浮出・巨鯨防禦降低', '下潛・巨鯨減傷'][s.turn % 3];
    case 'vine_antler_deer': return s.broken ? (s.turn%4===0 ? '藤蔓即將再生' : '藤蔓已斷') : '藤蔓吸血・火招或普攻切斷';
    case 'void_star_dragon': return s.shadow ? '影在左・普攻破幻' : '影在右・耗能攻擊破幻';
    case 'domain_realm_core': return ['綠核・額外回能', '紅核・攻擊增強', '藍核・傷害減輕'][s.turn % 3];
  }
  switch (weatherAt(s)) {
    case 'rain': return '暴雨・水招增強';
    case 'mist': return '海霧・遠程威力降低';
    case 'stars': return '流星雨・額外回能';
  }
}

export function patternPower(s: BattleState, side: SideId, sk: Skill) {
  const boss = pattern(s);
  switch (boss) {
    case 'whale': return s.turn % 2 && sk.elem === 'water' ? 1.2 : 1;
    case 'domain_realm_core': return [1, 1.2, 0.8][s.turn % 3];
    case 'nether_whale':
      return side === 0 ? [1, 1.25, 0.6][s.turn % 3] : s.turn % 3 === 0 ? 1.3 : 1;
    case 'mainframe_leviathan':
      return side === 0 && s.echoScan === sk.id ? 0.5 : 1;
    case 'frostking':
      if (side || s.broken || sk.elem === 'fire' || sk.fx?.multi) return 1;
      return s.turn % 3 === 0 ? 1.2 : 0.75;
    case 'void_star_dragon':
      if (side || !SKILLS[sk.id]) return 1;
      return (s.shadow ? isBasicAttack(sk.id) : sk.cost > 0) ? 1.35 : 0.75;
  }
  if (s.final?.phase === 3 && !s.final.celestial && sk.elem === (s.turn % 2 ? 'fire' : 'ice')) return 1.15;
  if (s.final?.phase === 1 && side === 1 && s.final.ultIn === 0) {
    const sd = s.sides[0];
    if (sd.vol[sd.team[sd.active].uid].shield) return 0.75;
  }
  if (weatherAt(s) === 'rain' && sk.elem === 'water') return 1.15;
  if (weatherAt(s) === 'mist' && sk.anim === 'beam') return 0.85;
  return 1;
}

export function bonusEnergy(s: BattleState) {
  return weatherAt(s) === 'stars' || (pattern(s) === 'domain_realm_core' && s.turn % 3 === 0) ? 1 : 0;
}

export const bossRules: Record<string,string> = {
  frostking: '每三回合冰封全隊。命中兩次，或用火招、連擊命中一次即可破晶。',
  lavadragon: '每回合熔壓 +1，達 3 時噴發，扣最大生命的 1/8。水招或冰招命中可降 2，護盾可擋。',
  mainframe_leviathan: '重複攻擊傷害減半。每三回合封鎖一招兩回合，優先鎖定最近的非普攻攻擊。',
  nether_whale: '每三回合侵蝕出場夥伴 5% 最大生命，本場最多 30%。回合末保有護盾可抵擋。',
  vine_antler_deer: '藤蔓每回合吸取最大生命的 5%。普攻或火招可斬斷，每四回合結束時再生。',
};
