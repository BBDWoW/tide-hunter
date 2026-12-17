// 正常速度的演出時間。加速只作用於播放時鐘，傷害、換人與提示仍綁在原畫格。
export const ULTIMATE_CHARGE_MS = 1300;
export const ULTIMATE_FRAME_MS = 65;
export const ULTIMATE_HIT_PAUSE_MS = 80;
export const FALLBACK_CHARGE_MS = 2100;
export const FALLBACK_FRAME_MS = 100;

// 影片命中點以原片秒數表示，僅調整播放速率，保留影片內的動作同步。
export function ultimateMovieRate(duration: number, daybreak: boolean) {
  return Number.isFinite(duration) && duration > 0 ? duration / (daybreak ? 4.5 : 5.6) : 1;
}
