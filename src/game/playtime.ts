// 遊玩時間：遊戲畫面開著、而且有人在玩才計時。
// 切到別的 App、關掉網頁、手機鎖屏會暫停；超過 90 秒沒有任何點擊或按鍵也暫停（放著不動不算）。
// 時間會在每次存冒險進度（saveRun）時加進 run.playMs，所以換裝置接著玩也會累計。

const IDLE_MS = 90_000;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

let acc = 0; // 累計的遊玩時間
let mark: number | null = null; // 上次結算的時間點（畫面沒開時是 null）
let lastInput = now();
let consumed = 0; // 已經加進冒險紀錄的部分
let paused = false;

/** 把 mark 到現在的時間加進 acc（只算到最後一次操作後 90 秒為止） */
function settle() {
  if (mark == null) return;
  const t = now(), until = Math.min(t, lastInput + IDLE_MS);
  if (until > mark) acc += until - mark;
  mark = t;
}
const visible = () => typeof document === 'undefined' || document.visibilityState === 'visible';

if (typeof document !== 'undefined') {
  mark = visible() ? now() : null;
  const onInput = () => { if (paused) return; settle(); lastInput = now(); if (mark == null && visible()) mark = lastInput; };
  for (const ev of ['pointerdown', 'keydown', 'touchstart', 'wheel']) document.addEventListener(ev, onInput, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { settle(); if (!paused && visible()) { mark = now(); lastInput = mark; } else mark = null; });
  window.addEventListener('pagehide', () => { settle(); mark = null; });
}

/** 到目前為止的遊玩時間（毫秒） */
export function playedMs() { settle(); return acc; }
/** 取出上次以來新增的遊玩時間 */
export function takePlayed() { const t = playedMs(), d = t - consumed; consumed = t; return d; }
/** 新的冒險開始：之前（首頁、港口）的時間不算 */
export function resetPlayed() { consumed = playedMs(); }

/** 序章回放暫停計時，保留目前冒險尚未寫入的時間。 */
export function pausePlayed(pause: boolean) {
  if (paused === pause) return;
  settle();
  paused = pause;
  mark = pause || !visible() ? null : (lastInput = now());
}

/** 1:02:03／12:34 */
export function formatPlay(ms: number) {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(x)}` : `${m}:${p(x)}`;
}
