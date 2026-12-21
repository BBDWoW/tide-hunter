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
  '潮濕＋電招：威力提高30%；潮濕＋冰招：冰凍機率提高20個百分點。兩者都消耗潮濕。',
  '灼傷＋飛行：威力提高15%，火勢蔓延到一隻可灼傷的後備夥伴，持續兩回合。',
  '中毒＋火招：威力提高40%並解除中毒。冰凍＋岩招：威力提高50%並解除冰凍。',
  '日蝕：對致盲目標或在極光、極光天幕下，暗招威力提高20%。',
];

export function stoneDefense(m:Mon,max:number){
  return 1 + Math.round(30 * Math.max(0,max-m.hp)/max)/100;
}

// 預覽與結算共用同一份計畫，不在選招時擲骰。每次出招最多一次元素反應。
export function planReaction(p:ComboPlan,sk:Skill,target:Mon,wet:boolean,aurora:boolean) {
  const states=[target.status,target.status2];
  if (wet && sk.elem==='ice'){
    p.spendWet=true; p.reaction='chill'; p.cue='chill'; p.react='凝霜・冰凍機率加20個百分點';
  } else if (sk.elem==='fly' && states.includes('burn')){
    p.power+=.15; p.reaction='spread'; p.cue='spread'; p.react='風助火勢・威力加15%';
  } else if (sk.elem==='fire' && states.includes('poison')){
    p.power+=.4; p.reaction='ignite'; p.cue='ignite'; p.react='毒爆・消耗中毒，威力加40%';
  } else if (sk.elem==='rock' && states.includes('freeze')){
    p.power+=.5; p.reaction='shatter'; p.cue='shatter'; p.react='碎冰・解除冰凍，威力加50%';
  } else if (sk.elem==='dark' && (aurora || states.includes('blind'))){
    p.power+=.2; p.reaction='eclipse'; p.cue='eclipse'; p.react='日蝕・暗招威力加20%';
  }
  return p;
}
