import { useEffect, useState } from 'preact/hooks';
import { FORMS } from '../data/creatures';
import { ultById } from '../data/ults';
import { SKILLS } from '../data/skills';
import type { ReplayFrame } from '../game/matchReport';
import { t } from '../i18n/language';
import { Sprite } from './components';

function describe(f: ReplayFrame) {
  return f.moves.map(m => (m.side ? '◀ ' : '▶ ') + t(SKILLS[m.skill]?.name ?? ultById(m.skill)?.name ?? '掙扎')).join('　');
}

export function Replay({ frames }: { frames: ReplayFrame[] }) {
  const [index, seek] = useState(0);
  const [playing, play] = useState(false);
  const frame = frames[index] ?? frames[0];
  useEffect(() => {
    if (!playing) return;
    if (index >= frames.length - 1) { play(false); return; }
    const timer = window.setTimeout(() => seek(index + 1), 1450);
    return () => clearTimeout(timer);
  }, [playing, index, frames.length]);
  if (!frame) return null;
  const total = (key: 'healing'|'damage', side: number) => frames.reduce((n,f) => n + f[key][side], 0);
  const dealt = frames.reduce((n,f) => n + (f.dealt ?? f.damage[1]), 0);
  const lines = frames.map(f => '#' + f.turn + ' ' + describe(f) + ' HP ' + f.hp.join(' / '));
  return <details class="album" onToggle={e => { if (!e.currentTarget.open) play(false); }}>
    <summary class="chip-btn">對戰回顧</summary>
    <p>造成傷害　{dealt}　承受傷害　{total('damage',0)}　回復　{total('healing',0)}</p>
    <div class="replay-stage">
      {frame.forms.map((id, i) => <div><Sprite form={id} size={60} flip={!i}/>
        <div>{FORMS[id]?.name}</div><b>HP {frame.hp[i]}</b>
        {frame.damage[i] > 0 && <span class="accent"> −{frame.damage[i]}</span>}</div>)}
    </div>
    <p>#{frame.turn}　{describe(frame)}</p>
    <input style={{width:'100%'}} type="range" aria-label="選擇回合" min="0" max={frames.length - 1} value={index} onInput={e => { play(false); seek(Number(e.currentTarget.value)); }}/>
    <div class="row-gap">
      <button class="chip-btn" onClick={() => { if (index === frames.length - 1) seek(0); play(!playing); }}>{playing ? '暫停' : '播放回顧'}</button>
      <a class="chip-btn" download="Tide-Hunter.txt" href={'data:text/plain;charset=utf-8,' + encodeURIComponent(lines.join('\n'))}>下載戰報</a>
      {frames.map((f, i) => f.knockout && <button class="chip-btn" onClick={() => { play(false); seek(i); }}>⚑ {f.turn}</button>)}
    </div>
  </details>;
}
