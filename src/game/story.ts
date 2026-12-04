import { STARTERS } from '../data/creatures';
import type { Meta } from './meta';
import type { RunState, ZoneId } from './run';

export type StoryMode = 'watch' | 'skip';
export type StoryChapter = ZoneId | 'final';
export type StoryBeat = 'departure' | 'arrival' | 'boss' | 'guardian' | 'fogFleetArrival' | 'fogFleetDeparture';

export const FOG_FLEET = '霧笛團';

export interface JourneyStory {
  mode?: StoryMode;
  optional?: boolean; // 舊存檔的章節偏好。
  choices?: Partial<Record<StoryChapter, StoryMode>>;
  pending?: StoryBeat;
  clue?: ZoneId; // 最近一次聽到的守護者證詞，用在決戰重逢時。
  voidClue?: true; // 無稽區指向港燈的航向，其他守護者的證詞不會覆蓋。
  fogFleet?: true; // 已看完霧笛團的戰後對話。
}

export function chapterStory(run: RunState, chapter: StoryChapter = run.zone): StoryMode {
  if (run.story?.mode) return run.story.mode;
  return (run.story?.optional && run.story.choices?.[chapter]) || 'watch';
}

/** 舊檔的圖鑑依收服順序記錄。更早的檔案可從棲息灣的起始型態判斷。 */
export function openingPartner(meta: Meta, caught: string[]) {
  return meta.starterForm ?? caught.find((form) => STARTERS.includes(form))
    ?? meta.bay.find((mon) => !mon.mutant && STARTERS.includes(mon.root))?.root;
}
