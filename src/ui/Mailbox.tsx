import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { FORMS } from '../data/creatures';
import { INBOX_LIMIT, type InboxItem } from '../game/mail';
import { language, t } from '../i18n/language';
import { fetchInbox, hasUnreadMail } from '../net/account';
import { Win } from './layout';

function Envelope() {
  return <svg width="22" height="18" viewBox="0 0 22 18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <path d="M1 2h20v14H1zM1 3l10 7 10-7M1 15l7-7m6 0 7 7" />
  </svg>;
}

export function Mailbox() {
  const [open, setOpen] = useState(false);
  const [letters, setLetters] = useState<InboxItem[]>([]);
  const [selected, select] = useState('');
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const request = useRef(0);
  const current = letters.find(m => m.id === selected);
  const [unread, setUnread] = useState(false);
  const close = () => { setLetters([]); select(''); setOpen(false); };
  async function refresh(id?: string) {
    const n = ++request.current;
    setLoading(true); setError(false);
    try {
      const next = await fetchInbox(id);
      if (request.current === n) { setLetters(next); setUnread(next.some(m => !m.read)); }
    } catch { if (request.current === n) setError(true); }
    finally { if (request.current === n) setLoading(false); }
  }
  useEffect(() => {
    if (open) { void refresh(); return; }
    const check = () => {
      if (document.hidden) return;
      const n = ++request.current;
      void hasUnreadMail().then(value => {
        if (request.current === n && value !== undefined) setUnread(value);
      }).catch(() => {}); // 離線時保留上一次的紅點
    };
    check();
    const timer = window.setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    return () => {
      ++request.current;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); selected ? select('') : close(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open, selected]);
  const date = (m: InboxItem) => new Date(m.sentAt).toLocaleString(language === 'en' ? 'en' : 'zh-TW',
    { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const title = (m: InboxItem) => m.subject || t(m.form || m.pearls ? '來自港口的禮物' : '來自港口的信');
  return <>
    <button class="title-account mail-open" aria-label={unread ? '信箱有未讀信件' : '信箱'} title="信箱" onClick={() => setOpen(true)}>
      <Envelope />{unread && <i class="news-dot" />}
    </button>
    {open && createPortal(<div class="account-dialog" role="dialog" aria-label="信箱" aria-modal="true"
      onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <Win class="big-panel account-panel mailbox" title="信箱" onClose={close}>
        {error && <p class="small accent" role="alert">信箱同步失敗<button onClick={() => refresh(current?.id)}>重試</button></p>}
        {current ? <article class="mail-letter" key={current.id}>
          <button class="mail-back" onClick={() => select('')}>‹ 返回信箱</button>
          <h3 data-l10n="off">{title(current)}</h3>
          <time class="small dim">{date(current)}</time>
          {current.message && <p data-l10n="off" dir="auto">{current.message}</p>}
          {!!(current.form || current.pearls) && <div class="mail-gift">
            {!!current.pearls && <strong>◆ {current.pearls} {t('珍珠')}</strong>}
            {current.form && <strong>{current.mutant && <span>異變 </span>}{t(FORMS[current.form]?.name ?? current.form)}</strong>}
            <small>{current.pending ? '待入帳，請重新開啟遊戲同步。' : '已自動入帳'}</small>
          </div>}
        </article> : <>
          <div class="mail-bar small dim"><span>{letters.length} / {INBOX_LIMIT}</span>
            <button disabled={loading} onClick={() => refresh()}>{loading ? '收信中…' : '重新收信'}</button></div>
          {!letters.length && !loading && !error && <p class="dim mail-empty">目前沒有信件</p>}
          {letters.map(m => <button class={'mail-row' + (m.read ? '' : ' unread')} key={m.id}
            onClick={() => { select(m.id); if (!m.read || error) void refresh(m.id); }}>
            <Envelope /><span><b data-l10n="off">{title(m)}</b><time class="small">{date(m)}</time></span>
            {!m.read && <small>未讀</small>}
          </button>)}
          <small class="dim">保留最近 100 封信件</small>
        </>}
      </Win>
    </div>, document.body)}
  </>;
}
