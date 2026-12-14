// 燈塔光錐：以 4×4 有序網點畫出，靠近燈室最亮最密，往外逐漸變疏
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** 從 (x, y) 沿角度 angle 射出長 len、半張角 spread（弧度）的光錐；strength 0～1 控制整體亮度 */
export function lightCone(c: CanvasRenderingContext2D, x: number, y: number, angle: number, len: number, spread: number, strength = 1, core = '#fff6d0', edge = '#ffe08a') {
  const ca = Math.cos(angle), sa = Math.sin(angle), reach = len + 2;
  const x0 = Math.floor(x - reach), x1 = Math.ceil(x + reach), y0 = Math.floor(y - reach), y1 = Math.ceil(y + reach);
  for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
    const dx = px + 0.5 - x, dy = py + 0.5 - y, along = dx * ca + dy * sa;
    if (along < 1 || along > len) continue;
    const across = Math.abs(-dx * sa + dy * ca) / (along * Math.tan(spread) + 1);
    if (across > 1) continue;
    const keep = strength * (1 - along / len) ** 0.8 * (1 - across * across * 0.7);
    const th = BAYER[(py & 3) * 4 + (px & 3)];
    if (keep <= th) continue;
    c.fillStyle = keep > th + 0.35 && across < 0.5 ? core : edge;
    c.fillRect(px, py, 1, 1);
  }
}
