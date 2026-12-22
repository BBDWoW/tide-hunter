// 用到才載入的畫面：第一次開遊戲只下載標題、港口需要的程式，戰鬥等畫面在背景預先下載
import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { RecoverPanel } from './Recover';

/** 再載一次仍失敗、但網站連得上：多半是遊戲剛更新，舊檔案已經不在了，重新整理就會拿到新版 */
async function reloadIfOnline() {
  const ok = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok).catch(() => false);
  if (ok) location.reload();
}

export function lazyScreen<P extends object>(load: () => Promise<ComponentType<P>>) {
  let Comp: ComponentType<P> | null = null;
  let pending: Promise<void> | null = null;
  const preload = () => (pending ??= load().then((c) => { Comp = c; }).catch((e) => { pending = null; throw e; }));
  function Lazy(props: P) {
    const [state, setState] = useState<'wait' | 'ready' | 'failed'>('wait');
    const attempt = () => preload().then(() => setState('ready'));
    useEffect(() => {
      if (Comp) return;
      attempt().catch(() => setState('failed'));
      // 網路太慢，或恢復連線時：不用一直盯著「載入中」
      const slow = setTimeout(() => { if (!Comp) setState('failed'); }, 12_000);
      const online = () => { if (!Comp) attempt().catch(() => {}); };
      window.addEventListener('online', online);
      return () => { clearTimeout(slow); window.removeEventListener('online', online); };
    }, []);
    if (Comp) return <Comp {...props} />;
    if (state === 'failed') return <RecoverPanel title="畫面載入失敗" onRetry={() => attempt().catch(reloadIfOnline)}>請確認網路後再試一次。進度已經存好了。</RecoverPanel>;
    return <div class="lazy-loading" role="status">載入中……</div>;
  }
  return Object.assign(Lazy, { preload });
}
