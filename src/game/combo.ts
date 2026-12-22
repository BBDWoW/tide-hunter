import { gelHints } from '../data/gels';
import type { Skill } from '../data/skills';
import type { Volatile } from './battle';

// 橫向為觸發條件，縱向為命中效果。每隻完全體只佔一格，新增角色由測試檢查。
export const triggers = {
  "pair": "每兩次命中",
  "basic": "普攻後接其他攻擊",
  "mix": "交替兩種攻擊",
  "repeat": "重複同一攻擊",
  "hurt": "受傷後下一擊",
  "high": "自身半血以上時命中",
  "low": "自身半血以下時命中",
  "finish": "攻擊半血以下對手",
  "spend": "耗能攻擊命中",
  "open": "首次命中",
  "empty": "能量剩一點以下時命中",
  "triple": "每三次命中"
} as const;
export const rewards = {
  "follow": "追擊追加本次傷害的20%",
  "ward": "獲得最大生命8%的護盾",
  "refund": "回復一點能量",
  "drain": "吸取本次傷害的25%",
  "crack": "對手有盾時威力加45%，否則加12%",
  "echo": "下回合末追加本次傷害的30%，換下可避開",
  "counter": "下回合反擊首次所受攻擊傷害的30%",
  "steal": "奪取一階強化，無強化則威力加12%",
  "rush": "速度提升一階",
  "risk": "生命高於25%時消耗最大生命5%，威力加30%",
  "pierce": "對手剩三成生命時威力加40%，否則加12%",
  "focus": "下一次攻擊變為蓄力招式，威力加20%"
} as const;
export const signatures: Record<string, string> = {
  ...gelHints,
  "mi3": "毒液同化・先用毒液發酵疊毒，再以劇毒解放吸取生命。",
  "bing3": "寒氣侵蝕・冰凍後接極寒穿刺，威力提升至 170。",
  "sky_thunder_dragon": "雷印・每第三次電擊類命中引雷追擊35%",
  "chubby2": "墜星・其他攻擊積重兩層，岩擊每層加25%",
  "oracle": "卜兆・硬化預判本回合攻擊，反擊傷害的35%",
  "water3a": "怒潮・首次命中起交替加20%威力與獲得8%護盾",
  "water3b": "守潮・首次命中起交替獲得12%護盾與加15%威力",
  "fire3a": "爆燃・每第三次火攻威力加45%，消耗5%生命",
  "fire3b": "熔鎧・每第三次命中加20%威力並獲得10%護盾",
  "grass3a": "棘種・草攻播種、汲取20%、開花追擊35%",
  "grass3b": "森種・草攻播種、獲得10%護盾、收成汲取50%"
};

type Trigger = keyof typeof triggers;
type Reward = keyof typeof rewards;
export const combos: Record<string, [Trigger, Reward]> = {
  verdigris_bell: ["high","focus"], dawn_whale: ["open","rush"], jade_eel: ["finish","pierce"],
  red_pupil: ["open","drain"], hour_dragon: ["hurt","rush"],
  thunderfang: ['pair', 'follow'],
  coral_lancer_2: ['basic', 'follow'],
  battle_dronegull: ['mix', 'follow'],
  zapeel: ['repeat', 'follow'],
  forgeclaw_2: ['hurt', 'follow'],
  gull2: ['high', 'follow'],
  cinder_phoenix: ['low', 'follow'],
  maw_eel: ['finish', 'follow'],
  cable_wyrm: ['spend', 'follow'],
  bladeglider_2: ['open', 'follow'],
  sonarshrimp_3: ['empty', 'follow'],
  whale: ['triple', 'follow'],
  starrock: ['pair', 'ward'],
  servercrab: ['basic', 'ward'],
  crystal_starrock: ['mix', 'ward'],
  glacier_colossus: ['repeat', 'ward'],
  abyss_pearl: ['hurt', 'ward'],
  frost_snail: ['high', 'ward'],
  obsidian_fortress: ['low', 'ward'],
  aurorawhale: ['spend', 'ward'],
  glacier_tortoise_2: ['open', 'ward'],
  firewall_warden_2: ['empty', 'ward'],
  worldtree_2: ['triple', 'ward'],
  capacitor_star_3: ['pair', 'refund'],
  voxelshrimp_3: ['basic', 'refund'],
  glitchfin: ['mix', 'refund'],
  zero_dragon: ['repeat', 'refund'],
  domain_realm_core: ['hurt', 'refund'],
  cube_array: ['spend', 'refund'],
  loopserpent_2: ['triple', 'refund'],
  mushroom_king: ['pair', 'drain'],
  anemonedancer_2: ['basic', 'drain'],
  coral_queen: ['mix', 'drain'],
  vine_antler_deer: ['repeat', 'drain'],
  thorn_wraith: ['hurt', 'drain'],
  forest_orb: ['high', 'drain'],
  mossfrog_3: ['low', 'drain'],
  lightless_wyrm_2: ['finish', 'drain'],
  dewdrop_2: ['spend', 'drain'],
  orchardbird_3: ['empty', 'drain'],
  abyss_lantern: ['triple', 'drain'],
  cannoncrab: ['pair', 'crack'],
  iceshrimp2: ['basic', 'crack'],
  avalanche_rhino_2: ['mix', 'crack'],
  gearhold_3: ['repeat', 'crack'],
  magma_mountain: ['hurt', 'crack'],
  voxelwing_3: ['high', 'crack'],
  magmacore: ['low', 'crack'],
  matrix_domain_core: ['spend', 'crack'],
  needlefin_3: ['open', 'crack'],
  primal_script_2: ['triple', 'crack'],
  bellshell_3: ['pair', 'echo'],
  ghost_kraken: ['basic', 'echo'],
  marinesnow_3: ['mix', 'echo'],
  drowned_bell_lord: ['repeat', 'echo'],
  skull_lantern_2: ['hurt', 'echo'],
  deepsea_star_vortex: ['high', 'echo'],
  ghost_jelly: ['low', 'echo'],
  phantom_cub: ['finish', 'echo'],
  cubegalaxy_2: ['spend', 'echo'],
  typo_moth_3: ['open', 'echo'],
  abyss_eye: ['empty', 'echo'],
  void_star_dragon: ['triple', 'echo'],
  moss_crab: ['pair', 'counter'],
  beaconcrab_2: ['basic', 'counter'],
  mirrortide_3: ['mix', 'counter'],
  ringwood_2: ['repeat', 'counter'],
  bone_castle_crab: ['hurt', 'counter'],
  walrus: ['high', 'counter'],
  chimney_urchin_2: ['low', 'counter'],
  magma_beetle: ['spend', 'counter'],
  jelly2: ['open', 'counter'],
  keyshell_2: ['empty', 'counter'],
  polyhedral_fortress: ['triple', 'counter'],
  shardfox_2: ['pair', 'steal'],
  angler: ['basic', 'steal'],
  virus_mother: ['mix', 'steal'],
  rune_lord: ['repeat', 'steal'],
  chaos_eye_realm: ['hurt', 'steal'],
  riddlecat_2: ['high', 'steal'],
  nether_soul_flame: ['low', 'steal'],
  abyss_frost_spirit: ['finish', 'steal'],
  domain_coreling: ['spend', 'steal'],
  hourglass_wyrm_2: ['open', 'steal'],
  fiberweaver_3: ['empty', 'steal'],
  stillclock_2: ['triple', 'steal'],
  snowhare_3: ['pair', 'rush'],
  frost_hawk: ['basic', 'rush'],
  prismbird_2: ['mix', 'rush'],
  fiddlefern_2: ['repeat', 'rush'],
  petalwing_2: ['high', 'rush'],
  aurora_wing_core: ['spend', 'rush'],
  magma_serpent: ['pair', 'risk'],
  obsidianshark_2: ['basic', 'risk'],
  cinder_tad_3: ['mix', 'risk'],
  lava_blob: ['repeat', 'risk'],
  mycobear_2: ['hurt', 'risk'],
  lavadragon: ['high', 'risk'],
  cinderbone: ['finish', 'risk'],
  sunpetal_2: ['spend', 'risk'],
  lavasnail2: ['empty', 'risk'],
  bonereaper: ['pair', 'pierce'],
  frostking: ['basic', 'pierce'],
  plasmaray: ['mix', 'pierce'],
  ink_frost_fiend: ['repeat', 'pierce'],
  nether_whale: ['hurt', 'pierce'],
  dragon: ['high', 'pierce'],
  frost_qilin: ['spend', 'pierce'],
  frost_vortex: ['pair', 'focus'],
  cipher_whale: ['basic', 'focus'],
  ice_crystal_fairy: ['mix', 'focus'],
  dreamorb_3: ['repeat', 'focus'],
  orbit_titan: ['hurt', 'focus'],
  magma_vortex: ['low', 'focus'],
  mainframe_leviathan: ['spend', 'focus'],
};

export type Reaction = 'conduct' | 'sacrifice' | 'overload' | 'sprout' | 'chill' | 'spread' | 'ignite' | 'shatter' | 'eclipse';
export type Cue = Reaction | 'spark' | 'bolt' | 'drop' | 'tide' | 'bloom' | 'heat' | 'guard' | 'burst' | 'charge';
export interface Chain {
  hits: number;
  marks: number;
  last?: string;
  basic?: boolean;
  readyAt?: number;
  focus?: boolean;
  hurt?: boolean;
}
export interface ComboPlan {
  cue?: Cue;
  power: number;
  marks: number;
  reward?: Reward;
  react?: string;
  reaction?: Reaction;
  spendWet?: boolean;
  follow?: number;
  ward?: number;
  drain?: number;
  risk?: boolean;
  steal?: 'atk' | 'def' | 'spd';
  focused?: boolean;
}
export function progress(form: string, chain?: Chain) {
  const n = chain?.marks ?? 0;
  switch (form) {
    case 'sky_thunder_dragon': return ['雷印', n, '/2'];
    case 'chubby2': return ['積重', n, '/2'];
    case 'fire3a': case 'fire3b': return ['熱度', n, '/2'];
    case 'grass3a': case 'grass3b': return [n === 2 ? '開花' : '播種', n, '/2'];
    case 'water3a': case 'water3b': return [(form === 'water3a') !== !!n ? '漲潮' : '退潮'];
    default: return [];
  }
}

// 試算不改狀態，預覽、敵方決策和正式命中都走相同條件。
export function plan(form: string, v: Volatile, other: Volatile, sk: Skill, turn: number,
  hp: number, targetHp: number, summon: boolean, sealed: boolean): ComboPlan {
  const c = v.chain, n = c?.marks ?? 0;
  const p: ComboPlan = { power: 1, marks: n };
  const wet = (other.wetUntil ?? -1) >= turn;
  if (wet && (sk.id === 'bubble' || sk.id === 'waterpulse' || sk.elem === 'elec')) {
    p.spendWet = true;
    p.react = sk.id === 'bubble' ? '潮濕・泡沫必降速' : sk.elem === 'elec' ? '潮濕・電招威力加30%' : '潮濕・水之波動威力加35%';
    p.power = sk.id === 'bubble' ? 1 : sk.elem === 'elec' ? 1.3 : 1.35;
    p.cue = sk.elem === 'elec' ? 'bolt' : 'tide';
  } else if (sk.id === 'tidewave' && other.stages.spd < 0) {
    p.react = '浪擊・對減速目標威力加25%'; p.power = 1.25; p.cue = 'tide';
  }
  if (sealed) return p;
  if (form === 'sky_thunder_dragon' && sk.elem === 'elec') {
    p.marks = (n + 1) % 3;
    if (n === 2) { p.follow = .35; p.cue = 'bolt'; }
    else if (n === 1) p.cue ??= 'spark';
  }
  if (form === 'chubby2') {
    if (sk.elem === 'rock' && n) { p.power += n * .25; p.marks = 0; p.cue = 'drop'; }
    else if (sk.elem !== 'rock') p.marks = Math.min(2, n + 1);
  }
  if (form === 'water3a' || form === 'water3b') {
    p.marks = 1 - n;
    if ((form === 'water3a') !== !!n) { p.power += form === 'water3a' ? .2 : .15; p.cue ??= 'tide'; }
    else { p.ward = form === 'water3b' ? .12 : .08; p.cue ??= 'guard'; }
  }
  if ((form === 'fire3a' && sk.elem === 'fire') || form === 'fire3b') {
    p.marks = (n + 1) % 3;
    if (n === 2) {
      p.cue = 'heat';
      if (form === 'fire3a') { p.risk = true; p.power += .45; }
      else { p.ward = .1; p.power += .2; }
    }
  }
  if ((form === 'grass3a' || form === 'grass3b') && sk.elem === 'grass') {
    p.marks = (n + 1) % 3;
    if (n) {
      p.cue = 'bloom';
      if (form === 'grass3a') { if (n === 1) p.drain = .2; else p.follow = .35; }
      else if (n === 1) p.ward = .1; else p.drain = .5;
    }
  }
  if (c?.focus) { p.power += .2; p.focused = true; p.cue = 'charge'; }
  const rule = combos[form];
  if (!rule || turn < (c?.readyAt ?? 0)) return p;
  const hits = c?.hits ?? 0;
  const match: Record<Trigger, boolean> = {
    pair: hits % 2 === 1, basic: !!c?.basic && c.last !== sk.id,
    mix: !!c?.last && c.last !== sk.id, repeat: c?.last === sk.id,
    hurt: !!c?.hurt, high: hp >= .5, low: hp < .5, finish: targetHp < .5,
    spend: sk.cost > 0, open: !hits, empty: v.energy - sk.cost <= 1, triple: hits % 3 === 2,
  };
  const [when, reward] = rule;
  if (!match[when] || (reward === 'risk' && hp <= .25)) return p;
  p.reward = reward;
  p.cue ??= reward === 'ward' || reward === 'counter' ? 'guard' : reward === 'drain' ? 'bloom' : 'burst';
  switch (reward) {
    case 'follow': p.follow = .2; break;
    case 'ward': p.ward = .08; break;
    case 'drain': p.drain = .25; break;
    case 'crack': p.power += other.shield || summon ? .45 : .12; break;
    case 'risk': p.risk = true; p.power += .3; break;
    case 'pierce': p.power += targetHp <= .3 ? .4 : .12; break;
    case 'steal':
      p.steal = (['atk', 'def', 'spd'] as const).find(k => other.stages[k] > 0 && v.stages[k] < 5);
      if (!p.steal) p.power += .12;
      break;
  }
  return p;
}
