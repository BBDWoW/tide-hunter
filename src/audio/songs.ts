// 背景音樂的樂譜：每首曲子是一段會無限循環的小節序列。
// 音高用 MIDI 編號（60 = 中央 C），拍點從 0 開始（4/4 拍，一小節 4 拍）。

export type Note = [beat: number, dur: number, midi: number];
export type SongId = import('../data/hidden').Sea | 'hush' | 'bay' | 'voyage' | 'fish' | 'battle' | 'boss' | 'godhand' | 'godfight' | 'final' | 'storyOpen' | 'storyWin' | 'storyLoss';

export interface Song {
  bpm: number;
  swing: number; // 反拍延後的比例（0 = 不搖擺）
  bars: string[]; // 每小節的和弦
  melody: (Note[] | null)[]; // 每小節的旋律（null = 這小節沒有旋律）
  strum: [beat: number, dir: 'd' | 'u', vel: number][] | null; // 刷弦節奏
  arp?: boolean; // 和弦改成分解（琶音）
  bass: number[]; // 低音在哪幾拍
  bassFifth?: boolean; // 第二個低音彈五度
  shaker?: boolean;
  kick?: number[];
  snare?: number[];
  lead: number; // 旋律音量
  chord: number; // 和弦音量
}

// 和弦組成音（中音域）與根音（低音域）
export const CHORDS: Record<string, { notes: number[]; root: number }> = {
  F: { notes: [65, 69, 72], root: 41 },
  Dm: { notes: [62, 65, 69], root: 38 },
  Bb: { notes: [62, 65, 70], root: 46 },
  C: { notes: [64, 67, 72], root: 36 },
  Cadd9: { notes: [64, 72, 74], root: 36 },
  Gm: { notes: [62, 67, 70], root: 43 },
  A: { notes: [61, 64, 69], root: 45 },
  // 神之手：明亮、有點寂寞的利底亞色彩
  Fmaj7: { notes: [65, 69, 76], root: 41 },
  G: { notes: [62, 67, 71], root: 43 },
  Em: { notes: [64, 67, 71], root: 40 },
  Am: { notes: [64, 69, 72], root: 45 },
  Cmaj7: { notes: [64, 67, 71], root: 36 },
};

const ISLAND: Song['strum'] = [[0, 'd', 1], [1, 'd', 0.7], [1.5, 'u', 0.55], [2.5, 'u', 0.6], [3, 'd', 0.75], [3.5, 'u', 0.5]];

// 同一段四音旋律，從初次出海帶回兩種結局。
const HARBOR_MOTIF: Note[] = [[0.5, .8, 69], [1.5, .45, 72], [2, .9, 77], [3.15, .7, 74]];

function passage(bpm:number,bars:string[],notes:number[],arp=true): Song {
  return {bpm,bars,arp,swing:0,strum:null,bass:[0],lead:.115,chord:.045,
    melody:bars.map((_,i)=>[[0,1.4,notes[i*3]],[1.75,.65,notes[i*3+1]],[2.75,1,notes[i*3+2]]])};
}
export const SONGS: Record<SongId, Song> = {
  hush:{bpm:64,bars:['Dm'],melody:[null],swing:0,strum:null,bass:[],lead:0,chord:0},
  ruins:passage(69,['Dm','Gm','Bb','A'],[74,69,65,67,70,74,77,74,70,73,69,61]),
  sky:passage(104,['Fmaj7','C','Bb','F'],[77,81,84,83,79,76,77,82,86,84,81,77]),
  bones:passage(78,['Gm','Dm','A','Dm'],[55,62,58,57,53,50,52,57,61,62,57,50],false),
  dark:passage(54,['Dm','Bb','Gm','A'],[50,57,65,62,58,53,55,50,46,45,52,61],false),
  time:passage(115,['A','Dm','Gm','A'],[73,76,81,77,74,69,70,74,79,81,76,73]),
  storyOpen: {
    bpm: 74, swing: 0, lead: .105, chord: .034,
    bars: ['Fmaj7', 'Dm', 'Bb', 'Cadd9', 'Fmaj7', 'Dm', 'Gm', 'Cadd9'],
    melody: [HARBOR_MOTIF, [[1, 1.2, 72], [2.65, 1, 69]], null, [[1.5, .6, 67], [2.4, 1.2, 72]],
      HARBOR_MOTIF, [[.5, 1.1, 74], [2.15, 1.1, 72]], null, [[1, 1, 67], [2.45, 1.2, 69]]],
    strum: null, arp: true, bass: [],
  },
  storyWin: {
    bpm: 79, swing: 0, lead: .132, chord: .055,
    bars: ['Fmaj7', 'Bb', 'Dm', 'Cadd9', 'Fmaj7', 'Bb', 'Gm', 'Fmaj7'],
    melody: [HARBOR_MOTIF, [[0, 1.2, 77], [1.5, .45, 79], [2, 1.5, 81]],
      [[0, 1, 81], [1, .75, 77], [2, 1.6, 74]], [[1, .8, 72], [2, 1.4, 79]],
      HARBOR_MOTIF, [[0, 1.4, 77], [1.75, .7, 74], [2.65, 1, 70]],
      [[0, 1.25, 74], [1.6, .62, 72], [2.5, 1, 67]], [[.5, .75, 69], [1.5, .5, 72], [2.15, 1.65, 77]]],
    strum: null, arp: true, bass: [0],
  },
  storyLoss: {
    bpm: 64, swing: 0, lead: .10, chord: .038,
    bars: ['Dm', 'Bb', 'Gm', 'Cadd9', 'Dm', 'Bb', 'Gm', 'Fmaj7'],
    melody: [HARBOR_MOTIF.map(([b, d, m]): Note => [b, d, m - 12]), [[1.5, 1.3, 60], [3, .9, 58]],
      [[1, 1.2, 62], [2.6, .9, 57]], null,
      HARBOR_MOTIF, [[1, 1.4, 72], [2.6, 1, 70]], [[1, .8, 67], [2.25, 1.3, 69]], [[1.5, 2, 65]]],
    strum: null, arp: true, bass: [],
  },
  // 主畫面、港口：夕陽海灣（試聽那首）
  bay: {
    bpm: 92, swing: 0.06, lead: 0.16, chord: 0.08,
    bars: ['F', 'C', 'F', 'Dm', 'Bb', 'C', 'F', 'Dm', 'Gm', 'C'],
    melody: [
      null, null,
      [[0, 1, 69], [1, 0.5, 72], [1.5, 0.5, 74], [2, 1.5, 72], [3.5, 0.5, 69]],
      [[0, 1, 74], [1, 0.5, 72], [1.5, 0.5, 69], [2, 2, 65]],
      [[0, 1, 70], [1, 0.5, 69], [1.5, 0.5, 67], [2, 1, 65], [3, 1, 67]],
      [[0, 1.5, 67], [1.5, 0.5, 69], [2, 2, 72]],
      [[0, 0.5, 77], [0.5, 0.5, 74], [1, 1, 72], [2, 0.5, 69], [2.5, 0.5, 72], [3, 1, 74]],
      [[0, 1.5, 72], [1.5, 0.5, 69], [2, 1, 65], [3, 1, 69]],
      [[0, 1, 70], [1, 1, 74], [2, 0.5, 72], [2.5, 0.5, 70], [3, 1, 69]],
      [[0, 1, 67], [1, 0.5, 69], [1.5, 0.5, 67], [2, 2, 64]],
    ],
    strum: ISLAND, bass: [0, 2], bassFifth: true, shaker: true,
  },
  // 航行與海圖：輕快出航
  voyage: {
    bpm: 104, swing: 0.05, lead: 0.15, chord: 0.075,
    bars: ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C'],
    melody: [
      [[0, 0.5, 72], [0.5, 0.5, 74], [1, 1, 77], [2, 0.5, 76], [2.5, 0.5, 74], [3, 1, 72]],
      [[0, 1.5, 72], [1.5, 0.5, 70], [2, 1, 69], [3, 1, 67]],
      [[0, 0.5, 69], [0.5, 0.5, 72], [1, 1, 74], [2, 1, 72], [3, 0.5, 69], [3.5, 0.5, 67]],
      [[0, 2, 70], [2, 1, 74], [3, 1, 72]],
      [[0, 0.5, 77], [0.5, 0.5, 76], [1, 1, 74], [2, 0.5, 72], [2.5, 0.5, 74], [3, 1, 77]],
      [[0, 1, 79], [1, 1, 76], [2, 1, 72], [3, 1, 74]],
      [[0, 1, 74], [1, 0.5, 72], [1.5, 0.5, 70], [2, 1, 69], [3, 1, 70]],
      [[0, 1.5, 67], [1.5, 0.5, 69], [2, 2, 72]],
    ],
    strum: ISLAND, bass: [0, 2], bassFifth: true, shaker: true, kick: [0, 2],
  },
  // 釣魚：安靜的分解和弦，讓海浪聲出來
  fish: {
    bpm: 80, swing: 0, lead: 0.1, chord: 0.07,
    bars: ['F', 'Bb', 'F', 'C'],
    melody: [null, null, null, [[2, 2, 72]]],
    strum: null, arp: true, bass: [0],
  },
  // 一般戰鬥：有活力
  battle: {
    bpm: 126, swing: 0, lead: 0.15, chord: 0.06,
    bars: ['Dm', 'Bb', 'C', 'A', 'Dm', 'Bb', 'Gm', 'A'],
    melody: [
      [[0, 0.5, 74], [0.5, 0.5, 72], [1, 0.5, 74], [1.5, 0.5, 77], [2, 1, 76], [3, 0.5, 74], [3.5, 0.5, 72]],
      [[0, 1, 70], [1, 0.5, 72], [1.5, 0.5, 74], [2, 1.5, 77], [3.5, 0.5, 74]],
      [[0, 0.5, 76], [0.5, 0.5, 74], [1, 0.5, 72], [1.5, 0.5, 74], [2, 1, 76], [3, 1, 79]],
      [[0, 1.5, 76], [1.5, 0.5, 73], [2, 2, 69]],
      [[0, 0.5, 81], [0.5, 0.5, 79], [1, 0.5, 77], [1.5, 0.5, 76], [2, 1, 77], [3, 1, 74]],
      [[0, 1, 74], [1, 1, 77], [2, 0.5, 76], [2.5, 0.5, 74], [3, 1, 72]],
      [[0, 1, 70], [1, 0.5, 74], [1.5, 0.5, 79], [2, 1, 77], [3, 1, 74]],
      [[0, 1, 73], [1, 1, 76], [2, 2, 81]],
    ],
    strum: [[0, 'd', 1], [0.5, 'u', 0.5], [1.5, 'u', 0.6], [2, 'd', 0.9], [2.5, 'u', 0.5], [3.5, 'u', 0.6]],
    bass: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], kick: [0, 1.5, 2], snare: [1, 3], shaker: true,
  },
  // 霸主戰：低音加重、比較緊張
  boss: {
    bpm: 138, swing: 0, lead: 0.15, chord: 0.055,
    bars: ['Dm', 'Dm', 'Bb', 'A', 'Gm', 'Gm', 'A', 'A'],
    melody: [
      [[0, 1, 62], [1, 1, 65], [2, 1, 69], [3, 1, 74]],
      [[0, 1.5, 72], [1.5, 0.5, 70], [2, 2, 69]],
      [[0, 1, 70], [1, 1, 74], [2, 1, 77], [3, 1, 74]],
      [[0, 2, 73], [2, 1, 69], [3, 1, 64]],
      [[0, 1, 67], [1, 1, 70], [2, 1, 74], [3, 1, 79]],
      [[0, 1.5, 77], [1.5, 0.5, 74], [2, 2, 70]],
      [[0, 1, 69], [1, 1, 73], [2, 1, 76], [3, 1, 81]],
      [[0, 2, 79], [2, 2, 76]],
    ],
    strum: [[0, 'd', 1], [1, 'd', 0.7], [2, 'd', 0.9], [3, 'd', 0.7]],
    bass: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], kick: [0, 1, 2, 3], snare: [1, 3],
  },
  // 最終決戰：統領者・潮汐默旭。前半 D 小調的壓迫感，後半轉成「破曉」般明亮的旋律
  final: {
    bpm: 150, swing: 0, lead: 0.16, chord: 0.06,
    bars: ['Dm', 'Bb', 'C', 'A', 'Dm', 'Gm', 'A', 'A', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A', 'Dm', 'A'],
    melody: [
      [[0, 1, 74], [1, 0.5, 72], [1.5, 0.5, 74], [2, 1, 77], [3, 1, 76]],
      [[0, 1.5, 74], [1.5, 0.5, 72], [2, 2, 70]],
      [[0, 1, 72], [1, 1, 76], [2, 1, 79], [3, 1, 76]],
      [[0, 2, 73], [2, 1, 76], [3, 1, 81]],
      [[0, 1, 81], [1, 0.5, 79], [1.5, 0.5, 77], [2, 1, 76], [3, 1, 74]],
      [[0, 1.5, 79], [1.5, 0.5, 77], [2, 2, 74]],
      [[0, 1, 73], [1, 1, 76], [2, 1, 79], [3, 1, 76]],
      [[0, 4, 73]],
      [[0, 2, 77], [2, 1, 81], [3, 1, 84]],
      [[0, 1.5, 79], [1.5, 0.5, 81], [2, 2, 84]],
      [[0, 1, 86], [1, 1, 84], [2, 1, 81], [3, 1, 77]],
      [[0, 2, 82], [2, 2, 77]],
      [[0, 1, 79], [1, 1, 82], [2, 1, 86], [3, 1, 82]],
      [[0, 2, 85], [2, 2, 81]],
      [[0, 1, 86], [1, 1, 81], [2, 1, 77], [3, 1, 74]],
      [[0, 2, 76], [2, 2, 73]],
    ],
    strum: [[0, 'd', 1], [0.5, 'u', 0.5], [1, 'd', 0.8], [2, 'd', 0.95], [2.5, 'u', 0.5], [3, 'd', 0.8], [3.5, 'u', 0.6]],
    bass: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], kick: [0, 1, 2, 2.5, 3], snare: [1, 3], shaker: true,
  },
  // 神之手登場：音樂盒般的分解和弦，慢、空靈、有一點寂寞
  godhand: {
    bpm: 66, swing: 0, lead: 0.13, chord: 0.06,
    bars: ['Fmaj7', 'G', 'Em', 'Am', 'Fmaj7', 'G', 'Cmaj7', 'Cmaj7'],
    melody: [
      [[0, 2, 81], [2, 1, 83], [3, 1, 84]],
      [[0, 3, 83], [3, 1, 79]],
      [[0, 2, 79], [2, 1, 76], [3, 1, 79]],
      [[0, 4, 81]],
      [[0, 1, 77], [1, 1, 81], [2, 1, 83], [3, 1, 88]],
      [[0, 2, 86], [2, 2, 83]],
      [[0, 1, 84], [1, 1, 83], [2, 2, 79]],
      null,
    ],
    strum: null, arp: true, bass: [0],
  },
  // 陪神之手玩：同一段旋律，加上輕輕的心跳鼓
  godfight: {
    bpm: 92, swing: 0, lead: 0.14, chord: 0.06,
    bars: ['Fmaj7', 'G', 'Em', 'Am', 'Fmaj7', 'G', 'Cmaj7', 'Cmaj7'],
    melody: [
      [[0, 1, 81], [1, 0.5, 83], [1.5, 0.5, 84], [2, 2, 83]],
      [[0, 1.5, 79], [1.5, 0.5, 81], [2, 2, 83]],
      [[0, 1, 79], [1, 1, 76], [2, 1, 79], [3, 1, 81]],
      [[0, 3, 81], [3, 1, 76]],
      [[0, 0.5, 77], [0.5, 0.5, 81], [1, 1, 83], [2, 1, 88], [3, 1, 86]],
      [[0, 2, 86], [2, 1, 83], [3, 1, 79]],
      [[0, 1, 84], [1, 1, 83], [2, 1, 79], [3, 1, 76]],
      [[0, 4, 79]],
    ],
    strum: null, arp: true, bass: [0, 2], kick: [0, 0.5], shaker: false,
  },
};

// 各海域的音色與環境音
export type Lead = 'pluck' | 'bell' | 'marimba' | 'saw' | 'soft';
export interface Flavor {
  lead: Lead;
  surf: { base: number; peak: number; cutoff: number; hiss: number; period: [number, number] };
  reverb: number; // 殘響量
  detune?: number; // 整體移調（半音）
}
export const FLAVORS: Record<string, Flavor> = {
  storyOpen: { lead: 'bell', surf: { base: .24, peak: .66, cutoff: 455, hiss: .20, period: [5.6, 7.4] }, reverb: .29 },
  storyWin: { lead: 'bell', surf: { base: .21, peak: .63, cutoff: 610, hiss: .27, period: [6.6, 8.1] }, reverb: .38 },
  storyLoss: { lead: 'soft', surf: { base: .26, peak: .53, cutoff: 270, hiss: .09, period: [7.2, 9.2] }, reverb: .42 },
  day: { lead: 'pluck', surf: { base: 0.12, peak: 0.9, cutoff: 520, hiss: 0.35, period: [6, 8.5] }, reverb: 0.22 },
  sunset: { lead: 'pluck', surf: { base: 0.14, peak: 1, cutoff: 520, hiss: 0.35, period: [6.5, 9] }, reverb: 0.25 },
  ice: { lead: 'bell', surf: { base: 0.2, peak: 0.7, cutoff: 1100, hiss: 0.55, period: [5, 7] }, reverb: 0.35 },
  lava: { lead: 'pluck', surf: { base: 0.35, peak: 0.8, cutoff: 220, hiss: 0.1, period: [4, 6] }, reverb: 0.2, detune: -2 },
  forest: { lead: 'marimba', surf: { base: 0.1, peak: 0.5, cutoff: 700, hiss: 0.2, period: [7, 10] }, reverb: 0.3 },
  void: { lead: 'soft', surf: { base: 0.15, peak: 0.5, cutoff: 300, hiss: 0.1, period: [9, 13] }, reverb: 0.45, detune: -3 },
  core: { lead: 'saw', surf: { base: 0.1, peak: 0.4, cutoff: 600, hiss: 0.15, period: [6, 9] }, reverb: 0.3 },
  cyber: { lead: 'saw', surf: { base: 0.1, peak: 0.45, cutoff: 650, hiss: 0.2, period: [6, 9] }, reverb: 0.3 },
  godhand: { lead: 'bell', surf: { base: 0.06, peak: 0.25, cutoff: 900, hiss: 0.1, period: [9, 13] }, reverb: 0.6, detune: 0 },
  abyss: { lead: 'soft', surf: { base: 0.3, peak: 0.75, cutoff: 160, hiss: 0, period: [10, 14] }, reverb: 0.5, detune: -5 },
  // 最終決戰：明亮的鐘聲旋律、深沉的海浪聲、比較長的殘響
  final: { lead: 'bell', surf: { base: 0.25, peak: 0.85, cutoff: 260, hiss: 0.1, period: [7, 10] }, reverb: 0.42 },
};
