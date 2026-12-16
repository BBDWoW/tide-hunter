import { displayPlayerName, t } from '../i18n/language';
// 排行榜：★5 最快通關（遊玩時間）、圖鑑收服數量。資料來自每個帳號的雲端存檔。
import { useEffect, useState } from 'preact/hooks';
import type { BoardEntry, BoardView } from '../../server/board';
import { formatPlay } from '../game/playtime';
import { fetchBoard, session, syncNow } from '../net/account';
import { loadMeta } from '../game/meta';
import { Hint, Win } from './layout';
import { Icon } from './Icon';

type Tab = 'time' | 'dex';

export function BoardPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('time');
  const [view, setView] = useState<BoardView | null | 'loading'>('loading');
  useEffect(() => {
    let alive = true;
    void (async () => {
      // 有還沒上傳的進度（例如剛改名、剛收服）：先同步，排行榜才會是最新的
      if (session()?.dirty) await syncNow();
      let v = await fetchBoard();
      // 還沒上榜（例如很久沒存檔）：先上傳一次進度再看
      if (v && session() && v.me && v.me.dex == null && (await syncNow())) v = (await fetchBoard()) ?? v;
      if (alive) setView(v);
    })();
    return () => { alive = false; };
  }, []);
  const list: BoardEntry[] = view && view !== 'loading' ? view[tab] : [];
  const fmt = (e: number) => (tab === 'time' ? <span class="num">{formatPlay(e)}</span> : `${e} 種`);
  const me = view && view !== 'loading' ? view.me : undefined;
  const best5 = loadMeta().best5;
  return (
    <Win class="big-panel board-panel" title="排行榜" onClose={onClose}>
      <div class="login-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'time'} class={`chip-btn ${tab === 'time' ? 'hot' : ''}`} onClick={() => setTab('time')}>★5 最快通關</button>
        <button role="tab" aria-selected={tab === 'dex'} class={`chip-btn ${tab === 'dex' ? 'hot' : ''}`} onClick={() => setTab('dex')}>圖鑑收服</button>
        {tab === 'time'
          ? <Hint key="time" title="★5 最快通關"><p>用潮位 ★5 出海，打倒最終決戰的統領者所花的遊玩時間。</p><p>只有遊戲開著、而且有在操作時才計時。</p></Hint>
          : <Hint key="dex" title="圖鑑收服"><p>圖鑑裡收服過的潮靈種類數；一樣多的話，先達成的排前面。</p></Hint>}
      </div>
      {view === 'loading' ? <p class="small dim" role="status">讀取中……</p>
        : !view ? <p class="warn-text" role="alert">連不上排行榜，請確認網路後再試。</p>
        : list.length === 0 ? <p class="small dim">{tab === 'time' ? '還沒有人用 ★5 打倒統領者。第一名等你來拿！' : '還沒有紀錄。'}</p>
        : (
          <ol class="board-list">
            {list.map((e) => (
              <li key={`${e.rank}-${e.name}`} class={`${e.rank <= 3 ? `top top${e.rank}` : ''}${me?.[tab] === e.rank ? ' mine' : ''}`}>
                <b class="num board-rank">{e.rank <= 3 ? <Icon name="medal" size="2.4em" /> : null}{e.rank}</b><span class="board-name" data-l10n="off">{displayPlayerName(e.name)}{me?.[tab] === e.rank && <b class="board-me">{t('（你）')}</b>}</span><b class="board-val">{fmt(e.value)}</b>
              </li>
            ))}
          </ol>
        )}
      {view && view !== 'loading' && (
        <p class="board-me">
          {tab === 'time'
            ? (me?.time ? <>你：第 <b class="num">{me.time}</b> 名・{formatPlay(me.ms ?? 0)}</> : best5 ? <>你的紀錄：{formatPlay(best5.ms)}（上傳後就會上榜）</> : '你還沒有 ★5 通關紀錄')
            : (me?.dex ? <>你：第 <b class="num">{me.dex}</b> 名・{me.dexCount} 種</> : '登入並收服潮靈後就會上榜')}
        </p>
      )}
    </Win>
  );
}
