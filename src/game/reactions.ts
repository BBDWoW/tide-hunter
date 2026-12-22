import type { Skill } from '../data/skills';
import type { Mon } from './creature';
import type { ComboPlan } from './combo';

export const passives: Record<string,string> = {
  chubby2:'磐身・生命越低，防禦越高，最高提升30%',
  cinder_phoenix:'引火・回合結束時對手若灼傷，額外回復 1 能量。能量已滿時改得最大生命 5% 的護盾，不疊加。',
  sky_thunder_dragon:'雷鳴・雷暴雲下普通電招造成傷害後追擊 25%，觸發雷印時只追擊 35%。',
  oracle:'先知・硬化成功反擊時額外點亮一印，最多三印',
};

export const reactionTips = [
  '導電：潮濕加電招，威力 +30%，麻痺率 +20 個百分點。急凍：潮濕加冰招，額外疊加寒氣的機率 +20 個百分點。',
  '灼傷＋飛行：威力提高15%，火勢蔓延到一隻可灼傷的後備夥伴，持續兩回合。',
  '毒爆：火招威力 +40%，消耗所有毒層，每層額外造成最大生命 3% 的傷害。碎冰：岩招解除冰凍，威力 +50%。',
  '血祭：暗招命中流血對手，吸取傷害的 30%。系統過載：電招命中錯亂對手，扣 2 能量。',
  '萌芽：草招命中後兩回合內接水招，出手者連續三回合回復最大生命的 6%。',
  '日蝕：對致盲目標或在極光、極光天幕下，暗招威力提高20%。',
];

export function stoneDefense(m:Mon,max:number){
  return 1 + Math.round(30 * Math.max(0,max-m.hp)/max)/100;
}

// 預覽與結算共用同一份計畫，不在選招時擲骰。每次出招最多一次元素反應。
export function planReaction(p:ComboPlan,sk:Skill,target:Mon,wet:boolean,aurora:boolean,planted=false) {
  const states=[target.status,target.status2];
  if (sk.elem==='elec' && states.includes('glitch')){
    p.reaction=p.cue='overload'; p.react='系統過載・能量 −2';
  } else if (sk.elem==='elec' && p.spendWet) {
    p.reaction=p.cue='conduct'; p.react='導電・威力 +30%，麻痺率 +20 個百分點';
  } else if (sk.elem==='dark' && states.includes('bleed')){
    p.reaction=p.cue='sacrifice'; p.react='血祭・吸取傷害的 30%'; p.drain=(p.drain ?? 0)+.3;
  } else if (sk.elem==='water' && planted) {
    p.reaction=p.cue='sprout'; p.react='萌芽・每回合回血 6%，持續三回合';
  } else if (wet && sk.elem==='ice'){
    p.spendWet=true; p.reaction='chill'; p.cue='chill'; p.react='急凍・額外疊加寒氣的機率加20個百分點';
  } else if (sk.elem==='fly' && states.includes('burn')){
    p.power+=.15; p.reaction='spread'; p.cue='spread'; p.react='風助火勢・威力加15%';
  } else if (sk.elem==='fire' && states.includes('poison')){
    p.power+=.4; p.reaction='ignite'; p.cue='ignite'; p.react='毒爆・每層 3%，威力 +40%';
  } else if (sk.elem==='rock' && (target.frostLock || states.includes('freeze'))){
    p.power+=.5; p.reaction='shatter'; p.cue='shatter'; p.react='碎冰・解除冰凍，威力加50%';
  } else if (sk.elem==='dark' && (aurora || states.includes('blind'))){
    p.power+=.2; p.reaction='eclipse'; p.cue='eclipse'; p.react='日蝕・暗招威力加20%';
  }
  return p;
}
