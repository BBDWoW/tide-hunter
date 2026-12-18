import { arrival } from '../game/adventure';
// 特殊區域：打倒守護者的勝利動畫，以及守護者的獎勵三選一
import { useEffect, useRef, useState } from 'preact/hooks';
import { sfx } from '../audio/engine';
import type { DomainId } from '../data/domains';
import { next } from '../game/rng';
import { GUARDIAN } from '../game/guardian';
import { EGG_DROP, EGG_INFO } from '../game/eggs';
import { leaveSpecial, saveRun, ZONES, type RunState } from '../game/run';
import { fx } from '../render/fx';
import { drawSea } from '../render/scene';
import { Icon } from './Icon';
import { GameScreen, SceneCanvas, Win, type Viewport } from './layout';
import { MenuItem } from './Screens';

const W = 192, H = 108;
type Ctx = CanvasRenderingContext2D;
const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const seg = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
// 固定的偽亂數（每一格動畫都一樣，畫面不會亂跳）
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function sky(c: Ctx, top: string, bot: string) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function px(c: Ctx, x: number, y: number, s: number, col: string) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), s, s); }

// ── 聖林域 ──
function forestWin(c: Ctx, p: number, t: number) {
  const b = ease(seg(p, 0, 0.5));
  sky(c, mix('#0d2a17', '#ffe6a8', b * 0.7), mix('#1c4a22', '#8ad07a', b));
  // 旋轉的光芒
  c.save(); c.translate(W / 2, 52); c.rotate(t * 0.25);
  for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.fillStyle = `rgba(255,248,200,${0.12 * b})`; c.beginPath(); c.moveTo(0, 0); c.lineTo(-8, -140); c.lineTo(8, -140); c.fill(); }
  c.restore();
  c.fillStyle = `rgba(255,255,230,${0.9 * (1 - seg(p, 0.1, 0.4))})`; c.beginPath(); c.arc(W / 2, 52, 6 + 60 * ease(seg(p, 0, 0.35)), 0, 7); c.fill();
  // 花一朵朵開
  for (let i = 0; i < 16; i++) {
    const bl = ease(seg(p, 0.3 + rnd(i) * 0.4, 0.55 + rnd(i) * 0.4)), x = 6 + i * 12 + rnd(i + 5) * 6, y = 96 + rnd(i + 8) * 8;
    c.fillStyle = '#2f8f3a'; c.fillRect(x, y, 1, 12);
    if (bl <= 0) continue;
    const col = ['#ffb6d9', '#ffffff', '#ffe07a', '#c8a6ff'][i % 4];
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; px(c, x + Math.cos(a) * 3 * bl - 1, y + Math.sin(a) * 3 * bl - 1, 2, col); }
    px(c, x - 1, y - 1, 2, '#fff3a0');
  }
  // 花瓣飛散
  for (let i = 0; i < 40; i++) {
    const s = seg(p, 0.08, 1), a = rnd(i) * Math.PI * 2, d = s * (40 + rnd(i + 1) * 90);
    px(c, W / 2 + Math.cos(a) * d, 52 + Math.sin(a) * d * 0.7 + s * s * 30, 2, i % 2 ? '#ffc4e0' : '#ffffff');
  }
}

// ── 無稽區 ──
function voidWin(c: Ctx, p: number, t: number) {
  const dawn = ease(seg(p, 0.55, 1));
  sky(c, mix('#05010f', '#7fb6ff', dawn), mix('#1a0630', '#ffd9a8', dawn));
  const pull = ease(seg(p, 0, 0.42));
  // 星星被吸向中心
  if (p < 0.45) for (let i = 0; i < 80; i++) {
    const x0 = rnd(i) * W, y0 = rnd(i + 99) * H;
    px(c, x0 + (W / 2 - x0) * pull, y0 + (H / 2 - y0) * pull, 1, rnd(i + 3) < 0.5 ? '#ffffff' : '#c7a0ff');
  }
  // 爆開的光環
  const boom = seg(p, 0.42, 0.85);
  if (boom > 0) {
    c.strokeStyle = `rgba(255,240,255,${1 - boom})`; c.lineWidth = 4 * (1 - boom) + 1;
    c.beginPath(); c.arc(W / 2, H / 2, boom * 150, 0, 7); c.stroke();
    c.strokeStyle = `rgba(190,140,255,${1 - boom})`; c.beginPath(); c.arc(W / 2, H / 2, boom * 110, 0, 7); c.stroke();
    c.fillStyle = `rgba(255,255,255,${Math.max(0, 1 - boom * 3)})`; c.fillRect(0, 0, W, H);
  }
  // 星塵慢慢落下
  if (p > 0.5) for (let i = 0; i < 30; i++) px(c, rnd(i + 7) * W, ((rnd(i) + t * 0.08) % 1) * H, 1, `rgba(255,240,255,${1 - dawn * 0.6})`);
}

// ── 域核區域 ──
function coreWin(c: Ctx, p: number, t: number) {
  const ok = ease(seg(p, 0.5, 0.9));
  sky(c, mix('#081428', '#0a2a24', ok), mix('#0c2244', '#0e3a30', ok));
  // 資料流往上衝
  for (let i = 0; i < 32; i++) {
    const x = (i / 32) * W + 3, sp = 0.4 + rnd(i) * 0.6;
    for (let k = 0; k < 6; k++) { const y = H - (((t * sp * 60 + k * 18 + rnd(i + 3) * H) % (H + 20))); px(c, x, y, 2, ok > 0.5 ? `rgba(120,255,170,${0.8 - k * 0.1})` : `rgba(78,230,255,${0.8 - k * 0.1})`); }
  }
  // 光環慢慢停下來
  const spin = Math.max(0, 1 - seg(p, 0, 0.5));
  c.strokeStyle = ok > 0.5 ? '#9affc0' : '#4ee6ff'; c.lineWidth = 1;
  for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(W / 2, 50, 20 + k * 8, 7 + k * 2, (t * 2 * spin + k), 0, 7); c.stroke(); }
  c.fillStyle = `rgba(255,255,255,${Math.max(0, 1 - seg(p, 0.45, 0.6) * 1.2) * (p > 0.45 ? 1 : 0)})`; c.fillRect(0, 0, W, H);
  // 打勾
  if (ok > 0) {
    c.strokeStyle = '#d8ffe6'; c.lineWidth = 3; c.lineCap = 'square';
    c.beginPath(); c.moveTo(W / 2 - 10, 50); c.lineTo(W / 2 - 3, 57 * Math.min(1, ok * 2) + 50 * (1 - Math.min(1, ok * 2))); if (ok > 0.5) c.lineTo(W / 2 - 3 + (ok - 0.5) * 2 * 14, 57 - (ok - 0.5) * 2 * 16); c.stroke();
  }
}

function mix(a: string, b: string, k: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * Math.min(1, Math.max(0, k)))).join(',')})`;
}

const WIN_SCENES: Record<DomainId, typeof forestWin> = { forest: forestWin, void: voidWin, core: coreWin };

export function GuardianVictory({ zone, onDone }: { zone: DomainId; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [card, setCard] = useState(false);
  const done = useRef(false);
  const finish = () => { if (done.current) return; done.current = true; onDone(); };
  useEffect(() => {
    const c = ref.current!.getContext('2d')!; c.imageSmoothingEnabled = false;
    const dur = fx.reduce ? 1.4 : 3.4;
    const t0 = performance.now(); let raf = 0;
    sfx('bossdown');
    const cardAt = setTimeout(() => { setCard(true); sfx('fanfare'); }, dur * 550);
    const loop = (now: number) => {
      const t = (now - t0) / 1000, p = Math.min(1, t / dur);
      WIN_SCENES[zone](c, p, t);
      if (t < dur + 1.6) raf = requestAnimationFrame(loop); else finish();
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); clearTimeout(cardAt); };
  }, []);
  const g = GUARDIAN[zone];
  return (
    <div class={`zone-cut zc-${zone} win`} onClick={finish} role="dialog" aria-label={g.title}>
      <canvas ref={ref} width={W} height={H} />
      {card && <div class="zc-card">
        <span class="zc-eyebrow">守護者被打倒了</span>
        <b class="zc-name">{g.title}</b>
        <span class="zc-line">{g.line}</span>
      </div>}
      <span class="zc-skip">點一下{card ? '繼續' : '跳過'}</span>
    </div>
  );
}

/** 打倒守護者：先播勝利動畫，再三選一獎勵，最後回到原本的航線 */
export function GuardianReward({ vp, run, onDone }: { vp: Viewport; run: RunState; onDone: () => void }) {
  const [zone] = useState(() => run.guardianWin as DomainId); // 選完獎勵後 run 會清掉，所以先記住
  const g = GUARDIAN[zone];
  const [anim, setAnim] = useState(!run.story);
  const [result, setResult] = useState<string | null>(null);
  const pick = (i: number) => {
    const rw = g.rewards[i];
    run.shells += g.bonus;
    let text = rw.apply(run);
    if ((run.daily ? next(run.rng) : Math.random()) < EGG_DROP.guardian) { (run.eggs ??= []).push(zone); text += `守護者還留下了一顆「${EGG_INFO[zone].name}」！`; }
    run.guardianWin = undefined;
    leaveSpecial(run);
    arrival(run);
    saveRun(run);
    sfx('levelup');
    setResult(`${rw.name}：${text}`);
  };
  return (
    <>
      <GameScreen vp={vp} scene={<SceneCanvas draw={(c, t) => drawSea(c, t, ZONES[zone].theme)} label={ZONES[zone].name} />}
        panel={!anim && (
          <Win class="big-panel guardian-panel" title={`${g.title}　守護者的謝禮`}>
            {result ? <>
              <p class="accent">{result}</p>
              <p class="small dim">另外拿到了 {g.bonus} 枚貝殼幣。帶著謝禮回到原本的航線吧。</p>
              <MenuItem onClick={onDone} hot>回到航線</MenuItem>
            </> : <>
              <p class="small dim">{!run.story && g.line}選一樣帶走（另外固定給 {g.bonus} 枚貝殼幣）：</p>
              <div class="gr-row">
                {g.rewards.map((rw, i) => {
                  const ok = rw.can ? rw.can(run) : true;
                  return (
                    <button key={rw.id} class={`gr-card zc-${zone}`} disabled={!ok} onClick={() => pick(i)}>
                      <span class="gr-icon"><Icon name={rw.icon} size="2.2em" /></span>
                      <b>{rw.name}</b>
                      <span class="small">{ok ? rw.desc : '已經拿到最多層了'}</span>
                    </button>
                  );
                })}
              </div>
            </>}
          </Win>
        )} />
      {anim && <GuardianVictory zone={zone} onDone={() => setAnim(false)} />}
    </>
  );
}
