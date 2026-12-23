import { crystals, ORIGIN } from '../data/origin';
import { TapGuard } from './tapGuard';
import { recordFrame, saveMatch, seasonKey, type ReplayFrame } from '../game/matchReport';
import { Replay } from './Replay';
import { displayPlayerName, t } from '../i18n/language';
// 連線對戰：選單 → 建立／加入房間 → 大廳（設定、隊伍、準備）→ 對戰 → 結果。
// 戰鬥由伺服器當裁判（src/game/pvpRoom.ts），這裡只送出行動、播放結果。
import { useEffect, useRef, useState } from 'preact/hooks';
import { ultById } from '../data/ults';
import { FORMS } from '../data/creatures';
import { HELD, type HeldId } from '../data/held';
import { SKILLS } from '../data/skills';
import { RARITY_ORDER } from '../data/types';
import { active, ITEMS, type Action, type BattleState, type ItemId, type SideId } from '../game/battle';
import { ACHIEVEMENTS, loadMeta, saveMeta, type BayMon } from '../game/meta';
import { PVP_ITEM_MAX, PVP_LEVELS, PVP_MAX_WAGER, PVP_SIZES, bayUsable, skillSlots, type PvpLobby, type PvpSettings, type ServerMsg } from '../game/pvp';
import { configuredSkills, defaultSkills, energyWarning, skillProfile, expireEscrow, payWager, pvpName, savedTeam, settleWager, skillChoices, teamEntries } from '../game/pvpLocal';
import { newRun } from '../game/run';
import { PvpClient, pvpAvailable } from '../net/pvpClient';
import { drawBay } from '../render/scene';
import { sfx } from '../audio/engine';
import { Battle, type PvpDriver, type PvpUpdate } from './Battle';
import { ElemChip, RarityTag, Sprite, UltLine, skillPowerLabel } from './components';
import { Hint, GameScreen, SceneCanvas, Win, type Viewport } from './layout';
import { MenuItem } from './Screens';

type View = 'menu' | 'join' | 'team' | 'lobby' | 'battle' | 'result';
type EndMsg = Extract<ServerMsg, { t: 'end' }>;
const REASON: Record<EndMsg['reason'], string> = { ko: '', forfeit: '（有人認輸）', left: '（對手離開了）' };

export function PvpScreen({ vp, onBack, live }: { vp: Viewport; onBack: () => void; /** 是不是正在對戰（返回鍵要先問） */ live: { current: boolean } }) {
  const [view, setView] = useState<View>('menu');
  const [meta, setMeta] = useState(loadMeta);
  const [lobby, setLobby] = useState<PvpLobby | null>(null);
  const [error, setError] = useState('');
  const [invalidSlot, setInvalidSlot] = useState<number>();
  const submitted = useRef('');
  const [codeIn, setCodeIn] = useState('');
  const [status, setStatus] = useState('');
  const [away, setAway] = useState(0);
  const [end, setEnd] = useState<(EndMsg & { change: number; pearls: number }) | null>(null);
  const [battleKey, setBattleKey] = useState(0);
  const client = useRef<PvpClient | null>(null);
  const driver = useRef<(PvpDriver & { feed(u: PvpUpdate): void; items: Partial<Record<ItemId, number>> }) | null>(null);
  const run = useRef<ReturnType<typeof newRun> | null>(null);
  const backTo = useRef<View>('menu'); // 隊伍設定完回到哪裡
  const ended = useRef<EndMsg | null>(null);
  const inBattle = useRef(false);
  const rejoin = useRef(false); // 重新整理後回到原本那場對戰
  const frames = useRef<ReplayFrame[]>([]);
  const fair = useRef(false);
  const turn = useRef(1);
  const lastState = useRef<BattleState | null>(null); // 結果畫面顯示雙方隊伍與回合數
  const seenFoe = useRef(new Set<number>()); // 對手上場過的夥伴；沒上場的不揭露
  const forced = useRef(false);
  const [opening, setOpening] = useState(false);
  useEffect(() => {
    if (!opening) return;
    const timer = setTimeout(() => setOpening(false), 2100);
    return () => clearTimeout(timer);
  }, [opening]);

  useEffect(() => { expireEscrow(); setMeta(loadMeta()); return () => client.current?.close(); }, []);

  const lobbyRef = useRef(lobby); lobbyRef.current = lobby;
  /** 把存好的隊伍依房間的等級、人數、裝備規則送給伺服器 */
  const sendTeam = (st: PvpSettings) => {
    const m = loadMeta(), team = teamEntries(m, st.size, st.level, st.held, st.fair);
    // 記住送出的內容，避免裁判退件後的大廳廣播觸發無限重送。
    const key = JSON.stringify([st, team]);
    if (submitted.current === key) return;
    submitted.current = key;
    setInvalidSlot(undefined);
    setError('');
    if (team.length === st.size) client.current?.send({ t: 'team', team });
  };

  function connect(mode: { create: true } | { code: string }) {
    client.current?.close();
    submitted.current = ''; setInvalidSlot(undefined); lobbyRef.current = null;
    setError(''); setStatus('連線中……'); setLobby(null); setEnd(null); ended.current = null;
    const c = new PvpClient(mode);
    client.current = c;
    c.onStatus = (s) => {
      if (s === 'open') submitted.current = '';
      setStatus(s === 'retrying' ? '連線中斷，重新連線中……' : s === 'lost' ? '連線中斷了' : '');
    };
    c.on((msg) => onMsg(msg));
  }

  function onMsg(m: ServerMsg) {
    switch (m.t) {
      case 'error':
        if (rejoin.current) { rejoin.current = false; if (m.msg.includes('找不到')) { settleWager('lose'); setMeta(loadMeta()); setError('那場對戰已經結束了（離開太久，算輸）'); setView('menu'); break; } }
        if (m.teamSlot !== undefined) setInvalidSlot(m.teamSlot);
        setError(m.msg); sfx('back'); if (!lobbyRef.current) setView((v) => (v === 'lobby' ? 'menu' : v)); break;
      case 'lobby': {
        const prev = lobbyRef.current;
        if (rejoin.current && !prev) setTimeout(() => {
          // 回到房間卻沒有接著開打：原本那場已經結束了
          if (!rejoin.current) return;
          rejoin.current = false; settleWager('lose'); setMeta(loadMeta());
          client.current?.close(); client.current = null; setLobby(null); setError('那場對戰已經結束了（離開太久，算輸）'); setView('menu');
        }, 2000);
        lobbyRef.current = m.lobby; setLobby(m.lobby); setView((v) => (v === 'battle' || v === 'result' || v === 'team' ? v : 'lobby'));
        // 剛進房間、或設定改了：重新送隊伍
        if (!prev || JSON.stringify(prev.settings) !== JSON.stringify(m.lobby.settings) || !m.lobby.hasTeam[m.lobby.you]) sendTeam(m.lobby.settings);
        break;
      }
      case 'start': {
        rejoin.current = false;
        const l = lobbyRef.current;
        if (!payWager(m.settings.wager, l?.code ?? '')) { setError('珍珠不夠押注，已經認輸'); client.current?.send({ t: 'forfeit' }); break; }
        if (!inBattle.current) {
          frames.current = [];
          setOpening(true);
        }
        fair.current = !!m.settings.fair;
        if (!inBattle.current) seenFoe.current = new Set();
        turn.current = m.state.turn; lastState.current = m.state; seenFoe.current.add(m.state.sides[1].active);
        forced.current = m.state.needSwitch.some(Boolean);
        startBattle(m.state, m.items, m.deadline);
        break;
      }
      case 'waiting':
        if (driver.current && m.forecast) driver.current.forecast = m.forecast;
        break;
      case 'update':
        recordFrame(frames.current, m.state, m.events, turn.current, forced.current);
        turn.current = m.state.turn; lastState.current = m.state; seenFoe.current.add(m.state.sides[1].active);
        forced.current = m.state.needSwitch.some(Boolean);
        driver.current?.feed({ events: m.events, state: m.state }); if (driver.current) { driver.current.items = m.items; dl.current = m.deadline; if (run.current) run.current.items = { ...run.current.items, ...m.items } as never; } break;
      case 'opponentAway': setAway(m.seconds); break;
      case 'opponentBack': setAway(0); break;
      case 'end': {
        if (ended.current) break;
        ended.current = m;
        const r = settleWager(m.result);
        const full = { ...m, ...r };
        const profile = loadMeta();
        saveMatch(profile, frames.current, fair.current, m.result);
        saveMeta(profile);
        setMeta(loadMeta());
        // 擊倒：等戰鬥畫面播完再顯示結果；認輸、離線、回合用完：馬上顯示
        if (m.reason === 'ko' && inBattle.current) setEnd(full);
        else { setEnd(full); inBattle.current = false; setView('result'); }
        break;
      }
      default: break;
    }
  }

  const dl = useRef(0);
  function startBattle(state: BattleState, items: Partial<Record<ItemId, number>>, deadline: number) {
    dl.current = deadline;
    const queue: PvpUpdate[] = [];
    let waiter: ((u: PvpUpdate) => void) | null = null, push: ((u: PvpUpdate) => void) | null = null;
    const nextUpdate = () => new Promise<PvpUpdate>((res) => { const q = queue.shift(); if (q) res(q); else waiter = res; });
    const d = {
      initial: state, names: [state.sides[0].name, state.sides[1].name] as [string, string], items,
      deadline: () => dl.current,
      act: (a: Action) => { client.current?.send({ t: 'act', turn: state.turn, action: a }); return nextUpdate(); },
      force: (to: number) => { client.current?.send({ t: 'force', to }); return nextUpdate(); },
      next: nextUpdate,
      onPush: (fn: ((u: PvpUpdate) => void) | null) => { push = fn; if (fn && queue.length) fn(queue.shift()!); },
      forfeit: () => client.current?.send({ t: 'forfeit' }),
      feed: (u: PvpUpdate) => { if (waiter) { const w = waiter; waiter = null; w(u); } else if (push) { const p = push; push = null; p(u); } else queue.push(u); },
    };
    driver.current = d;
    const me = active(state, 0);
    const r = newRun(me);
    r.party = state.sides[0].team;
    r.items = { potion: 0, superpotion: 0, revive: 0, ether: 0, ...items } as never;
    r.catchBait = 0;
    run.current = r;
    inBattle.current = true; setEnd(null); ended.current = null;
    setBattleKey((k) => k + 1); setView('battle');
  }

  const closeTeam = () => { const m = loadMeta(); setMeta(m); if (lobby) sendTeam(lobby.settings); setView(backTo.current); };
  const leave = () => { client.current?.close(); client.current = null; setLobby(null); setView('menu'); };

  // ── 畫面 ──
  const scene = <SceneCanvas draw={(c, t) => drawBay(c, t, meta.bay.slice(0, 6).map((x) => ({ id: x.form, mutant: x.mutant })), vp.portrait)} label="連線對戰" />;

  live.current = view === 'battle';
  if (view === 'battle' && driver.current && run.current) {
    const foe = active(driver.current.initial, 1);
    return (<>
      <Battle key={battleKey} vp={vp} run={run.current} enc={{ mon: foe, rarity: FORMS[foe.form].rarity }} boss={false} pvp={driver.current}
        onEnd={() => { inBattle.current = false; setView('result'); }} />
      {opening && <button class="match-opening" onClick={() => setOpening(false)}>
        <TapGuard />
        {driver.current.initial.sides.map((side, i) => <div>
          <small>{ACHIEVEMENTS.find(a => !a.secret && a.id === lobby?.titles?.[i === 0 ? lobby.you : 1 - lobby.you])?.title}</small><b data-l10n="off">{displayPlayerName(side.name)}</b>
          <div>{side.team.map((m, k) => i === 1 && (m.hidden || k !== side.active) ? <span key={k} class="match-hidden" aria-label="還沒上場">?</span> : <Sprite key={k} form={m.form} size={40} mutant={m.mutant}/>)}</div></div>)}
      </button>}
      {away > 0 && <div class="pvp-toast" role="status">對手連線中斷，等待重新連線……（最多 {away} 秒）</div>}
      {status && <div class="pvp-toast" role="status">{status}</div>}
      {lobbyRef.current && <div class="pvp-room-tag">房間 {lobbyRef.current.code}</div>}
    </>);
  }

  const record = meta.pvpRecord;
  const stats = meta.matchStats;
  const moves = Object.entries(stats?.moves ?? {}).sort((a,b) => b[1] - a[1]);
  const moveCount = moves.reduce((sum, [,n]) => sum + n, 0);
  const season = meta.season?.month === seasonKey() ? meta.season : null;
  let panel;
  if (view === 'menu') {
    panel = (
      <Win class="big-panel pvp" title="連線對戰" onClose={onBack} closeLabel="返回">
        {!pvpAvailable() && <p class="warn-text">連線對戰的伺服器還沒開放，敬請期待。</p>}
        <p class="pvp-name">你的名字：<b class="accent" data-l10n="off">{displayPlayerName(pvpName())}</b><Hint title="你的名字"><p>對手看到的就是這個名字。</p><p>要改名字，請按首頁左上角的名字按鈕。</p></Hint></p>
        <p class="small dim">戰績：{record ? `${record.win} 勝 ${record.lose} 敗 ${record.draw} 和・珍珠 ${record.pearls >= 0 ? '+' : ''}${record.pearls}` : '還沒有對戰過'}　・ 珍珠 ◆ {meta.pearls}</p>
        {error && <p class="warn-text" role="alert">{error}</p>}
        {meta.pvpEscrow && pvpAvailable() && <p class="accent">有一場對戰還在進行中（房間 {meta.pvpEscrow.code}）</p>}
        <div class="pvp-menu">
          {meta.pvpEscrow && pvpAvailable() && <MenuItem hot onClick={() => { const code = meta.pvpEscrow!.code; sfx('select'); rejoin.current = true; setView('lobby'); connect({ code }); }} sub="斷線 60 秒內回來還能接著打">回到對戰</MenuItem>}
          <MenuItem hot={!meta.pvpEscrow} disabled={!pvpAvailable() || !savedTeam(meta).length} onClick={() => { sfx('select'); setView('lobby'); connect({ create: true }); }} sub="拿到房間碼給朋友">建立房間</MenuItem>
          <MenuItem disabled={!pvpAvailable() || !savedTeam(meta).length} onClick={() => { setError(''); setView('join'); }}>輸入房間碼</MenuItem>
          <MenuItem onClick={() => { backTo.current = 'menu'; setView('team'); }} sub={`${savedTeam(meta).length}/6 隻`}>隊伍與技能設定</MenuItem>
        </div>
        {stats && <p class="small">勝率　{Math.round(stats.wins * 100 / stats.games)}%　平均回合　{(stats.turns / stats.games).toFixed(1)}
        </p>}
        {!!moves.length && <details><summary class="chip-btn">技能使用率</summary>
          {moves.map(([skill, count]) => <p class="small">{SKILLS[skill]?.name ?? ultById(skill)?.name ?? '掙扎'}　×{count}　{(count * 100 / moveCount).toFixed(1)}%</p>)}
        </details>}
        {season && <p class="accent">個人賽季　{season.month}　{season.points}　{season.points >= 1200 ? '深海' : season.points >= 1100 ? '遠洋' : '近岸'}</p>}
        {meta.lastMatch && <Replay frames={meta.lastMatch}/>}
        {!savedTeam(meta).length && <p class="small accent">先到「隊伍與技能設定」選好要出戰的夥伴。</p>}
      </Win>
    );
  } else if (view === 'join') {
    panel = (
      <Win class="big-panel pvp" title="輸入房間碼" onClose={() => setView('menu')} closeLabel="返回">
        <p class="small">輸入朋友給你的 4 位數房間碼。</p>
        <input class="pvp-code-in" inputMode="numeric" maxLength={4} value={codeIn} onInput={(e) => setCodeIn((e.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 4))} aria-label="房間碼" />
        {error && <p class="warn-text" role="alert">{error}</p>}
        <MenuItem hot disabled={codeIn.length !== 4} onClick={() => { setView('lobby'); connect({ code: codeIn }); }}>加入</MenuItem>
      </Win>
    );
  } else if (view === 'team') {
    panel = <TeamEditor meta={meta} fair={!!lobby?.settings.fair} level={lobby?.settings.level ?? 30} heldOk={lobby?.settings.held ?? true} onClose={closeTeam} />;
  } else if (view === 'result' && end) {
    const win = end.result === 'win', draw = end.result === 'draw';
    // 伺服器送來的戰況已換成自己的視角：side 0 永遠是自己
    const fin = lastState.current, you = (lobby?.you ?? 0) as SideId;
    const sideRow = (side: SideId, label: string) => fin && (
      <div class={`pvp-res-team ${side === 0 ? 'mine' : 'foe'}`}>
        <span class="small">{label}</span>
        <div class="pvp-res-mons">{fin.sides[side].team.map((m, i) => side === 1 && (m.hidden || !seenFoe.current.has(i))
          ? <span key={i} class="hidden" aria-label="沒有上場">?</span>
          : <span key={i} class={m.hp <= 0 ? 'ko' : ''}><Sprite form={m.form} size={40} mutant={m.mutant} /></span>)}</div>
      </div>
    );
    panel = (
      <Win class="big-panel pvp" title="對戰結果" onClose={leave} closeLabel="離開">
        <TapGuard />
        <h2 class={`pvp-result ${win ? 'win' : draw ? '' : 'lose'}`}>{win ? '你贏了！' : draw ? '平手' : '你輸了……'}<small>{end.reason === 'forfeit' ? (win ? '（對手認輸）' : draw ? '' : '（你認輸了）') : end.reason === 'left' && !win ? '（你離線太久）' : REASON[end.reason]}</small></h2>
        {fin && <div class="pvp-res-board">
          {sideRow(0, '我方')}
          <b class="pvp-res-vs">VS<small>共 {Math.max(1, fin.turn - 1)} 回合</small></b>
          {sideRow(1, displayPlayerName(lobby?.names[1 - you] ?? '對手'))}
        </div>}
        <Replay frames={frames.current}/>
        {end.wager > 0 && <p class="pvp-wager">珍珠 <b class={end.change >= 0 ? 'accent' : 'warn-text'}>{end.change >= 0 ? '+' : ''}{end.change}</b>　現在 ◆ {end.pearls}</p>}
        <p class="small dim">戰績：{meta.pvpRecord?.win ?? 0} 勝 {meta.pvpRecord?.lose ?? 0} 敗 {meta.pvpRecord?.draw ?? 0} 和</p>
        <div class="pvp-menu">
          {client.current && end.reason !== 'left' && <MenuItem hot onClick={() => { client.current?.send({ t: 'rematch' }); setEnd(null); setView('lobby'); }}>再戰一場（回到房間）</MenuItem>}
          <MenuItem onClick={leave}>離開</MenuItem>
        </div>
      </Win>
    );
  } else {
    panel = <Lobby invalidSlot={invalidSlot} lobby={lobby} error={error} status={status} meta={meta} client={client.current}
      onTeam={() => { backTo.current = 'lobby'; setView('team'); }} onLeave={leave} />;
  }
  return <GameScreen vp={vp} scene={scene} panel={panel} outsideClose={false}
    onEsc={view === 'menu' ? onBack : view === 'join' ? () => setView('menu') : view === 'team' ? closeTeam : leave} />;
}

// ── 大廳：房間碼、雙方、設定、準備 ──
function Lobby({ invalidSlot, lobby, error, status, meta, client, onTeam, onLeave }: { invalidSlot?: number; lobby: PvpLobby | null; error: string; status: string; meta: ReturnType<typeof loadMeta>; client: PvpClient | null; onTeam: () => void; onLeave: () => void }) {
  if (!lobby) return <Win class="big-panel pvp" title="連線對戰" onClose={onLeave} closeLabel="離開"><p>{status || '連線中……'}</p>{error && <p class="warn-text" role="alert">{error}</p>}</Win>;
  const st = lobby.settings, host = lobby.you === 0, me = lobby.you, foe = (me === 0 ? 1 : 0) as SideId;
  const set = (p: Partial<PvpSettings>) => client?.send({ t: 'settings', settings: { ...st, ...p, items: { ...st.items, ...p.items } } });
  const entries = teamEntries(meta, st.size, st.level, st.held, st.fair);
  const team = savedTeam(meta), poor = meta.pearls < st.wager, short = team.length < st.size;
  const ready = lobby.ready[me];
  return (
    <Win class="big-panel pvp" title={`房間 ${lobby.code}`} onClose={onLeave} closeLabel="離開房間">
      {!lobby.names[foe] && <p class="pvp-code">房間碼 <b>{lobby.code}</b><span class="small dim">把房間碼告訴朋友，等對方加入……</span></p>}
      <div class="pvp-players">
        {[0, 1].map((i) => <div key={i} class={`pvp-player ${lobby.ready[i] ? 'ready' : ''}`}><span><b data-l10n="off">{lobby.names[i] ? displayPlayerName(lobby.names[i]) : t('（等待加入）')}</b>{i === me && <span class="small dim">（你）</span>}</span><span class="small">{lobby.ready[i] ? '✓ 準備好了' : lobby.hasTeam[i] ? '隊伍已送出' : lobby.names[i] ? '還沒準備' : ''}</span></div>)}
      </div>
      <h3 class="sub-h with-hint">對戰設定<Hint title="對戰設定"><p>設定由房主決定，你同意之後才按「準備」。</p></Hint></h3>
      <div class="with-hint"><label><input type="checkbox" checked={!!st.fair} disabled={!host} onChange={e => set({ fair: e.currentTarget.checked })}/>公平競技</label><Hint title="公平競技"><p>統一 Lv30 與個體值，停用道具、傳承與異色加成。</p><p>個人月賽季勝負 ±20 分。</p></Hint></div>
      <div class="pvp-settings">
        <label>等級<select disabled={!host || st.fair} value={st.level} onChange={(e) => set({ level: Number((e.target as HTMLSelectElement).value) })}>{PVP_LEVELS.map((l) => <option key={l} value={l}>Lv{l}</option>)}</select></label>
        <label>人數<select disabled={!host} value={st.size} onChange={(e) => set({ size: Number((e.target as HTMLSelectElement).value) })}>{PVP_SIZES.map((n) => <option key={n} value={n}>{n} 對 {n}</option>)}</select></label>
        <label>賭注珍珠<input type="number" min={0} max={Math.min(PVP_MAX_WAGER, host ? meta.pearls : PVP_MAX_WAGER)} step={10} disabled={!host || st.fair} value={st.wager} onChange={(e) => set({ wager: Math.min(meta.pearls, Number((e.target as HTMLInputElement).value) || 0) })} /></label>
        <label class="pvp-check"><input type="checkbox" disabled={!host || st.fair} checked={st.held} onChange={(e) => set({ held: (e.target as HTMLInputElement).checked })} />可以帶攜帶道具</label>
      </div>
      <div class="pvp-items">
        <span class="small dim">雙方各帶的道具：</span>
        {(Object.keys(ITEMS) as ItemId[]).map((id) => (
          <span key={id} class="pvp-item">{ITEMS[id].name}
            {host && !st.fair ? <select value={st.items[id] ?? 0} onChange={(e) => set({ items: { [id]: Number((e.target as HTMLSelectElement).value) } })}>{Array.from({ length: PVP_ITEM_MAX + 1 }, (_, n) => <option key={n} value={n}>×{n}</option>)}</select> : <b>×{st.items[id] ?? 0}</b>}
          </span>
        ))}
      </div>
      {st.wager > 0 && <p class="small accent">雙方各押 ◆ {st.wager}，贏家拿走 ◆ {st.wager * 2}。斷線超過 60 秒或認輸都算輸。</p>}
      <h3 class="sub-h">我的隊伍（Lv{st.level}）<button class="chip-btn" onClick={onTeam}>編輯隊伍與技能</button></h3>
      <div class="pvp-team">
        {entries.map(({ bayId, form, skills, mutant, held }, i) => {
          const warning = energyWarning(skills, held);
          return <div key={bayId} class="pvp-mon"><Sprite form={form} size={48} mutant={!st.fair && mutant} /><span>
            <b>{FORMS[form].name}</b>
            {invalidSlot === i && <strong class="warn-text"> ⚠ {t('請調整這隻夥伴')}</strong>}
            <span class="small dim">{skills.map(id => SKILLS[id]?.name).join('・')}{held ? `　攜帶：${HELD[held].name}` : ''}</span>
            {warning && <small class="accent">⚠ {t(warning)}</small>}
          </span></div>;
        })}
      </div>
      {short && <p class="warn-text">這個房間要 {st.size} 隻，你的隊伍只有 {team.length} 隻，請先編輯隊伍。</p>}
      {poor && <p class="warn-text">你的珍珠不夠押注（需要 ◆ {st.wager}，你有 ◆ {meta.pearls}）。</p>}
      {error && <p class="warn-text" role="alert">{error}</p>}
      {status && <p class="small dim">{status}</p>}
      <MenuItem hot={!ready} disabled={invalidSlot !== undefined || short || poor || !lobby.hasTeam[me] || !lobby.names[foe]} onClick={() => { sfx('select'); client?.send({ t: 'ready', ready: !ready }); }}>
        {ready ? '取消準備' : !lobby.names[foe] ? '等待對手加入' : '準備好了'}
      </MenuItem>
    </Win>
  );
}

// ── 隊伍與技能設定：從棲息灣挑最多 6 隻，每隻選技能和攜帶道具 ──
function TeamEditor({ meta, level, heldOk, fair, onClose }: { fair: boolean; meta: ReturnType<typeof loadMeta>; level: number; heldOk: boolean; onClose: () => void }) {
  const [team, setTeam] = useState(() => savedTeam(meta).map((x) => ({ bayId: x.bay.id, skills: x.skills, held: x.held })));
  const [previewLevel, setLv] = useState(level);
  const lv = fair ? 30 : previewLevel;
  const [bay, setBay] = useState(meta.bay);
  const [saveFailed, setSaveFailed] = useState(false);
  const [picking, setPicking] = useState<{ id: string; k: number } | null>(null);
  const bayOf = (id: string) => {
    const b = bay.find(entry => entry.id === id)!;
    return fair && b ? { ...b, legacy: null } : b;
  };
  const save = (next: typeof team) => {
    const m = loadMeta(); m.pvpTeam = next;
    const ok = saveMeta(m); setSaveFailed(!ok);
    if (ok) setTeam(next);
  };
  const toggle = (b: BayMon) => {
    sfx('select');
    if (team.some((x) => x.bayId === b.id)) save(team.filter((x) => x.bayId !== b.id));
    else if (team.length < 6) save([...team, { bayId: b.id, skills: [], held: null }]);
  };
  const saveSkills = (id: string, skills: string[]) => {
    const m = loadMeta(), target = m.bay.find(b => b.id === id);
    if (!target) return setSaveFailed(true);
    target.pvpSkills = { ...target.pvpSkills, [skillProfile(lv, fair)]: skills };
    const ok = saveMeta(m); setSaveFailed(!ok);
    if (ok) setBay(m.bay);
  };
  const setSkill = (i: number, k: number, id: string) => {
    const x = team[i];
    const skills = configuredSkills(bayOf(x.bayId), x.skills, lv, fair);
    const other = skills.indexOf(id);
    if (other >= 0) skills[other] = skills[k];
    skills[k] = id;
    saveSkills(x.bayId, skills);
  };
  const move = (i: number, d: number) => { const t = [...team]; const [x] = t.splice(i, 1); t.splice(Math.max(0, Math.min(t.length, i + d)), 0, x); save(t); };
  const list = meta.bay.filter(bayUsable).sort((x, y) => RARITY_ORDER.indexOf(FORMS[y.form].rarity) - RARITY_ORDER.indexOf(FORMS[x.form].rarity));
  return (
    <Win class="big-panel pvp" title={`隊伍與技能（${team.length}/6）`} onClose={onClose} closeLabel="完成">
      <div class="with-hint pvp-level"><label class="pvp-inline">對戰等級 <select disabled={fair} value={lv} onChange={(e) => setLv(Number((e.target as HTMLSelectElement).value))}>{PVP_LEVELS.map((l) => <option key={l} value={l}>Lv{l}</option>)}</select></label>
        <Hint title="隊伍與技能"><p>上場順序就是這裡的順序；房間只要 N 隻時，帶前 N 隻。</p><p>技能依對戰等級能學會的來選。</p><p>{fair ? t('公平競技配招') : t('一般配招依等級分開保存')}</p></Hint></div>
      {saveFailed && <p role="alert" class="warn-text">{t('配招儲存失敗，請重試')}</p>}
      {team.map((x, i) => {
        const b = bayOf(x.bayId); if (!b) return null;
        const skills = configuredSkills(b, x.skills, lv, fair), choices = skillChoices(b, lv);
        const warning = energyWarning(skills, heldOk ? x.held : null);
        return (
          <div key={x.bayId} class="pvp-edit">
            <div class="row-gap"><b class="num">{i + 1}</b><Sprite form={b.form} size={48} mutant={b.mutant} /><b>{b.blessed&&<span class="origin-gold">✦ </span>}{FORMS[b.form].name}</b><RarityTag r={FORMS[b.form].rarity} />
              <button class="chip-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="往前">▲</button><button class="chip-btn" disabled={i === team.length - 1} onClick={() => move(i, 1)} aria-label="往後">▼</button>
              <button class="chip-btn danger" onClick={() => toggle(b)}>移出</button></div>
            <button class="chip-btn" onClick={() => saveSkills(b.id, defaultSkills(b, lv))}>{t('恢復預設配招')}</button>
            {warning && <p class="small accent" role="status">⚠ {t(warning)}</p>}
            <div class="pvp-skills">
              {Array.from({ length: skillSlots(b.form) }, (_, k) => {
                const open = picking?.id === b.id && picking.k === k;
                return <div key={k} class="pvp-skill">
                  <button class={`pick skill-swap ${open ? 'on' : ''}`} disabled={!skills[k]} aria-expanded={open} aria-label={`技能 ${k + 1}`} onClick={() => { sfx('select'); setPicking(open ? null : { id: b.id, k }); }}>
                    <span class="skill-swap-no">技能 {k + 1}</span>
                    <span class="grow">{skills[k] ? <SkillDesc id={skills[k]} title /> : <span class="dim">（空）</span>}</span>
                    <span class="small accent">{open ? '收起' : '更換'}</span>
                  </button>
                  {open && <div class="skill-swap-list">
                    {choices.filter((id) => id !== skills[k]).map((id) => (
                      <button key={id} class="pick skill-swap" onClick={() => { sfx('select'); setSkill(i, k, id); setPicking(null); }}>
                        <span class="grow"><SkillDesc id={id} title /></span>
                        {skills.includes(id) && <span class="small dim skill-swap-no">對調</span>}
                      </button>
                    ))}
                  </div>}
                </div>;
              })}
            </div>
            <details class="pvp-all-skills">
              <summary>看全部可選的技能（{choices.length} 招）</summary>
              {choices.map((id) => <div key={id} class={`pvp-skill-row ${skills.includes(id) ? 'on' : ''}`}><SkillDesc id={id} title /></div>)}
            </details>
            <UltLine form={b.form} />
            {b.materials?.map(key => <div key={key} class="small" style={{ color: crystals[key]?.color }}>◆ {FORMS[key]?.name} · {crystals[key]?.effect}</div>)}
            {b.form !== ORIGIN && <label class="pvp-inline">攜帶道具 <select value={x.held ?? ''} onChange={(e) => save(team.map((y, j) => (j !== i ? y : { ...y, held: ((e.target as HTMLSelectElement).value || null) as HeldId | null })))}>
              <option value="">（不帶）</option>{(Object.keys(HELD) as HeldId[]).map((h) => <option key={h} value={h}>{HELD[h].name}：{HELD[h].desc}</option>)}
            </select>{!heldOk && <span class="small dim">　這個房間不能帶</span>}</label>}
          </div>
        );
      })}
      <h3 class="sub-h">棲息灣的夥伴（點一下加入／移出）</h3>
      <div class="pvp-bay">
        {list.map((b) => { const on = team.some((x) => x.bayId === b.id); return (
          <button key={b.id} class={`pick ${on ? 'in-cart' : ''}`} aria-pressed={on} disabled={!on && team.length >= 6} onClick={() => toggle(b)}>
            <Sprite form={b.form} size={48} mutant={b.mutant} /><span class="grow"><b>{b.blessed&&<span class="origin-gold">✦ </span>}{FORMS[b.form].name}</b></span><RarityTag r={FORMS[b.form].rarity} />{on && <b class="accent">✓</b>}
          </button>
        ); })}
        {!list.length && <p class="small dim">棲息灣還沒有夥伴，先去冒險帶夥伴回來吧。</p>}
      </div>
    </Win>
  );
}

/** 技能說明：屬性、威力、命中、能量、效果 */
function SkillDesc({ id, title = false }: { id: string; title?: boolean }) {
  const sk = SKILLS[id];
  if (!sk) return null;
  return (
    <p class="small skill-desc">
      {title && <b>{sk.name}　</b>}{sk.elem ? <ElemChip e={sk.elem} /> : <span class="dim">無屬性</span>}
      <span class="dim">　{skillPowerLabel(sk, '變化')}・命中 {sk.acc}・能量 {sk.cost}</span><br />{sk.desc}
    </p>
  );
}
