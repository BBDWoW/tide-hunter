import { originMoves } from './origin';
import { GODHAND_COMPANION_BASIC, GODHAND_COMPANION_LOVE, GODHAND_COMPANION_STAY, GODHAND_HIT_DAMAGE, GODHAND_HIT_MAX } from './godhand';
import { MOXU_EXCHANGE } from './moxu';
// 技能資料。cost = 能量消耗（每回合 +1，上限 5，戰鬥開始時有 2 點）
import { gelMoves } from './gels';
import type { Elem } from './types';

export type StatusId = 'burn' | 'para' | 'poison' | 'freeze' | 'glitch' | 'collapse' | 'sleep' | 'blind' | 'bleed';
export type StatKey = 'atk' | 'def' | 'spd';

// 場地／天候：同一時間只會有一種，持續數回合，對雙方都有效
export type FieldId = 'tide' | 'lava' | 'fog' | 'storm' | 'aurora' | 'grid' | 'grove' | 'abyss';
export const FIELDS: Record<FieldId, { name: string; desc: string; color: string }> = {
  tide: { name: '漲潮', desc: '水屬性技能威力 ×1.5，火屬性技能威力 ×0.5。', color: '#3a9be0' },
  lava: { name: '熔岩地面', desc: '火屬性技能威力 ×1.2；非火、非岩屬性每回合受到 1/16 傷害。', color: '#e2512a' },
  fog: { name: '濃霧', desc: '除了暗屬性之外，所有攻擊的命中率 ×0.8。', color: '#8a93a8' },
  storm: { name: '雷暴雲', desc: '電屬性技能威力 ×1.5。', color: '#d8b21a' },
  aurora: { name: '極光', desc: '冰、飛屬性技能威力 ×1.3，額外疊加寒氣的機率加倍。', color: '#7fd8e8' },
  grid: { name: '資料網格', desc: '數碼屬性技能威力 ×1.5，資料錯亂機率加倍。', color: '#1fae9a' },
  grove: { name: '聖林', desc: '草屬性技能威力 ×1.5；每回合雙方回復 1/16 HP（草屬性 1/8）。', color: '#4caf50' },
  abyss: { name: '深淵', desc: '暗屬性技能威力 ×1.5；暗屬性以外的攻擊命中率 ×0.85。', color: '#5b3a9a' },
};

export interface SkillEffect {
  pivot?: 'stages' | 'shield' | 'attack';
  shieldMult?: number;
  pierce?: number;
  status?: { id: StatusId; chance: number; self?: boolean };
  stat?: { key: StatKey; delta: number; self: boolean; chance?: number };
  heal?: number; // 回復自身最大 HP 的比例
  drain?: number; // 造成傷害的比例轉為回復
  shield?: number; // 護盾：自身最大 HP 的比例
  priority?: number;
  multi?: [number, number]; // 連擊次數範圍
  energy?: number; // 額外獲得能量
  selfSleep?: number; // 使用後自己睡著幾回合（睡著時防禦 +1）
  // ── M3 新機制 ──
  vsStatus?: number; // 對手有任何異常狀態時，威力倍率
  chain?: { id: StatusId; mult?: number; crit?: boolean }; // 異常連鎖：對手是這個狀態時威力提升／必定暴擊
  lowHp?: number; // HP 越低威力越高：威力 ×(1 + lowHp × 已損失 HP 比例)
  steal?: number; // 命中後偷走對手的能量
  charge?: boolean; // 蓄力：下一次攻擊威力 ×2
  lockOn?: boolean; // 鎖定：下一次攻擊必定命中且暴擊
  field?: { id: FieldId; turns: number }; // 展開場地
  counter?: number; // 本回合受到攻擊時，把傷害的這個比例反彈回去
  trap?: number; // 在對手場地布下暗礁，持續回合數
  recoil?: number; // 自己受到造成傷害的這個比例
  selfKO?: boolean; // 使用後自己倒下
  cleanse?: boolean; // 治癒自己的異常狀態
}

export interface Skill {
  id: string;
  name: string;
  elem: Elem | null; // null = 無屬性
  power: number; // 0 = 變化技
  cost: number;
  acc: number; // 命中 0–100
  desc: string;
  fx?: SkillEffect;
  anim?: 'hit' | 'beam' | 'splash' | 'buff' | 'heal';
}

const S: Skill[] = [
  ...gelMoves, ...originMoves,
  { id:'mi_brew', name:'毒液發酵', elem:'water', power:0, cost:1, acc:100, anim:'buff', fx:{heal:.25,stat:{key:'def',delta:1,self:true}}, desc:'自身增加 3 層中毒，回復最大生命的 25%，防禦提升 1 階。' },
  { id:'mi_sap', name:'黏液侵蝕', elem:'water', power:65, cost:2, acc:100, anim:'beam', desc:'自身中毒時，回復實際傷害的 80%。' },
  { id:'mi_melt', name:'深海溶解', elem:'water', power:90, cost:3, acc:100, anim:'splash', desc:'對手已中毒時，威力提升至 135，並使其防禦降低 1 階。' },
  { id:'mi_release', name:'劇毒解放', elem:'water', power:0, cost:0, acc:100, anim:'splash', desc:'每次施放，本場生命上限降低原始值的 10%。消耗自身所有毒層，每層造成對手最大生命 5% 的傷害，護盾可抵擋。回復等同對手損失的生命。' },
  { id:'bing_volley', name:'冰晶連射', elem:'ice', power:28, cost:2, acc:100, anim:'hit', fx:{multi:[2,4]}, desc:'連擊 2～4 次，每擊附加 1 層寒氣。使用後冷卻 1 回合。' },
  { id:'bing_glide', name:'寒霜滑行', elem:'ice', power:0, cost:1, acc:100, anim:'buff', fx:{stat:{key:'spd',delta:2,self:true}}, desc:'速度提升 2 階，下一次攻擊必定命中。' },
  { id:'bing_pierce', name:'極寒穿刺', elem:'ice', power:110, cost:3, acc:100, anim:'beam', desc:'無視對手 30% 防禦。對冰凍目標威力提高至 170。' },
  { id:'bing_zero', name:'絕對零度', elem:'ice', power:0, cost:0, acc:100, anim:'splash', desc:'每次施放，本場生命上限降低原始值的 10%。使對手冰凍，接連 2 次無法出招，冰屬性也會被凍住。對手防禦降低 2 階，自身獲得最大生命 20% 的護盾。' },
  { id: 'baton', name: '接力', elem: 'fly', power: 0, cost: 2, acc: 100, desc: '換人，將攻防速各自的正強化階級交給隊友一半，無條件進位。', fx: { pivot: 'stages' }, anim: 'buff' },
  { id: 'tide_exit', name: '潮汐撤退', elem: 'water', power: 60, cost: 2, acc: 100, desc: '命中後換上指定隊友。沒有可替換的隊友時仍可攻擊。', fx: { pivot: 'attack' }, anim: 'hit' },
  { id: 'pursue', name: '追獵', elem: 'dark', power: 55, cost: 2, acc: 100, desc: '對手選擇換人或換人招式時，離場前搶先攻擊，威力加倍。', anim: 'hit' },
  { id: 'ward_pass', name: '守護交接', elem: 'water', power: 0, cost: 1, acc: 100, desc: '換人，將剩餘普通護盾的 50% 交給指定隊友。', fx: { pivot: 'shield' }, anim: 'buff' },
  { id: 'spark_bank', name: '蓄電衝擊', elem: 'elec', power: 45, cost: 1, acc: 100, desc: '命中回復 2 能量。每溢出 1 點，獲得最大 HP 10% 的護盾，取較高值。', anim: 'beam' },
  { id: 'surge_dump', name: '傾海一擊', elem: 'water', power: 80, cost: 2, acc: 100, desc: '至少 2 能量，耗盡所有能量。每多 1 點威力加 25，最高 155。', anim: 'splash' },
  { id: 'last_ember', name: '餘燼逆襲', elem: 'fire', power: 30, cost: 1, acc: 100, desc: '出招前每缺 1 能量，威力加 15，最高 90。', anim: 'hit' },
  { id:'ps_leaf', name:'芽刃', elem:'grass', power:45, cost:0, acc:100, anim:'beam', desc:'射出銳利的新芽。' },
  { id:'ps_pulse', name:'數碼脈衝', elem:'data', power:65, cost:1, acc:100, anim:'beam', desc:'20% 機率使對手防禦降低 1 階。', fx:{stat:{key:'def',delta:-1,self:false,chance:.2}} },
  { id:'ps_thorn', name:'荊棘穿刺', elem:'grass', power:85, cost:2, acc:95, anim:'hit', desc:'回復實際傷害的 25%。', fx:{drain:.25} },
  { id:'ps_break', name:'資料崩解', elem:'data', power:105, cost:3, acc:90, anim:'beam', desc:'30% 機率削減對手 1 點能量。' },
  { id:'ps_grow', name:'永續演算', elem:'grass', power:0, cost:2, acc:100, anim:'heal', desc:'連續 4 回合結束時回復最大 HP 的 12%，重複使用刷新時間。' },
  { id:'ps_root', name:'根源竊取', elem:'data', power:30, cost:3, acc:100, anim:'beam', desc:'必中，吸取對手最大 HP 的 30%，回復實際傷害，每場限 3 次。' },
  { id:'ps_virus', name:'腐化病毒', elem:'data', power:120, cost:2, acc:50, anim:'beam', desc:'命中後附加中毒與灼傷各 3 回合。' },
  { id:'ps_will', name:'生命傳承', elem:'grass', power:0, cost:0, acc:100, anim:'buff', desc:'犧牲自己，將力量分給存活的隊友。' },
  { id:'soul_claw', name:'剝皮爪', elem:'dark', power:10, acc:100, cost:0, anim:'hit', desc:'直傷 10，造成流血兩回合。' },
  { id:'soul_cut', name:'失魂', elem:'dark', power:30, acc:100, cost:0, anim:'beam', desc:'造成對手最大生命 30% 的直傷（最多 100），對手傷害與生命降低 10%。每場限五次。' },
  { id:'soul_sick', name:'噁腥你', elem:'dark', power:0, acc:100, cost:0, anim:'splash', desc:'無法行動一回合，噁心使攻擊有 20% 機率失效。' },
  { id:'soul_wash', name:'血洗', elem:'dark', power:20, acc:100, cost:0, anim:'splash', desc:'消耗最大生命 20%，必定命中，造成對手最大生命 20% 傷害。' },
  { id:'soul_lost', name:'失魂', elem:'dark', power:0, acc:100, cost:0, anim:'beam', desc:'每 6 回合有 20% 機率使敵方傷害與生命減半，無法行動一回合。' },
  { id:'soul_claim', name:'取魂', elem:'dark', power:0, acc:100, cost:0, anim:'beam', desc:'每 10 回合有 10% 機率即死，吸收最大生命與攻擊。本場限三次。' },
  { id: 'bell_hit', name: '銅鐘震盪', elem: 'ice', power: 45, cost: 0, acc: 100, desc: '命中獲得一層鐘鳴。', anim: 'hit' },
  { id: 'bell_mute', name: '靜默領域', elem: 'dark', power: 0, cost: 2, acc: 100, desc: '對手下一回合不能使用耗能招式。', anim: 'beam' },
  { id: 'bell_wall', name: '青銅壁壘', elem: 'ice', power: 0, cost: 2, acc: 100, desc: '護盾為最大生命的 25%，每層鐘鳴加 3%，最高 40%。不消耗鐘鳴，破盾反擊自身最大生命的 20%。', fx: { shield: .25 }, anim: 'buff' },
  { id: 'bell_repeat', name: '千年回音', elem: 'dark', power: 32, cost: 1, acc: 100, desc: '以七成威力重播上次一般攻擊招式。', anim: 'splash' },
  { id: 'cloud_wing', name: '雲翼拍擊', elem: 'fly', power: 40, cost: 0, acc: 100, desc: '速度 +1。', fx: { stat: { key: 'spd', delta: 1, self: true } }, anim: 'hit' },
  { id: 'cloud_dew', name: '晨曦甘露', elem: 'ice', power: 0, cost: 2, acc: 100, desc: '全隊存活夥伴各回復最大生命的 15%，每層雲氣再加 5%，最高 30%。', anim: 'heal' },
  { id: 'cloud_reverse', name: '天空逆流', elem: 'fly', power: 0, cost: 1, acc: 100, desc: '將自身能力下降轉移給對手。滿 3 層雲氣時，另解除自身異常狀態。', anim: 'beam' },
  { id: 'cloud_dive', name: '穿雲俯衝', elem: 'fly', power: 38, cost: 2, acc: 100, desc: '消耗所有雲氣，每層追加一擊。', anim: 'hit' },
  { id: 'bone_bite', name: '磷火撕咬', elem: 'fire', power: 35, cost: 0, acc: 100, desc: '命中造成不會自然消退的灼傷。', anim: 'hit' },
  { id: 'bone_drain', name: '白骨汲取', elem: 'dark', power: 78, cost: 2, acc: 100, desc: '回復造成傷害的 40%。', fx: { drain: .4 }, anim: 'beam' },
  { id: 'bone_bind', name: '亡魂纏繞', elem: 'dark', power: 0, cost: 1, acc: 100, desc: '對手接下來兩回合無法換人。', anim: 'beam' },
  { id: 'bone_offer', name: '燃骨獻祭', elem: 'fire', power: 0, cost: 1, acc: 100, desc: '消耗最大生命 20%，至少留 1，攻擊 +2。', fx: { stat: { key: 'atk', delta: 2, self: true } }, anim: 'buff' },
  { id: 'gaze_ray', name: '緋紅射線', elem: 'dark', power: 48, cost: 0, acc: 100, desc: '必定命中。', anim: 'beam' },
  { id: 'gaze_drain', name: '黑夜侵蝕', elem: 'water', power: 55, cost: 1, acc: 100, desc: '命中偷取 1 能量。偷取成功時，深淵凝視每回合可額外疊 1 層。', fx: { steal: 1 }, anim: 'beam' },
  { id: 'gaze_fear', name: '恐懼投影', elem: 'dark', power: 0, cost: 2, acc: 100, desc: '對手攻擊、防禦各 −1。', anim: 'splash' },
  { id: 'gaze_peek', name: '深淵窺視', elem: 'dark', power: 0, cost: 1, acc: 100, desc: '下回合閃避 +30%，可看見對手已選的行動。', anim: 'buff' },
  { id: 'time_cut', name: '時光斬擊', elem: 'data', power: 48, cost: 0, acc: 100, desc: '命中獲得一枚碎片。', anim: 'hit' },
  { id: 'time_back', name: '時間回溯', elem: 'data', power: 0, cost: 1, acc: 100, desc: '消耗兩枚碎片，回復至上回合開始時的生命。', anim: 'heal' },
  { id: 'time_stop', name: '時間停滯', elem: 'data', power: 0, cost: 3, acc: 100, desc: '消耗三枚碎片，對手下回合無法行動。', anim: 'beam' },
  { id: 'time_future', name: '未來打擊', elem: 'elec', power: 85, cost: 2, acc: 100, desc: '下回合結束時追加本次傷害。', anim: 'beam' },

  { id: 'oracle_tide', name: '三卜鎮潮', elem: 'spirit', power: 85, cost: 0, acc: 100, desc: '消耗三道刻紋，以當下的防禦代替攻擊計算傷害。', anim: 'splash' },
  { id: 'oracle_shell', name: '岩甲破浪', elem: 'rock', power: 65, cost: 1, acc: 100, desc: '用厚重岩甲劈開浪頭，正面撞擊對手。', anim: 'hit' },
  { id: 'oracle_reflux', name: '龜紋回潮', elem: 'spirit', power: 95, cost: 2, acc: 95, desc: '讓龜甲上的刻紋化作一道潮波，轟向對手。', anim: 'beam' },
  { id: 'moxu_sun_glaive', name: '曜日斷海', elem: 'fire', power: 65, cost: 0, acc: 100, desc: '金藍潮刃橫掃對手，30% 機率使其灼傷。', fx: { status: { id: 'burn', chance: 0.3 } }, anim: 'beam' },
  { id: 'moxu_moon_prison', name: '玄月鎖潮', elem: 'ice', power: 76, cost: 1, acc: 100, desc: '七道月晶合攏，命中時降低對手速度 1 階。', fx: { stat: { key: 'spd', delta: -1, self: false } }, anim: 'beam' },
  { id: 'moxu_eight_domains', name: '八域天潮', elem: 'water', power: 28, cost: 2, acc: 95, desc: '八域潮水疊成三重浪，連續攻擊 3 次。', fx: { multi: [3, 3] }, anim: 'splash' },
  { id: MOXU_EXCHANGE, name: '偷天換日', elem: 'dark', power: 0, cost: 0, acc: 100, desc: '交換雙方當前的 HP 與能量，不超過各自上限。', anim: 'beam' },
  { id: 'moxu_convergence', name: '日月同天・萬海歸寂', elem: 'dark', power: 100, cost: 0, acc: 100, desc: '每 5 回合施放一次，必定命中。目標的最大 HP、攻擊、防禦與速度各降低 10%，本場可累加至 90%。', anim: 'splash' },
  // 無屬性
  { id: 'tackle', name: '撞擊', elem: null, power: 40, cost: 0, acc: 100, desc: '用身體撞向對手。', anim: 'hit' },
  { id: 'harden', name: '硬化', elem: null, power: 0, cost: 1, acc: 100, desc: '提高自己的防禦。', fx: { stat: { key: 'def', delta: 1, self: true } }, anim: 'buff' },
  { id: 'roar', name: '咆哮', elem: null, power: 0, cost: 1, acc: 100, desc: '提高自己的攻擊。', fx: { stat: { key: 'atk', delta: 1, self: true } }, anim: 'buff' },
  { id: 'focus', name: '凝神', elem: null, power: 0, cost: 0, acc: 100, desc: '額外獲得 2 點能量。', fx: { energy: 2 }, anim: 'buff' },
  { id: 'bubbleguard', name: '泡沫護盾', elem: null, power: 0, cost: 1, acc: 100, desc: '產生最大 HP 25% 的護盾。', fx: { shield: 0.25 }, anim: 'buff' },
  // 水
  { id: 'watergun', name: '水槍', elem: 'water', power: 40, cost: 0, acc: 100, desc: '命中後潮濕兩回合，可接泡沫、水之波動、電招或冰招。', anim: 'splash' },
  { id: 'bubble', name: '泡沫', elem: 'water', power: 40, cost: 1, acc: 100, desc: '30% 降速。消耗潮濕可必定降速並回復一點能量。', fx: { stat: { key: 'spd', delta: -1, self: false, chance: 0.3 } }, anim: 'splash' },
  { id: 'waterpulse', name: '水之波動', elem: 'water', power: 60, cost: 2, acc: 100, desc: '20% 降低攻擊。消耗潮濕提高35%威力。', fx: { stat: { key: 'atk', delta: -1, self: false, chance: 0.2 } }, anim: 'beam' },
  { id:'ancient_call',name:'遠古潮鳴',elem:'water',power:95,cost:0,acc:100,desc:'古代霸主的鳴聲使對手速度降低一階。',fx:{stat:{key:'spd',delta:-1,self:false,chance:1}},anim:'splash' },
  { id: 'tidewave', name: '浪擊', elem: 'water', power: 75, cost: 2, acc: 95, desc: '對速度下降的對手威力提高25%。', anim: 'splash' },
  { id: 'surge', name: '潮湧', elem: 'water', power: 0, cost: 2, acc: 100, desc: '回復最大 HP 的 35%。', fx: { heal: 0.35 }, anim: 'heal' },
  { id: 'bubblebarrage', name: '泡泡連射', elem: 'water', power: 22, cost: 1, acc: 95, desc: '連續攻擊 2–4 次。', fx: { multi: [2, 4] }, anim: 'splash' },
  { id: 'whalecry', name: '鯨嘯', elem: 'water', power: 95, cost: 3, acc: 90, desc: '巨大的聲波，30% 使對手麻痺。', fx: { status: { id: 'para', chance: 0.3 } }, anim: 'beam' },
  // 火
  { id: 'ember', name: '火花', elem: 'fire', power: 40, cost: 0, acc: 100, desc: '10% 使對手灼傷。', fx: { status: { id: 'burn', chance: 0.1 } }, anim: 'hit' },
  { id: 'flamebite', name: '灼熱咬', elem: 'fire', power: 70, cost: 2, acc: 95, desc: '30% 使對手灼傷。', fx: { status: { id: 'burn', chance: 0.3 } }, anim: 'hit' },
  { id: 'blaze', name: '爆炎', elem: 'fire', power: 100, cost: 3, acc: 85, desc: '猛烈的爆炸火焰。', anim: 'beam' },
  { id: 'heatup', name: '升溫', elem: 'fire', power: 0, cost: 1, acc: 100, desc: '攻擊大幅提高。', fx: { stat: { key: 'atk', delta: 2, self: true } }, anim: 'buff' },
  // 草
  { id: 'leafblade', name: '葉刃', elem: 'grass', power: 40, cost: 0, acc: 100, desc: '用葉片切割對手。', anim: 'hit' },
  { id: 'vinebind', name: '纏藤', elem: 'grass', power: 35, cost: 1, acc: 100, desc: '降低對手速度。', fx: { stat: { key: 'spd', delta: -1, self: false } }, anim: 'hit' },
  { id: 'photosynth', name: '光合作用', elem: 'grass', power: 0, cost: 2, acc: 100, desc: '回復最大 HP 的 30%。', fx: { heal: 0.3 }, anim: 'heal' },
  { id: 'thornburst', name: '棘刺爆', elem: 'grass', power: 85, cost: 3, acc: 95, desc: '50% 傷害穿透普通護盾。20% 使對手中毒。', fx: { pierce: .5, status: { id: 'poison', chance: 0.2 } }, anim: 'beam' },
  { id: 'sporecloud', name: '孢子雲', elem: 'grass', power: 0, cost: 1, acc: 85, desc: '使對手中毒。', fx: { status: { id: 'poison', chance: 1 } }, anim: 'splash' },
  // 電
  { id: 'zap', name: '電擊', elem: 'elec', power: 40, cost: 0, acc: 100, desc: '10% 使對手麻痺。', fx: { status: { id: 'para', chance: 0.1 } }, anim: 'beam' },
  { id: 'paralywave', name: '麻痺波', elem: 'elec', power: 0, cost: 1, acc: 90, desc: '使對手麻痺。', fx: { status: { id: 'para', chance: 1 } }, anim: 'beam' },
  { id: 'thunder', name: '雷霆', elem: 'elec', power: 95, cost: 3, acc: 85, desc: '20% 使對手麻痺。', fx: { status: { id: 'para', chance: 0.2 } }, anim: 'beam' },
  { id: 'luresnap', name: '誘光咬', elem: 'elec', power: 70, cost: 2, acc: 100, desc: '用發光誘餌引誘後咬擊，必定命中。', anim: 'hit' },
  // 飛
  { id: 'peck', name: '啄擊', elem: 'fly', power: 40, cost: 0, acc: 100, desc: '用嘴啄擊對手。', anim: 'hit' },
  { id: 'gust', name: '疾風', elem: 'fly', power: 50, cost: 1, acc: 100, desc: '先制攻擊。', fx: { priority: 1 }, anim: 'splash' },
  { id: 'divebomb', name: '俯衝', elem: 'fly', power: 85, cost: 2, acc: 90, desc: '從高空俯衝撞擊。', anim: 'hit' },
  // 岩
  { id: 'pebble', name: '碎石', elem: 'rock', power: 40, cost: 0, acc: 100, desc: '丟出碎石。', anim: 'hit' },
  { id: 'rockslide', name: '岩崩', elem: 'rock', power: 80, cost: 2, acc: 90, desc: '對普通護盾造成 150% 傷害。', fx: { shieldMult: 1.5 }, anim: 'hit' },
  { id: 'starshard', name: '星砂彈', elem: 'rock', power: 30, cost: 1, acc: 100, desc: '30% 降低對手速度。', fx: { stat: { key: 'spd', delta: -1, self: false, chance: 0.3 } }, anim: 'splash' },
  // 冰
  { id: 'icepebble', name: '冰礫', elem: 'ice', power: 40, cost: 0, acc: 100, desc: '10% 機率額外附加 1 層寒氣。', fx: { status: { id: 'freeze', chance: 0.1 } }, anim: 'hit' },
  // 暗
  { id: 'darkbite', name: '暗咬', elem: 'dark', power: 45, cost: 0, acc: 100, desc: '從陰影中咬擊。', anim: 'hit' },
  { id: 'bonecurse', name: '骨咒', elem: 'dark', power: 0, cost: 1, acc: 90, desc: '使對手中毒並降低攻擊。', fx: { status: { id: 'poison', chance: 1 }, stat: { key: 'atk', delta: -1, self: false } }, anim: 'beam' },
  { id: 'soulsip', name: '吸魂', elem: 'dark', power: 60, cost: 2, acc: 100, desc: '回復造成傷害的 50%。', fx: { drain: 0.5 }, anim: 'beam' },
  { id: 'abyssmaw', name: '深淵巨口', elem: 'dark', power: 90, cost: 3, acc: 90, desc: '吞噬一切的大口。', anim: 'hit' },
  // 專屬
  { id: 'azuretide', name: '蒼龍潮嘯', elem: 'water', power: 110, cost: 3, acc: 95, desc: '傳說之龍的潮嘯，回復造成傷害的 30%。', fx: { drain: 0.3 }, anim: 'beam' },
  // ── 補強飛、草、冰屬性的技能 ──
  { id: 'featherveil', name: '羽翼護壁', elem: 'fly', power: 0, cost: 1, acc: 100, desc: '張開羽翼擋在身前，產生最大 HP 25% 的護盾。', fx: { shield: 0.25 }, anim: 'buff' },
  { id: 'aircutter', name: '風刃連斬', elem: 'fly', power: 30, cost: 1, acc: 95, desc: '甩出一串風刃，連續攻擊 2–3 次。', fx: { multi: [2, 3] }, anim: 'splash' },
  { id: 'skyfall', name: '流星墜', elem: 'fly', power: 115, cost: 3, acc: 90, desc: '從雲層上方全速墜落，自己也會受到傷害的 1/4。', fx: { recoil: 0.25 }, anim: 'hit' },
  { id: 'thornarmor', name: '荊棘鎧', elem: 'grass', power: 0, cost: 1, acc: 100, desc: '先制。全身長出尖刺，本回合受到攻擊時，把 50% 的傷害反彈回去。', fx: { priority: 2, counter: 0.5 }, anim: 'buff' },
  { id: 'drainvine', name: '吸藤', elem: 'grass', power: 70, cost: 2, acc: 100, desc: '藤蔓纏住對手吸取養分，回復造成傷害的 30%。', fx: { drain: 0.3 }, anim: 'beam' },
  { id: 'petalstorm', name: '花瓣風暴', elem: 'grass', power: 100, cost: 3, acc: 95, desc: '捲起漫天花瓣的暴風，20% 使對手致盲。', fx: { status: { id: 'blind', chance: 0.2 } }, anim: 'splash' },
  { id: 'icewall', name: '冰牆', elem: 'ice', power: 0, cost: 1, acc: 100, desc: '在身前立起一道冰牆，產生最大 HP 30% 的護盾。', fx: { shield: 0.3 }, anim: 'buff' },
  { id: 'blizzard', name: '暴風雪', elem: 'ice', power: 105, cost: 3, acc: 85, desc: '颳起遮天蔽日的暴風雪，20% 機率額外附加 1 層寒氣。', fx: { status: { id: 'freeze', chance: 0.2 } }, anim: 'splash' },
  // ── 統領者・潮汐默旭的專屬技能（只有祂會用） ──
  { id: 'moxu_choir', name: '萬潮鳴鐘', elem: 'water', power: 70, cost: 1, acc: 95, desc: '冠冕敲響三重潮鐘，低頻潮環直推目標。30% 使對手麻痺。', fx: { status: { id: 'para', chance: 0.3 } }, anim: 'beam' },
  { id: 'moxu_palace', name: '深宮潮葬', elem: 'dark', power: 80, cost: 2, acc: 95, desc: '深淵在敵人腳下張開，五座水晶碑向內合攏。50% 降低對手防禦。', fx: { stat: { key: 'def', delta: -1, self: false, chance: 0.5 } }, anim: 'hit' },
  { id: 'moxu_lens', name: '日輪裁潮', elem: 'water', power: 95, cost: 3, acc: 90, desc: '胸前日輪聚焦金光，雙股水流纏繞光束。', anim: 'beam' },
  { id: 'seagodbreath', name: '海神之息', elem: 'water', power: 90, cost: 2, acc: 100, desc: '吐出海神的氣息，回復造成傷害的 30%。', fx: { drain: 0.3 }, anim: 'beam' },
  { id: 'waterspout', name: '水龍捲', elem: 'water', power: 30, cost: 2, acc: 95, desc: '捲起水龍捲連續攻擊 2–4 次。', fx: { multi: [2, 4] }, anim: 'splash' },
  { id: 'dragonpulse', name: '龍之波動', elem: null, power: 90, cost: 2, acc: 95, desc: '龍的威壓化為衝擊波，20% 降低對手防禦。', fx: { stat: { key: 'def', delta: -1, self: false, chance: 0.2 } }, anim: 'beam' },
  { id: 'aurorawing', name: '極光之翼', elem: null, power: 0, cost: 2, acc: 100, desc: '展開極光羽翼：獲得 20% 護盾並提高速度。', fx: { shield: 0.2, stat: { key: 'spd', delta: 1, self: true } }, anim: 'buff' },
  { id: 'microquake', name: '微型地震', elem: 'rock', power: 45, cost: 1, acc: 100, desc: '小小的身體引發地面顫動。', anim: 'hit' },
  { id: 'wobble', name: '抖動', elem: 'water', power: 35, cost: 0, acc: 100, desc: '全身抖動甩出水花，20% 降低對手速度。', fx: { stat: { key: 'spd', delta: -1, self: false, chance: 0.2 } }, anim: 'splash' },
  { id: 'rollout', name: '翻滾', elem: 'rock', power: 25, cost: 1, acc: 90, desc: '縮成球滾過去，連續攻擊 2–3 次。', fx: { multi: [2, 3] }, anim: 'hit' },
  { id: 'microtoxin', name: '微型毒素', elem: null, power: 0, cost: 1, acc: 90, desc: '使對手中毒。', fx: { status: { id: 'poison', chance: 1 } }, anim: 'splash' },
  { id: 'bodyslam', name: '泰山壓頂', elem: null, power: 85, cost: 2, acc: 100, desc: '用巨大的身體壓上去，30% 使對手麻痺。', fx: { status: { id: 'para', chance: 0.3 } }, anim: 'hit' },
  { id: 'deepsleep', name: '超睡死', elem: null, power: 0, cost: 2, acc: 100, desc: '回復全部 HP 並治癒異常狀態，然後睡兩回合。睡著時防禦 +1。', fx: { heal: 1, selfSleep: 2 }, anim: 'heal' },
  { id: 'bigquake', name: '大地震', elem: 'rock', power: 100, cost: 3, acc: 100, desc: '一跺腳引發大地震。', anim: 'hit' },
  { id: 'stunslam', name: '猛烈擊暈', elem: 'rock', power: 70, cost: 2, acc: 95, desc: '狠狠一撞，30% 使對手麻痺。', fx: { status: { id: 'para', chance: 0.3 } }, anim: 'hit' },
  { id: 'megatoxin', name: '巨量毒素', elem: null, power: 0, cost: 2, acc: 95, desc: '使對手中毒並降低攻擊。', fx: { status: { id: 'poison', chance: 1 }, stat: { key: 'atk', delta: -1, self: false } }, anim: 'splash' },
  { id: 'hail', name: '冰雹', elem: 'ice', power: 25, cost: 1, acc: 95, desc: '降下冰雹，連續攻擊 2–3 次。', fx: { multi: [2, 3] }, anim: 'splash' },
  { id: 'frostfang', name: '霜牙', elem: 'ice', power: 65, cost: 2, acc: 95, desc: '用冰牙咬住，20% 機率額外附加 1 層寒氣。', fx: { status: { id: 'freeze', chance: 0.2 } }, anim: 'hit' },
  { id: 'icebeam', name: '冰凍光線', elem: 'ice', power: 90, cost: 3, acc: 100, desc: '射出極寒光線，10% 機率額外附加 1 層寒氣。', fx: { status: { id: 'freeze', chance: 0.1 } }, anim: 'beam' },
  { id: 'aurorabeam', name: '極光彈', elem: 'ice', power: 80, cost: 2, acc: 100, desc: '七彩極光的衝擊，30% 降低對手攻擊。', fx: { stat: { key: 'atk', delta: -1, self: false, chance: 0.3 } }, anim: 'beam' },
  { id: 'lavaflow', name: '熔岩流', elem: 'fire', power: 80, cost: 2, acc: 95, desc: '傾瀉熔岩，30% 使對手灼傷。', fx: { status: { id: 'burn', chance: 0.3 } }, anim: 'splash' },
  { id: 'eruption', name: '噴發', elem: 'fire', power: 110, cost: 3, acc: 90, desc: '火山般的猛烈噴發。', anim: 'beam' },
  { id: 'obsidianedge', name: '黑曜刃', elem: 'rock', power: 75, cost: 2, acc: 95, desc: '用黑曜石刃斬擊，30% 降低對手防禦。', fx: { stat: { key: 'def', delta: -1, self: false, chance: 0.3 } }, anim: 'hit' },
  { id: 'bitshot', name: '位元射擊', elem: 'data', power: 40, cost: 0, acc: 100, desc: '射出一串位元攻擊。', anim: 'beam' },
  { id: 'glitchwave', name: '錯亂波', elem: 'data', power: 0, cost: 1, acc: 90, desc: '資料錯亂 3 回合。30% 改用其他攻擊招式必中自己，累計 3 次轉為資料崩解。', fx: { status: { id: 'glitch', chance: 1 } }, anim: 'beam' },
  { id: 'datastorm', name: '資料風暴', elem: 'data', power: 95, cost: 3, acc: 90, desc: '狂暴的資料流，20% 使對手資料錯亂。', fx: { status: { id: 'glitch', chance: 0.2 } }, anim: 'beam' },
  { id: 'firewall', name: '防火牆', elem: null, power: 0, cost: 1, acc: 100, desc: '產生最大 HP 30% 的護盾。', fx: { shield: 0.3 }, anim: 'buff' },
  { id: 'stormfang', name: '霆牙爆', elem: 'elec', power: 110, cost: 3, acc: 90, desc: '帶著落雷的撕咬，30% 使對手麻痺。', fx: { status: { id: 'para', chance: 0.3 } }, anim: 'beam' },
  { id: 'crabcannon', name: '鉗砲', elem: 'water', power: 90, cost: 2, acc: 85, desc: '對普通護盾造成 200% 傷害。', fx: { shieldMult: 2 }, anim: 'beam' },
  // ── M3 新技能 ──
  // 無屬性
  { id: 'recklessram', name: '捨身衝撞', elem: null, power: 120, cost: 2, acc: 100, desc: '不顧一切地撞上去，自己也會受到傷害的 1/3。', fx: { recoil: 0.33 }, anim: 'hit' },
  { id: 'counterscale', name: '鏡面鱗', elem: null, power: 0, cost: 1, acc: 100, desc: '先制。本回合受到攻擊時，把 60% 的傷害反彈回去。', fx: { priority: 2, counter: 0.6 }, anim: 'buff' },
  { id: 'rendclaw', name: '裂爪', elem: null, power: 55, cost: 1, acc: 100, desc: '銳利的爪擊，30% 使對手流血。', fx: { status: { id: 'bleed', chance: 0.3 } }, anim: 'hit' },
  { id: 'purify', name: '淨化', elem: null, power: 0, cost: 1, acc: 100, desc: '治癒自己的異常狀態，並回復最大 HP 的 15%。', fx: { cleanse: true, heal: 0.15 }, anim: 'heal' },
  // 水
  { id: 'aquajet', name: '水流噴射', elem: 'water', power: 40, cost: 1, acc: 100, desc: '先制攻擊。', fx: { priority: 1 }, anim: 'splash' },
  { id: 'counterflow', name: '逆流', elem: 'water', power: 55, cost: 2, acc: 100, desc: 'HP 越低威力越高（最高 2.5 倍）。', fx: { lowHp: 1.5 }, anim: 'splash' },
  { id: 'tidecharge', name: '蓄潮', elem: 'water', power: 0, cost: 1, acc: 100, desc: '蓄積潮水的力量，下一次攻擊威力加倍。', fx: { charge: true }, anim: 'buff' },
  { id: 'hightide', name: '漲潮', elem: 'water', power: 0, cost: 2, acc: 100, desc: '場地變成「漲潮」5 回合：水屬性威力 ×1.5，火屬性威力 ×0.5。', fx: { field: { id: 'tide', turns: 5 } }, anim: 'splash' },
  { id: 'sharkrend', name: '鯊齒撕裂', elem: 'water', power: 80, cost: 2, acc: 95, desc: '35% 傷害穿透普通護盾。40% 使對手流血。', fx: { pierce: .35, status: { id: 'bleed', chance: 0.4 } }, anim: 'hit' },
  // 火
  { id: 'flareblitz', name: '烈焰衝鋒', elem: 'fire', power: 120, cost: 3, acc: 100, desc: '全身著火衝撞，自己受到傷害的 1/3，10% 使對手灼傷。', fx: { recoil: 0.33, status: { id: 'burn', chance: 0.1 } }, anim: 'hit' },
  { id: 'lavafloor', name: '熔岩地面', elem: 'fire', power: 0, cost: 2, acc: 100, desc: '場地變成「熔岩地面」5 回合：火屬性威力 ×1.2，非火、非岩屬性每回合受傷。', fx: { field: { id: 'lava', turns: 5 } }, anim: 'splash' },
  { id: 'coreburst', name: '爆裂熔核', elem: 'fire', power: 200, cost: 3, acc: 100, desc: '引爆體內的熔核，造成巨大傷害，但自己會倒下。', fx: { selfKO: true }, anim: 'beam' },
  { id: 'scorch', name: '焦灼', elem: 'fire', power: 55, cost: 1, acc: 100, desc: '對灼傷中的對手威力 ×2。', fx: { chain: { id: 'burn', mult: 2 } }, anim: 'hit' },
  // 草
  { id: 'venomstrike', name: '毒棘刺擊', elem: 'grass', power: 60, cost: 2, acc: 100, desc: '對中毒的對手威力 ×2。', fx: { chain: { id: 'poison', mult: 2 } }, anim: 'hit' },
  { id: 'sacredgrove', name: '聖林', elem: 'grass', power: 0, cost: 2, acc: 100, desc: '場地變成「聖林」5 回合：草屬性威力 ×1.5，每回合雙方回復 HP（草屬性回復更多）。', fx: { field: { id: 'grove', turns: 5 } }, anim: 'heal' },
  { id: 'seedleech', name: '寄生種子', elem: 'grass', power: 45, cost: 1, acc: 100, desc: '回復造成傷害的 50%。', fx: { drain: 0.5 }, anim: 'hit' },
  // 電
  { id: 'energydrain', name: '吸能觸手', elem: 'elec', power: 45, cost: 1, acc: 100, desc: '命中後偷走對手 1 點能量。', fx: { steal: 1 }, anim: 'beam' },
  { id: 'conduct', name: '導電', elem: 'elec', power: 65, cost: 2, acc: 100, desc: '對麻痺的對手必定擊中要害。', fx: { chain: { id: 'para', crit: true } }, anim: 'beam' },
  { id: 'flash', name: '閃光', elem: 'elec', power: 0, cost: 1, acc: 90, desc: '刺眼的強光使對手致盲（命中率減半，但打中時傷害 ×1.3，換下場時解除）。', fx: { status: { id: 'blind', chance: 1 } }, anim: 'beam' },
  { id: 'thunderstorm', name: '雷暴雲', elem: 'elec', power: 0, cost: 2, acc: 100, desc: '場地變成「雷暴雲」5 回合：電屬性威力 ×1.5。', fx: { field: { id: 'storm', turns: 5 } }, anim: 'beam' },
  // 飛
  { id: 'featherblade', name: '羽刃', elem: 'fly', power: 65, cost: 2, acc: 100, desc: '鋒利的羽毛斬擊，30% 使對手流血。', fx: { status: { id: 'bleed', chance: 0.3 } }, anim: 'hit' },
  { id: 'tailwind', name: '順風', elem: 'fly', power: 0, cost: 1, acc: 100, desc: '乘著順風，速度大幅提高。', fx: { stat: { key: 'spd', delta: 2, self: true } }, anim: 'buff' },
  { id: 'hurricane', name: '暴風', elem: 'fly', power: 110, cost: 3, acc: 80, desc: '狂暴的颶風，20% 使對手致盲。', fx: { status: { id: 'blind', chance: 0.2 } }, anim: 'splash' },
  // 岩
  { id: 'reefspikes', name: '暗礁', elem: 'rock', power: 0, cost: 1, acc: 100, desc: '在對手場地布下暗礁 4 回合：每回合受到傷害，換人上場時受到更多傷害。', fx: { trap: 4 }, anim: 'hit' },
  { id: 'sandtoss', name: '擲沙', elem: 'rock', power: 30, cost: 1, acc: 100, desc: '朝對手眼睛撒沙，50% 使對手致盲。', fx: { status: { id: 'blind', chance: 0.5 } }, anim: 'splash' },
  // 冰
  { id: 'iceshard', name: '冰刺', elem: 'ice', power: 40, cost: 1, acc: 100, desc: '先制攻擊。', fx: { priority: 1 }, anim: 'hit' },
  { id: 'frostcrack', name: '凍裂', elem: 'ice', power: 70, cost: 2, acc: 100, desc: '敲碎冰層，對冰凍中的對手威力 ×1.5。', fx: { chain: { id: 'freeze', mult: 1.5 } }, anim: 'hit' },
  { id: 'auroraveil', name: '極光', elem: 'ice', power: 0, cost: 2, acc: 100, desc: '場地變成「極光」5 回合：冰、飛屬性威力 ×1.3，額外疊加寒氣的機率加倍。', fx: { field: { id: 'aurora', turns: 5 } }, anim: 'beam' },
  // 暗
  { id: 'opportunist', name: '趁火打劫', elem: 'dark', power: 55, cost: 1, acc: 100, desc: '對有異常狀態的對手威力 ×2。', fx: { vsStatus: 2 }, anim: 'hit' },
  { id: 'shadowsneak', name: '影襲', elem: 'dark', power: 40, cost: 1, acc: 100, desc: '先制攻擊。', fx: { priority: 1 }, anim: 'hit' },
  { id: 'inkshot', name: '墨霧彈', elem: 'dark', power: 45, cost: 1, acc: 100, desc: '噴出墨汁，50% 使對手致盲。', fx: { status: { id: 'blind', chance: 0.5 } }, anim: 'splash' },
  { id: 'bloodtide', name: '血潮', elem: 'dark', power: 70, cost: 2, acc: 100, desc: '對流血的對手威力 ×1.5，並回復造成傷害的 30%。', fx: { chain: { id: 'bleed', mult: 1.5 }, drain: 0.3 }, anim: 'beam' },
  { id: 'seafog', name: '濃霧', elem: 'dark', power: 0, cost: 1, acc: 100, desc: '場地變成「濃霧」5 回合：除了暗屬性之外，攻擊命中率 ×0.8。', fx: { field: { id: 'fog', turns: 5 } }, anim: 'splash' },
  { id: 'bonerend', name: '骨刃', elem: 'dark', power: 65, cost: 2, acc: 100, desc: '用尖銳的骨頭劃開，40% 使對手流血。', fx: { status: { id: 'bleed', chance: 0.4 } }, anim: 'hit' },
  // 數碼
  { id: 'scanlock', name: '掃描鎖定', elem: 'data', power: 0, cost: 1, acc: 100, desc: '鎖定目標，下一次攻擊必定命中且擊中要害。', fx: { lockOn: true }, anim: 'buff' },
  { id: 'datagrid', name: '資料網格', elem: 'data', power: 0, cost: 2, acc: 100, desc: '場地變成「資料網格」5 回合：數碼屬性威力 ×1.5，資料錯亂機率加倍。', fx: { field: { id: 'grid', turns: 5 } }, anim: 'beam' },
  { id: 'crash', name: '程式崩潰', elem: 'data', power: 65, cost: 2, acc: 100, desc: '對資料錯亂的對手威力 ×1.6。', fx: { chain: { id: 'glitch', mult: 1.6 } }, anim: 'beam' },
  { id: 'virus', name: '病毒注入', elem: 'data', power: 50, cost: 1, acc: 100, desc: '注入病毒程式，30% 使對手中毒。', fx: { status: { id: 'poison', chance: 0.3 } }, anim: 'beam' },
  { id: 'selfdestruct', name: '自毀程序', elem: 'data', power: 170, cost: 3, acc: 100, desc: '啟動自毀程序，造成巨大傷害，但自己會倒下。', fx: { selfKO: true }, anim: 'beam' },
  // ── 第三片海域 ──
  { id: 'reboot', name: '系統重啟', elem: 'data', power: 0, cost: 2, acc: 100, desc: '重新啟動：治癒自己的異常狀態，並回復最大 HP 的 30%。', fx: { cleanse: true, heal: 0.3 }, anim: 'heal' },
  { id: 'engulf', name: '吞沒', elem: 'dark', power: 100, cost: 3, acc: 95, desc: '張開巨口吞沒一切，回復造成傷害的 30%。', fx: { drain: 0.3 }, anim: 'hit' },
  { id: 'abyssveil', name: '深淵', elem: 'dark', power: 0, cost: 2, acc: 100, desc: '場地變成「深淵」5 回合：暗屬性威力 ×1.5，暗屬性以外的攻擊命中率 ×0.85。', fx: { field: { id: 'abyss', turns: 5 } }, anim: 'splash' },
  // ── 神之手（只有神之手會用） ──
  { id: GODHAND_COMPANION_BASIC, name: '神指', elem: 'holy', power: 1, cost: 0, acc: 100, desc: '必定命中，基礎威力為自己的當前 HP 的 10%。', anim: 'hit' },
  { id: 'gh_toss', name: '拎北好無聊', elem: 'holy', power: GODHAND_HIT_DAMAGE, cost: 0, acc: 100, desc: '拋接對手 1～30 次，每次造成固定 20 點神聖傷害。', fx: { multi: [1, GODHAND_HIT_MAX] }, anim: 'hit' },
  { id: 'gh_love', name: '無法忽視的愛', elem: null, power: 0, cost: 0, acc: 100, desc: '下一回合，對手只能使用技能，不能換人、用道具。', anim: 'buff' },
  { id: GODHAND_COMPANION_LOVE, name: '無法忽視的愛', elem: null, power: 0, cost: 2, acc: 100, desc: '封印對手，讓牠下一次行動只能使用普攻。', anim: 'buff' },
  { id: 'gh_fire', name: '熱情如火', elem: 'holy', power: 0, cost: 0, acc: 100, desc: '無視免疫施加不會自然消退的灼傷，每回合扣 15 HP。', anim: 'beam' },
  { id: 'gh_stay', name: '不要走', elem: null, power: 0, cost: 0, acc: 100, desc: '回合數倒退一回合（每場最多 3 次）。', anim: 'buff' },
  { id: GODHAND_COMPANION_STAY, name: '不要走', elem: null, power: 0, cost: 3, acc: 100, desc: '對手下一回合不能更換夥伴，攻擊、防禦、速度各降 1 階（每場最多 3 次）。', anim: 'buff' },
  { id: 'gh_pull', name: '不讓你走', elem: null, power: 0, cost: 0, acc: 100, desc: '偷取出場對手最多兩招並使用。成功偷取另一隻的招式時，歸還上一批招式。', anim: 'beam' },
];


export const SKILLS: Record<string, Skill> = Object.fromEntries(S.map((s) => [s.id, s]));
