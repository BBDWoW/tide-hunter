import { splitFusion } from '../game/fusion';
import { DetourView } from './Detour';
import {SoulGate} from './SoulGate';
import {offer,soulEncounter,soulAppears,soulWin} from '../game/soul';
import { arrival, chooseDetour, explore, mutateBoss } from '../game/adventure';
import { seas } from '../data/hidden';
import { noteBattle } from '../game/logbook';
import { tallyWin } from '../game/bounty';
import { GODHAND_EVENT_HP } from '../data/godhand';
import { accountsEnabled, localProgress, pull, session, setConflictHandler } from '../net/account';
import { Login } from './Login';
import { setTimeOfDay } from '../render/scene';
import { OracleQuest, startOracleQuest } from './OracleQuest';
import { ensureSprite } from '../render/art';
import { GuardianReward, GuardianVictory } from './Special';
import { GodHandScreen, settleGodHand } from './GodHand';
import { CHAPTERS, DEPARTURE, FOG_FLEET_ARRIVAL, FOG_FLEET_DEPARTURE, OPENING, replayDeparture } from '../data/story';
import { chapterStory, FOG_FLEET, openingPartner, type StoryMode } from '../game/story';
import { pausePlayed } from '../game/playtime';
import { StoryChoice, StoryCredits, StoryScene } from './Story';
import { completeSettlement } from '../game/settlement';
import { ChestReveal } from './Treasure';
import { isDomain, type DomainId } from '../data/domains';
import { PortalTransition } from './PortalTransition';
// 開發用：網址加 ?cut=forest-enter 可以直接看過場動畫
const devChest = import.meta.env.DEV ? new URLSearchParams(location.search).get('chest') : null;
const devEv = import.meta.env.DEV ? new URLSearchParams(location.search).get('ev') : null;
const devGH = import.meta.env.DEV && new URLSearchParams(location.search).has('godhand');
const devCut = import.meta.env.DEV ? new URLSearchParams(location.search).get('cut')?.split('-') ?? null : null;
import { HandFilter } from './Icon';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { NIGHT_STYLE, timeOfDay, GODHAND_CHANCE, rollGodHand, dailyPartner, todayKey, boon, enterSpecial, enterZone, zoneOf, FINAL_ZONE, LANDING_BONUS, healParty, isBoss, loadDex, loadRun, nodeOf, markCaught, markSeen, newRun, rollCrew, isGhostCrew, rollEncounter, saveRun, updateDex, ZONES, FINAL_BOSS, makeFinalBoss, type Encounter, type RunState } from '../game/run';
import { AfterBattle, ResumeBoon } from './AfterBattle';
import type { BattleResult } from './Battle';
import { lazyScreen } from './lazy';
import { BackKey, type BackRule } from './BackKey';
import { TapGuard } from './tapGuard';
import { Fishing } from './Fishing';
import { Dex, End, EventScreen, Help, Port, StarterPick, Title, Voyage, ZonePick } from './Screens';
import { EVENTS, pickEvent, type GameEvent } from '../game/events';
import { loadMeta, monFromBay, newBayMon, saveMeta, selectedBay } from '../game/meta';
import { Bay } from './Bay';
import type { Mon } from '../game/creature';
import { useViewport } from './layout';
import { makeMon, makeMutant, maxHp, newUid } from '../game/creature';
import { next } from '../game/rng';
import { FORMS } from '../data/creatures';
import { APP_VERSION, fetchLatestVersion } from '../game/version';
import { setScene } from '../audio/engine';
import type { SongId } from '../audio/songs';

// 只在這些畫面自動更新（不在冒險途中），重新整理不會打斷遊戲
const SAFE_TO_UPDATE = new Set(['title', 'port', 'dex', 'help', 'bay']);
const CHECK_EVERY = 60_000;
// 有重要訊息或選項的畫面：剛出現時先擋一下連點
const HOLD_TAPS = new Set(['after', 'event', 'detour', 'godhand', 'oracle', 'soul', 'story', 'prologue', 'prologue-reunion', 'finale', 'guardian', 'boon', 'zonepick', 'end']);
// 這些畫面按返回鍵直接回主選單；其他（冒險途中）先問
const BACK_HOME = new Set(['port', 'dex', 'help', 'bay', 'story-choice', 'starter', 'prologue', 'prologue-fishing', 'prologue-reunion']);

/** 每分鐘檢查一次有沒有新版本（只在正式網站）；回傳新版本號 */
const zoneTheme = (r: RunState) => zoneOf(r).theme;

function useNewVersion(): string | null {
  const [latest, setLatest] = useState<string | null>(null);
  useEffect(() => {
    if (import.meta.env.DEV) return;
    const check = async () => { const v = await fetchLatestVersion(); if (v && v !== APP_VERSION) setLatest(v); };
    check();
    const id = setInterval(check, CHECK_EVERY);
    const onVis = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
  }, []);
  return latest;
}

/** 有新版本時：安全的畫面倒數 5 秒後重新整理；冒險途中只顯示提示，等回到主畫面 */
function UpdateToast({ version, safe }: { version: string; safe: boolean }) {
  const [left, setLeft] = useState(5);
  useEffect(() => {
    if (!safe) { setLeft(5); return; }
    if (left <= 0) { location.reload(); return; }
    const id = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(id);
  }, [safe, left]);
  return (
    <div class={`update-toast ${safe ? '' : 'quiet'}`} role="status">
      {safe ? <>v{version} 將於 <b>{Math.max(0, left)}</b> 秒後更新</> : <>v{version} 待更新，離開冒險後套用</>}
    </div>
  );
}

// 開發用：網址加 ?enc=形態id&lv=等級（&ult=能量）可指定遭遇（正式版不會生效）
function devEncounter(): Encounter | null {
  if (!import.meta.env.DEV) return null;
  const q = new URLSearchParams(location.search), id = q.get('enc');
  if (!id || !FORMS[id]) return null;
  const mon = makeMon(id, Number(q.get('lv')) || 5, false, true);
  if (q.get('mutant')) makeMutant(mon);
  if (q.get('ult')) mon.ult = Number(q.get('ult')); // 開發用：對手的大招能量
  return { mon, rarity: FORMS[id].rarity };
}

type OpeningReplay = { partner?: string; onResume: () => void };
type Screen =
  | { k: 'title' } | { k: 'story-choice' } | { k: 'portal'; zone: DomainId } | { k: 'prologue'; replay?: OpeningReplay } | { k: 'prologue-fishing'; demo: RunState; replay?: OpeningReplay }
  | { k: 'prologue-reunion'; replay: OpeningReplay }
  | { k: 'starter'; opening?: boolean; storyMode?: StoryMode } | { k: 'story' } | { k: 'credits' } | { k: 'voyage' } | { k: 'fishing' } | { k:'detour' }
  | { k:'soul' } | { k: 'battle'; enc: Encounter } | { k: 'after'; result?: BattleResult }
  | { k: 'end' } | { k: 'dex' } | { k: 'help' } | { k: 'port'; tab?: 'recruit' }
  | { k: 'oracle' } | { k: 'event'; ev: GameEvent } | { k: 'boon' } | { k: 'zonepick' } | { k: 'bay'; hint?: string } | { k: 'gacha'; from: 'bay' | 'port' } | { k: 'guardian' } | { k: 'godhand' } | { k: 'finale' } | { k: 'pvp' };

// 戰鬥、抽卡、結局：用到才載入（開遊戲後會在背景先下載好）
const Battle = lazyScreen(() => import('./Battle').then((m) => m.Battle));
const Gacha = lazyScreen(() => import('./Gacha').then((m) => m.Gacha));
const Finale = lazyScreen(() => import('./Finale').then((m) => m.Finale));
const PvpScreen = lazyScreen(() => import('./Pvp').then((m) => m.PvpScreen));

export function App() {
  const vp = useViewport();
  const [screen, setScreen] = useState<Screen>({ k: 'title' });
  const [run, setRun] = useState<RunState | null>(null);
  const [n, setN] = useState(0); // 換畫面時強制重新掛載
  const boss = !!run && (isBoss(run) || !!run.finale);
  const newVersion = useNewVersion();
  const pvpLive = useRef(false);
  // 已登入先同步雲端進度，訪客可以完成一場遭遇。
  const [acct, setAcct] = useState(() => (accountsEnabled() ? session() : null));
  const [trying, setTrying] = useState(false);
  const needsAccount = accountsEnabled() && !acct;
  const trial = needsAccount && trying;
  const localRun = needsAccount ? loadRun() : null;
  const trialRun = localRun?.trial ? localRun : null;
  const trialComplete = !!trialRun && (trialRun.station > 0 || !!trialRun.settlement);
  const [syncing, setSyncing] = useState(() => accountsEnabled() && !!session());
  const [syncNote, setSyncNote] = useState('');
  const replaying = 'replay' in screen && !!screen.replay;
  useLayoutEffect(() => {
    if (!replaying) return;
    pausePlayed(true);
    return () => pausePlayed(false);
  }, [replaying]);
  useEffect(() => {
    setConflictHandler((msg) => { setSyncNote(msg); setRun(null); setScreen({ k: 'title' }); setN((x) => x + 1); if (!session()) setAcct(null); });
    if (!syncing) return;
    void pull().then((r) => { if (r === 'expired') setAcct(null); if (r === 'offline') setSyncNote('目前連不上伺服器，先用這台裝置上的進度，連上網路後會自動同步。'); setSyncing(false); setN((x) => x + 1); });
  }, []);

  useEffect(() => {
    if (!needsAccount) return;
    // 同一台裝置若從另一個分頁登入，讓這個分頁也重新載入帳號進度。
    const onStorage = () => { if (session()) location.reload(); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [needsAccount]);

  // 開遊戲 1.5 秒後在背景先下載戰鬥等畫面，真的進去時就不用等
  useEffect(() => {
    const id = setTimeout(() => { Battle.preload().catch(() => {}); Gacha.preload().catch(() => {}); Finale.preload().catch(() => {}); }, 1500);
    return () => clearTimeout(id);
  }, []);

  // 背景音樂：依畫面與所在海域切換
  useEffect(() => {
    const k = screen.k, theme = run && !['title', 'port', 'dex', 'help', 'starter', 'story-choice', 'end', 'pvp'].includes(k) ? zoneTheme(run) : 'sunset';
    // 時段：冒險中依站數決定；主畫面、港口、圖鑑固定白天
    const inRun = run && !['title', 'port', 'dex', 'help', 'starter', 'story-choice', 'end', 'bay', 'gacha', 'zonepick', 'guardian', 'godhand', 'pvp'].includes(k);
    setTimeOfDay(inRun ? timeOfDay(run!) : 'day', run ? NIGHT_STYLE[run.zone] : 'cute');
    if(k==='soul'||(k==='battle'&&screen.enc.mon.form==='soul_taker')){setScene(k==='soul'?'hush':'boss','abyss');return;}
    const ghFight = k === 'battle' && !!(screen as { enc?: Encounter }).enc?.godhand;
    if (k === 'godhand' || ghFight) { setScene(ghFight ? 'godfight' : 'godhand', 'godhand'); return; }
    if (k === 'credits' || (k === 'finale' && (run?.finale === 'ending' || run?.finale === 'retreat'))) {
      const score = run?.finale === 'ending' || run?.finale === 'credits-won' ? 'storyWin' : 'storyLoss';
      setScene(score, score);
      return;
    }
    if (k === 'prologue' || k === 'prologue-reunion' || (k === 'story' && run?.story?.pending === 'departure')) {
      setScene('storyOpen', 'storyOpen');
      return;
    }
    if (k === 'finale') { setScene('final', 'final'); return; }
    // 最終決戰：專屬的決戰曲
    if (k === 'battle' && (screen as { enc?: Encounter }).enc?.final) { setScene('final', 'final'); return; }
    const detour=run?.adventure?.pending;
    const sea=k==='battle' ? screen.enc.sea : k==='detour' && detour && detour in seas ? detour as keyof typeof seas : undefined;
    if(sea){ setScene(sea,seas[sea].theme); return; }
    if((k==='detour' && detour==='legend') || (k==='fishing' && run?.adventure?.fishing)){setScene('hush',theme); return;}
    const song: SongId = k === 'battle' ? (boss ? 'boss' : 'battle') : k === 'fishing' || k === 'prologue-fishing' ? 'fish' : ['voyage', 'portal', 'event', 'zonepick', 'after'].includes(k) ? 'voyage' : 'bay';
    setScene(song, theme);
  }, [screen.k, run?.zone, run?.finale, run?.story?.pending, boss, n]);
  const go = (s: Screen) => { setScreen(s); setN((x) => x + 1); };

  const finishRun = (win: boolean, r: RunState = run!) => {
    splitFusion(r);
    r.settlement ??= { id: newUid(), win, kept: [] };
    saveRun(r);
    go({ k: 'end' });
  };

  const startRun = (mon: Mon, { daily, opening, storyMode = 'watch', replay = false }:
    { daily?: string; opening?: boolean; storyMode?: StoryMode; replay?: boolean } = {}) => {
    const m = loadMeta();
    const r = newRun(mon, m, { star: m.star ?? 0, daily });
    if (trial) r.trial = true;
    if (!daily) r.story = { mode: storyMode, pending: storyMode === 'watch' ? (opening ? 'departure' : 'arrival') : undefined };
    if (!saveRun(r)) return false;
    if (!daily) markCaught(mon.form);
    setRun(r);
    if (replay) replayOpening(() => continueRun(r));
    else go({ k: r.story?.pending ? 'story' : 'voyage' });
    return true;
  };

  const returnToTitle = () => {
    setTrying(false);
    setRun(null);
    go({ k: 'title' });
  };

  const pickStarter = (form: string, opening: boolean, storyMode: StoryMode = 'watch') => {
    // 避免從另一個分頁重新選擇同一份進度的初始夥伴。
    if (trial && localProgress()) { returnToTitle(); return; }
    const m = loadMeta();
    const b = newBayMon(form);
    b.met = { day: todayKey(), zone: ZONES.shallows.name };
    const starterForm = m.starterForm ?? (opening ? form : openingPartner(m, loadDex().caught) ?? form);
    const savedMeta = saveMeta({ ...m, starterForm, bay: [...m.bay, b], selected: b.id });
    if (savedMeta && startRun(monFromBay(b), { opening, storyMode })) return;
    if (savedMeta) saveMeta(m);
    setSyncNote('航程存檔失敗，請再試一次。');
  };
  const onNew = () => {
    const m = loadMeta();
    if (m.bay.length && !selectedBay(m)) {
      go({ k: 'bay', hint: '先選一隻「出航夥伴」再出海吧！點下面的夥伴，再按「設為出航夥伴」。' });
      return;
    }
    go({ k: 'story-choice' });
  };

  const beginNew = (mode: StoryMode) => {
    const m = loadMeta();
    const selected = selectedBay(m);
    if (!selected) {
      if (m.bay.length) { onNew(); return; }
      go(m.runs === 0 && mode === 'watch' ? { k: 'prologue' } : { k: 'starter', storyMode: mode });
      return;
    }
    if (!startRun(monFromBay(selected), { storyMode: mode, replay: mode === 'watch' })) setSyncNote('航程存檔失敗，請再試一次。');
  };

  const replayOpening = (onResume = returnToTitle) => {
    const partner = openingPartner(loadMeta(), loadDex().caught);
    go({ k: 'prologue', replay: { partner, onResume } });
  };

  const proceed = (run: RunState, next: RunState, screen: Screen) => {
    if(screen.k==='voyage') arrival(next);
    if (!saveRun(next)) return false;
    Object.assign(run, next);
    if (next.portalPending && isDomain(next.zone)) go({ k: 'portal', zone: next.zone });
    else if(next.adventure?.pending && !next.story?.pending) go({k:'detour'});
    else go(next.story?.pending && chapterStory(next) === 'watch' ? { k: 'story' } : screen);
    return true;
  };
  const advance = (r: RunState | null = run, next = r) => {
    if (!r || !next) return false;
    return proceed(r, {
      ...next, event: undefined, eventFight: undefined,
      path: [...next.path, next.picked ?? 0], station: next.station + 1, picked: null,
    }, { k: 'voyage' });
  };
  /** 打倒主海域霸主之後：選下一片海域；最後一片海域打完後進入決戰 */
  const afterBoss = (r: RunState, next = structuredClone(r)) => {
    if (next.zoneNo < FINAL_ZONE) return proceed(r, { ...next, pendingZone: true }, { k: 'zonepick' });
    healParty(next, 0.5, true);
    return proceed(r, { ...next, finale: 'intro' }, { k: 'finale' });
  };
  /** 最終決戰：統領者・潮汐默旭 */
  const finalFight = (r: RunState) => {
    r.finale = 'fight'; saveRun(r);
    updateDex((d) => { d.legend = { wins: 0, ...d.legend, met: true }; });
    go({ k: 'battle', enc: { mon: makeFinalBoss(r), rarity: 'SSR', final: true } });
  };
  /** 陪神之手玩：建立神之手的對手 */
  const godHandFight = (r: RunState) => {
    const gh = r.godHand!, hand = makeMon('godhand', gh.lv, false, false, r.daily ? () => next(r.rng) : undefined);
    hand.skills = ['gh_toss', 'gh_love', 'gh_fire', 'gh_stay', 'gh_pull'];
    hand.hpFixed = GODHAND_EVENT_HP * Math.max(...r.party.map(maxHp)); hand.hp = hand.hpFixed;
    markSeen('godhand', r.zone);
    go({ k: 'battle', enc: { mon: hand, rarity: 'SSR', godhand: true } });
  };
  /** 戰鬥結算完、離開這一站（打倒霸主時前往下一片海域或通關） */
  const finishAfter = (r: RunState) => {
    const bossWin = r.after?.bossWin;
    const draft = structuredClone(r);
    // 先保存原站的結算，取魂者離場後才接回航線或霸主劇情。
    if(!draft.soul && draft.after && soulAppears(next(draft.rng))){
      draft.soul={phase:'gate'};
      return proceed(r,draft,{k:'soul'});
    }
    const resume=draft.soul?.resume;
    draft.soul=undefined;
    if(resume==='advance')return advance(r,draft);
    if(resume==='godhand')return proceed(r,draft,{k:'godhand'});
    if(resume==='oracle')return proceed(r,draft,{k:'oracle'});
    draft.after = undefined;
    if (bossWin) {
      // 霸主分支不經過 advance，需在寫入劇情、選海域或守護者獎勵前結束遭遇。
      const trophy=r.after?.trophy;
      draft.event = undefined;
      draft.eventFight = undefined;
      if (draft.story && chapterStory(draft) === 'watch') {
        draft.story.pending = draft.returnTo ? 'guardian' : 'boss';
        if (draft.returnTo) {
          draft.story.clue = draft.zone;
          if (draft.zone === 'void') draft.story.voidClue = true;
        }
      }
      if (!updateDex(d => { if(trophy) d.trophies=[...new Set([...(d.trophies??[]),trophy])]; d.bosses = [...new Set([...(d.bosses ?? []), bossWin])]; })) return false;
      if (draft.returnTo) return proceed(r, { ...draft, guardianWin: draft.zone }, { k: 'guardian' });
      if (devGH || next(draft.rng) < GODHAND_CHANCE) {
        draft.godHand = rollGodHand(draft, bossWin, zoneOf(draft).bossLv + ((draft.star ?? 0) >= 4 ? 2 : 0));
        return proceed(r, draft, { k: 'godhand' });
      }
      return afterBoss(r, draft);
    }
    if (draft.story && chapterStory(draft) === 'watch' && draft.event?.encounter?.crew === FOG_FLEET && r.after?.review?.outcome === 'win') {
      draft.story.pending = 'fogFleetDeparture';
    }
    if (draft.dailyRule?.id !== 'drought' && !boon(draft, 'c_greed')) healParty(draft, 0.15 + boon(draft, 'breeze') * 0.15);
    // 林之恩惠：倒下的夥伴會醒來
    if (boon(draft, 'g_forest')) for (const m of draft.party) if (m.hp <= 0) m.hp = Math.ceil(maxHp(m) * 0.3);
    return advance(r, draft);
  };

  // 特殊戰鬥沒有一般戰後結算，回來時接續各自的選項。
  const afterQuestFight=(r:RunState,resume:'oracle'|'godhand'|'advance')=>{
    if(soulAppears(next(r.rng))){
      r.soul={phase:'gate',resume};
      if(!saveRun(r))setSyncNote('航程存檔失敗，請再試一次。');
      go({k:'soul'});
    }else if(resume==='advance')advance(r);
    else {saveRun(r);go(resume==='oracle'?{k:'oracle'}:{k:'godhand'});}
  };
  const startEventBattle = (r: RunState) => {
    const draft = structuredClone(r);
    const fight = draft.eventFight!;
    const mon = makeMon(fight.form, fight.lv, false, true, () => next(draft.rng));
    const enc: Encounter = { mon, rarity: FORMS[fight.form].rarity };
    draft.event ??= { id: '' };
    draft.event.encounter = enc;
    draft.eventFight = undefined;
    const saved = proceed(r, draft, { k: 'battle', enc: structuredClone(enc) });
    if (saved) markSeen(mon.form, r.zone);
    return saved;
  };

  const continueRun = (saved = loadRun()) => {
    if (!saved) return;
    setRun(saved);
    if (saved.portalPending && isDomain(saved.zone)) go({ k: 'portal', zone: saved.zone });
    else if (saved.story?.pending && chapterStory(saved) === 'watch') go({ k: 'story' });
    else if (saved.settlement) go({ k: 'end' });
    else if(saved.soul?.phase==='fight'&&saved.event?.encounter)go({k:'battle',enc:structuredClone(saved.event.encounter)});
    else if(saved.soul)go({k:'soul'});
    else if (saved.oracleQuest) go({ k: 'oracle' });
    else if (saved.godHand) {
      if (saved.godHand.stage === 'fight') saved.godHand.stage = 'ask';
      go({ k: 'godhand' });
    } else if (saved.finale === 'fight' || (saved.finale === 'intro' && chapterStory(saved, 'final') === 'skip')) finalFight(saved);
    else if (saved.finale === 'intro' || saved.finale === 'ending' || saved.finale === 'retreat') go({ k: 'finale' });
    else if (saved.finale === 'credits-won' || saved.finale === 'credits-lost') go({ k: 'credits' });
    else if (saved.guardianWin) go({ k: 'guardian' });
    else if (saved.after?.review) go({ k: 'after' });
    else if (saved.after?.boons) go({ k: 'boon' });
    else if (saved.after) finishAfter(saved);
    else if (saved.event?.encounter) go({ k: 'battle', enc: structuredClone(saved.event.encounter) });
    else if (saved.event) {
      const event = EVENTS.find(e => e.id === saved.event!.id);
      if (event) go({ k: 'event', ev: event });
      else advance(saved);
    } else if(saved.adventure?.pending) go({k:'detour'});
    else if(saved.adventure?.fishing) go({k:'fishing'});
    else if (saved.eventFight) startEventBattle(saved);
    else go(saved.pendingZone ? { k: 'zonepick' } : { k: 'voyage' });
  };

  const chapterArrival = (r: RunState, zone: RunState['zone']) => {
    const next = structuredClone(r);
    if (isDomain(zone)) {
      enterSpecial(next, zone);
      next.portalPending = true;
    } else enterZone(next, zone);
    if (next.story) next.story.pending = chapterStory(next) === 'watch' ? 'arrival' : undefined;
    if (!proceed(r, next, { k: 'voyage' })) setSyncNote('航程存檔失敗，請再試一次。');
  };

  const finishPortal = (r: RunState) => {
    const next = { ...r, portalPending: undefined };
    if (!saveRun(next)) {
      setSyncNote('航程存檔失敗，請再試一次。');
      return false;
    }
    continueRun(next);
    return true;
  };

  const closeStory = (r: RunState) => {
    const next = { ...r, story: { ...r.story!, pending: undefined } };
    if (r.story?.pending === 'fogFleetDeparture') next.story.fogFleet = true;
    if (!saveRun(next)) { setSyncNote('航程存檔失敗，請再試一次。'); return; }
    continueRun(next);
  };

  const toCredits = (r: RunState, won: boolean) => {
    if (!proceed(r, { ...r, finale: won ? 'credits-won' : 'credits-lost' }, { k: 'credits' })) {
      setSyncNote('航程存檔失敗，請再試一次。');
    }
  };

  const visitNode = (r: RunState) => {
    const kind = nodeOf(r).kind;
    if (kind === 'event') {
      if (r.event || r.oracleQuest) return;
      if (devEv === 'oracle' || (!devEv && next(r.rng) < 0.02)) {
        startOracleQuest(r);
        go({ k: 'oracle' });
      } else {
        const event = (devEv && EVENTS.find(e => e.id === devEv)) || pickEvent(r);
        r.event = { id: event.id };
        saveRun(r);
        go({ k: 'event', ev: event });
      }
    } else if (kind === 'crew') {
      const next = structuredClone(r);
      const enc = rollCrew(next);
      next.event = { id: '', encounter: structuredClone(enc) };
      if (enc.crew === FOG_FLEET && next.story && !next.story.fogFleet && chapterStory(next) === 'watch') {
        next.story.pending = 'fogFleetArrival';
      }
      if (proceed(r, next, { k: 'battle', enc })) {
        enc.team!.forEach(mon => markSeen(mon.form, isGhostCrew(enc.crew) ? undefined : r.zone)); // 幽靈船是別的玩家的夥伴，不算這片海域的棲息地
      } else setSyncNote('航程存檔失敗，請再試一次。');
    } else {
      const draft=structuredClone(r);
      if(!proceed(r,draft,{k:explore(draft)?'detour':'fishing'})) setSyncNote('航程存檔失敗，請再試一次。');
    }
  };

  const openTrial = () => {
    const saved = loadRun();
    if (saved?.trial) {
      if (saved.station > 0 || saved.settlement) return;
      setTrying(true);
      continueRun();
    } else if (!localProgress()) {
      setTrying(true);
      go({ k: 'story-choice' });
    }
  };
  const finishAuth = (keptProgress: boolean) => {
    setAcct(session());
    if (keptProgress && trialRun && loadRun()?.seed === trialRun.seed) {
      window.scrollTo(0, 0);
      setTrying(false);
      continueRun();
    } else returnToTitle();
  };

  if (needsAccount && (!trying || trialComplete)) return (
    <main class="app">
      <Login vp={vp} onDone={finishAuth} trialComplete={trialComplete} resumeTrial={!!trialRun}
        onTrial={!trialComplete && (trialRun || !localProgress()) ? openTrial : undefined} />
    </main>
  );
  if (syncing) return <main class="app"><div class="lazy-loading" role="status">同步進度中……</div></main>;

  let body;
  switch (screen.k) {
    case 'title':
      body = <Title vp={vp} hasSave={!!loadRun()} onNew={onNew} onDaily={(day = todayKey()) => { startRun(dailyPartner(day), { daily: day }); }} onBay={() => go({ k: 'bay' })}
        onContinue={continueRun}
        onDex={() => go({ k: 'dex' })} onHelp={() => go({ k: 'help' })} onPort={() => go({ k: 'port' })} onPvp={() => go({ k: 'pvp' })} onLogout={() => { setAcct(null); returnToTitle(); }} />;
      break;
    case 'story-choice':
      body = <StoryChoice vp={vp} onChoose={beginNew} onBack={returnToTitle} />;
      break;
    case 'portal':
      body = <PortalTransition vp={vp} zone={screen.zone} from={run?.returnTo ? ZONES[run.returnTo.zone].theme : undefined} onDone={() => finishPortal(run!)} />;
      break;
    case 'pvp':
      body = <PvpScreen vp={vp} live={pvpLive} onBack={() => go({ k: 'title' })} />;
      break;
    case 'prologue':
      body = <StoryScene vp={vp} pages={OPENING} endLabel="準備拋竿" onBack={screen.replay?.onResume ?? returnToTitle}
        onDone={() => go({ k: 'prologue-fishing', demo: newRun(makeMon('water1', 5), undefined, { preview: true }), replay: screen.replay })} />;
      break;
    case 'prologue-fishing': {
      const caught = () => go(screen.replay ? { k: 'prologue-reunion', replay: screen.replay } : { k: 'starter', opening: true });
      body = <Fishing vp={vp} run={screen.demo} boss={false} prologue onDone={caught} onHook={caught} />;
      break;
    }
    case 'prologue-reunion': {
      const { partner, onResume } = screen.replay;
      const form = partner ? FORMS[partner] : undefined;
      body = <StoryScene vp={vp} pages={replayDeparture(form?.name)} partner={form?.id}
        endLabel={run ? '繼續航行' : '返回標題'} onBack={onResume} onDone={onResume} />;
      break;
    }
    case 'starter':
      body = <StarterPick vp={vp} opening={screen.opening} onBack={returnToTitle} onPick={(form) => pickStarter(form, !!screen.opening, screen.storyMode)} />;
      break;
    case 'story': {
      const r = run!;
      const beat = r.story!.pending;
      const finish = () => closeStory(r);
      const pages = beat === 'departure' ? DEPARTURE : beat === 'arrival' ? CHAPTERS[r.zone].intro
        : beat === 'fogFleetArrival' ? FOG_FLEET_ARRIVAL : beat === 'fogFleetDeparture' ? FOG_FLEET_DEPARTURE : CHAPTERS[r.zone].end;
      const endLabel = beat === 'fogFleetArrival' ? '接受切磋'
        : beat === 'boss' && r.pendingZone ? '查看航線'
        : beat === 'boss' && r.finale === 'intro' ? '循逆流前進'
        : beat === 'arrival' || beat === 'departure' ? '前往海圖' : '繼續航行';
      body = <StoryScene vp={vp} zone={r.zone} pages={pages} endLabel={endLabel} onDone={finish} />;
      break;
    }
    case 'voyage':
      body = <Voyage vp={vp} run={run!} onGo={() => visitNode(run!)} onSpecial={(zone) => chapterArrival(run!, zone)}
        onNext={() => advance()} onQuit={returnToTitle} />;
      break;
    case 'soul':
      body=<SoulGate vp={vp} run={run!} choose={ids=>{
        const r=run!,draft=structuredClone(r);
        if(draft.soul?.phase==='defeat'){finishRun(false,r);return true;}
        if(draft.soul?.phase==='reward')return finishAfter(r);
        if(draft.soul?.phase!=='gate')return false;
        if(ids){
          if(!offer(draft,ids))return false;
          return proceed(r,draft,{k:'soul'});
        }
        draft.soul.phase='fight';
        const enc=soulEncounter(draft);
        draft.event={id:'',encounter:structuredClone(enc)};
        return proceed(r,draft,{k:'battle',enc});
      }}/>;
      break;
    case 'detour':
      body=<DetourView vp={vp} run={run!} choose={yes=>{
        const draft=structuredClone(run!);
        const dest=chooseDetour(draft,yes);
        const enc=draft.event?.encounter;
        if(!proceed(run!,draft,dest==='battle'?{k:'battle',enc:structuredClone(enc!)}:{k:dest})){
          setSyncNote('航程存檔失敗，請再試一次。');return;
        }
        if(enc?.sea) markSeen(enc.mon.form);
      }}/>;
      break;
    case 'fishing':
      body = <Fishing vp={vp} run={run!} boss={boss} onDone={advance} onHook={(q, sh, landing) => {
        const enc = devEncounter() ?? rollEncounter(run!, q, sh);
        if(boss) mutateBoss(run!,enc);
        if(run!.adventure) delete run!.adventure.fishing;
        // 甩竿落點：對手開場 HP 減少（霸主減半）
        const cut = LANDING_BONUS[landing].hpCut * (boss ? 0.5 : 1);
        if (cut > 0) enc.mon.hp = Math.max(1, Math.round(enc.mon.hp * (1 - cut)));
        enc.landing = landing;
        markSeen(enc.mon.form, run!.zone);
        // 上鉤就把這場遭遇存起來：重新整理會回到同一場戰鬥，不能靠重整換對手
        run!.event = { id: '', encounter: structuredClone(enc) };
        saveRun(run);
        // 對手的圖可能還在背景下載：最多等 1.5 秒再進戰鬥，免得一開場看不到牠
        Promise.race([ensureSprite(FORMS[enc.mon.form].sprite, enc.mon.mutant), new Promise((r) => setTimeout(r, 1500))]).then(() => go({ k: 'battle', enc }));
      }} />;
      break;
    case 'battle':
      body = <Battle vp={vp} run={run!} enc={screen.enc} boss={screen.enc.mon.form!=='soul_taker' && (boss || !!screen.enc.final) && !screen.enc.godhand} onEnd={(result) => {
        if(screen.enc.mon.form==='soul_taker'){
          const r=run!;
          if(result.outcome!=='win'){
            r.party.forEach(m=>m.hp=0);r.event=undefined;r.after=undefined;r.soul={phase:'defeat'};
            if(!saveRun(r))setSyncNote('航程存檔失敗，請再試一次。');
            go({k:'soul'});return;
          }
          const draft=structuredClone(r);
          if(!result.finisher||!soulWin(draft,result.finisher))return;
          draft.battlesWon++;
          tallyWin(draft,{});noteBattle(draft,result.participants,false);
          draft.event=undefined;
          if(!proceed(r,draft,{k:'soul'})){Object.assign(r,draft);setSyncNote('航程存檔失敗，請再試一次。');go({k:'soul'});}
          return;
        }
        noteBattle(run!, result.participants, boss && result.outcome === 'win' && !screen.enc.godhand);
        if (screen.enc.oracle) {
          const r = run!;
          if (result.outcome === 'win') { r.battlesWon++; tallyWin(r, {}); r.oracleQuest!.stage = 'choice'; afterQuestFight(r,'oracle'); }
          else if (result.outcome === 'lose') finishRun(false);
          else { r.oracleQuest = undefined; afterQuestFight(r,'advance'); }
          return;
        }
        if (screen.enc.godhand) { settleGodHand(run!, result.outcome === 'win'); afterQuestFight(run!,'godhand'); return; }
        if (screen.enc.final) {
          // 打贏：播結局；打輸：三片海域還是算通關，但統領者會等你下次再來
          const r = run!;
          const won = result.outcome === 'win';
          if (won) updateDex((d) => {
            d.bosses = [...new Set([...(d.bosses ?? []), FINAL_BOSS])];
            const l = d.legend ?? { met: true, wins: 0 };
            d.legend = { ...l, met: true, wins: l.wins + 1, first: l.first ?? todayKey() };
          });
          if (chapterStory(r, 'final') === 'skip') {
            r.finale = won ? 'won' : 'lost';
            finishRun(true, r);
          } else { r.finale = won ? 'ending' : 'retreat'; saveRun(r); go({ k: 'finale' }); }
          return;
        }
        if (result.outcome === 'lose') finishRun(false);
        else go({ k: 'after', result });
      }} />;
      break;
    case 'after':
      body = <AfterBattle vp={vp} run={run!} result={screen.result} onDone={() => finishAfter(run!)} />;
      break;
    case 'boon':
      body = <ResumeBoon vp={vp} run={run!} onDone={() => finishAfter(run!)} />;
      break;
    case 'end':
      body = <End vp={vp} run={run!} onTitle={async () => {
        if (trial) { returnToTitle(); return true; }
        if (!await completeSettlement(run!.settlement!.id)) return false;
        setRun(null);
        go({ k: 'port' });
        return true;
      }} />;
      break;
    case 'dex':
      body = <Dex vp={vp} onBack={() => go({ k: 'title' })} />;
      break;
    case 'event':
      body = <EventScreen vp={vp} run={run!} ev={screen.ev} onDone={() => {
        if (run!.party.every(mon => mon.hp <= 0)) { finishRun(false); return true; }
        return run!.eventFight ? startEventBattle(run!) : advance();
      }} />;
      break;
    case 'oracle':
      body = <OracleQuest vp={vp} run={run!} onChange={() => go({ k: 'oracle' })} onDone={() => { run!.oracleQuest = undefined; advance(); }}
        onFight={() => { const q = run!.oracleQuest!; q.stage = 'fight'; saveRun(run); go({ k: 'battle', enc: { mon: { ...q.mon }, rarity: 'SSR', oracle: true } }); }} />;
      break;
    case 'godhand':
      body = <GodHandScreen vp={vp} run={run!} onFight={() => godHandFight(run!)} onDone={() => afterBoss(run!)} />;
      break;
    case 'finale': {
      const r = run!;
      const mode = r.finale === 'ending' ? 'ending' : r.finale === 'retreat' ? 'retreat' : 'intro';
      body = <Finale vp={vp} run={r} mode={mode} onDone={() => {
        if (mode === 'intro') finalFight(r);
        else toCredits(r, mode === 'ending');
      }} />;
      break;
    }
    case 'credits':
      body = <StoryCredits vp={vp} won={run!.finale === 'credits-won'} onDone={() => {
        const r = run!;
        r.finale = r.finale === 'credits-won' ? 'won' : 'lost';
        finishRun(true, r);
      }} />;
      break;
    case 'guardian':
      body = <GuardianReward vp={vp} run={run!} onDone={() => continueRun(run!)} />;
      break;
    case 'zonepick':
      body = <ZonePick vp={vp} run={run!} onPick={(z) => chapterArrival(run!, z)} />;
      break;
    case 'port':
      body = <Port vp={vp} tab={screen.tab} onBack={() => go({ k: 'title' })} onGacha={() => go({ k: 'gacha', from: 'port' })} />;
      break;
    case 'bay':
      body = <Bay vp={vp} hint={screen.hint} onBack={() => go({ k: 'title' })} onGacha={() => go({ k: 'gacha', from: 'bay' })} />;
      break;
    case 'gacha':
      body = <Gacha vp={vp} onBack={() => go(screen.from === 'bay' ? { k: 'bay' } : { k: 'port', tab: 'recruit' })} />;
      break;
    case 'help':
      body = <Help vp={vp} onBack={() => go({ k: 'title' })} onOpening={loadMeta().starterForm || loadMeta().bay.length > 0 || loadMeta().runs > 0 ? replayOpening : undefined} />;
      break;
  }
  const backRule = (): BackRule => screen.k === 'title' ? 'leave'
    : screen.k === 'gacha' ? { go: () => go(screen.from === 'bay' ? { k: 'bay' } : { k: 'port', tab: 'recruit' }) }
    : 'replay' in screen && screen.replay ? { go: screen.replay.onResume }
    : BACK_HOME.has(screen.k) || (screen.k === 'pvp' && !pvpLive.current) ? { go: returnToTitle }
    : { ask: screen.k === 'pvp' ? '對戰不會暫停，離開超過 60 秒就算輸。' : '冒險進度會保留，之後按「繼續冒險」就能接著玩。' };
  return <>
    <HandFilter />
    {HOLD_TAPS.has(screen.k) && <TapGuard on={n} />}
    <BackKey rule={backRule} onHome={returnToTitle} />
    {syncNote && <button class="sync-note" onClick={() => setSyncNote('')}>{syncNote}<small>知道了 ✕</small></button>}
    <main class="app" key={n}>{body}</main>
    {devChest && <div class="frame" style={{ position: 'fixed', inset: 0, zIndex: 100, '--u': `${vp.u}px` }}><ChestReveal loot={{ title: '', text: '', tier: devChest as 'gold', items: [{ icon: 'legendlure', name: '傳說餌 ×1' }, { icon: 'shell', name: '貝殼幣 ×128' }] }} /></div>}
    {devCut && isDomain(devCut[0]) && (devCut[1] === 'enter'
      ? <PortalTransition vp={vp} zone={devCut[0]} onDone={() => false} />
      : <GuardianVictory zone={devCut[0]} onDone={() => {}} />)}
    {newVersion && <UpdateToast version={newVersion} safe={SAFE_TO_UPDATE.has(screen.k)} />}
  </>;
}
