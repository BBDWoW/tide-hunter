// 大招：只有 S、SSR 的完全體與霸主／守護者有。能量條（0–100）集滿才能施放，同一趟冒險中保留。
// 企劃：企劃/完全體大招清單.md。這裡只放已經做好效果的大招，還沒做好的角色暫時沒有能量條。
import { gelSpecial } from './gels';
import { ELEM } from './types';
import { SKILLS, type Skill, type StatKey, type StatusId } from './skills';
import { GODHAND_COMPANION } from './godhand';
import { MOXU_BASE, MOXU_ASCENDED, MOXU_ASCENDED_ULT, MOXU_DAYBREAK } from './moxu';
import type { Elem } from './types';

/** 大招專屬效果（一般技能的 fx 也可以一起用） */
export interface UltFx {
  perHit?: boolean; // 異常、能力下降每一擊各判定一次
  powerRange?: [number, number]; // 威力在這個範圍隨機
  hpAtk?: number; // 用自己最大 HP × 這個倍率代替攻擊計算
  crit?: boolean; // 必定暴擊
  sure?: boolean; // 必定命中、無法閃避
  status2?: StatusId; // 同時讓對手陷入第二種異常
  stats?: { key: StatKey; delta: number; self: boolean }[];
  allDown?: number; // 對手攻擊、防禦、速度各降低
  stun?: boolean; // 對手下一回合無法行動
  selfStun?: boolean; // 自己下一回合無法行動
  vsShield?: number; // 對手有護盾時威力倍率（並無視護盾）
  stealBuffs?: boolean; // 偷走對手所有能力提升
  stealShield?: boolean; // 把對手的護盾搶過來
  teamShield?: number; // 我方全隊護盾（最大 HP 的比例）
  teamHeal?: number; // 我方全隊回復（最大 HP 的比例）
  teamCleanse?: boolean; // 我方全隊治好異常
  nextFirst?: boolean; // 下一回合必定先出手
  trueSight?: number; // 接下來幾回合：必定命中、必定暴擊、對手無法閃避或格擋
  superVs?: Elem[]; // 對這些屬性必定效果絕佳
  forceEff?: number; // 無視屬性相剋，一律用這個倍率
  critUp?: { add: number; turns: number }; // 之後幾回合暴擊率提升
  autoElem?: boolean; // 自動變成對手最怕的屬性
  omenBurst?: boolean; // 三卜鎮潮消耗全部刻印
  omenDef?: number; // 每道刻紋讓自己防禦 +這個比例（本場）
  evade?: number; // 接下來幾次受到的攻擊必定閃避
  paraChain?: boolean; // 這一擊成功讓對手麻痺的話，再追擊一次並讓對手速度 −1
  rainbow?: number; // 每一擊隨機一種屬性，打中弱點時再 ×這個倍率
  zone?: { id: ZoneId; turns: number }; // 展開大招專屬的領域（屬於施放的一方）
  seed?: boolean; // 寄生：對手每回合流失 1/8 HP，我方出場的夥伴回復同樣的量
  mirror?: boolean; // 鏡像：對手下一次攻擊打回自己
  hpUp?: number; // 本場最大 HP 提高
  aura?: { turns: number; reflect: number }; // 之後幾回合，直接攻擊我的對手會灼傷並受到反傷
  seal?: number; // 隨機封鎖對手一個技能幾回合
  rebirth?: boolean; // 本場第一次倒下時滿血復活，並無敵 1 回合
  rewind?: { turns: number; back: number }; // 我方全隊 HP 倒回幾回合前（倒下的也復活），對手受到回復總量 × back 的傷害
  nullAbility?: boolean; // 對手特性改成「無」（本場）
  blowAway?: number; // 打飛：對手強制換成後排夥伴，再用這個威力追擊一次
}

/** 大招專屬領域：跟一般場地分開，可以同時存在 */
export type ZoneId = 'magma' | 'starry' | 'sanctum' | 'superaurora' | 'skySea' | 'verdant' | 'resonance';
export const ZONES_INFO: Record<ZoneId, { name: string; desc: string; color: string }> = {
  resonance: { name: '共振電場', desc: '弧天樞的電荷滿 2 層就會放電，對手每回合少回復 1 點能量。', color: '#ffd84a' },
  verdant: { name: '萬物復甦', desc: '芽芙蘿每回合額外回復最大生命的 8%，治療效果提高 30%，生命精華上限提高到 80%。後備夥伴每回合回復 5%。', color: '#7be36a' },
  skySea: { name: '天空之海', desc: '我方冰、飛威力 ×1.5，免疫降速，全隊每回合回復 5%。', color: '#ffbcac' },
  superaurora: { name: '超極光', desc: '施放方的冰、飛屬性攻擊威力 ×1.5；施放方出場中的夥伴每回合回復最大 HP 10%，並增加最大 HP 10% 的護盾。', color: '#8ff0e0' },
  magma: { name: '熔岩地面', desc: '施放方的火屬性攻擊威力 ×1.3；對手每回合受到最大 HP 5% 的傷害。', color: '#ff5a1f' },
  starry: { name: '星空領域', desc: '每回合隨機發生一件事：對手的攻擊無效、對手能力下降、暗屬性流星連擊、施放方能力提升。每回合有 0.5% 讓對手直接倒下（之後領域消失）。', color: '#6a4cff' },
  sanctum: { name: '聖林庇護', desc: '施放方的夥伴不會倒下（仍會扣血，最少留 1 HP）。', color: '#5fd86a' },
};
export interface Ult extends Skill { ux: UltFx; color: string }

const u = (form: string, name: string, elem: Elem | null, power: number, desc: string, ux: UltFx, color: string, fx: Skill['fx'] = {}, anim: Skill['anim'] = 'beam'): [string, Ult] =>
  [form, { id: `ult_${form}`, name, elem, power, cost: 0, acc: 100, desc, fx, anim, ux, color }];

export const ULTS: Record<string, Ult> = Object.fromEntries([
  u('origin','世界尚未誕生之前',null,250,'甦醒後威力 350，每枚印記增加 30。清除普通護盾，無視一半防禦，對手全能力下降兩階。本場生命上限降低原始值的 10%。',{},'#ffe595'),
  ...Array.from(gelSpecial, ([form, id]): [string, Ult] => {
    const move = SKILLS[id];
    return [form, { ...move, ux: {}, color: ELEM[move.elem!].color }];
  }),
  u('pusen', '世界樹病毒・錯亂源種', 'data', 165, '必中，對敵人造成傷害並使其錯亂 3 回合。錯亂期間，敵人無法回血，每次攻擊有 50% 機率打中自己（大招反噬傷害減半）。異常免疫可抵擋錯亂。', {}, '#72ffbf'),
  u('soul_taker', '取魂', 'dark', 0, '10% 機率使對手即死，奪取四項能力至戰鬥結束。', {}, '#f32c56'),
  [GODHAND_COMPANION, { ...SKILLS.gh_pull, ux: {}, color: '#ffe4a0' }],
  // 隱藏海域
  u('verdigris_bell', '古城・千鐘凍潮', 'ice', 170, '消耗鐘鳴，每層威力 +20%，滿五層冰凍對手。', {}, '#50ebc9'),
  u('dawn_whale', '曙光・雲海初鳴', 'ice', 200, '天空之海持續 5 回合，我方冰、飛威力 ×1.5，免疫降速，每回合全隊回復 5%。施放時若有 3 層雲氣，全隊存活夥伴各獲得最大生命 20% 的護盾。', { zone: { id: 'skySea', turns: 5 } }, '#ff9fbd'),
  u('jade_eel', '骨燈・青火葬海', 'fire', 170, '生命越低威力越高，最多加倍，重生後再 ×1.5。', {}, '#38ffab'),
  u('red_pupil', '緋夜・第三隻眼', 'dark', 200, '消耗凝視，每層無視 25% 防禦，三層必定暴擊。', {}, '#ff395d'),
  u('hour_dragon', '時裂・歸零之刻', 'data', 180, '消耗碎片，每枚威力 +10%，滿五枚追加一次普攻。', {}, '#ffca46'),
  // 碧藍淺灘
  u('sky_thunder_dragon', '千雷穿雲', 'elec', 68, '落雷連打 3 次，每次 20% 使對手麻痺。', { perHit: true }, '#ffe14a', { multi: [3, 3], status: { id: 'para', chance: 0.2 } }),
  u('coral_lancer_2', '珊瑚千槍', 'water', 43, '連刺 5 次，每次 20% 降低對手防禦。', { perHit: true }, '#58c8ff', { multi: [5, 5], stat: { key: 'def', delta: -1, self: false, chance: 0.2 } }, 'hit'),
  u('dragon', '滄海龍息', 'water', 200, '威力在 50～500 之間隨機，對手暈眩 1 回合。', { powerRange: [50, 500], stun: true }, '#3fb0ff'),
  u('chubby2', '巨肥震世', 'rock', 200, '以最大 HP 計算傷害，越胖越痛；對手速度、防禦各 −1。', { hpAtk: 0.8, stats: [{ key: 'spd', delta: -1, self: false }, { key: 'def', delta: -1, self: false }] }, '#c9a26a', {}, 'hit'),
  // 冰封峽灣
  u('walrus', '冰牙鑿海', 'ice', 170, '必定暴擊，對冰凍中的對手威力 ×2。', { crit: true }, '#bfefff', { chain: { id: 'freeze', mult: 2 } }, 'hit'),
  u('avalanche_rhino_2', '冰錐突破', 'ice', 170, '對手有護盾時無視護盾、威力 ×1.5；對手防禦 −1。', { vsShield: 1.5 }, '#d6f4ff', { stat: { key: 'def', delta: -1, self: false } }, 'hit'),
  u('aurorawhale', '極光天幕', 'ice', 200, '展開「超極光」5 回合：我方冰、飛技能威力 ×1.5，每回合回復 10% HP 並增加 10% 護盾。', { zone: { id: 'superaurora', turns: 5 } }, '#8ff0e0'),
  u('frost_qilin', '麒麟霜蹄', 'ice', 200, '必定冰凍對手，自己攻擊 +1。', {}, '#a8e6ff', { status: { id: 'freeze', chance: 1 }, stat: { key: 'atk', delta: 1, self: true } }, 'hit'),
  // 熔岩裂谷
  u('cinderbone', '焦骨纏繞', 'fire', 170, '對手同時灼傷與流血。', { status2: 'bleed' }, '#ff7a3a', { status: { id: 'burn', chance: 1 } }),
  u('forgeclaw_2', '熔爐鍛甲', 'fire', 170, '攻擊後自己防禦 +2，獲得 30% 護盾。', {}, '#ff9a3a', { stat: { key: 'def', delta: 2, self: true }, shield: 0.3 }, 'hit'),
  // 電子海域
  u('cipher_whale', '深海解碼', 'water', 170, '偷走對手所有能力提升給自己。', { stealBuffs: true }, '#3ad8ff', {}, 'splash'),
  u('firewall_warden_2', '防火牆全開', 'rock', 170, '攻擊後我方全隊展開 30% 護盾。', { teamShield: 0.3 }, '#ffb84a', {}, 'hit'),
  u('thunderfang', '萬雷踏浪', 'elec', 200, '50% 使對手麻痺；成功麻痺的話再追擊一次，並讓對手速度 −1。', { paraChain: true }, '#fff06a', { status: { id: 'para', chance: 0.5 } }),
  u('zero_dragon', '零式超載', 'data', 350, '威力 350，自己下一回合無法行動。', { selfStun: true }, '#4af0ff'),
  // 深淵
  u('angler', '深海誘光', 'elec', 170, '對手麻痺，下一回合我方必定先出手。', { nextFirst: true }, '#9ff8ff', { status: { id: 'para', chance: 1 } }),
  u('drowned_bell_lord', '第一百聲鐘鳴', 'ice', 170, '對手冰凍，攻擊、防禦、速度各 −1。', { allDown: 1 }, '#9bb8ff', { status: { id: 'freeze', chance: 1 } }, 'splash'),
  u('abyss_eye', '全知之瞳', 'dark', 200, '接下來 5 回合，對手無法閃避或格擋，我方攻擊必定命中並暴擊。', { trueSight: 5 }, '#b07aff'),
  u('lightless_wyrm_2', '永夜龍王吞', 'dark', 200, '對手致盲，自己攻擊 +3、速度 +2。', { stats: [{ key: 'atk', delta: 3, self: true }, { key: 'spd', delta: 2, self: true }] }, '#7a5cff', { status: { id: 'blind', chance: 1 } }, 'hit'),
  // 聖林域
  u('petalwing_2', '蝶后花冠舞', 'fly', 170, '對手中毒；接下來 2 次受到的攻擊必定閃避。', { evade: 2 }, '#ff9ed8', { status: { id: 'poison', chance: 1 } }, 'splash'),
  u('worldtree_2', '世界樹之息', 'grass', 200, '攻擊，並讓我方全隊回復 50% HP、治好異常。', { teamHeal: 0.5, teamCleanse: true }, '#8cff7a', {}, 'splash'),
  u('sunpetal_2', '日冕綻放', 'fire', 200, '對草、冰屬性必定效果絕佳；之後 3 回合暴擊率 +15%。', { superVs: ['grass', 'ice'], critUp: { add: 0.15, turns: 3 } }, '#ffd24a'),
  // 無稽區
  u('chaos_eye_realm', '現實崩解', 'dark', 200, '對手攻擊、防禦、速度各 −1，並陷入資料錯亂。', { allDown: 1 }, '#d65cff', { status: { id: 'glitch', chance: 1 } }),
  // 域核區域
  u('prismbird_2', '七色稜光', null, 170, '攻擊屬性自動變成對手最怕的屬性。', { autoElem: true }, '#ffffff'),
  u('cubegalaxy_2', '立方星系', 'elec', 40, '8 顆小星連擊，每顆隨機一種屬性，打中弱點的會爆開（再 ×1.5）。', { rainbow: 1.5 }, '#7ae8ff', { multi: [8, 8] }, 'splash'),
  // 特殊
  u('oracle', '三卜鎮潮', 'spirit', 200, '消耗全部刻印，每印本場防禦 +10%。一印威力 +10%，二印再 +10% 並降敵速 1 階，三印總威力翻倍，命中後扣最大生命一半，至少留 1 HP。', { omenBurst: true, omenDef: 0.1 }, '#9fe8d0', {}, 'splash'),
  // 守護者
  u('void_star_dragon', '虛空星墜', 'dark', 200, '威力 100～350 隨機，無視屬性相剋一律效果絕佳，對手致盲 3 回合。', { powerRange: [100, 350], forceEff: 2, sure: true }, '#a86cff', { status: { id: 'blind', chance: 1 } }),
  u('magmacore', '裂谷心核爆', 'fire', 200, '自己受 20% 反傷；展開「熔岩地面」5 回合：對手每回合扣最大 HP 5%，我方火屬性威力 ×1.3。', { zone: { id: 'magma', turns: 5 } }, '#ff6a2a', { recoil: 0.2 }),
  u('mycobear_2', '孢子山林', 'grass', 170, '寄生對手：每回合吸取最大 HP 1/8；自己防禦 +1。', { seed: true }, '#9be05a', { stat: { key: 'def', delta: 1, self: true } }, 'splash'),
  u('shardfox_2', '鏡像反射', 'dark', 170, '攻擊；對手下一次攻擊會被反射回去，打到自己。', { mirror: true }, '#c9b8ff'),
  // 霸主
  u('frostking', '萬年冰冠', 'ice', 200, '必定冰凍，自己獲得 30% 護盾，本場最大 HP +10%。', { hpUp: 0.1 }, '#bfefff', { status: { id: 'freeze', chance: 1 }, shield: 0.3 }),
  u('lavadragon', '龍王熔鱗', 'fire', 200, '接下來 3 回合，直接攻擊自己的對手會灼傷，並受到 40% 反傷。', { aura: { turns: 3, reflect: 0.4 } }, '#ff7a2a'),
  u('mainframe_leviathan', '主機全域掃描', 'data', 200, '必定暴擊，對手資料錯亂，並隨機封鎖對手一個技能 3 回合。', { crit: true, sure: true, seal: 3 }, '#4af0ff', { status: { id: 'glitch', chance: 1 } }),
  u('nether_whale', '冥海星空', 'dark', 200, '展開「星空領域」5 回合，每回合隨機發生一件事；每回合 0.5% 讓對手直接倒下。', { zone: { id: 'starry', turns: 5 } }, '#7a5cff', {}, 'splash'),
  u('vine_antler_deer', '萬藤綻放', 'grass', 200, '展開「聖林」場地 5 回合；期間我方夥伴不會倒下（仍會扣血）。', { zone: { id: 'sanctum', turns: 5 } }, '#6fe07a', { field: { id: 'grove', turns: 5 } }, 'splash'),
  u('cinder_phoenix', '浴火重生', 'fire', 200, '攻擊；本場第一次倒下時滿血復活，並無敵 1 回合。', { rebirth: true }, '#ff8a3a'),
  u('hourglass_wyrm_2', '時之逆流', 'fly', 0, '我方全隊 HP 倒回 2 回合前（只回復不扣血，這段時間倒下的也會復活）；對手受到總回復量 50% 的傷害。', { rewind: { turns: 2, back: 0.5 } }, '#ffd88a', {}, 'buff'),
  u('primal_script_2', '原初改寫', 'data', 200, '把對手的特性改成「無」（本場），並讓對手攻擊、防禦、速度各 −1。', { nullAbility: true, allDown: 1 }, '#7affd8'),
  u('whale', '鯨吐大海嘯', 'water', 150, '第一擊打飛對手（速度 −1、強制換成後排夥伴），再對換上來的對手追擊一次（威力 200、速度 −1）。', { blowAway: 200 }, '#3fa8ff', { stat: { key: 'spd', delta: -1, self: false } }, 'splash'),
  u('domain_realm_core', '邊界改寫', 'data', 250, '清除對手所有能力提升與護盾，並轉移到自己身上。', { stealBuffs: true, stealShield: true }, '#5ff0ff'),
]);

const MOXU_ULTS: Record<string, Ult> = {
  [MOXU_BASE]: { ...MOXU_DAYBREAK, desc: '召喚五海潮水，命中後使對手陷入兩種隨機異常狀態。', ux: {}, color: '#76d8ff' },
  [MOXU_ASCENDED]: { ...SKILLS[MOXU_ASCENDED_ULT], desc: '日月合一，降低對手最大 HP、攻擊、防禦及速度各 10%，本場可累加至 90%。', ux: {}, color: '#f9e1a8' },
};
export const ultOf = (form: string): Ult | undefined => ULTS[form] ?? MOXU_ULTS[form];
const BY_ID = Object.fromEntries([...Object.values(ULTS), ...Object.values(MOXU_ULTS)].map((x) => [x.id, x]));
export const ultById = (id: string): Ult | undefined => BY_ID[id];
/** 能量條規則（方案 B） */
/** enemy：敵方霸主、守護者集氣的倍率（太快的話霸主戰會變很難） */
export const ULT_GAUGE = { hitMin: 8, hitMax: 12, bonus: 5, hurtRate: 50, hurtMin: 5, max: 100, enemy: 0.5 };
