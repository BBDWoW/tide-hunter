// 新畫面剛出現時先不接受點擊：上一個畫面還在連點的手指，不會把結果、選項直接按掉。
import { useLayoutEffect } from 'preact/hooks';

const HOLD = 400;   // 剛出現多久不收點擊（毫秒）
const AGAIN = 300;  // 這段時間還在點：從最後一下再等這麼久
const LIMIT = 1200; // 最多等這麼久，不會讓人以為當機
let until = 0, limit = 0;

export function holdTaps() {
  const now = performance.now();
  until = now + HOLD; limit = now + LIMIT;
}

// 掛在 window 的捕捉階段，比所有按鈕都早收到；只擋真人的點擊（鍵盤 Enter 也算）
if (typeof window !== 'undefined') window.addEventListener('click', (e) => {
  const now = performance.now();
  if (!e.isTrusted || now >= until) return;
  e.stopImmediatePropagation();
  e.preventDefault();
  until = Math.min(limit, now + AGAIN);
}, true);

/** 放在畫面裡：第一次出現，以及 on 改變時，都重新等一下 */
export function TapGuard({ on }: { on?: string | number | boolean | null }) {
  useLayoutEffect(holdTaps, [on]);
  return null;
}
