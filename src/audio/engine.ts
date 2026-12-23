import type { Form } from '../data/creatures';
import type { Elem } from '../data/types';
// 背景音樂與環境音：全部用 Web Audio 即時合成，不需要下載音檔。
// 瀏覽器規定要先有使用者操作才能發聲，所以第一次點擊畫面時才會開始（unlockAudio）。
import { CHORDS, FLAVORS, SONGS, type Flavor, type Lead, type Song, type SongId } from './songs';

// ── 設定（記在這台裝置上） ──
export interface SoundSettings { music: number; amb: number; sfx: number; muted: boolean; ambV?: number }
const KEY = 'tidehunter.sound';
const DEFAULT_SOUND: SoundSettings = { music: 0.7, amb: 0.05, sfx: 0.8, muted: false, ambV: 2 };
export function loadSound(): SoundSettings {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s) {
      // 海浪預設改為 5%：舊設定還停在原本預設 70% 的，一次調成新預設
      if (s.ambV !== 2) { if (s.amb === undefined || s.amb === 0.7) s.amb = DEFAULT_SOUND.amb; s.ambV = 2; }
      return { ...DEFAULT_SOUND, ...s };
    }
  } catch { /* 略過 */ }
  return { ...DEFAULT_SOUND };
}
let settings = loadSound();
export function saveSound(s: SoundSettings) {
  settings = s;
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 略過 */ }
  applyVolumes();
}

// ── 節點 ──
let ctx: AudioContext | null = null;
let sfxBus: GainNode, master: GainNode, musicBus: GainNode, musicFade: GainNode, ambBus: GainNode, verbSend: GainNode, verb: ConvolverNode;
let pulse25: PeriodicWave, pulse50: PeriodicWave, noise: AudioBuffer;
let unlocked = false;
let meter: AnalyserNode | null = null;

function pulseWave(c: AudioContext, duty: number) {
  const n = 32, real = new Float32Array(n), imag = new Float32Array(n);
  for (let k = 1; k < n; k++) {
    const soft = Math.exp(-k / 14); // 高頻柔和一點
    real[k] = (Math.sin(2 * Math.PI * k * duty) / (Math.PI * k)) * soft;
    imag[k] = ((1 - Math.cos(2 * Math.PI * k * duty)) / (Math.PI * k)) * soft;
  }
  return c.createPeriodicWave(real, imag);
}
function makeVerb(c: AudioContext, secs: number) {
  const len = Math.floor(secs * c.sampleRate), buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let lp = 0;
    for (let i = 0; i < len; i++) { lp = lp * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = lp * Math.exp(-(i / c.sampleRate) * 3.6); }
  }
  return buf;
}

function build() {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  // 總輸出加一個限制器，很多音同時響也不會爆音
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10; limiter.knee.value = 6; limiter.ratio.value = 12; limiter.attack.value = 0.003; limiter.release.value = 0.2;
  limiter.connect(ctx.destination);
  master = ctx.createGain(); master.connect(limiter);
  meter = ctx.createAnalyser(); meter.fftSize = 2048; master.connect(meter);
  musicBus = ctx.createGain(); musicFade = ctx.createGain(); musicFade.connect(musicBus); musicBus.connect(master);
  ambBus = ctx.createGain(); ambBus.connect(master);
  sfxBus = ctx.createGain(); sfxBus.connect(master);
  verb = ctx.createConvolver(); verb.buffer = makeVerb(ctx, 1.8); verbSend = ctx.createGain(); verbSend.connect(verb); verb.connect(musicBus);
  pulse25 = pulseWave(ctx, 0.25); pulse50 = pulseWave(ctx, 0.5);
  noise = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = noise.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  applyVolumes();
  return true;
}
function applyVolumes() {
  if (!ctx) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(settings.muted ? 0 : 1, t, 0.05);
  musicBus.gain.setTargetAtTime(settings.music * 0.9, t, 0.05);
  ambBus.gain.setTargetAtTime(settings.amb * 0.9, t, 0.05);
  sfxBus.gain.setTargetAtTime(settings.sfx * 0.9, t, 0.05);
}

/** 第一次點擊／按鍵時呼叫：建立音訊並開始播放目前場景的音樂 */
export function unlockAudio() {
  if (unlocked) { if (ctx?.state === 'suspended' && !document.hidden) ctx.resume(); return; }
  if (!ctx && !build()) return;
  ctx!.resume();
  unlocked = true;
  startScene();
}

// 切到背景時暫停，回來再繼續（加到主畫面的 App 很重要）
document.addEventListener('visibilitychange', () => {
  if (!ctx || !unlocked) return;
  if (document.hidden) ctx.suspend(); else ctx.resume();
});

// ── 樂器 ──
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
let flavor: Flavor = FLAVORS.sunset;

function voice(t: number, midi: number, dur: number, vol: number, kind: Lead | 'strum' | 'bass' | 'arp', pan = 0) {
  const c = ctx!, o = c.createOscillator(), g = c.createGain(), f = midi + (flavor.detune ?? 0);
  let decay = 2.2, attack = 0.004, tail = 0.5;
  if (kind === 'pluck') { o.setPeriodicWave(pulse25); decay = 2.4; }
  else if (kind === 'strum') { o.setPeriodicWave(pulse50); decay = 5.5; tail = 0.25; }
  else if (kind === 'arp') { o.type = 'triangle'; decay = 2; tail = 0.9; }
  else if (kind === 'bass') { o.type = 'triangle'; decay = 1.4; attack = 0.01; tail = 0.12; }
  else if (kind === 'bell') { o.type = 'sine'; decay = 1.2; tail = 1.4; }
  else if (kind === 'marimba') { o.type = 'sine'; decay = 4.2; tail = 0.6; }
  else if (kind === 'saw') { o.type = 'sawtooth'; decay = 2.6; vol *= 0.55; }
  else { o.type = 'triangle'; decay = 1.1; attack = 0.03; tail = 1.2; }
  o.frequency.setValueAtTime(hz(f), t);
  if (kind === 'pluck' || kind === 'saw') { // 長音加一點顫音
    const lfo = c.createOscillator(), lg = c.createGain();
    lfo.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(hz(f) * 0.004, t + 0.3);
    lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + dur + tail);
  }
  const end = t + dur + tail;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.setTargetAtTime(0.0001, t + attack, 1 / decay);
  g.gain.setTargetAtTime(0.0001, t + dur, 0.06);
  let out: AudioNode = g;
  if (kind === 'saw') { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; g.connect(lp); out = lp; }
  if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; out.connect(p); out = p; }
  o.connect(g);
  out.connect(musicFade); out.connect(verbSend);
  if (kind === 'bell') { // 鈴聲：加一個高八度的泛音
    const o2 = c.createOscillator(), g2 = c.createGain();
    o2.type = 'sine'; o2.frequency.value = hz(f) * 2.01; g2.gain.setValueAtTime(vol * 0.35, t); g2.gain.setTargetAtTime(0.0001, t, 0.25);
    o2.connect(g2); g2.connect(musicFade); g2.connect(verbSend); o2.start(t); o2.stop(end);
  }
  o.start(t); o.stop(end);
}

function drum(t: number, kind: 'shaker' | 'kick' | 'snare', vol: number) {
  const c = ctx!;
  if (kind === 'kick') {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g); g.connect(musicFade); o.start(t); o.stop(t + 0.25);
    return;
  }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise; f.type = kind === 'shaker' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'shaker' ? 6500 : 1800;
  const len = kind === 'shaker' ? 0.07 : 0.16;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f); f.connect(g); g.connect(musicFade);
  s.start(t, Math.random() * 2, len + 0.02);
}

// ── 編曲排程（往前排 0.3 秒） ──
let song: Song | null = null, songId: SongId | null = null;
let barIdx = 0, barTime = 0, timer = 0;
const LOOK = 0.3;

// 海域的短句使用當小節和弦音，換區時沿用正在演奏的拍點。
const responses: Record<string, [number, number][]> = {
  day: [[1.5, 0], [2.5, 1], [3, 2]],
  ice: [[0, 5], [2, 4], [3.5, 5]],
  lava: [[0, 0], [.75, 1], [1.5, 0], [3, 2]],
  forest: [[.5, 1], [1, 2], [2.5, 3], [3, 1]],
  void: [[0, 3], [1.5, 2], [3.5, 0]],
  core: [[.5, 0], [1.5, 1], [2.5, 2], [3.5, 4]],
  cyber: [[0, 3], [.5, 2], [1.5, 4], [2, 2], [3.5, 3]],
  abyss: [[0, 0], [2.5, 2]],
};
let pressure = 0;
export function setBattlePressure(level: number) { pressure = level; }

function scheduleBar(s: Song, i: number, t0: number) {
  const beat = 60 / s.bpm, ch = CHORDS[s.bars[i]];
  const at = (b: number) => t0 + b * beat + ((b * 2) % 2 === 1 ? s.swing * beat : 0);
  if (s.strum) for (const [b, dir, v] of s.strum) {
    const notes = dir === 'd' ? ch.notes : [...ch.notes].reverse();
    notes.forEach((m, k) => voice(at(b) + k * 0.014, m - 12, beat * 0.9, s.chord * v, 'strum', (k - 1) * 0.25));
  }
  if (s.arp) {
    const seq = [...ch.notes, ch.notes[2] + 5, ch.notes[1] + 12, ch.notes[2], ch.notes[1], ch.notes[0] + 12];
    seq.forEach((m, k) => voice(at(k * 0.5), m - 12, beat * 0.9, s.chord, 'arp', k % 2 ? 0.3 : -0.3));
  }
  s.bass.forEach((b, k) => voice(at(b), ch.root + (s.bassFifth && k % 2 ? 7 : 0), beat * (s.bass.length > 4 ? 0.45 : 1.5), s.bass.length > 4 ? 0.12 : 0.16, 'bass'));
  if (s.shaker) for (let e = 0; e < 8; e++) drum(at(e / 2), 'shaker', e % 2 ? 0.05 : 0.025);
  s.kick?.forEach((b) => drum(at(b), 'kick', 0.35));
  s.snare?.forEach((b) => drum(at(b), 'snare', 0.12));
  if (i % 4 === 1 && (songId === 'voyage' || songId === 'battle' || songId === 'fish')) {
    for (const [beatIndex, index] of responses[wantTheme] ?? []) {
      const pitch = ch.notes[index % 3] + (index >= 3 ? 12 : 0);
      voice(at(beatIndex), pitch, beat * .55, .046, flavor.lead, -.45);
    }
  }
  if (pressure && (songId === 'battle' || songId === 'boss' || songId === 'final' || songId === 'godfight')) {
    drum(at(1.5), 'kick', .14);
    drum(at(3.5), 'kick', .14);
    if (pressure >= 2) {
      for (const offset of [.5, 1.5, 2.5, 3.5]) voice(at(offset), ch.root + 12, beat * .34, .077, 'arp', -.2);
    }
    if (pressure >= 3) {
      voice(at(0), ch.notes[2], beat * 3.25, .056, 'soft', .3);
      drum(at(3.75), 'snare', .08);
    }
  }
  const mel = s.melody[i];
  if (mel) for (const [b, d, m] of mel) voice(at(b), m, d * beat, s.lead, flavor.lead, 0.05);
}

function tick() {
  if (!ctx || !song) return;
  while (barTime < ctx.currentTime + LOOK) {
    scheduleBar(song, barIdx, barTime);
    barTime += (60 / song.bpm) * 4;
    barIdx = (barIdx + 1) % song.bars.length;
  }
}

// ── 海浪與環境音 ──
let surfSrc: AudioBufferSourceNode | null = null, surfLp: BiquadFilterNode, surfGain: GainNode, hissGain: GainNode, surfUntil = 0, surfTimer = 0;
function startSurf(reset = false) {
  const c = ctx!;
  if (!surfSrc) {
    surfSrc = c.createBufferSource(); surfSrc.buffer = brown(c); surfSrc.loop = true;
    surfLp = c.createBiquadFilter(); surfLp.type = 'lowpass';
    surfGain = c.createGain(); surfGain.gain.value = 0;
    surfSrc.connect(surfLp); surfLp.connect(surfGain); surfGain.connect(ambBus);
    const hs = c.createBufferSource(); hs.buffer = noise; hs.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 0.4;
    hissGain = c.createGain(); hissGain.gain.value = 0;
    hs.connect(bp); bp.connect(hissGain); hissGain.connect(ambBus);
    surfSrc.start(); hs.start();
    surfTimer = window.setInterval(scheduleSurf, 1000);
  }
  const now = c.currentTime;
  surfLp.frequency.setTargetAtTime(flavor.surf.cutoff, now, 0.5);
  if (reset) {
    for (const gain of [surfGain.gain, hissGain.gain]) {
      if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
      else gain.cancelScheduledValues(now);
    }
    hissGain.gain.setTargetAtTime(.008, now, .25);
    surfUntil = now;
  }
  surfUntil = Math.max(surfUntil, now);
  scheduleSurf();
}
function brown(c: AudioContext) {
  const buf = c.createBuffer(2, c.sampleRate * 6, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let last = 0;
    for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
  }
  return buf;
}
// 鳥鳴、船板聲與深水低鳴走環境音軌，切場後不會沿用預排的叫聲。
let nextCall = 0;
function coastAmbience(now: number) {
  if (now < nextCall || !['bay', 'fish', 'voyage'].includes(wantSong)) return;
  nextCall = now + 8 + Math.random() * 9;
  if (wantTheme === 'abyss' || wantTheme === 'void') {
    tone(now, 'sine', 126, 72, 2.2, .064, .6, ambBus);
    tone(now + .3, 'sine', 246, 164, 1.6, .023, .42, ambBus);
  } else if (wantTheme === 'day' || wantTheme === 'forest' || wantTheme === 'sunset') {
    tone(now, 'sine', 1360, 870, .39, .025, .074, ambBus);
    tone(now + .48, 'sine', 1480, 1080, .28, .018, .06, ambBus);
    tone(now + 1, 'triangle', 214, 144, .24, .033, .03, ambBus);
  } else {
    tone(now, 'triangle', 175, 138, .23, .035, .021, ambBus);
    tone(now + .17, 'triangle', 152, 203, .26, .022, .03, ambBus);
  }
}
function scheduleSurf() {
  if (!ctx) return;
  coastAmbience(ctx.currentTime);
  const s = flavor.surf;
  while (surfUntil < ctx.currentTime + 10) {
    const per = s.period[0] + Math.random() * (s.period[1] - s.period[0]);
    const peak = surfUntil + per * 0.42, big = 0.75 + Math.random() * 0.25;
    surfGain.gain.setTargetAtTime(s.base + (s.peak - s.base) * big, surfUntil, per * 0.18);
    surfGain.gain.setTargetAtTime(s.base, peak, per * 0.22);
    if (s.hiss > 0) { hissGain.gain.setTargetAtTime(s.hiss * big * 0.5, peak - 0.1, 0.12); hissGain.gain.setTargetAtTime(0.008, peak + 0.35, 0.4); }
    surfUntil += per;
  }
}

// ── 換場景 ──
let wantSong: SongId = 'bay', wantTheme = 'sunset', switchTimer = 0;
/** 依畫面切換音樂與海域音色（還沒解鎖時只記下來） */
export function setScene(id: SongId, theme: string) {
  const sameSong = id === wantSong && (songId === id || switchTimer !== 0);
  const newTheme = theme !== wantTheme;
  wantSong = id; wantTheme = theme;
  if (!ctx || !unlocked) return;
  flavor = FLAVORS[theme] ?? FLAVORS.day;
  verbSend.gain.setTargetAtTime(flavor.reverb, ctx.currentTime, 0.3);
  startSurf(newTheme);
  if (sameSong) return;
  // 舊的曲子淡出，再從頭開始新的
  const t = ctx.currentTime;
  musicFade.gain.cancelScheduledValues(t);
  musicFade.gain.setTargetAtTime(0, t, id==='hush' ? .52 : .12);
  window.clearInterval(timer);
  window.clearTimeout(switchTimer);
  switchTimer = window.setTimeout(() => {
    switchTimer = 0;
    startSong(id);
  }, id==='hush'?2200:450);
}
function startSong(id: SongId) {
  if (!ctx) return;
  song = SONGS[id]; songId = id; barIdx = 0; barTime = ctx.currentTime + 0.1;
  musicFade.gain.cancelScheduledValues(ctx.currentTime);
  musicFade.gain.setTargetAtTime(1, ctx.currentTime, 0.3);
  window.clearInterval(timer);
  tick(); timer = window.setInterval(tick, 50);
}
function startScene() {
  flavor = FLAVORS[wantTheme] ?? FLAVORS.day;
  verbSend.gain.value = flavor.reverb;
  startSurf();
  startSong(wantSong);
}

export const audioReady = () => unlocked;
// 給測試用：目前狀態
export const audioDebug = () => {
  let rms = 0;
  if (meter) { const d = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(d); rms = Math.sqrt(d.reduce((a, x) => a + x * x, 0) / d.length); }
  return { unlocked, state: ctx?.state, song: songId, theme: wantTheme, bar: barIdx, rms: Math.round(rms * 1000) / 1000 };
};
(window as unknown as { __audio?: typeof audioDebug }).__audio = audioDebug;
/** 停止環境音的排程（目前沒用到，留給之後的設定） */
export const stopSurf = () => { window.clearInterval(surfTimer); };

// ── 音效：全部即時合成 ──
export type SfxId =
  | 'select' | 'confirm' | 'back' | 'hit' | 'crit' | 'super' | 'weak' | 'dodge' | 'block' | 'shieldbreak' | 'heal' | 'buff' | 'debuff' | 'status'
  | 'faint' | 'enter' | 'enrage' | 'cast' | 'splash' | 'nibble' | 'bite' | 'shake' | 'catch' | 'escape' | 'levelup' | 'coin' | 'win' | 'lose'
  | 'turn' | 'reveal' | 'item' | 'energy' | 'fanfare' | 'bossdown'
  | 'story-rope' | 'story-paw' | 'story-harbor' | 'story-bells' | 'story-foghorn'
  | 'story-ice-bell' | 'story-lava-vent' | 'story-cyber-log' | 'story-abyss-echo' | 'story-portal'
  | `skill:${string}`;

function tone(t: number, type: OscillatorType | 'p25' | 'p50', f0: number, f1: number, dur: number, vol: number, attack = 0.004, bus = sfxBus) {
  const c = ctx!, o = c.createOscillator(), g = c.createGain();
  if (type === 'p25') o.setPeriodicWave(pulse25); else if (type === 'p50') o.setPeriodicWave(pulse50); else o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
function hiss(t: number, dur: number, vol: number, type: BiquadFilterType, f0: number, f1 = f0, q = 1) {
  const c = ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t, Math.random() * 2, dur + 0.05);
}
const notes = (t: number, list: number[], step: number, type: OscillatorType | 'p25' | 'p50', vol: number, len = step * 1.6) =>
  list.forEach((m, i) => tone(t + i * step, type, hz(m), hz(m), len, vol));

const lastPlayed: Record<string, number> = {};
/** 播放音效（同一個音效 40ms 內只會響一次，避免疊在一起爆音） */
export function sfx(id: SfxId) {
  // 開發用：錄宣傳影片時記下每個音效的時間點（正式版不會有這行）
  if (import.meta.env.DEV) (window as unknown as { __sfxLog?: (id: string) => void }).__sfxLog?.(id);
  if (!ctx || !unlocked || settings.muted || settings.sfx <= 0) return;
  const t = ctx.currentTime + 0.005;
  if (lastPlayed[id] && t - lastPlayed[id] < 0.04) return;
  lastPlayed[id] = t;
  switch (id) {
    case 'story-portal':
      hiss(t, .94, .095, 'bandpass', 340, 1390, 1.7);
      tone(t + .055, 'sine', 148, 239, .86, .055, .17);
      tone(t + .16, 'sine', 297, 479, .67, .039, .14);
      break;
    case 'story-rope':
      hiss(t, .16, .16, 'bandpass', 790, 325, 2);
      hiss(t + .18, .28, .095, 'lowpass', 840, 420);
      tone(t + .18, 'triangle', 112, 76, .13, .055);
      break;
    case 'story-paw':
      tone(t, 'triangle', 198, 112, .13, .15);
      tone(t + .045, 'sine', 131, 82, .16, .065);
      hiss(t + .027, .48, .13, 'lowpass', 960, 350);
      break;
    case 'story-bells':
      for (const f of [294, 392, 523]) {
        tone(t, 'sine', f, f, 1.85, .078, .014);
        tone(t, 'sine', f * 2.61, f * 2.61, .63, .024, .008);
      }
      break;
    case 'story-ice-bell':
      hiss(t, .23, .071, 'bandpass', 6100, 2400);
      tone(t + .18, 'sine', 466, 466, 1.4, .1, .016);
      tone(t + .18, 'sine', 1221, 1221, .54, .036, .012);
      break;
    case 'story-lava-vent':
      tone(t, 'triangle', 65, 57, .9, .092, .15);
      hiss(t + .08, 1.37, .13, 'lowpass', 1550, 395);
      break;
    case 'story-cyber-log':
      notes(t, [64, 71, 64], .16, 'sine', .09, .25);
      tone(t + .56, 'sine', hz(76), hz(76), .68, .082, .035);
      break;
    case 'story-abyss-echo':
      tone(t, 'sine', 147, 147, 1.9, .17, .075);
      tone(t + .04, 'sine', 322, 322, .92, .04, .022);
      tone(t + .42, 'sine', 147, 147, 1.16, .045, .055);
      break;
    case 'story-foghorn':
      tone(t, 'triangle', 137, 130, 1.38, .14, .13);
      tone(t, 'sine', 70, 65, 1.46, .16, .19);
      hiss(t + .11, .76, .028, 'lowpass', 430, 225);
      break;
    case 'story-harbor':
      tone(t, 'sine', 392, 392, 1.5, .091, .021);
      tone(t, 'sine', 795, 795, .92, .023, .012);
      hiss(t + .09, 1.15, .073, 'lowpass', 670, 290);
      break;
    case 'select': tone(t, 'p25', 1320, 1320, 0.035, 0.08); break;
    case 'confirm': tone(t, 'p25', 990, 990, 0.05, 0.1); tone(t + 0.05, 'p25', 1480, 1480, 0.08, 0.1); break;
    case 'back': tone(t, 'p25', 880, 660, 0.08, 0.08); break;
    case 'hit': hiss(t, 0.12, 0.5, 'lowpass', 2400, 400); tone(t, 'sine', 160, 55, 0.16, 0.55); break;
    case 'weak': hiss(t, 0.08, 0.3, 'lowpass', 900, 300); tone(t, 'sine', 110, 60, 0.1, 0.35); break;
    case 'super': hiss(t, 0.16, 0.55, 'lowpass', 3200, 500); tone(t, 'sine', 180, 50, 0.2, 0.6); tone(t + 0.02, 'square', 660, 1320, 0.12, 0.08); break;
    case 'crit': hiss(t, 0.2, 0.7, 'lowpass', 4200, 300); tone(t, 'sine', 200, 40, 0.28, 0.7); tone(t, 'p50', 1760, 1700, 0.25, 0.09); tone(t + 0.03, 'p50', 2640, 2600, 0.2, 0.05); break;
    case 'dodge': hiss(t, 0.22, 0.35, 'bandpass', 600, 3200, 2); break;
    case 'block': tone(t, 'square', 320, 300, 0.09, 0.14); tone(t, 'square', 470, 460, 0.12, 0.1); hiss(t, 0.05, 0.25, 'highpass', 3000); break;
    case 'shieldbreak': tone(t, 'triangle', 1120, 340, 0.16, 0.19); hiss(t, 0.13, 0.24, 'highpass', 3600); break;
    case 'heal': notes(t, [72, 76, 79, 84], 0.06, 'sine', 0.18, 0.18); break;
    case 'buff': tone(t, 'p25', 330, 990, 0.25, 0.1); tone(t + 0.12, 'p25', 660, 1320, 0.18, 0.07); break;
    case 'debuff': tone(t, 'p25', 880, 220, 0.3, 0.1); break;
    case 'status': tone(t, 'triangle', 300, 200, 0.12, 0.18); tone(t + 0.12, 'triangle', 280, 160, 0.14, 0.16); break;
    case 'faint': tone(t, 'p50', 440, 70, 0.6, 0.14); hiss(t + 0.1, 0.5, 0.25, 'lowpass', 1200, 150); break;
    case 'enter': hiss(t, 0.18, 0.3, 'bandpass', 400, 2400, 1.5); tone(t + 0.12, 'p25', 660, 990, 0.08, 0.08); break;
    case 'enrage': tone(t, 'sawtooth', 70, 50, 0.9, 0.35, 0.05); tone(t, 'sawtooth', 105, 72, 0.9, 0.2, 0.05); hiss(t, 0.8, 0.35, 'lowpass', 600, 200); break;
    case 'cast': hiss(t, 0.3, 0.35, 'bandpass', 2500, 500, 2); break;
    case 'splash': hiss(t, 0.35, 0.45, 'highpass', 1200, 400); tone(t, 'sine', 300, 120, 0.12, 0.2); break;
    case 'nibble': tone(t, 'sine', 900, 700, 0.05, 0.12); break;
    case 'bite': tone(t, 'p25', 1320, 1320, 0.06, 0.14); tone(t + 0.07, 'p25', 1760, 1760, 0.1, 0.14); hiss(t, 0.2, 0.3, 'highpass', 1500); break;
    case 'shake': tone(t, 'sine', 180, 120, 0.08, 0.3); hiss(t, 0.05, 0.15, 'bandpass', 1200); break;
    case 'catch': notes(t, [72, 76, 79, 84, 79, 84], 0.09, 'p25', 0.12, 0.2); break;
    case 'escape': notes(t, [76, 72, 67], 0.1, 'p25', 0.11, 0.18); break;
    case 'levelup': notes(t, [67, 71, 74, 79], 0.07, 'p25', 0.11, 0.16); tone(t + 0.3, 'sine', hz(86), hz(86), 0.4, 0.08); break;
    case 'coin': tone(t, 'p25', 1976, 1976, 0.05, 0.08); tone(t + 0.05, 'p25', 2637, 2637, 0.14, 0.08); break;
    case 'win': notes(t, [67, 72, 76, 79, 84], 0.1, 'p25', 0.12, 0.22); break;
    case 'lose': notes(t, [67, 63, 60, 55], 0.16, 'triangle', 0.18, 0.3); break;
    case 'turn': tone(t, 'sine', 400, 1600, 0.4, 0.12); notes(t + 0.3, [84, 88, 91], 0.06, 'sine', 0.12, 0.2); break;
    case 'reveal': notes(t, [72, 79, 84, 88, 91], 0.07, 'p25', 0.11, 0.3); hiss(t, 0.6, 0.15, 'highpass', 5000); break;
    case 'item': tone(t, 'sine', 600, 900, 0.12, 0.15); break;
    case 'bossdown': tone(t, 'sawtooth', 220, 40, 1.4, 0.3, 0.02); hiss(t, 1.2, 0.5, 'lowpass', 2000, 100); tone(t + 0.3, 'sine', 80, 30, 1.2, 0.5); break;
    case 'fanfare': notes(t, [67, 67, 67, 72], 0.12, 'p25', 0.13, 0.14); notes(t + 0.6, [76, 79, 84], 0.18, 'p25', 0.14, 0.5); notes(t + 0.6, [60, 64, 67], 0.18, 'triangle', 0.18, 0.6); tone(t + 1.2, 'sine', hz(96), hz(96), 0.8, 0.06); break;
    case 'energy': tone(t, 'p25', 1200, 1800, 0.08, 0.06); break;
    default: skillSfx(t, id.slice(6));
  }
}
/** 使用技能：依屬性有不同的聲音 */
function skillSfx(t: number, elem: string) {
  switch (elem) {
    case 'holy': notes(t, [76, 83, 88], .044, 'sine', .08, .38); break;
    case 'spirit': tone(t, 'triangle', 311, 622, .24, .11); tone(t + .06, 'sine', 469, 924, .31, .08); break;
    case 'fire': hiss(t, 0.35, 0.4, 'bandpass', 800, 2400, 0.8); hiss(t + 0.05, 0.25, 0.2, 'highpass', 4000); break;
    case 'water': hiss(t, 0.35, 0.4, 'bandpass', 2400, 500, 1.2); tone(t, 'sine', 500, 200, 0.2, 0.15); break;
    case 'elec': for (let i = 0; i < 5; i++) tone(t + i * 0.035, 'square', 200 + Math.random() * 1600, 100 + Math.random() * 800, 0.04, 0.07); break;
    case 'ice': notes(t, [96, 91, 98, 93], 0.04, 'sine', 0.07, 0.15); hiss(t, 0.2, 0.15, 'highpass', 6000); break;
    case 'grass': hiss(t, 0.3, 0.3, 'bandpass', 1500, 3000, 3); break;
    case 'rock': tone(t, 'sine', 90, 40, 0.25, 0.5); hiss(t, 0.2, 0.35, 'lowpass', 700, 200); break;
    case 'dark': tone(t, 'sawtooth', 110, 55, 0.4, 0.12, 0.05); hiss(t, 0.4, 0.18, 'lowpass', 500, 150); break;
    case 'data': for (let i = 0; i < 6; i++) tone(t + i * 0.03, 'square', [880, 1320, 660, 1760][i % 4], [880, 1320, 660, 1760][i % 4], 0.025, 0.06); break;
    case 'fly': hiss(t, 0.3, 0.35, 'bandpass', 700, 2600, 2.5); break;
    default: hiss(t, 0.15, 0.3, 'bandpass', 1500, 600, 1);
  }
}

// 開發用：錄宣傳影片時，讓錄影腳本可以直接播指定的曲子和音效（正式版不會有）
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __promoAudio: unknown }).__promoAudio = { sfx, setScene, unlockAudio };


// 同一進化線沿用音程與節奏，進化後逐級降調。
export function callCreature(form: Form) {
  if (!ctx || !unlocked || settings.muted || !settings.sfx) return;
  const t = ctx.currentTime + .005;
  let seed = 7;
  for (const ch of form.family) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const base = hz(63 + seed % 18 - form.stage * 5);
  const duration = .09 + (seed % 6) * .019;
  const bend = [1.2, .75, 1.5, 1.333][(seed >>> 4) % 4];
  const timbre = form.category === '機械' ? 'p25' : form.category === '水鳥' ? 'sine' : 'triangle';
  tone(t, timbre, base, base * bend, duration, .092, .016);
  tone(t + duration * .87, timbre, base * bend, base * (.68 + (seed % 7) * .08), duration * 1.4, .068, .011);
  if (form.stage === 3) tone(t, 'sine', base / 2, base * .35, .36, .083, .04);
}
export function discovery(kind: 'mutant' | 'legend' | 'hidden') {
  if (!ctx || !unlocked || settings.muted || !settings.sfx) return;
  const theme = { mutant: [74, 81, 86, 90, 93], legend: [65, 72, 77, 81], hidden: [69, 76, 79, 74] };
  notes(ctx.currentTime + .035, theme[kind], .085, 'sine', .1, .42);
}

export function impactSound(elem: Elem | null, heavy: boolean, crit: boolean, force = 0.5) {
  if (!ctx || !unlocked || settings.muted || !settings.sfx) return;
  const t = ctx.currentTime + .005;
  const body = .045 + force * .078;
  if (elem === 'water') {
    tone(t, 'sine', 330, 108, .13, body);
    hiss(t + .025, .22, body, 'bandpass', 1200, 3550);
  } else if (elem === 'ice' || elem === 'holy' || elem === 'data') {
    notes(t, [86, 93, 98], .032, 'sine', body * .53, .22);
  } else if (elem === 'fire' || elem === 'rock') {
    hiss(t, .26, body * 2, 'lowpass', 1270, 240);
  } else {
    tone(t, 'triangle', 173, 66, .105, body);
  }
  if (heavy) tone(t, 'sine', 119, 46, .26, .21);
  if (force > .75) hiss(t+.048,.12,.065*force,'lowpass',720,145);
  if (crit) tone(t + .038, 'triangle', 1320, 440, .12, .072);
}

// 融合配樂獨立於海圖節拍，仍使用遊戲音量與靜音設定。
export function originScore(mode:'hint'|'join'|'split'){
  if(!ctx||!unlocked)return;
  const c=ctx,now=c.currentTime,bus=c.createGain();
  bus.connect(musicBus);
  musicFade.gain.cancelScheduledValues(now);
  musicFade.gain.setTargetAtTime(.04,now,.14);
  const bell=(at:number,n:number,length:number,gain:number)=>{
    const o=c.createOscillator(),g=c.createGain(),start=now+at;
    o.frequency.value=440*2**((n-69)/12);
    o.connect(g);g.connect(bus);
    g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(gain,start+.035);
    g.gain.exponentialRampToValueAtTime(.0001,start+length);
    o.start(start);o.stop(start+length);
  };
  [57,64,71,76].forEach((n,j)=>bell(j*.32,n,1.8,.13));
  if(mode==='join'){
    [33,29,31,28].forEach((n,j)=>{
      bell(j*2,n,3.1,.24);
      [12,19,24,26,31,38,36,31].forEach((step,k)=>bell(j*2+k*.245,n+step,1.4,.07));
    });
    for(let j=0;j<15;j++)bell(8+j*.09,67-j*2,.5,.11);
    [25,32,37].forEach(n=>bell(9.38,n,1.05,.25));
    [72,76,79,83,86,91].forEach((n,j)=>bell(11+j*.37,n,2,.13));
    [48,55,60,64].forEach(n=>bell(12,n,2.8,.11));
  }
  return ()=>{
    const t=c.currentTime;
    bus.gain.setTargetAtTime(0,t,.05);
    musicFade.gain.cancelScheduledValues(t);musicFade.gain.setTargetAtTime(1,t,.28);
    setTimeout(()=>bus.disconnect(),300);
  };
}
