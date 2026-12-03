import { useEffect, useRef, useState } from 'preact/hooks';
import idle from '../art/companions/ren-idle.webp';
import './RenCompanion.css';

type Placement = 'title' | 'fishing' | 'help' | 'starter';

export function RenCompanion({ placement }: { placement: Placement }) {
  const [meow, setMeow] = useState(false);
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const speak = () => {
    setMeow(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMeow(false), 1800);
  };

  return <div class={`ren-companion ren-companion--${placement}`}>
    <button type="button" class="ren-companion__button" aria-label="摸摸 Ren"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => { if (e.code === 'Space' || e.key === 'Enter') e.stopPropagation(); }}
      onClick={(e) => { e.stopPropagation(); speak(); }}>
      <span class="ren-companion__sprite" aria-hidden="true"><img src={idle} alt="" draggable={false} /></span>
    </button>
    <span class="ren-companion__live" role="status">{meow && <span class="ren-companion__bubble">喵！</span>}</span>
  </div>;
}
