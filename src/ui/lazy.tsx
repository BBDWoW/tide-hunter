// 用到才載入的畫面：第一次開遊戲只下載標題、港口需要的程式，戰鬥等畫面在背景預先下載
import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';

export function lazyScreen<P extends object>(load: () => Promise<ComponentType<P>>) {
  let Comp: ComponentType<P> | null = null;
  let pending: Promise<void> | null = null;
  const preload = () => (pending ??= load().then((c) => { Comp = c; }).catch((e) => { pending = null; throw e; }));
  function Lazy(props: P) {
    const [, setReady] = useState(0);
    useEffect(() => { if (!Comp) preload().then(() => setReady(1)).catch(() => setReady(-1)); }, []);
    return Comp ? <Comp {...props} /> : <div class="lazy-loading" role="status">載入中……</div>;
  }
  return Object.assign(Lazy, { preload });
}
