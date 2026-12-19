// 登入與試玩入口。有本機進度時，註冊可以把進度帶到新帳號。
import { Mailbox } from './Mailbox';
import { DirectGift } from './DirectGift';
import { LanguagePicker } from './LanguagePicker';
import { displayPlayerName, language, t } from '../i18n/language';
import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { changePassword, localProgress, login, logout, register, session } from '../net/account';
import { drawTitle } from '../render/scene';
import { sfx } from '../audio/engine';
import { GameScreen, Hint, SceneCanvas, Win, type Viewport } from './layout';
import { MenuItem } from './Screens';
import { Icon } from './Icon';
import { pvpName, setPvpName } from '../game/pvpLocal';
import { isAccountNickname } from '../game/playerName';

export function Login({ vp, onDone, trialComplete, resumeTrial, onTrial }: {
  vp: Viewport; onDone: (keptProgress: boolean) => void; trialComplete: boolean; resumeTrial: boolean; onTrial?: () => void;
}) {
  const local = localProgress();
  const [tab, setTab] = useState<'login' | 'register'>(local ? 'register' : 'login');
  const [inherit, setInherit] = useState(!!local);
  // 切換語言會重新載入頁面：先把輸入到一半的帳號名稱暫存起來
  const [name, setNameRaw] = useState(() => { try { return sessionStorage.getItem('tidehunter.login.name') ?? ''; } catch { return ''; } });
  const setName = (v: string) => { setNameRaw(v); try { sessionStorage.setItem('tidehunter.login.name', v); } catch { /* 無痕模式 */ } };
  const [pass, setPass] = useState('');
  const [pass2, setPass2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmLogin, setConfirmLogin] = useState(false);
  const [confirmDrop, setConfirmDrop] = useState(false);
  const completeHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (trialComplete) completeHeading.current?.focus();
  }, [trialComplete]);

  async function submit() {
    if (busy || !name || !pass) return;
    setError('');
    if (tab === 'register' && pass !== pass2) { setError('兩次輸入的密碼不一樣'); return; }
    // 這台裝置有舊進度卻要登入別的帳號：先提醒會被取代
    if (tab === 'login' && local && !confirmLogin) { setConfirmLogin(true); return; }
    // 註冊但不帶進度：這台裝置上的進度會被清掉，要再按一次確認
    if (tab === 'register' && local && !inherit && !confirmDrop) { setConfirmDrop(true); return; }
    setBusy(true);
    const err = tab === 'register' ? await register(name, pass, inherit) : await login(name, pass);
    setBusy(false);
    if (err) { setError(err); sfx('back'); return; }
    sfx('coin'); onDone(tab === 'register' && inherit);
  }

  const field = (label: string, value: string, set: (v: string) => void, type = 'text', auto = '') => (
    <label class="login-field">{label}<input type={type} value={value} autoComplete={auto} maxLength={type === 'password' ? 64 : 16}
      onInput={(e) => set((e.target as HTMLInputElement).value)} onKeyDown={(e) => { if (e.key === 'Enter') void submit(); }} /></label>
  );

  return (
    <GameScreen vp={vp} scene={<SceneCanvas draw={drawTitle} label="夕陽下的海面" />} outsideClose={false}
      panel={
        <Win class="big-panel login" title="潮汐獵手">
          <div class="login-side">
          <div class="login-logo" aria-hidden="true"><span class="title-en">TIDE HUNTER</span><b>潮汐獵手</b></div>
          {trialComplete ? (
            <div class="login-trial">
              <h2 ref={completeHeading} tabIndex={-1}>試玩完成！</h2>
              <p>免費註冊就能帶著試玩進度繼續冒險。</p>
            </div>
          ) : <p class="login-intro">釣魚、收服潮靈、一起進化。</p>}
          {onTrial && <div class="login-trial">
            <MenuItem hot disabled={busy} onClick={onTrial}>{resumeTrial ? '繼續試玩' : '免登入試玩'}</MenuItem>
            {!resumeTrial && <p class="small dim">先釣魚、打一場，再決定要不要註冊。</p>}
          </div>}
          {!trialComplete && <LanguagePicker />}
          {local && (!trialComplete || tab === 'login') && (
            <div class="login-inherit">
              <b>這台裝置上有你的遊戲進度</b>
              <span class="small">珍珠 ◆ {local.pearls}・棲息灣 {local.bay} 隻・圖鑑收服 {local.caught} 種{local.inRun ? '・冒險進行中' : ''}</span>
              {(tab !== 'register' || !inherit) && <MenuItem hot onClick={() => { sfx('select'); setTab('register'); setInherit(true); setConfirmLogin(false); }}>繼承進度（註冊新帳號）</MenuItem>}
            </div>
          )}
          </div>
          <div class="login-form">
          <div class="login-tabs auth-tabs" role="tablist" aria-label="帳號入口">
            <button role="tab" aria-selected={tab === 'login'} class={`chip-btn ${tab === 'login' ? 'hot' : ''}`} onClick={() => { setTab('login'); setError(''); setConfirmDrop(false); }}>登入</button>
            <button role="tab" aria-selected={tab === 'register'} class={`chip-btn auth-register ${tab === 'register' ? 'hot' : ''}`} onClick={() => { setTab('register'); setError(''); setConfirmLogin(false); }}>免費註冊</button>
          </div>
          {field('帳號', name, setName, 'text', 'username')}
          {field('密碼', pass, setPass, 'password', tab === 'register' ? 'new-password' : 'current-password')}
          {tab === 'register' && field('再輸入一次密碼', pass2, setPass2, 'password', 'new-password')}
          {tab === 'register' && local && (
            <label class="login-check"><input type="checkbox" checked={inherit} onChange={(e) => { setInherit((e.target as HTMLInputElement).checked); setConfirmDrop(false); }} />把這台裝置上的進度帶進新帳號</label>
          )}
          {tab === 'register' && local && !inherit && <p class="warn-text">不帶進度的話，這台裝置上的進度（包含試玩）會被清除，新帳號從頭開始。{confirmDrop ? '確定的話再按一次註冊。' : ''}</p>}
          {confirmLogin && <p class="warn-text">登入後會改用帳號裡的進度，這台裝置上的進度會被取代。想保留的話，請改用「繼承進度」註冊新帳號。確定的話再按一次登入。</p>}
          {error && <p class="warn-text" role="alert">{error}</p>}
          <div class="login-submit"><MenuItem hot disabled={busy || !name || !pass} onClick={() => void submit()}>{busy ? '連線中……' : tab === 'register' ? (inherit && local ? '註冊並繼承進度' : confirmDrop ? '確定註冊（清除進度）' : '註冊') : confirmLogin ? '確定登入' : '登入'}</MenuItem></div>
          {tab === 'register' && <p class="small dim">註冊即表示同意<a href="./about.html#terms" target="_blank" rel="noopener">服務條款</a>與<a href="./about.html#privacy" target="_blank" rel="noopener">隱私權政策</a>。<Hint title="帳號與密碼"><p>帳號 2～16 個字（文字、數字、底線、減號），密碼至少 6 個字。</p><p>密碼忘記就找不回來，請記好。</p></Hint></p>}
          {trialComplete && <LanguagePicker />}
          </div>
        </Win>
      } />
  );
}

/** 首頁的名字按鈕：改名字、看帳號、改密碼、登出 */
export function AccountChip({ onLogout }: { onLogout: () => void }) {
  const s = session();
  const [open, setOpen] = useState(false);
  const [oldP, setOldP] = useState(''), [newP, setNewP] = useState('');
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const [nick, setNick] = useState(pvpName), [draft, setDraft] = useState(nick), [nickMsg, setNickMsg] = useState('');
  // Esc 關閉「我的資料」
  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); setOpen(false); } };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [open]);
  if (!s) return null;
  const saveNick = () => {
    const error = isAccountNickname(draft, s.name) ? '公開暱稱請與登入帳號不同' : setPvpName(draft);
    if (error) { setNickMsg(error); sfx('back'); return; }
    const value = pvpName();
    setNick(value); setDraft(value); setNickMsg('名字改好了'); sfx('coin');
  };
  const synced = s.synced ? new Date(s.synced).toLocaleString(language === 'en' ? 'en' : 'zh-TW', { hour12: false }) : '—';
  return (<>
    <button class="title-account" onClick={() => { sfx('select'); setOpen(true); setMsg(''); setNickMsg(''); setDraft(nick); }} aria-label={`${t('我的名字')} ${displayPlayerName(nick)}`}><Icon name="user" /><span class="account-nick" data-l10n="off">{displayPlayerName(nick)}</span></button>
    <Mailbox key={s.name} />
    {open && createPortal(
      <div class="account-dialog" role="dialog" aria-modal="true" aria-label="帳號" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
        <Win class="big-panel account-panel" title="我的資料" onClose={() => setOpen(false)}>
          {s.canGift && <DirectGift />}
          <h3 class="sub-h with-hint">名字<Hint title="名字"><p>這個暱稱會公開顯示於排行榜與連線對戰。</p></Hint></h3>
          <label class="login-field">公開暱稱（最多 12 個字）<input value={draft} maxLength={12} onInput={(e) => setDraft((e.target as HTMLInputElement).value)} onKeyDown={(e) => { if (e.key === 'Enter') saveNick(); }} /></label>
          <MenuItem hot disabled={!draft.trim() || draft.trim() === nick} onClick={saveNick}>儲存名字</MenuItem>
          {nickMsg && <p class="small accent" role="status">{nickMsg}</p>}
          <h3 class="sub-h with-hint">帳號<Hint title="帳號"><p>登入後，進度會自動存到雲端，換裝置登入也能接著玩。</p></Hint></h3>
          <p class="small dim">登入帳號：<span data-l10n="off">{s.name}</span>・上次同步：{synced}</p>
          <h3 class="sub-h">修改密碼</h3>
          <label class="login-field">目前的密碼<input type="password" value={oldP} autoComplete="current-password" onInput={(e) => setOldP((e.target as HTMLInputElement).value)} /></label>
          <label class="login-field">新密碼<input type="password" value={newP} autoComplete="new-password" onInput={(e) => setNewP((e.target as HTMLInputElement).value)} /></label>
          <MenuItem disabled={busy || !oldP || !newP} onClick={async () => { setBusy(true); const e = await changePassword(oldP, newP); setBusy(false); setMsg(e ?? '密碼改好了。其他裝置需要重新登入。'); if (!e) { setOldP(''); setNewP(''); } }}>修改密碼</MenuItem>
          {msg && <p class="small accent" role="status">{msg}</p>}
          <h3 class="sub-h with-hint">登出<Hint title="登出"><p>登出前會先把進度上傳。</p><p>登出後這台裝置上的進度會清掉，要玩請再登入。</p></Hint></h3>
          <MenuItem disabled={busy} onClick={async () => { setBusy(true); const e = await logout(); setBusy(false); if (e) setMsg(e); else onLogout(); }}>登出</MenuItem>
        </Win>
      </div>, document.body,
    )}
  </>);
}
