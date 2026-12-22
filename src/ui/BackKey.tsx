// 手機（瀏覽器）返回鍵：先關掉開著的視窗；在冒險途中會先問一聲，不會直接離開遊戲
import { useEffect, useRef, useState } from 'preact/hooks';
import { MenuItem } from './Screens';
import { Win } from './layout';

const armed = () => !!(history.state as { tide?: boolean } | null)?.tide;
const arm = () => { if (!armed()) history.pushState({ tide: true }, ''); };

export type BackRule = { ask: string } | { go: () => void } | 'leave';

export function BackKey({ rule, onHome }: { rule: () => BackRule; onHome: () => void }) {
  const [ask, setAsk] = useState('');
  const ref = useRef<HTMLDialogElement>(null);
  const now = useRef(rule); now.current = rule;
  useEffect(() => {
    // 瀏覽器規定：玩家點過畫面之後加的紀錄，返回鍵才會停在上面
    const pop = () => {
      if (armed()) return;
      const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[open]');
      const top = dialogs[dialogs.length - 1];
      if (top) { arm(); top.close(); return; }
      // 遊戲裡的視窗都認得 Esc：有視窗接手就只關視窗
      if (!document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))) { arm(); return; }
      const r = now.current();
      if (r === 'leave') { history.back(); return; }
      arm();
      if ('go' in r) r.go(); else setAsk(r.ask);
    };
    window.addEventListener('click', arm);
    window.addEventListener('popstate', pop);
    return () => { window.removeEventListener('click', arm); window.removeEventListener('popstate', pop); };
  }, []);
  useEffect(() => { if (ask && !ref.current?.open) ref.current?.showModal(); }, [ask]);
  if (!ask) return null;
  return (
    <dialog ref={ref} class="save-dialog" aria-labelledby="back-key-title" onClose={() => setAsk('')}>
      <Win>
        <h2 id="back-key-title">要回主選單嗎？</h2>
        <p class="small dim">{ask}</p>
        <div class="confirm-btns">
          <MenuItem hot onClick={() => ref.current?.close()}>繼續遊戲</MenuItem>
          <MenuItem onClick={() => { ref.current?.close(); onHome(); }}>回主選單</MenuItem>
        </div>
      </Win>
    </dialog>
  );
}
