import { ancestor } from './origin';
// 生物資料：一個「形態」就是圖鑑中的一筆。進化關係寫在 evolve。
import type { Elem, Rarity, Stage } from './types';
import type { PalName } from '../render/pixel';
import { GODHAND_COMPANION, GODHAND_COMPANION_BASIC, GODHAND_COMPANION_LOVE, GODHAND_COMPANION_STAY, GODHAND_EVENT } from './godhand';
import { MOXU_ASCENDED, MOXU_ASCENDED_SKILLS } from './moxu';
import { EVO2 } from './evolutions2';
import { gelForms } from './gels';
import { NEW44, NEW44_POOLS } from './new44';

export interface Stats { hp: number; atk: number; def: number; spd: number }

export type AbilityId =
  | 'genesis' | 'resonate' | 'awaken' | 'myriad'
  | 'toxinGel' | 'frostErosion' | 'malware' | 'netherGaze' | 'undyingFlame' | 'lifeCycle' | 'phantomVeil' | 'chargeChain'
  | 'breaker' | 'breachRush'
  | 'bloodFeast'
  | 'timeCore'
  | 'abyssGaze'
  | 'boneRise'
  | 'skyCruise'
  | 'bellEcho'
  | 'moist' | 'blazing' | 'photosyn' | 'hardshell' | 'firststrike' | 'undying'
  | 'lure' | 'regen' | 'sturdy' | 'static' | 'stinger' | 'tidegod' | 'colossal' | 'stormking'
  | 'forestwill' | 'oceanpower' | 'dragonpresence' | 'waterbarrier' | 'swiftswim' | 'waterabsorb' | 'thickfat' | 'waterveil' | 'poisonbody' | 'omen' | 'divinity' | 'none';

export const ABILITIES: Record<AbilityId, { name: string; desc: string }> = {
  genesis:{name:'始源體質',desc:'傷害倍率 1.5，免疫異常與降階。每回合額外回復 1 能量，每三回合吸收對手最大生命 1% 增加本局生命上限。'},
  resonate:{name:'生命共鳴',desc:'繼承四顆結晶的能力，每次攻擊各觸發一次。'},
  awaken:{name:'遠古甦醒',desc:'每場首次低於 30% 生命，全能力提升兩階並充滿大招。'},
  myriad:{name:'萬象起源',desc:'免疫的異常與結晶技能轉化為五回合印記，最多八種。攻擊引發異常連鎖，大招消耗所有印記。'},
  breaker: { name: '破甲充能', desc: '攻破對手的普通護盾時，回復 1 點能量。' },
  breachRush: { name: '獵潮', desc: '攻破對手的普通護盾時，速度提高 1 階。' },
  bellEcho: { name: '古鐘迴響', desc: '受擊獲得 1 層鐘鳴，最多 5 層。每層強化青銅壁壘，施放大招時消耗。' },
  skyCruise: { name: '天際巡航', desc: '每回合結束獲得 1 層雲氣，最多 3 層。每層減免 5% 直接傷害。只有穿雲俯衝會消耗雲氣。' },
  boneRise: { name: '亡骨重生', desc: '每場首次倒下時以 30% 生命復活，點燃青焰。' },
  abyssGaze: { name: '深淵凝視', desc: '對手耗能出招時獲得 1 層凝視。黑夜侵蝕偷能成功每回合可再獲得 1 層，最多 3 層。' },
  timeCore: { name: '時間核心', desc: '每回合結束獲得一枚碎片，最多五枚。' },
  bloodFeast: { name: '饗血', desc: '每次造成傷害回復實際傷害的 50%，傷害再增加 1%。' },
  forestwill: { name: '生命傳承', desc: '每場可主動犧牲一次，將自身攻防速的 50% 平分給存活隊友，並為各自回復 30% 最大 HP。本場無法復活。' },
  divinity: { name: '神聖之身', desc: '免疫所有異常狀態。事件中的最大 HP 為對手的 1000 倍，作為夥伴時為 5 倍。' },
  moist: { name: '潤澤', desc: '每回合結束回復最大 HP 的 1/16，潮濕或漲潮時改為 1/8。' },
  blazing: { name: '火爆', desc: 'HP 低於一半時火屬性傷害 ×1.2，低於 1/3 時改為 ×1.5。' },
  photosyn: { name: '光合', desc: '每回合結束回復最大 HP 的 1/16，在聖林或森林領域額外回復 1 點能量。' },
  hardshell: { name: '硬殼', desc: '每次上場受到的第一擊減傷 30%，之後每擊減傷 15%。' },
  firststrike: { name: '先發制人', desc: '每次上場首次選擇技能時，速度加倍。' },
  undying: { name: '不死骨', desc: '免疫流血，第一次受到致命傷時保留 1 HP。' },
  lure: { name: '誘光', desc: '每擊有 20% 機率使對手麻痺。攻擊招式對麻痺的對手必定命中。' },
  regen: { name: '再生', desc: '換下場時回復最大 HP 的 1/4。回合結束時若只剩自己且 HP 不高於 1/3，回復最大 HP 的 1/8，每場一次。' },
  sturdy: { name: '堅硬', desc: '防禦提高 20%。' },
  static: { name: '帶電', desc: '每次受擊扣血時，有 30% 機率使攻擊者麻痺。' },
  stinger: { name: '毒刺', desc: '每次受擊扣血時，有 30% 機率使攻擊者中毒。' },
  tidegod: { name: '潮神', desc: '水屬性技能威力 ×1.3，每回合多回復 1 點能量。' },
  toxinGel: { name: '毒液同化', desc: '免疫灼傷。中毒時每層有 15% 機率在攻擊命中後使對手中毒，每招判定一次。' },
  malware: { name: '惡意程式', desc: '攻擊命中額外有 30% 機率造成資料錯亂，每招一次。對手錯亂自擊時回復 1 能量，崩解時攻擊提升 2 階。' },
  chargeChain: { name: '電荷連鎖', desc: '電屬性攻擊命中時，給對手疊 1 層電荷。滿 3 層就放電，造成最大生命 12% 的傷害並麻痺 2 回合，然後歸零。對手換下場時電荷會清除。' },
  phantomVeil: { name: '幻影替身', desc: '上場時帶 1 個幻影，每 4 回合補 1 個，最多 3 個。受到攻擊時消耗 1 個幻影，必定閃過，並反擊對手最大生命的 6%。擋不住大招。' },
  lifeCycle: { name: '生命循環', desc: '每回合結束回復最大生命的 3%。溢出的治療量會存成生命精華，最多為最大生命的 50%。換人後保留，戰鬥結束後清空。' },
  undyingFlame: { name: '不滅之火', desc: '免疫灼傷。造成的灼傷傷害增加 50%。攻擊灼傷的對手時，30% 機率使灼傷延長 1 回合。' },
  netherGaze: { name: '冥淵凝視', desc: '對手的攻擊落空時，吸取其最大生命 8%，每回合一次，護盾可抵擋。自身生命低於一半時，所有吸血回復 ×1.3。' },
  frostErosion: { name: '寒氣侵蝕', desc: '每擊額外附加 1 層寒氣，非冰招也有效，疊到 4 層就會冰凍。使敵人冰凍時回復 1 能量。' },
  colossal: { name: '巨軀', desc: 'HP 大幅提高，不會被冰凍。' },
  thickfat: { name: '厚脂', desc: '受到火屬性和冰屬性的傷害減半。' },
  waterveil: { name: '水之護體', desc: '不會被灼傷，每回合回復最大 HP 的 1/16。' },
  poisonbody: { name: '毒之體質', desc: '每次受擊扣血時，有 30% 機率使攻擊者中毒。受到中毒對手的攻擊時減傷 15%。' },
  swiftswim: { name: '悠游自如', desc: '速度提高 15%，潮濕或漲潮時改為提高 30%。' },
  waterabsorb: { name: '蓄水', desc: '受到水屬性攻擊時不會受傷，改為回復最大 HP 的 25%。' },
  oceanpower: { name: '海洋之力', desc: '水屬性技能威力 ×1.3。' },
  dragonpresence: { name: '龍之氣勢', desc: '每回合多回復 1 點能量。' },
  waterbarrier: { name: '水之結界', desc: '不會陷入任何異常狀態。' },
  stormking: { name: '雷霆之王', desc: '速度提高 20%，攻擊時 30% 使對手麻痺。' },
  omen: { name: '受擊成卦', desc: '每回合首次被直接攻擊命中時點亮一道刻印，每印防禦 +5%。三印時三卜鎮潮威力最高。' },
  none: { name: '—', desc: '' },
};

export type Category = '魚類' | '甲殼' | '水鳥' | '海怪' | '礦物' | '水母' | '抽象' | '骷髏' | '龍' | '巨獸' | '神獸' | '機械';

export interface Form {
  id: string;
  name: string;
  family: string;
  stage: Stage;
  rarity: Rarity;
  category: Category;
  elems: Elem[];
  sprite: string;
  pal: PalName;
  base: Stats;
  ability: AbilityId;
  extra?: AbilityId[]; // 傳說級可以有多個特性
  learn: [number, string][]; // [等級, 技能]
  evolve?: { to: string; level: number; style?: 'atk' | 'guard'; zone?: string }[]; // style：分支進化；zone：在這個區域進化才會變成這個形態
  recolor?: Recolor; // 環境形態：沿用別的圖再換色
  desc: string;
  scale?: number; // 戰鬥畫面中的放大倍率
  placeholder?: boolean; // 還在用前一階的圖暫代，等新美術
  regional?: boolean; // 地區形態（在特定海域進化才會變成）
  bossRarity?: Rarity; // 當敵方霸主時，能力值仍用這個稀有度計算（維持霸主戰難度）
  secret?: boolean; // 不能收集、不會出現在圖鑑和招募（例如神之手）
  no?: number; // 圖鑑編號
  height?: number; // 公尺
  weight?: number; // 公斤
}

import type { Recolor } from '../render/pixel';
/** 這隻生物的換色：環境形態本身的換色，加上異變的色相偏移（同一族固定） */
export function recolorOf(formId: string, mutant?: boolean): Recolor | undefined {
  const f = FORMS[formId];
  const base = f?.recolor;
  if (!mutant) return base;
  let h = 0; for (const c of f.family) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const shift = 100 + (h % 160); // 100～260 度
  return { h: (base?.h ?? 0) + shift, s: (base?.s ?? 1) * 1.15, l: base?.l ?? 0, mutant: true };
}

const dragonDescriptions: Partial<Record<string, string>> = {
  dragon: '每回合多回復 1 點能量，漲潮時另回復最大 HP 的 5%。',
  aurorawhale: '每回合多回復 1 點能量。極光或己方極光天幕期間速度提高 15%。',
  zero_dragon: '每回合多回復 1 點能量。資料網格期間暴擊率提高 10 個百分點。',
};

export function abilityDesc(f: Form, id: AbilityId): string {
  if (id === 'dragonpresence') return dragonDescriptions[f.id] ?? ABILITIES[id].desc;
  if (id === 'blazing' && hasAb(f, 'undying')) return 'HP 低於 1/3 時，火屬性技能威力 ×1.5。';
  return ABILITIES[id].desc;
}

export const abilitiesOf = (f: Form): AbilityId[] => [f.ability, ...(f.extra ?? [])];
export const hasAb = (f: Form, id: AbilityId) => f.ability === id || !!f.extra?.includes(id);

const F: Form[] = [
  // ── 初始夥伴：水 ──
  { id: 'water1', name: '潮仔', family: 'water', stage: 1, rarity: 'N', category: '魚類', elems: ['water'], sprite: 'water1', pal: 'tide',
    base: { hp: 48, atk: 46, def: 48, spd: 50 }, ability: 'swiftswim', extra: ['waterabsorb'], no: 2, height: 0.3, weight: 0.5,
    learn: [[1, 'watergun'], [1, 'bubble'], [6, 'waterpulse'], [9, 'tidewave']], evolve: [{ to: 'water2', level: 9 }],
    desc: '在淺灘出生的小魚，喜歡跟在船邊游泳。' },
  { id: 'water2', name: '浪鰭', family: 'water', stage: 2, rarity: 'N', category: '魚類', elems: ['water'], sprite: 'water2', pal: 'tide',
    base: { hp: 62, atk: 60, def: 60, spd: 64 }, ability: 'moist',
    learn: [[9, 'tidewave'], [11, 'aquajet'], [12, 'surge'], [13, 'counterflow'], [14, 'tide_exit']], evolve: [{ to: 'water3a', level: 15, style: 'atk' }, { to: 'water3b', level: 15, style: 'guard' }],
    desc: '背鰭能感應浪潮的方向，游得又快又穩。' },
  { id: 'water3a', name: '怒濤鯊', family: 'water', stage: 3, rarity: 'N', category: '魚類', elems: ['water'], sprite: 'water3a', pal: 'tide',
    base: { hp: 78, atk: 96, def: 70, spd: 90 }, ability: 'moist', extra: ['breachRush'], learn: [[15, 'sharkrend'], [16, 'tidecharge'], [17, 'roar'], [18, 'whalecry'], [19, 'pursue']], desc: '攻擊型完全體。追著浪頭獵食的猛鯊。' },
  { id: 'water3b', name: '盾殼鯨', family: 'water', stage: 3, rarity: 'N', category: '魚類', elems: ['water'], sprite: 'water3b', pal: 'tide',
    base: { hp: 105, atk: 70, def: 100, spd: 55 }, ability: 'hardshell', learn: [[15, 'counterscale'], [16, 'harden'], [17, 'whalecry'], [18, 'bubbleguard'], [19, 'ward_pass'], [21, 'surge_dump']], desc: '守護型完全體。背殼能擋下暴風浪。' },
  // ── 初始夥伴：火 ──
  { id: 'fire1', name: '火鬚', family: 'fire', stage: 1, rarity: 'N', category: '魚類', elems: ['fire'], sprite: 'fire1', pal: 'ember',
    base: { hp: 44, atk: 54, def: 42, spd: 52 }, ability: 'blazing',
    learn: [[1, 'ember'], [1, 'tackle'], [6, 'heatup'], [9, 'flamebite']], evolve: [{ to: 'fire2', level: 9 }],
    desc: '鬍鬚末端燃著小火苗，在水裡也不會熄滅。' },
  { id: 'fire2', name: '焰鯰', family: 'fire', stage: 2, rarity: 'N', category: '魚類', elems: ['fire'], sprite: 'fire2', pal: 'ember',
    base: { hp: 58, atk: 72, def: 54, spd: 62 }, ability: 'blazing',
    learn: [[9, 'flamebite'], [11, 'scorch'], [12, 'roar'], [14, 'blaze']], evolve: [{ to: 'fire3a', level: 15, style: 'atk' }, { to: 'fire3b', level: 15, style: 'guard' }],
    desc: '背上的火焰越旺，代表心情越好。' },
  { id: 'fire3a', name: '爆炎龍鯰', family: 'fire', stage: 3, rarity: 'N', category: '魚類', elems: ['fire'], sprite: 'fire3a', pal: 'magma',
    base: { hp: 74, atk: 105, def: 66, spd: 85 }, ability: 'blazing', learn: [[15, 'flareblitz'], [16, 'last_ember'], [17, 'lavafloor']], desc: '攻擊型完全體。頭上的角能噴出爆炎。' },
  { id: 'fire3b', name: '熔甲鯰', family: 'fire', stage: 3, rarity: 'N', category: '魚類', elems: ['fire', 'rock'], sprite: 'fire3b', pal: 'magma',
    base: { hp: 95, atk: 80, def: 100, spd: 50 }, ability: 'sturdy', learn: [[15, 'rockslide'], [16, 'reefspikes'], [17, 'harden'], [19, 'last_ember']], desc: '守護型完全體。身披冷卻的熔岩鎧甲。' },
  // ── 初始夥伴：草 ──
  { id: 'grass1', name: '芽鰭', family: 'grass', stage: 1, rarity: 'N', category: '魚類', elems: ['grass'], sprite: 'grass1', pal: 'grass',
    base: { hp: 52, atk: 44, def: 52, spd: 46 }, ability: 'photosyn',
    learn: [[1, 'leafblade'], [1, 'tackle'], [6, 'vinebind'], [9, 'photosynth'], [7, 'thornarmor']], evolve: [{ to: 'grass2', level: 9 }],
    desc: '頭上的嫩芽會朝著陽光的方向轉動。' },
  { id: 'grass2', name: '藻鬣魚', family: 'grass', stage: 2, rarity: 'N', category: '魚類', elems: ['grass'], sprite: 'grass2', pal: 'kelp',
    base: { hp: 68, atk: 58, def: 66, spd: 56 }, ability: 'photosyn',
    learn: [[9, 'photosynth'], [11, 'sporecloud'], [12, 'seedleech'], [14, 'venomstrike'], [15, 'drainvine']], evolve: [{ to: 'grass3a', level: 15, style: 'atk' }, { to: 'grass3b', level: 15, style: 'guard' }],
    desc: '海藻般的鬃毛能躲藏小魚。' },
  { id: 'grass3a', name: '棘藤魚龍', family: 'grass', stage: 3, rarity: 'N', category: '龍', elems: ['grass'], sprite: 'grass3a', pal: 'thornvine',
    base: { hp: 80, atk: 95, def: 75, spd: 80 }, ability: 'photosyn', learn: [[15, 'thornburst'], [17, 'sacredgrove'], [23, 'petalstorm']], desc: '攻擊型完全體。全身長滿荊棘。' },
  { id: 'grass3b', name: '森苔龜魚', family: 'grass', stage: 3, rarity: 'N', category: '魚類', elems: ['grass'], sprite: 'grass3b', pal: 'grass',
    base: { hp: 110, atk: 65, def: 105, spd: 45 }, ability: 'regen', learn: [[15, 'harden'], [16, 'sacredgrove'], [17, 'purify'], [18, 'baton'], [23, 'petalstorm']], desc: '守護型完全體。背上長著一棵小樹。' },

  // ── 淺灘野生 ──
  { id: 'bubcrab', name: '泡泡蟹', family: 'bubcrab', stage: 1, rarity: 'N', category: '甲殼', elems: ['water'], sprite: 'bubcrab', pal: 'crab',
    base: { hp: 46, atk: 50, def: 62, spd: 34 }, ability: 'hardshell',
    learn: [[1, 'bubblebarrage'], [4, 'harden'], [7, 'bubbleguard']], evolve: [{ to: 'moss_crab', level: 11, zone: 'forest' }, { to: 'cannoncrab', level: 11 }],
    desc: '會吐泡泡的小螃蟹。牠沒有成長體，某天會突然變成巨鉗砲台。' },
  { id: 'cannoncrab', name: '鉗砲蟹', family: 'bubcrab', stage: 3, rarity: 'N', category: '甲殼', elems: ['water', 'rock'], sprite: 'cannoncrab', pal: 'crab',
    base: { hp: 72, atk: 92, def: 96, spd: 40 }, ability: 'hardshell', extra: ['breaker'], learn: [[11, 'crabcannon'], [12, 'tidecharge'], [12, 'rockslide'], [14, 'counterscale'], [15, 'ward_pass']],
    desc: '跳階進化的完全體。右鉗是一座高壓水砲。' },
  { id: 'starsand', name: '星砂仔', family: 'starsand', stage: 1, rarity: 'N', category: '礦物', elems: ['rock'], sprite: 'starsand', pal: 'star',
    base: { hp: 44, atk: 42, def: 60, spd: 40 }, ability: 'sturdy',
    learn: [[1, 'pebble'], [3, 'starshard'], [7, 'sandtoss']], evolve: [{ to: 'crystal_starrock', level: 10, zone: 'core' }, { to: 'starrock', level: 10 }],
    desc: '星砂聚集而成的礦物生命，晚上會微微發光。' },
  { id: 'starrock', name: '星岩獸', family: 'starsand', stage: 2, rarity: 'N', category: '礦物', elems: ['rock'], sprite: 'starrock', pal: 'crystal',
    base: { hp: 62, atk: 70, def: 85, spd: 42 }, ability: 'sturdy', learn: [[10, 'rockslide'], [12, 'reefspikes'], [14, 'harden'], [15, 'recklessram']], desc: '核心的晶石越亮，力量越強。' },
  { id: 'zaploach', name: '微電鰍', family: 'zaploach', stage: 1, rarity: 'N', category: '魚類', elems: ['elec'], sprite: 'zaploach', pal: 'volteel',
    base: { hp: 40, atk: 48, def: 38, spd: 66 }, ability: 'static',
    learn: [[1, 'zap'], [4, 'paralywave']], evolve: [{ to: 'zapeel', level: 9 }], desc: '摸起來會刺刺麻麻的小泥鰍。' },
  { id: 'zapeel', name: '雷紋鰻', family: 'zaploach', stage: 2, rarity: 'N', category: '魚類', elems: ['elec'], sprite: 'zapeel', pal: 'volteel',
    base: { hp: 56, atk: 68, def: 50, spd: 82 }, ability: 'static', learn: [[9, 'conduct'], [11, 'thunder'], [13, 'energydrain'], [14, 'spark_bank']], desc: '身上的閃電紋路會隨情緒閃爍。' },
  { id: 'jelly1', name: '漂流水母', family: 'jelly', stage: 1, rarity: 'N', category: '水母', elems: ['water'], sprite: 'jelly1', pal: 'jellyblue',
    base: { hp: 50, atk: 38, def: 46, spd: 44 }, ability: 'stinger',
    learn: [[1, 'watergun'], [3, 'sporecloud']], evolve: [{ to: 'ghost_jelly', level: 10, zone: 'void' }, { to: 'jelly2', level: 10 }], desc: '隨著洋流漂浮，觸手帶有微毒。' },
  { id: 'jelly2', name: '霓光水母', family: 'jelly', stage: 2, rarity: 'N', category: '水母', elems: ['water', 'elec'], sprite: 'jelly2', pal: 'jelly',
    base: { hp: 70, atk: 58, def: 62, spd: 56 }, ability: 'stinger', learn: [[10, 'paralywave'], [11, 'energydrain'], [12, 'waterpulse'], [14, 'bubbleguard']], desc: '夜裡會發出霓虹色的光。' },
  { id: 'gull1', name: '鷗哨兵', family: 'gull', stage: 1, rarity: 'B', category: '水鳥', elems: ['fly'], sprite: 'gull1', pal: 'gull',
    base: { hp: 46, atk: 54, def: 40, spd: 70 }, ability: 'firststrike',
    learn: [[1, 'peck'], [3, 'gust'], [8, 'divebomb'], [7, 'featherveil']], evolve: [{ to: 'gull2', level: 11 }], desc: '戴著小帽巡邏海岸的海鷗。' },
  { id: 'gull2', name: '鷗隊長', family: 'gull', stage: 2, rarity: 'B', category: '水鳥', elems: ['fly', 'water'], sprite: 'gull2', pal: 'gull',
    base: { hp: 62, atk: 74, def: 54, spd: 88 }, ability: 'firststrike', learn: [[11, 'tailwind'], [12, 'featherblade'], [13, 'waterpulse'], [14, 'baton'], [15, 'hurricane'], [15, 'aircutter'], [16, 'tide_exit']], desc: '率領整片海岸的鷗群。' },
  { id: 'coral', name: '珊瑚精', family: 'coral', stage: 2, rarity: 'B', category: '抽象', elems: ['grass', 'water'], sprite: 'coral', pal: 'coral',
    base: { hp: 66, atk: 50, def: 64, spd: 40 }, ability: 'regen',
    learn: [[1, 'leafblade'], [5, 'seedleech'], [8, 'purify'], [10, 'sporecloud'], [11, 'photosynth'], [15, 'drainvine']], desc: '珊瑚礁的意識凝聚成形。沒有人見過它的幼體。' },
  { id: 'bonebream', name: '白骨鯛', family: 'bonebream', stage: 2, rarity: 'A', category: '骷髏', elems: ['dark', 'water'], sprite: 'bonebream', pal: 'bone',
    base: { hp: 58, atk: 72, def: 58, spd: 64 }, ability: 'undying',
    learn: [[1, 'darkbite'], [1, 'bonecurse'], [6, 'soulsip'], [10, 'bonerend'], [12, 'opportunist']], evolve: [{ to: 'bonereaper', level: 17 }], desc: '沉船旁游蕩的骨頭魚。據說是被遺忘的漁獲。' },
  { id: 'bonereaper', name: '冥火骨鯛', family: 'bonebream', stage: 3, rarity: 'A', category: '骷髏', elems: ['dark', 'water'], sprite: 'bonereaper', pal: 'bone',
    base: { hp: 74, atk: 98, def: 72, spd: 84 }, ability: 'undying',
    learn: [[17, 'bloodtide'], [18, 'shadowsneak'], [20, 'abyssmaw'], [23, 'engulf']], desc: '白骨鯛吸收了沉船裡的亡魂，頭上燃起青色的冥火。紅色的眼睛盯上的獵物，從來沒有逃掉過。' },
  { id: 'angler', name: '觸鬚燈怪', family: 'angler', stage: 3, rarity: 'S', category: '海怪', elems: ['elec', 'dark'], sprite: 'angler', pal: 'abyss',
    base: { hp: 82, atk: 88, def: 70, spd: 58 }, ability: 'lure',
    learn: [[1, 'darkbite'], [1, 'luresnap'], [1, 'paralywave'], [8, 'abyssmaw'], [11, 'energydrain'], [14, 'conduct'], [16, 'flash']], desc: '從深海浮上來的海怪，頭上的燈會引誘獵物。' },
  { id: 'dragon', name: '蒼鱗龍', family: 'dragon', stage: 3, rarity: 'SSR', category: '龍', elems: ['water'], sprite: 'dragon', pal: 'dragon',
    base: { hp: 92, atk: 100, def: 82, spd: 95 }, ability: 'oceanpower', extra: ['dragonpresence', 'waterbarrier'], no: 1001, height: 12.5, weight: 860,
    learn: [[1, 'seagodbreath'], [1, 'waterspout'], [1, 'dragonpulse'], [1, 'aurorawing'], [17, 'hightide'], [18, 'surge_dump'], [20, 'azuretide']], desc: '傳說中守護淺灘的龍。一生只會現身一次。' },
  { id: 'thunderfang', name: '霆牙', family: 'thunderfang', stage: 3, rarity: 'SSR', category: '巨獸', elems: ['elec', 'water'], sprite: 'thunderfang', pal: 'thunder',
    base: { hp: 90, atk: 108, def: 78, spd: 104 }, ability: 'stormking',
    learn: [[1, 'zap'], [1, 'tidewave'], [1, 'stormfang'], [1, 'roar'], [17, 'thunderstorm'], [19, 'conduct']], desc: '雷雨夜踏浪而來的獸王。閃電角每閃一次，海面就會落下一道雷。' },
  { id: 'chubby1', name: '小肥源', family: 'chubby', stage: 1, rarity: 'SSR', category: '巨獸', elems: ['water', 'rock'], sprite: 'chubby1', pal: 'capy',
    base: { hp: 95, atk: 80, def: 90, spd: 30 }, ability: 'thickfat', extra: ['waterveil'], no: 301, height: 0.4, weight: 6.5,
    learn: [[1, 'microquake'], [1, 'wobble'], [1, 'rollout'], [1, 'tackle'], [4, 'microtoxin']], evolve: [{ to: 'chubby2', level: 11 }],
    desc: '雖然體型很小，卻擁有驚人的破壞力。一個抖動就能讓地面顫動。' },
  { id: 'chubby2', name: '巨肥源', family: 'chubby', stage: 3, rarity: 'SSR', category: '巨獸', elems: ['water', 'rock'], sprite: 'chubby2', pal: 'capy',
    base: { hp: 140, atk: 115, def: 120, spd: 35 }, ability: 'thickfat', extra: ['poisonbody'], no: 302,
    learn: [[11, 'bodyslam'], [11, 'deepsleep'], [12, 'bigquake'], [14, 'stunslam'], [15, 'megatoxin'], [16, 'reefspikes']],
    desc: '體型變得異常巨大，只要一跺腳就能引發地震，是整片海灘的霸主。' },
  // 碧藍淺灘・泌
  { id: 'mi1', name: '泌', family: 'mi', stage: 1, rarity: 'S', category: '海怪', elems: ['water'], sprite: 'mi1', pal: 'tide',
    base: { hp: 85, atk: 45, def: 48, spd: 20 }, ability: 'toxinGel',
    learn: [[1,'watergun'],[1,'mi_brew'],[6,'bubbleguard']], evolve: [{to:'mi2',level:10}],
    desc: '退潮後留在貝殼裡的一滴水，夜裡會亮起一顆小星星。' },
  { id: 'mi2', name: '泌璃', family: 'mi', stage: 2, rarity: 'S', category: '海怪', elems: ['water'], sprite: 'mi2', pal: 'tide',
    base: { hp: 110, atk: 58, def: 65, spd: 28 }, ability: 'toxinGel',
    learn: [[10,'mi_sap'],[13,'microtoxin']], evolve: [{to:'mi3',level:19}],
    desc: '把毒液藏在兩側的水瓣裡。輕輕一晃，就有紫色氣泡浮上來。' },
  { id: 'mi3', name: '泌珞庫', family: 'mi', stage: 3, rarity: 'S', category: '海怪', elems: ['water'], sprite: 'mi3', pal: 'tide',
    base: { hp: 145, atk: 90, def: 100, spd: 35 }, ability: 'toxinGel',
    learn: [[19,'mi_melt'],[22,'waterpulse']],
    desc: '深海的星砂凝成潮冠。冠心轉紫時，連礁石都會溶化。' },
  // ── 冰封峽灣 ──
  { id: 'bing1', name: '氷', family: 'bing', stage: 1, rarity: 'S', category: '海怪', elems: ['ice'], sprite: 'bing1', pal: 'ice',
    base: { hp: 61, atk: 57, def: 40, spd: 62 }, ability: 'frostErosion',
    learn: [[1,'icepebble'],[1,'bing_volley'],[6,'watergun']], evolve: [{to:'bing2',level:10}],
    desc: '浮冰上的小水窪眨了眨眼，頭頂冒出一粒冰晶。' },
  { id: 'bing2', name: '氷愵', family: 'bing', stage: 2, rarity: 'S', category: '海怪', elems: ['ice'], sprite: 'bing2', pal: 'ice',
    base: { hp: 79, atk: 74, def: 53, spd: 82 }, ability: 'frostErosion',
    learn: [[10,'bing_glide'],[13,'icewall']], evolve: [{to:'bing3',level:19}],
    desc: '靠兩側的晶翼在冰面急轉彎，體內的雪總是慢半拍才落下。' },
  { id: 'bing3', name: '氷沚沚', family: 'bing', stage: 3, rarity: 'S', category: '海怪', elems: ['ice'], sprite: 'bing3', pal: 'ice',
    base: { hp: 102, atk: 95, def: 68, spd: 105 }, ability: 'frostErosion',
    learn: [[19,'bing_pierce'],[22,'iceshard']],
    desc: '冰核停止跳動的瞬間，整座峽灣都能聽見雪晶旋轉的聲音。' },
  { id: 'iceshrimp', name: '冰晶蝦', family: 'iceshrimp', stage: 1, rarity: 'N', category: '甲殼', elems: ['ice'], sprite: 'iceshrimp', pal: 'ice',
    base: { hp: 46, atk: 52, def: 56, spd: 50 }, ability: 'hardshell',
    learn: [[1, 'icepebble'], [1, 'hail'], [10, 'iceshard'], [12, 'frostfang'], [7, 'icewall']], evolve: [{ to: 'iceshrimp2', level: 15 }], desc: '殼像冰晶一樣透明，在冰縫裡成群生活。' },
  { id: 'iceshrimp2', name: '冰甲蝦', family: 'iceshrimp', stage: 2, rarity: 'N', category: '甲殼', elems: ['ice', 'rock'], sprite: 'iceshrimp2', pal: 'ice',
    base: { hp: 64, atk: 74, def: 82, spd: 56 }, ability: 'hardshell', learn: [[15, 'rockslide'], [16, 'icebeam'], [17, 'frostcrack']], desc: '冰晶殼長成了厚重的鎧甲，雙鉗能夾碎冰山。' },
  { id: 'snowgull', name: '雪羽鷗', family: 'snowgull', stage: 2, rarity: 'B', category: '水鳥', elems: ['ice', 'fly'], sprite: 'snowgull', pal: 'snow',
    base: { hp: 60, atk: 70, def: 54, spd: 86 }, ability: 'firststrike',
    learn: [[1, 'peck'], [1, 'icepebble'], [11, 'gust'], [12, 'tailwind'], [14, 'featherblade'], [16, 'frostfang'], [15, 'icewall']], desc: '羽毛像新雪一樣白，暴風雪中也能精準捕魚。' },
  { id: 'icegolem', name: '冰核石偶', family: 'icegolem', stage: 2, rarity: 'A', category: '礦物', elems: ['ice', 'rock'], sprite: 'icegolem', pal: 'glacier',
    base: { hp: 72, atk: 78, def: 96, spd: 30 }, ability: 'sturdy',
    learn: [[1, 'pebble'], [1, 'icepebble'], [11, 'harden'], [12, 'reefspikes'], [14, 'rockslide'], [16, 'icebeam'], [15, 'icewall']], desc: '萬年冰核外包著岩石的生命。不會進化，但聽說會在某天「覺醒」。' },
  { id: 'walrus', name: '霜牙海象', family: 'walrus', stage: 3, rarity: 'S', category: '巨獸', elems: ['ice', 'water'], sprite: 'walrus', pal: 'walrus',
    base: { hp: 96, atk: 98, def: 84, spd: 48 }, ability: 'thickfat',
    learn: [[1, 'frostfang'], [1, 'tidewave'], [1, 'roar'], [14, 'icebeam'], [15, 'frostcrack'], [17, 'recklessram'], [1, 'icewall'], [20, 'blizzard']], desc: '冰海的戰士，一對冰牙能鑿穿冰層。' },
  { id: 'aurorawhale', name: '極光鯨', family: 'aurorawhale', stage: 3, rarity: 'SSR', category: '神獸', elems: ['ice', 'fly'], sprite: 'aurorawhale', pal: 'aurora',
    base: { hp: 110, atk: 92, def: 88, spd: 82 }, ability: 'waterbarrier', extra: ['dragonpresence'],
    learn: [[1, 'aurorabeam'], [1, 'icebeam'], [1, 'gust'], [1, 'surge'], [17, 'auroraveil'], [1, 'icewall'], [20, 'blizzard']], desc: '只在極光之夜浮出海面的神鯨，身上流動著七彩的光。' },
  { id: 'frostking', name: '冰冠海豹王', family: 'frostking', stage: 3, rarity: 'SSR', bossRarity: 'A', category: '巨獸', elems: ['ice', 'water'], sprite: 'frostking', scale: 0.8, pal: 'seal',
    base: { hp: 112, atk: 90, def: 86, spd: 58 }, ability: 'colossal',
    learn: [[1, 'frostfang'], [1, 'frostcrack'], [1, 'hail'], [1, 'tidewave'], [1, 'icebeam'], [1, 'auroraveil']], desc: '冰封峽灣的霸主，頭戴萬年不化的冰冠的巨型海豹。' },
  // ── 熔岩裂谷 ──
  { id: 'lavasnail', name: '火山蝸', family: 'lavasnail', stage: 1, rarity: 'N', category: '礦物', elems: ['fire', 'rock'], sprite: 'lavasnail', pal: 'magma',
    base: { hp: 52, atk: 46, def: 66, spd: 30 }, ability: 'sturdy',
    learn: [[1, 'ember'], [1, 'pebble'], [12, 'lavaflow']], evolve: [{ to: 'frost_snail', level: 15, zone: 'ice' }, { to: 'lavasnail2', level: 15 }], desc: '背著一座小火山慢慢爬，殼裡的岩漿永遠不會冷卻。' },
  { id: 'lavasnail2', name: '熔岩蝸', family: 'lavasnail', stage: 2, rarity: 'N', category: '礦物', elems: ['fire', 'rock'], sprite: 'lavasnail2', pal: 'magma',
    base: { hp: 72, atk: 70, def: 92, spd: 34 }, ability: 'sturdy', learn: [[15, 'rockslide'], [16, 'reefspikes'], [17, 'eruption']], desc: '殼上的火山會定時噴發，附近的海水都在沸騰。' },
  { id: 'magmaeel', name: '熔岩鰻', family: 'magmaeel', stage: 2, rarity: 'B', category: '魚類', elems: ['fire'], sprite: 'magmaeel', pal: 'lavaeel',
    base: { hp: 60, atk: 80, def: 54, spd: 82 }, ability: 'blazing',
    learn: [[1, 'ember'], [1, 'flamebite'], [12, 'lavaflow'], [14, 'scorch'], [15, 'heatup']], desc: '在岩漿縫隙間穿梭的鰻魚，身上的紋路像流動的熔岩。' },
  { id: 'obsidiancrab', name: '黑曜石蟹', family: 'obsidiancrab', stage: 2, rarity: 'A', category: '甲殼', elems: ['rock', 'fire'], sprite: 'obsidiancrab', pal: 'obsidian',
    base: { hp: 66, atk: 92, def: 98, spd: 44 }, ability: 'hardshell',
    learn: [[1, 'pebble'], [1, 'ember'], [11, 'obsidianedge'], [12, 'counterscale'], [14, 'harden'], [16, 'lavaflow']], desc: '冷卻的岩漿凝成了黑曜石外殼，鉗子鋒利得像玻璃刀。' },
  { id: 'cinderbone', name: '焦骨鰻', family: 'cinderbone', stage: 3, rarity: 'S', category: '骷髏', elems: ['fire', 'dark'], sprite: 'cinderbone', pal: 'cinder',
    base: { hp: 80, atk: 102, def: 70, spd: 76 }, ability: 'undying',
    learn: [[1, 'flamebite'], [1, 'soulsip'], [1, 'bonecurse'], [12, 'bonerend'], [14, 'eruption'], [15, 'bloodtide']], desc: '被熔岩燒成骨頭也不肯死去的鰻魚，眼窩裡燃著鬼火。' },
  { id: 'magmacore', name: '熔核巨獸', family: 'magmacore', stage: 3, rarity: 'SSR', category: '巨獸', elems: ['fire', 'rock'], sprite: 'magmacore', pal: 'magma',
    base: { hp: 112, atk: 112, def: 104, spd: 50 }, ability: 'colossal', extra: ['blazing'],
    learn: [[1, 'roar'], [1, 'lavaflow'], [1, 'obsidianedge'], [1, 'eruption'], [16, 'lavafloor'], [20, 'coreburst']], desc: '心臟是一顆熔岩核心的巨獸，傳說裂谷就是牠翻身時撕開的。' },
  { id: 'lavadragon', name: '熔岩海龍王', family: 'lavadragon', stage: 3, rarity: 'SSR', bossRarity: 'A', category: '龍', elems: ['fire', 'water'], sprite: 'lavadragon', scale: 0.8, pal: 'lavaeel',
    base: { hp: 100, atk: 78, def: 76, spd: 58 }, ability: 'colossal',
    learn: [[1, 'heatup'], [1, 'tidewave'], [1, 'lavaflow'], [1, 'eruption'], [1, 'lavafloor']], desc: '熔岩裂谷的霸主，在岩漿與海水的交界處沉睡。' },
  // ── 美術包新增角色（31 隻） ──
  { id: 'thunder_wyrmling', name: '雷靈幼龍', family: 'thunderline', stage: 1, rarity: 'S', category: '龍', elems: ['elec', 'fly'], sprite: 'thunder_wyrmling', pal: 'water',
    base: { hp: 62, atk: 70, def: 56, spd: 76 }, ability: 'static',
    learn: [[1, 'zap'], [1, 'gust'], [11, 'thunder'], [7, 'featherveil']], evolve: [{ to: 'sky_thunder_dragon', level: 14 }], desc: '在雷雨中誕生的小龍，打噴嚏的時候會冒出電火花。' },
  { id: 'sky_thunder_dragon', name: '天雷蒼龍', family: 'thunderline', stage: 3, rarity: 'S', category: '龍', elems: ['elec', 'fly'], sprite: 'sky_thunder_dragon', pal: 'water',
    base: { hp: 88, atk: 108, def: 78, spd: 100 }, ability: 'stormking',
    learn: [[14, 'divebomb'], [14, 'roar'], [15, 'stormfang'], [16, 'thunderstorm'], [18, 'conduct'], [19, 'hurricane'], [23, 'skyfall']], desc: '駕著雷雲巡視海面的蒼龍，翅膀一拍就是一道落雷。' },
  { id: 'tide_cell', name: '潮汐胞體', family: 'tideline', stage: 1, rarity: 'A', category: '抽象', elems: ['water', 'dark'], sprite: 'tide_cell', pal: 'water',
    base: { hp: 56, atk: 52, def: 58, spd: 54 }, ability: 'moist',
    learn: [[1, 'watergun'], [1, 'darkbite'], [10, 'surge'], [12, 'inkshot']], evolve: [{ to: 'frost_vortex', level: 14, zone: 'ice' }, { to: 'magma_vortex', level: 14, zone: 'lava' }, { to: 'deepsea_star_vortex', level: 14 }], desc: '隨著潮汐脈動的神秘胞體，裡面好像藏著一小片星空。' },
  { id: 'deepsea_star_vortex', name: '深海星渦', family: 'tideline', stage: 3, rarity: 'A', category: '抽象', elems: ['water', 'dark'], sprite: 'deepsea_star_vortex', pal: 'water',
    base: { hp: 90, atk: 92, def: 84, spd: 80 }, ability: 'oceanpower',
    learn: [[14, 'counterflow'], [14, 'soulsip'], [15, 'hightide'], [16, 'abyssmaw'], [17, 'whalecry']], desc: '在深海捲起星光漩渦的存在，據說漩渦的盡頭連著夜空。' },
  { id: 'snow_crystal_spirit', name: '雪晶靈', family: 'snowspirit', stage: 1, rarity: 'N', category: '抽象', elems: ['ice'], sprite: 'snow_crystal_spirit', pal: 'water',
    base: { hp: 48, atk: 44, def: 52, spd: 52 }, ability: 'regen',
    learn: [[1, 'icepebble'], [1, 'hail'], [11, 'iceshard'], [13, 'frostfang'], [7, 'icewall']], desc: '雪花聚在一起變成的小精靈，摸起來涼涼軟軟的。' },
  { id: 'frost_wing_core', name: '霜翼核', family: 'frostwing', stage: 2, rarity: 'B', category: '抽象', elems: ['ice', 'fly'], sprite: 'frost_wing_core', pal: 'water',
    base: { hp: 58, atk: 70, def: 56, spd: 84 }, ability: 'firststrike',
    learn: [[1, 'icepebble'], [1, 'gust'], [12, 'frostfang'], [14, 'tailwind'], [15, 'aurorabeam'], [15, 'icewall']], desc: '冰核長出了霜之翼，在冰峽之間飛得飛快。' },
  { id: 'ice_ink_beast', name: '冰墨獸', family: 'iceink', stage: 2, rarity: 'B', category: '巨獸', elems: ['ice', 'dark'], sprite: 'ice_ink_beast', pal: 'water',
    base: { hp: 66, atk: 76, def: 60, spd: 66 }, ability: 'thickfat',
    learn: [[1, 'darkbite'], [1, 'icepebble'], [11, 'inkshot'], [12, 'soulsip'], [14, 'rendclaw'], [15, 'icebeam'], [15, 'icewall']], desc: '會噴出冰冷墨汁的野獸，墨汁一碰到空氣就結成冰。' },
  { id: 'frost_crystal_fawn', name: '霜晶幼鹿', family: 'frostdeer', stage: 1, rarity: 'SSR', category: '神獸', elems: ['ice', 'grass'], sprite: 'frost_crystal_fawn', pal: 'water',
    base: { hp: 70, atk: 68, def: 68, spd: 72 }, ability: 'waterbarrier',
    learn: [[1, 'icepebble'], [1, 'leafblade'], [11, 'iceshard'], [14, 'frostfang'], [7, 'icewall']], evolve: [{ to: 'frost_qilin', level: 16 }], desc: '鹿角是透明冰晶的小鹿，走過的地方會開出霜花。' },
  { id: 'frost_qilin', name: '極霜麒麟', family: 'frostdeer', stage: 3, rarity: 'SSR', category: '神獸', elems: ['ice', 'grass'], sprite: 'frost_qilin', pal: 'water',
    base: { hp: 96, atk: 104, def: 92, spd: 96 }, ability: 'waterbarrier', extra: ['dragonpresence'],
    learn: [[16, 'aurorabeam'], [16, 'icebeam'], [17, 'frostcrack'], [18, 'thornburst'], [20, 'purify'], [23, 'blizzard']], desc: '守護冰封峽灣的聖獸，祥雲般的寒氣讓萬物沉睡。' },
  { id: 'lava_bubble', name: '熔岩泡', family: 'lavabubble', stage: 1, rarity: 'N', category: '抽象', elems: ['fire'], sprite: 'lava_bubble', pal: 'water',
    base: { hp: 46, atk: 50, def: 44, spd: 56 }, ability: 'blazing',
    learn: [[1, 'ember'], [10, 'scorch'], [12, 'flamebite']], desc: '從岩漿裡冒出來的泡泡，有了意識之後就到處亂跳。' },
  { id: 'fire_rock_bug', name: '火岩蟲', family: 'firebug', stage: 1, rarity: 'N', category: '甲殼', elems: ['fire', 'rock'], sprite: 'fire_rock_bug', pal: 'water',
    base: { hp: 48, atk: 54, def: 60, spd: 42 }, ability: 'hardshell',
    learn: [[1, 'ember'], [1, 'pebble'], [10, 'sandtoss'], [12, 'lavaflow']], desc: '背著燒紅岩塊的小蟲，喜歡躲在熔岩縫裡取暖。' },
  { id: 'magma_core_rock', name: '熔核巨石', family: 'magmarock', stage: 2, rarity: 'B', category: '礦物', elems: ['rock', 'fire'], sprite: 'magma_core_rock', pal: 'water',
    base: { hp: 72, atk: 74, def: 90, spd: 34 }, ability: 'sturdy',
    learn: [[1, 'pebble'], [1, 'ember'], [12, 'rockslide'], [15, 'eruption'], [17, 'coreburst']], desc: '裡面裹著熔岩核心的巨石，平常一動也不動。' },
  { id: 'ember_chick', name: '炎羽雛鳳', family: 'phoenix', stage: 1, rarity: 'SSR', category: '神獸', elems: ['fire', 'fly'], sprite: 'ember_chick', pal: 'water',
    base: { hp: 66, atk: 74, def: 58, spd: 80 }, ability: 'blazing',
    learn: [[1, 'ember'], [1, 'peck'], [14, 'flamebite'], [7, 'featherveil']], evolve: [{ to: 'cinder_phoenix', level: 16 }], desc: '羽毛是火焰做的雛鳥，生氣時全身會燒得更旺。' },
  { id: 'cinder_phoenix', name: '燼天凰', family: 'phoenix', stage: 3, rarity: 'SSR', category: '神獸', elems: ['fire', 'fly'], sprite: 'cinder_phoenix', pal: 'water',
    base: { hp: 92, atk: 110, def: 80, spd: 104 }, ability: 'blazing', extra: ['undying'],
    learn: [[16, 'featherblade'], [16, 'lavaflow'], [17, 'eruption'], [18, 'tailwind'], [20, 'flareblitz'], [23, 'skyfall']], desc: '浴火重生的神鳥，傳說牠倒下的地方會長出新的火山。' },
  { id: 'sprout_orb', name: '芽靈球', family: 'sproutorb', stage: 1, rarity: 'N', category: '抽象', elems: ['grass'], sprite: 'sprout_orb', pal: 'water',
    base: { hp: 52, atk: 44, def: 54, spd: 48 }, ability: 'photosyn',
    learn: [[1, 'leafblade'], [1, 'vinebind'], [10, 'seedleech'], [11, 'photosynth'], [7, 'thornarmor']], desc: '聖林裡滾來滾去的嫩芽球，曬到太陽就會長出新葉。' },
  { id: 'mushroom_sprite', name: '傘菇妖', family: 'mushroom', stage: 2, rarity: 'B', category: '抽象', elems: ['grass', 'dark'], sprite: 'mushroom_sprite', pal: 'water',
    base: { hp: 62, atk: 66, def: 62, spd: 52 }, ability: 'stinger',
    learn: [[1, 'leafblade'], [1, 'sporecloud'], [11, 'venomstrike'], [13, 'opportunist'], [15, 'thornburst'], [15, 'drainvine']], desc: '頂著毒傘的妖精，會在聖林的陰影裡惡作劇。' },
  { id: 'vine_antler_deer', name: '藤角鹿', family: 'vinedeer', stage: 3, rarity: 'SSR', bossRarity: 'A', category: '巨獸', elems: ['grass'], sprite: 'vine_antler_deer', scale: 0.8, pal: 'water',
    base: { hp: 84, atk: 90, def: 80, spd: 78 }, ability: 'regen',
    learn: [[1, 'leafblade'], [1, 'vinebind'], [1, 'photosynth'], [12, 'thornburst'], [14, 'sacredgrove']], desc: '聖林域的守護者，鹿角上纏繞的藤蔓會開出花。' },
  { id: 'shadow_soul_flame', name: '影魂火', family: 'soulflame', stage: 1, rarity: 'N', category: '抽象', elems: ['dark', 'fire'], sprite: 'shadow_soul_flame', pal: 'water',
    base: { hp: 46, atk: 56, def: 40, spd: 60 }, ability: 'undying',
    learn: [[1, 'darkbite'], [1, 'ember'], [9, 'scorch'], [11, 'bonecurse']], desc: '在無稽區飄蕩的鬼火，偶爾會模仿聽到的聲音。' },
  { id: 'rune_wraith', name: '纏符靈', family: 'runewraith', stage: 2, rarity: 'B', category: '抽象', elems: ['dark', 'data'], sprite: 'rune_wraith', pal: 'water',
    base: { hp: 60, atk: 72, def: 52, spd: 70 }, ability: 'static',
    learn: [[1, 'darkbite'], [1, 'glitchwave'], [11, 'crash'], [12, 'soulsip'], [15, 'datastorm']], desc: '身上纏滿看不懂的符文，符文一亮就會讓周圍的東西出錯。' },
  { id: 'vine_trace_spirit', name: '藤痕靈', family: 'vinetrace', stage: 2, rarity: 'B', category: '抽象', elems: ['dark', 'grass'], sprite: 'vine_trace_spirit', pal: 'water',
    base: { hp: 62, atk: 66, def: 60, spd: 64 }, ability: 'regen',
    learn: [[1, 'darkbite'], [1, 'vinebind'], [11, 'sporecloud'], [13, 'venomstrike'], [15, 'soulsip'], [15, 'drainvine']], desc: '只剩下藤蔓痕跡的影子生物，摸不到也抓不住。' },
  { id: 'phantom_cub', name: '虛影幼獸', family: 'voidline', stage: 1, rarity: 'S', category: '巨獸', elems: ['dark'], sprite: 'phantom_cub', pal: 'water',
    base: { hp: 60, atk: 70, def: 56, spd: 74 }, ability: 'firststrike',
    learn: [[1, 'darkbite'], [8, 'shadowsneak'], [10, 'bonecurse'], [15, 'opportunist'], [19, 'bloodtide']], desc: '半透明的小獸，眨眼間就會從視線裡消失。' },
  { id: 'void_star_dragon', name: '虛無星龍', family: 'voidline', stage: 3, rarity: 'SSR', bossRarity: 'S', category: '龍', elems: ['dark', 'fly'], sprite: 'void_star_dragon', scale: 0.8, pal: 'water',
    base: { hp: 90, atk: 106, def: 78, spd: 96 }, ability: 'lure', extra: ['dragonpresence'],
    learn: [[14, 'gust'], [14, 'abyssmaw'], [14, 'seafog'], [15, 'opportunist'], [16, 'datastorm']], desc: '無稽區的主宰，鱗片上倒映著不存在的星空。' },
  { id: 'cubelet', name: '立方子', family: 'cubelet', stage: 1, rarity: 'N', category: '機械', elems: ['data'], sprite: 'cubelet', pal: 'water',
    base: { hp: 46, atk: 48, def: 58, spd: 50 }, ability: 'sturdy',
    learn: [[1, 'bitshot'], [8, 'virus'], [11, 'firewall']], desc: '由小方塊組成的生命，會把自己拆開再重新拼起來。' },
  { id: 'orbit_construct', name: '環構機', family: 'orbit', stage: 2, rarity: 'B', category: '機械', elems: ['data', 'elec'], sprite: 'orbit_construct', pal: 'water',
    base: { hp: 60, atk: 68, def: 64, spd: 70 }, ability: 'static',
    learn: [[1, 'bitshot'], [1, 'zap'], [11, 'scanlock'], [12, 'glitchwave'], [15, 'thunder']], desc: '核心周圍有圓環不停旋轉的構造體，轉得越快力量越強。' },
  { id: 'polyhedral_sentinel', name: '多面傀', family: 'polyhedral', stage: 2, rarity: 'A', category: '機械', elems: ['data', 'rock'], sprite: 'polyhedral_sentinel', pal: 'water',
    base: { hp: 70, atk: 80, def: 88, spd: 52 }, ability: 'hardshell',
    learn: [[1, 'bitshot'], [1, 'pebble'], [11, 'reefspikes'], [12, 'firewall'], [15, 'rockslide'], [17, 'selfdestruct']], desc: '由多面體組成的守衛，會擋在域核的入口不讓人通過。' },
  { id: 'domain_coreling', name: '域核幼體', family: 'domaincore', stage: 1, rarity: 'S', category: '抽象', elems: ['data'], sprite: 'domain_coreling', pal: 'water',
    base: { hp: 58, atk: 66, def: 62, spd: 70 }, ability: 'static',
    learn: [[1, 'bitshot'], [1, 'glitchwave'], [6, 'focus'], [10, 'scanlock'], [12, 'datastorm'], [17, 'reboot']], desc: '剛剛誕生的域核，發出閃爍的光芒。' },
  { id: 'domain_realm_core', name: '域界核心', family: 'domaincore', stage: 3, rarity: 'SSR', bossRarity: 'S', category: '抽象', elems: ['data'], sprite: 'domain_realm_core', scale: 0.8, pal: 'water',
    base: { hp: 92, atk: 100, def: 90, spd: 86 }, ability: 'waterbarrier',
    learn: [[14, 'datagrid'], [14, 'datastorm'], [15, 'crash'], [16, 'firewall'], [17, 'focus']], desc: '支撐整個域核區域的核心，環繞著它的光帶就是區域的邊界。' },
  { id: 'cube_coreling', name: '方核幼體', family: 'cubecore', stage: 1, rarity: 'A', category: '機械', elems: ['data', 'water'], sprite: 'cube_coreling', pal: 'water',
    base: { hp: 56, atk: 60, def: 66, spd: 58 }, ability: 'hardshell',
    learn: [[1, 'bitshot'], [1, 'watergun'], [11, 'firewall']], evolve: [{ to: 'matrix_domain_core', level: 14 }], desc: '被水晶環包住的小方核，會把海水轉換成資料。' },
  { id: 'matrix_domain_core', name: '矩陣域核', family: 'cubecore', stage: 3, rarity: 'A', category: '機械', elems: ['data', 'water'], sprite: 'matrix_domain_core', pal: 'water',
    base: { hp: 86, atk: 94, def: 96, spd: 72 }, ability: 'hardshell',
    learn: [[14, 'tidewave'], [14, 'datastorm'], [15, 'scanlock'], [16, 'crabcannon']], desc: '無數方核排成矩陣的巨大存在，運算著海流的方向。' },
  { id: 'chaos_zygote', name: '混沌胚核', family: 'chaosline', stage: 1, rarity: 'SSR', category: '抽象', elems: ['data', 'dark'], sprite: 'chaos_zygote', pal: 'water',
    base: { hp: 68, atk: 76, def: 62, spd: 74 }, ability: 'lure',
    learn: [[1, 'bitshot'], [1, 'darkbite'], [10, 'virus'], [12, 'glitchwave']], evolve: [{ to: 'chaos_eye_realm', level: 15 }], desc: '混沌之中凝聚成形的胚核，裡面的眼睛一直在看著你。' },
  { id: 'chaos_eye_realm', name: '渾沌瞳域', family: 'chaosline', stage: 3, rarity: 'SSR', category: '抽象', elems: ['data', 'dark'], sprite: 'chaos_eye_realm', pal: 'water',
    base: { hp: 98, atk: 112, def: 86, spd: 96 }, ability: 'lure', extra: ['dragonpresence'],
    learn: [[15, 'abyssmaw'], [15, 'datastorm'], [16, 'crash'], [17, 'datagrid'], [18, 'opportunist']], desc: '被這隻眼睛注視的地方，現實就會開始崩解。' },
  // ── 超特殊：神之手（打倒霸主後極低機率出現） ──
  { id: 'oracle', name: '卜潮靈龜', family: 'oracle', stage: 3, rarity: 'SSR', category: '神獸', elems: ['rock', 'spirit'], sprite: 'oracle', pal: 'tide',
    base: { hp: 88, atk: 46, def: 146, spd: 16 }, ability: 'omen', learn: [[1, 'tackle'], [1, 'harden'], [1, 'rockslide'], [1, 'stunslam'],
      [6, 'focus'], [8, 'oracle_shell'], [10, 'purify'], [12, 'oracle_reflux'], [14, 'counterscale'], [20, 'reefspikes'], [26, 'bigquake']],
    desc: '缺月冠下，藍色龜魂蜷在半透明的重甲中。每受一擊，古老的刻紋便喚醒牠一分。' },
  { id: 'pusen', name: '普森啦羅', family: 'pusen', stage: 3, rarity: 'SSR', category: '神獸', elems: ['grass', 'data'], sprite: 'pusen', pal: 'water', secret: true,
    base: { hp: 120, atk: 92, def: 110, spd: 78 }, ability: 'forestwill',
    learn: [[1,'leafblade'],[1,'bitshot'],[1,'vinebind'],[1,'seedleech'],[3,'virus'],[5,'drainvine'],[7,'crash'],[9,'thornburst'],
      [10,'ps_grow'],[15,'ps_root'],[18,'ps_virus']],
    desc: '牠仰躺著漂過海面。每當肚子上的機械森林落下一片葉子，遠方就有一株幼苗醒來。' },
  { id: 'soul_taker', name: '取魂者', family: 'soul_taker', stage: 3, rarity: 'SSR', category: '神獸', elems: ['dark'], sprite: 'soul_taker', pal: 'water', secret: true,
    base: { hp: 164, atk: 102, def: 92, spd: 75 }, ability: 'bloodFeast',
    learn: [[1,'soul_claw'],[1,'soul_cut'],[1,'soul_sick'],[1,'soul_wash']], desc: '牠掌心的眼睛，記得每個沉入海底的名字。' },
  { id: GODHAND_EVENT, name: '神之手', family: 'godhand', stage: 3, rarity: 'SSR', category: '神獸', elems: [], sprite: 'godhand', pal: 'water', secret: true, scale: 0.95,
    base: { hp: 100, atk: 1, def: 200, spd: 60 }, ability: 'divinity',
    learn: [[1, 'gh_toss'], [1, 'gh_love'], [1, 'gh_fire'], [1, 'gh_stay'], [1, 'gh_pull']], desc: '從天上伸出的一隻白色的手，擁有壓垮世界的力量。但其實，它只是想有人陪。' },
  { id: GODHAND_COMPANION, name: '神之手', family: 'godhand', stage: 3, rarity: 'SSR', category: '神獸', elems: [], sprite: 'godhand', pal: 'water', secret: true, scale: 0.95,
    base: { hp: 100, atk: 82, def: 130, spd: 60 }, ability: 'divinity',
    learn: [[1, GODHAND_COMPANION_BASIC], [1, GODHAND_COMPANION_LOVE], [1, GODHAND_COMPANION_STAY], [1, 'gh_toss'], [1, 'gh_fire'], [1, 'counterscale']], desc: '從天上伸出的一隻白色的手，擁有壓垮世界的力量。但其實，它只是想有人陪。' },
  // ── 最終大Boss：統領者（不能收服、不會出現在圖鑑和招募）。美術：日蝕戰裝 ──
  { id: 'tide_moxu', name: '潮汐・默旭', family: 'tide_moxu', stage: 3, rarity: 'SSR', category: '神獸', elems: ['water', 'dark'], sprite: 'tide_moxu', pal: 'dragon', secret: true, scale: 1.1,
    base: { hp: 77, atk: 32, def: 66, spd: 65 }, ability: 'oceanpower', extra: ['waterbarrier'],
    learn: [[1, 'seagodbreath'], [1, 'moxu_choir'], [1, 'moxu_palace'], [1, 'moxu_lens']], desc: '統領萬潮的存在。所有海域的霸主都聽從祂的潮聲，祂在最深的海裡，等待一個配得上「潮汐獵手」之名的人。' },
  { id: MOXU_ASCENDED, name: '默旭・日月御潮', family: 'tide_moxu', stage: 3, rarity: 'SSR', category: '神獸', elems: ['water', 'dark'], sprite: MOXU_ASCENDED, pal: 'dragon', secret: true,
    base: { hp: 77, atk: 32, def: 66, spd: 65 }, ability: 'oceanpower', extra: ['waterbarrier'],
    learn: MOXU_ASCENDED_SKILLS.map(id => [1, id]), desc: '扶起日月、統御八域之潮的姿態。戰到一半時，會吸收太陽或月亮的力量，讓整片海跟著變成白晝或永夜。' },
  // ── 霸主 ──
  { id: 'whale', name: '鯨嘯', family: 'whale', stage: 3, rarity: 'SSR', bossRarity: 'A', category: '巨獸', elems: ['water'], sprite: 'whale', scale: 0.8, pal: 'whale',
    base: { hp: 110, atk: 74, def: 70, spd: 46 }, ability: 'colossal',
    learn: [[1, 'surge'], [1, 'hightide'], [1, 'bubblebarrage'], [1, 'tidewave'], [1, 'whalecry']], desc: '淺灘的霸主。一聲長嘯就能掀起巨浪。' },
  // ── 第三片海域：電子海域 ──
  { id: 'pixfish', name: '像素仔', family: 'pixfish', stage: 1, rarity: 'N', category: '魚類', elems: ['data', 'water'], sprite: 'pixfish', pal: 'water',
    base: { hp: 48, atk: 52, def: 44, spd: 62 }, ability: 'swiftswim', learn: [[1, 'bitshot'], [1, 'watergun'], [10, 'aquajet'], [15, 'virus']], evolve: [{ to: 'glitchfin', level: 17 }], desc: '由方塊像素拼成的小魚，身體有幾格會閃爍消失。' },
  { id: 'glitchfin', name: '雜訊鰭魚', family: 'pixfish', stage: 2, rarity: 'N', category: '魚類', elems: ['data', 'water'], sprite: 'glitchfin', pal: 'water',
    base: { hp: 66, atk: 74, def: 58, spd: 82 }, ability: 'swiftswim', learn: [[17, 'crash'], [18, 'glitchwave'], [20, 'datastorm']], desc: '游得太快，身上留下一道道錯位的殘影。' },
  { id: 'cablesnake', name: '纜線海蛇', family: 'cablesnake', stage: 2, rarity: 'B', category: '海怪', elems: ['elec', 'data'], sprite: 'cablesnake', pal: 'water',
    base: { hp: 64, atk: 74, def: 58, spd: 76 }, ability: 'static', learn: [[1, 'zap'], [1, 'bitshot'], [16, 'energydrain'], [18, 'conduct'], [21, 'thunder']], desc: '由海底電纜組成的海蛇，頭是插頭的形狀，會偷吸別人的電。' },
  { id: 'routercrab', name: '路由蟹', family: 'routercrab', stage: 1, rarity: 'B', category: '甲殼', elems: ['data', 'rock'], sprite: 'routercrab', pal: 'water',
    base: { hp: 56, atk: 56, def: 74, spd: 36 }, ability: 'hardshell', learn: [[1, 'bitshot'], [1, 'pebble'], [15, 'firewall']], evolve: [{ to: 'servercrab', level: 18 }], desc: '背著路由器外殼的螃蟹，指示燈閃個不停。' },
  { id: 'servercrab', name: '伺服蟹砦', family: 'routercrab', stage: 3, rarity: 'B', category: '甲殼', elems: ['data', 'rock'], sprite: 'servercrab', pal: 'water',
    base: { hp: 86, atk: 82, def: 104, spd: 34 }, ability: 'hardshell', learn: [[18, 'reefspikes'], [20, 'rockslide'], [21, 'counterscale'], [22, 'selfdestruct']], desc: '背上扛著整座伺服器機櫃，是電子海域的移動要塞。' },
  { id: 'neonray', name: '霓虹鰩', family: 'neonray', stage: 2, rarity: 'A', category: '魚類', elems: ['elec', 'water'], sprite: 'neonray', pal: 'water',
    base: { hp: 62, atk: 66, def: 58, spd: 82 }, ability: 'static', learn: [[1, 'zap'], [1, 'aquajet'], [16, 'flash'], [18, 'conduct']], evolve: [{ to: 'plasmaray', level: 20 }], desc: '身體邊緣是霓虹燈管，在黑暗的資料海裡特別顯眼。' },
  { id: 'plasmaray', name: '電漿魟', family: 'neonray', stage: 3, rarity: 'A', category: '魚類', elems: ['elec', 'water'], sprite: 'plasmaray', pal: 'water',
    base: { hp: 76, atk: 92, def: 70, spd: 96 }, ability: 'static', learn: [[20, 'thunderstorm'], [21, 'thunder'], [22, 'energydrain']], desc: '半透明的身體裡流著電漿，滑過的地方會留下電光。' },
  { id: 'dronegull', name: '巡檢鷗機', family: 'dronegull', stage: 2, rarity: 'B', category: '機械', elems: ['fly', 'data'], sprite: 'dronegull', pal: 'water',
    base: { hp: 56, atk: 70, def: 56, spd: 88 }, ability: 'firststrike', learn: [[1, 'peck'], [1, 'bitshot'], [16, 'scanlock'], [18, 'divebomb'], [21, 'hurricane'], [15, 'aircutter']], desc: '巡邏電子海域的機械海鷗，紅色鏡頭會鎖定入侵者。' },
  { id: 'virus_jelly', name: '病毒水母', family: 'virus_jelly', stage: 2, rarity: 'A', category: '水母', elems: ['data', 'dark'], sprite: 'virus_jelly', pal: 'water',
    base: { hp: 70, atk: 72, def: 64, spd: 62 }, ability: 'stinger', learn: [[1, 'virus'], [1, 'darkbite'], [16, 'glitchwave'], [18, 'crash'], [21, 'opportunist']], desc: '觸手是一串串亂碼，被碰到的資料都會壞掉。' },
  { id: 'cipher_whale', name: '密鑰鯨', family: 'cipher_whale', stage: 3, rarity: 'S', category: '巨獸', elems: ['data', 'water'], sprite: 'cipher_whale', pal: 'water',
    base: { hp: 96, atk: 84, def: 86, spd: 60 }, ability: 'waterbarrier', learn: [[1, 'bitshot'], [1, 'tidewave'], [1, 'scanlock'], [1, 'datagrid'], [21, 'datastorm']], desc: '身上刻滿發光的密碼，據說背上的鑰匙能打開資料海的最深處。' },
  { id: 'zero_dragon', name: '零式電龍', family: 'zero_dragon', stage: 3, rarity: 'SSR', category: '龍', elems: ['data', 'elec'], sprite: 'zero_dragon', pal: 'water',
    base: { hp: 90, atk: 104, def: 80, spd: 100 }, ability: 'dragonpresence', extra: ['static'], learn: [[1, 'datastorm'], [1, 'stormfang'], [1, 'scanlock'], [1, 'datagrid'], [16, 'spark_bank'], [22, 'thunderstorm']], desc: '傳說中第一個誕生在資料海裡的生命。身體一半是實體、一半是發光的線框。' },
  { id: 'mainframe_leviathan', name: '主機海皇', family: 'mainframe_leviathan', stage: 3, rarity: 'SSR', bossRarity: 'A', category: '龍', elems: ['data', 'elec'], sprite: 'mainframe_leviathan', scale: 0.8, pal: 'water',
    base: { hp: 100, atk: 82, def: 84, spd: 56 }, ability: 'colossal', learn: [[1, 'thunder'], [1, 'bitshot'], [1, 'datastorm'], [1, 'reboot'], [1, 'datagrid']], desc: '電子海域的霸主。胸口的核心處理器是整片資料海的心臟。' },
  // ── 第三片海域：深淵 ──
  { id: 'lanternlarva', name: '燈籠幼魚', family: 'lanternlarva', stage: 1, rarity: 'N', category: '魚類', elems: ['dark', 'water'], sprite: 'lanternlarva', pal: 'water',
    base: { hp: 50, atk: 50, def: 46, spd: 56 }, ability: 'lure', learn: [[1, 'darkbite'], [1, 'watergun'], [11, 'flash'], [15, 'inkshot']], evolve: [{ to: 'abyss_lantern', level: 17 }], desc: '頭頂掛著小燈籠的深海小魚，用光吸引獵物靠近。' },
  { id: 'abyss_lantern', name: '深淵燈鮟', family: 'lanternlarva', stage: 2, rarity: 'N', category: '魚類', elems: ['dark', 'water'], sprite: 'abyss_lantern', pal: 'water',
    base: { hp: 70, atk: 82, def: 62, spd: 64 }, ability: 'lure', learn: [[17, 'abyssmaw'], [18, 'conduct'], [20, 'shadowsneak']], desc: '燈籠的光讓獵物動彈不得，接著就是滿嘴的尖牙。' },
  { id: 'abyss_wisp', name: '淵火靈', family: 'abyss_wisp', stage: 1, rarity: 'N', category: '抽象', elems: ['dark', 'ice'], sprite: 'abyss_wisp', pal: 'water',
    base: { hp: 48, atk: 56, def: 48, spd: 72 }, ability: 'firststrike', learn: [[1, 'darkbite'], [1, 'icepebble'], [14, 'iceshard'], [17, 'frostcrack'], [7, 'icewall']], desc: '在深海漂浮的冷白色鬼火，摸起來冰冰涼涼的。' },
  { id: 'bonecrab', name: '骸骨寄居蟹', family: 'bonecrab', stage: 2, rarity: 'B', category: '骷髏', elems: ['dark', 'rock'], sprite: 'bonecrab', pal: 'water',
    base: { hp: 70, atk: 76, def: 92, spd: 34 }, ability: 'undying', learn: [[1, 'darkbite'], [1, 'pebble'], [16, 'bonerend'], [18, 'rockslide'], [21, 'reefspikes']], desc: '用巨大魚頭骨當殼的寄居蟹，眼窩裡發著微弱的綠光。' },
  { id: 'gulper', name: '吞噬幼鰻', family: 'gulper', stage: 1, rarity: 'B', category: '海怪', elems: ['dark', 'water'], sprite: 'gulper', pal: 'water',
    base: { hp: 56, atk: 64, def: 44, spd: 60 }, ability: 'swiftswim', learn: [[1, 'darkbite'], [1, 'watergun'], [15, 'soulsip']], evolve: [{ to: 'maw_eel', level: 18 }], desc: '嘴巴大得不成比例，什麼都想吞下去。' },
  { id: 'maw_eel', name: '巨口鰻', family: 'gulper', stage: 3, rarity: 'B', category: '海怪', elems: ['dark', 'water'], sprite: 'maw_eel', pal: 'water',
    base: { hp: 82, atk: 102, def: 66, spd: 70 }, ability: 'swiftswim', extra: ['breachRush'], learn: [[18, 'abyssmaw'], [19, 'pursue'], [20, 'bloodtide'], [21, 'sharkrend'], [22, 'recklessram']], desc: '張開的大嘴佔了半個身體，嘴裡一圈圈的牙會發光。' },
  { id: 'pressure_shell', name: '深壓貝', family: 'pressure_shell', stage: 2, rarity: 'A', category: '礦物', elems: ['rock', 'water'], sprite: 'pressure_shell', pal: 'water',
    base: { hp: 72, atk: 60, def: 100, spd: 30 }, ability: 'hardshell', learn: [[1, 'pebble'], [1, 'watergun'], [16, 'harden'], [18, 'counterscale']], evolve: [{ to: 'abyss_pearl', level: 20 }], desc: '在深海高壓下長成的貝，外殼一層層像岩石。' },
  { id: 'abyss_pearl', name: '淵珠母', family: 'pressure_shell', stage: 3, rarity: 'A', category: '礦物', elems: ['rock', 'water'], sprite: 'abyss_pearl', pal: 'water',
    base: { hp: 90, atk: 78, def: 112, spd: 34 }, ability: 'waterbarrier', learn: [[20, 'bubbleguard'], [21, 'rockslide'], [22, 'purify'], [23, 'whalecry']], desc: '殼裡托著一顆發出冷光的黑珍珠，據說能照亮整片深淵。' },
  { id: 'ghost_squid', name: '幽光烏賊', family: 'ghost_squid', stage: 2, rarity: 'A', category: '海怪', elems: ['dark', 'elec'], sprite: 'ghost_squid', pal: 'water',
    base: { hp: 66, atk: 78, def: 62, spd: 82 }, ability: 'static', learn: [[1, 'inkshot'], [1, 'zap'], [16, 'energydrain'], [18, 'conduct'], [21, 'opportunist']], desc: '半透明的烏賊，身上的光斑會像霓虹一樣流動。' },
  { id: 'drowned_bell', name: '沉鐘靈', family: 'drowned_bell', stage: 2, rarity: 'S', category: '抽象', elems: ['dark', 'ice'], sprite: 'drowned_bell', pal: 'water',
    base: { hp: 84, atk: 78, def: 96, spd: 44 }, ability: 'sturdy', learn: [[1, 'darkbite'], [1, 'frostfang'], [1, 'seafog'], [18, 'frostcrack'], [21, 'abyssmaw'], [15, 'icewall']], desc: '沉在海底的古老銅鐘化成的靈。鐘響的時候，整片海都會結霜。' },
  { id: 'abyss_eye', name: '淵瞳神', family: 'abyss_eye', stage: 3, rarity: 'SSR', category: '神獸', elems: ['dark', 'water'], sprite: 'abyss_eye', pal: 'water',
    base: { hp: 96, atk: 102, def: 88, spd: 86 }, ability: 'waterbarrier', extra: ['dragonpresence'], learn: [[1, 'abyssmaw'], [1, 'seagodbreath'], [1, 'seafog'], [1, 'inkshot'], [22, 'abyssveil']], desc: '深淵的守望者。巨大的眼睛看得見海裡所有的祕密。' },
  { id: 'nether_whale', name: '冥海巨鯨', family: 'nether_whale', stage: 3, rarity: 'SSR', bossRarity: 'A', category: '巨獸', elems: ['dark', 'water'], sprite: 'nether_whale', scale: 0.8, pal: 'water',
    base: { hp: 125, atk: 90, def: 80, spd: 48 }, ability: 'colossal', learn: [[1, 'darkbite'], [1, 'soulsip'], [1, 'tidewave'], [1, 'engulf'], [1, 'abyssveil']], desc: '深淵的霸主。全身佈滿傷痕的遠古巨鯨，張開嘴就是一片星空。' },
  // ── 環境形態：在特定區域進化才會出現（沿用原本的圖換色） ──
  { id: 'ghost_jelly', name: '幽靈水母', family: 'jelly', stage: 2, rarity: 'B', category: '水母', elems: ['water', 'dark'], sprite: 'ghost_jelly', pal: 'jelly', regional: true,
    base: { hp: 68, atk: 62, def: 60, spd: 64 }, ability: 'stinger', learn: [[10, 'inkshot'], [11, 'energydrain'], [12, 'bonecurse']], desc: '在無稽區進化的漂流水母。半透明的身體會在黑暗中忽隱忽現。' },
  { id: 'crystal_starrock', name: '晶核星岩', family: 'starsand', stage: 2, rarity: 'B', category: '礦物', elems: ['rock', 'data'], sprite: 'crystal_starrock', pal: 'crystal', regional: true,
    base: { hp: 62, atk: 74, def: 84, spd: 48 }, ability: 'sturdy', learn: [[10, 'rockslide'], [12, 'scanlock'], [14, 'crash']], desc: '在域核區域進化的星砂仔。晶石裡流動著資料的光。' },
  { id: 'moss_crab', name: '苔甲蟹', family: 'bubcrab', stage: 3, rarity: 'B', category: '甲殼', elems: ['water', 'grass'], sprite: 'moss_crab', pal: 'crab', regional: true,
    base: { hp: 84, atk: 82, def: 92, spd: 40 }, ability: 'regen', extra: ['breaker'], learn: [[11, 'crabcannon'], [12, 'seedleech'], [14, 'sacredgrove'], [16, 'ward_pass'], [23, 'petalstorm']], desc: '在聖林域進化的泡泡蟹。殼上長滿了青苔與小花。' },
  { id: 'frost_vortex', name: '冰晶星渦', family: 'tideline', stage: 3, rarity: 'A', category: '抽象', elems: ['water', 'ice'], sprite: 'frost_vortex', pal: 'water', regional: true,
    base: { hp: 90, atk: 88, def: 90, spd: 78 }, ability: 'oceanpower', learn: [[14, 'counterflow'], [14, 'frostcrack'], [15, 'auroraveil'], [16, 'icebeam'], [23, 'blizzard']], desc: '在冰封峽灣進化的潮汐胞體。星渦凍結成一片片冰晶。' },
  { id: 'magma_vortex', name: '熔渦星核', family: 'tideline', stage: 3, rarity: 'A', category: '抽象', elems: ['fire', 'dark'], sprite: 'magma_vortex', pal: 'water', regional: true,
    base: { hp: 86, atk: 98, def: 80, spd: 82 }, ability: 'blazing', learn: [[14, 'lavaflow'], [14, 'soulsip'], [15, 'lavafloor'], [16, 'eruption']], desc: '在熔岩裂谷進化的潮汐胞體。星空被熔岩染成了火紅色。' },
  { id: 'frost_snail', name: '霜岩蝸', family: 'lavasnail', stage: 2, rarity: 'N', category: '礦物', elems: ['ice', 'rock'], sprite: 'frost_snail', pal: 'magma', regional: true,
    base: { hp: 74, atk: 66, def: 94, spd: 36 }, ability: 'sturdy', learn: [[15, 'rockslide'], [16, 'reefspikes'], [17, 'icebeam'], [15, 'icewall']], desc: '在冰封峽灣進化的火山蝸。殼上的火山結冰了，噴出的是雪。' },
];

// 第二波進化：補上原本不會進化的角色的下一個形態
for (const e of EVO2) {
  const p = F.find((f) => f.id === e.from);
  if (!p || F.some((f) => f.id === e.id)) continue;
  const up = (v: number) => Math.round(v * e.mult);
  (p.evolve ??= []).push({ to: e.id, level: e.level });
  F.push({
    id: e.id, name: e.name, family: p.family, stage: e.stage, rarity: p.rarity, category: p.category, elems: e.elems ?? p.elems,
    sprite: e.id, pal: p.pal, scale: p.scale, // 正式美術已完成（舊的暫代：沿用前一階的圖＋換色放大）
    base: { hp: up(p.base.hp), atk: up(p.base.atk), def: up(p.base.def), spd: up(p.base.spd) }, ability: p.ability, extra: p.extra,
    learn: e.learn, desc: e.desc,
  });
}
// 第三波：44 條區域專屬的新進化線
for (const f of NEW44) if (!F.some((x) => x.id === f.id)) F.push(f);
// 隱藏海域限定，沿用存檔代號與已學會的招式。
F.push(
  {id: 'verdigris_bell',name: '銅潮鳴鐘',family: 'verdigris_bell',stage: 3,rarity: 'SSR',category: '甲殼',elems: ['dark','ice'],sprite: 'verdigris_bell',pal: 'water',
    base: {hp: 97,atk: 90,def: 114,spd: 57},ability: 'bellEcho',
    learn: [[1, 'bell_hit'], [1, 'bell_mute'], [1, 'bell_wall'], [1, 'bell_repeat']],
    desc: '城裡最後一聲鐘響過後，守門蟹把鐘背了起來。至今每逢漲潮，牠仍會敲鐘。',regional: true},
  {id: 'dawn_whale',name: '朝霞雲鯨',family: 'dawn_whale',stage: 3,rarity: 'SSR',category: '神獸',elems: ['ice','fly'],sprite: 'dawn_whale',pal: 'aurora',
    base: {hp: 110,atk: 92,def: 92,spd: 88},ability: 'skyCruise',
    learn: [[1, 'cloud_wing'], [1, 'cloud_dew'], [1, 'cloud_reverse'], [1, 'cloud_dive']],
    desc: '牠用翼鰭托起清晨的第一束光。迷航的水手會循著牠留下的雲路返家。',regional: true},
  {id: 'jade_eel',name: '青磷骨鰻',family: 'jade_eel',stage: 3,rarity: 'SSR',category: '骷髏',elems: ['fire','dark'],sprite: 'jade_eel',pal: 'cinder',
    base: {hp: 80,atk: 102,def: 74,spd: 82},ability: 'boneRise',
    learn: [[1, 'bone_bite'], [1, 'bone_drain'], [1, 'bone_bind'], [1, 'bone_offer']],
    desc: '每一節脊骨都藏著一點青火。牠游過墓場時，沉睡的巨獸會在夢中翻身。',regional: true},
  {id: 'red_pupil',name: '緋瞳夜神',family: 'red_pupil',stage: 3,rarity: 'SSR',category: '神獸',elems: ['dark','water'],sprite: 'red_pupil',pal: 'water',
    base: {hp: 96,atk: 102,def: 92,spd: 92},ability: 'abyssGaze',
    learn: [[1, 'gaze_ray'], [1, 'gaze_drain'], [1, 'gaze_fear'], [1, 'gaze_peek']],
    desc: '雙眼只看得見海面，胸口的緋瞳卻能看見每一艘沉船最後的夜晚。',regional: true},
  {id: 'hour_dragon',name: '流金時龍',family: 'hour_dragon',stage: 3,rarity: 'SSR',category: '龍',elems: ['data','elec'],sprite: 'hour_dragon',pal: 'water',
    base: {hp: 90,atk: 104,def: 84,spd: 106},ability: 'timeCore',
    learn: [[1, 'time_cut'], [1, 'time_back'], [1, 'time_stop'], [1, 'time_future']],
    desc: '背上的時盤每天倒轉一次。那一瞬間，牠能拾回昨天遺落的東西。',regional: true},
);
F.push(...gelForms, ancestor);
export const FORMS: Record<string, Form> = Object.fromEntries(F.map((f) => [f.id, f]));
export const STARTERS = ['water1', 'fire1', 'grass1'];

// 淺灘出現的野生生物（以家族的第一個形態表示）
// 每個角色只屬於一個區域（不跨區共用）；還不夠的稀有度等新角色補上
export const ICE_POOL = ['bing1', 'iceshrimp', 'snow_crystal_spirit', 'snowgull', 'frost_wing_core', 'ice_ink_beast', 'icegolem', 'walrus', 'aurorawhale', 'frost_crystal_fawn', ...NEW44_POOLS.ice];
export const LAVA_POOL = ['yan1', 'lava_bubble', 'fire_rock_bug', 'lavasnail', 'magmaeel', 'magma_core_rock', 'obsidiancrab', 'cinderbone', 'magmacore', 'ember_chick', ...NEW44_POOLS.lava];
export const FOREST_POOL = ['ya1', 'sprout_orb', 'grass1', 'mushroom_sprite', 'coral', ...NEW44_POOLS.forest];
export const VOID_POOL = ['huan1', 'shadow_soul_flame', 'rune_wraith', 'vine_trace_spirit', 'bonebream', 'phantom_cub', 'chaos_zygote', ...NEW44_POOLS.void];
export const CORE_POOL = ['hu1', 'cubelet', 'orbit_construct', 'polyhedral_sentinel', 'cube_coreling', 'domain_coreling', ...NEW44_POOLS.core];
export const CYBER_POOL = ['xin1', 'pixfish', 'zaploach', 'cablesnake', 'routercrab', 'dronegull', 'neonray', 'virus_jelly', 'cipher_whale', 'zero_dragon', 'thunderfang', ...NEW44_POOLS.cyber];
export const ABYSS_POOL = ['you1', 'lanternlarva', 'abyss_wisp', 'bonecrab', 'gulper', 'pressure_shell', 'ghost_squid', 'drowned_bell', 'angler', 'abyss_eye', ...NEW44_POOLS.abyss];
export const ZONE1_POOL = ['mi1', 'bubcrab', 'starsand', 'jelly1', 'gull1', 'tide_cell', 'thunder_wyrmling', 'dragon', 'chubby1', ...NEW44_POOLS.shallows];
export const ZONE1_BOSS = 'whale';
