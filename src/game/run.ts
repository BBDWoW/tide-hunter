import { detectFusion, returnFusionGear } from './fusion';
import { FOG_FLEET, type JourneyStory } from './story';
import { recordSize } from './size';
import { formForLevel, placeGhost, type GhostCrew } from './ghost';
import { resetPlayed, takePlayed } from './playtime';
import { HELD, HELD_IDS, resonance, type HeldId } from '../data/held';
// 一局冒險的狀態：隊伍、道具、航程站點、存檔
import { ABYSS_POOL, CORE_POOL, CYBER_POOL, FOREST_POOL, FORMS, ICE_POOL, LAVA_POOL, VOID_POOL, ZONE1_POOL } from '../data/creatures';
import type { EggZone } from './eggs';
import { effectiveness, ELEM, RARITY_ORDER, type Elem, type Rarity } from '../data/types';
import { formOf, makeMon, makeMutant, maxHp, scaleEnemyHp, MUTANT_CHANCE, type Mon } from './creature';
import { int, makeRng, newSeed, next, weighted, type Rng } from './rng';
import type { ItemId } from './battle';
import { BOON_LIST, BOON_TIER, BOONS, type LureId } from '../data/boons';
import { ensureBasic, gainXp, MAX_LV, xpToNext } from './creature';
import { loadMeta, upLv, type Meta, type UpgradeId } from './meta';
import { weatherOf } from './weather';

export type NodeKind = 'fish' | 'elite' | 'treasure' | 'camp' | 'shop' | 'event' | 'portal' | 'boss' | 'crew';
export const NODE_INFO: Record<NodeKind, { name: string; preview: string; desc: string }> = {
  fish: { name: '釣點', preview: '尋找野生潮靈', desc: '普通的釣點，水面下有東西在游動。' },
  elite: { name: '精英釣點', preview: '較好的能力卡', desc: '強大的潮靈盤據在這裡。更難打，但戰後的能力卡更好。' },
  treasure: { name: '寶藏點', preview: '只會釣到寶箱', desc: '海面閃閃發光，這裡只會釣到寶箱。' },
  camp: { name: '營地', preview: '休息／特訓／探索', desc: '可以紮營休息的小島。' },
  shop: { name: '漂流商店', preview: '購買補給', desc: '一艘賣漁具的小船，可以用貝殼幣買東西。' },
  event: { name: '神秘事件', preview: '看看發生什麼', desc: '海面上好像發生了什麼事……' },
  portal: { name: '神秘入口', preview: '前往特殊區域', desc: '海面裂開了一道發光的縫隙，不知道通往哪裡……' },
  boss: { name: '霸主', preview: '挑戰海域霸主', desc: '這片海域的霸主就在前方。' },
  crew: { name: '馴潮船隊', preview: '獎勵多・不能捕捉', desc: '一支馴潮師船隊攔住了去路。2–3 隻夥伴輪番上陣，不能收服，但獎勵很豐厚。' },
};
export interface RouteNode { kind: NodeKind; spot: SpotKind; target?: ZoneId; risky?: boolean; ghost?: GhostCrew } // ghost：船隊點換成別的玩家的幽靈船
export const ROUTE_LEN = 10;

export type SpotKind = 'shallow' | 'reef' | 'wreck' | 'deep';
export const SPOT_INFO: Record<SpotKind, { name: string; desc: string }> = {
  shallow: { name: '淺灘', desc: '陽光照得到底的淺水，常有海鷗和小蟹。' },
  reef: { name: '珊瑚礁', desc: '五顏六色的礁岩，礦物與珊瑚生物聚集。' },
  wreck: { name: '沉船', desc: '海底躺著一艘舊船，寶箱和骷髏魚出沒。' },
  deep: { name: '深水區', desc: '看不見底的深藍，有發光的生物在游動。' },
};
// ── 海域 ──
export type ZoneId = 'shallows' | 'ice' | 'lava' | 'cyber' | 'abyss' | 'forest' | 'void' | 'core';
export type ThemeName = 'day' | 'ice' | 'lava' | 'cyber' | 'abyss' | 'forest' | 'void' | 'core';
export interface ZoneInfo {
  name: string; desc: string; theme: ThemeName; special?: boolean;
  pool: string[]; boss: string; bossLv: number; lvBase: number;
  spots: Record<SpotKind, { name: string; desc: string }>;
  bias: Record<SpotKind, Record<string, number>>;
}
export const ZONES: Record<ZoneId, ZoneInfo> = {
  shallows: {
    name: '碧藍淺灘', desc: '旅程的起點，溫暖明亮的淺海。', theme: 'day',
    pool: ZONE1_POOL, boss: 'whale', bossLv: 12, lvBase: 3, spots: SPOT_INFO,
    bias: { shallow: { gull1: 3, bubcrab: 2, starsand: 2 }, reef: { coral: 3, starsand: 3, bubcrab: 2 }, wreck: { bonebream: 4, jelly1: 2 }, deep: { angler: 3, jelly1: 3, zaploach: 2 } },
  },
  ice: {
    name: '冰封峽灣', desc: '冰與永恆的海。浮冰之間住著耐寒的潮靈，霸主是頭戴冰冠的巨型海豹。', theme: 'ice',
    pool: ICE_POOL, boss: 'frostking', bossLv: 18, lvBase: 11,
    spots: {
      shallow: { name: '浮冰區', desc: '大大小小的浮冰漂在海面上。' },
      reef: { name: '冰洞', desc: '海浪鑿出的冰洞，裡面閃著藍光。' },
      wreck: { name: '冰封沉船', desc: '被冰凍住的舊船，船艙裡好像有東西。' },
      deep: { name: '冰淵', desc: '冰層下的深淵，冷得連光都會結冰。' },
    },
    bias: { shallow: { snowgull: 3, iceshrimp: 3 }, reef: { icegolem: 3, iceshrimp: 2, starsand: 2 }, wreck: { jelly1: 3, iceshrimp: 2 }, deep: { walrus: 3, zaploach: 2 } },
  },
  lava: {
    name: '熔岩裂谷', desc: '火與海交匯的灼熱之境。海底裂縫湧出岩漿，霸主是在交界處沉睡的海龍。', theme: 'lava',
    pool: LAVA_POOL, boss: 'lavadragon', bossLv: 18, lvBase: 11,
    spots: {
      shallow: { name: '黑沙灘', desc: '火山灰堆成的黑色沙灘，沙子是溫的。' },
      reef: { name: '熔岩礁', desc: '冷卻的熔岩形成礁岩，縫隙還在發紅。' },
      wreck: { name: '焦黑沉船', desc: '被火山燒過的沉船，鬼火在船骨間飄蕩。' },
      deep: { name: '熔岩深淵', desc: '海底裂縫湧出岩漿，海水在沸騰。' },
    },
    bias: { shallow: { lavasnail: 3, bubcrab: 2 }, reef: { obsidiancrab: 3, lavasnail: 2, starsand: 2 }, wreck: { cinderbone: 3, bonebream: 3 }, deep: { magmaeel: 3, magmacore: 1 } },
  },
  // ── 第三片海域 ──
  cyber: {
    name: '電子海域', desc: '海面是發光的網格，水裡流動著資料。霸主是由主機構成的機械海龍。', theme: 'cyber',
    pool: CYBER_POOL, boss: 'mainframe_leviathan', bossLv: 25, lvBase: 17,
    spots: {
      shallow: { name: '訊號淺灘', desc: '網格海面上跳動著一格格光點。' },
      reef: { name: '電路礁', desc: '由電路板堆成的礁石，指示燈閃個不停。' },
      wreck: { name: '廢棄機房', desc: '沉在海裡的機房，伺服器還在運轉。' },
      deep: { name: '資料深流', desc: '所有資料都往這裡流，越深越亮。' },
    },
    bias: { shallow: { pixfish: 3, dronegull: 2 }, reef: { routercrab: 3, polyhedral_sentinel: 2 }, wreck: { virus_jelly: 3, cablesnake: 2 }, deep: { neonray: 3, cipher_whale: 1 } },
  },
  abyss: {
    name: '深淵', desc: '照不到光的海底，只有生物自己發出的光。霸主是全身佈滿傷痕的遠古巨鯨。', theme: 'abyss',
    pool: ABYSS_POOL, boss: 'nether_whale', bossLv: 25, lvBase: 17,
    spots: {
      shallow: { name: '海雪坡', desc: '細細的海雪不停落下，堆成白色的斜坡。' },
      reef: { name: '岩柱林', desc: '一根根黑色岩柱，縫隙裡有東西在發光。' },
      wreck: { name: '骸骨海床', desc: '巨大生物的骨頭散落一地。' },
      deep: { name: '無光海溝', desc: '連生物光都吞沒的海溝。' },
    },
    bias: { shallow: { lanternlarva: 3, abyss_wisp: 2 }, reef: { pressure_shell: 3, bonecrab: 2 }, wreck: { bonecrab: 3, bonebream: 2 }, deep: { gulper: 3, ghost_squid: 2, drowned_bell: 1 } },
  },
  // ── 特殊區域：航行途中有機率出現入口 ──
  forest: {
    name: '聖林域', desc: '海中央長出一整片古老的森林，草木的潮靈在這裡生活。守護者是藤角鹿。', theme: 'forest', special: true,
    pool: FOREST_POOL, boss: 'vine_antler_deer', bossLv: 0, lvBase: 0,
    spots: {
      shallow: { name: '林間淺溪', desc: '清澈的溪水流過樹根。' },
      reef: { name: '苔石灘', desc: '長滿青苔的石頭，踩上去軟軟的。' },
      wreck: { name: '古木殘骸', desc: '倒下的巨木泡在水裡，裡面住著小生物。' },
      deep: { name: '聖泉', desc: '森林中央的泉水，深不見底。' },
    },
    bias: { shallow: { sprout_orb: 3 }, reef: { mushroom_sprite: 3 }, wreck: { mushroom_sprite: 2, coral: 2 }, deep: { frost_crystal_fawn: 2 } },
  },
  void: {
    name: '無稽區', desc: '一切都說不通的地方。影子會自己走動，符文浮在半空中。守護者是虛無星龍。', theme: 'void', special: true,
    pool: VOID_POOL, boss: 'void_star_dragon', bossLv: 0, lvBase: 0,
    spots: {
      shallow: { name: '倒影水面', desc: '水面映出的不是天空，而是另一片海。' },
      reef: { name: '浮空碎石', desc: '石頭飄在半空中，下面是看不見底的黑。' },
      wreck: { name: '幽靈船', desc: '一艘半透明的船，時隱時現。' },
      deep: { name: '虛無之淵', desc: '什麼都沒有的深淵，只有一雙雙眼睛。' },
    },
    bias: { shallow: { shadow_soul_flame: 3 }, reef: { rune_wraith: 3 }, wreck: { bonebream: 3, vine_trace_spirit: 2 }, deep: { phantom_cub: 2, cinderbone: 2 } },
  },
  core: {
    name: '域核區域', desc: '由光與資料構成的奇異海域，方塊和圓環在空中運轉。守護者是域界核心。', theme: 'core', special: true,
    pool: CORE_POOL, boss: 'domain_realm_core', bossLv: 0, lvBase: 0,
    spots: {
      shallow: { name: '資料淺層', desc: '海水裡流動著發光的數字。' },
      reef: { name: '方塊礁', desc: '由立方體堆成的礁石。' },
      wreck: { name: '廢棄節點', desc: '停止運轉的舊核心，偶爾還會閃一下。' },
      deep: { name: '核心深層', desc: '越往下越亮，所有資料都流向這裡。' },
    },
    bias: { shallow: { cubelet: 3, zaploach: 2 }, reef: { polyhedral_sentinel: 3, cube_coreling: 2 }, wreck: { orbit_construct: 3 }, deep: { domain_coreling: 2, chaos_zygote: 1 } },
  },
};
export const zoneOf = (run: RunState) => ZONES[run.zone ?? 'shallows'];

// ── 白天／黃昏／夜晚：跟著站數走，霸主（最後一站）一定在深夜 ──
export type TimeOfDay = 'day' | 'dusk' | 'night';
export function timeOfDay(run: RunState, station = run.station): TimeOfDay {
  if (run.dailyRule?.id === 'night') return 'night';
  const last = Math.max(1, run.route.length - 1), p = station / last;
  return p >= 0.7 ? 'night' : p >= 0.45 ? 'dusk' : 'day';
}
/** 各海域夜晚的氣氛：可愛神祕（螢光、星空）或帶點恐怖（黑影、眼睛） */
export const NIGHT_STYLE: Record<ZoneId, 'cute' | 'spooky'> = { shallows: 'cute', ice: 'cute', lava: 'cute', forest: 'cute', core: 'cute', cyber: 'spooky', abyss: 'spooky', void: 'spooky' };
export const TOD_INFO: Record<TimeOfDay, { name: string; desc: string }> = {
  day: { name: '白天', desc: '風平浪靜。' },
  dusk: { name: '黃昏', desc: '天色變暗，海裡的生物開始活躍：野生潮靈等級 +1，稍微容易遇到大魚。' },
  night: { name: '夜晚', desc: '夜晚的海很危險也很迷人：野生潮靈等級 +2，大魚和異變個體更常出現，寶箱也比較好。' },
};
/** 時段造成的影響 */
const todLv = (run: RunState) => ({ day: 0, dusk: 1, night: 2 })[timeOfDay(run)] + (run.dailyRule?.id === 'strong' ? 2 : 0);
const todLuck = (run: RunState) => ({ day: 0, dusk: 0.5, night: 1 })[timeOfDay(run)];
export const spotName = (run: RunState, spot: SpotKind) => zoneOf(run).spots[spot];
const firstStop = (run: RunState) => run.zoneNo === 0 && run.station === 0;

export interface RunSettlement {
  id: string;
  win: boolean;
  kept: { uid: string; replaceId?: string }[];
  picked?: string;
  submitted?: boolean;
  pearls?: number;
}

export type AfterTask =
  | { k: 'full'; mon: Mon }
  | { k: 'learn'; uid: string; skill: string; selected?: number | 'skip' }
  | { k: 'evolve'; uid: string; to: string; started?: boolean; completed?: { from: string } };

export interface BattleReview {
  outcome: 'win' | 'caught' | 'fled' | 'lose';
  step: 'caught' | 'results' | 'tasks' | 'boon' | 'end';
  lines: { uid: string; text: string }[];
  tasks: AfterTask[];
  evolved?: string[];
  caught?: { mon: Mon; first: boolean; recordedAt: string };
}

export interface EventResult {
  text: string;
  chips: { icon: string; text: string; good: boolean; form?: string }[];
  caught: string[];
}

import { newStats, type VoyageStats } from './logbook';
export interface RunState {
  joining?:boolean; glow?: string[]; glowGroups?: string[][]; glowNotice?: boolean; glowPaused?: boolean; splitLight?: string[];
  fusion?: { uid:string; originals:{mon:Mon;index:number}[] };
  soul?: { resume?: 'oracle'|'godhand'|'advance'; phase: 'gate' | 'fight' | 'reward' | 'defeat'; winner?: string; victims?: Mon[] };
  soulPowers?: ('lost' | 'claim')[];
  adventure?: import("./adventure").Adventure;
  book?: VoyageStats;
  tally?: import('./bounty').Tally; // 懸賞委託用的統計
  ghostsMet?: string[]; // 這一趟已經放進航線的幽靈船（玩家名字），不重複
  oracleQuest?: { stage: 'purify' | 'fight' | 'choice' | 'done'; mon: Mon; order: number[]; answer: number; result?: string };
  version: 4;
  story?: JourneyStory;
  portalPending?: true; // 已進入神秘區域，轉場完成後才顯示區域地圖或劇情。
  trial?: true; // 這趟冒險從訪客試玩開始
  zone: ZoneId;
  zoneNo: number; // 第幾片海域（0 起算）
  pendingZone?: boolean; // 已打倒霸主、還沒選下一片海域
  dailyRule?: { id: DailyRuleId; elem?: Elem }; // 每日挑戰的今日規則
  eggs?: EggZone[]; // 這一局拿到的潮汐卵（冒險結束時放進棲息灣）
  godHand?: GodHandEvent; // 超特殊事件：神之手（打倒霸主後 0.5%）
  finale?: 'intro' | 'fight' | 'ending' | 'retreat' | 'credits-won' | 'credits-lost' | 'won' | 'lost'; // 最終大Boss：登場劇情 → 決戰 → 結局（中途關掉 App 也能接著繼續）
  guardianWin?: ZoneId; // 打倒了守護者、還沒選獎勵（存檔後可以接著選）
  returnTo?: { zone: ZoneId; route: RouteNode[][]; station: number; path: number[] }; // 在特殊區域時，原本的航線
  specialLv?: number; // 特殊區域的基準等級（依進入時的位置決定）
  notice?: string; // 回到海圖時要顯示的訊息
  lifeStones?: number; // 生命石：全滅時可以讓全隊復活
  lvPearls?: Partial<Record<LvPearlId, number>>; // 等級珍珠、惡魔珍珠（只有寶箱拿得到，戰鬥外使用）
  seenEvents?: string[]; // 這一局已經遇過的事件（不重複）
  event?: { id: string; result?: EventResult; encounter?: Encounter };
  eventFight?: { form: string; lv: number }; // 事件引發的戰鬥
  catchBait: number;
  lures: Record<'star' | 'legend', number>;
  boons: Record<string, number>;
  perks: { reel: number; discount: number; camp?: number }; // 港口設施帶來的永久加成
  route: RouteNode[][]; // 每一站有 1–3 個岔路可選
  picked: number | null; // 這一站選了哪一條
  path: number[]; // 走過的路線
  seed: number;
  rng: Rng;
  party: Mon[];
  items: Record<ItemId, number>;
  heldBag?: HeldId[]; // 還沒裝上的攜帶道具
  star?: number; // 潮位（難度）
  daily?: string; // 每日挑戰的日期
  timed?: boolean; // 這趟冒險有計遊玩時間（新版開始的冒險才有）
  playMs?: number; // 遊玩時間（毫秒）
  playDone?: boolean; // 冒險結束，時間不再增加
  settlement?: RunSettlement;
  after?: { trophy?: import('../data/hidden').Mutation; boons?: string[]; bossWin?: string; review?: BattleReview }; // 戰鬥已結算、還沒離開這一站（中途關掉 App 也能接著繼續）
  camp?: { key: string; text: string }; // 這個營地已經做過的事
  shopStock?: { key: string; held: HeldId[]; refreshes: number }; // 這間商店的攜帶道具貨架
  station: number;
  shells: number;
  caught: number;
  battlesWon: number;
}

export const PARTY_MAX = 6;

// ── 潮位（難度）：通關後解鎖下一級，效果會累加 ──
export const MAX_STAR = 5;
export const STAR_RULES = [
  '',
  '商店價格 +25%',
  '開局少 1 個捕捉餌和 1 個海藻藥膏',
  '霸主等級 +2',
  '營地休息的回復量減半',
];
export const starOf = (run: RunState) => run.star ?? 0;
/** 越後面的海域越難：第二片海域對手能力 +10%，第三片（含最終大Boss）+20%；神秘區域再額外 +10% */
export const zoneBoost = (run: RunState) => (run.zoneNo >= 2 ? 0.2 : run.zoneNo === 1 ? 0.1 : 0) + (ZONES[run.zone]?.special ? 0.1 : 0);
/** 最終大Boss：統領者・潮汐默旭（比第三片海域的霸主高 3 級） */
export const FINAL_BOSS = 'tide_moxu';
/** 打倒統領者額外獲得的珍珠（再乘上潮位加成） */
export const FINAL_PEARLS = 300;
export function makeFinalBoss(run: RunState): Mon {
  return makeMon(FINAL_BOSS, ZONES.cyber.bossLv + 3 + (starOf(run) >= 4 ? 2 : 0), true, true);
}
/** 海域攻防加成，以及逐級累乘的潮位加成。 */
export function foeMods(run: RunState) {
  const tide = 1.15 ** starOf(run);
  const k = (1 + zoneBoost(run)) * 1.1;
  const re = run.dailyRule?.id === 'element' ? run.dailyRule.elem : undefined;
  return { atk: k, def: k * tide, damage: tide, hp: tide * (boon(run, 'c_deep') ? 1.2 : 1), energy: 0, crit: 0, reso: re ? { [re]: 0.3 } : undefined };
}
export const priceMul = (run: RunState) => (1 - (run.perks?.discount ?? 0)) * (starOf(run) >= 2 ? 1.25 : 1) * (run.dailyRule?.id === 'treasure' ? 1.5 : 1) * (boon(run, 'L_midas') ? 0.7 : 1);
export const campHealMul = (run: RunState) => (starOf(run) >= 5 ? 0.5 : 1);
export const pearlMul = (star: number) => 1 + star * 0.2;

// ── 每日挑戰：同一天所有人拿到同一個種子、同一隻夥伴 ──
export const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function dailySeed(day: string): number {
  let h = 2166136261;
  for (const c of day) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const DAILY_STAR = 1;

// ── 每日挑戰的「今日特殊規則」：每天輪換一條 ──
export type DailyRuleId = 'night' | 'glass' | 'mutant' | 'treasure' | 'harvest' | 'element' | 'drought' | 'strong';
const RULE_ELEMS: Elem[] = ['water', 'fire', 'grass', 'elec', 'ice', 'dark', 'rock', 'fly'];
export function dailyRule(day: string): { id: DailyRuleId; elem?: Elem } {
  const h = dailySeed(day + '#rule');
  const ids: DailyRuleId[] = ['night', 'glass', 'mutant', 'treasure', 'harvest', 'element', 'drought', 'strong'];
  const id = ids[h % ids.length];
  return id === 'element' ? { id, elem: RULE_ELEMS[(h >>> 8) % RULE_ELEMS.length] } : { id };
}
export function dailyRuleInfo(rule: { id: DailyRuleId; elem?: Elem }): { name: string; desc: string } {
  const el = rule.elem ? ELEM[rule.elem].name : '';
  return ({
    night: { name: '永夜之海', desc: '今天整趟航程都是夜晚：敵人更強，但大魚、異變個體和好寶箱也更多。' },
    glass: { name: '玻璃大砲', desc: '全隊攻擊 +30%，但防禦 −30%。速戰速決！' },
    mutant: { name: '異色之日', desc: '異變個體的出現機率變成 5 倍。' },
    treasure: { name: '寶藏海域', desc: '航線上的寶藏點變多、寶箱更好，但商店價格 ×1.5。' },
    harvest: { name: '豐收之日', desc: '開局多 3 個捕捉餌，收服時晃動更容易成功。' },
    element: { name: `${el}屬之日`, desc: `所有${el}屬性技能威力 +30%（敵我都是）。` },
    drought: { name: '乾旱航線', desc: '戰鬥後不會自動回復 HP，但開局多帶 3 瓶海藻藥膏。' },
    strong: { name: '強敵之海', desc: '野生潮靈和船隊等級 +2，但獲得的經驗值 ×1.5。' },
  } as const)[rule.id];
}
export const ruleOf = (run: RunState) => run.dailyRule?.id;
/** 這片海域掉的蛋是哪一種 */
export const eggZoneOf = (run: RunState): EggZone => run.zone as EggZone;
/** 今天的每日挑戰夥伴（從第一片海域的 N／B 幼體和御三家裡挑） */
export function dailyPartner(day: string): Mon {
  const rng = makeRng(dailySeed(day) ^ 0x5bd1e995);
  const roots = [...new Set(['water1', 'fire1', 'grass1', ...ZONES.shallows.pool.filter((id) => ['N', 'B'].includes(FORMS[id].rarity) && FORMS[id].stage === 1)])];
  const id = roots[Math.floor(next(rng) * roots.length)];
  return makeMon(id, 5, false, false, () => next(rng));
}

/** 主海域的航線產生後：有機會把一個船隊點換成幽靈船（每日／每週挑戰不會有） */
function addGhost(run: RunState) {
  if (run.daily || ZONES[run.zone]?.special) return;
  const g = placeGhost(run.route, run.ghostsMet ?? []);
  if (g) (run.ghostsMet ??= []).push(g.name);
}

export function newRun(first: Mon, meta?: Meta, opt: { star?: number; daily?: string; preview?: boolean } = {}): RunState {
  const seed = opt.daily ? dailySeed(opt.daily) : newSeed(), rng = makeRng(seed);
  const up = (id: UpgradeId) => (meta && !opt.daily ? upLv(meta, id) : 0);
  const star = opt.daily ? DAILY_STAR : opt.star ?? 0, lean = star >= 3 ? 1 : 0;
  const rule = opt.daily ? dailyRule(opt.daily) : undefined;
  if (!opt.preview) resetPlayed();
  const run: RunState = {
    star, daily: opt.daily, dailyRule: rule, timed: !opt.daily && !opt.preview, playMs: 0,
    version: 4, book: newStats(), seed, rng, zone: 'shallows', zoneNo: 0,
    party: opt.daily?.startsWith('W') ? [first, makeMon(first.form === 'water1' ? 'grass1' : 'water1', 5, false, false, () => next(rng))] : [first],
    items: { potion: 3 + up('supply') - lean + (rule?.id === 'drought' ? 3 : 0), superpotion: 0, revive: 1, ether: 1 },
    catchBait: Math.max(0, 1 + up('bait') - lean) + (rule?.id === 'harvest' ? 3 : 0), lures: { star: up('star'), legend: up('legend') }, boons: {},
    perks: { reel: up('rod') * 0.08, discount: up('discount') * 0.1, camp: up('herbal') * 0.15 },
    lifeStones: up('kiln'),
    route: generateRoute(rng, ROUTE_LEN, false, rule?.id === 'treasure'), picked: null, path: [],
    station: 0, shells: up('supply') * 20, caught: 0, battlesWon: 0,
  };
  if (!opt.preview) addGhost(run);
  return run;
}

// 產生分岔航線：第一站固定釣點、最後一站是霸主，中間每站 2–3 個選項
// 主海域有機率在中段出現通往特殊區域的「神秘入口」
const SPECIALS: ZoneId[] = ['forest', 'void', 'core'];
function generateRoute(rng: Rng, len = ROUTE_LEN, special = false, moreTreasure = false): RouteNode[][] {
  const spots: SpotKind[] = ['shallow', 'reef', 'wreck', 'deep'];
  const sp = () => spots[Math.floor(next(rng) * spots.length)];
  const route: RouteNode[][] = [[{ kind: 'fish', spot: special ? sp() : 'shallow' }]];
  for (let i = 1; i < len - 1; i++) {
    const n = next(rng) < 0.45 ? 3 : 2, opts: RouteNode[] = [];
    const weights: [NodeKind, number][] = special
      ? [['fish', 40], ['elite', 20], ['treasure', 18], ['event', 16]]
      : [['fish', 42], ['treasure', moreTreasure ? 26 : 10], ['event', 16]];
    if (!special && i >= 3) weights.push(['elite', 16], ['camp', 12]);
    if (!special && i >= 2) weights.push(['shop', 12], ['crew', 11]);
    for (let k = 0; k < n; k++) {
      let kind = weighted(rng, weights);
      if (kind !== 'fish' && opts.some((o) => o.kind === kind)) kind = 'fish';
      opts.push({ kind, spot: sp() });
    }
    route.push(opts);
  }
  if (!special) {
    // 保證中段有商店、霸主前有營地可以選
    const ensure = (kind: NodeKind, from: number, to: number) => {
      for (let i = from; i <= to; i++) if (route[i].some((o) => o.kind === kind)) return;
      const i = from + Math.floor(next(rng) * (to - from + 1));
      route[i][route[i].length - 1] = { kind, spot: sp() };
    };
    ensure('shop', 3, 6);
    ensure('camp', 7, 8);
    ensure('fish', 1, 1);
    // 40% 機率在第 3–7 站出現神秘入口
    if (next(rng) < 0.4) {
      const i = 3 + Math.floor(next(rng) * 5);
      const target = SPECIALS[Math.floor(next(rng) * SPECIALS.length)];
      const node: RouteNode = { kind: 'portal', spot: sp(), target };
      if (route[i].length < 3) route[i].push(node); else route[i][0] = node;
    }
  }
  // 多選岔路才會有險灘，沿用原本的種子與補給點。
  for (const options of route.slice(4)) {
    const elite = options.find(o => o.kind === 'elite' && o.spot !== 'shallow');
    if (elite && options.length > 1) elite.risky = true;
  }
  route.push([{ kind: 'boss', spot: 'deep' }]);
  return route;
}

// 進入特殊區域：記住原本的航線，換成一段 5 站的短航線（最後是守護者）
export function enterSpecial(run: RunState, target: ZoneId) {
  run.returnTo = { zone: run.zone, route: run.route, station: run.station, path: [...run.path, run.picked ?? 0] };
  run.specialLv = Math.round(ZONES[run.zone].lvBase + run.station * 0.8 + 2);
  run.zone = target;
  run.route = generateRoute(run.rng, 5, true); run.station = 0; run.picked = null; run.path = [];
}
// 打倒守護者後回到原本的航線（入口那一站算走過），並拿到獎勵
export function leaveSpecial(run: RunState) {
  const back = run.returnTo; if (!back) return;
  const name = ZONES[run.zone].name;
  run.zone = back.zone; run.route = back.route; run.path = back.path; run.station = back.station + 1; run.picked = null;
  run.returnTo = undefined; run.specialLv = undefined;
  run.notice = `你從${name}回來了！`;
}

// 打倒霸主後前往下一片海域：重新產生航線，全隊回復一半（倒下的也會醒來）
export function enterZone(run: RunState, zone: ZoneId) {
  run.zone = zone; run.zoneNo++; run.pendingZone = false;
  run.route = generateRoute(run.rng); run.station = 0; run.picked = null; run.path = [];
  addGhost(run);
  healParty(run, 0.5, true);
}
/** 第幾片海域（0 起算）打完霸主就通關 */
export const FINAL_ZONE = 2;
/** 每一階段可以選的海域 */
export const ZONE_CHOICES: ZoneId[][] = [['shallows'], ['ice', 'lava'], ['cyber', 'abyss']];
export const totalStation = (run: RunState) => run.zoneNo * ROUTE_LEN + run.station + 1;

export const nodeOf = (run: RunState): RouteNode => run.route[run.station][run.picked ?? 0];
export const isBoss = (run: RunState) => run.route[run.station]?.[0].kind === 'boss';

export interface Encounter { legendCatch?: boolean; sea?: import("../data/hidden").Sea; mutation?: import("../data/hidden").Mutation; oracle?: boolean; mon: Mon; rarity: Rarity; landing?: Landing; team?: Mon[]; crew?: string; godhand?: boolean; final?: boolean } // team／crew：對手船隊（多隻、不能收服）

// ── 水面下的魚：大小決定稀有度（玩家拋竿前看不到，上鉤才知道） ──
export type ShadowKind = 'fish' | 'treasure' | 'junk';
export interface Shadow { size: 1 | 2 | 3; kind: ShadowKind; rarity: Rarity; x: number }

export function rollShadows(run: RunState, lure: LureId, fishOnly = false): Shadow[] {
  const r = run.rng, luck = boon(run, 'lucky') + todLuck(run);
  const node = nodeOf(run);
  if (node.kind === 'boss') return [{ size: 3, kind: 'fish', rarity: FORMS[zoneOf(run).boss].rarity, x: 170 }];
  if (node.kind === 'treasure') return [118, 168, 218].map((x, i) => ({ size: (i === 1 ? 3 : 2) as 2 | 3, kind: 'treasure' as const, rarity: 'N' as Rarity, x }));
  const sizes: (1 | 2 | 3)[] = [];
  const n = 3;
  for (let i = 0; i < n; i++) sizes.push(weighted(r, [[1, 45 - luck * 8], [2, 40], [3, 15 + luck * 8]] as [1 | 2 | 3, number][]));
  if (lure !== 'normal' && !sizes.includes(3)) sizes[Math.floor(next(r) * n)] = 3;
  if (firstStop(run)) sizes.fill(1).splice(0, 1, 2);
  const xs = [118, 168, 218];
  for (let i = xs.length - 1; i > 0; i--) {
    const j = int(r, 0, i);
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return sizes.map((size, i) => {
    let kind: ShadowKind = 'fish', rarity: Rarity = 'N';
    if (size === 1) {
      if (chanceOf(r, 0.22)) kind = 'junk';
      rarity = weighted(r, [['N', 78], ['B', 22]] as [Rarity, number][]);
    } else if (size === 2) {
      if (chanceOf(r, 0.22 + luck * 0.06)) kind = 'treasure';
      rarity = weighted(r, [['N', 20], ['B', 45], ['A', 35]] as [Rarity, number][]);
    } else {
      rarity = lure === 'legend' ? weighted(r, [['SSR', 45], ['S', 35], ['A', 20]] as [Rarity, number][])
        : lure === 'star' ? weighted(r, [['S', 55], ['A', 45]] as [Rarity, number][])
          : weighted(r, [['A', 60], ['B', 40]] as [Rarity, number][]);
    }
    if (firstStop(run)) { kind = 'fish'; rarity = 'N'; }
    if (fishOnly) kind = 'fish';
    if (node.kind === 'elite') { kind = 'fish'; if (rarity === 'N' || rarity === 'B') rarity = 'A'; }
    return { size, kind, rarity, x: xs[i] };
  });
}
const chanceOf = (r: Rng, p: number) => next(r) < p;

// ── 馴潮船隊：2–3 隻不能收服的對手 ──
const CAPTAINS = ['浪花姊妹', '老船長海鷗', '珊瑚幫', FOG_FLEET, '鹹魚兄弟', '燈塔守衛', '漂流詩人', '潮聲樂團'];
export function rollCrew(run: RunState): Encounter {
  const ghost = run.route[run.station]?.[run.picked ?? 0]?.ghost;
  if (ghost) return rollGhost(run, ghost);
  const z = zoneOf(run), r = run.rng;
  const n = run.station >= 5 ? 3 : 2;
  const pool = z.pool.filter((id) => ['N', 'B', 'A'].includes(FORMS[id].rarity));
  const base = (z.special ? (run.specialLv ?? 10) : z.lvBase) + run.station * 0.8;
  const team: Mon[] = [];
  for (let i = 0; i < n; i++) {
    let id = pool[Math.floor(next(r) * pool.length)];
    const lv = Math.max(3, Math.round(base - 1 + int(r, 0, 2) + (i === n - 1 ? 1 : 0) + todLv(run)));
    const ev = FORMS[id].evolve?.find((e) => lv >= e.level);
    if (ev) id = ev.to;
    const m = makeMon(id, lv, false, true, () => next(r));
    team.push(m);
  }
  // 壓軸的那隻帶著攜帶道具
  if (run.station >= 4) team[n - 1].held = HELD_IDS[Math.floor(next(r) * HELD_IDS.length)];
  return { mon: team[0], rarity: FORMS[team[0].form].rarity, team, crew: CAPTAINS[Math.floor(next(r) * CAPTAINS.length)] };
}

/** 幽靈船：別的玩家的隊伍，依這一站的等級退回合適的進化階段，比一般船隊高 1 級 */
export const GHOST_PREFIX = '幽靈船・';
function rollGhost(run: RunState, g: GhostCrew): Encounter {
  const z = zoneOf(run), r = run.rng;
  const base = z.lvBase + run.station * 0.8 + 1;
  const team = g.crew.slice(0, 3).map((gm, i, all) => {
    const lv = Math.max(3, Math.round(base - 1 + int(r, 0, 2) + (i === all.length - 1 ? 1 : 0) + todLv(run)));
    const m = makeMon(formForLevel(gm.form, lv), lv, false, true, () => next(r));
    if (gm.mutant) m.mutant = true;
    return m;
  });
  team[team.length - 1].held = HELD_IDS[Math.floor(next(r) * HELD_IDS.length)];
  return { mon: team[0], rarity: FORMS[team[0].form].rarity, team, crew: GHOST_PREFIX + g.name };
}
export const isGhostCrew = (crew?: string) => !!crew?.startsWith(GHOST_PREFIX);

// 拋竿品質 q（0–1）：完美拋竿可以把稀有度往上推一級（但推不到 S／SSR）
export function rollEncounter(run: RunState, q: number, shadow: Shadow): Encounter {
  if (isBoss(run)) {
    const z = zoneOf(run), mon = makeMon(z.boss, (z.special ? (run.specialLv ?? 10) + 3 : z.bossLv) + (starOf(run) >= 4 ? 2 : 0), true, true);
    return { mon: scaleEnemyHp(mon, 2), rarity: FORMS[z.boss].rarity };
  }
  let rarity = shadow.rarity;
  // 濃霧裡的釣點：深水區的潮靈浮上來，稀有度有機會升一級，異變個體加倍
  const fog = weatherOf(run, run.station, run.picked ?? 0) === 'fog';
  if (fog && (rarity === 'N' || rarity === 'B') && next(run.rng) < FOG_RARITY) rarity = RARITY_ORDER[RARITY_ORDER.indexOf(rarity) + 1];
  if (q >= perfectAt(run) && (rarity === 'N' || rarity === 'B')) rarity = RARITY_ORDER[RARITY_ORDER.indexOf(rarity) + 1];
  let pool: string[] = [];
  for (let i = RARITY_ORDER.indexOf(rarity); i >= 0 && !pool.length; i--) {
    rarity = RARITY_ORDER[i];
    pool = zoneOf(run).pool.filter((id) => FORMS[id].rarity === rarity);
  }
  if (firstStop(run)) {
    // 第一站避開剋制初始夥伴的屬性
    const mine = FORMS[run.party[0].form].elems;
    const safe = pool.filter((id) => FORMS[id].elems.every((e) => effectiveness(e, mine) <= 1));
    if (safe.length) pool = safe;
  }
  const bias = zoneOf(run).bias[fog ? 'deep' : nodeOf(run).spot];
  let formId = weighted(run.rng, pool.map((id) => [id, bias[id] ?? 1] as [string, number]));
  const elite = nodeOf(run).risky ? 4 : nodeOf(run).kind === 'elite' ? 2 : 0;
  const lv = firstStop(run) ? 3 : Math.max(2, Math.round((zoneOf(run).special ? (run.specialLv ?? 10) : zoneOf(run).lvBase) + run.station * 0.8 + int(run.rng, 0, 2)) - ({ N: 0, B: 0, A: 1, S: 2, SSR: 2, UR: 0 } as const)[rarity] + elite + todLv(run));
  // 等級夠高的野生個體直接是進化後的樣子（區域限定的進化只在那個區域）
  const ev = FORMS[formId].evolve?.find((e) => lv >= e.level && (!e.zone || e.zone === run.zone));
  if (ev) formId = ev.to;
  const mon = makeMon(formId, lv, false, true, () => next(run.rng));
  if (next(run.rng) < MUTANT_CHANCE * (1 + boon(run, 'lucky') * 0.5) * (timeOfDay(run) === 'night' ? 2 : 1) * (run.dailyRule?.id === 'mutant' ? 5 : 1) * (fog ? 2 : 1)) makeMutant(mon);
  // 上鉤後釣魚狀態會清空，將保底資格隨本場遭遇存檔。
  if (run.adventure?.fishing === 'legend' && rarity === 'SSR') return { mon, rarity, legendCatch: true };
  return { mon, rarity };
}

export const FOG_RARITY = 0.35;
export const perfectAt = (run: RunState) => 0.92 - boon(run, 'steady') * 0.05;

// ── 甩竿落點：力量條要停在漣漪的目標區 ──
export type Landing = 'perfect' | 'good' | 'miss' | 'far';
/** 漣漪越遠，需要的力量越大 */
export const castTarget = (x: number) => 0.22 + ((x - 118) / 100) * 0.56;
/** 目標區的寬度（穩定手腕能力卡會變寬） */
export const landingZones = (run: RunState) => ({ perfect: 0.045 + boon(run, 'steady') * 0.015, good: 0.11 + boon(run, 'steady') * 0.02 });
export function judgeLanding(run: RunState, power: number, x: number): Landing {
  const d = Math.abs(power - castTarget(x)), z = landingZones(run);
  return d <= z.perfect ? 'perfect' : d <= z.good ? 'good' : d <= 0.25 ? 'miss' : 'far';
}
/** 落點帶來的好處：對手開場 HP 減少、比較好捕捉（霸主減半） */
export const LANDING_BONUS: Record<Landing, { hpCut: number; catch: number; label: string }> = {
  perfect: { hpCut: 0.25, catch: 0.15, label: '完美落點' },
  good: { hpCut: 0.1, catch: 0.06, label: '不錯的落點' },
  miss: { hpCut: 0, catch: 0, label: '' },
  far: { hpCut: 0, catch: 0, label: '' },
};

// ── 寶物與垃圾 ──
export type ChestTier = 'junk' | 'wood' | 'silver' | 'gold';
export interface LootItem { icon: string; name: string }
export interface Loot { title: string; text: string; tier: ChestTier; items: LootItem[] }
// ── 等級珍珠、惡魔珍珠：只有寶箱拿得到，在背包裡選一隻夥伴使用 ──
export type LvPearlId = 'lvpearl' | 'devilpearl';
export const LV_PEARLS: Record<LvPearlId, { name: string; desc: string }> = {
  lvpearl: { name: '等級珍珠', desc: '選一隻夥伴使用，等級提升 1～2 級。只有寶箱裡找得到。' },
  devilpearl: { name: '惡魔珍珠', desc: '選一隻夥伴使用：一半機率升 3 級，一半機率降 3 級。降級不會讓進化退回去。只有寶箱裡找得到。' },
};
export const DEVIL_LV = 3;
/** 等級珍珠：還沒滿級才能用；惡魔珍珠：滿級或 1 級時有一邊沒有作用，所以不能用 */
export const canUseLvPearl = (m: Mon, id: LvPearlId) => id === 'lvpearl' ? m.lv < MAX_LV : m.lv < MAX_LV && m.lv > 1;
export function useLvPearl(run: RunState, id: LvPearlId, idx: number): { text: string; from: number; to: number; up: boolean } | null {
  const m = run.party[idx];
  if (!m || !(run.lvPearls?.[id]) || !canUseLvPearl(m, id)) return null;
  run.lvPearls[id]!--;
  const from = m.lv, name = FORMS[m.form].name;
  const up = id === 'lvpearl' || next(run.rng) < 0.5;
  const n = id === 'lvpearl' ? 1 + Math.floor(next(run.rng) * 2) : DEVIL_LV;
  if (up) {
    for (let i = 0; i < n && m.lv < MAX_LV; i++) gainXp(m, xpToNext(m.lv) - m.xp, run.zone);
  } else {
    // 降級：只改等級，外形和學會的技能都不變；HP 依比例縮小
    const ratio = m.hp > 0 ? m.hp / maxHp(m) : 0;
    m.lv = Math.max(1, m.lv - n); m.xp = 0;
    if (m.hp > 0) m.hp = Math.max(1, Math.round(maxHp(m) * ratio));
  }
  const text = id === 'lvpearl' ? `${name} 升了 ${m.lv - from} 級！` : up ? `惡魔珍珠閃出金光！${name} 升了 ${m.lv - from} 級！` : `惡魔珍珠冒出黑煙……${name} 降了 ${from - m.lv} 級。`;
  return { text, from, to: m.lv, up };
}

export const CHEST_NAME: Record<ChestTier, string> = { junk: '垃圾', wood: '木頭寶箱', silver: '白銀寶箱', gold: '黃金寶箱' };
/** 開一個寶箱：寶藏點和幸運浮標比較容易開到好箱子；黃金寶箱一次有兩樣 */
export function rollTreasure(run: RunState, kind: 'treasure' | 'junk', bonus = 0): Loot {
  const r = run.rng;
  if (kind === 'junk') {
    const j = ['一隻舊靴子', '破掉的漁網', '生鏽的空罐', '一團海帶'][Math.floor(next(r) * 4)];
    run.shells += 5;
    return { title: '釣到了垃圾……', text: `是${j}。賣給回收商換了 5 枚貝殼幣。`, tier: 'junk', items: [{ icon: 'broken', name: j }, { icon: 'shell', name: '貝殼幣 ×5' }] };
  }
  const node = run.route[run.station]?.[run.picked ?? 0];
  const up = (node?.kind === 'treasure' ? 0.12 : 0) + boon(run, 'lucky') * 0.04 + (timeOfDay(run) === 'night' ? 0.08 : 0) + (run.dailyRule?.id === 'treasure' ? 0.12 : 0) + bonus;
  const x = next(r);
  const tier: ChestTier = x < 0.12 + up ? 'gold' : x < 0.45 + up * 1.5 ? 'silver' : 'wood';
  const tally = run.tally ??= {}; tally.chest = (tally.chest ?? 0) + 1;
  const items: LootItem[] = [];
  const give = (k: string) => {
    switch (k) {
      case 'shellsS': { const n = int(r, 20, 40); run.shells += n; items.push({ icon: 'shell', name: `貝殼幣 ×${n}` }); break; }
      case 'shellsM': { const n = int(r, 50, 85); run.shells += n; items.push({ icon: 'shell', name: `貝殼幣 ×${n}` }); break; }
      case 'shellsL': { const n = int(r, 110, 160); run.shells += n; items.push({ icon: 'shell', name: `貝殼幣 ×${n}` }); break; }
      case 'bait': run.catchBait += 1; items.push({ icon: 'bait', name: '捕捉餌 ×1' }); break;
      case 'bait2': run.catchBait += 2; items.push({ icon: 'bait', name: '捕捉餌 ×2' }); break;
      case 'potion': run.items.potion += 1; items.push({ icon: 'potion', name: '海藻藥膏 ×1' }); break;
      case 'potion2': run.items.potion += 2; items.push({ icon: 'potion', name: '海藻藥膏 ×2' }); break;
      case 'elixir': run.items.superpotion += 1; items.push({ icon: 'elixir', name: '珍珠精華 ×1' }); break;
      case 'elixir2': run.items.superpotion += 2; items.push({ icon: 'elixir', name: '珍珠精華 ×2' }); break;
      case 'revive': run.items.revive += 1; items.push({ icon: 'revive', name: '復甦貝 ×1' }); break;
      case 'revive2': run.items.revive += 2; items.push({ icon: 'revive', name: '復甦貝 ×2' }); break;
      case 'ether': run.items.ether += 1; items.push({ icon: 'ether', name: '能量海膽 ×1' }); break;
      case 'star': run.lures.star += 1; items.push({ icon: 'starlure', name: '星光餌 ×1' }); break;
      case 'legend': run.lures.legend += 1; items.push({ icon: 'legendlure', name: '傳說餌 ×1' }); break;
      case 'life': run.lifeStones = (run.lifeStones ?? 0) + 1; items.push({ icon: 'lifestone', name: '生命石 ×1' }); break;
      case 'lvpearl': case 'devilpearl': { const lp = run.lvPearls ??= {}; lp[k] = (lp[k] ?? 0) + 1; items.push({ icon: k, name: `${LV_PEARLS[k].name} ×1` }); break; }
      default: { const h = giveHeld(run); items.push({ icon: HELD[h].icon, name: HELD[h].name }); }
    }
  };
  const W = (list: [string, number][]) => weighted(r, list);
  if (tier === 'wood') give(W([['shellsS', 40], ['bait', 25], ['potion', 25], ['ether', 10], ['lvpearl', 6]]));
  else if (tier === 'silver') give(W([['shellsM', 26], ['held', 22], ['potion2', 14], ['bait2', 12], ['revive', 10], ['star', 10], ['elixir', 6], ['lvpearl', 12], ['devilpearl', 6]]));
  else {
    if (next(r) < 0.03) { (run.eggs ??= []).push(eggZoneOf(run)); items.push({ icon: 'egg', name: '潮汐卵！' }); }
    const first = W([['held', 40], ['legend', 18], ['star', 22], ['life', 10], ['elixir2', 10]]);
    give(first);
    give(W([['shellsL', 40], ['revive2', 25], ['bait2', 20], ['held', first === 'held' ? 0 : 15], ['lvpearl', 15], ['devilpearl', 12]]));
  }
  const title = tier === 'gold' ? '★ 釣到黃金寶箱！' : tier === 'silver' ? '釣到白銀寶箱！' : '釣到寶箱！';
  return { title, text: `裡面有${items.map((i) => `「${i.name}」`).join('和')}！${items.some((i) => HELD_ICONS.has(i.icon)) ? '攜帶道具到隊伍裡讓夥伴裝上吧。' : ''}`, tier, items };
}
const HELD_ICONS = new Set(Object.values(HELD).map((h) => h.icon));

// ── 能力卡 ──
export const boon = (run: RunState, id: string) => run.boons?.[id] ?? 0;
export const CURSE_CHANCE = 0.25, CURSE_CHANCE_BETTER = 0.35;
export function rollBoons(run: RunState, better = false): string[] {
  const out: string[] = [];
  for (let guard = 0; out.length < 3 && guard < 80; guard++) {
    const tier = weighted(run.rng, Object.entries(BOON_TIER).filter(([k]) => k !== 'legend' && k !== 'curse').map(([k, v]) => [k, better && k === 'common' ? v.weight * 0.25 : better ? v.weight * 2 : v.weight] as [string, number]));
    const cands = BOON_LIST.filter((b) => !b.guardian && b.tier === tier && !out.includes(b.id) && (b.instant || boon(run, b.id) < (b.max ?? 99)));
    if (cands.length) out.push(cands[Math.floor(next(run.rng) * cands.length)].id);
  }
  // 傳說能力卡：一局最多一張；精英、船隊後比較容易出現
  const hasLegend = BOON_LIST.some((b) => b.tier === 'legend' && boon(run, b.id) > 0);
  if (!hasLegend && out.length && next(run.rng) < (better ? 0.2 : 0.05)) {
    const legends = BOON_LIST.filter((b) => b.tier === 'legend');
    out[out.length - 1] = legends[Math.floor(next(run.rng) * legends.length)].id;
  }
  // 代價卡：偶爾換掉第一張，讓玩家自己決定要不要賭
  const curses = BOON_LIST.filter((b) => b.tier === 'curse' && boon(run, b.id) < 1);
  if (curses.length && out.length && next(run.rng) < (better ? CURSE_CHANCE_BETTER : CURSE_CHANCE)) out[0] = curses[Math.floor(next(run.rng) * curses.length)].id;
  return out;
}
export function applyBoon(run: RunState, id: string): string {
  const b = BOONS[id];
  if (id === 'c_deep') { run.lures.legend += 1; run.lures.star += 2; }
  if (!b.instant) { run.boons[id] = boon(run, id) + 1; return `獲得能力「${b.name}」（第 ${run.boons[id]} 層）`; }
  switch (id) {
    case 'bait2': run.catchBait += 2; break;
    case 'starlure': run.lures.star += 1; break;
    case 'legendlure': run.lures.legend += 1; break;
    case 'supply': run.items.potion += 2; break;
    case 'revive': run.items.revive += 1; break;
    case 'spring': healParty(run, 1, true); break;
    case 'train': {
      const m = [...run.party].sort((a, b2) => a.lv - b2.lv)[0];
      for (let i = 0; i < 2; i++) gainXp(m, xpToNext(m.lv) - m.xp);
      return `${FORMS[m.form].name} 升到了 Lv${m.lv}！`;
    }
  }
  return `獲得「${b.name}」`;
}
export function battleMods(run: RunState) {
  const g = run.dailyRule?.id === 'glass';
  const reso = resonance(run.party.map((m) => FORMS[m.form].elems), { two: !!(boon(run, 'x_duo') || boon(run, 'L_twin')), mult: boon(run, 'L_twin') ? 2 : 1 });
  const re = run.dailyRule?.id === 'element' ? run.dailyRule.elem : undefined;
  if (re) reso[re] = (reso[re] ?? 0) + 0.3;
  return { bn: { ...run.boons }, atk: (1 + boon(run, 'atk') * 0.1) * (g ? 1.3 : 1) * (1 + (boon(run, 'x_hunter') ? run.caught * 0.04 : 0)) * (boon(run, 'c_blood') ? 1.5 : 1), def: (1 + boon(run, 'def') * 0.1) * (g ? 0.7 : 1) * (boon(run, 'c_glass') ? 0.75 : 1), energy: boon(run, 'energy') + boon(run, 'g_core') + (boon(run, 'c_rush') ? 2 : 0), crit: boon(run, 'crit') * 0.06 + boon(run, 'g_void') * 0.12 + (boon(run, 'c_glass') ? 0.2 : 0), reso };
}

export function healParty(run: RunState, ratio: number, revive = false) {
  for (const m of run.party) {
    if (m.hp <= 0 && !revive) continue;
    const mx = maxHp(m);
    m.hp = Math.min(mx, Math.max(m.hp, 0) + Math.ceil(mx * ratio));
    m.status = null;
  }
}

// ── 存檔 ──
const SAVE_KEY = 'tidehunter.run.v4';
const DEX_KEY = 'tidehunter.dex.v1';

export function saveRun(run: RunState | null) {
  if(run) detectFusion(run);
  // 遊玩時間：每次存檔時把新增的時間加上去；打倒統領者（進入結局）或冒險結束那一次之後就固定不動
  if (run?.timed && !run.playDone) { run.playMs = (run.playMs ?? 0) + takePlayed(); if (run.settlement || run.finale === 'ending' || run.finale === 'retreat' || run.finale?.startsWith('credits-') || run.finale === 'won' || run.finale === 'lost') run.playDone = true; }
  try {
    if (run) localStorage.setItem(SAVE_KEY, JSON.stringify(run));
    else localStorage.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}
export function loadRun(): RunState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const r = JSON.parse(raw) as RunState;
    if (r.version !== 4 || !r.party?.length || !r.party.every((m) => FORMS[m.form])) return null;
    // 舊版結算後仍留著上鉤時的霸主。只清除已過關或已離開該海域的遭遇，
    // 保留未打完的霸主、戰後選項及已發放的獎勵。
    const enc = r.event?.encounter;
    if (enc && !enc.team && !r.event?.id && Object.values(ZONES).some(z => z.boss === enc.mon.form)
      && (r.pendingZone || r.guardianWin || r.finale || r.godHand || r.after?.bossWin
        || !isBoss(r) || ZONES[r.zone]?.boss !== enc.mon.form)) {
      delete r.event;
    }
    for (const m of r.party) {
      if (m.form === 'pusen' && !m.pusenHpUpdated && m.hpFixed == null) {
        if (m.hp > 0) m.hp = Math.min(maxHp(m), m.hp + 100);
        m.pusenHpUpdated = true;
      }
      if (m.moxuGift && !m.moxuHpDoubled && m.hpFixed == null) {
        m.hp = Math.min(maxHp(m), m.hp * 2);
        m.moxuHpDoubled = true;
      }
      ensureBasic(m);
    }
    returnFusionGear(r);
    detectFusion(r);
    return r;
  } catch { return null; }
}

/** legend：圖鑑的「傳說」紀錄（統領者・潮汐默旭）：遇過了沒、打倒幾次、第一次打倒的日期 */
export interface Dex { trophies?: import("../data/hidden").Mutation[]; variants?: string[]; lastSettlementId?: string; lastBattleCatchId?: string; discoveries?: Record<string, { date: string; place?: ZoneId | 'port' }>; seen: string[]; caught: string[]; bestStation: number; clears: number; bosses?: string[]; evolved?: string[]; mutants?: number; sizes?: Record<string, number>; legend?: { met: boolean; wins: number; first?: string } }
export function loadDex(): Dex {
  let d: Dex = { seen: [], caught: [], bestStation: 0, clears: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(DEX_KEY) || 'null');
    if (Array.isArray(saved?.seen) && Array.isArray(saved?.caught)) d = saved;
  } catch { /* 略過 */ }
  // 舊存檔：以前自己進化出的形態沒有登記，補成已收服。
  for (const f of d.evolved ?? []) { if (!d.seen.includes(f)) d.seen.push(f); if (!d.caught.includes(f)) d.caught.push(f); }
  const meta = loadMeta();
  const caught = new Set(d.caught);
  const count = d.caught.length;
  for (const [form, date] of Object.entries(meta.recruitDiscoveries ?? {})) {
    if (!caught.has(form) && FORMS[form] && !FORMS[form].secret) { recordCaught(d, form, 'port', date); caught.add(form); }
  }
  // 舊存檔：以前孵化的夥伴沒有登記；住在棲息灣的一律算收服過
  let grew = false;
  for (const b of meta.bay) {
    if (!caught.has(b.root) && FORMS[b.root] && !FORMS[b.root].secret) { recordCaught(d, b.root, 'port', todayKey()); caught.add(b.root); }
    // 體型紀錄：棲息灣裡的夥伴（抽到的、孵化的、帶回來的）都算
    if (recordSize(d.sizes ??= {}, b.form, b.size)) grew = true;
  }
  if (d.caught.length !== count || grew) saveDex(d);
  return d;
}
function saveDex(d: Dex) {
  try { localStorage.setItem(DEX_KEY, JSON.stringify(d)); return true; }
  catch { return false; }
}
export function updateDex(fn: (d: Dex) => void) {
  const d = loadDex();
  fn(d);
  return saveDex(d);
}
function recordDiscovery(d: Dex, form: string, place?: ZoneId | 'port', date = todayKey()) {
  if (d.seen.includes(form)) return;
  d.seen.push(form);
  (d.discoveries ??= {})[form] = { date, place };
}
function recordCaught(d: Dex, form: string, place?: ZoneId | 'port', date?: string) {
  recordDiscovery(d, form, place, date);
  if (!d.caught.includes(form)) d.caught.push(form);
}

export function recordBattleCatch(mon: Mon, place: ZoneId, date: string): boolean {
  return updateDex(d => {
    if (d.lastBattleCatchId === mon.uid) return;
    recordCaught(d, mon.form, place, date);
    recordSize(d.sizes ??= {}, mon.form, mon.size);
    if (mon.mutant) {
      d.mutants = (d.mutants ?? 0) + 1;
      d.variants = [...new Set([...(d.variants ?? []), mon.form])];
    }
    d.lastBattleCatchId = mon.uid;
  });
}

export function recordBattleEvolutions(forms: string[], place: ZoneId): boolean {
  return updateDex(d => {
    for (const form of forms) {
      recordCaught(d, form, place);
      if (!(d.evolved ??= []).includes(form)) d.evolved.push(form);
    }
  });
}

/** 冒險中收到的夥伴：記下體型紀錄 */
export const recordSizes = (mons: readonly Mon[]) => updateDex(d => { for (const m of mons) recordSize(d.sizes ??= {}, m.form, m.size); });
export const markSeen = (form: string, place?: ZoneId | 'port') => updateDex(d => recordDiscovery(d, form, place));
export const markCaught = (form: string, place?: ZoneId | 'port') => updateDex(d => recordCaught(d, form, place));

// ── 商店 ──
// ── 攜帶道具 ──
/** 隨機一個攜帶道具（盡量不跟身上已有的重複） */
export function randomHeld(run: RunState, exclude: HeldId[] = []): HeldId {
  const have = new Set<HeldId>([...(run.heldBag ?? []), ...run.party.map((m) => m.held).filter((x): x is HeldId => !!x), ...exclude]);
  const pool = HELD_IDS.filter((h) => !have.has(h));
  const from = pool.length ? pool : HELD_IDS;
  return from[Math.floor(next(run.rng) * from.length)];
}
export function giveHeld(run: RunState, id: HeldId = randomHeld(run)): HeldId {
  (run.heldBag ??= []).push(id);
  return id;
}
/** 裝上（或換下）攜帶道具；id = null 代表卸下 */
export function equipHeld(run: RunState, m: Mon, id: HeldId | null) {
  const bag = (run.heldBag ??= []);
  if (id) { const i = bag.indexOf(id); if (i < 0) return; bag.splice(i, 1); }
  if (m.held) bag.push(m.held);
  m.held = id ?? undefined;
}
/** 營地特訓：活著的夥伴各獲得大約 0.8 級的經驗 */
export function campTrain(run: RunState): string {
  const ups: string[] = [];
  for (const m of run.party) {
    if (m.hp <= 0) continue;
    const before = m.lv;
    gainXp(m, Math.floor(xpToNext(m.lv) * 0.8), run.zone);
    if (m.lv > before) ups.push(`${FORMS[m.form].name} Lv${m.lv}`);
  }
  return `夥伴們在沙灘上練習到天黑。${ups.length ? `升級了：${ups.join('、')}！` : '大家都進步了一些。'}`;
}
/** 營地探索：找到攜帶道具或寶箱 */
export function campSearch(run: RunState): string {
  if (next(run.rng) < 0.55) { const h = giveHeld(run); return `在小島的岩縫裡找到了「${HELD[h].name}」！${HELD[h].desc}`; }
  const l = rollTreasure(run, 'treasure');
  return `在沙灘上挖到一個小箱子……${l.text}`;
}
export const SHOP_REFRESH = 20;
const shopKey = (run: RunState) => `${run.zone}-${run.zoneNo}-${run.station}`;
/** 這間商店今天賣的攜帶道具（每間店 2 樣，可以花貝殼幣換一批） */
export function shopHeld(run: RunState): HeldId[] {
  if (run.shopStock?.key !== shopKey(run)) {
    const a = randomHeld(run), b = randomHeld(run, [a]);
    run.shopStock = { key: shopKey(run), held: [a, b], refreshes: 0 };
  }
  return run.shopStock.held;
}
export const refreshCost = (run: RunState) => SHOP_REFRESH * (1 + (run.shopStock?.refreshes ?? 0));
export function refreshShop(run: RunState): boolean {
  shopHeld(run);
  const cost = refreshCost(run);
  if (run.shells < cost) return false;
  run.shells -= cost;
  const st = run.shopStock!;
  const a = randomHeld(run, st.held), b = randomHeld(run, [...st.held, a]);
  st.held = [a, b]; st.refreshes++;
  return true;
}
export function buyHeld(run: RunState, id: HeldId): boolean {
  const st = run.shopStock, price = heldPrice(run, id);
  if (!st || run.shells < price) return false;
  const i = st.held.indexOf(id); if (i < 0) return false;
  run.shells -= price; st.held.splice(i, 1); giveHeld(run, id);
  return true;
}

export interface ShopItem { id: string; name: string; desc: string; price: number; buy: (run: RunState) => void }
export const priceOf = (run: RunState, it: ShopItem) => Math.round(it.price * priceMul(run));
export const heldPrice = (run: RunState, id: HeldId) => Math.round(HELD[id].price * priceMul(run));
export const SHOP: ShopItem[] = [
  { id: 'bait', name: '捕捉餌', desc: '收服夥伴時消耗 1 個。', price: 30, buy: (r) => { r.catchBait++; } },
  { id: 'star', name: '星光餌', desc: '會引來大魚，有機會是 S 級。', price: 90, buy: (r) => { r.lures.star++; } },
  { id: 'legend', name: '傳說餌', desc: '會引來大魚，有機會是 SSR 傳說級。', price: 220, buy: (r) => { r.lures.legend++; } },
  { id: 'potion', name: '海藻藥膏', desc: '回復 50% HP。', price: 18, buy: (r) => { r.items.potion++; } },
  { id: 'superpotion', name: '珍珠精華', desc: '回復全部 HP 並治癒異常。', price: 45, buy: (r) => { r.items.superpotion++; } },
  { id: 'revive', name: '復甦貝', desc: '使倒下的夥伴復活。', price: 40, buy: (r) => { r.items.revive++; } },
  { id: 'lifestone', name: '生命石', desc: '戰鬥中全隊倒下時，讓全隊以 50% HP 復活，可以繼續戰鬥或逃跑。', price: 120, buy: (r) => { r.lifeStones = (r.lifeStones ?? 0) + 1; } },
];

// ── 背包：戰鬥外使用道具 ──
/** 這個道具能不能對這隻夥伴使用（戰鬥外） */
export function canUseOutside(m: Mon, item: ItemId): boolean {
  const mx = maxHp(m);
  if (item === 'revive') return m.hp <= 0;
  if (item === 'potion') return m.hp > 0 && m.hp < mx;
  if (item === 'superpotion') return m.hp > 0 && (m.hp < mx || !!m.status);
  return false; // 能量海膽只能在戰鬥中用
}
export function applyItemOutside(run: RunState, item: ItemId, idx: number): string {
  const m = run.party[idx], mx = maxHp(m), name = formOf(m).name;
  if (!run.items[item] || !canUseOutside(m, item)) return '';
  run.items[item]--;
  if (item === 'revive') { m.hp = Math.floor(mx / 2); m.status = null; return `${name} 復活了！`; }
  const amt = item === 'potion' ? Math.min(mx - m.hp, Math.floor(mx / 2)) : mx - m.hp;
  m.hp += amt;
  if (item === 'superpotion') m.status = null;
  return `${name} 回復了 ${amt} HP${item === 'superpotion' ? '，異常狀態也治好了' : ''}。`;
}

// ── 超特殊事件：神之手 ──
export const GODHAND_CHANCE = 0.005;
export interface GodHandEvent { boss: string; lv: number; need: [Rarity, Rarity]; stage: 'offer' | 'ask' | 'fight' | 'won' | 'lost' | 'took' | 'left'; text?: string; introSeen?: boolean }
/** 打倒霸主時擲骰：神之手要的兩隻夥伴的稀有度組合 */
export function rollGodHand(run: RunState, boss: string, lv: number): GodHandEvent {
  const pick = () => weighted(run.rng, [['N', 30], ['B', 35], ['A', 25], ['S', 10]] as [Rarity, number][]);
  const a = pick(), b = pick();
  const order: Rarity[] = ['S', 'A', 'B', 'N'];
  const need = [a, b].sort((x, y) => order.indexOf(x) - order.indexOf(y)) as [Rarity, Rarity];
  return { boss, lv, need, stage: 'offer' };
}
/** 選的兩隻剛好符合神之手要的稀有度嗎 */
export function godHandMatch(need: [Rarity, Rarity], picked: Mon[]): boolean {
  if (picked.length !== 2) return false;
  const have = picked.map((m) => FORMS[m.form].rarity).sort().join(), want = [...need].sort().join();
  return have === want;
}
