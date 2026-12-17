// 減少特效會關掉戰鬥震動和強光。裝置的動態輔助設定也會生效。
const KEY = 'tidehunter.fx';
const motion = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined;
function load(): boolean {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s?.reduce === true; } catch { return false; }
}
let preference = load();
export const fx = { get quality(){return quality}, get reduce() { return preference || !!motion?.matches; } };
const apply = () => document.documentElement.classList.toggle('reduce-fx', fx.reduce);
motion?.addEventListener('change', apply);
apply();
export function setReduceFx(v: boolean) {
  preference = v; apply();
  try { localStorage.setItem(KEY, JSON.stringify({ reduce: preference })); } catch { /* 略過 */ }
}
/** 粒子數量倍率 */
export const partMul = () => (fx.reduce ? 0.4 : quality==='standard' ? .58 : quality==='ultra' ? 1.2 : 1);

// 畫質與減少動態分開保存，系統的輔助設定優先。
export const qualities = {standard:'標準',fine:'精緻',ultra:'極致'} as const;
export type Quality = keyof typeof qualities;
function loadQuality():Quality {
  try {
    const value=localStorage.getItem(KEY+'.quality');
    if(value==='standard'||value==='ultra')return value;
  } catch { /* 略過 */ }
  return 'fine';
}
let quality=loadQuality();
export function setQuality(value:Quality){
  quality=value;
  try{localStorage.setItem(KEY+'.quality',value)}catch{ /* 略過 */ }
}
