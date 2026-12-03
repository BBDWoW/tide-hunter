import type { RunState, ZoneId } from './run';

export type StoryChapter = ZoneId | 'final';
export type StoryBeat = 'departure' | 'arrival' | 'boss' | 'guardian';

export interface JourneyStory {
  optional: boolean;
  choices: Partial<Record<StoryChapter, 'watch' | 'skip'>>;
  pending?: StoryBeat;
  clue?: ZoneId; // 最近一次聽到的守護者證詞，用在決戰重逢時。
}

export function chapterStory(run: RunState, chapter: StoryChapter = run.zone) {
  if (!run.story?.optional) return 'watch';
  return run.story.choices[chapter] ?? 'ask';
}
