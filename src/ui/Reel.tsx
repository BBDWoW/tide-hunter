// 收線捕捉小遊戲：按住讓捕捉區往右，放開往左；讓魚待在區內，進度條滿就成功，張力條滿就斷線。
// 掙扎：稀有以上的魚收線時會換招（衝刺、潛到海底、跳出水面）。跳出水面時要在金色區域按一下。
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Rarity } from '../data/types';
import { randomSource } from '../game/rng';
import { JUMP, reelSim, reelZoneWidth, STRUGGLE, type Shown } from '../game/reel';
import { useHold } from './input';
import { hasSeenTip, markTipSeen } from './components';

const REEL_TIP = 'reel-first-start';

// onDone(ok, quality)：quality 0–1，收線過程中張力越低越高，會影響之後晃動的成功率
export function Reel({ rarity, hpRatio, hasStatus, name, zoneBonus = 0, seed, tutorial, onDone }: { rarity: Rarity; hpRatio: number; hasStatus: boolean; name: string; zoneBonus?: number; seed?: number; tutorial: boolean; onDone: (ok: boolean, quality: number) => void }) {
  const zoneRef = useRef<HTMLDivElement>(null), fishRef = useRef<HTMLDivElement>(null);
  const progRef = useRef<HTMLElement>(null), tenRef = useRef<HTMLElement>(null), cursorRef = useRef<HTMLElement>(null);
  const [shown, setShown] = useState<Shown>(null);
  const [flash, setFlash] = useState<'ok' | 'miss' | null>(null);
  const [phase, setPhase] = useState<'guide' | 'ready' | 'go' | 'ok' | 'fail'>(() => tutorial && !hasSeenTip(REEL_TIP) ? 'guide' : 'ready');
  const started = phase !== 'guide';
  const hold = useHold(started);
  const w = reelZoneWidth(rarity, hpRatio, hasStatus, zoneBonus);

  useEffect(() => {
    if (!started) return;
    const sim = reelSim({ rarity, hpRatio, w, random: randomSource(seed) }), st = sim.st;
    let raf = 0, last = performance.now(), t = 0, ended = false;
    let resultTimer: ReturnType<typeof setTimeout> | undefined, flashTimer: ReturnType<typeof setTimeout> | undefined;
    const loop = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; t += dt;
      if (t > 1 && !ended) {
        if (t - dt <= 1) setPhase('go');
        const r = sim.step(dt, hold.current);
        if (r.shown !== undefined) setShown(r.shown);
        if (r.judged !== undefined) { setFlash(r.judged ? 'ok' : 'miss'); clearTimeout(flashTimer); flashTimer = setTimeout(() => setFlash(null), 900); }
        if (r.end !== undefined) { ended = true; const ok = r.end; setShown(null); setPhase(ok ? 'ok' : 'fail'); resultTimer = setTimeout(() => onDone(ok, sim.quality()), 900); }
        zoneRef.current?.classList.toggle('in', st.inZ);
        if (cursorRef.current) cursorRef.current.style.left = `${sim.cursor() * 100}%`;
      }
      if (zoneRef.current) { zoneRef.current.style.left = `${(st.zx - w / 2) * 100}%`; zoneRef.current.style.width = `${w * 100}%`; }
      if (fishRef.current) { fishRef.current.style.left = `${st.fx * 100}%`; fishRef.current.dataset.mv = sim.move(); }
      if (progRef.current) progRef.current.style.width = `${Math.min(100, st.prog)}%`;
      if (tenRef.current) tenRef.current.style.width = `${Math.min(100, st.ten)}%`;
      if (!ended) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); clearTimeout(resultTimer); clearTimeout(flashTimer); };
  }, [started]);

  if (!started) {
    return (
      <div class="reel">
        <div class="reel-box reel-guide win">
          <b>第一次收線</b>
          <p>按住往右，放開往左。讓魚留在綠色捕捉區內。</p>
          <button class="mi hot" onClick={() => { markTipSeen(REEL_TIP); setPhase('ready'); }}>
            <span class="cursor" aria-hidden="true">▶</span><span class="mi-main">開始收線</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div class="reel" {...hold.bind}>
      <div class="reel-box win">
        <div class="reel-head">
          <b>收線捕捉 · {name}</b>
          <span class="muted">捕捉區寬度 {Math.round(w * 100)}%</span>
        </div>
        <div class="reel-meter"><span>進度</span><div class="meter"><i ref={progRef} class="prog" /></div></div>
        <div class="reel-meter"><span>張力</span><div class="meter"><i ref={tenRef} class="ten" /></div></div>
        <div class="track">
          <div class="zone" ref={zoneRef} />
          {shown?.k === 'dive' && <div class="reel-deep" aria-hidden="true" />}
          <div class="fish" ref={fishRef}><i class="fish-bubbles" aria-hidden="true"><b /><b /><b /></i><svg class="fish-px" viewBox="0 0 12 7" aria-hidden="true"><rect x="4" y="0" width="1" height="1" /><rect x="5" y="0" width="1" height="1" /><rect x="6" y="0" width="1" height="1" /><rect x="7" y="0" width="1" height="1" /><rect x="2" y="1" width="1" height="1" /><rect x="3" y="1" width="1" height="1" /><rect x="4" y="1" width="1" height="1" /><rect x="5" y="1" width="1" height="1" /><rect x="6" y="1" width="1" height="1" /><rect x="7" y="1" width="1" height="1" /><rect x="8" y="1" width="1" height="1" /><rect x="9" y="1" width="1" height="1" /><rect x="11" y="1" width="1" height="1" /><rect x="1" y="2" width="1" height="1" /><rect x="2" y="2" width="1" height="1" /><rect x="3" y="2" width="1" height="1" /><rect x="4" y="2" width="1" height="1" /><rect x="5" y="2" width="1" height="1" /><rect x="6" y="2" width="1" height="1" /><rect x="7" y="2" width="1" height="1" /><rect x="8" y="2" width="1" height="1" /><rect x="9" y="2" width="1" height="1" /><rect x="10" y="2" width="1" height="1" /><rect x="11" y="2" width="1" height="1" /><rect x="0" y="3" width="1" height="1" /><rect x="1" y="3" width="1" height="1" /><rect class="eye" x="2" y="3" width="1" height="1" /><rect x="3" y="3" width="1" height="1" /><rect x="4" y="3" width="1" height="1" /><rect x="5" y="3" width="1" height="1" /><rect x="6" y="3" width="1" height="1" /><rect x="7" y="3" width="1" height="1" /><rect x="8" y="3" width="1" height="1" /><rect x="9" y="3" width="1" height="1" /><rect x="10" y="3" width="1" height="1" /><rect x="1" y="4" width="1" height="1" /><rect x="2" y="4" width="1" height="1" /><rect x="3" y="4" width="1" height="1" /><rect x="4" y="4" width="1" height="1" /><rect x="5" y="4" width="1" height="1" /><rect x="6" y="4" width="1" height="1" /><rect x="7" y="4" width="1" height="1" /><rect x="8" y="4" width="1" height="1" /><rect x="9" y="4" width="1" height="1" /><rect x="10" y="4" width="1" height="1" /><rect x="11" y="4" width="1" height="1" /><rect x="2" y="5" width="1" height="1" /><rect x="3" y="5" width="1" height="1" /><rect x="4" y="5" width="1" height="1" /><rect x="5" y="5" width="1" height="1" /><rect x="6" y="5" width="1" height="1" /><rect x="7" y="5" width="1" height="1" /><rect x="8" y="5" width="1" height="1" /><rect x="9" y="5" width="1" height="1" /><rect x="11" y="5" width="1" height="1" /><rect x="4" y="6" width="1" height="1" /><rect x="5" y="6" width="1" height="1" /><rect x="6" y="6" width="1" height="1" /><rect x="7" y="6" width="1" height="1" /></svg></div>
        </div>
        {STRUGGLE[rarity].includes('jump') && (
          <div class={`reel-timing ${shown?.k === 'jump' ? 'on' : ''} ${shown?.air ? 'air' : ''}`} aria-hidden="true">
            <i class="sweet" style={{ left: `${JUMP.sweet[0] * 100}%`, width: `${(JUMP.sweet[1] - JUMP.sweet[0]) * 100}%` }} /><b ref={cursorRef} />
          </div>
        )}
        <p class={`reel-tip ${shown || flash ? 'struggle' : ''}`} role={shown || flash ? 'status' : undefined}>
          {phase === 'ready' && '準備……'}
          {phase === 'go' && (flash === 'ok' ? <b class="good">漂亮！抓準時機，收回一段線！</b>
            : flash === 'miss' ? <b class="bad">沒抓準時機，張力上升了！</b>
            : shown?.k === 'dash' ? <b class="warn">牠突然衝刺！快追上去！</b>
            : shown?.k === 'dive' ? <b class="warn">牠潛到海底了！跟著泡泡追！</b>
            : shown?.k === 'jump' ? <b class="warn">{shown.air ? '就是現在！游標到金色區域時按一下！' : '牠要跳出水面了……準備！'}</b>
            : '按住（滑鼠／觸控／空白鍵）讓捕捉區往右，放開就往左。讓魚待在綠色區域裡！')}
          {phase === 'ok' && <b class="good">收線成功！</b>}
          {phase === 'fail' && <b class="bad">線斷了，牠掙脫了！</b>}
        </p>
      </div>
    </div>
  );
}
