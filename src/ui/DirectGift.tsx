import { useRef, useState } from 'preact/hooks';
import { MESSAGE_LIMIT, SUBJECT_LIMIT } from '../game/mail';
import { FORMS } from '../data/creatures';
import { crystals, ORIGIN } from '../data/origin';
import { t } from '../i18n/language';
import { postGift } from '../net/account';
import { MenuItem } from './Screens';

const companions = Object.values(FORMS).filter(f => !f.secret || f.id === 'pusen' || f.id === ORIGIN);
const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\s・·]+/g, '');

interface Choice { key: string; rank: number; dex: number }
export function DirectGift() {
  const [nickname, setNickname] = useState(''), [amount, setAmount] = useState('');
  const [query, setQuery] = useState('');
  const keyword = normalize(query);
  const matches = keyword ? companions.filter(f =>
    normalize(f.name).includes(keyword) || normalize(t(f.name)).includes(keyword)) : [];
  const [form, setForm] = useState(''), [mutant, setMutant] = useState(false);
  const [materials, setMaterials] = useState<string[]>([]);
  const [subject, setSubject] = useState(''), [message, setMessage] = useState('');
  const [choices, setChoices] = useState<Choice[]>([]);
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const pearls = Number(amount);
  const valid = !keyword && nickname.trim() && /^\d{0,6}$/.test(amount) && (pearls || form || message.trim()) && (form !== ORIGIN || materials.length === 4);
  function clear() { setChoices([]); setMsg(''); }
  function choose(id: string) {
    clear(); setQuery(''); setForm(id); setMutant(false); setMaterials([]);
  }
  function pick(id: string) {
    clear(); setMaterials(materials.includes(id) ? materials.filter(x => x !== id) : [...materials, id]);
  }
  async function send(choice?: string) {
    if (!valid || sending.current) return;
    sending.current = true; setBusy(true); setMsg('');
    try {
      const payload = { nickname: nickname.trim(), pearls, form, mutant: !!form && mutant,
        ...(form === ORIGIN && { materials: Object.keys(crystals).filter(id => materials.includes(id)) }),
        ...(subject.trim() || message.trim() ? { subject: subject.trim(), message: message.trim() } : {}) };
      // 只記錄重試用的識別碼與摘要，不存收件人或憑證；重整後可重試同一筆。
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(payload)));
      const key = 'directGift.' + Array.from(new Uint8Array(bytes)).join('-');
      const id = localStorage.getItem(key) || crypto.randomUUID();
      localStorage.setItem(key, id);
      const { status, body } = await postGift({ ...payload, id, choice });
      if (status === 200 && body.queued) {
        setNickname(''); setAmount(''); setQuery(''); setForm(''); setMutant(false); setMaterials([]); setChoices([]);
        setSubject(''); setMessage('');
        setMsg(pearls || form ? '已送出，對方下次登入時自動入帳。' : '信件已送出。');
        localStorage.removeItem(key);
      } else if (Array.isArray(body.choices)) {
        setChoices(body.choices);
        setMsg(body.choices.length ? '暱稱重複，請核對圖鑑排名再送出。' : '暱稱重複且無排名可核對，請對方先改名。');
      } else {
        setMsg(String(body.error ?? '尚未確認，請用相同內容重試。'));
        if ([400, 404, 409].includes(status)) { setChoices([]); localStorage.removeItem(key); }
      }
    } catch { setMsg('尚未確認，請用相同內容重試。'); }
    finally { sending.current = false; setBusy(false); }
  }
  return <details class="direct-gift">
    <summary>直接贈送</summary>
    <label class="login-field">收件人公開暱稱<input value={nickname} disabled={busy} maxLength={12}
      onInput={e => { clear(); setNickname(e.currentTarget.value); }} /></label>
    <label class="login-field">珍珠數量<input value={amount} disabled={busy} inputMode="numeric" maxLength={6} placeholder="0"
      onInput={e => { clear(); setAmount(e.currentTarget.value); }} /></label>
    <label class="login-field">夥伴
      <input type="search" placeholder="輸入夥伴名稱搜尋" aria-label="搜尋夥伴" autoComplete="off"
        value={query} disabled={busy} onInput={e => {
          clear(); setQuery(e.currentTarget.value); setForm(''); setMutant(false);
        }} />
    </label>
    {keyword ? <>
      {matches.length ? <div class="gift-matches">
        {matches.map(f => <button type="button" key={f.id} disabled={busy} onClick={() => choose(f.id)}>{t(f.name)}</button>)}
      </div> : <p class="small dim" role="status">找不到符合的夥伴</p>}
      <button type="button" class="gift-clear" disabled={busy} onClick={() => choose('')}>清除搜尋</button>
    </> : <select aria-label="夥伴" disabled={busy} onChange={e => choose(e.currentTarget.value)}>
      <option value="" selected={!form}>不送夥伴</option>
      {companions.map(f => <option key={f.id} value={f.id} selected={form === f.id}>{t(f.name)}</option>)}
    </select>}
    {form === ORIGIN && <fieldset class="gift-crystals" disabled={busy}>
      <legend>{`選四枚結晶（${materials.length}/4）`}</legend>
      {Object.entries(crystals).map(([id, c]) => <label class="login-check" key={id}><input type="checkbox" checked={materials.includes(id)}
        disabled={busy || (materials.length === 4 && !materials.includes(id))} onChange={() => pick(id)} /><span style={{ color: c.color }}>◆ {t(FORMS[id].name)}</span></label>)}
    </fieldset>}
    {form && form !== ORIGIN && <label class="login-check"><input type="checkbox" disabled={busy} checked={mutant}
      onChange={e => { clear(); setMutant(e.currentTarget.checked); }} />異變</label>}
    <label class="login-field">信件主旨<input value={subject} disabled={busy} maxLength={SUBJECT_LIMIT} placeholder="選填"
      onInput={e => { clear(); setSubject(e.currentTarget.value); }} /></label>
    <label class="login-field">信件內容<textarea value={message} disabled={busy} maxLength={MESSAGE_LIMIT} rows={4}
      placeholder="可附上留言，也能只寄文字。" onInput={e => { clear(); setMessage(e.currentTarget.value); }} /></label>
    <div class="small dim mail-count">{message.length} / {MESSAGE_LIMIT}</div>
    {msg && <p class="small accent" role="status">{msg}</p>}
    {choices.length ? choices.map(c => <MenuItem key={c.key} disabled={busy} onClick={() => send(c.key)}>圖鑑第 {c.rank} 名・{c.dex} 隻・送出</MenuItem>) :
      <MenuItem hot disabled={busy || !valid} onClick={() => send()}>{busy ? '送出中…' : '直接送出'}</MenuItem>}
  </details>;
}
