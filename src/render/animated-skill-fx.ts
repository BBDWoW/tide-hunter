import { gelFx } from '../data/gels';
import { strategyFx } from './strategy-fx';
import {forestFx} from './pusen';
import {soulFx} from './soul';
import { seaFx } from './hidden-skills';
import { addSacredEffects } from './battle-skills-7';
import { addCurrentEffects } from './battle-skills-6';
import { addFieldEffects } from './battle-skills-5';
import { addSkyEffects } from './battle-skills-4';
import { addTidalEffects } from './battle-skills-3';
import { addBattleEffects } from './battle-skills-2';
import { enrichSkills } from './elemental-fx';
// 動畫登錄表亦供 Node 的技能檢查使用，素材在第一次繪製時才建立畫布。
import { ORACLE_SKILLS_FX } from './oracle-skills-fx';
import { ABYSS_FX } from './abyss-fx';
import { ADVANCED_NATURE_FX } from './advanced-nature-fx';
import { ADVANCED_WATER_FX } from './advanced-water-fx';
import { AURORA_FX } from './aurora-fx';
import { BREAKER_FX } from './breaker-fx';
import { CANOPY_FX } from './canopy-fx';
import { CIRCUIT_FX } from './circuit-fx';
import { CURRENT_FX } from './current-fx';
import { DIGITAL_FX } from './digital-fx';
import { FISSURE_FX } from './fissure-fx';
import { FLIGHT_FX } from './flight-fx';
import { MI_FX } from './mi-fx';
import { FROST_FX } from './frost-fx';
import { GODHAND_FX } from './godhand-fx';
import { GODHAND_COMPANION_FX } from './godhand-companion-fx';
import { GROWTH_FX } from './growth-fx';
import { KINETIC_FX } from './kinetic-fx';
import { LEGEND_FX } from './legend-fx';
import { REEF_FX } from './reef-fx';
import { SHORE_FX } from './shore-fx';
import { SOVEREIGN_FX } from './sovereign-fx';
import { STARTER_FX } from './starter-fx';
import { SUPPORT_FX } from './support-fx';
import { TIDE_FX } from './tide-fx';
import { VOLCANIC_FX } from './volcanic-fx';
import { drawWatergun, WATERGUN_FX } from './watergun';
import type { AnimatedFx } from './skill-fx-helpers';

const ANIMATED_FX: Partial<Record<string, AnimatedFx>> = {
  ...STARTER_FX,
  ...ORACLE_SKILLS_FX,
  ...SHORE_FX,
  ...SUPPORT_FX,
  ...ADVANCED_WATER_FX,
  ...ADVANCED_NATURE_FX,
  ...TIDE_FX,
  ...FLIGHT_FX,
  ...REEF_FX,
  ...FROST_FX,
  ...MI_FX,
  ...FISSURE_FX,
  ...AURORA_FX,
  ...VOLCANIC_FX,
  ...CURRENT_FX,
  ...DIGITAL_FX,
  ...ABYSS_FX,
  ...CIRCUIT_FX,
  ...CANOPY_FX,
  ...KINETIC_FX,
  ...BREAKER_FX,
  ...GROWTH_FX,
  ...LEGEND_FX,
  ...SOVEREIGN_FX,
  ...GODHAND_FX,
  ...GODHAND_COMPANION_FX,
  watergun: { ...WATERGUN_FX, socket: 'mouth', draw: drawWatergun },
};
enrichSkills(ANIMATED_FX);
addBattleEffects(ANIMATED_FX);
addTidalEffects(ANIMATED_FX);
addSkyEffects(ANIMATED_FX);
addFieldEffects(ANIMATED_FX);
addCurrentEffects(ANIMATED_FX);
addSacredEffects(ANIMATED_FX);
Object.assign(ANIMATED_FX, seaFx, soulFx, forestFx, strategyFx);
// 初版沿用同類型招式的動畫，獨立技能編號可各自替換。
for (const [id, source] of gelFx) ANIMATED_FX[id] = ANIMATED_FX[source];
export const animatedFx = (code: string) => Object.hasOwn(ANIMATED_FX, code) ? ANIMATED_FX[code] : undefined;
