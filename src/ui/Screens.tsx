import { glowing, fusionReady } from '../game/fusion';
import { OriginMovie, FusionChoice } from './Origin';
import { crystals, extraMoves } from '../data/origin';
import { partySize } from '../game/fusion';
import { TapGuard } from './tapGuard';
import { InspectButton } from './InspectButton';
import { mutations, seas } from '../data/hidden';
import { reactionTips } from '../game/reactions';
import { Album, VoyageHighlights } from './VoyageAlbum';
import { dispatchDone } from '../game/dispatch';
import { frontsAt, SEA_WEATHER, weatherOf } from '../game/weather';
import { sizeLabel } from '../game/size';
import { BOUNTY_BONUS, BOUNTY_REWARD, BOUNTY_TIER, boardOf, bountiesFor, bountyClaimable, bountyText, claimBounty, progressWith } from '../game/bounty';
import { HabitatPlate } from './HabitatPlate';
import { ROUTE_STORY_CLUES } from '../data/story';
import { chapterStory } from '../game/story';
import { language } from '../i18n/language';
import { LanguagePicker } from './LanguagePicker';
import { RenCompanion } from './RenCompanion';
import { BoardPanel } from './Board';
import { accountsEnabled, refreshGhosts } from '../net/account';
import { AccountChip } from './Login';
import { MOXU_ASCENDED, MOXU_BASE, MOXU_ASCENDED_SKILLS, MOXU_ASCENDED_ULT } from '../data/moxu';
import { GODHAND_COMPANION } from '../data/godhand';
import { pvpAvailable } from '../net/pvpClient';
import { drawEventArt, EVENT_ART } from '../render/eventArt';
import { DOMAINS, isDomain, type DomainId } from '../data/domains';
import { Icon } from './Icon';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { SKILLS } from '../data/skills';
import { FORMS, STARTERS } from '../data/creatures';
import { ELEM, effectiveness, RARITY, RARITY_ORDER, type Elem } from '../data/types';
import { ITEMS, statusLabel, type ItemId } from '../game/battle';
import { ancestryOf, blockRate, dodgeRate, formOf, maxHp, skillPool, skillSlots, xpToNext, type Mon } from '../game/creature';
import { bringBackSlots, releaseValue, achStats, ACHIEVEMENTS, bayCap, buyUpgrade, claimable, claimAchievement, claimDexReward, dexCaughtCount, DEX_REWARDS, loadMeta, saveMeta, titleOf, UPGRADES, upgradeCost, upLv, type BayMon, type Meta, type UpgradeId } from '../game/meta';
import { canUseLvPearl, LV_PEARLS, useLvPearl, type LvPearlId } from '../game/run';
import { dailyPartner, newRun, dailyRule, dailyRuleInfo, timeOfDay, TOD_INFO, MAX_STAR, STAR_RULES, todayKey, campHealMul, heldPrice, campSearch, campTrain, buyHeld, equipHeld, refreshCost, refreshShop, shopHeld, canUseOutside, FINAL_ZONE, FINAL_PEARLS, ZONE_CHOICES, healParty, loadDex, loadRun, markCaught, recordSizes, NODE_INFO, priceOf, saveRun, SHOP, spotName, totalStation, applyItemOutside, ZONES, zoneOf, type EventResult, type RunSettlement, type RunState, type ZoneId } from '../game/run';
import type { GameEvent } from '../game/events';
import { settlementCandidates, settlementPearls } from '../game/settlement';
import { APP_VERSION, CHANGELOG, hasUnreadNews, markNewsRead } from '../game/version';
import { loadSound, saveSound, sfx, type SoundSettings } from '../audio/engine';
import { fx, setReduceFx, qualities, setQuality, type Quality } from '../render/fx';
import { BOONS, LURES } from '../data/boons';
import { HELD, resonance, type HeldId } from '../data/held';
import { chartPos, drawChart, type ChartAnim, drawDeep, drawPort, drawSea, drawStarterScene, drawTitle, drawTitleWithRen, PEDESTALS, titleRenBerth, titleBoatDeckY, view as sceneView } from '../render/scene';
import { UltLine, useBuyToast, Tip, AbilityLines, Bar, Elems, IvDetail, IvStars, EnvHint, RarityTag, SkillLine, Sprite, StageTag, StyleMeter } from './components';
import { GameScreen, Hint, SceneCanvas, Win, type Viewport } from './layout';

export function MenuItem({ children, onClick, disabled, hot, sel, sub, onHover, onInspect }: { onInspect?: () => void; children: ComponentChildren; onClick: () => void; disabled?: boolean; hot?: boolean; sel?: boolean; sub?: ComponentChildren; onHover?: () => void }) {
  const props = {
    class: `mi ${hot ? 'hot' : ''} ${sel ? 'sel' : ''}`,
    onClick: () => { sfx('select'); onClick(); },
    disabled, onMouseEnter: onHover, onFocus: onHover, 'aria-pressed': sel,
  };
  const content = <><span class="cursor">▶</span><span class="mi-main">{children}</span>{sub && <span class="mi-sub">{sub}</span>}</>;
  return onInspect ? <InspectButton {...props} inspect={onInspect}>{content}</InspectButton>
    : <button {...props}>{content}</button>;
}

// ── 標題 ──
export function Title({ vp, hasSave, onNew, onDaily, onContinue, onDex, onHelp, onPort, onBay, onPvp, onLogout }: { onLogout: () => void; vp: Viewport; hasSave: boolean; onNew: () => void; onDaily: (day?: string) => void; onContinue: () => void; onDex: () => void; onHelp: () => void; onPort: () => void; onBay: () => void; onPvp: () => void }) {
  const dex = loadDex(), meta = loadMeta();
  useEffect(() => { void refreshGhosts(); }, []);
  const [stars, setStars] = useState(false);
  const [dailyInfo, setDailyInfo] = useState(false);
  // 有進行中的冒險時，開新局前先確認
  const [confirm, setConfirm] = useState<null | { k: 'new' | 'daily' | 'weekly'; go: () => void }>(null);
  const saved = hasSave ? loadRun() : null;
  const guard = (k: 'new' | 'daily' | 'weekly', go: () => void) => () => {
    if (saved?.settlement) onContinue();
    else if (hasSave) setConfirm({ k, go });
    else go();
  };
  const challengeName = confirm?.k === 'weekly' ? '每週挑戰' : confirm?.k === 'daily' ? '每日挑戰' : '新的冒險';
  const [star, setStar] = useState(meta.star ?? 0);
  const maxStar = meta.maxStar ?? 0;
  const today = todayKey(), daily = meta.daily?.day === today ? meta.daily : null;
  const monday = new Date(today + 'T00:00:00Z');
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
  const week = 'W' + monday.toISOString().slice(0, 10);
  const weekRule = dailyRuleInfo(dailyRule(week));
  const weekly = meta.weekly?.day === week ? meta.weekly : null;
  const weekParty = newRun(dailyPartner(week), undefined, { daily: week, preview: true }).party;
  const todayRule = dailyRuleInfo(dailyRule(today));
  const begin = () => { const m = loadMeta(); m.star = Math.min(star, maxStar); saveMeta(m); setStars(false); onNew(); };
  const openNew = () => (maxStar > 0 ? setStars(true) : onNew());
  const [news, setNews] = useState(false);
  const [board, setBoard] = useState(false);
  const [sound, setSound] = useState(false);
  const [snd, setSnd] = useState(loadSound);
  const [quality, chooseQuality] = useState(fx.quality);
  const [reduce, setReduce] = useState(fx.reduce);
  const updSnd = (p: Partial<SoundSettings>) => { const n = { ...snd, ...p }; setSnd(n); saveSound(n); };
  const [unread, setUnread] = useState(hasUnreadNews);
  const openNews = () => { setNews(true); setUnread(false); markNewsRead(); };
  const renDeck = useRef<HTMLDivElement>(null);
  const { boatX, deckX } = titleRenBerth(language === 'en' && !vp.portrait);
  const drawRenTitle = (ctx: CanvasRenderingContext2D, t: number) => {
    drawTitleWithRen(ctx, t, boatX);
    const deck = renDeck.current;
    const y = String(titleBoatDeckY(t));
    if (deck && deck.dataset.deckY !== y) {
      deck.dataset.deckY = y;
      deck.style.setProperty('--ren-deck-y', y);
    }
  };
  return (
    <GameScreen vp={vp}
      scene={<SceneCanvas draw={drawRenTitle} label="夕陽下的海面，潮靈躍出水面" />}
      overlay={<>
        <div class="title-logo">{language !== 'en' && <span class="title-en">TIDE HUNTER</span>}<h1>潮汐獵手</h1><span class="title-sub">釣起潮靈 · 收服 · 進化 · 挑戰霸主</span>{titleOf(meta) && <span class="title-badge"><Icon name="medal" /> {titleOf(meta)}</span>}</div>
        <div class="title-corner"><AccountChip onLogout={onLogout} />
        <span class="title-pearls" role="status" aria-label={`珍珠 ${meta.pearls}`} title="珍珠：用來招募夥伴、升級港口設施">◆ <b class="num">{meta.pearls}</b></span></div>
        <div class="title-tools">
          <button class="tool-btn" onClick={onHelp} aria-label="玩法說明"><Icon name="help" /></button>
          <button class="tool-btn" onClick={() => { setNews(false); setSound(!sound); }} aria-label="語言、聲音與特效設定"><Icon name={snd.muted ? 'mute' : 'sound'} /></button>
          <button class="tool-btn news-btn" onClick={() => { setSound(false); news ? setNews(false) : openNews(); }} aria-label="更新通知"><Icon name="news" /> 通知{unread && <i class="news-dot" aria-label="有新消息" />}</button>
        </div>
        {!sound && !news && !stars && !confirm && !dailyInfo && !board && (
          <div class="ren-title-deck" ref={renDeck} style={{ '--ren-deck-x': deckX, '--ren-deck-y': titleBoatDeckY(0) }}>
            <RenCompanion placement="title" />
          </div>
        )}
        <span class="app-version">v{APP_VERSION}</span>
      </>}
      onPanelClose={sound || news || stars || confirm || dailyInfo || board ? () => { setSound(false); setNews(false); setStars(false); setConfirm(null); setDailyInfo(false); setBoard(false); } : undefined}
      panel={dailyInfo ? (
        <Win class="big-panel challenge-panel" title="每日／每週挑戰" onClose={() => setDailyInfo(false)}>
          <div class="challenge-grid">
            <section class="challenge-card">
              <header class="with-hint"><Icon name="sun" /><b class="grow">每日挑戰</b><span class="small dim num">{today.slice(5).replace('-', '/')}</span>
                <Hint title="每日挑戰"><p>每天一個固定的起始夥伴、航線與亂數種子，所有玩家都一樣。</p><p>珍珠只在當天第一次結算時發放；港口設施的效果不套用。挑戰中的夥伴不會帶回棲息灣。</p></Hint></header>
              <div class="challenge-party">{[dailyPartner(today)].map(m => <Sprite key={m.uid} form={m.form} size={72} />)}</div>
              <div class="challenge-rule with-hint"><span class="small dim">今日規則</span><b class="grow">{todayRule.name}</b><Hint title={todayRule.name}><p>{todayRule.desc}</p></Hint></div>
              <div class="challenge-stats small">
                <span>今日最佳</span><b>{daily ? `${daily.best} 站` : '—'}</b>
                <span>三片海域</span><b>{daily?.win ? '已完成' : '未完成'}</b>
                <span>統領者</span><b>{daily?.finalWon ? '已擊倒' : '未擊倒'}</b>
              </div>
              <MenuItem onClick={() => { setDailyInfo(false); guard('daily', () => onDaily())(); }} hot>{daily?.paid ? '再挑戰一次' : '出發'}</MenuItem>
            </section>
            <section class="challenge-card weekly">
              <header class="with-hint"><Icon name="calendar" /><b class="grow">每週雙夥伴遠征</b><span class="small dim num">{week.slice(6).replace('-', '/')} 起</span>
                <Hint title="每週雙夥伴遠征"><p>每週一更換，帶著兩隻固定的夥伴出航，航線一整週都一樣。</p><p>珍珠只在本週第一次結算時發放；港口設施的效果不套用。挑戰中的夥伴不會帶回棲息灣。</p></Hint></header>
              <div class="challenge-party">{weekParty.map(m => <Sprite key={m.uid} form={m.form} size={72} />)}</div>
              <div class="challenge-rule with-hint"><span class="small dim">本週規則</span><b class="grow">{weekRule.name}</b><Hint title={weekRule.name}><p>{weekRule.desc}</p></Hint></div>
              <div class="challenge-stats small">
                <span>本週最佳</span><b>{weekly ? `${weekly.best} 站` : '—'}</b>
                <span>三片海域</span><b>{weekly?.win ? '已完成' : '未完成'}</b>
                <span>統領者</span><b>{weekly?.finalWon ? '已擊倒' : '未擊倒'}</b>
              </div>
              <MenuItem onClick={() => { setDailyInfo(false); guard('weekly', () => onDaily(week))(); }} hot>{weekly?.paid ? '再挑戰一次' : '出發'}</MenuItem>
            </section>
          </div>
        </Win>
      ) : confirm ? (
        <Win class="big-panel confirm-panel" title="還有進行中的冒險" onClose={() => setConfirm(null)} closeLabel="取消">
          <p>目前的冒險還沒結束{saved ? `（${saved.daily?.startsWith('W') ? '每週挑戰・' : saved.daily ? '每日挑戰・' : ''}第 ${totalStation(saved)} 站・夥伴 ${saved.party.length} 隻）` : ''}。</p>
          <p class="warn-text">{`開始${challengeName}會放棄目前的進度，沒辦法復原。`}</p>
          <div class="confirm-btns">
            <MenuItem onClick={() => { setConfirm(null); onContinue(); }} hot>繼續目前的冒險</MenuItem>
            <MenuItem onClick={() => { const g = confirm.go; setConfirm(null); g(); }}>放棄進度，開始{challengeName}</MenuItem>
          </div>
        </Win>
      ) : stars ? (
        <Win class="big-panel" title="選擇潮位（難度）" onClose={() => setStars(false)} hint={<><p>潮位越高，對手越強、物價越高，但結算珍珠每顆星 +20%。</p><p>用目前最高的潮位完成三片海域，就能解鎖下一級（最高 ★{MAX_STAR}）。</p></>}>
          <div class="star-pick">
            {Array.from({ length: maxStar + 1 }, (_, i) => (
              <button key={i} class={`chip-btn star-btn ${star === i ? 'on' : ''}`} onClick={() => setStar(i)}>{i ? '★'.repeat(i) : '標準'}</button>
            ))}
          </div>
          <ul class="star-rules">
            {star === 0 ? <li class="dim">標準難度。</li> : STAR_RULES.slice(0, star).map((t, i) => <li key={i}>★{i + 1}　敵方傷害、防禦、生命各再提高 15%{t && `・${t}`}</li>)}
          </ul>
          <p class="small accent">結算珍珠 +{star * 20}%</p>
          <MenuItem onClick={begin} hot>出航！</MenuItem>
        </Win>
      ) : sound ? (
        <Win class="big-panel sound-panel" title="語言、聲音與特效設定" onClose={() => setSound(false)} hint={<><p>聲音會在第一次點擊畫面後開始播放。</p><p>電腦上也可以按 M 鍵切換靜音。</p><p>「減少特效」會降低震動、閃光、光環與粒子效果。</p></>}>
          <LanguagePicker />
          <label class="snd-row"><span>背景音樂</span><input type="range" min="0" max="100" value={Math.round(snd.music * 100)} onInput={(e) => updSnd({ music: Number((e.target as HTMLInputElement).value) / 100 })} /><b>{Math.round(snd.music * 100)}</b></label>
          <label class="snd-row"><span>海浪與環境音</span><input type="range" min="0" max="100" value={Math.round(snd.amb * 100)} onInput={(e) => updSnd({ amb: Number((e.target as HTMLInputElement).value) / 100 })} /><b>{Math.round(snd.amb * 100)}</b></label>
          <label class="snd-row"><span>音效</span><input type="range" min="0" max="100" value={Math.round(snd.sfx * 100)} onInput={(e) => updSnd({ sfx: Number((e.target as HTMLInputElement).value) / 100 })} onChange={() => sfx('hit')} /><b>{Math.round(snd.sfx * 100)}</b></label>
          <label class="snd-row"><span>戰鬥畫質</span><select aria-label="戰鬥畫質" class="chip-btn" value={quality} onChange={e=>{
            const q=e.currentTarget.value as Quality; setQuality(q); chooseQuality(q);
          }}>{(Object.keys(qualities) as Quality[]).map(q=><option value={q}>{qualities[q]}</option>)}</select></label>
          <label class="snd-row fx-row"><span>減少特效</span><input type="checkbox" checked={reduce} onChange={(e) => { const v = (e.target as HTMLInputElement).checked; setReduce(v); setReduceFx(v); }} /><span class="small dim">降低震動、閃光、光環與粒子效果</span></label>
          <MenuItem onClick={() => updSnd({ muted: !snd.muted })} hot={snd.muted}>{snd.muted ? <><Icon name="mute" /> 目前靜音，點一下開啟聲音</> : <><Icon name="sound" /> 點一下靜音</>}</MenuItem>
        </Win>
      ) : board ? (
        <BoardPanel onClose={() => setBoard(false)} />
      ) : news && (
        <Win class="big-panel" title="更新通知" onClose={() => setNews(false)}>
          <div class="news-list">
            {CHANGELOG.map((entry) => (
              <article class="news-entry" key={entry.version}>
                <h3>{entry.title ?? `v${entry.version}`}</h3>
                <ul class="news-items">{entry.items.map((x) => <li key={x}>{x}</li>)}</ul>
                <time dateTime={entry.date}>{entry.date}</time>
              </article>
            ))}
          </div>
        </Win>
      )}
      dock={
        <div class="dock-center">
          <Win class="title-menu">
            {hasSave && <MenuItem onClick={onContinue} hot>{saved?.settlement ? '繼續結算' : '繼續冒險'}</MenuItem>}
            <MenuItem onClick={guard('new', openNew)} hot={!hasSave} sub={maxStar > 0 && (meta.star ?? 0) > 0 ? '★'.repeat(meta.star ?? 0) : undefined}>新的冒險</MenuItem>
            {meta.runs > 0 && <MenuItem onClick={() => setDailyInfo(true)}>每日／每週挑戰</MenuItem>}
            {meta.bay.length > 0 && <MenuItem onClick={onBay} sub={dispatchDone(meta) ? '● 派遣歸來' : (meta.eggs ?? []).some((e) => e.left <= 0) ? '● 蛋要孵化了' : `${meta.bay.length}/${bayCap(meta)}`}>棲息灣</MenuItem>}
            <MenuItem onClick={onPort} sub={claimable(meta, achStats(meta, dex)) ? '● 成就可領' : bountyClaimable(meta) ? '● 委託可領' : undefined}>港口</MenuItem>
            {meta.bay.length > 0 && pvpAvailable() && <MenuItem onClick={onPvp} sub={meta.pvpRecord ? `${meta.pvpRecord.win} 勝 ${meta.pvpRecord.lose} 敗` : undefined}>連線對戰</MenuItem>}
            {accountsEnabled() && <MenuItem onClick={() => setBoard(true)}>排行榜</MenuItem>}
            <MenuItem onClick={onDex} sub={`${dex.caught.length}/${Object.values(FORMS).filter((f) => !f.secret).length}`}>圖鑑</MenuItem>
          </Win>
        </div>
      } />
  );
}

// ── 選初始：預設三隻＋已招募＋棲息灣 ──
type StartOpt = { kind: 'base'; form: string } | { kind: 'bay'; bay: BayMon };
export function StarterPick({ vp, onPick, onBack, opening }: { vp: Viewport; onPick: (form: string) => void; onBack: () => void; opening?: boolean }) {
  const opts: StartOpt[] = STARTERS.map((form) => ({ kind: 'base', form }) as StartOpt);
  const [sel, setSel] = useState(1);
  const cur = opts[sel];
  const formOfOpt = (o: StartOpt) => (o.kind === 'base' ? o.form : o.bay.root);
  const f = FORMS[formOfOpt(cur)];
  const pick = () => onPick(formOfOpt(cur));
  const move = (d: number) => setSel((s0) => (s0 + d + opts.length) % opts.length);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.target instanceof HTMLButtonElement) return;
      if (e.key === 'ArrowLeft') move(-1);
      if (e.key === 'ArrowRight') move(1);
      if (e.key === 'Enter') pick();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });
  // 三座礁石台顯示「上一個、目前、下一個」
  const win = [-1, 0, 1].map((d) => (opts.length < 2 && d ? null : opts[(sel + d + opts.length) % opts.length]));
  return (
    <GameScreen vp={vp}
      scene={<SceneCanvas draw={(c, t) => drawStarterScene(c, t, win.map((o) => (o ? formOfOpt(o) : null)), 1)} label="可以選的夥伴站在礁石上" />}
      overlay={<>
        <Win class="banner starter-banner">{opening ? 'Ren：「選擇你這趟旅途的夥伴吧！」' : '第一次出海！選一隻成為你的第一位夥伴'}</Win>
        {opening && <RenCompanion placement="starter" />}
        <button class="tool-btn screen-back" onClick={onBack}>✕ 返回</button>
        {PEDESTALS.map((p, i) => (
          <button class="hit" key={i} aria-label={i === 0 ? '上一隻' : i === 2 ? '下一隻' : f.name} onClick={() => i !== 1 && move(i - 1)}
            style={{ left: `${((p.x - 26) / 256) * 100}%`, top: `${((p.y - 50) / 144) * 100}%`, width: `${(52 / 256) * 100}%`, height: `${(56 / 144) * 100}%` }} />
        ))}
      </>}
      dock={
        <div class="dock-split">
          <Win class="info">
            <div class="row-gap"><b class="big-name">{f.name}</b><Elems list={f.elems} /><StageTag form={f.id} />{cur.kind === 'bay' && <span class="bay-tag">棲息灣</span>}</div>
            <p class="small accent">選好的夥伴會住進棲息灣，之後每次出海都可以帶牠。只有第一次可以選喔！</p>
            {opening && <p class="small accent">Ren 看著漣漪裡浮起的三道影子。牠們跟著你的魚線一路游來，正在礁石上等你。</p>}
            <AbilityLines form={f.id} />
            <p class="small dim">{f.desc}</p>
          </Win>
          <Win class="cmd">
            <MenuItem onClick={pick} hot>就決定是你了！</MenuItem>
            <div class="cmd-grid">
              <MenuItem onClick={() => move(-1)}>◀ 上一隻</MenuItem>
              <MenuItem onClick={() => move(1)}>下一隻 ▶</MenuItem>
            </div>
          </Win>
        </div>
      } />
  );
}

// ── 港口 ──
export function Port({ vp, tab: tab0, onBack, onGacha }: { vp: Viewport; tab?: 'recruit'; onBack: () => void; onGacha: () => void }) {
  const [meta, setMeta] = useState(loadMeta);
  const [tab, setTab] = useState<'up' | 'bounty' | 'recruit' | 'bay' | 'ach'>(tab0 ?? (bountyClaimable(meta) ? 'bounty' : 'up'));
  const [buyNote, showBuy] = useBuyToast();
  const dex = loadDex(), st = achStats(meta, dex), canClaim = claimable(meta, st), canBounty = bountyClaimable(meta);
  const [, force] = useState(0);
  const refresh = () => { setMeta(loadMeta()); force((n) => n + 1); };
  return (
    <GameScreen vp={vp} scene={<SceneCanvas draw={(c, t) => drawPort(c, t, meta.bay.map((b) => ({ id: b.form, mutant: b.mutant })), false, vp.portrait)} label="補給港口" />}
      onPanelClose={onBack} outsideClose={false}
      panel={
        <Win class="big-panel port" title={`港口　珍珠 ◆ ${meta.pearls}`} onClose={onBack} closeLabel="返回標題" hint={tab !== 'bay' ? PORT_HINT[tab].body() : undefined} hintTitle={tab !== 'bay' ? PORT_HINT[tab].title : undefined}>
          {buyNote}
          <div class="tabs">
            {([['up', '設施升級'], ['bounty', `委託${canBounty ? ` ●${canBounty}` : ''}`], ['recruit', '招募夥伴'], ['ach', `成就${canClaim ? ` ●${canClaim}` : ''}`]] as const).map(([k, label]) => (
              <button key={k} class={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{label}</button>
            ))}
          </div>
          {tab === 'up' && (
            <div class="item-list">
              {(Object.keys(UPGRADES) as UpgradeId[]).map((id) => {
                const u = UPGRADES[id], lv = upLv(meta, id), cost = upgradeCost(id, lv);
                return (
                  <button class="pick shop-row" key={id} disabled={cost === undefined || meta.pearls < cost} onClick={() => { if (buyUpgrade(meta, id) !== false) { sfx('coin'); showBuy({ name: `${u.name} 升到 Lv${lv + 1}`, cost: cost!, cur: 'pearl', left: meta.pearls, note: u.desc(lv + 1) }); } refresh(); }}>
                    <span class="grow"><b>{u.name} <span class="num dim">Lv{lv}{u.endless ? '' : `/${u.costs.length}`}</span></b>
                      <span class="small dim">{cost !== undefined ? u.desc(lv + 1) : u.desc(lv)}</span></span>
                    <span class="num">{cost !== undefined ? `◆ ${cost}` : '已滿級'}</span>
                  </button>
                );
              })}
            </div>
          )}
          {tab === 'bounty' && <BountyBoardView meta={meta} onClaim={(pearls) => { sfx('coin'); showBuy({ name: '委託獎勵', cost: pearls, cur: 'pearl', left: meta.pearls, note: '珍珠已入帳' }); refresh(); }} />}
          {tab === 'recruit' && (
            <div class="item-list">
              <p>在港口邊拋下釣竿，就有機會釣到新的夥伴！</p>
              <p class="small">一次 ◆ 200・十連 ◆ 1800</p>
              <MenuItem onClick={onGacha} hot><Icon name="rod" /> 前往招募</MenuItem>
            </div>
          )}
          {tab === 'ach' && (
            <div class="item-list">
              <div class="end-stats small">
                <span>完成三片海域</span><b>{dex.clears} 次</b>
                <span>擊倒統領者</span><b>{dex.legend?.wins ?? 0} 次</b>
              </div>
              {titleOf(meta) && <p class="small">目前稱號：<b class="accent">「{titleOf(meta)}」</b></p>}
              {ACHIEVEMENTS.filter((a) => !a.secret || meta.achieved?.includes(a.id)).map((a) => {
                const got = meta.achieved?.includes(a.id), done = a.check(st);
                return (
                  <div class={`ach-row ${got ? 'got' : done ? 'ready' : ''}`} key={a.id}>
                    <span class="grow"><b><Icon name={got ? 'medal' : done ? 'sparkle' : 'lock'} /> {a.title}</b><span class="small dim">{a.desc}</span></span>
                    {got ? (meta.title === a.id ? <span class="small accent">使用中</span> : <button class="chip-btn" onClick={() => { meta.title = a.id; saveMeta(meta); refresh(); }}>設為稱號</button>)
                      : <button class="chip-btn" disabled={!done} onClick={() => { claimAchievement(meta, a.id); refresh(); }}>{done ? `領取 ◆ ${a.reward}` : `◆ ${a.reward}`}</button>}
                  </div>
                );
              })}
            </div>
          )}
        </Win>
      } />
  );
}

const PORT_HINT = {
  up: { title: '設施升級', body: () => <><p>用珍珠升級港口設施，效果是永久的。清單上寫的是升到下一級後的效果。</p><p>寫著「開局」的設施從下一趟冒險開始生效；每日、每週挑戰不套用設施效果。</p></> },
  bounty: { title: '懸賞委託', body: () => <><p>每天換一批委託，所有玩家都一樣。</p><p>出海的成果會在回港時累加進度，完成後回到這裡領取珍珠；三張都領完還有額外獎勵。</p></> },
  recruit: { title: '招募夥伴', body: () => <><p>在港口邊拋下釣竿，就有機會釣到新的夥伴。霸主與隱藏角色無法招募。</p><p>釣竿的顏色代表稀有度，水面變色就是「轉」，會再升一級。稀有的夥伴非常難釣到。</p></> },
  ach: { title: '成就', body: () => <><p>完成成就可以領取珍珠，也會解鎖稱號。</p><p>選一個稱號，就會顯示在主畫面上。</p></> },
};

// ── 懸賞委託板 ──
export function BountyBoardView({ meta, run, onClaim }: { meta: Meta; run?: RunState; onClaim?: (pearls: number) => void }) {
  const day = todayKey(), list = bountiesFor(day), board = boardOf(meta, day), prog = run ? progressWith(meta, run, day) : board.prog;
  const claim = (i: number) => { const got = claimBounty(meta, i, day); if (got && saveMeta(meta)) onClaim?.(got); };
  const allDone = board.claimed.every(Boolean);
  return (
    <div class="item-list bounty-board">
      {list.map((b, i) => {
        const p = Math.min(b.goal, prog[i]), done = p >= b.goal, got = board.claimed[i];
        return (
          <div class={`ach-row bounty-row tier-${b.tier} ${got ? 'got' : done ? 'ready' : ''}`} key={i}>
            <span class="bounty-tier">{BOUNTY_TIER[b.tier]}</span>
            <span class="grow"><b>{bountyText(b)}</b>
              <span class="bounty-prog"><Bar value={p} max={b.goal} kind="xp" /><span class="small num">{p}/{b.goal}</span></span></span>
            {run ? <span class={`small ${done ? 'accent' : 'dim'}`}>{got ? '已領取' : done ? '完成！' : `◆ ${BOUNTY_REWARD[b.tier]}`}</span>
              : got ? <span class="small accent">已領取</span>
              : <button class="chip-btn" disabled={!done} onClick={() => claim(i)}>{done ? `領取 ◆ ${BOUNTY_REWARD[b.tier]}` : `◆ ${BOUNTY_REWARD[b.tier]}`}</button>}
          </div>
        );
      })}
      {!run && <div class={`ach-row bounty-row bonus ${board.bonus ? 'got' : allDone ? 'ready' : ''}`}>
        <span class="bounty-tier"><Icon name="sparkle" /></span>
        <span class="grow"><b>三張委託全部完成</b></span>
        {board.bonus ? <span class="small accent">已領取</span> : <button class="chip-btn" disabled={!allDone} onClick={() => claim(3)}>{allDone ? `領取 ◆ ${BOUNTY_BONUS}` : `◆ ${BOUNTY_BONUS}`}</button>}
      </div>}
    </div>
  );
}

// ── 航程（海圖） ──
// 同一站只播一次「霧散開」動畫（開關視窗、重新整理畫面不重播）
let revealSeen = '';
const SAIL_MS = 900, REVEAL_MS = 1300;
export function Voyage({ vp, run, onGo, onNext, onQuit, onSpecial }: { vp: Viewport; run: RunState; onGo: () => void; onSpecial: (zone: DomainId) => void; onNext: () => void; onQuit: () => void }) {
  const opts = run.route[run.station];
  if (run.picked === null && opts.length === 1) run.picked = 0;
  // 營地做過的事記在存檔裡（存檔離開再回來也不能重來）
  const campKey = `${run.zone}-${run.zoneNo}-${run.station}`;
  const rested = run.camp?.key === campKey ? run.camp.text : null;
  const setRested = (text: string) => { run.camp = { key: campKey, text }; };
  const [panel, setPanel] = useState<'party' | 'items' | 'shop' | null>(null);
  const [confirmSave, setConfirmSave] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const saveDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = saveDialog.current;
    if (confirmSave && dialog && !dialog.open) dialog.showModal();
  }, [confirmSave]);
  // 漂流商店：購物車還有東西時，離開前先確認
  const shopCart = useRef(0);
  const [leaveAsk, setLeaveAsk] = useState(false);
  const leaveDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = leaveDialog.current; if (leaveAsk && d && !d.open) d.showModal(); }, [leaveAsk]);
  const leaveShop = () => { if (shopCart.current > 0) { sfx('select'); setLeaveAsk(true); } else onNext(); };
  const [preview, setPreview] = useState<number | null>(null);
  const [, force] = useState(0);
  // 先預覽並確認航線，到站後才進入遭遇或顯示營地等選項。
  // 海圖動畫：剛到這一站時霧散開、島浮出來；選好航線後小船先開過去再出發
  const revealT0 = useRef(revealSeen === `${run.seed}-${run.zone}-${run.zoneNo}-${run.station}` ? -1e9 : performance.now());
  revealSeen = `${run.seed}-${run.zone}-${run.zoneNo}-${run.station}`;
  const sail = useRef<{ from: [number, number]; to: [number, number]; t0: number } | null>(null);
  /** 點航點（海圖上的點或下方按鈕）：第一下預覽，同一個再點一下就出發 */
  const pickRoute = (j: number) => { if (weather[j] === 'storm') { sfx('select'); setPreview(null); return; } if (preview === j) { sfx('select'); choose(j); return; } sfx('select'); setPreview(j); };
  const choose = (j: number) => {
    if (sail.current) return;
    const path = run.path, last = path.length - 1;
    const from: [number, number] = last >= 0 ? chartPos(last, path[last], run.route[last].length) : chartPos(0, 0, 1);
    const to = chartPos(run.station, j, opts.length);
    setPanel(null);
    if (fx.reduce || run.station === 0) return arrive(j);
    sfx('cast');
    sail.current = { from, to, t0: performance.now() };
    force((n) => n + 1);
    setTimeout(() => { sail.current = null; arrive(j); }, SAIL_MS);
  };
  const arrive = (j: number) => {
    run.picked = j; saveRun(run);
    if (['fish', 'elite', 'treasure', 'event', 'crew'].includes(opts[j].kind)) { run.notice = undefined; onGo(); return; }
    force((n) => n + 1);
  };
  const chartAnim = (): ChartAnim => {
    const now = performance.now(), sp = sail.current;
    return { preview, reveal: Math.min(1, (now - revealT0.current) / REVEAL_MS), sail: sp ? { from: sp.from, to: sp.to, p: Math.min(1, (now - sp.t0) / SAIL_MS) } : undefined };
  };

  // 會移動的天氣：這一站被蓋住的航點、海圖上的位置與下一站的方向
  const weather = opts.map((_, j) => weatherOf(run, run.station, j));
  const fronts = frontsAt(run, run.station);
  const node = run.picked !== null ? opts[run.picked] : null;
  let action: { text: string; note?: string[]; btn: ComponentChildren; fn: () => void; alt?: { btn: string; fn: () => void }; more?: { btn: ComponentChildren; fn: () => void }[] } | null = null;
  const notice = run.notice;
  if (node) {
    const spot = spotName(run, node.spot);
    if (node.kind === 'fish') action = { text: `${spot.name}的釣點。${spot.desc}`, btn: '拋竿出擊', fn: onGo };
    else if (node.kind === 'elite') action = { text: `精英釣點（${spot.name}）。強大的潮靈盤據在這裡，打贏能挑更好的能力卡。`, btn: '挑戰精英', fn: onGo };
    else if (node.kind === 'treasure') action = { text: '寶藏點！海面閃閃發光，這裡只會釣到寶箱。', btn: '拋竿撈寶', fn: onGo };
    else if (node.kind === 'boss') action = { text: `海面暗了下來……${zoneOf(run).name}的霸主就在前方。先整理好隊伍吧。`, btn: '挑戰霸主', fn: onGo };
    else if (node.kind === 'portal' && node.target && isDomain(node.target)) {
      const target = node.target, tz = ZONES[target], domain = DOMAINS[target];
      action = {
        text: `發光的裂縫通往「${tz.name}」。打倒守護者可以挑一份謝禮，再回到這條航線。`, note: [`領域「${domain.name}」：${domain.short}`],
        btn: '進入', fn: () => onSpecial(target), alt: { btn: '不進去', fn: onNext },
      };
    }
    else if (node.kind === 'event') action = { text: '海面上好像發生了什麼事……要過去看看嗎？', btn: '前往查看', fn: onGo };
    else if (node.kind === 'crew' && node.ghost) action = { text: `一艘泛著青光的幽靈船從霧裡駛出，船帆上寫著「${node.ghost.name}」。那是別的獵手留下的隊伍，不能收服，但船上有不少貝殼幣。`, btn: '挑戰幽靈船', fn: onGo };
    else if (node.kind === 'crew') action = { text: NODE_INFO.crew.desc, btn: '挑戰船隊', fn: onGo };
    else if (node.kind === 'shop') action = { text: `漂流商店的老闆揮著手。你有 ${run.shells} 枚貝殼幣。`, btn: '逛商店', fn: () => setPanel('shop') };
    else {
      // 營地三選一：休息、特訓、探索
      const heal = (0.6 + (run.perks?.camp ?? 0)) * campHealMul(run);
      const done = (t: string) => { setRested(t); saveRun(run); force((n) => n + 1); };
      action = rested
        ? { text: rested, btn: '繼續航行', fn: onNext }
        : { text: '在小島上紮營，只夠時間做一件事。', note: [`休息：全隊回復 ${Math.round(heal * 100)}% HP，倒下的也會醒來`, '特訓：全隊獲得經驗　探索：找到道具'],
          btn: <><Icon name="fire" /> 休息</>, fn: () => { healParty(run, heal, true); done('夥伴們圍著營火睡了一覺，精神都恢復了。'); },
          more: [
            { btn: <><Icon name="train" /> 特訓</>, fn: () => done(campTrain(run)) },
            { btn: <><Icon name="search" /> 探索</>, fn: () => done(campSearch(run)) },
          ] };
    }
  }
  const routes = opts.map((route, j) => {
    const w = weather[j];
    if (w === 'storm') return { name: SEA_WEATHER.storm.name, desc: SEA_WEATHER.storm.desc, detail: `${NODE_INFO[route.kind].name}・${SEA_WEATHER.storm.route}` };
    const r = routeInfo(route);
    return w === 'fog' ? { ...r, detail: `${r.detail}・${SEA_WEATHER.fog.name}：${SEA_WEATHER.fog.route}` } : r;
  });
  function routeInfo(route: typeof opts[number]) {
    if (route.risky) return { name: '險灘精英', desc: '精英再升兩級，戰利金三倍。', detail: '等級 +2・金幣 ×3' };
    if (route.ghost) return { name: '幽靈船', desc: '別的獵手留下的隊伍', detail: `${route.ghost.name}・不能捕捉` };
    const { name, desc, preview } = NODE_INFO[route.kind];
    const spot = route.kind === 'fish' || route.kind === 'elite' ? spotName(run, route.spot).name : null;
    const target = route.kind === 'portal' && route.target ? ZONES[route.target].name : null;
    return { name, desc, detail: [spot ?? target, preview].filter(Boolean).join('・') };
  }

  const partyStrip = (
    <div class="party-strip">
      {run.party.map((m) => (
        <div class={`slot ${m.hp <= 0 ? 'ko' : ''}`} key={m.uid} title={formOf(m).name}>
          <Sprite form={m.form} size={48} mutant={m.mutant} />
          <Bar value={m.hp} max={maxHp(m)} />
          <span class="slot-lv">Lv{m.lv}</span>
        </div>
      ))}
    </div>
  );

  return (<>
    {run.glowNotice && fusionReady(run) && <OriginMovie mode="hint" forms={glowing(run).map(m=>m.form)} done={()=>{delete run.glowNotice;saveRun(run);force(n=>n+1);}}/>}
    {run.joining && run.fusion && <OriginMovie mode="join" forms={run.fusion.originals.map(x=>x.mon.form)} done={()=>{delete run.joining;saveRun(run);force(n=>n+1);}}/>}
    <GameScreen vp={vp}
      scene={<SceneCanvas draw={(c, t) => drawChart(c, run.glowNotice?0:t, run.route, run.station, run.picked, run.path, run.seed, zoneOf(run).theme, { ...chartAnim(), weather: fronts, blocked: weather.flatMap((w, j) => w === 'storm' ? [j] : []) })} label="海圖與航線" />}
      overlay={<>
        <div class="voy-status">
          <Win class="banner left"><span class="eyebrow">{run.daily ? `${run.daily.startsWith('W') ? '每週' : '每日'} · ${run.dailyRule ? dailyRuleInfo(run.dailyRule).name + ' · ' : ''}` : ''}{run.star ? `${'★'.repeat(run.star)} · ` : ''}{zoneOf(run).special ? '特殊區域' : `海域 ${run.zoneNo + 1}`} · {zoneOf(run).name}{isDomain(run.zone) && <span class="voy-domain" style={{ color: DOMAINS[run.zone].color }}> · 領域「{DOMAINS[run.zone].name}」</span>}</span><b>第 {run.station + 1} / {run.route.length} 站 · {node ? (node.ghost ? '幽靈船' : NODE_INFO[node.kind].name) : '選擇航線'}</b><span class={`tod-chip tod-${timeOfDay(run)}`}><Icon name={timeOfDay(run) === 'night' ? 'moon' : 'sun'} /> {TOD_INFO[timeOfDay(run)].name}</span></Win>
          <Win class="banner right"><span class="res"><Icon name="shell" /> {run.shells}</span><span class="res">捕捉餌 {run.catchBait}</span></Win>
          <div class="voy-tools">
            <button class={`tool-btn ${panel === 'party' ? 'on' : ''}`} onClick={() => setPanel(panel === 'party' ? null : 'party')}><Icon name="party" /> 隊伍</button>
            <button class={`tool-btn ${panel === 'items' ? 'on' : ''}`} onClick={() => setPanel(panel === 'items' ? null : 'items')}><Icon name="bag" /> 背包</button>
            <button class="tool-btn" disabled={!!sail.current} onClick={() => { setSaveFailed(false); setConfirmSave(true); }}><Icon name="save" /> 存檔</button>
          </div>
        </div>
        {run.picked === null && opts.map((_, j) => {
          const [x, y] = chartPos(run.station, j, opts.length);
          return <button key={j} class="hit" aria-label={`海圖・${routes[j].name}・${routes[j].detail}`} aria-pressed={preview === j}
            disabled={!!sail.current || weather[j] === 'storm'} onClick={() => pickRoute(j)}
            style={{ left: `${((x - 10) / 256) * 100}%`, top: `${((y - 18) / 144) * 100}%`, width: `${(20 / 256) * 100}%`, height: `${(20 / 144) * 100}%` }} />;
        })}
      </>}
      onPanelClose={panel && panel !== 'shop' ? () => setPanel(null) : undefined}
      panel={panel && (
        <Win class="big-panel" title={panel === 'party' ? `隊伍 ${partySize(run)}/6` : panel === 'shop' ? `漂流商店　貝殼幣 ${run.shells}` : '背包'} onClose={panel === 'shop' ? leaveShop : () => setPanel(null)} closeLabel={panel === 'shop' ? '離開商店' : '關閉'}>
          {panel === 'party' && <PartyList run={run} onChange={() => { saveRun(run); force((n) => n + 1); }} />}
          {panel === 'items' && <ItemList run={run} onChange={() => { saveRun(run); force((n) => n + 1); }} />}
          {panel === 'shop' && <ShopList run={run} onCart={(n) => { shopCart.current = n; }} onChange={() => { saveRun(run); force((n) => n + 1); }} />}
        </Win>
      )}
      dock={!vp.portrait && panel === 'shop' ? undefined : (
        <div class="dock-split">
          <Win class="msg">
            {notice && <p class="accent">{notice}</p>}
            {run.picked === null ? (
              <div class="voy-options" role="group" aria-label="航點預覽">
                {routes.map((route, j) => (
                  <button key={j} class={`voy-option ${weather[j] ? `wx-${weather[j]}` : ''}`} aria-pressed={preview === j} disabled={!!sail.current || weather[j] === 'storm'} title={route.desc}
                    onClick={() => pickRoute(j)}>
                    <b>{route.name}</b><span>{route.detail}</span>
                  </button>
                ))}
              </div>
            ) : <>
              {node && action && <p>{action.text}</p>}
              {node && action?.note && <ul class="voy-note">{action.note.map((x) => <li key={x}>{x}</li>)}</ul>}
              {partyStrip}
            </>}
          </Win>
          <Win class="cmd">
            {node && action ? (
              <div class="cmd-grid">
                <MenuItem onClick={() => { run.notice = undefined; action!.fn(); }} hot>{action.btn}</MenuItem>
                {action.alt && <MenuItem onClick={action.alt.fn}>{action.alt.btn}</MenuItem>}
                {action.more?.map((m, i) => <MenuItem key={i} onClick={m.fn}>{m.btn}</MenuItem>)}
              </div>
            ) : <>
              <MenuItem disabled={preview === null || !!sail.current} hot={preview !== null} onClick={() => { if (preview !== null) choose(preview); }}>
                {sail.current ? '航行中…' : preview === null ? '選擇航點（點兩下直接出發）' : `前往${routes[preview].name}`}
              </MenuItem>
              {!panel && fronts.length > 0 && <Tip inline id="sea-weather">海圖上的雲會移動：暴風雨擋住它蓋到的航點，濃霧裡深水區的潮靈會浮上來，比較容易釣到稀有和異變的潮靈。箭頭是它下一站會飄去的方向。</Tip>}
              {!panel && timeOfDay(run) !== 'day' && <Tip inline id={`tod-${timeOfDay(run)}`}>{TOD_INFO[timeOfDay(run)].desc}</Tip>}
              {partyStrip}
            </>}
          </Win>
        </div>
      )} />
    {leaveAsk && (
      <dialog ref={leaveDialog} class="save-dialog" aria-labelledby="leave-shop-title" onClose={() => setLeaveAsk(false)}>
        <Win>
          <h2 id="leave-shop-title">購物車還有東西，確定離開？</h2>
          <p class="small dim">還沒結帳的商品不會買。</p>
          <div class="confirm-btns">
            <MenuItem hot onClick={() => leaveDialog.current?.close()}>回去結帳</MenuItem>
            <MenuItem onClick={() => { leaveDialog.current?.close(); shopCart.current = 0; onNext(); }}>不買了，離開</MenuItem>
          </div>
        </Win>
      </dialog>
    )}
    {confirmSave && (
      <dialog ref={saveDialog} class="save-dialog" aria-labelledby="save-dialog-title" onClose={() => setConfirmSave(false)}>
        <Win>
          <h2 id="save-dialog-title">存檔並返回主畫面？</h2>
          {saveFailed && <p class="warn-text" role="alert">存檔失敗，請再試一次。</p>}
          <div class="confirm-btns">
            <MenuItem onClick={() => saveDialog.current?.close()}>取消</MenuItem>
            <MenuItem hot onClick={() => { if (saveRun(run)) onQuit(); else setSaveFailed(true); }}>存檔並返回</MenuItem>
          </div>
        </Win>
      </dialog>
    )}
  </>
  );
}


function ShopList({ run, onChange, onCart }: { run: RunState; onChange: () => void; onCart?: (count: number) => void }) {
  const stock = shopHeld(run);
  const [buyNote, showBuy] = useBuyToast();
  // 購物車：點商品先放進來，按「結帳」才真的扣錢、拿到東西
  const [cartHeld, setCartHeld] = useState<HeldId[]>([]);
  const [cartSupply, setCartSupply] = useState<Record<string, number>>({});
  const heldInCart = cartHeld.filter((h) => stock.includes(h)); // 換一批之後，不在架上的就拿掉
  const supplyLines = SHOP.filter((it) => (cartSupply[it.id] ?? 0) > 0);
  const total = heldInCart.reduce((a, h) => a + heldPrice(run, h), 0) + supplyLines.reduce((a, it) => a + priceOf(run, it) * cartSupply[it.id], 0);
  const left = run.shells - total, count = heldInCart.length + supplyLines.reduce((a, it) => a + cartSupply[it.id], 0);
  onCart?.(count);
  const addSupply = (id: string, d: number) => { sfx(d > 0 ? 'select' : 'back'); setCartSupply((c) => ({ ...c, [id]: Math.max(0, (c[id] ?? 0) + d) })); };
  const toggleHeld = (h: HeldId) => { sfx('select'); setCartHeld((c) => (c.includes(h) ? c.filter((x) => x !== h) : [...c, h])); };
  const clear = () => { sfx('back'); setCartHeld([]); setCartSupply({}); };
  const checkout = () => {
    if (!count || left < 0) return;
    const names: string[] = [];
    for (const h of heldInCart) if (buyHeld(run, h)) names.push(HELD[h].name);
    for (const it of supplyLines) for (let k = 0; k < cartSupply[it.id]; k++) { const c = priceOf(run, it); if (run.shells < c) break; run.shells -= c; it.buy(run); if (!k) names.push(cartSupply[it.id] > 1 ? `${it.name}×${cartSupply[it.id]}` : it.name); }
    sfx('coin');
    showBuy({ name: `買了 ${count} 件`, icon: 'bag', cost: total, cur: 'shell', left: run.shells, note: names.join('、') });
    setCartHeld([]); setCartSupply({}); onChange();
  };
  return (
    <div class="item-list">
      {buyNote}
      <h3 class="sub-h">攜帶道具</h3>
      {stock.map((h) => { const price = heldPrice(run, h), inCart = heldInCart.includes(h); return (
        <button class={`pick shop-row ${inCart ? 'in-cart' : ''}`} key={h} aria-pressed={inCart} disabled={!inCart && left < price} onClick={() => toggleHeld(h)}>
          <span class="grow"><b><Icon name={HELD[h].icon} /> {HELD[h].name}</b><span class="small dim">{HELD[h].desc}</span></span>
          <span class="num">{inCart ? <span class="cart-tag">✓ 在購物車</span> : <><Icon name="shell" /> {price}</>}</span>
        </button>
      ); })}
      {!stock.length && <p class="small dim">攜帶道具賣完了。</p>}
      <button class="chip-btn" disabled={run.shells - total < refreshCost(run)} onClick={() => { const c = refreshCost(run); if (refreshShop(run)) { sfx('coin'); showBuy({ name: '換了一批攜帶道具', icon: 'refresh', cost: c, cur: 'shell', left: run.shells }); } onChange(); }}><Icon name="refresh" /> 換一批（<Icon name="shell" /> {refreshCost(run)}，馬上扣）</button>
      <h3 class="sub-h">補給</h3>
      {SHOP.map((it) => { const n = cartSupply[it.id] ?? 0, price = priceOf(run, it); return (
        <div class={`pick shop-row ${n ? 'in-cart' : ''}`} key={it.id}>
          <button class="shop-add grow" disabled={left < price} onClick={() => addSupply(it.id, 1)}>
            <span class="grow"><b>{it.name}</b><span class="small dim">{it.desc}</span></span>
            <span class="num"><Icon name="shell" /> {price}</span>
          </button>
          {n > 0 && <span class="cart-qty"><button class="chip-btn" aria-label={`少買一個${it.name}`} onClick={() => addSupply(it.id, -1)}>−</button><b class="num">×{n}</b><button class="chip-btn" aria-label={`多買一個${it.name}`} disabled={left < price} onClick={() => addSupply(it.id, 1)}>＋</button></span>}
        </div>
      ); })}
      <div class="cart-bar" role="region" aria-label="購物車">
        <span class="cart-sum">{count ? <><span class="cart-line">購物車 <b>{count}</b> 件・合計 <b class="num"><Icon name="shell" /> {total}</b></span><span class="small dim">結帳後剩 {left}</span></> : <span class="dim">點商品加入購物車，再按結帳。</span>}</span>
        {count > 0 && <button class="chip-btn" onClick={clear}>清空</button>}
        <button class="chip-btn hot" disabled={!count || left < 0} onClick={checkout}>結帳</button>
      </div>
    </div>
  );
}

/** 屬性共鳴的說明（隊伍同屬性 3 隻以上） */
export function ResoLine({ run }: { run: RunState }) {
  const r = Object.entries(resonance(run.party.map((m) => formOf(m).elems))) as [Elem, number][];
  const count = (e: Elem) => run.party.filter((m) => formOf(m).elems.includes(e)).length;
  const help = <Hint title="屬性共鳴"><p>隊伍有 3 隻同屬性時，該屬性的技能威力 +15%；4 隻以上 +25%。</p></Hint>;
  if (!r.length) return <p class="small dim with-hint">屬性共鳴：還沒有{help}</p>;
  return <p class="small reso">{help}{r.map(([e, b]) => <span key={e} class="reso-tag" style={{ borderColor: ELEM[e].color }}>{ELEM[e].name} ×{count(e)}：{ELEM[e].name}技能 +{Math.round(b * 100)}%</span>)}</p>;
}

function HeldRow({ run, m, onChange }: { run: RunState; m: Mon; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const bag = [...new Set(run.heldBag ?? [])] as HeldId[];
  return (
    <div class="held-row">
      <span class="small">攜帶：{m.held ? <b><Icon name={HELD[m.held].icon} /> {HELD[m.held].name}</b> : <span class="dim">（無）</span>}{m.held && <span class="dim">　{HELD[m.held].desc}</span>}</span>
      {(bag.length > 0 || m.held) && <button class="chip-btn" onClick={() => setOpen(!open)}>{open ? '收起' : m.held ? '更換' : '裝上'}</button>}
      {open && (
        <div class="held-pick">
          {bag.map((h) => <button class="chip-btn" key={h} onClick={() => { equipHeld(run, m, h); setOpen(false); onChange(); }}><Icon name={HELD[h].icon} /> {HELD[h].name}<span class="dim">・{HELD[h].desc}</span></button>)}
          {m.held && <button class="chip-btn danger" onClick={() => { equipHeld(run, m, null); setOpen(false); onChange(); }}>卸下</button>}
        </div>
      )}
    </div>
  );
}

function CompanionSkills({ mon, onChange }: { mon: Mon; onChange: () => void }) {
  const [slot, setSlot] = useState<number | null>(null);
  const pool = skillPool(mon);
  const slots = skillSlots(mon);
  const label = mon.form === 'pusen' ? '更換普森啦羅技能' : mon.form === GODHAND_COMPANION ? '更換神之手技能' : mon.form === 'oracle' ? '更換靈龜技能' : '更換技能';
  const spare = pool.filter(([, id]) => !mon.skills.includes(id));
  if (slots < 2 || !spare.length) return null;
  const tag = (level: number, id: string) => level > 0 ? `Lv${level} 學會` : id === mon.legacy ? '傳承技能' : '';
  const info = (id: string) => <span class="grow"><SkillLine id={id} /><span class="small dim skill-desc">命中 {SKILLS[id].acc}・{SKILLS[id].desc}</span></span>;
  const choose = (id: string) => {
    if (slot === null || mon.skills.includes(id) || !pool.some(([, x]) => x === id)) return;
    const old = mon.skills[slot];
    if (old) { if (!(mon.known ??= []).includes(old)) mon.known.push(old); mon.skills[slot] = id; }
    else mon.skills.push(id);
    sfx('select'); setSlot(null); onChange();
  };
  return <details class="oracle-skills" onToggle={(e) => { if (!(e.currentTarget as HTMLDetailsElement).open) setSlot(null); }}>
    <summary>{label}<span class="dim small">　可換 {spare.length} 招</span></summary>
    {slot === null ? <>
      <p class="small dim">先點要換掉的技能（普攻不能換）</p>
      <div class="skill-swap-list">
        {Array.from({ length: slots - 1 }, (_, i) => {
          const at = i + 1, id = mon.skills[at];
          return <button key={at} class="pick skill-swap" disabled={!id && at > mon.skills.length} onClick={() => { sfx('select'); setSlot(at); }}>
            <span class="skill-swap-no">技能 {at + 1}</span>
            {id ? info(id) : <span class="grow dim">（空）</span>}
          </button>;
        })}
      </div>
    </> : <>
      <p class="small">換掉：{mon.skills[slot] ? <b>{SKILLS[mon.skills[slot]].name}</b> : '（空）'}　<button class="chip-btn" onClick={() => setSlot(null)}>取消</button></p>
      <div class="skill-swap-list">
        {spare.map(([level, id]) => <button key={id} class="pick skill-swap" onClick={() => choose(id)}>
          {info(id)}{tag(level, id) && <span class="small dim skill-swap-no">{tag(level, id)}</span>}
        </button>)}
      </div>
    </>}
  </details>;
}

function PartyList({ run, onChange }: { run: RunState; onChange: () => void }) {
  return (<>
    <ResoLine run={run} />
    {(run.heldBag?.length ?? 0) > 0 && <Tip id="held" inline>拿到攜帶道具了！在夥伴卡片的「攜帶」那一行按「裝上」，戰鬥中會自動生效。</Tip>}
    <FusionChoice run={run} change={onChange}/>
    <div class="party-list">
      {run.party.map((m, i) => {
        const f = formOf(m), mx = maxHp(m);
        return (
          <div class={`pcard ${glowing(run).includes(m)?"origin-glow":""} ${m.hp <= 0 ? 'ko' : ''}`} key={m.uid}>
            <div class="pcard-head">
              <Sprite form={m.form} size={72} mutant={m.mutant} />
              <div class="grow">
                <div class="row-gap"><b class="name">{f.name}</b><RarityTag r={f.rarity} />{m.mutant && <span class="mutant-tag">✦ 異變</span>}<span class="num pcard-lv">Lv{m.lv}</span></div>
                <div class="row-gap"><Elems list={f.elems} /><IvStars iv={m.iv} /></div>
                <div class="hp-row"><Bar value={m.hp} max={mx} /><span class="num">{Math.max(0, m.hp)}/{mx}</span></div>
                <Bar value={m.xp} max={xpToNext(m.lv)} kind="xp" />
              </div>
            </div>
            <div class="pcard-body">
              {m.form!=='origin' && <HeldRow run={run} m={m} onChange={onChange} />}
              {m.blessed&&<strong class="origin-gold">✦ 始源祝福</strong>}
              {m.materials?.map(key=><div class="small" style={{color:crystals[key].color}}>◆ {FORMS[key].name} · {crystals[key].effect}</div>)}
              <div class="skills-col">{[...m.skills,...extraMoves(m)].map((s) => <SkillLine id={s} key={s} />)}</div>
              <StyleMeter mon={m} /><EnvHint mon={m} />
              <details class="pcard-more"><summary>特性與能力值</summary>
                <AbilityLines form={f.id} label={false} />
                <UltLine form={m.form} gauge={m.ult ?? 0} />
                <div class="row-gap"><StageTag form={m.form} /><span class="small dim">{f.category}</span><IvDetail iv={m.iv} /></div>
                <p class="small dim">閃避 {Math.round(dodgeRate(f) * 100)}%・格擋 {Math.round(blockRate(f) * 100)}%</p>
              </details>
              {m.form!=="origin" && m.form !== MOXU_ASCENDED && m.form !== MOXU_BASE && <CompanionSkills mon={m} onChange={onChange} />}
              {i > 0 && <button class="chip-btn" onClick={() => { const [x] = run.party.splice(i, 1); run.party.unshift(x); onChange(); }}>設為先發</button>}
            </div>
          </div>
        );
      })}
    </div>
  </>);
}

const BAG_USABLE: ItemId[] = ['potion', 'superpotion', 'revive'];

type BagTab = 'heal' | 'fish' | 'held' | 'boon';
interface BagEntry { key: string; icon: string; name: string; count: number | string; desc: string; use?: ItemId; pearl?: LvPearlId }
const BOON_ICON: Record<string, string> = { 戰鬥: 'attack', 捕捉: 'rod', 釣魚: 'starlure', 養成: 'train', 回復: 'heal' };
const ITEM_ICON: Record<ItemId, string> = { potion: 'potion', superpotion: 'elixir', revive: 'revive', ether: 'ether' };

/** 背包：分類分頁＋圖示格子，點一格在旁邊看說明（不用往下捲） */
function ItemList({ run, onChange }: { run: RunState; onChange: () => void }) {
  const [tab, setTab] = useState<BagTab>('heal');
  const [sel, setSel] = useState<string | null>(null);
  const [using, setUsing] = useState<ItemId | null>(null);
  const [pearl, setPearl] = useState<LvPearlId | null>(null);
  const [pearlLast, setPearlLast] = useState<{ uid: string; text: string; from: number; to: number; up: boolean; n: number } | null>(null);
  const [last, setLast] = useState<{ uid: string; text: string; from: number; to: number; max: number; n: number } | null>(null);
  const heldCount = (run.heldBag ?? []).reduce<Record<string, number>>((a, h) => { a[h] = (a[h] ?? 0) + 1; return a; }, {});
  const lists: Record<BagTab, BagEntry[]> = {
    heal: [
      ...(['potion', 'superpotion', 'revive', 'ether'] as ItemId[]).map((id) => ({ key: id, icon: ITEM_ICON[id], name: ITEMS[id].name, count: run.items[id] ?? 0, desc: ITEMS[id].desc + (id === 'ether' ? '（只能在戰鬥中用）' : ''), use: BAG_USABLE.includes(id) ? id : undefined })),
      { key: 'lifestone', icon: 'lifestone', name: '生命石', count: run.lifeStones ?? 0, desc: '戰鬥中全隊倒下時，可以讓全隊以 50% HP 復活，再選擇繼續戰鬥或逃跑。' },
      // 等級珍珠、惡魔珍珠：拿到過才顯示
      ...(Object.keys(LV_PEARLS) as LvPearlId[]).filter((id) => run.lvPearls?.[id] !== undefined).map((id) => ({ key: id, icon: id, name: LV_PEARLS[id].name, count: run.lvPearls?.[id] ?? 0, desc: LV_PEARLS[id].desc, pearl: id })),
    ],
    fish: [
      { key: 'bait', icon: 'bait', name: '捕捉餌', count: run.catchBait, desc: '收服夥伴時消耗 1 個。' },
      { key: 'star', icon: 'starlure', name: '星光餌', count: run.lures.star, desc: LURES.star.desc },
      { key: 'legend', icon: 'legendlure', name: '傳說餌', count: run.lures.legend, desc: LURES.legend.desc },
      { key: 'shells', icon: 'shell', name: '貝殼幣', count: run.shells, desc: '在漂流商店使用。' },
    ],
    held: Object.entries(heldCount).map(([h, n]) => ({ key: h, icon: HELD[h as HeldId].icon, name: HELD[h as HeldId].name, count: n, desc: `${HELD[h as HeldId].desc}　到「隊伍」畫面就能讓夥伴裝上。` })),
    boon: Object.entries(run.boons).filter(([, n]) => n > 0).map(([id, n]) => ({ key: id, icon: BOON_ICON[BOONS[id].cat] ?? 'sparkle', name: BOONS[id].name, count: `${n} 層`, desc: BOONS[id].cost ? `${BOONS[id].desc}　代價：${BOONS[id].cost}` : BOONS[id].desc })),
  };
  const TABS: [BagTab, string, string][] = [['heal', '回復', 'heal'], ['fish', '魚餌與錢', 'bait'], ['held', '攜帶道具', 'scope'], ['boon', '能力', 'sparkle']];
  const list = lists[tab];
  const cur = list.find((e) => e.key === sel) ?? list[0] ?? null;
  const use = (item: ItemId, i: number) => {
    const m = run.party[i], from = Math.max(0, m.hp);
    const text = applyItemOutside(run, item, i);
    if (!text) return;
    setLast({ uid: m.uid, text, from, to: m.hp, max: maxHp(m), n: (last?.n ?? 0) + 1 });
    onChange();
  };

  if (pearl) return (
    <div class="bag">
      <button class="chip-btn back-chip" onClick={() => { setPearl(null); setPearlLast(null); }}>← 返回背包</button>
      {pearlLast && (
        <div class={`use-result ${pearlLast.up ? '' : 'bad'}`} key={pearlLast.n}>
          <b><Icon name={pearl} /> {pearlLast.text}</b>
          <span class="num">{`Lv${pearlLast.from} → Lv${pearlLast.to}`}</span>
        </div>
      )}
      <p class="small">要對誰使用 <b>{LV_PEARLS[pearl].name}</b>？（剩 {run.lvPearls?.[pearl] ?? 0} 個）</p>
      {pearl === 'devilpearl' && <p class="small dim">一半機率升 3 級，一半機率降 3 級。降級不會讓進化退回去，學會的技能也不會忘記。</p>}
      <div class="pick-grid">
        {run.party.map((m, i) => (
          <button class={`pick ${pearlLast?.uid === m.uid ? 'just-used' : ''}`} key={m.uid + (pearlLast?.uid === m.uid ? pearlLast.n : '')} disabled={!run.lvPearls?.[pearl] || !canUseLvPearl(m, pearl)}
            onClick={() => { const r = useLvPearl(run, pearl, i); if (!r) return; sfx(r.up ? 'select' : 'cast'); setPearlLast({ uid: m.uid, ...r, n: (pearlLast?.n ?? 0) + 1 }); onChange(); }}>
            <Sprite form={m.form} size={48} mutant={m.mutant} />
            <span class="grow">
              <span class="row-gap"><b>{formOf(m).name}</b><span class="num">Lv{m.lv}</span></span>
              <Bar value={m.xp} max={xpToNext(m.lv)} kind="xp" />
              <span class="small dim">{m.lv >= 30 ? '已經滿級' : `HP ${Math.max(0, m.hp)}/${maxHp(m)}`}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
  if (using) return (
    <div class="bag">
      <button class="chip-btn back-chip" onClick={() => { setUsing(null); setLast(null); }}>← 返回背包</button>
      {last && (
        <div class="use-result" key={last.n}>
          <b><Icon name="heal" /> {last.text}</b>
          <span class="num">HP {last.from} → {last.to}/{last.max}</span>
        </div>
      )}
      <p class="small">要對誰使用 <b>{ITEMS[using].name}</b>？（剩 {run.items[using]} 個）</p>
      <div class="pick-grid">
        {run.party.map((m, i) => (
          <button class={`pick ${last?.uid === m.uid ? 'just-used' : ''}`} key={m.uid + (last?.uid === m.uid ? last.n : '')} disabled={!run.items[using] || !canUseOutside(m, using)}
            onClick={() => use(using, i)}>
            <Sprite form={m.form} size={48} mutant={m.mutant} />
            <span class="grow">
              <span class="row-gap"><b>{formOf(m).name}</b><span class="num">Lv{m.lv}</span></span>
              <Bar value={m.hp} max={maxHp(m)} />
              <span class="small dim">{Math.max(0, m.hp)}/{maxHp(m)}{m.hp <= 0 ? ' · 倒下' : m.status ? ` · ${statusLabel(m.status)}` : ''}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <div class="bag">
      <div class="tabs bag-tabs">
        {TABS.map(([k, label, icon]) => <button key={k} class={`tab ${tab === k ? 'on' : ''}`} onClick={() => { setTab(k); setSel(null); }}><Icon name={icon} /> {label}</button>)}
      </div>
      <div class="bag-body">
        <div class="bag-grid">
          {list.length ? list.map((e) => (
            <button key={e.key} class={`bag-cell ${cur?.key === e.key ? 'on' : ''} ${e.count === 0 ? 'empty' : ''}`} onClick={() => setSel(e.key)}>
              <Icon name={e.icon} size="1.9em" />
              <span class="bag-name">{e.name}</span>
              <span class="bag-count num">{typeof e.count === 'number' ? `×${e.count}` : e.count}</span>
            </button>
          )) : <p class="small dim">{tab === 'held' ? '還沒有攜帶道具。寶箱、精英、船隊、營地、商店都有機會拿到。' : '還沒有能力。每場戰鬥勝利後可以挑選一張能力卡。'}</p>}
        </div>
        {cur && (
          <div class="bag-detail">
            <div class="row-gap"><Icon name={cur.icon} size="2.4em" /><b class="big-name">{cur.name}</b><span class="num">{typeof cur.count === 'number' ? `×${cur.count}` : cur.count}</span></div>
            <p class="small">{cur.desc}</p>
            {cur.pearl && <MenuItem hot disabled={!run.lvPearls?.[cur.pearl] || !run.party.some((m) => canUseLvPearl(m, cur.pearl!))} onClick={() => { setPearlLast(null); setPearl(cur.pearl!); }}>使用</MenuItem>}
            {cur.use && <MenuItem hot disabled={!run.items[cur.use] || !run.party.some((m) => canUseOutside(m, cur.use!))} onClick={() => { setLast(null); setUsing(cur.use!); }}>使用</MenuItem>}
          </div>
        )}
      </div>
    </div>
  );
}

// ── 圖鑑 ──
/** 圖鑑的「傳說」頁：統領者・潮汐默旭（打倒之後才看得到完整資料） */
function LegendPage({ won, legend }: { won: boolean; legend?: { met: boolean; wins: number; first?: string } }) {
  const f = FORMS.tide_moxu;
  if (!won) return (
    <div class="legend-page locked">
      <Sprite form="tide_moxu" size={144} silhouette still />
      <b class="big-name">？？？</b>
      <p class="small">最深的海裡，有一個統領萬潮的存在。打倒祂，這一頁才會揭曉。</p>
    </div>
  );
  return (
    <div class="legend-page">
      <span class="legend-eyebrow">傳說紀錄</span>
      <Sprite form="tide_moxu" size={144} />
      <div class="row-gap"><b class="big-name">{f.name}</b><span class="rar rar-ur" aria-label="稀有度：UR">UR</span><span class="boss-tag">統領者</span></div>
      <span class="dim small">— 統領萬潮之人 —</span>
      <div class="row-gap"><Elems list={f.elems} /><span class="dim small">{f.category}</span></div>
      <p class="small">{f.desc}</p>
      <p class="small">打倒祂之後，祂化成無數光點，回到了淺灘、冰原、裂谷、資料海與深淵。每一片海的潮聲裡，都還聽得見祂。</p>
      <div class="legend-stats">
        <span>打倒次數</span><b>{legend?.wins ?? 0} 次</b>
        <span>第一次打倒</span><b class="num">{legend?.first ?? '—'}</b>
        <span>專屬技能</span><b>萬潮鳴鐘・深宮潮葬・日輪裁潮</b>
        <span>大絕招</span><b>五海歸一・默海破曉（每 8 回合）</b>
      </div>
      <h3 class="sub-h legend-sub">三條血的戰鬥</h3>
      <ol class="legend-phases small">
        <li><b>第一條血</b>：每 8 回合施放「五海歸一・默海破曉」，打中的夥伴同時陷入兩種異常。</li>
        <li><b>第二條血</b>：召喚一隻霸主協戰（1 對 2），並獲得召喚護盾（打破護盾或擊倒協戰霸主就會消失）。打空這條血並擊倒協戰霸主才會進入第三條血。從這裡開始可以使用「漁夫的釣竿」。</li>
        <li><b>第三條血</b>：變身成「{FORMS[MOXU_ASCENDED].name}」，生命翻倍，有屬性的攻擊對所有屬性都是兩倍剋制。</li>
      </ol>
      <div class="legend-ascended">
        <Sprite form={MOXU_ASCENDED} size={112} />
        <div class="row-gap"><b class="big-name">{FORMS[MOXU_ASCENDED].name}</b><span class="boss-tag">第三形態</span></div>
        <p class="small">{FORMS[MOXU_ASCENDED].desc}</p>
        <div class="legend-stats">
          <span>專屬技能</span><b>{MOXU_ASCENDED_SKILLS.filter((id) => id !== MOXU_ASCENDED_ULT).map((id) => SKILLS[id].name).join('・')}</b>
          <span>大絕招</span><b>{SKILLS[MOXU_ASCENDED_ULT].name}（每 5 回合，背景會變成日蝕）</b>
        </div>
        <h4 class="legend-sub">日月之力（半血時各 50%，整場一次）</h4>
        <div class="legend-cel">
          <p class="small cel-sun"><b>曜日臨海</b>　天空變成全日。統領者火屬性招式 ×1.3、灼傷機率加倍。<br /><span class="accent">破綻：海水被蒸乾，我方水屬性技能 ×1.3。</span></p>
          <p class="small cel-moon"><b>玄月沉海</b>　天空變成全月。統領者防禦 +20%、額外疊加寒氣的機率加倍。<br /><span class="accent">破綻：月光照出影子，我方暗屬性技能必定命中、暴擊率 +15%。</span></p>
        </div>
      </div>
    </div>
  );
}

export function Dex({ vp, onBack }: { vp: Viewport; onBack: () => void }) {
  const dex = loadDex();
  const [meta, setMeta] = useState(loadMeta);
  const [showRewards, setShowRewards] = useState(false);
  const [rewardMessage, setRewardMessage] = useState('');
  const caughtCount = dexCaughtCount(dex.caught);
  const readyRewards = DEX_REWARDS.filter(({ count }) => count <= caughtCount && !meta.dexRewards?.includes(count)).length;
  const collectReward = (count: number, pearls: number) => {
    if (claimDexReward(count, loadDex().caught)) {
      sfx('coin');
      setRewardMessage(`獲得 ${pearls} 珍珠`);
    } else {
      setRewardMessage('目前無法領取，請再確認領取狀態。');
    }
    setMeta(loadMeta());
  };
  const legend = dex.legend, legendWon = (legend?.wins ?? 0) > 0;
  const all = Object.values(FORMS).filter((f) => !f.secret).sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity));
  // 隱藏夥伴只在擁有者自己的圖鑑出現，不計入收服數與總數
  const owned = new Set(meta.bay.flatMap((b) => [b.form, b.root]).filter((id) => FORMS[id]?.secret && id !== MOXU_BASE));
  if(dex.seen.includes('origin'))owned.add('origin');
  const mine = Object.values(FORMS).filter((x) => owned.has(x.id));
  const isCaught = (id: string) => dex.caught.includes(id) || owned.has(id);
  const [sel, setSel] = useState<string | null>(() => all.find((x) => dex.seen.includes(x.id))?.id ?? null);
  const f = sel ? FORMS[sel] : null;
  const discovery = sel ? dex.discoveries?.[sel] : undefined;
  const place = discovery?.place;
  const hiddenPlace=Object.values(seas).find(sea=>sea.form===sel)?.name;
  // 進化路線：從最初型態往後展開（分支用「／」）
  const line = (() => {
    if (!f) return [];
    const root = ancestryOf(f.id)[0];
    const out: string[][] = [[root.id]];
    for (let guard = 0; guard < 4; guard++) {
      const next = out[out.length - 1].flatMap((id) => (FORMS[id].evolve ?? []).map((e) => e.to));
      if (!next.length) break;
      out.push([...new Set(next)]);
    }
    return out;
  })();
  const STAT = [['hp', 'HP'], ['atk', '攻擊'], ['def', '防禦'], ['spd', '速度']] as const;
  return (
    <GameScreen vp={vp} scene={<SceneCanvas draw={drawDeep} label="海底" />}
      onPanelClose={onBack} outsideClose={false}
      panel={
        <Win class="big-panel dex-panel">
          <div class="dex-head">
            <span class="dex-title"><b>圖鑑</b><span class="small dim">收服 {caughtCount}/{all.length}・見過 {dex.seen.length}</span></span>
            <button class={`chip-btn ${showRewards ? 'on' : ''}`} aria-pressed={showRewards} onClick={() => { setRewardMessage(''); setShowRewards(!showRewards); }}>獎勵{readyRewards > 0 ? ` ●${readyRewards}` : ''}</button>
            <button class="win-close" onClick={onBack}>✕ 返回</button>
          </div>
          {showRewards ? (
            <div class="dex-rewards">
              <div class="row-gap dex-rewards-summary">
                <span>收服 <b>{caughtCount}</b> 種</span>
                <span><Icon name="pearl" /> 珍珠 {meta.pearls}</span>
                <span class="small accent" role="status">{rewardMessage}</span>
              </div>
              {DEX_REWARDS.map(({ count, pearls }) => {
                const claimed = meta.dexRewards?.includes(count);
                const ready = caughtCount >= count;
                return (
                  <div class={`ach-row ${claimed ? 'got' : ready ? 'ready' : ''}`} key={count}>
                    <span class="grow">
                      <b>收服 {count} 種潮靈</b>
                      <span class="small dim">{Math.min(caughtCount, count)} / {count}</span>
                    </span>
                    {claimed ? <span class="small dim">已領取 ◆ {pearls}</span> : (
                      <button class="chip-btn" disabled={!ready} onClick={() => collectReward(count, pearls)}>{ready ? `領取 ◆ ${pearls}` : `◆ ${pearls}`}</button>
                    )}
                  </div>
                );
              })}
              <h3 class="sub-h">異變霸主收藏　{dex.trophies?.length ?? 0}/5</h3>
              {Object.entries(mutations).map(([id,[name,hint,item]])=><div class="ach-row" key={id}><span class="grow"><b>{name}</b><span class="small dim">{hint}</span></span><span class="accent">{dex.trophies?.some(x=>x===id)?item:'？？？'}</span></div>)}
              <Album meta={meta} dex={dex}/>
            </div>
          ) : <div class="dex-split">
            <div class="dex-list">
              {legend?.met && (
                <button class={`dex-cell legend ${legendWon ? 'caught' : ''} ${sel === 'tide_moxu' ? 'on' : ''}`} onClick={() => setSel('tide_moxu')} aria-label={legendWon ? '傳說：潮汐・默旭' : '傳說：還沒打倒'}>
                  <Sprite form="tide_moxu" size={48} silhouette={!legendWon} still />
                  <span class="small">{legendWon ? '★ 傳說' : '？？？'}</span>
                </button>
              )}
              {all.map((x) => {
                const seen = dex.seen.includes(x.id), caught = dex.caught.includes(x.id);
                return (
                  <button class={`dex-cell ${caught ? 'caught' : ''} ${sel === x.id ? 'on' : ''}`} key={x.id} onClick={() => seen && setSel(x.id)} disabled={!seen} aria-label={seen ? x.name : '未發現'}>
                    <Sprite form={x.id} size={48} silhouette={!seen} still />
                    <span class="small">{seen ? x.name : '？？？'}</span>
                  </button>
                );
              })}
              {mine.length > 0 && <p class="small dim dex-mine-h">專屬夥伴</p>}
              {mine.map((x) => (
                <button class={`dex-cell caught mine ${sel === x.id ? 'on' : ''}`} key={x.id} onClick={() => setSel(x.id)} aria-label={x.name}>
                  <Sprite form={x.id} size={48} still />
                  <span class="small">{x.name}</span>
                </button>
              ))}
            </div>
            <div class="dex-side">
              {sel === 'tide_moxu' ? <LegendPage won={legendWon} legend={legend} /> : f ? <>
                <div class="journal-plate">
                  {(hiddenPlace || place) && <span class="journal-stamp"><Icon name="flag" /> {hiddenPlace ?? (place === 'port' ? '港口' : place && ZONES[place]?.name)}</span>}
                  <HabitatPlate form={f.id} />
                  {f.height && <div class="journal-ruler" aria-label={`身高 ${f.height} 公尺`}><span>0</span><i /><span>{f.height} m</span></div>}
                </div>
                {discovery && <small class="journal-date">首次發現　<time dateTime={discovery.date}>{discovery.date}</time></small>}
                <div class="row-gap">{f.no && <span class="num dim">No.{String(f.no).padStart(4, '0')}</span>}<b class="big-name">{f.name}</b><RarityTag r={f.rarity} /><StageTag form={f.id} /></div>
                <div class="row-gap"><Elems list={f.elems} /><span class="dim small">{f.category}</span>{owned.has(f.id) ? <span class="small accent">專屬夥伴</span> : isCaught(f.id) ? <span class="small accent">已收服</span> : <span class="small dim">只見過</span>}</div>
                {f.height && <span class="dim small">身高 {f.height} m・體重 {f.weight?.toFixed(1)} kg</span>}
                {dex.sizes?.[f.id] && <span class="small dex-record"><Icon name="medal" /> 最大紀錄 <b>{sizeLabel(f.id, dex.sizes[f.id])}</b></span>}
                <p class="small">{f.desc}</p>
                <AbilityLines form={f.id} label={false} />
                <UltLine form={f.id} future />
                <div class="dex-stats">
                  {STAT.map(([k, label]) => <span key={k} class="small">{label}<i style={{ width: `${Math.min(100, f.base[k] / 1.3)}%` }} /><b class="num">{f.base[k]}</b></span>)}
                </div>
                <span class="small dim">閃避 {Math.round(dodgeRate(f) * 100)}%・格擋 {Math.round(blockRate(f) * 100)}%</span>
                {line.length > 1 && (
                  <div class="dex-line">
                    {line.map((ids, k) => (
                      <span class="dex-step" key={k}>{k > 0 && <span class="dim dex-arrow">→</span>}
                        {ids.map((id) => {
                          const known = dex.seen.includes(id) || owned.has(id), e = Object.values(FORMS).flatMap((x) => x.evolve ?? []).find((ev) => ev.to === id);
                          return <button key={id} class={`dex-evo ${id === f.id ? 'on' : ''}`} disabled={!known} onClick={() => setSel(id)}>
                            <Sprite form={id} size={48} silhouette={!known} still /><span class="small">{known ? FORMS[id].name : '？？？'}</span>{e && <span class="small dim">Lv{e.level}</span>}
                          </button>;
                        })}
                      </span>
                    ))}
                  </div>
                )}
              </> : <div class="dex-empty">
                <div class="dex-empty-art"><Sprite form="bellshell_1" size={96} silhouette still /><b aria-hidden="true">?</b></div>
                <b>圖鑑還是空的</b>
                <p class="small dim">出航釣魚時遇到的潮靈會記在這裡，收服之後就能看到完整資料。</p>
              </div>}
            </div>
          </div>}
        </Win>
      } />
  );
}

// ── 說明 ──
export function Help({ vp, onBack, onOpening }: { vp: Viewport; onBack: () => void; onOpening?: () => void }) {
  const els = Object.keys(ELEM) as Elem[];
  return (
    <GameScreen vp={vp} scene={<SceneCanvas draw={drawDeep} label="海底" />}
      onPanelClose={onBack} outsideClose={false}
      panel={
        <Win class="big-panel help" title="玩法說明" onClose={onBack} closeLabel="返回標題">
          <div class="ren-help-heading"><p class="small dim">點主題展開說明</p><RenCompanion placement="help" /></div>
          <details class="help-sec" open><summary>一場遭遇</summary>
          <ol>
            <li><b>拋竿</b>：對準海面的漣漪，力量條停在目標區（黃色），紅色是完美落點：對手開場 HP 減少、比較好捕捉，稀有度也可能提升。</li>
            <li><b>等待咬鉤</b>：浮標下沉、出現「！」時立刻點擊。太早點會把魚嚇跑。</li>
            <li><b>回合制戰鬥</b>：每回合 +1 能量（上限 5），強力技能需要較多能量。</li>
            <li><b>對手的下一步</b>：對手 HP 條下面會顯示牠這回合要做的事（<Icon name="attack" /> 攻擊、<Icon name="hinder" /> 妨礙、<Icon name="buff" /> 強化、<Icon name="heal" /> 回復）；標著 ‼ 代表對你目前的夥伴效果絕佳，可以考慮換人。霸主 HP 掉到一半時會狂暴（攻擊 +1、防禦 −1）。</li>
            <li><b>收線捕捉</b>：對手 HP 越低、身上有異常狀態，捕捉區就越寬。失敗的話對手會獲得一次攻擊機會。</li>
          </ol>
          </details>
          <details class="help-sec"><summary>航線與海域</summary>
            <h3>航線</h3>
          <p class="small">釣點、精英釣點、寶藏點、神秘事件、漂流商店、營地，還有 <b>馴潮船隊</b>：2–3 隻對手輪番上陣、不能收服，但經驗、貝殼幣更多，還一定會留下攜帶道具。營地只能做一件事：休息、特訓或探索。商店可以花貝殼幣換一批攜帶道具。</p>
            <h3>隱藏海域</h3>
          <p>普通釣點偶爾通往祕境。找沉船、白天的淺灘、夜晚的深水，或在三勝後靠近礁石。黃昏留意倒轉的時鐘。</p>
          <p>異變霸主的戰利品可在圖鑑的解鎖獎勵查看。</p>
          </details>
          <details class="help-sec"><summary>夥伴養成</summary>
            <h3>棲息灣與招募</h3>
          <p class="small">第一次出海時從三隻初始夥伴選一隻，之後所有夥伴都住在主畫面的「棲息灣」。最上面的「出航夥伴」就是下次要帶出海的夥伴。冒險結束可以帶一隻新夥伴回來（港口的「船艙擴建」可以多帶），沒帶回來的會回到大海、留下少量珍珠；棲息灣裡多的夥伴也可以分解成珍珠。</p>
          <p class="small">在港口可以用珍珠「招募」：像釣魚一樣拋竿，釣竿顏色代表稀有度（破損＜普通 N＜綠 B＜藍 A＜紅 S＜金 SSR），水面變色就是「轉」，會再升一級。</p>
            <h3>技能數量</h3>
          <p>每隻夥伴都有 4 個技能槽，技能要升級才學得到。第 1 格固定是<b>普攻</b>（不耗能量的攻擊），學新技能時不能把它忘掉。</p>
            <h3>個體值與分支進化</h3>
          <p class="small">每隻生物的 HP、攻擊、防禦、速度都有 ±10% 的個體差異，用 ★1～5 表示（霸主固定）。帶回棲息灣的夥伴會保留個體值。</p>
          <p class="small">初始三隻在 Lv18 進化時會分成兩種：戰鬥中常用攻擊技會成為<b>攻擊型</b>；變化技（強化、回復、護盾、場地、異常）用得夠多（35% 以上）會成為<b>守護型</b>。在隊伍畫面可以看到目前的傾向。</p>
          <p class="small"><b>環境進化</b>：有些生物在特定區域進化時會變成地區形態，例如潮汐胞體在冰封峽灣進化會變成冰晶星渦。隊伍畫面會顯示提示。</p>
          <p class="small"><b>✦ 異變個體</b>：野生生物有很小的機率是異變個體，顏色跟一般的不同，個體值也比較好。</p>
            <h3>潮汐卵</h3>
          <p class="small">打倒霸主（20%）、神秘區域的守護者（35%），或開到黃金寶箱（很少見）時，有機會拿到那片海域的<b>潮汐卵</b>。冒險結束後蛋會放進棲息灣的巢（最多 3 顆），每出海一局前進一格，時間到就能孵化。孵化有 25% 機率失敗，可以花珍珠<b>暖蛋</b>降低失敗率（每次 −8%，最多 3 次）。孵出來的夥伴一定帶一招平常學不到的<b>遺傳技</b>，異變的機率也比較高。</p>
          </details>
          <details class="help-sec"><summary>道具與能力卡</summary>
            <h3>攜帶道具與屬性共鳴</h3>
          <p class="small">每隻夥伴可以帶一個攜帶道具（鯊齒、硬殼片、吸血珊瑚、不屈珍珠……），從寶箱、精英、船隊、營地、商店和事件取得，在隊伍畫面裝上或更換。隊伍裡同屬性的夥伴有 3 隻時，該屬性的技能威力 +15%，4 隻以上 +25%。</p>
            <h3>能力卡的流派</h3>
          <p class="small">有些能力卡屬於某個<b>流派</b>（灼燒流、護盾流、連擊流、捕捉流、共鳴流），同流派的卡會互相加乘，越收越強。偶爾還會出現粉紅色的<b>傳說能力卡</b>，效果非常強大，但一局只能拿一張；打贏精英和船隊之後比較容易出現。</p>
          </details>
          <details class="help-sec"><summary>異常狀態</summary>
          <ul class="small">
            <li><b>灼傷</b>：每回合扣 1/16 HP，攻擊力下降。<b>中毒</b>：首層持續 3 回合，每回合扣最大生命 1%。每次再中毒延長 1 回合，最多剩 5 回合。每多一層增加 1.8 個百分點，最多 10 層。毒傷先扣護盾。<b>流血</b>：每回合扣 1/12 HP（岩、數碼、骷髏不會流血）。</li>
            <li><b>麻痺</b>：速度減半，25% 無法行動。<b>冰凍</b>：冰屬性攻擊每擊附加 1 層寒氣，每層減速 5%。滿 5 層清空，冰凍使下一次出招失敗。<b>睡眠</b>：無法行動，睡著時防禦 +1。</li>
            <li><b>致盲</b>：命中率減半，但打中時傷害 ×1.3，換下場時解除。必中的招式不受影響。<b>資料錯亂</b>：30% 改用其他攻擊並打中自己。累計 3 次轉為資料崩解，被動與加成失效。</li>
            <li>灼傷 4 回合、流血 4 回合、麻痺／致盲／資料錯亂 3 回合，時間到會自動解除，狀態欄會顯示剩下幾回合。</li>
            <li><b>閃避</b>：速度越快越容易整招躲開（2%～15%）。<b>格擋</b>：防禦越高越容易擋下 40% 傷害（2%～15%）。麻痺、冰凍、睡著時沒辦法閃避。</li>
          </ul>
          </details>
          <details class="help-sec"><summary>屬性相剋與場地</summary>
            <h3>屬性相剋（攻擊方 → 防守方）</h3>
          <div class="table-wrap">
            {language === 'en' && vp.w < 600 ? (
              <table class="chart chart-compact">
                <thead><tr><th scope="col">攻擊</th><th scope="col">◎ 有利屬性</th><th scope="col">△ 不利屬性</th></tr></thead>
                <tbody>{els.map((a) => (
                  <tr key={a}>
                    <th scope="row" style={{ color: ELEM[a].color }}>{ELEM[a].name}</th>
                    <td class="up">{els.filter((d) => effectiveness(a, [d]) > 1).map((d) => ELEM[d].name).join('、') || '—'}</td>
                    <td class="down">{els.filter((d) => effectiveness(a, [d]) < 1).map((d) => ELEM[d].name).join('、') || '—'}</td>
                  </tr>
                ))}</tbody>
              </table>
            ) : <table class="chart">
              <thead><tr><th>攻＼守</th>{els.map((e) => <th key={e} style={{ color: ELEM[e].color }}>{ELEM[e].name}</th>)}</tr></thead>
              <tbody>
                {els.map((a) => (
                  <tr key={a}>
                    <th style={{ color: ELEM[a].color }}>{ELEM[a].name}</th>
                    {els.map((d) => { const v = effectiveness(a, [d]); return <td key={d} class={v > 1 ? 'up' : v < 1 ? 'down' : ''}>{v > 1 ? '◎' : v < 1 ? '△' : ''}</td>; })}
                  </tr>
                ))}
              </tbody>
            </table>}
          </div>
          <p class="small dim">◎ 效果絕佳 ×2　△ 效果不好 ×0.5　本系技能額外 ×1.3</p>
            <h3>場地與連鎖</h3>
          <details><summary class="chip-btn">屬性連鎖反應</summary>
            {reactionTips.map(tip=><p class="small" key={tip}>{tip}</p>)}
          </details>
          <p class="small">漲潮、熔岩地面、濃霧、雷暴雲、極光、資料網格、聖林等場地會持續 5 回合，影響雙方。有些技能在對手處於特定異常狀態時更強，例如「導電」對麻痺的對手必定擊中要害、「凍裂」對冰凍的對手威力提升。</p>
          </details>
          <details class="help-sec"><summary>潮位與每日挑戰</summary>
          <p class="small">完成三片海域後可以解鎖更高的<b>潮位</b>（★1～★5），對手更強、物價更高，但結算珍珠每顆星 +20%。<b>每日挑戰</b><span>（完成第一趟冒險後開放）</span>每天一個固定的航線與夥伴，還有一條每天輪換的「今日特殊規則」（例如永夜之海、玻璃大砲、異色之日），珍珠只有當天第一次結算時拿得到。</p>
          </details>
          <details class="help-sec"><summary>操作與稀有度</summary>
            <h3>操作</h3>
          <p>電腦：滑鼠，或數字鍵選指令、空白鍵拋竿和收線。手機：點擊和按住。</p>
            <h3>稀有度</h3>
          <div class="row-gap">{RARITY_ORDER.map((r) => <span key={r} class="row-gap"><RarityTag r={r} /><span class="small">{RARITY[r].name}</span></span>)}</div>
          </details>
          {onOpening && <MenuItem onClick={onOpening}>重看序章</MenuItem>}
        </Win>
      } />
  );
}

// ── 結算：珍珠＋帶夥伴回棲息灣 ──
export function End({ vp, run, onTitle }: { vp: Viewport; run: RunState; onTitle: () => Promise<boolean> }) {
  const [split,setSplit]=useState(run.splitLight);
  const [settlement, setSettlement] = useState(run.settlement!);
  const checkpointed = useRef(loadRun()?.settlement?.id === run.settlement!.id);
  const [error, setError] = useState(!checkpointed.current);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const meta = loadMeta();
  const all = settlementCandidates(run);
  const { win, kept } = settlement;
  const picked = all.find(mon => mon.uid === settlement.picked);
  const candidates = all.filter(mon => !kept.some(choice => choice.uid === mon.uid));
  const slots = bringBackSlots(meta), left = slots - kept.length;
  const residents = meta.bay.filter(resident => !kept.some(choice => choice.replaceId === resident.id));
  const full = residents.length + kept.length >= bayCap(meta);
  const released = candidates;
  const releasePearls = released.reduce((sum, mon) => sum + releaseValue(mon), 0);
  const pearls = settlementPearls(run, meta);
  const persist = (next: RunSettlement) => {
    const saved = loadRun()?.settlement;
    if (checkpointed.current && (saved?.id !== settlement.id || saved.submitted)) {
      if (saved?.id === settlement.id) { run.settlement = saved; setSettlement(saved); }
      setError(true);
      return;
    }
    const previous = run.settlement;
    run.settlement = next;
    if (!saveRun(run)) {
      run.settlement = previous;
      setError(true);
      return;
    }
    checkpointed.current = true;
    setSettlement(next);
    setError(false);
  };
  const keep = (mon: Mon, replaceId?: string) => {
    persist({ ...settlement, picked: undefined, kept: [...kept, { uid: mon.uid, replaceId }] });
  };
  const leave = async () => {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    try {
      if (!checkpointed.current) {
        if (!saveRun(run)) { setError(true); return; }
        checkpointed.current = true;
      }
      if (await onTitle()) return;
    } catch { /* 儲存中斷時保留結算，讓玩家重試。 */ }
    finally {
      submitting.current = false;
      setBusy(false);
    }
    const saved = loadRun()?.settlement;
    if (saved?.id === settlement.id) { run.settlement = saved; setSettlement(saved); }
    setError(true);
  };
  if(split)return <OriginMovie mode="split" forms={split} done={()=>{delete run.splitLight;saveRun(run);setSplit(undefined);}}/>;
  return (
    <GameScreen vp={vp} scene={<SceneCanvas draw={win ? drawTitle : drawDeep} />}
      panel={
        <Win class="big-panel end" title={run.finale === 'won' ? '統領者・潮汐默旭已被擊敗！' : win ? '完成三片海域！' : '航程結束'}>
          <p>{run.finale === 'won' ? '你和夥伴們得到了統領者的認可，成為真正的潮汐獵手！' : run.finale === 'lost' ? '三片海域都闖過了，但統領者・潮汐默旭還在最深的海裡等你。下次再來挑戰祂吧！' : win ? '恭喜通關！帶著收穫回到港口吧。' : '隊伍全部倒下了。回港口整頓一下，再出海一次吧。'}</p>
          {run.finale === 'won' && <p class="small accent">打倒統領者的獎勵：珍珠額外 +{FINAL_PEARLS}{(run.star ?? 0) > 0 ? '（再乘上潮位加成）' : ''}，到港口的「成就」領取稱號「萬潮的繼承者」。</p>}
          {(run.eggs?.length ?? 0) > 0 && <p class="small accent"><Icon name="egg" /> 帶回 {run.eggs!.length} 顆潮汐卵。回港時放進巢，巢滿則換成珍珠。</p>}
          {run.daily?.startsWith('W') && <p class="small accent">每週雙夥伴遠征　{run.daily.slice(1)}</p>}
          {run.daily && !run.daily.startsWith('W') && <p class="small accent">每日挑戰（{run.daily}）：今日最佳 {Math.max(meta.daily?.day === run.daily ? meta.daily.best : 0, totalStation(run))} 站{pearls === 0 ? '・今天的珍珠已經領過了' : ''}。每日挑戰的夥伴不會帶回棲息灣。</p>}
          {!run.daily && (run.star ?? 0) > 0 && <p class="small accent">潮位 {'★'.repeat(run.star ?? 0)}：珍珠 +{(run.star ?? 0) * 20}%{win && (run.star ?? 0) >= (meta.maxStar ?? 0) && (run.star ?? 0) < MAX_STAR ? `・回港後解鎖 ★${(run.star ?? 0) + 1}！` : ''}</p>}
          <div class="end-stats">
            <span>抵達</span><b>{zoneOf(run).name} 第 {run.station + 1} 站（共 {totalStation(run)} 站）</b>
            <span>完成三片海域</span><b>{win ? '已完成' : '未完成'}</b>
            <span>擊倒統領者</span><b>{run.finale === 'won' ? '已擊倒' : '未擊倒'}</b>
            <span>戰鬥勝利</span><b>{run.battlesWon} 場</b>
            <span>收服夥伴</span><b>{run.caught} 隻</b>
            <span>獲得珍珠</span><b class="accent with-hint">◆ <span class="num">{pearls}</span>{(run.party.some((m) => m.bayId) || releasePearls > 0) && <Hint title="回港說明">
              {run.party.some((m) => m.bayId) && <p>從棲息灣帶出來的夥伴，回港時自動歸隊，羈絆 +1。</p>}
              {releasePearls > 0 && <p>沒有帶回去的 {released.length} 隻夥伴會回到大海，另外留下 ◆ {releasePearls} 顆珍珠。</p>}
              {releasePearls > 0 && slots < 3 && <p>港口的「船艙擴建」可以多帶幾隻回棲息灣。</p>}
            </Hint>}</b>
          </div>
          {kept.length > 0 && <div class="row-gap">
            <p class="accent">準備帶回 {all.filter(mon => kept.some(choice => choice.uid === mon.uid)).map(mon => formOf(mon).name).join('、')}。</p>
            {!settlement.submitted && <button class="chip-btn" disabled={busy} onClick={() => persist({ ...settlement, kept: [], picked: undefined })}>重新選擇</button>}
          </div>}
          {!settlement.submitted && left > 0 && candidates.length > 0 && <>
            <h3 class="sub-h">要帶誰回棲息灣？還可以帶 {left} 隻（棲息灣 {meta.bay.length}/{bayCap(meta)}）</h3>
            {!picked ? (
              <div class="pick-grid">
                {candidates.map((m) => (
                  <button class="pick" key={m.uid} disabled={busy} onClick={() => (full ? persist({ ...settlement, picked: m.uid }) : keep(m))}>
                    <Sprite form={m.form} size={48} mutant={m.mutant} />
                    <span class="grow"><b>{m.blessed&&<span class="origin-gold">✦ 始源祝福 </span>}{formOf(m).name}</b><span class="small dim">{ancestryOf(m.form)[0].id === m.form ? `Lv${m.lv}` : `Lv${m.lv}・回港後變回${FORMS[ancestryOf(m.form)[0].id].name}`}</span></span>
                  </button>
                ))}
              </div>
            ) : (
              <>
                <p class="small">棲息灣滿了，要讓誰離開，換 {formOf(picked).name} 住進來？</p>
                <div class="pick-grid">
                  {residents.map((b) => (
                    <button class="pick" key={b.id} disabled={busy} onClick={() => keep(picked, b.id)}>
                      <Sprite form={b.form} size={48} mutant={b.mutant} /><span class="grow"><b>{FORMS[b.form].name}</b><span class="small">羈絆 {b.bond}</span></span>
                    </button>
                  ))}
                </div>
                <MenuItem disabled={busy} onClick={() => persist({ ...settlement, picked: undefined })}>算了</MenuItem>
              </>
            )}
          </>}

          <div class="end-bounty"><p class="small accent with-hint">今日懸賞委託<Hint title="懸賞委託"><p>這趟的成果會在回港時累加進度。</p><p>完成的委託要到港口的「委託」分頁領取珍珠。</p></Hint></p>
            <BountyBoardView meta={meta} run={meta.lastSettlementId === settlement.id ? undefined : run} />
          </div>
          <VoyageHighlights run={run}/>
          {error && <p class="warn-text" role="alert">結算尚未存妥，請再試一次。</p>}
          <MenuItem onClick={leave} disabled={busy || (!!picked && !settlement.submitted)} hot>回到港口</MenuItem>
        </Win>
      } />
  );
}

// ── 隨機事件 ──
/** 事件前後比較：算出得到／失去了什麼，用圖示標出來 */
type Snap = { shells: number; bait: number; star: number; legend: number; items: Record<string, number>; life: number; held: number; uids: string[]; hp: number; lv: number; boons: number };
const sumOld = (r: RunState, uids: string[], f: (m: RunState['party'][number]) => number) => r.party.filter((m) => uids.includes(m.uid)).reduce((a, m) => a + f(m), 0);
const snap = (r: RunState): Snap => ({ shells: r.shells, bait: r.catchBait, star: r.lures.star, legend: r.lures.legend, items: { ...r.items }, life: r.lifeStones ?? 0, held: r.heldBag?.length ?? 0,
  uids: r.party.map((m) => m.uid), hp: r.party.reduce((a, m) => a + Math.max(0, m.hp), 0), lv: r.party.reduce((a, m) => a + m.lv, 0), boons: Object.values(r.boons ?? {}).reduce((a, b) => a + b, 0) });
type Chip = EventResult['chips'][number];
function diffChips(a: Snap, r: RunState): Chip[] {
  const b = snap(r), out: Chip[] = [];
  const n = (icon: string, name: string, d: number) => { if (d) out.push({ icon, text: `${name} ${d > 0 ? '+' : ''}${d}`, good: d > 0 }); };
  n('shell', '貝殼幣', b.shells - a.shells); n('bait', '捕捉餌', b.bait - a.bait); n('starlure', '星光餌', b.star - a.star); n('legendlure', '傳說餌', b.legend - a.legend);
  const IN: Record<string, [string, string]> = { potion: ['potion', '海藻藥膏'], superpotion: ['elixir', '珍珠精華'], revive: ['revive', '復甦貝'], ether: ['ether', '能量海膽'] };
  for (const [k, [ic, nm]] of Object.entries(IN)) n(ic, nm, (b.items[k] ?? 0) - (a.items[k] ?? 0));
  n('lifestone', '生命石', b.life - a.life);
  for (const h of (r.heldBag ?? []).slice(a.held)) out.push({ icon: HELD[h].icon, text: HELD[h].name, good: true });
  for (const m of r.party.filter((m) => !a.uids.includes(m.uid))) out.push({ icon: 'party', text: `${formOf(m).name} 加入`, good: true, form: m.form });
  n('heart', 'HP', sumOld(r, a.uids, (m) => Math.max(0, m.hp)) - a.hp); n('train', '等級', sumOld(r, a.uids, (m) => m.lv) - a.lv);
  if (b.boons > a.boons) out.push({ icon: 'sparkle', text: '新能力', good: true });
  if (r.eventFight) out.push({ icon: 'attack', text: '戰鬥！', good: false });
  return out;
}

export function EventScreen({ vp, run, ev, onDone }: { vp: Viewport; run: RunState; ev: GameEvent; onDone: () => boolean }) {
  const [result, setResult] = useState(run.event?.result);
  const [saveFailed, setSaveFailed] = useState(false);
  const art = EVENT_ART[ev.id] ?? 'boat';
  const recordCatches = (event: EventResult) => event.caught.every(form => markCaught(form, run.zone)) && recordSizes(run.party.filter(m => event.caught.includes(m.form)));
  useEffect(() => { if (result) setSaveFailed(!recordCatches(result)); }, [result]);
  const pick = (option: GameEvent['options'][number]) => {
    if (run.event?.result || (option.can && !option.can(run))) return;
    const draft = structuredClone(run);
    const before = snap(draft);
    const text = option.act(draft);
    const chips = diffChips(before, draft);
    const caught = draft.party.filter(mon => !before.uids.includes(mon.uid)).map(mon => mon.form);
    const next = { text, chips, caught };
    draft.event = { id: ev.id, result: next };
    if (!saveRun(draft)) { setSaveFailed(true); return; }
    Object.assign(run, draft);
    setSaveFailed(false);
    sfx(chips.some(c => c.good) ? 'coin' : chips.length ? 'debuff' : 'select');
    setResult(next);
  };
  return (
    <GameScreen vp={vp} scene={<SceneCanvas draw={(c, t) => { drawSea(c, t, zoneOf(run).theme); drawEventArt(c, t, art); }} label={ev.title} />}
      panel={
        <Win class="big-panel event" title={ev.title}>
          <TapGuard on={!!result} />
          <p>{ev.text}</p>
          {saveFailed && <p class="warn-text" role="alert">事件結果未能存檔，請再試一次。</p>}
          {result ? <>
            <p class="accent">{result.text}</p>
            {result.chips.length > 0 && <div class="ev-chips">{result.chips.map((c, i) => (
              <span key={i} class={`ev-chip ${c.good ? 'good' : 'bad'}`} style={{ animationDelay: `${i * 0.08}s` }}>{c.form ? <Sprite form={c.form} size={24} still /> : <Icon name={c.icon} />}{c.text}</span>
            ))}</div>}
            <MenuItem onClick={() => setSaveFailed(!recordCatches(result) || !onDone())} hot>{run.eventFight ? <><Icon name="attack" /> 開始戰鬥</> : '繼續航行'}</MenuItem>
          </> : ev.options.map((o, i) => {
            const ok = o.can ? o.can(run) : true;
            return <MenuItem key={i} disabled={!ok} onClick={() => pick(o)} sub={o.hint}>{o.label}</MenuItem>;
          })}
          <div class="party-strip">{run.party.map((m) => <div class={`slot ${m.hp <= 0 ? 'ko' : ''}`} key={m.uid}><Sprite form={m.form} size={48} mutant={m.mutant} /><Bar value={m.hp} max={maxHp(m)} /><span class="slot-lv">Lv{m.lv}</span></div>)}</div>
        </Win>
      } />
  );
}

// ── 選擇下一片海域 ──
// 選海域卡片上的縮圖：該海域的海面，加上霸主的剪影
function ZoneThumb({ zone }: { zone: ZoneId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const bleed = sceneView.bleed, wide = sceneView.wide;
    sceneView.bleed = 0;
    ctx.setTransform(c.width / 256, 0, 0, c.width / 256, 0, 0);
    drawSea(ctx, 2, ZONES[zone].theme as Parameters<typeof drawSea>[2]);
    sceneView.bleed = bleed; sceneView.wide = wide;
  }, [zone]);
  return (
    <div class="zone-thumb" aria-hidden="true">
      <canvas ref={ref} width={512} height={288} />
      <span class="zone-boss"><Sprite form={ZONES[zone].boss} size={96} silhouette still /></span>
      <span class="zone-boss-tag">霸主 ？？？</span>
    </div>
  );
}

export function ZonePick({ vp, run, onPick }: { vp: Viewport; run: RunState; onPick: (z: ZoneId) => void }) {
  const opts: ZoneId[] = ZONE_CHOICES[run.zoneNo + 1] ?? ['ice', 'lava'];
  const clues = run.story && chapterStory(run) === 'watch' ? ROUTE_STORY_CLUES[run.zone] : undefined;
  const show: Partial<Record<ZoneId, string[]>> = { shallows: [], ice: ['iceshrimp', 'walrus', 'frostking'], lava: ['lavasnail', 'cinderbone', 'lavadragon'], cyber: ['pixfish', 'neonray', 'mainframe_leviathan'], abyss: ['lanternlarva', 'ghost_squid', 'nether_whale'] };
  return (
    <GameScreen vp={vp} scene={<SceneCanvas draw={drawTitle} label="夕陽下的海面" />}
      panel={
        <Win class="big-panel" title={`${zoneOf(run).name}的霸主被擊敗了！要往哪裡前進？`} hintTitle="前往下一片海域" hint={<><p>全隊會在出發前回復一半 HP，倒下的夥伴也會醒來。</p>{run.zoneNo + 1 >= FINAL_ZONE && <p>這是最後一片海域。打倒霸主之後，最深的海裡還有什麼在等著你……</p>}</>}>
          <div class="zone-row">
            {opts.map((z) => (
              <button class={`zone-card zone-${z}`} key={z} onClick={() => onPick(z)}>
                <ZoneThumb zone={z} />
                <b class="big-name">{ZONES[z].name}</b>
                <div class="row-gap">{(show[z] ?? []).slice(0, 2).map((f) => <Sprite form={f} size={48} key={f} still />)}</div>
                {clues?.[z] && <span class="small accent">{clues[z]}</span>}
                <span class="small">{ZONES[z].desc}</span>
              </button>
            ))}
          </div>
        </Win>
      } />
  );
}
