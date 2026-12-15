import type { Skill } from './skills';

export const MOXU_BASE = 'tide_moxu';
export const MOXU_DAYBREAK: Skill = { id: 'moxu_daybreak', name: '五海歸一・默海破曉', elem: 'water', power: 55, cost: 0, acc: 100, desc: '每 8 回合施放一次。把五片海域的潮水全部召喚過來砸向一隻夥伴，讓牠同時陷入兩種隨機的異常狀態。', anim: 'beam' };
export const MOXU_TRANSFORM_SLOT = -4;
export const MOXU_TRANSFORM_NAME = '日月御潮・覺醒';
export const MOXU_TRANSFORM_DESC = '在本場化為第三形態，換上日月技能及大招。';
export const MOXU_ASCENDED = 'tide_moxu_phase2';
export const MOXU_ASCENDED_ULT = 'moxu_convergence';
export const MOXU_EXCHANGE = 'moxu_exchange';
export const MOXU_ASCENDED_BOOST = 1.1;
export const MOXU_ASCENDED_SKILLS = ['moxu_sun_glaive', 'moxu_moon_prison', 'moxu_eight_domains', MOXU_ASCENDED_ULT];
