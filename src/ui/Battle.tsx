import { detectFusion } from '../game/fusion';
import { setOriginSpirit } from '../render/ultimate-gels';
import {spriteArt as originArt} from '../render/art';
import {ensureSprite as loadOriginArt} from '../render/art';
import { bossSignal } from '../render/bossSignals';
import { Clash } from './Clash';
import { tideAt } from '../game/tideCycle';
import { InspectButton } from './InspectButton';
import { variantAura } from "../render/hiddenSea";
import { mutations, seas } from '../data/hidden';
import { bossTeam } from '../game/adventure';
import { drawCharge } from '../render/ultimate-charge';
import { ULTIMATE_CHARGE_MS, FALLBACK_CHARGE_MS, FALLBACK_FRAME_MS, ULTIMATE_HIT_PAUSE_MS, ultimateMovieRate } from '../render/ultimate-timing';
import { drawCombo } from '../render/comboFx';
import { progress, rewards, type Cue } from '../game/combo';
import { burnEver, essenceOf, expireCollapse, passivesOff, pivotIndex, previewCombo } from '../game/battle';
import { t } from '../i18n/language';
import { GODHAND_COMPANION, GODHAND_COMPANION_BASIC } from '../data/godhand';
import { chapterStory, FOG_FLEET } from '../game/story';
import { impactProfile, reaction } from '../render/battle-life';
import { fx as visualEffects } from '../render/fx';
import { MOXU_ASCENDED, MOXU_ASCENDED_SKILLS, MOXU_ASCENDED_ULT, MOXU_TRANSFORM_SLOT, MOXU_TRANSFORM_DESC, MOXU_TRANSFORM_NAME } from '../data/moxu';
import { BATTLE_CINEMATIC_TARGET, battleCinematicOpacity, daybreakFilmOpacity, drawBattleCinematic, drawDaybreakSurf, loadBattleCinematic, MOXU_DAYBREAK_IMPACT_SECONDS, MOXU_IMPACT_SECONDS, GODHAND_PULL_IMPACT_SECONDS, startBattleCinematic, unloadBattleCinematic, waitForBattleTime } from '../render/battle-cinematic';
import { ensureSprite, spriteSockets } from '../render/art';
import { drawGodHandCompanionEntry, godHandCompanionFx, godHandCompanionPose, GODHAND_COMPANION_ENTRY_MS, GODHAND_COMPANION_TOSS_FX, loadGodHandCompanionArt } from '../render/godhand-companion-fx';
import { loadOracleArt } from '../render/oracle';
import { drawGodHand } from './GodHand';
import { DOMAINS, isDomain } from '../data/domains';
import { Icon } from './Icon';
// 戰鬥畫面：把引擎吐出的事件依序播放成動畫，並提供玩家的選單
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ABILITIES, FORMS } from '../data/creatures';
import { FIELDS, SKILLS, type FieldId } from '../data/skills';
import { gelUltBlock } from '../game/battleUlt';
import { ULT_GAUGE, ultById, ultOf, ZONES_INFO, type ZoneId } from '../data/ults';
import {
  active, godHandBasicAction, battleSkills, hasUlt, ultReady, ultWaste, aiChoose, battleEffectiveness, aiForcedSwitch, canAfford, canRod, createBattle, battleMaxHp, clearConvergence, finalSlots, skillFor, planAlly, startFinal, effPower, forcedSwitch, hitChance, ITEMS, lifeStoneRevive, pvpTideDrain, pvpHealingQuartered, reducedHealingTurn, resolveTurn, restoreMoxuCompanion, clearGodHandEffects, statusLabel, volOf,
  MOXU_ULT, type Action, type BattleState, type BEvent, type ItemId, type SideId,
  MAX_ENERGY,
} from '../game/battle';
import { formOf, maxHp, type Mon } from '../game/creature';
import { makeRng, next } from '../game/rng';
import { canCaptureEncounter, catchChance, rollShakes } from '../game/capture';
import { foeMods, battleMods, boon, LANDING_BONUS, zoneOf, isGhostCrew, saveRun } from '../game/run';
import type { Encounter, RunState } from '../game/run';
import { spriteSize } from '../render/pixel';
import { drawStatusFx } from '../render/status-fx';
import { animatedFx, drawFx, FX_MS, fxFrames, fxOffset, fxSkill, hasFx, loadFx, moxuFx, type Rect } from '../render/vfx';
import { ultimateFx, ultimatePose, ULTIMATE_FX_FRAME_MS } from '../render/ultimate-fx';
import type { UltPresentation, UltStrike } from '../render/ultimate-fx-shared';
import { pixelArc } from '../render/skill-fx-helpers';
import { auraColor, burst, elemBurst, drawBattle, drawNet, BATTLE, battleStage, H, monSlot, view, W, type Beam, type MonView, type Particle } from '../render/scene';
import { Tip, Bar, ElemChip, Sprite } from './components';
import { GameScreen, SceneCanvas, Win, type Viewport } from './layout';
import { MenuItem } from './Screens';
import { Reel } from './Reel';
import { callCreature, discovery, impactSound, setBattlePressure, sfx } from '../audio/engine';
import { sanctuary, movieContact } from '../render/ultimate-realms';
import { drawEssence, drawVerdant } from '../render/verdant';
import { drawCharges, drawVoltField } from '../render/voltfield';
import { nightSea, ward } from '../render/ultimate-astral';
import { drawRift, drawSeed } from '../render/ultimate-cosmos';
import { drawBloomBuff } from '../render/ultimate-bloom';
import { drawSight } from '../render/ultimate-abyss';
import { drawSuperAurora } from '../render/super-aurora';
import { seedMark } from '../render/pusen';
import { WILL, canPassForest, forestPlan } from '../game/pusen';
import {LOST,CLAIM} from '../game/soul';
import {soulWait} from '../game/soulBattle';
import {bloodSea,drawWounds} from '../render/soul';
import { drawSeaMarks, drawSkySea } from '../render/hidden-skills';
import { drawBattleWeather } from '../render/battleWeather';
import { castingPose, drawTrace, drawWard, type Trace } from '../render/impact-fx';
import { noteTurn } from '../game/logbook';
import { SkillMark, initiative } from './Tactics';
import { battleCue } from '../game/battlePatterns';
import { BossDown, BossIntro, HudBox, InfoPanel, drawRod, loveLockNow, type Disp, type Intent } from './BattleParts';

/** 連線對戰：戰鬥由伺服器算，這裡只負責送出行動、播放伺服器傳回的結果 */
export interface PvpUpdate { events: BEvent[]; state: BattleState }
export interface PvpDriver {
  forecast?: { turn: number; name: string };
  initial: BattleState; names: [string, string];
  deadline(): number;
  act(a: Action): Promise<PvpUpdate>;
  force(to: number): Promise<PvpUpdate>;
  /** 等對手換人（或伺服器因為時間到自動出招）的下一則結果 */
  next(): Promise<PvpUpdate>;
  /** 伺服器主動送來的結果（時間到自動出招）：有的話 Battle 會播放 */
  onPush(fn: ((u: PvpUpdate) => void) | null): void;
  forfeit(): void;
}
export interface BattleResult { finisher?:string; outcome: 'win' | 'lose' | 'caught' | 'fled' | 'draw'; enemy: Mon; participants: string[]; team?: Mon[] }
type Mode = 'busy' | 'main' | 'skills' | 'switch' | 'pivot' | 'force' | 'items' | 'itemTarget' | 'reel' | 'lifestone';
interface Popup { id: number; side: number; text: string; cls: string; label?: string; dx: number; cinematicPoint?: { x: number; y: number } } // side：畫面上的角色（0 我方、1 對手、2 被召喚的霸主）
interface AttackCinematic { video: HTMLVideoElement; from: number; to: number; target: { x: number; y: number }; daybreak: boolean; kind: keyof typeof BATTLE_CINEMATIC_TARGET; impact: number }

const SPEED_KEY = 'tidehunter.speed';
/** 場地類特效鋪滿的範圍（場景座標，避開下方操作列） */
const FX_ARENA = { x: 20, y: 2, w: 216, h: 117 };
const DASH = 0.5; // 近戰衝刺的時間（秒）
const ROD_T = 1.7; // 漁夫的釣竿動畫的長度（秒）
type RunningFx = { essenceRatio?: number; frameMs?: number; comboCue?: Cue; code: string; skill?: string; from: number; to: number; e: number; big?: boolean; missed?: boolean; stopAt?: number; sweeping?: boolean } & Partial<Omit<UltPresentation, 'reduced'>>;
const endsUltimateFx = (e: BEvent) => e.t === 'moxuTransform' || e.t === 'phoenixRebirth' || e.t === 'use' || e.t === 'ultcall' || e.t === 'faint'
  || e.t === 'phase2' || e.t === 'phase3' || e.t === 'celestial' || e.t === 'enrage' || e.t === 'end';
// 觸控裝置（沒有滑鼠移過去）：第一下看說明，再點一次才使用
const TOUCH = typeof matchMedia !== 'undefined' && matchMedia('(hover: none)').matches;
// 動畫是「hit」但其實是丟出去／從遠處打的招式，不衝過去
const RANGED_HIT = new Set(['ember', 'pebble', 'icepebble', 'rockslide', 'microquake', 'bigquake']);
// 霸主登場台詞（依霸主）
const BOSS_INTRO: Record<string, string[]> = {
  whale: ['海面隆起成一座小山……', '鯨嘯張開巨口，整片淺灘的海水都在往牠嘴裡流！'],
  vine_antler_deer: ['樹林裡的藤蔓開始往同一個方向生長……', '藤角鹿踏著花瓣走來，森林在牠身後合攏。'],
  void_star_dragon: ['星光被一點一點吸走。', '虛無星龍盤旋在破碎的星空裡，低聲咆哮。'],
  domain_realm_core: ['空間像玻璃一樣出現裂痕。', '域界核心開始轉動，周圍的一切都被它改寫！'],
  // 第二、三片海域的霸主會提到「統領者」（最終大Boss的伏筆）
  frostking: ['冰層發出劈啪的碎裂聲。', '冰冠海豹王緩緩抬頭：「……又一個想往深處去的獵手。統領者會看著你的。」'],
  lavadragon: ['海水沸騰，蒸氣遮住了天空。', '熔岩海龍王從裂谷中升起：「區區獵手，也想走到統領者面前？」'],
  mainframe_leviathan: ['所有的螢幕同時閃爍：「偵測到入侵者。」', '主機海皇：「通報統領者——第三片海域，有獵手抵達。」'],
  nether_whale: ['燈光一盞一盞熄滅，只剩下深淵的黑。', '冥海巨鯨的聲音在水裡迴盪：「再往下……就是統領者的潮聲了。」'],
  tide_moxu: ['所有的浪，同時停了下來。', '潮汐・默旭：「我是統領萬潮之人。讓我看看，你們配不配得上『潮汐獵手』這個名字。」'],
};
const readSpeed = () => { try { return localStorage.getItem(SPEED_KEY) !== 'normal'; } catch { return true; } }; // 預設快速

export function Battle({ vp, run, enc, boss, onEnd, pvp }: { vp: Viewport; run: RunState; enc: Encounter; boss: boolean; onEnd: (r: BattleResult) => void; pvp?: PvpDriver }) {
  const bsRef = useRef<BattleState | null>(null);
  if (!bsRef.current && pvp) bsRef.current = pvp.initial;
  // 存在存檔裡的戰鬥（釣點、事件、船隊）：記下開戰前的隊伍和亂數，用掉道具時連同消耗一起存檔
  const resumeRef = useRef<{ party: RunState['party']; rng: RunState['rng'] } | null>(null);
  if (!bsRef.current && !pvp && run.event?.encounter && !resumeRef.current) resumeRef.current = structuredClone({ party: run.party, rng: run.rng });
  if (!bsRef.current) {
    bsRef.current = createBattle(makeRng((next(run.rng) * 2 ** 32) >>> 0), { team: run.party, name: '你', mods: battleMods(run) }, { team: enc.team ?? bossTeam(enc), name: boss ? '霸主' : enc.crew ?? '野生', boss, mods: foeMods(run) }, !enc.team && !enc.oracle, isDomain(run.zone) ? run.zone : undefined, !!enc.godhand);
    bsRef.current.mutation=enc.mutation;
    bsRef.current.soulPowers=run.soulPowers;
    if (enc.final) {
      startFinal(bsRef.current);
      // 開發用：網址加 ?finalhp=1 讓統領者開場只剩 1 HP，方便測第二條血
      const fh = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('finalhp')) : 0;
      if (fh > 0) bsRef.current.sides[1].team[0].hp = fh;
    }
  }
  const bs = bsRef.current;
  const reaper=enc.mon.form==='soul_taker';
  const stains=useRef(new Map<string,{count:number;at:number}>());
  const shownUid=useRef(active(bs,0).uid);
  useEffect(() => {
    if (bs.sides.some(side => side.team.some(m => m.form === 'oracle'))) void loadOracleArt().catch(() => {});
  }, [bs]);
  const charge = useRef<(RunningFx & { color: string; duration: number }) | null>(null);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const waitForFxFrame = (effect: RunningFx, frame: number) => new Promise<void>((done) => {
    const tick = () => { if (!mounted.current || effect.e >= frame) done(); else requestAnimationFrame(tick); };
    tick();
  });
  const lead = useRef(bs.sides[0].active);
  // 回合播放完才更新圖示，避免提前透露戰鬥結果。
  const readBuffs = () => ([0,1] as const).map(side => {
    const v = volOf(bs,side);
    return {
      sight: Math.max(0,(v.sightUntil ?? -1)-bs.turn+1),
      evade: v.evade ?? 0,
      mirror: !!v.mirror,
      heat: Math.max(0,(v.auraUntil ?? -1)-bs.turn+1),
      seal: Math.max(0,(v.sealed?.until ?? -1)-bs.turn+1),
      seeded: v.seededBy != null || !!v.parasite,
      crit: Math.max(0,(v.critUntil ?? -1)-bs.turn+1),
    };
  });
  const buffs = useRef(readBuffs());
  const [shownTurn, setShownTurn] = useState(bs.turn);
  const tide=tideAt(shownTurn);
  const [duelFx,setDuelFx]=useState<{casts:Extract<BEvent,{t:'clash'}>['casts'];ms:number} | null>(null);
  const [shownPhase, setShownPhase] = useState(1);
  const phaseFade = useRef<{ start: number; duration: number } | null>(null);
  const moxuMovie = useRef<HTMLVideoElement | null>(null);
  const companionConvergenceMovie = useRef<HTMLVideoElement | null>(null);
  const godHandMovie = useRef<HTMLVideoElement | null>(null);
  const attackCinematic = useRef<AttackCinematic | null>(null);
  const hasMoxuCompanion = bs.sides.some(({ team }) => team.some((m) => m.moxuGift));
  const daybreakMovie = useRef<HTMLVideoElement | null>(null);
  const crew = !!enc.team; // 對手船隊：多隻敵人、不能收服
  const gh = !!enc.godhand; // 神之手之戰：撐過 20 回合
  const final = !!enc.final; // 最終決戰：統領者・潮汐默旭
  const showStory = chapterStory(run, final ? 'final' : run.zone) !== 'skip';
  const captureAllowed = !pvp && canCaptureEncounter(enc, boss);
  const reelStarted = useRef(false);
  const tossFx = useRef<RunningFx | null>(null);
  const tossLeft = useRef(0), tossTotal = useRef(0), tossDamage = useRef(0), tossAbsorbed = useRef(0);
  const [pulls, setPulls] = useState<{ id: number; names: string[] } | null>(null);
  const [rewind, setRewind] = useState(0);
  const snap = (side: SideId): Disp => {
    const m = active(bs, side);
    return { form: m.form, lv: m.lv, hp: m.hp, max: battleMaxHp(bs, side), energy: volOf(bs, side).energy, status: m.status, shield: volOf(bs, side).shield, convergenceLoss: volOf(bs, side).convergenceLoss, mutant: m.mutant, status2: m.status2, ever: burnEver(m, volOf(bs, side)), essence: essenceOf(bs, side, m), phantoms: volOf(bs, side).phantoms, mirage: volOf(bs, side).mirage, charge: volOf(bs, side).charge, ult: hasUlt(bs, side, m) ? m.ult ?? 0 : undefined };
  };
  const disp = useRef<Disp[]>([snap(0), snap(1)]); // [我方, 對手, 被召喚的霸主]
  // 最終決戰 1 對 2：被召喚的霸主在對手隊伍的哪個位置、玩家要打哪一隻
  const allySlot = useRef<number | null>(null);
  const [target, setTarget] = useState(0);
  const [zones, setZones] = useState<Partial<Record<ZoneId, { owner: SideId; turns: number }>>>(() => structuredClone(bs.zones ?? {}));
  const zonesRef = useRef(zones), verdantAt = useRef(0); // 萬物復甦的生長進度
  const auroraPulse = useRef(0);
  // 保留原本的版面與定位，演出期間只顯示生命條。
  const [hpOnly, setHpOnly] = useState(false);
  const hudClass = hpOnly ? ' hud-hp-only' : '';
  const [ultCall, setUltCall] = useState<{ id: number; name: string; who?: string; color?: string; sub?: string; compact?: boolean } | null>(null);
  const [celestial, setCelestial] = useState<'sun' | 'moon' | null>(null);
  const [cut, setCut] = useState<{ title: string; lines: string[]; tone?: string } | null>(null);
  /** 事件對應到畫面上的哪一隻 */
  const vi = (e: { side: number; slot?: number }) => (e.side === 0 ? 0 : e.slot != null && e.slot === allySlot.current ? 2 : 1);
  /** 畫面上第 v 隻的站位 */
  const readoutRow = useRef<HTMLDivElement>(null);
  const [readoutSpace, setReadoutSpace] = useState({ unit: vp.u, mine: 30, foe: 36, dock: vp.h <= 340 ? 88 : 102 });
  const solo = allySlot.current == null;
  const baseStage = battleStage(!vp.portrait && vp.h <= 340);
  // 先替腳下資訊板留出空間；直式左邊可把我方站位放低。
  const soloStage = {
    ...baseStage,
    player: vp.portrait ? { ...baseStage.player, y: 110 } : baseStage.player,
    enemy: { ...baseStage.enemy, y: Math.max(24, Math.min(baseStage.enemy.y, (vp.portrait ? H : readoutSpace.dock) - readoutSpace.foe - 6)) },
  };
  const arenaStage = solo ? soloStage : baseStage;
  const posOf = (v: number, form: string) => {
    const attached = allySlot.current == null;
    return monSlot(v === 0 ? 0 : 1, form, v === 0 || attached ? undefined : v === 2 ? 'ally' : 'back',
      attached ? soloStage : baseStage, vp.portrait, v === 0 && attached ? Math.min(soloStage.player.y - 18, readoutSpace.mine + 4) : 0);
  };
  const [, setTick] = useState(0);
  const rerender = () => setTick((x) => x + 1);
  const [second,setSecond]=useState('');
  const [mode, setMode] = useState<Mode>('busy');
  const pivotSlot = useRef(0);
  const picking = mode === 'pivot' || mode === 'switch' || mode === 'force' || mode === 'itemTarget';
  const [log, setLog] = useState<{ turn: number; text: string }[]>([]);
  const [popups, setPopups] = useState<Popup[]>([]);
  const [field, setField] = useState<{ id: FieldId; turns: number } | null>(null);
  const [itemPick, setItemPick] = useState<ItemId | null>(null);
  const [fast, setFast] = useState(readSpeed);
  const fastRef = useRef(fast); fastRef.current = fast;
  const participants = useRef(new Set<string>([active(bs, 0).uid]));
  const [hover, setHover] = useState(0);
  const [peek, setPeek] = useState<number | null>(null); // -1 是掙扎，null 才是未查看
  const [armed, setArmed] = useState(-1); // 觸控：已經點過一下、等第二下確認的選項
  const [info, setInfo] = useState<SideId | null>(null); // 查看雙方資料
  const [infoIdx, setInfoIdx] = useState<number | undefined>(undefined); // 1 對 2 時看的是對手的哪一隻
  const [allyIntent, setAllyIntent] = useState<Intent | null>(null);
  const net = useRef<{ wob: number; glow: number } | null>(null);
  const [intent, setIntent] = useState<Intent | null>(null);
  // 連線對戰：等待對手、倒數計時、確認認輸
  const [waiting, setWaiting] = useState(false);
  const [clockNow, setClockNow] = useState(Date.now());
  const [askForfeit, setAskForfeit] = useState(false);
  const askForest = armed === WILL && mode === 'main' && canPassForest(bs, 0);
  const cancelForest = () => { setArmed(-1); setPeek(null); };
  const infoFocus = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (info === null && !askForfeit && !askForest && !picking && infoFocus.current) {
      const button = infoFocus.current;
      infoFocus.current = null;
      button.focus();
    }
  }, [info, askForfeit, askForest, picking]);
  useEffect(() => { if (!pvp) return; const id = setInterval(() => setClockNow(Date.now()), 500); return () => clearInterval(id); }, []);
  const [intro, setIntro] = useState<null | 'dark' | 'card' | 'out'>(null); // 霸主登場畫面
  const attachReadouts = solo && !intro;
  const [bossDown, setBossDown] = useState(false); // 打倒霸主的勝利畫面
  const introSkip = useRef(false);
  // 收網時收起對手資訊框；收服成功跳出大字
  const [netting, setNetting] = useState(false);
  const [caughtBanner, setCaughtBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string; form: string; from: number; hp: number; max: number } | null>(null);
  const intentRef = useRef<Intent | null>(null);
  /** 輪到玩家時，先決定好對手這回合要做什麼並顯示出來 */
  const planEnemy = () => {
    if (pvp) return; // 連線對戰：看不到對手下一步
    if (bs.over || active(bs, 1).hp <= 0) { intentRef.current = null; setIntent(null); return; }
    const key = `${bs.turn}-${active(bs, 1).uid}`;
    if (intentRef.current?.key === key) return;
    const act = aiChoose(bs, 1);
    const foeM = active(bs, 1);
    const sk = act.type === 'skill' ? (act.slot === -1 ? null : skillFor(foeM, act.slot, bs)) : null;
    const it: Intent = sk
      ? { key, act, icon: sk.power > 0 ? 'attack' : sk.fx?.heal ? 'heal' : sk.fx?.status || (sk.fx?.stat && !sk.fx.stat.self) ? 'hinder' : 'buff', name: sk.name, elem: sk.elem, atk: sk.power > 0 }
      : act.type === 'switch'
        ? { key, act, icon: 'swap', name: '換人', elem: null, atk: false }
        : { key, act, icon: 'attack', name: '掙扎', elem: null, atk: true };
    if (act.type === 'skill' && act.slot === -3) it.ult = true;
    intentRef.current = it; setIntent(it);
    // 被召喚的霸主也預告下一步
    const ap = planAlly(bs), ai = bs.final?.ally;
    if (ap && ai != null) {
      const am = bs.sides[1].team[ai], ask = ap.type === 'skill' ? (ap.slot < 0 ? null : SKILLS[battleSkills(bs, am)[ap.slot] ?? '']) : null;
      setAllyIntent(ask ? { key: `${key}-ally`, act: ap, icon: ask.power > 0 ? 'attack' : ask.fx?.heal ? 'heal' : ask.fx?.status || (ask.fx?.stat && !ask.fx.stat.self) ? 'hinder' : 'buff', name: ask.name, elem: ask.elem, atk: ask.power > 0 } : { key: `${key}-ally`, act: ap, icon: 'attack', name: '掙扎', elem: null, atk: true });
    } else setAllyIntent(null);
  };

  const mkView = (side: SideId, form: string): MonView => {
    const p = posOf(side, form);
    return { form, materials: active(bs,side).materials, awake: form==='origin' && volOf(bs,side).awake, omenMarks: volOf(bs, side).omenMarks, x: p.x, y: p.y, flip: side === 1, flash: 0, shake: 0, lunge: 0, alpha: 0, scale: p.scale, aura: auraColor(form, side === 1 && boss), mutant: active(bs, side).mutant };
  };
  const anim = useRef({
    mons: [mkView(0, disp.current[0].form), mkView(1, disp.current[1].form)] as MonView[],
    /** 第三條血的日月：tone -1 全月～1 全日（cel 是目前畫面上的值，會慢慢追上 celTarget）；eclipse 是放大絕招時的日蝕 */
    cel: 0, celTarget: 0, eclipse: 0, eclipseTarget: 0,
    lungeT: [0, 0, 0], dashT: [0, 0, 0], shakeT: [0, 0, 0], recoil: [0, 0, 0], brace: [0,0,0], victory: -1, fade: [1, 1, 0] as number[], enter: [0, 0, 0] as number[],
    dashTo: [1, 0, 0] as number[], // 衝刺的目標（畫面上的第幾隻）
    traces: [] as Trace[], freezeUntil: 0, falling: [0, 0, 0], leaving: [-1, -1, -1], wardMax: [0, 0, 0],
    parts: [] as Particle[], beams: [] as Beam[],
    fx: [] as RunningFx[], // e 為目前畫格，stopAt 讓專屬大招等到該次攻擊事件再往下播。
    tossBounce: null as { target: number; start: number; duration: number } | null,
    rod: -1, // 漁夫的釣竿動畫進度（秒，-1 = 沒有在播）
    quake: 0, flash: 0, flashColor: '#ffffff',
  });
  const showPlayerCard = anim.current.fade[0] > 0;
  useLayoutEffect(() => {
    if (!attachReadouts || !readoutRow.current) return;
    const row = readoutRow.current;
    const mine = row.querySelector<HTMLElement>('.hud-0');
    const foe = row.querySelector<HTMLElement>('.hud-1');
    const dock = row.closest('.frame')?.querySelector<HTMLElement>(':scope > .dock');
    const measure = () => {
      setReadoutSpace((prev) => {
        // 攻擊時意圖列會暫時消失，保留空間避免角色跟著跳位。
        const sameScale = prev.unit === vp.u;
        const next = {
          unit: vp.u,
          mine: Math.max(sameScale ? prev.mine : 0, Math.ceil((mine?.offsetHeight ?? 0) / vp.u)),
          foe: Math.max(sameScale ? prev.foe : 0, Math.ceil((foe?.offsetHeight ?? 0) / vp.u)),
          dock: dock?.offsetHeight ? Math.floor(dock.offsetTop / vp.u) : prev.dock,
        };
        return sameScale && next.mine === prev.mine && next.foe === prev.foe && next.dock === prev.dock ? prev : next;
      });
    };
    const resize = new ResizeObserver(measure);
    for (const el of [mine, foe, dock]) if (el) resize.observe(el);
    measure();
    return () => resize.disconnect();
  }, [attachReadouts, vp.u, vp.portrait, info, picking, askForfeit, showPlayerCard]);
  // 開發用：網址加 ?field=storm 可以直接看場地特效
  const fieldRef = useRef<string | null>(import.meta.env.DEV ? new URLSearchParams(location.search).get('field') : null);

  const hurry = useRef(false); // 點訊息框：這一輪的演出加速
  const waitTime = (ms: number) => hurry.current ? ms * 0.15 : fastRef.current ? ms * 0.45 : ms;
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, waitTime(ms)));
  const say = (text: string) => setLog((l) => [...l.slice(-59), { turn: shownTurn, text }]);
  const pop = (side: number, text: string, cls: string, label?: string) => {
    const id = Math.random();
    const cinematicPoint = attackCinematic.current && side !== attackCinematic.current.from ? center(side) : undefined;
    setPopups((p) => {
      const hits = p.filter(other => other.side === side && other.text.startsWith('-'));
      const dx = text.startsWith('-') && hits.length
        ? (hits[hits.length - 1].dx > 10 ? -24 : 24)
        : (Math.random() - 0.5) * 8;
      return [...p, { id, side, text, cls, label, dx, cinematicPoint }];
    });
    setTimeout(() => setPopups((p) => p.filter((x) => x.id !== id)), cls === 'crit' || cls === 'super' ? 1300 : 1000);
  };
  const trace = (side: number, kind: Trace['kind'], elem: Trace['elem']) => {
    if (visualEffects.reduce) return;
    const m = anim.current.mons[side];
    anim.current.traces.push({
      ...center(side), kind, elem, age: 0, direction: side === 0 ? -1 : 1,
      radius: Math.max(10, spriteSize(FORMS[m.form].sprite) * m.scale * .42),
    });
  };
  const abilityOwner = useRef(1);
  const shieldBreak = (side: number, regular = false) => {
    trace(side, regular ? 'wardBurst' : 'shards', 'ice');
    sfx('shieldbreak');
    pop(side, '破盾！', 'shield-break');
  };
  /** 角色震動與場景邊緣的光色 */
  const jolt = (quake: number, flash = 0, color = '#ffffff') => { const a = anim.current; a.quake = Math.max(a.quake, quake); if (flash) { a.flash = flash; a.flashColor = color; } };

  // 配樂跟隨已播出的狀態，避免在傷害顯示之前預告倒下或轉階。
  const lowHp = disp.current.some((m, i) => m.hp > 0 && m.hp <= m.max / 4 && (i === 0 || boss));
  const pressure = (final ? shownPhase - 1 : 0) + Number(lowHp);
  useEffect(() => {
    setBattlePressure(pressure);
    return () => setBattlePressure(0);
  }, [pressure]);

  // 每一格畫面：更新動畫狀態後繪製
  const draw = (ctx: CanvasRenderingContext2D, t: number, dt: number) => {
    const a = anim.current;
    const reduce = visualEffects.reduce;
    // 技能特效與施術動作共用同一格，避免落地和震動各播各的。
    const spd = hurry.current ? 4 : fastRef.current ? 2 : 1;
    if (!reduce && performance.now() < a.freezeUntil) dt = 0;
    for (const trace of a.traces) trace.age += dt * spd / .54;
    if (a.traces.length) a.traces = a.traces.filter(trace => trace.age < 1);
    const shot = attackCinematic.current;
    const opacity = shot ? battleCinematicOpacity(shot.video) : 0;
    if (shot) {
      const rate = spd * ultimateMovieRate(shot.video.duration, shot.daybreak);
      if (Math.abs(shot.video.playbackRate - rate) > .001) shot.video.playbackRate = rate;
    }
    const charging = charge.current;
    if (charging) charging.e = Math.min(1, charging.e + dt * 1000 * spd / charging.duration);
    const stage = opacity * opacity * (3 - 2 * opacity);
    const lift = shot?.daybreak ? Math.round((vp.portrait ? 10 : 13) * stage) : 0;
    const film = shot?.daybreak ? opacity * daybreakFilmOpacity(shot.video.currentTime) : opacity;
    for (const f of a.fx) {
      const frameMs = f.frameMs ?? (ultimateFx(f.code) ? ULTIMATE_FX_FRAME_MS
        : animatedFx(f.code)?.frameMs ?? moxuFx(f.code)?.frameDurationMs ?? FX_MS);
      f.e = Math.min(f.stopAt ?? Infinity, f.e + dt * 1000 * spd / frameMs);
    }
    a.fx = a.fx.filter((f) => f.e < fxFrames(f.code));
    const bounce = a.tossBounce;
    const bounceProgress = bounce ? Math.min(1, (performance.now() - bounce.start) / bounce.duration) : 1;
    if (bounceProgress === 1) a.tossBounce = null;
    for (let side = 0; side < a.mons.length; side++) {
      const v = a.mons[side];
      const handEntry = v.form === GODHAND_COMPANION && !reduce;
      const entryRate = handEntry ? spd * 1000 / GODHAND_COMPANION_ENTRY_MS : 2.2;
      a.enter[side] = Math.min(1, a.enter[side] + dt * entryRate);
      const p = posOf(side, v.form), e = 1 - Math.pow(1 - a.enter[side], 3);
      v.x = handEntry ? p.x : p.x + (1 - e) * (side === 0 ? -90 : 90);
      if (side === 1 && intro) {
        const close = intro === 'out' ? 1 : 1.08;
        v.scale = p.scale * close;
        v.x = p.cx + (v.x - p.cx) * close;
        v.y = p.by + (p.y - p.by) * close;
      } else { v.scale = p.scale; v.y = p.y; }
      v.base = { x: p.bx, y: p.by };
      if (handEntry) v.y -= (1 - e) * 62;
      if (side === 2) v.y = p.y + (1 - e) * 40; // 被召喚的霸主從海裡升上來
      // 近戰：衝到對手面前再退回來
      a.dashT[side] = Math.max(0, a.dashT[side] - dt);
      const dashFx = a.fx.find(f => f.from === side && animatedFx(f.code)?.dash);
      const motion = dashFx && animatedFx(dashFx.code);
      if (dashFx && motion?.dash) {
        const tg = posOf(dashFx.to, a.mons[dashFx.to].form);
        const k = motion.dash(dashFx.e, !!dashFx.missed);
        const gap = Math.max(24, (p.cy - p.y + tg.cy - tg.y) / 2);
        const dx = (tg.cx - p.cx - Math.sign(tg.cx - p.cx) * gap) * k;
        v.x += dx;
        v.y += (tg.cy - p.cy) * k + (motion.dashLift?.(dashFx.e) ?? 0);
        v.base.x += dx;
        v.base.y += (tg.by - p.by) * k;
      } else if (a.dashT[side] > 0) {
        const other = a.dashTo[side], tg = posOf(other, a.mons[other]?.form ?? v.form);
        const k = Math.sin((1 - a.dashT[side] / DASH) * Math.PI);
        v.x += (tg.cx - p.cx - (side === 0 ? 28 : -28)) * k;
        v.y += (tg.cy - p.cy) * k;
      }
      if (bounce?.target === side) v.y -= Math.sin(bounceProgress * Math.PI) * (reduce ? 4 : 23);
      a.lungeT[side] = Math.max(0, a.lungeT[side] - dt);
      v.lunge = Math.sin((a.lungeT[side] / 0.25) * Math.PI) * 12 * (a.lungeT[side] > 0 ? 1 : 0);
      a.recoil[side] = Math.max(0, a.recoil[side] - dt * 12);
      v.x += Math.round(a.recoil[side]) * (side === 0 ? -1 : 1);
      if (!reduce && a.leaving[side] >= 0) {
        const progress = a.leaving[side];
        const width = spriteSize(FORMS[v.form].sprite) * v.scale;
        const lost = width * .52 * progress;
        v.scale *= 1 - .52 * progress;
        v.x += lost / 2 + (side === 0 ? -1 : 1) * progress * 27;
        v.y += lost * .7 - Math.sin(progress * Math.PI) * 6;
      }
      const sweep = a.fx.find(f => f.sweeping && f.to === side);
      const tide = sweep && ultimateFx(sweep.code);
      const swept = sweep && tide?.switchFrame !== undefined
        ? Math.max(0, Math.min(1, (sweep.e - tide.impacts[0]) / (tide.switchFrame - tide.impacts[0]))) : 0;
      v.x += (side === 0 ? -1 : 1) * swept * (reduce ? 7 : 39);
      v.y -= swept * (reduce ? 2 : 15);
      v.flash = Math.max(0, v.flash - dt);
      a.shakeT[side] = Math.max(0, a.shakeT[side] - dt);
      v.shake = a.shakeT[side] > 0 ? 1 : 0;
      v.alpha = e * a.fade[side] * (1 - swept * .83);
      const giving = a.fx.find(f => f.code === 'ps_will' && f.from === side);
      if (giving) v.alpha *= 1 - Math.min(1,giving.e/29);
      if (shot && stage > 0) {
        const caster = side === shot.from;
        if (caster) v.alpha *= 1 - film;
        if (!caster || shot.daybreak) {
          const point = caster ? { x: side === 0 ? 81 : W - 81, y: 97 }
            : side === shot.to ? shot.target : { x: W - 32, y: 61 };
          // 橫式指令框會蓋住影片下緣，留出尾鰭與震動的空間。
          const floor = vp.portrait ? H : readoutSpace.dock - 5;
          const dx = (point.x - p.bx) * stage;
          const dy = (Math.min(point.y, floor + lift) - p.by) * stage - lift;
          if (caster && shot.daybreak) {
            // 收浪時從影片中的近景縮回原本的站位。
            const size = spriteSize(FORMS[v.form].sprite);
            const zoom = Math.max(0, 78 - size * v.scale) * stage;
            v.scale += zoom / size;
            v.x -= zoom / 2; v.y -= zoom;
          }
          if (shot.daybreak && !caster) {
            const size = spriteSize(FORMS[v.form].sprite);
            const reduction = Math.max(0, size * v.scale - (side === shot.to ? 66 : 48)) * stage;
            v.scale -= reduction / size;
            v.x += reduction / 2; v.y += reduction;
          }
          v.x += dx; v.y += dy; v.base.x += dx; v.base.y += dy;
        }
      }
      v.enter = !handEntry && a.enter[side] < 1 ? a.enter[side] : undefined;
      const dd = disp.current[side]; v.low = dd.hp > 0 && dd.hp / dd.max < 0.25;
      const rival = disp.current[side === 0 ? 1 : 0];
      v.goldFlame = FORMS[dd.form].family === 'yan' && !!rival && rival.hp > 0 && (rival.status === 'burn' || rival.status2 === 'burn');
      v.phantoms = dd.hp > 0 && dd.status !== 'collapse' && dd.status2 !== 'collapse' ? dd.phantoms : 0; v.mirage = !!dd.mirage;
      v.gelStacks = FORMS[dd.form].family === 'mi' && (dd.status === 'poison' || dd.status2 === 'poison')
        ? ((side === 2 ? bs.sides[1].team[allySlot.current!] : active(bs,side === 0 ? 0 : 1))?.poisonStacks ?? 1) : 0;
    }
    if (a.victory >= 0) a.victory = Math.min(1,a.victory + dt*spd/.78);
    for (const v of a.mons) { v.ox = 0; v.oy = 0; v.castingOracle = false; v.ultimatePose = undefined; v.godHandCell = undefined; }
    if (!reduce) for (let side = 0; side < a.mons.length; side++) {
      a.brace[side] = Math.max(0,a.brace[side]-dt*spd*2.8);
      const win = side===0 ? Math.max(0,a.victory) : 0;
      const hit = a.recoil[side]/6;
      const actor = a.mons[side];
      if (!shot && actor && (hit || a.brace[side] || win>0 && win<1) && a.leaving[side]<0 && actor.enter == null) {
        actor.ultimatePose = reaction(FORMS[actor.form].category,hit,a.brace[side],win);
      }
      const drop = a.falling[side];
      if (drop <= 0) continue;
      const m = a.mons[side];
      const spirit = FORMS[m.form].elems.includes('spirit');
      m.ultimatePose = {
        advance: -Math.round(3 * drop),
        lift: spirit ? Math.round(12 * drop) : 0,
        heightScale: 1 - drop * drop * (spirit ? .14 : .48),
      };
    }
    if (charging && !reduce) {
      const caster = a.mons[charging.from], pull = Math.sin(Math.PI * charging.e);
      caster.ox = (caster.flip ? 1 : -1) * 4 * pull;
      const grounded = ['機械','礦物','海怪'].includes(FORMS[caster.form].category);
      caster.oy = grounded ? 0 : -5 * pull;
      caster.ultimatePose = {advance:0,lift:0,heightScale:1-pull*(grounded ? .1 : .04)};
    }
    let landing = 0;
    let zoom = 0;
    for (const f of a.fx) {
      const spec = ultimateFx(f.code);
      if (spec) {
        const caster = a.mons[f.from];
        if (caster) {
          const rear = (caster.base?.y ?? BATTLE.player.y) <= BATTLE.back.y;
          caster.ultimatePose = ultimatePose(spec, f.e, f.hits ?? spec.impacts.length, reduce, rear);
        }
        if (!reduce && !shot && !spec.switchFrame) {
          const progress = f.e / fxFrames(f.code);
          zoom = Math.max(zoom, .042 * Math.sin(Math.PI * progress) ** 2);
        }
        if (!reduce && spec.landingShake) landing = Math.max(landing, spec.landingShake(f.e));
        continue;
      }
      const hand = godHandCompanionPose(f.code, f.e, reduce, !!f.missed, bounce && f === tossFx.current ? bounceProgress : undefined);
      if (hand) {
        const caster = a.mons[f.from];
        caster.godHandCell = hand.cell;
        caster.ultimatePose = hand;
        continue;
      }
      if (f.code === 'oracle_tide') {
        const caster = a.mons[f.from]; caster.castingOracle = true;
        caster.oy = !reduce && f.e >= 2 && f.e < 7 ? 1 : 0;
        continue;
      }
      if (reduce) continue;
      if (f.comboCue) {
        const caster = a.mons[f.from], hit = animatedFx(f.code)?.hitFrame ?? 5;
        const arc = Math.sin(Math.min(1, f.e / Math.max(1, hit)) * Math.PI);
        const rise = f.comboCue === 'drop' ? 14 : f.comboCue === 'bolt' || f.comboCue === 'bloom' ? 6 : 2;
        caster.oy = (caster.oy ?? 0) - Math.round(arc * rise);
        if (f.comboCue === 'heat' || f.comboCue === 'charge' || f.comboCue === 'tide')
          caster.ox = (caster.ox ?? 0) + Math.round(arc * (f.from ? 4 : -4));
      }
      const custom = animatedFx(f.code);
      if (custom && f.skill && a.mons[f.from] && !a.mons[f.from].ultimatePose) {
        a.mons[f.from].ultimatePose = castingPose(custom, f.e);
      }
      const fr = Math.floor(f.e);
      for (const [sd, who] of [[f.from, 'caster'], [f.to, 'target']] as const) {
        const v = a.mons[sd]; if (!v) continue;
        const [ox, oy] = fxOffset(f.code, fr, who, v.flip);
        v.ox = (v.ox ?? 0) + ox * (f.big ? 2 : 1); v.oy = (v.oy ?? 0) + oy * (f.big ? 2 : 1);
      }
    }
    const fxLayer = (c: CanvasRenderingContext2D, which: 'back' | 'front', rects: (Rect | null)[]) => {
      if (reaper && which==='back') bloodSea(c,reduce?0:t,view.bleed,arenaStage);
      else if (which === 'back' && !shot) drawBattleWeather(c, bs, reduce ? 0 : t, rects[1]);
      if (enc.mutation && which==='back' && !shot && rects[1]) variantAura(c,enc.mutation,rects[1],reduce?0:t,a.mons[1].alpha);
      if (!shot && which === 'back' && zonesRef.current.skySea) drawSkySea(c, W, H, reduce ? 0 : t, view.bleed);
      if (!shot && which === 'front') for (const i of [0, 1] as const) {
        const r = rects[i], v = volOf(bs, i);
        if (r && a.mons[i]?.alpha && active(bs, i).form === disp.current[i]?.form)
          drawSeaMarks(c, r, active(bs, i).form, v.reborn ? 3 : v.relic ?? 0, reduce ? 0 : t, a.mons[i].alpha);
        const stored = disp.current[i]?.essence;
        if (r && stored && a.mons[i]?.alpha && !a.fx.some(f => f.from===i && f.code==='ya_3'))
          drawEssence(c,r,reduce ? 0 : t,stored.value / Math.max(1,stored.max),a.mons[i].alpha);
        if (r && v.seedTurns && !a.fx.some(f => f.code === 'ult_pusen') && a.mons[i]?.alpha && active(bs,i).form === disp.current[i]?.form)
          seedMark(c,r,reduce?0:t,a.mons[i].alpha);
      }
      if(reaper){
        const stain=stains.current.get(shownUid.current);
        if(stain&&which==='front'&&rects[0]&&a.mons[0].alpha)
          drawWounds(c,rects[0],stain.count,reduce?1:(performance.now()-stain.at)/540,a.mons[0].alpha);
      }
      const forest = zonesRef.current.sanctum;
      if (forest && which === 'back' && !shot) {
        const p = a.mons[forest.owner]?.base;
        const cast = a.fx.find(f => f.code === 'ult_vine_antler_deer');
        if (p) sanctuary(c,{x:-view.bleed,y:0,w:W+2*view.bleed,h:H},p,reduce ? 0 : t,
          cast && !reduce ? Math.max(0,Math.min(1,(cast.e-30)/12)) : 1);
      }
      const volt = zonesRef.current.resonance;
      if (volt && which === 'back' && !shot) {
        const p = a.mons[volt.owner === 0 ? 1 : 0]?.base;
        if (p) drawVoltField(c, p, reduce ? 0 : t);
      }
      const verdant = zonesRef.current.verdant;
      const sprouting = a.fx.find(f => f.code === 'ya_special' && f.e >= 8);
      const treeOwner = verdant?.owner ?? sprouting?.from;
      if (treeOwner != null && which === 'back' && !shot) {
        const p = a.mons[treeOwner]?.base;
        const growth = sprouting ? Math.max(verdantAt.current, (sprouting.e - 8) / 18) : verdantAt.current + dt;
        verdantAt.current = reduce ? 1 : Math.min(1, growth);
        if (p) drawVerdant(c, { x: -view.bleed, y: 0, w: W + 2 * view.bleed, h: H }, p, reduce ? 0 : t, verdantAt.current);
      } else if (!verdant && !sprouting) verdantAt.current = 0;
      if (zonesRef.current.starry && which === 'back' && !shot) {
        const cast = a.fx.find(f => f.code === 'ult_nether_whale');
        nightSea(c,{x:-view.bleed,y:0,w:W+2*view.bleed,h:H},reduce ? 0 : t,
          cast && !reduce ? Math.max(0,Math.min(1,(cast.e-37)/10)) : 1);
      }
      const aurora = zonesRef.current.superaurora;
      if (aurora && which === 'back' && !shot) {
        const base = a.mons[aurora.owner]?.base;
        const cast = a.fx.find(f => f.code === 'ult_aurorawhale' || f.code === 'ult_dawn_whale');
        const strength = cast ? Math.min(1, Math.max(0, (cast.e - 34) / 13)) : 1;
        auroraPulse.current = Math.max(0, auroraPulse.current - dt * spd);
        if (base && strength > 0) drawSuperAurora(c, { x: -view.bleed, y: 0, w: W+2*view.bleed, h:H },
          base, aurora.owner, reduce ? 0 : t, reduce ? 0 : auroraPulse.current, strength);
      }
      const magma = zonesRef.current.magma;
      if (magma && which === 'back' && !shot) {
        const p = a.mons[magma.owner === 0 ? 1 : 0]?.base;
        if (p) drawRift(c,p,reduce ? 0 : t,1);
      }
      if (charging && which === 'back') {
        const rect = rects[charging.from];
        if (rect) drawCharge(c, rect, charging.e, charging.color, reduce);
      }
      if (which === 'front' && !shot) {
        if (!charging && !a.fx.length) buffs.current.forEach(({sight,evade,crit,seeded,mirror,heat,seal},side) => {
          const p = a.mons[side]?.base;
          if (!p || a.fade[side] !== 1 || !(sight || evade || crit || seeded || mirror || heat || seal)) return;
          const pos = {x:p.x+(side ? 34 : -34),y:p.y-13};
          if (mirror || heat || seal) ward(c,p,side ? -1 : 1,reduce ? 0 : t,mirror,heat,seal);
          if (seeded) drawSeed(c,{x:p.x+(side ? -24 : 24),y:p.y+1},reduce ? 0 : t);
          if (sight) drawSight(c,pos,sight,reduce ? 0 : t);
          else drawBloomBuff(c,pos,evade,crit,reduce ? 0 : t);
        });
        rects.forEach((rect, side) => {
          if (!rect || a.fade[side] < 1) return;
          const charge = disp.current[side]?.charge, feet = a.mons[side].base;
          if (charge && feet) drawCharges(c, feet, charge, reduce ? 0 : t);
          if (side===1 && boss && !a.fx.length && mode==='main' && !intro) bossSignal(c,bs,rect,reduce?0:t);
          const d = disp.current[side];
          const mon = side === 2 ? bs.sides[1].team[allySlot.current!] : active(bs, side === 0 ? 0 : 1);
          const frost = mon?.form === d.form ? (mon.frostLock ? 5 : mon.chill) : 0;
          if (d.status || d.status2 || frost) {
            const body = spriteSockets(FORMS[d.form].sprite)?.body;
            drawStatusFx(c, rect, d, t, reduce, a.mons[side].alpha, body?.[1], frost);
          }
          const amount = d.summonShield?.current ?? d.shield;
          if (!amount) return;
          const max = d.summonShield?.max ?? Math.max(a.wardMax[side], amount);
          drawWard(c, rect, amount / max, side === 0 ? 1 : -1);
        });
        if (!reduce) for (const trace of a.traces) drawTrace(c, trace);
      }
      if (shot && opacity > 0) {
        if (which === 'back') {
          if (shot.daybreak && film < opacity) {
            c.save(); c.globalAlpha *= (opacity - film) * .65;
            c.fillStyle = '#0c1a33'; c.fillRect(-view.bleed, 0, W + 2 * view.bleed, H);
            c.restore();
          }
          if (film > 0) drawBattleCinematic(c, shot.video, film, shot.from === 0, W, H, view.bleed, lift);
        }
        const target = a.mons[shot.to]?.base;
        if (target && which === 'back' && !reduce) movieContact(c,target,shot.from === 0 ? 1 : -1,
          shot.kind,shot.video.currentTime-shot.impact,opacity);
        if (shot.daybreak && target) drawDaybreakSurf(c, which, target.x, target.y, shot.from === 0 ? 1 : -1, shot.video.currentTime, opacity);
      }
      if (!reduce) for (const [side, m] of a.mons.entries()) {
        if (m.form === GODHAND_COMPANION && a.fade[side] > 0 && a.enter[side] < 1 && m.base) {
          drawGodHandCompanionEntry(c, which, m.base, a.enter[side]);
        }
      }
      for (const f of a.fx) {
        const r0 = rects[f.from], r1 = rects[f.to];
        if (!r0 || !r1) continue;
        // 統領者的招式：特效放大成 1.8 倍
        const actor = (sd: number, rect: Rect, big?: boolean) => {
          const m = a.mons[sd], sp = FORMS[m.form].sprite;
          return { rect, sprite: sp, facesLeft: m.flip, logical: spriteSize(sp) / (big ? 1.8 : 1), ground: m.base };
        };
        const A = actor(f.from, r0, f.big), B = actor(f.to, r1), fr = Math.floor(f.e);
        // 統領者的日蝕特效：舞台背景鋪滿整個畫面（含左右延伸），維持比例、往下對齊
        const cinematic = ultimateFx(f.code), custom = animatedFx(f.code);
        const ar = cinematic || custom?.stage ? { x: -view.bleed, y: 0, w: W + 2 * view.bleed, h: H, reduced: reduce, essenceRatio: f.essenceRatio }
          : custom ? { ...FX_ARENA, reduced: reduce }
          : moxuFx(f.code) ? { x: -view.bleed, y: 0, w: W + 2 * view.bleed, h: H * .72 }
          : f.code.startsWith('moxu_') ? (() => { const b = view.bleed, w = W + b * 2, k = Math.max(w / 192, H / 104), aw = 192 * k, ah = 104 * k; return { x: -b - (aw - w) / 2, y: (H - ah) * 0.65, w: aw, h: ah }; })() : FX_ARENA;
        const presentation = cinematic ? { materials: a.mons[f.from]?.materials, hits: f.hits ?? cinematic.impacts.length, reduced: reduce, cue: f.cue, strikes: f.strikes, marks: f.marks, stolenShield: f.stolenShield, drained: f.drained }
          : f.hits !== undefined && ['gh_pull','mi_sap','you_3','ya_2','xin_2','hu_2'].includes(f.code) ? { hits: f.hits, reduced: reduce } : undefined;
        if (which === 'back') {
          if (!reduce || custom || !f.code.startsWith('moxu_')) drawFx(c, f.code, 'back', fr, A, B, ar, presentation, f.missed);
        } else {
          if (f.comboCue && !f.missed) drawCombo(c, f.comboCue, r0, r1, f.e, custom?.hitFrame ?? 5, reduce, A.sprite);
          const spreading=f.comboCue==='spread' && !f.missed && fr>=(custom?.hitFrame ?? 5);
          if(spreading) { c.save(); c.globalAlpha*=.52; }
          drawFx(c, f.code, 'front', fr, A, B, ar, presentation, f.missed);
          if(spreading) c.restore();
          if (!reduce) drawFx(c, f.code, 'particles', fr, A, B, ar, presentation, f.missed);
        }
      }
    };
    const fading = phaseFade.current;
    const phaseProgress = fading ? Math.min(1, (performance.now() - fading.start) / fading.duration) : 0;
    if (fading) a.mons[1].alpha *= 1 - .84 * Math.sin(phaseProgress * Math.PI) ** 4;
    // 震動、閃光慢慢消退
    const q = Math.max(a.quake, landing), fl = a.flash;
    a.quake = Math.max(0, a.quake - dt * 14); a.flash = Math.max(0, a.flash - dt * 2.2);
    a.cel += Math.max(-dt / 1.2, Math.min(dt / 1.2, a.celTarget - a.cel)); a.eclipse += Math.max(-dt * 1.5, Math.min(dt * 1.5, a.eclipseTarget - a.eclipse));
    // 每一格開頭會重設 oy，讓下潛動作與技能位移相加。
    if (boss && !pvp && !bs.final && !reduce && bs.turn % 3 === 2 && a.mons[1].form === 'nether_whale') {
      a.mons[1].oy = (a.mons[1].oy ?? 0) + 4;
    }
    if (zoom) {
      ctx.save();
      ctx.translate(-zoom * W / 2, -zoom * H / 2);
      ctx.scale(1 + zoom, 1 + zoom);
    }
    drawBattle(ctx, t, dt, a.mons, a.parts, a.beams, enc.sea?seas[enc.sea].theme:zoneOf(run).theme, { sea:enc.sea, tide: tide.name, opaqueCinematic: film === 1, stage: arenaStage, sunAndMoon: a.mons.some((m) => m?.form === MOXU_ASCENDED), celestial: { tone: a.cel, eclipse: a.eclipse }, field: fieldRef.current, quake: q, flash: fl, flashColor: a.flashColor, fxLayer });
    if (zoom) ctx.restore();
    if (!reduce && fading) {
      const bossCenter = posOf(1, a.mons[1].form);
      const focus = { x: bossCenter.cx, y: bossCenter.cy + 9 };
      const radius = 33 * (1 - Math.min(1, phaseProgress / .62));
      ctx.save();
      ctx.globalAlpha *= Math.sin(phaseProgress * Math.PI) * .85;
      ctx.fillStyle = 'rgba(19, 25, 55, .3)'; ctx.fillRect(-view.bleed, 0, W + 2 * view.bleed, H);
      for (const [side, color] of [[-1, '#ffc869'], [1, '#8cdaff']] as const) {
        const angle = phaseProgress * Math.PI * 3;
        const orb = { x: focus.x + side * Math.cos(angle) * radius, y: focus.y + side * Math.sin(angle) * radius * .55 };
        pixelArc(ctx, orb, 8 + 4 * phaseProgress, 8 + 4 * phaseProgress, side === 1 ? -Math.PI / 2 : 0, side === 1 ? Math.PI * 1.18 : Math.PI * 2, color, 2);
      }
      ctx.restore();
    }
    if (a.mons[1].form === 'godhand' && a.fade[1] > 0 && opacity === 0) { const c = posOf(1, 'godhand'); drawGodHand(ctx, t, c.cx, a.mons[1].y ?? c.y, c.scale, 0, false); }
    if (net.current) { const c = posOf(1, a.mons[1].form); const n = net.current; n.glow = Math.max(0, n.glow - dt); drawNet(ctx, c.cx, c.cy + 6, n.wob, n.glow); }
    // 1 對 2：目前選的攻擊目標腳邊有一對亮色標記
    if (allySlot.current != null && (mode === 'main' || mode === 'skills') && finalSlots(bs).length > 1) {
      const tv = target === allySlot.current ? 2 : 1, m = a.mons[tv];
      if (m) {
        const p = posOf(tv, m.form);
        for (const side of [-1, 1]) {
          const x = p.bx + side * 11;
          ctx.fillStyle = '#302442'; ctx.fillRect(x - 3, p.by, 7, 4);
          ctx.fillStyle = '#ffcf4a'; ctx.fillRect(x - 2, p.by + 1, 5, 2);
        }
      }
    }
    if (a.rod >= 0) { a.rod += dt * (hurry.current ? 3 : fastRef.current ? 1.5 : 1); drawRod(ctx, a.rod, a.mons.map((m, i) => (i === 0 || !m || a.fade[i] <= 0 ? null : posOf(i, m.form)))); if (a.rod > ROD_T) a.rod = -1; }
    if (shownPhase === 2 && moxuMovie.current) {
      const transition = moxuMovie.current;
      const fade = battleCinematicOpacity(transition, true);
      if (fade > 0) {
        if (transition.playbackRate !== spd) transition.playbackRate = spd;
        drawBattleCinematic(ctx, transition, fade, false, W, H, view.bleed);
      }
    }
  };

  useEffect(() => {
    if (!final || shownPhase === 1 || visualEffects.reduce) return;
    const movie = loadBattleCinematic(shownPhase === 2 ? 'ascension' : 'convergence');
    moxuMovie.current = movie;
    return () => {
      moxuMovie.current = null;
      unloadBattleCinematic(movie);
    };
  }, [final, shownPhase]);

  // 前兩階段共用同一段演出，變身後釋放影片。
  const ascended = shownPhase === 3;
  useEffect(() => {
    if (visualEffects.reduce || ((!final || ascended) && !hasMoxuCompanion)) return;
    const movie = loadBattleCinematic('daybreak');
    daybreakMovie.current = movie;
    return () => {
      daybreakMovie.current = null;
      unloadBattleCinematic(movie);
    };
  }, [final, ascended, hasMoxuCompanion]);

  useEffect(() => {
    if (!hasMoxuCompanion || visualEffects.reduce) return;
    const movie = loadBattleCinematic('convergence');
    companionConvergenceMovie.current = movie;
    return () => {
      companionConvergenceMovie.current = null;
      unloadBattleCinematic(movie);
    };
  }, [hasMoxuCompanion]);

  const hasGodHandCompanion = bs.sides.some(({ team }) => team.some((m) => m.form === GODHAND_COMPANION));
  const handInBattle = gh || hasGodHandCompanion;
  useEffect(() => {
    if (hasGodHandCompanion) loadGodHandCompanionArt();
  }, [hasGodHandCompanion]);
  useEffect(() => {
    if (!handInBattle || visualEffects.reduce) return;
    const movie = loadBattleCinematic('godhandPull');
    godHandMovie.current = movie;
    return () => {
      godHandMovie.current = null;
      unloadBattleCinematic(movie);
    };
  }, [handInBattle]);

  // 先把雙方隊伍會用到的技能特效圖載進來
  useEffect(() => { for (const sd of bs.sides) for (const m of sd.team) { if(m.form==='origin'){for(const id of ['origin_awake','origin_body','origin_body_awake','origin_guard','origin_guard_awake'])void loadOriginArt(id);void loadOriginArt('origin_spirit').then(()=>setOriginSpirit(originArt('origin_spirit')?.img));} for (const k of battleSkills(bs,m)) if(k)loadFx(k); } if (final || hasMoxuCompanion) {
    loadFx('moxu_daybreak');
    void ensureSprite(MOXU_ASCENDED);
    for (const id of MOXU_ASCENDED_SKILLS) loadFx(id);
  } }, []);

  // 開場
  useEffect(() => {
    (async () => {
      const ef = FORMS[enc.mon.form];
      // 霸主登場屬於戰鬥演出，玩家可在登場畫面獨立跳過。
      if (boss) await bossIntro();
      else { sfx('enter'); await wait(500); }
      if (!mounted.current) return;
      callCreature(ef);
      if (!pvp && !crew && !boss) {
        if (enc.mon.mutant) discovery('mutant');
        else if (gh || enc.oracle) discovery('hidden');
        else if (enc.rarity === 'SSR') discovery('legend');
      }
      if (pvp) { say(`${pvp.names[1]} 派出了 ${ef.name}！`); }
      else if (crew) {
        const sparring = enc.crew === FOG_FLEET && run.event?.encounter?.crew === FOG_FLEET;
        say(sparring ? '霧笛團擺好陣勢，切磋開始！' : isGhostCrew(enc.crew) ? `${enc.crew}從霧裡駛來！是別的獵手留下的隊伍。（${enc.team!.length} 隻）` : `「${enc.crew}」的船隊攔住了去路！（${enc.team!.length} 隻）`);
        await wait(500);
        say(`${enc.crew}派出了 ${ef.name}！`);
      }
      else if (boss) { for (const line of showStory ? BOSS_INTRO[enc.mon.form] ?? [] : []) { say(line); await wait(900); } say(final ? `統領者「${ef.name}」降臨了！這是最後的決戰！` : `霸主「${ef.name}」擋住了去路！`); }
      else if (gh) { say('一隻巨大的白色手，從雲裡伸了下來。'); await wait(900); say('神之手：「陪我玩 20 回合……好不好？」'); }
      else say(`野生的 ${ef.name} 出現了！`);
      if (pvp) { /* 連線對戰：不顯示稀有度提示 */ }
      else if (enc.oracle) say('龜甲上的濁潮退去。卜潮靈龜正等你出招。');
      else if (gh) { /* 神之手：沒有稀有度 */ }
      else if (final || boss) { /* 統領者、霸主：不顯示稀有度提示 */ }
      else if (enc.rarity === 'SSR') say('★ 傳說級的氣息！這可能是唯一的機會！');
      else if (enc.rarity === 'S') say('☆ 史詩級的稀有生物！');
      if (enc.mon.mutant) say('✦ 是異變個體！牠的顏色跟一般的不一樣！');
      if(enc.mutation){
        await wait(650); say(mutations[enc.mutation][1]); await wait(950);
      }
      if (enc.landing === 'perfect' || enc.landing === 'good') { await wait(500); say(`${LANDING_BONUS[enc.landing].label}！${ef.name} 受了傷${boss || crew ? '' : '，比較好捕捉'}！`); }
      if (bs.domain) { await wait(400); say(`領域效果「${DOMAINS[bs.domain].name}」：${DOMAINS[bs.domain].desc}`); await wait(900); }
      await wait(700);
      if (boss) { const a = anim.current; a.fade[0] = 1; a.enter[0] = 0; sfx('enter'); }
      if (!mounted.current) return;
      callCreature(formOf(active(bs, 0)));
      say(`上吧，${formOf(active(bs, 0)).name}！`);
      await wait(boss && active(bs, 0).form === GODHAND_COMPANION && !visualEffects.reduce ? GODHAND_COMPANION_ENTRY_MS : 500);
      setMode('main');
    })();
  }, []);

  /** 霸主登場：黑邊收進來 → 黑色剪影 → 閃光怒吼現身 → 名字字卡。點一下可以跳過 */
  async function bossIntro() {
    const a = anim.current, m = a.mons[1];
    const pause = (ms: number) => new Promise<void>((r) => { const end = Date.now() + ms; const id = setInterval(() => { if (introSkip.current || Date.now() >= end) { clearInterval(id); r(); } }, 30); });
    a.fade[0] = 0; a.enter[1] = 1; m.tint = '#05050c';
    setIntro('dark'); sfx('debuff');
    await pause(1000);
    m.tint = undefined; jolt(5, 0.55); sfx('enrage');
    const c = center(1); burst(a.parts, c.x, c.y, 'faint', null);
    setIntro('card');
    await pause(2300);
    setIntro('out');
    await pause(350);
    setIntro(null);
  }
  function center(v: number) {
    const m = anim.current.mons[v] ?? anim.current.mons[1];
    const p = posOf(v, m.form);
    if (attackCinematic.current && m.base) return { x: m.base.x, y: m.y + spriteSize(FORMS[m.form].sprite) * m.scale / 2 };
    return { x: p.cx, y: p.cy };
  }

  function effectCode(e: Extract<BEvent, { t: 'use' } | { t: 'strike' }>) {
    return anim.current.mons[vi(e)]?.form === GODHAND_COMPANION ? godHandCompanionFx(e.skill) ?? e.skill : e.skill;
  }

  async function apply(e: BEvent, cinematic = false, missed = false, drainHits?: number) {
    const a = anim.current, d = disp.current;
    switch (e.t) {
      case 'msg': say(e.text); await wait(560); break;
      case 'strike':
      case 'use': {
        const code = effectCode(e), custom = animatedFx(code);
        if (e.t === 'strike' && e.cue) {
          const target = e.side === 0 ? (e.slot != null && e.slot === allySlot.current ? 2 : 1) : 0;
          const follow = e.cue === 'bolt' && a.mons[vi(e)]?.form === 'sky_thunder_dragon';
          trace(target, follow ? 'dragonBolt' : 'critical', SKILLS[e.skill]?.elem ?? null);
          await wait(100); break;
        }
        if (e.t === 'strike' && !custom?.repeat) break;
        const from = vi(e), to = custom?.self || e.backfire ? from : e.side === 0 ? (e.slot != null && e.slot === allySlot.current ? 2 : 1) : 0;
        const moxu = from !== 0 && a.mons[from]?.form === 'tide_moxu';
        if (custom) {
          const oracle = e.skill === 'oracle_tide', ascended = MOXU_ASCENDED_SKILLS.includes(e.skill);
          const sk = SKILLS[e.skill];
          if (e.t === 'use') {
            const caster = a.mons[from];
            if (code.startsWith('og_') && caster?.materials) {
              const id = code.slice(3) + '3';
              if (caster.materials.includes(id)) (caster.pulses ??= {})[id] = performance.now();
            }
            if (oracle) say('卜潮靈龜使用了三卜鎮潮！');
            if (ascended) say(`默旭使用了「${sk.name}」！`);
            if (moxu) { jolt(3.5, 0.45, '#7fd8ff'); await wait(260); }
          }
          sfx(ascended ? 'enrage' : oracle ? 'skill:water' : sk?.anim === 'buff' ? 'buff' : sk?.anim === 'heal' ? 'item' : `skill:${sk?.elem ?? 'none'}`);
          const animation: RunningFx = { code, comboCue: e.cue, essenceRatio: e.t === 'use' ? e.essenceRatio : undefined, skill: e.skill, from, to, e: 0, missed, hits: drainHits, stopAt: custom.hitFrame };
          a.fx.push(animation);
          await waitForFxFrame(animation, custom.hitFrame);
          if (code === GODHAND_COMPANION_TOSS_FX) tossFx.current = animation;
          else animation.stopAt = undefined;
          if (ascended && !missed) jolt(3, .18, '#badffb');
          break;
        }
        const ascendedFx = moxuFx(e.skill);
        if (ascendedFx) {
          await loadFx(e.skill);
          say(`默旭使用了「${SKILLS[e.skill].name}」！`);
          sfx('enrage');
          const animation = { code: e.skill, from, to, e: 0 };
          a.fx.push(animation);
          await new Promise<void>(done => {
            const tick = () => animation.e >= ascendedFx.impactFrameIndex ? done() : requestAnimationFrame(tick);
            requestAnimationFrame(tick);
          });
          jolt(3, .18, '#badffb');
          break;
        }

        const sk = SKILLS[e.skill] ?? ultById(e.skill) ?? { anim: 'hit', elem: null };
        const c = center(to), me = center(from);
        const kind = sk.anim ?? 'hit';
        a.dashTo[from] = to;
        sfx(kind === 'buff' ? 'buff' : kind === 'heal' ? 'item' : `skill:${sk.elem ?? 'none'}`);
        // 統領者的招式：畫面先暗一下、閃光、震動、四周冒出光點
        if (moxu) { jolt(3.5, 0.45, '#7fd8ff'); sfx('enrage'); for (let k = 0; k < 3; k++) burst(a.parts, me.x + (Math.random() - 0.5) * 40, me.y + (Math.random() - 0.5) * 30, 'buff', 'water'); await wait(260); }
        if (hasFx(e.skill)) {
          // 有專屬特效的招式：播特效，角色只做衝刺／前傾的動作
          loadFx(e.skill); a.fx.push({ code: e.skill, comboCue: e.cue, from, to, e: 0, big: moxu && !e.skill.startsWith('moxu_') });
          if (moxu) setTimeout(() => jolt(4, 0.3, '#ffffff'), 420);
          const st = fxSkill(e.skill).style;
          if (st === 'dash' || (kind === 'hit' && (sk as { power?: number }).power && !RANGED_HIT.has(e.skill) && st !== 'self')) { a.dashT[from] = DASH; await wait(DASH * 900); break; }
          if (st !== 'self' && st !== 'field') a.lungeT[from] = 0.25;
          await wait(moxu ? 650 : 450); break;
        }
        if (kind === 'buff' || kind === 'heal') { burst(a.parts, me.x, me.y, kind, sk.elem); }
        else if (kind === 'hit' && (sk as { power?: number }).power && !RANGED_HIT.has(e.skill)) {
          // 近戰招式：衝過去打
          a.dashT[from] = DASH;
          setTimeout(() => burst(a.parts, c.x, c.y - 4, 'hit', sk.elem), DASH * 500);
          await wait(DASH * 700); break;
        } else {
          a.lungeT[from] = 0.25;
          if (kind === 'beam') a.beams.push({ x0: me.x, y0: me.y - 6, x1: c.x, y1: c.y - 6, life: 0.35, color: '#ffffff' });
          setTimeout(() => burst(a.parts, c.x, c.y - 4, kind === 'splash' ? 'splash' : 'hit', sk.elem), 150);
        }
        await wait(260); break;
      }
      case 'erosion': {
        const slot=vi(e);
        d[slot].max=e.max; d[slot].hp=e.hp;
        trace(slot,'hit','dark'); sfx('debuff'); rerender(); break;
      }
      case 'convergence': {
        const slot = vi(e);
        d[slot].convergenceLoss = e.loss;
        d[slot].hp = e.hp; d[slot].max = e.max;
        sfx('debuff'); rerender();
        break;
      }
      case 'omen': {
        const m = a.mons[vi(e)]; m.omenMarks = e.marks; m.omenElapsed = 0;
        break;
      }
      case 'miss': pop(vi(e), '未命中', 'miss'); break;
      case 'dodge': { const v = vi(e); sfx('dodge'); a.shakeT[v] = 0.15; a.lungeT[v] = 0.25; pop(v, '閃避！', 'miss'); await wait(200); break; }
      case 'block': { sfx('block'); pop(vi(e), '格擋', 'block'); break; }
      case 'toss': {
        tossLeft.current = e.hits; tossTotal.current = e.hits; tossDamage.current = 0; tossAbsorbed.current = 0;
        if (!e.hits && tossFx.current) { tossFx.current.stopAt = undefined; tossFx.current = null; }
        sfx('cast');
        break;
      }
      case 'pull': {
        sfx('enrage'); jolt(4, attackCinematic.current ? 0.18 : 0.4, '#ffffff'); a.shakeT[vi(e)] = 0.8;
        setPulls({ id: Math.random(), names: e.skills }); await wait(1600); setPulls(null); rerender(); break;
      }
      case 'rewind': {
        sfx('reveal'); jolt(2, 0.5, '#7ab8ff'); setShownTurn(e.turn); setRewind(Math.random()); await wait(900); setRewind(0); rerender(); break;
      }
      case 'dmg': {
        if(reaper&&e.side===0&&e.amount>0&&!e.uncredited){
          const uid=shownUid.current;
          stains.current.set(uid,{count:(stains.current.get(uid)?.count??0)+1,at:performance.now()});
        }
        const v = vi(e);
        const absorbed = Math.max(0, (d[v].shield ?? 0) - e.shield);
        if (tossLeft.current > 0 && e.elem === 'holy') {
          // 拋接逐次更新血量，最後顯示實際傷害總和。
          tossLeft.current--;
          tossDamage.current += e.amount;
          tossAbsorbed.current += absorbed;
          const duration = waitTime(140);
          a.tossBounce = { target: v, start: performance.now(), duration };
          a.fx.push({ code: 'gh_toss_impact', from: v, to: v, e: 0 });
          d[v].hp = e.hp; d[v].shield = e.shield;
          if (e.shieldBroken) shieldBreak(v, true);
          sfx('hit');
          rerender(); await new Promise<void>(done => setTimeout(done, duration));
          if (tossLeft.current === 0) {
            if (tossFx.current) { tossFx.current.stopAt = undefined; tossFx.current = null; }
            if (!tossDamage.current && tossAbsorbed.current) pop(v, `-${tossAbsorbed.current}`, 'shield-hit', '護盾');
            else pop(v, tossDamage.current ? `-${tossDamage.current}` : '0', 'big', `拋接 ×${tossTotal.current}`);
            rerender(); await wait(400);
          }
          break;
        }
        d[v].hp = e.hp; d[v].shield = e.shield;
        if (e.reflected) a.fx.push({ code: 'counterscale_rebound', from: v, to: v, e: 0 });
        if (e.shieldBroken) shieldBreak(v, true);
        const big = e.amount >= d[v].max * 0.25;
        const customHit = !e.reflected && a.fx.find(f => {
          const skill = SKILLS[f.skill ?? f.code], effect = animatedFx(f.code);
          return !f.missed && f.to === v && skill?.power > 0 && skill.elem === e.elem && effect && f.e >= effect.hitFrame;
        });
        const visibleImpact = !!attackCinematic.current && attackCinematic.current.to === v && e.amount > 0;
        a.mons[v].flash = cinematic || customHit || e.amount <= 0 ? 0 : e.crit || big ? .22 : .14;
        if (absorbed && !e.amount) a.brace[v] = 1;
        const contact = e.amount > 0 && (e.elem !== undefined || e.reflected);
        if (contact) {
          const heavy = e.crit || big;
          const hit = impactProfile(e.amount/Math.max(1,d[v].max),e.crit);
          impactSound(e.elem ?? null, heavy, e.crit, hit.force);
          if (!visualEffects.reduce) {
            a.recoil[v] = hit.distance;
            if (!cinematic && hit.force>.52) jolt(hit.force*1.8);
            if (!attackCinematic.current) trace(v, e.crit ? 'critical' : 'hit', e.elem ?? null);
            if (hit.pause && !cinematic) a.freezeUntil = performance.now() + waitTime(hit.pause);
          }
        }
        if (visibleImpact) {
          const c = center(v);
          a.shakeT[v] = 0.28;
          burst(a.parts, c.x, c.y, 'hit', e.elem ?? null);
        }
        if (e.eff >= 2 && e.elem) {
          const c = center(v);
          elemBurst(a.parts, c.x, c.y, e.elem);
        }
        if (e.crit) { sfx('crit'); jolt(1.7, .08, '#ffde7d'); }
        else if (e.eff >= 2) sfx('super');
        else if (e.eff > 0 && e.eff < 1) sfx('weak');
        else sfx('hit');
        if (!e.amount && absorbed) pop(v, `-${absorbed}`, 'shield-hit', '護盾');
        else pop(v, e.amount ? `-${e.amount}` : '0', e.crit ? 'crit' : e.eff >= 2 ? 'super' : e.eff < 1 ? 'weak' : big ? 'big' : '', e.ability ? ABILITIES[e.ability].name : e.crit ? '暴擊！' : e.eff >= 2 ? '效果絕佳' : e.eff > 0 && e.eff < 1 ? '效果不好' : undefined);
        rerender();
        if (!cinematic) {
          const basic = customHit && SKILLS[customHit.skill ?? customHit.code]?.cost === 0;
          const delay = customHit && animatedFx(customHit.code)?.repeat ? 175 : basic ? 305 : 420;
          await wait(delay + (big || e.crit ? 80 : 0));
        }
        break;
      }
      case 'heal': {
        const v = vi(e); d[v].hp = e.hp; const c = center(v);
        if (e.amount > 0) { sfx('heal'); burst(a.parts, c.x, c.y, 'heal', null); pop(v, `+${e.amount}`, 'heal', e.ability ? ABILITIES[e.ability].name : undefined); }
        if (e.ability && !e.amount) pop(v, ABILITIES[e.ability].name, 'heal');
        rerender(); if (!cinematic) await wait(300); break;
      }
      case 'crystal': {
        const slot=vi(e),p=center(slot);
        const view=a.mons[slot];
        if (view?.form === 'origin' && e.key === 'awake') {
          view.awake = true;
          sfx('super');
          if (!visualEffects.reduce) {
            view.awakening = { start: performance.now(), duration: waitTime(1500) };
            await wait(1500);
            view.awakening = undefined;
          }
        } else if (view?.materials) {
          (view.pulses ??= {})[e.key] = performance.now();
        } else {
          burst(a.parts,p.x,p.y,'hit','holy');
        }
        break;
      }
      case 'charge': {
        const v = vi(e), c = center(v); d[v].charge = e.value; rerender();
        if (e.burst) { sfx('super'); a.shakeT[v] = .3; burst(a.parts, c.x, c.y, 'hit', 'elec'); burst(a.parts, c.x, c.y - 10, 'hit', 'elec'); jolt(2, .25, '#ffe680'); pop(v, '放電！', 'crit'); if (!cinematic) await wait(250); }
        break;
      }
      case 'phantom': { const v = vi(e); if (e.value > (d[v].phantoms ?? 0)) sfx('buff'); d[v].phantoms = e.value; d[v].mirage = e.mirage; rerender(); break; }
      case 'essence': d[vi(e)].essence = { value: e.value, max: e.max }; rerender(); break;
      case 'summonShield': {
        const previous = d[1].summonShield;
        d[1].summonShield = e.amount > 0 ? { current: e.amount, max: previous?.max ?? e.amount } : undefined;
        if (e.broken) shieldBreak(1);
        else if (previous && e.amount > 0 && e.amount < previous.current) {
          pop(1, `-${previous.current - e.amount}`, 'shield-hit', '護盾');
        }
        rerender(); break;
      }
      case 'shield': {
        const v = vi(e);
        if (e.amount > d[v].shield) a.brace[v] = 1;
        a.wardMax[v] = e.amount;
        d[v].shield = e.amount;
        rerender(); break;
      }
      case 'status': {
        if (e.status) sfx('status');
        if (e.ability) {
          const owner = e.side === 1 ? 0 : abilityOwner.current;
          pop(owner, ABILITIES[e.ability].name, 'heal');
          const c = center(owner);
          burst(a.parts, c.x, c.y, 'buff', e.status === 'para' ? 'elec' : 'grass');
        }
        d[vi(e)].status = e.status;
        if (e.status === 'burn' || !e.status) d[vi(e)].ever = e.ever;
        rerender(); break;
      }
      case 'stat': { const v = vi(e); sfx(e.delta > 0 ? 'buff' : 'debuff'); const c = center(v); if (e.delta > 0) burst(a.parts, c.x, c.y, 'buff', null); else a.shakeT[v] = 0.2; pop(v, e.delta > 0 ? '▲' : '▼', e.delta > 0 ? 'heal' : 'weak'); break; }
      case 'exchange': {
        const slot = vi(e), mon = d[slot], delta = e.hp - mon.hp;
        mon.hp = e.hp;
        mon.energy = e.energy;
        if (delta) pop(slot, delta > 0 ? `+${delta}` : String(delta), delta > 0 ? 'heal' : 'big');
        rerender();
        break;
      }
      case 'energy': d[vi(e)].energy = e.value; rerender(); break;
      case 'faint': {
        const v = vi(e);
        if (final && v === 1 && a.mons[1].form === MOXU_ASCENDED) {
          const c = center(1);
          sfx('bossdown');
          for (let frame = 0; frame < 22; frame++) {
            a.fade[1] = 1 - (frame + 1) / 22;
            if (frame % 4 === 0) burst(a.parts, c.x, c.y, 'faint', frame % 8 === 0 ? 'fire' : 'ice');
            await new Promise(resolve => setTimeout(resolve, 50));
          }
          break;
        }
        if(enc.mutation==='twin' && v===1 && bs.needSwitch[1]){
          a.fade[1]=0; say('雙生分身從浪中現身！'); await wait(700); break;
        }
        if (boss && v === 1) {
          // 霸主倒下：閃爍、連續爆開、畫面劇烈震動，慢慢消失
          sfx('bossdown'); a.shakeT[1] = 1.6;
          const c = center(1);
          for (let k = 0; k < 6; k++) {
            setTimeout(() => { burst(a.parts, c.x + (Math.random() - 0.5) * 30, c.y + (Math.random() - 0.5) * 24, 'hit', 'fire'); jolt(4, k % 2 ? 0.35 : 0); a.mons[1].flash = 0.2; }, k * 180);
          }
          await new Promise((r) => setTimeout(r, 1100));
          burst(a.parts, c.x, c.y, 'faint', null); burst(a.parts, c.x, c.y, 'faint', null); jolt(6, 0.7);
          for (let i = 0; i < 20; i++) { a.fade[1] = 1 - (i + 1) / 20; await new Promise((r) => setTimeout(r, 45)); }
          break;
        }
        const form = FORMS[a.mons[v].form];
        const elem = form.elems[0] ?? null;
        const heavy = form.category === '巨獸' || form.category === '龍' || form.category === '礦物';
        sfx(v === 2 ? 'bossdown' : 'faint');
        const c = center(v);
        burst(a.parts, c.x, c.y, 'faint', elem);
        trace(v, 'fall', elem);
        if (heavy && !visualEffects.reduce) jolt(1.9);
        if (v === 2) { jolt(4, 0.4); burst(a.parts, c.x, c.y + 10, 'splash', 'water'); if (target === allySlot.current) setTarget(0); }
        for (let i = 1; i <= 10; i++) {
          a.falling[v] = i / 10;
          a.fade[v] = 1 - i / 10;
          await wait(heavy ? 48 : 36);
        }
        a.falling[v] = 0;
        rerender();
        break;
      }
      case 'switch': {
        const v = vi(e);
        if(e.side===0)shownUid.current=bs.sides[0].team[e.index].uid;
        if (e.side === 0) participants.current.add(bs.sides[0].team[e.index].uid);
        if (d[v].hp > 0 && !cinematic && !visualEffects.reduce) {
          trace(v, 'recall', FORMS[d[v].form].elems[0] ?? null);
          for (let i = 1; i <= 6; i++) {
            a.leaving[v] = i / 6;
            a.fade[v] = 1 - i / 6;
            await wait(32);
          }
          a.leaving[v] = -1;
        }
        if (!mounted.current) break;
        a.falling[v] = 0;
        a.recoil[v] = a.brace[v] = 0;
        a.wardMax[v] = 0;
        a.fade[v] = 1; a.enter[v] = 0;
        a.mons[v] = { ...a.mons[v], pulses: undefined, awakening: undefined,
          materials: bs.sides[e.side].team[e.index].materials,
          awake: e.form === 'origin' && bs.sides[e.side].vol[bs.sides[e.side].team[e.index].uid].awake,
          omenMarks: bs.sides[e.side].vol[bs.sides[e.side].team[e.index].uid].omenMarks, omenElapsed: 1, form: e.form, scale: posOf(v, e.form).scale, y: posOf(v, e.form).y, aura: auraColor(e.form), mutant: bs.sides[e.side].team[e.index].mutant };
        const m = bs.sides[e.side].team[e.index];
        d[v] = { form: e.form, lv: m.lv, hp: e.hp, max: e.max, energy: e.energy, status: e.status, shield: 0, convergenceLoss: e.convergenceLoss, mutant: m.mutant, status2: m.status2, ever: e.ever, essence: e.essence, phantoms: e.phantoms, ult: hasUlt(bs, e.side, m) ? m.ult ?? 0 : undefined };
        const handEntry = e.form === GODHAND_COMPANION && !visualEffects.reduce;
        sfx(handEntry ? 'reveal' : 'enter');
        callCreature(FORMS[e.form]);
        if (!handEntry) {
          // 落地時濺起水花
          setTimeout(() => { const c = center(v); burst(a.parts, c.x, c.y + 14, 'splash', 'water'); }, 380);
        }
        rerender(); if (!cinematic) await wait(handEntry ? GODHAND_COMPANION_ENTRY_MS : 350); break;
      }
      case 'zone': {
        const previous = zonesRef.current[e.id];
        const next = { ...zonesRef.current };
        if (e.turns > 0) {
          next[e.id] = { owner: e.owner, turns: e.turns };
          if (previous?.owner !== e.owner) { sfx('buff'); jolt(2, 0.3, ZONES_INFO[e.id].color); }
        } else delete next[e.id];
        if (e.id === 'superaurora') auroraPulse.current = e.turns > 0 ? 1 : 0;
        zonesRef.current = next;
        setZones(next);
        break;
      }
      case 'field': if (e.id && e.id !== fieldRef.current) { sfx('buff'); jolt(1, 0.2, '#ffffff'); } fieldRef.current = e.id; setField(e.id ? { id: e.id, turns: e.turns } : null); break;
      case 'trap': d[e.side === 0 ? 0 : 1].trap = e.turns; rerender(); break;
      case 'item': {
        // 用道具的結果：固定顯示 2.5 秒（不受快速、加速影響），看得清楚回了多少
        if (e.side !== 0) break;
        sfx('heal');
        const m = bs.sides[0].team[e.target], id = Math.random();
        setToast({ id, text: e.text, form: m.form, from: e.from, hp: e.hp, max: e.max });
        setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 2500);
        await wait(700); break;
      }
      case 'enrage': {
        const v = vi(e), c = center(v), m = a.mons[v];
        m.aura = '#ff3040'; m.flash = 0.6; a.shakeT[v] = 0.8; sfx('enrage'); jolt(5, 0.4, '#ff2030');
        burst(a.parts, c.x, c.y, 'buff', 'fire');
        pop(v, '狂暴！', 'crit'); await wait(700); break;
      }
      case 'phase2': {
        // 第一條血沒了：劇情字卡 → 第二條血補滿
        const m = a.mons[1], c = center(1);
        sfx('bossdown'); a.shakeT[1] = 1.2;
        for (let k = 0; k < 4; k++) setTimeout(() => { burst(a.parts, c.x + (Math.random() - 0.5) * 30, c.y + (Math.random() - 0.5) * 24, 'hit', 'water'); jolt(4, 0.3, '#7fd8ff'); m.flash = 0.2; }, k * 200);
        await new Promise((r) => setTimeout(r, 900));
        await cutscene({ title: '第二條潮', lines: ['潮汐・默旭倒下的瞬間，四周的海水全部倒捲回祂身上……', '「……不錯。那就讓你們見識，萬潮真正的力量。」'], tone: 'blue' }, 3200);
        sfx('heal'); jolt(5, 0.7, '#ffffff'); burst(a.parts, c.x, c.y, 'heal', 'water'); burst(a.parts, c.x, c.y, 'buff', 'water');
        setShownPhase(2);
        d[1].hp = e.hp; d[1].max = e.max; d[1].status = null; d[1].status2 = null; m.aura = auraColor('tide_moxu', true);
        pop(1, 'HP 全滿！', 'heal'); rerender(); await wait(700);
        break;
      }
      case 'gelLimit':
      case 'godHandHp': {
        const v = vi(e);
        d[v].hp = e.hp; d[v].max = e.max;
        rerender();
        break;
      }
      case 'moxuTransform': {
        const v = vi(e), c = center(v);
        await ensureSprite(MOXU_ASCENDED);
        say('日月升起，默旭覺醒了！');
        sfx('enrage');
        burst(a.parts, c.x - 12, c.y - 12, 'buff', 'fire');
        burst(a.parts, c.x + 12, c.y - 12, 'buff', 'ice');
        await wait(480);
        const p = posOf(v, MOXU_ASCENDED);
        d[v] = { ...d[v], form: MOXU_ASCENDED, hp: e.hp, max: e.max };
        a.mons[v] = { ...a.mons[v], form: MOXU_ASCENDED, y: p.y, scale: p.scale, aura: '#b6d5ff', flash: .45 };
        jolt(4, .3, '#f9e1a8');
        rerender();
        await wait(650);
        break;
      }
      case 'phase3': {
        await ensureSprite(MOXU_ASCENDED);
        say('第二條潮斷裂，日與月同時升起。');
        sfx('enrage');
        const movie = moxuMovie.current;
        const played = !!movie && !visualEffects.reduce && await startBattleCinematic(movie)
          && await waitForBattleTime(movie, movie.duration);
        if (!played) movie?.pause();
        const duration = Math.max(420, waitTime(1540)), reveal = duration * .57;
        if (!played) {
          phaseFade.current = { start: performance.now(), duration };
          await new Promise(resolve => setTimeout(resolve, reveal));
        }
        allySlot.current = null; a.fade[2] = 0; setTarget(0);
        fieldRef.current = null; setField(null);
        d[0].trap = 0;
        d[1] = { ...d[1], form: MOXU_ASCENDED, hp: e.hp, max: e.max, energy: e.energy, status: null, status2: null, shield: 0, summonShield: undefined, trap: 0 };
        a.mons[1] = { ...a.mons[1], form: MOXU_ASCENDED, aura: '#b6d5ff', flash: .45 };
        setShownPhase(3);
        jolt(4, .25, '#f9e1a8');
        say('日月御潮・默旭的生命翻倍，有屬性攻擊剋制所有屬性！');
        rerender();
        await new Promise(resolve => setTimeout(resolve, played ? waitTime(520) : duration - reveal));
        phaseFade.current = null;
        break;
      }
      case 'summon': {
        // 召喚霸主：劇情字卡 → 統領者退到後面 → 霸主從海裡升上來
        const f = FORMS[e.form];
        await cutscene({ title: '萬潮的召喚', lines: ['統領者舉起了手，所有海域的潮聲同時響起——', `「回應我吧，${f.name}！」`], tone: 'gold' }, 3000);
        allySlot.current = e.slot;
        const p = posOf(2, e.form);
        a.mons[2] = { form: e.form, x: p.x, y: p.y + 40, flip: true, flash: 0.5, shake: 0, lunge: 0, alpha: 0, scale: p.scale, aura: auraColor(e.form, true), mutant: false, base: { x: p.bx, y: p.by } };
        a.fade[2] = 1; a.enter[2] = 0;
        const m = bs.sides[1].team[e.slot];
        d[2] = { form: e.form, lv: e.lv, hp: e.hp, max: e.max, energy: bs.sides[1].vol[m.uid].energy, status: null, shield: 0 };
        for (const k of m.skills) loadFx(k);
        sfx('enrage'); jolt(6, 0.6, '#ffe7a0');
        burst(a.parts, p.cx, p.by, 'splash', 'water'); burst(a.parts, p.cx, p.by - 6, 'splash', 'water');
        rerender(); await wait(900);
        pop(2, '登場！', 'crit');
        break;
      }
      case 'rod': {
        // 漁夫的釣竿：漁夫跳出來、甩竿橫掃全場
        sfx('cast'); a.rod = 0; jolt(2, 0.2, '#ffe7a0');
        setTimeout(() => { sfx('splash'); jolt(5, 0.4, '#ffffff'); }, 900);
        await new Promise((r) => setTimeout(r, (ROD_T * 1000) / (hurry.current ? 3 : fastRef.current ? 1.5 : 1) - 250));
        break;
      }
      case 'status2': if (e.status) sfx('status'); d[vi(e)].status2 = e.status; if (e.status === 'burn') d[vi(e)].ever = e.ever; rerender(); break;
      case 'ultcall': {
        // 大絕招：先出現招式名稱的大字
        const compact = e.name === MOXU_ULT.name || e.name === SKILLS[MOXU_ASCENDED_ULT].name
          || e.skill === 'gh_pull' || (!!e.skill && !!ultimateFx(e.skill));
        setUltCall({ id: Math.random(), name: e.name, who: e.who, color: e.color, compact }); sfx('enrage');
        if (compact) break; // 專屬蓄力動畫和招式大字同時播放
        jolt(4, 0.5, '#0a1430');
        // 第三條血的大絕招「日月同天」：背景短暫變成日蝕
        const eclipse = !e.who && a.mons[1]?.form === MOXU_ASCENDED;
        if (eclipse) { a.eclipseTarget = 1; setTimeout(() => { anim.current.eclipseTarget = 0; }, hurry.current ? 1600 : 3600); }
        await new Promise((r) => setTimeout(r, hurry.current ? 700 : e.who ? 1500 : 2000));
        setUltCall(null); break;
      }
      case 'celestial': {
        // 統領者吸收日或月：天體化成光流飛進統領者，背景轉成全日／全月，出現大字
        const sun = e.kind === 'sun', c = center(1), from = { x: sun ? W * 0.3 : W * 0.7, y: 30 };
        sfx('enrage'); jolt(3, 0.6, sun ? '#ffd36a' : '#9fd8ff');
        for (let k = 0; k < 4; k++) a.beams.push({ x0: from.x + (k - 1.5) * 3, y0: from.y, x1: c.x, y1: c.y - 6, life: 0.6 + k * 0.1, color: sun ? '#ffe08a' : '#cfe8ff' });
        a.celTarget = sun ? 1 : -1;
        const m = a.mons[1]; if (m) { m.aura = sun ? '#ffc94a' : '#8fd8ff'; m.flash = 0.5; }
        for (let k = 0; k < 6; k++) burst(a.parts, c.x, c.y - 4, 'buff', sun ? 'fire' : 'ice');
        setUltCall({ id: Math.random(), name: sun ? '曜日臨海' : '玄月沉海', sub: sun ? '默旭吸收了太陽之力' : '默旭吸收了月亮之力', color: sun ? '#ffd36a' : '#bfe6ff' });
        setCelestial(e.kind);
        await new Promise((r) => setTimeout(r, hurry.current ? 600 : 1300));
        setUltCall(null); break;
      }
      case 'ult': {
        const v = vi(e), was = d[v].ult ?? 0;
        d[v].ult = e.value;
        if (e.value >= 100 && was < 100) {
          sfx('buff'); const c = center(v); burst(a.parts, c.x, c.y - 6, 'buff', null);
          // 對手集滿：紅色光暈＋預告，讓玩家來得及換人或補血
          if (v !== 0) { const m = a.mons[v]; m.aura = '#ff3040'; m.flash = 0.4; jolt(2, 0.25, '#ff4060'); pop(v, '大招預告！', 'crit'); if (!cinematic) await wait(450); }
        }
        if (e.value < 100 && was >= 100 && v !== 0) { const m = a.mons[v]; m.aura = auraColor(m.form, boss); }
        rerender(); break;
      }
      case 'ultwarn': {
        const m = a.mons[1]; m.aura = '#ff3040'; m.flash = 0.4; sfx('enrage'); jolt(2, 0.25, '#ff4060');
        pop(1, '大絕招預告！', 'crit'); await wait(500); break;
      }
      case 'end': break;
    }
  }

  /** 劇情字卡：畫面變暗、上下黑邊，字一行一行出現。點一下可以跳過 */
  async function cutscene(c: { title: string; lines: string[]; tone?: string }, ms: number) {
    if (!showStory) return;
    introSkip.current = false; setCut(c);
    const end = Date.now() + (hurry.current ? ms * 0.4 : ms);
    while (Date.now() < end && !introSkip.current) await new Promise((r) => setTimeout(r, 40));
    setCut(null); await new Promise((r) => setTimeout(r, 200));
  }
  async function play(evs: BEvent[]) {
    if (!pvp) lead.current = noteTurn(run, evs, lead.current);
    let current: RunningFx | undefined;
    let movie: HTMLVideoElement | undefined;
    const finish = async () => {
      if (movie) {
        await waitForBattleTime(movie, movie.duration);
        movie.pause();
        attackCinematic.current = null;
        movie = undefined;
      }
      if (!current) return;
      current.stopAt = undefined;
      await waitForFxFrame(current, fxFrames(current.code));
      current = undefined;
      setUltCall(null);
    };
    let lastStrike = -1;
    let announced = false, clashing=false;
    for (let i = 0; i < evs.length && mounted.current; i++) {
      const e = evs[i], announcement = evs[i + 1];
      if (e.t==='clash') {
        await finish();
        const ms=visualEffects.reduce ? 1350 : Math.max(900,waitTime(4400));
        clashing=true; setHpOnly(true); setDuelFx({casts:e.casts,ms}); sfx('enrage');
        await new Promise(r=>setTimeout(r,ms*.57));
        if (!mounted.current) break;
        sfx('hit');
        await new Promise(r=>setTimeout(r,ms*.43));
        setDuelFx(null); continue;
      }
      if (e.t==='clashEnd') { clashing=false; setHpOnly(false); continue; }
      if (clashing) {
        if (e.t==='use') { abilityOwner.current=e.slot!=null && e.slot===allySlot.current?2:1; continue; }
        if (e.t==='ultcall' || e.t==='ultImpact' || e.t==='ultCue' || e.t==='strike') continue;
        if (e.t==='msg') { say(e.text); continue; }
        await apply(e,true); continue;
      }
      if (e.t === 'use') {
        abilityOwner.current = e.slot != null && e.slot === allySlot.current ? 2 : 1;
      }
      if ((e.t === 'dmg' || e.t === 'heal' || e.t === 'status') && e.ability) {
        const owner = e.t === 'status' ? (e.side === 1 ? 0 : abilityOwner.current) : vi(e);
        trace(owner, 'ability', FORMS[disp.current[owner].form].elems[0] ?? null);
      }
      if (endsUltimateFx(e)) await finish();
      // 從大招字卡到最後一格都讓出畫面。部分戰鬥直接送出招事件，沒有字卡。
      if (e.t === 'ultcall') {
        announced = true;
        setHpOnly(true);
      } else if (e.t === 'use') {
        setHpOnly(announced || !!ultimateFx(e.skill) || e.skill === 'gh_pull'
          || e.skill === MOXU_ULT.id || e.skill === MOXU_ASCENDED_ULT);
        announced = false;
      } else if (endsUltimateFx(e)) {
        announced = false;
        setHpOnly(e.t === 'phoenixRebirth');
      }
      if (e.t === 'phoenixRebirth') {
        const slot = vi(e), code = 'phoenix_rebirth';
        const frame = ultimateFx(code)!.impacts[0];
        current = { code, from: slot, to: slot, e: 0, stopAt: frame, hits: 1, frameMs: 50 };
        anim.current.fx.push(current);
        await waitForFxFrame(current, frame);
        sfx('heal');
        continue;
      }
      if (e.t === 'use') {
        const daybreak = e.skill === MOXU_ULT.id, handPull = e.skill === 'gh_pull';
        let stolenCount = 0;
        if (handPull) {
          for (let j = i + 1; j < evs.length && !endsUltimateFx(evs[j]); j++) {
            const next = evs[j];
            if (next.t === 'pull') { stolenCount = next.skills.length; break; }
          }
        }
        const clip = e.backfire ? null : handPull ? (stolenCount === 2 ? godHandMovie.current : null)
          : daybreak ? daybreakMovie.current : e.skill === MOXU_ASCENDED_ULT ? (final && e.side === 1 ? moxuMovie.current : companionConvergenceMovie.current) : null;
        if (clip && !visualEffects.reduce && await startBattleCinematic(clip)) {
          const from = vi(e);
          const to = e.side === 0 ? (e.slot != null && e.slot === allySlot.current ? 2 : 1) : 0;
          const impact = handPull ? GODHAND_PULL_IMPACT_SECONDS : daybreak ? MOXU_DAYBREAK_IMPACT_SECONDS : MOXU_IMPACT_SECONDS;
          const kind = handPull ? 'godhandPull' : daybreak ? 'daybreak' : 'convergence';
          const contact = BATTLE_CINEMATIC_TARGET[kind];
          attackCinematic.current = { video: clip, from, to, daybreak, kind, impact, target: { x: e.side === 0 ? W - contact.x : contact.x, y: contact.y } };
          if (daybreak) {
            say('潮汐・默旭 使出了大絕招——「五海歸一・默海破曉」！');
            sfx('skill:water');
          } else if (!handPull) say(`默旭使用了「${SKILLS[e.skill].name}」！`);
          if (await waitForBattleTime(clip, impact)) {
            movie = clip;
            setUltCall(null);
            sfx('crit');
            continue;
          }
          clip.pause();
          attackCinematic.current = null;
        }
        const spec = ultimateFx(e.skill);
        const fallback = handPull || daybreak || e.skill === MOXU_ASCENDED_ULT;
        if (spec || fallback) {
          const leadIn = { code: e.skill, from: vi(e), to: vi(e), e: 0,
            color: ultById(e.skill)?.color ?? '#ffe49a',
            duration: fallback ? FALLBACK_CHARGE_MS : ULTIMATE_CHARGE_MS };
          charge.current = leadIn;
          await waitForFxFrame(leadIn, 1);
          charge.current = null;
          if (!mounted.current) return;
        }
        if (fallback) {
          const from = vi(e), to = e.backfire ? from : e.side === 0 ? (e.slot != null && e.slot === allySlot.current ? 2 : 1) : 0;
          // 默海破曉的 24 格備用動畫在第 17 格命中。
          const hitFrame = daybreak ? 16 : animatedFx(e.skill)!.hitFrame;
          current = { code:e.skill, from, to, e:0, stopAt:hitFrame, hits:stolenCount, frameMs:FALLBACK_FRAME_MS };
          anim.current.fx.push(current);
          if (daybreak) {
            say('潮汐・默旭 使出了大絕招——「五海歸一・默海破曉」！');
            anim.current.mons[from].aura = auraColor('tide_moxu', true);
            await waitForFxFrame(current, 8);
            sfx('skill:water');
          } else {
            if (!handPull) say(`默旭使用了「${SKILLS[e.skill].name}」！`);
            sfx('enrage');
          }
          await waitForFxFrame(current, hitFrame);
          if (daybreak) { sfx('crit'); jolt(8, .8, '#fff3c0'); }
          else if (!handPull) jolt(3, .18, '#badffb');
          current.stopAt = undefined;
          setUltCall(null);
          continue;
        }
        if (spec) {
          const from = vi(e), to = e.backfire ? from : e.side === 0 ? (e.slot != null && e.slot === allySlot.current ? 2 : 1) : 0;
          let hits = 0, cue = false, sweeping = false, stolenShield = false, drained = false;
          let strikes: (UltStrike | undefined)[] | undefined, marks: readonly number[] | undefined;
          for (let j = i + 1; j < evs.length && !endsUltimateFx(evs[j]); j++) {
            const next = evs[j];
            if (next.t === 'heal' && next.side === e.side && next.amount > 0) drained = true;
            if (spec.cueFrame !== undefined && next.t === 'ultCue' && next.skill === e.skill && next.side === e.side) {
              cue = true;
              marks = next.marks;
              stolenShield = !!next.stolenShield;
            }
            if (next.t === 'ultImpact' && next.skill === e.skill && next.side === e.side) {
              hits++;
              if (next.elem) (strikes ??= [])[next.hit] = { elem: next.elem, boosted: next.boosted };
            }
            if (spec.switchFrame !== undefined && next.t === 'switch' && vi(next) === to) sweeping = true;
          }
          current = { code: e.skill, from, to, e: 0, stopAt: spec.impacts[0], hits, cue, sweeping, strikes, marks, stolenShield, drained };
          anim.current.fx.push(current);
          if (!hits) {
            const frame = Math.min(spec.impacts[0], cue ? spec.cueFrame ?? Infinity : Infinity);
            current.stopAt = frame;
            await waitForFxFrame(current, frame);
            setUltCall(null);
          }
          continue;
        }
      }
      if (e.t === 'ultImpact' || e.t === 'ultCue') {
        const spec = ultimateFx(e.skill);
        const frame = e.t === 'ultImpact' ? spec?.impacts[e.hit] : spec?.cueFrame;
        if (current?.code === e.skill && frame !== undefined) {
          current.stopAt = frame;
          await waitForFxFrame(current, frame);
          if (e.t === 'ultImpact') {
            setUltCall(null);
            // 命中停格：畫面停在命中那一格一下，再震動
            if (!hurry.current && !visualEffects.reduce) { jolt(3.5, .12); await wait(ULTIMATE_HIT_PAUSE_MS); }
          }
        }
        continue;
      }
      if (current && e.t === 'switch' && vi(e) === current.to) {
        const frame = ultimateFx(current.code)?.switchFrame;
        if (frame !== undefined) {
          current.stopAt = frame;
          await waitForFxFrame(current, frame);
          current.sweeping = false;
        }
      }
      if (e.t === 'msg') {
        const before = evs[i - 1];
        const cleanseAndHeal = (before?.t === 'status' || before?.t === 'status2') && before.status === null
          && announcement?.t === 'heal' && before.side === announcement.side;
        if (current || movie || i < lastStrike || cleanseAndHeal) {
          say(e.text);
          continue;
        }
      }
      const custom = e.t === 'use' || e.t === 'strike' ? animatedFx(effectCode(e)) : undefined;
      if (custom && (e.t === 'use' || e.t === 'strike' && custom.repeat)) {
        // 出招與連擊文字入紀錄，格擋和傷害跟著碰撞畫格。
        if (e.t === 'use' && e.skill !== 'oracle_tide' && !MOXU_ASCENDED_SKILLS.includes(e.skill) && announcement?.t === 'msg') {
          say(announcement.text);
          i++;
        }
        if (e.t === 'use' && custom.repeat) {
          for (let j = i + 1; j < evs.length && !endsUltimateFx(evs[j]); j++) {
            const next = evs[j];
            if (next.t === 'strike' && next.skill === e.skill && next.side === e.side) lastStrike = j;
          }
        }
        let contact = i + 1;
        while (evs[contact]?.t === 'msg' || evs[contact]?.t === 'block') contact++;
        const result = evs[contact]?.t;
        // 只依本次出招的實際吸取結果播放回流，避免把回合末回血誤認為吸血。
        const drainHits = e.t === 'use' ? Number(!!e.transferred) : undefined;
        await apply(e, false, result === 'miss' || result === 'dodge', drainHits);
        while (i + 1 < contact) {
          const notice = evs[++i];
          if (notice.t === 'msg') say(notice.text);
          else await apply(notice);
        }
        continue;
      }
      await apply(e, !!(current || movie));
    }
    await finish();
    buffs.current = readBuffs();
    setUltCall(null);
    setHpOnly(false);
  }

  /** 把伺服器傳來的戰況套到目前這份（保持同一個物件，畫面上的參照才不會失效） */
  function syncState(st: BattleState) { for (const k of Object.keys(bs)) delete (bs as unknown as Record<string, unknown>)[k]; Object.assign(bs, st); }
  async function applyRemote(u: PvpUpdate) { syncState(u.state); await play(u.events); }
  async function afterTurn() {
    if (!mounted.current) return;
    if (bs.over) return finish();
    setShownTurn(bs.turn);
    if (pvp) {
      if (bs.needSwitch[0]) { say('要派誰上場？'); setMode('force'); return; }
      if (bs.needSwitch[1]) { say(`等待 ${pvp.names[1]} 派出下一隻……`); setWaiting(true); const u = await pvp.next(); setWaiting(false); await applyRemote(u); return afterTurn(); }
      setMode('main'); return;
    }
    if (bs.needSwitch[1]) { await play(forcedSwitch(bs, 1, aiForcedSwitch(bs, 1))); }
    if (bs.needSwitch[0]) { say('要派誰上場？'); setMode('force'); return; }
    setMode('main');
  }

  /** 用掉捕捉餌、道具、生命石後馬上存檔，重新整理不會退回（隊伍回到開戰前的狀態，對手不變） */
  function saveSpent() {
    const snap = resumeRef.current;
    if (pvp || !snap || !run.event?.encounter) return;
    const copy: RunState = { ...run, party: snap.party, rng: snap.rng };
    saveRun(copy);
    run.playMs = copy.playMs;
  }

  function restoreAdventureBattle() {
    expireCollapse(bs,[],true);
    clearConvergence(bs, 0);
    restoreMoxuCompanion(bs);
    clearGodHandEffects(bs);
  }

  async function finish(caught = false) {
    const over = bs.over;
    if (over?.winner===0 && !caught && !over.fled) anim.current.victory=0;
    if (pvp) {
      const outcome = over?.winner == null ? 'draw' : over.winner === 0 ? 'win' : 'lose';
      if (outcome !== 'draw') sfx(outcome);
      say(outcome === 'draw' ? '平手！' : outcome === 'win' ? '你贏了！' : '你輸了……');
      await wait(1400);
      onEnd({ outcome, enemy: active(bs, 1), participants: [...participants.current] });
      return;
    }
    const outcome: BattleResult['outcome'] = caught ? 'caught' : over?.fled ? 'fled' : over?.winner === 0 ? 'win' : 'lose';
    if (outcome === 'win' && boss && showStory) {
      // 霸主討伐：勝利字卡（點一下可以跳過）
      introSkip.current = false;
      sfx('fanfare'); setBossDown(true); say(final ? '日月御潮的默旭被擊敗了！' : `霸主「${FORMS[enc.mon.form].name}」被擊敗了！`);
      const end = Date.now() + 3400;
      while (Date.now() < end && !introSkip.current) await new Promise((r) => setTimeout(r, 40));
      restoreAdventureBattle();
      onEnd({ outcome, enemy: enc.mon, participants: [...participants.current] });
      return;
    }
    if (outcome === 'win') { sfx('win'); say('戰鬥勝利！'); }
    if (outcome === 'caught') sfx('catch');
    if (outcome === 'lose') {
      sfx('lose'); say('你的隊伍全部倒下了……');
      if ((run.lifeStones ?? 0) > 0) { await wait(500); say(`要使用生命石讓全隊復活嗎？（剩 ${run.lifeStones} 顆）`); setMode('lifestone'); return; }
    }
    await wait(1100);
    restoreAdventureBattle();
    onEnd({ outcome, finisher:active(bs,0).uid, enemy: caught || crew ? active(bs, 1) : enc.mon, participants: [...participants.current], team: enc.team });
  }

  async function useLifeStone() {
    setMode('busy');
    run.lifeStones = (run.lifeStones ?? 0) - 1;
    saveSpent();
    lifeStoneRevive(bs, 0);
    setShownTurn(bs.turn);
    const a = anim.current, c = center(0);
    a.fade[0] = 1; a.enter[0] = 0;
    disp.current[0] = snap(0);
    burst(a.parts, c.x, c.y, 'heal', null);
    say('生命石發出耀眼的光芒……全隊復活了！');
    rerender();
    await wait(900);
    say(boss || reaper ? '再戰一次吧！' : '要繼續戰鬥，還是剪線逃跑？');
    setMode('main');
  }
  const giveUp = async () => { setMode('busy'); await wait(300); restoreAdventureBattle(); onEnd({ outcome: 'lose', enemy: enc.mon, participants: [...participants.current] }); };

  const inspectSkill = (slot: number) => {
    setArmed(-1);
    setPeek(slot);
  };
  /** 觸控：第一下選取並顯示說明，第二下才執行；有滑鼠時直接執行 */
  const confirmTap = (i: number, act: () => void) => {
    if (TOUCH && armed !== i) { setHover(i); setPeek(i); setArmed(i); return; }
    setArmed(-1); act();
  };
  useEffect(() => { setArmed(-1); setPeek(null); if (mode === 'main') { hurry.current = false; planEnemy(); } }, [mode]);
  // 連線對戰：選招時如果時間到，伺服器會自動出招並送來結果
  useEffect(() => {
    if (!pvp) return;
    if (mode === 'main' || mode === 'force' || mode === 'switch' || mode === 'pivot' || mode === 'skills' || mode === 'items' || mode === 'itemTarget') {
      pvp.onPush((u) => { void (async () => { setMode('busy'); say('時間到！自動出招。'); await applyRemote(u); await afterTurn(); })(); });
    } else pvp.onPush(null);
    return () => pvp.onPush(null);
  }, [mode]);

  async function submit(a: Action) {
    if (volOf(bs, 0).stopTurn === bs.turn) a = { type: 'skill', slot: 0 };
    if (a.type === 'skill' && a.replacement === undefined && a.slot >= 0 &&
        skillFor(active(bs, 0), a.slot, bs).fx?.pivot && pivotIndex(bs, 0) >= 0 &&
        volOf(bs, 0).stopTurn !== bs.turn) {
      pivotSlot.current = a.slot;
      if (document.activeElement instanceof HTMLElement) infoFocus.current = document.activeElement;
      setMode('pivot');
      return;
    }
    setMode('busy');
    if (pvp) {
      // 道具數量由回合結算訊息同步。未配置普攻時送出通用技能指令，由裁判指定普攻。
      const forced = godHandBasicAction(bs, 0);
      if (forced) a = { type: 'skill', slot: Math.max(-1, forced.slot) };
      setWaiting(true); say('等待對手選擇……');
      const u = await pvp.act(a); setWaiting(false);
      await applyRemote(u); await afterTurn(); return;
    }
    if (a.type === 'skill' && duo) a = { ...a, target: finalSlots(bs).includes(target) ? target : 0 };
    if (a.type === 'item') { run.items[a.item]--; saveSpent(); }
    const it = intentRef.current, key = `${bs.turn}-${active(bs, 1).uid}`;
    const foeAct = it && it.key === key && (it.act.type !== 'skill' || canAfford(bs, 1, it.act.slot)) ? it.act : aiChoose(bs, 1);
    intentRef.current = null; setIntent(null);
    const evs = resolveTurn(bs, [a, foeAct]);
    if(!pvp)detectFusion(run);
    await play(evs);
    await afterTurn();
  }

  async function onReel(ok: boolean, quality: number) {
    if (!captureAllowed || !reelStarted.current) return;
    reelStarted.current = false;
    setMode('busy');
    const name = FORMS[enc.mon.form].name;
    if (!ok) {
      say(`線斷了！${name} 掙脫魚線，趁機發動攻擊！`);
      await wait(400);
      await submit({ type: 'pass' });
      return;
    }
    // 收線成功 → 被網住，晃動三次
    const chanceAll = Math.min(0.97, catchChance(foe, quality, boon(run, 'shake') + (run.dailyRule?.id === 'harvest' ? 2 : 0)) * (1 + LANDING_BONUS[enc.landing ?? 'miss'].catch) * (boon(run, 'x_tranq') && foe.hp < maxHp(foe) / 3 ? 1.3 : 1));
    const shakes = rollShakes(bs.rng, chanceAll);
    const a = anim.current, c = center(1);
    for (let i = 0; i < 10; i++) { a.fade[1] = 1 - (i + 1) / 10; await wait(30); }
    net.current = { wob: 0, glow: 0 }; setNetting(true);
    sfx('splash'); say(`收線成功！${name} 被網住了……`);
    await wait(700);
    for (let i = 0; i < shakes.length; i++) {
      sfx('shake');
      for (const w of [-1, 1, -0.6, 0.6, 0]) { net.current.wob = w; await wait(110); }
      if (!shakes[i]) break;
      say(['晃動了一下……', '又晃了一下……', '再一下……！'][i]);
      await wait(520);
    }
    if (shakes.length === 3 && shakes[2]) {
      net.current.glow = 1; burst(a.parts, c.x, c.y + 6, 'buff', null);
      say(`★ 收服了 ${name}！`); setCaughtBanner(name);
      await wait(1300);
      net.current = null; setCaughtBanner(null); setNetting(false);
      await finish(true);
    } else {
      net.current = null; setNetting(false); burst(a.parts, c.x, c.y + 6, 'splash', 'water');
      a.fade[1] = 1;
      sfx('escape'); say(`可惡！${name} 掙脫了網子！`);
      await wait(500);
      await submit({ type: 'pass' });
    }
  }

  async function chooseSwitch(i: number) {
    if (mode !== 'force' && (volOf(bs, 0).bindUntil ?? 0) >= bs.turn) return;
    if (mode === 'force') {
      setMode('busy');
      if (pvp) { setWaiting(true); const u = await pvp.force(i); setWaiting(false); await applyRemote(u); await afterTurn(); return; }
      await play(forcedSwitch(bs, 0, i));
      setMode('main');
    } else if (mode === 'pivot') {
      submit({ type: 'skill', slot: pivotSlot.current, replacement: i });
    } else submit({ type: 'switch', to: i });
  }

  // 鍵盤快捷鍵
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (askForest || askForfeit || info !== null || e.defaultPrevented || e.repeat || (e.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable=true]')) return;
      const n = parseInt(e.key, 10);
      if (mode === 'main' && forcedBasic) {
        if (n === 1) submit(forcedBasic);
        return;
      }
      if (mode === 'main' && n >= 1 && n <= 4) { const m = active(bs, 0); const slot=page+n-1; if (battleSkills(bs, m)[slot] && canAfford(bs, 0, slot)) submit({ type: 'skill', slot }); }
      else if (mode === 'main' && n >= 5 && n <= 8 && !pvp) [() => captureAllowed && run.catchBait > 0 && startReel(), () => !loveLock && setMode('switch'), () => !loveLock && setMode('items'), () => !boss && !gh && !reaper && submit({ type: 'run' })][n - 5]();
      else if (mode === 'main' && (e.key === 'u' || e.key === 'U') && myUltReady) fireUlt();
      else if (e.key === 'Escape' && ['skills', 'switch', 'pivot', 'items', 'itemTarget'].includes(mode)) { e.preventDefault(); setMode('main'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const me = active(bs, 0), foe = active(bs, 1), [dp, de] = disp.current;
  const duo = !!bs.final && finalSlots(bs).length > 1; // 1 對 2：可以選攻擊目標
  const pickTarget = (i: number) => { sfx('select'); setTarget(i); };
  const openInfo = (side: SideId, idx?: number) => {
    if (document.activeElement instanceof HTMLElement) infoFocus.current = document.activeElement;
    setInfoIdx(idx);
    setInfo(side);
  };
  const compactFinale = final && vp.portrait && vp.w <= 360;
  let finalNote: string | undefined;
  if (bs.final) {
    const until = bs.final.ultIn;
    finalNote = compactFinale && !duo
      ? until <= 0 ? `第 ${shownPhase}/3 階・下回合放大招` : `第 ${shownPhase}/3 階・大招剩 ${until} 回合`
      : `第 ${shownPhase}/3 條血・大絕招${until <= 0 ? '：下回合！' : ` ${until} 回合後`}`;
  }
  const forcedBasic = pvp ? godHandBasicAction(bs, 0) : undefined;
  const mySkills = battleSkills(bs, me);
  const page=me.form==='origin' && second===me.uid ? 4:0;
  const visibleSkills=me.form==='origin'?mySkills.map((id,i)=>i>=page&&i<page+4?id:null):mySkills;
  const meAffordAny = mySkills.some((_, i) => canAfford(bs, 0, i));
  const myUlt = hasUlt(bs, 0) ? ultOf(me.form) : undefined, myUltReady = !!myUlt && ultReady(bs, 0) && !loveLockNow(bs) && !forcedBasic;
  const fireUlt = () => submit({ type: 'skill', slot: -3 });
  const transformReady = mode === 'main' && myUltReady && canAfford(bs, 0, MOXU_TRANSFORM_SLOT);
  const transformButton = transformReady && (
    <InspectButton inspect={() => inspectSkill(MOXU_TRANSFORM_SLOT)} class={`ult-btn ${TOUCH && armed === MOXU_TRANSFORM_SLOT ? 'armed' : ''}`} title={MOXU_TRANSFORM_DESC}
      onClick={() => confirmTap(MOXU_TRANSFORM_SLOT, () => submit({ type: 'skill', slot: MOXU_TRANSFORM_SLOT }))}>
      {TOUCH && armed === MOXU_TRANSFORM_SLOT ? '再點一次覺醒' : MOXU_TRANSFORM_NAME}
    </InspectButton>
  );
  const blocked = myUlt && (me.ult ?? 0) >= ULT_GAUGE.max && !forcedBasic && !loveLockNow(bs) ? gelUltBlock(bs,0) : null;
  const ultUi = mode === 'main' && (myUltReady || blocked) && myUlt ? { name: myUlt.name, armed: TOUCH && armed === -3, waste: ultWaste(bs, 0), fire: () => confirmTap(-3, fireUlt) } : null;
  const loveLock = loveLockNow(bs) || !!forcedBasic; // 無法忽視的愛：只能攻擊
  const toggleFast = () => { const v = !fast; setFast(v); try { localStorage.setItem(SPEED_KEY, v ? 'fast' : 'normal'); } catch { /* 略過 */ } };

  const targetRow = duo && (
    <div class="target-row" role="radiogroup" aria-label="攻擊目標">
      <span class="small dim">攻擊目標</span>
      {finalSlots(bs).map(i => (
        <button key={i} class={`chip-btn ${target === i ? 'hot' : ''}`} role="radio"
          aria-checked={target === i} onClick={() => pickTarget(i)}>
          {FORMS[bs.sides[1].team[i].form].name}
        </button>
      ))}
    </div>
  );
  const reelSeed = useRef<number>();
  const reel = <Reel tutorial={!run.daily} seed={reelSeed.current} rarity={FORMS[foe.form].rarity} hpRatio={foe.hp / maxHp(foe)} hasStatus={!!foe.status} name={FORMS[foe.form].name} zoneBonus={boon(run, 'reelzone') * 0.15 + (run.perks?.reel ?? 0) - (boon(run, 'c_rush') ? 0.25 : 0)} onDone={onReel} />;
  const startReel = () => {
    if (!captureAllowed || mode !== 'main' || reelStarted.current || run.catchBait <= 0) return;
    reelStarted.current = true;
    reelSeed.current = run.daily ? (next(bs.rng) * 2 ** 32) >>> 0 : undefined;
    sfx('cast'); run.catchBait--; saveSpent(); setMode('reel');
  };
  const hs = (mode === 'main' || mode === 'skills') && peek !== null && peek !== MOXU_TRANSFORM_SLOT
    ? skillFor(me, peek, bs) : null;
  const seal=volOf(bs,0).sealed;
  const volleyCooling = (volOf(bs,0).volleyReady ?? 0) > bs.turn;
  const unavailable = hs?.id==='og_create' && (volOf(bs,0).createReady??0)>bs.turn?'冷卻中':hs?.id==='og_eat' && (volOf(bs,0).devours??0)>=3?'次數用完':hs?.id === 'bing_volley' && volleyCooling ? '冷卻中' : hs && peek !== null && peek >= 0 && !canAfford(bs, 0, peek)
    ? (seal?.slot===peek && seal.until>=bs.turn ? '技能封鎖' : hs.id === 'yan_2' && volOf(bs, 0).energy >= hs.cost ? '對手需灼傷' : volOf(bs, 0).energy < hs.cost ? '能量不足' : '暫時無法使用') : null;
  const previewFoe = duo ? bs.sides[1].team[target] ?? foe : foe;
  const chain = volOf(bs, 0).chain;
  const chainLabel = passivesOff(bs,me) ? [] : progress(me.form, chain);
  const planted=(bs.sides[1].vol[previewFoe.uid]?.plantedUntil ?? -1)>=bs.turn;
  const wet = (bs.sides[1].vol[previewFoe.uid]?.wetUntil ?? 0) >= bs.turn;
  const combo = hs && peek !== null && peek >= 0 ? previewCombo(bs, 0, hs, previewFoe) : undefined;
  const hint = combo?.reaction ? combo.react : (hs?.id === 'bubble' || hs?.id === 'waterpulse' || hs?.id === 'tidewave' ? undefined : combo?.react) ?? (combo?.reward ? rewards[combo.reward] :
    hs?.id === 'watergun' ? '潮濕可接電招、冰招、泡沫或水之波動' :
    hs?.id === 'harden' && me.form === 'oracle' ? '硬化先制，本回合預判反擊' : '');
  const previewPower = hs ? Math.round(effPower(bs, 0, 1, hs, previewFoe)) : 0;
  const previewEffect = hs ? battleEffectiveness(me.form, hs.elem, formOf(previewFoe).elems) : 1;
  const hi = mode === 'items' ? (Object.keys(ITEMS) as ItemId[])[hover] : null;


  const pickingTitle = mode === 'pivot' ? t('選擇接替的夥伴') : mode === 'force' ? '要派誰上場？' : mode === 'itemTarget' ? `對誰使用 ${ITEMS[itemPick!].name}？` : '換人';
  const infoTitle = info === 0 ? '我方資料' : boss ? '霸主資料' : '對手資料';
  const readoutStyle = (side: SideId, form: string) => {
    if (!attachReadouts) return undefined;
    const at = posOf(side, form);
    return { '--hud-anchor-x': String(at.cx), '--hud-anchor-edge': String(side === 0 ? H - at.headTop + 4 : at.by + 4) };
  };
  const seaNote = (side: SideId) => {
    const v = volOf(bs, side);
    if (v.seedTurns) return t(`源種錯亂 ${v.seedTurns}・禁療`);
    if (v.growing) return t(`永續演算 ${v.growing}`);
    if (v.forest) return t('生命傳承');
    if(v.nausea)return v.stopTurn===bs.turn?'噁心・無法行動':'噁心';
    if(v.soulScale)return v.stopTurn===bs.turn?'失魂・無法行動':'失魂';
    if (v.stopTurn === bs.turn) return '時間停滯';
    if (v.mutedTurn === bs.turn) return '靜默領域';
    if ((v.bindUntil ?? 0) >= bs.turn) return '亡魂纏繞';
    if (side === 1 && pvp?.forecast?.turn === bs.turn) return t(pvp.forecast.name);
    const current = active(bs, side);
    if (!passivesOff(bs,current)) {
      if(current.form==='origin')return '✦ '+Object.keys(v.marks??{}).length+'/8';
      if (current.form === 'dawn_whale') return t(`雲氣 ${v.relic ?? 0}/3`);
      if (current.form === 'verdigris_bell') return t(`鐘鳴 ${v.relic ?? 0}/5`);
      if (current.form === 'red_pupil') return t(`凝視 ${v.relic ?? 0}/3`);
    }
    return undefined;
  };
  const enemyCards = (<>
        <HudBox cls={`${hudClass}${compactFinale && !duo ? ' hud-final-narrow' : ''}${netting ? ' hud-netting' : ''}`} style={readoutStyle(1, de.form)} onOpen={() => (duo && target !== 0 ? pickTarget(0) : openInfo(1, duo ? 0 : undefined))} sel={duo && target === 0} note={seaNote(1) ?? (enc.mutation ? mutations[enc.mutation][0] : finalNote)} side={1} d={de} rarity={crew ? undefined : FORMS[de.form].rarity} boss={boss} intent={mode === 'main' || mode === 'skills' ? intent : null} warn={!!intent?.atk && battleEffectiveness(de.form, intent.elem, formOf(active(bs, 0)).elems) >= 2} crewLeft={crew ? bs.sides[1].team.filter((m) => m.hp > 0).length : 0} charged={volOf(bs, 1).charged} locked={volOf(bs, 1).lockOn || volOf(bs, 1).glideAim} chill={active(bs, 1).frostLock ? 5 : active(bs, 1).chill} poisonStacks={active(bs, 1).poisonStacks} parasite={volOf(bs, 1).parasite} turns={active(bs, 1).statusTurns} turns2={active(bs, 1).status2Turns} />
        {allySlot.current != null && disp.current[2] && anim.current.fade[2] > 0 && <HudBox cls={`hud-ally${hudClass}`} onOpen={() => (duo && target !== allySlot.current ? pickTarget(allySlot.current!) : openInfo(1, allySlot.current!))} sel={duo && target === allySlot.current} side={1} d={disp.current[2]} chill={bs.sides[1].team[allySlot.current]?.frostLock ? 5 : bs.sides[1].team[allySlot.current]?.chill} poisonStacks={bs.sides[1].team[allySlot.current]?.poisonStacks} turns={bs.sides[1].team[allySlot.current]?.statusTurns} turns2={bs.sides[1].team[allySlot.current]?.status2Turns} rarity={FORMS[disp.current[2].form].rarity} boss intent={mode === 'main' || mode === 'skills' ? allyIntent : null} warn={!!allyIntent?.atk && battleEffectiveness(disp.current[2].form, allyIntent.elem, formOf(active(bs, 0)).elems) >= 2} />}
  </>);
  const rodAction = final && (
    <button class={`act-btn rod-btn ${canRod(bs) ? 'ready' : ''}`} disabled={!canRod(bs)} onClick={() => submit({ type: 'rod' })} title="漁夫跳出來甩竿橫掃全場：造成最大 HP 10% 的傷害，對手攻擊、防禦各 −2；我方全隊攻擊、防禦、速度各 +1。每 15 回合可以用一次（可削減召喚護盾）"><Icon name="rod" /> 漁夫的釣竿<small>{bs.final!.phase < 2 ? '第二條血時解鎖' : bs.final!.rodCd > 0 ? `${bs.final!.rodCd} 回合後` : '可以用！'}</small></button>
  );
  const quickActions = (
    <div class="act-row">
      {me.form==='origin'&&!forcedBasic&&<button class="act-btn origin-gold" onClick={()=>{setSecond(page?'':me.uid);setPeek(null);setArmed(-1);setHover(page?0:4);}}>{page?'始源':'結晶'}<small>{page?'1/2':'2/2'}</small></button>}
      {me.form === 'pusen' && <button class="act-btn forest-act" disabled={!canPassForest(bs,0) || loveLock}
        title={t(ABILITIES.forestwill.desc)} onClick={e => {
          infoFocus.current = e.currentTarget; setArmed(WILL); setPeek(null);
        }}>{t('生命傳承')}<small>{bs.sides[0].forestPassed ? '0/1' : '1/1'}</small></button>}
      {captureAllowed && <button class="act-btn" onClick={startReel} disabled={run.catchBait <= 0}><Icon name="rod" /> 捕捉<small>×{run.catchBait}</small></button>}
      <button class="act-btn" disabled={loveLock || (volOf(bs, 0).bindUntil ?? 0) >= bs.turn} onClick={(e) => { infoFocus.current = e.currentTarget; setMode('switch'); }}><Icon name="swap" /> 換人</button>
      <button class="act-btn" disabled={loveLock} onClick={() => { setHover(0); setMode('items'); }}><Icon name="bag" /> 道具</button>
      {!pvp && !boss && !gh && !reaper && <button class="act-btn" onClick={() => submit({ type: 'run' })}><Icon name="flee" /> 逃跑</button>}
      {pvp && <button class="act-btn" onClick={(e) => { infoFocus.current = e.currentTarget; setAskForfeit(true); }}><Icon name="flee" /> 認輸</button>}
      {!pvp&&bs.soulPowers?.map(power=>{
        const slot=power==='lost'?LOST:CLAIM,wait=soulWait(bs,slot),sk=skillFor(me,slot,bs);
        return <button key={power} class="act-btn soul-act" title={t(sk.desc)} disabled={!!wait||loveLock}
          onClick={()=>submit({type:'skill',slot})}><span>{sk.name}</span><small>{wait===Infinity?'0/3':wait?`⌛${wait}`:power==='claim'?`${3-(bs.claims??0)}/3`:'◆'}</small></button>;
      })}
      {!compactFinale && rodAction}
    </div>
  );
  const playerCard = showPlayerCard && <HudBox cls={hudClass} style={readoutStyle(0, dp.form)} onOpen={() => openInfo(0)} note={seaNote(0)} side={0} d={dp}
    charged={volOf(bs, 0).charged} locked={volOf(bs, 0).lockOn || volOf(bs, 0).glideAim} chill={active(bs, 0).frostLock ? 5 : active(bs, 0).chill} poisonStacks={active(bs, 0).poisonStacks} parasite={volOf(bs, 0).parasite} turns={active(bs, 0).statusTurns} turns2={active(bs, 0).status2Turns} />;
  const portraitReadouts = vp.portrait && !solo && !intro && (
    <div class={`battle-readouts${compactFinale ? ' compact-finale' : ''}`}>
      <div>{playerCard}</div>
      <div>{enemyCards}</div>
    </div>
  );
  const secs = pvp ? Math.max(0, Math.ceil((pvp.deadline() - clockNow) / 1000)) : 0;
  const pvpClock = pvp && <div class={`turn-count pvp-clock ${secs <= 10 ? 'hurry' : ''}`}>{waiting ? '等待對手…' : t(`${secs} 秒`)}</div>;
  return (
    <GameScreen vp={vp}
      scene={<SceneCanvas draw={draw} res={visualEffects.quality==='standard' ? 2 : visualEffects.quality==='ultra' ? 5 : vp.u * window.devicePixelRatio > 3 ? 4 : 3} label="戰鬥畫面" />}
      overlay={<>
        {bossDown && <BossDown form={final ? MOXU_ASCENDED : enc.mon.form} zone={final ? '萬潮的統領者' : zoneOf(run).special ? `${zoneOf(run).name}的守護者` : `${zoneOf(run).name}的霸主`} onSkip={() => { introSkip.current = true; }} />}
        {intro && <BossIntro phase={intro} form={enc.mon.form} lv={enc.mon.lv} zone={final ? '萬潮的統領者' : zoneOf(run).special ? `${zoneOf(run).name}的守護者` : `${zoneOf(run).name}的霸主`} onSkip={() => { introSkip.current = true; }} />}
        {caughtBanner && <div class="catch-banner" role="status"><b>收服成功！</b><span>{caughtBanner}</span></div>}
        {duelFx && <Clash {...duelFx} reduced={visualEffects.reduce}/> }
        {!intro && <>
          {attachReadouts
            ? <div class="hud-anchors" ref={readoutRow}>{playerCard}{enemyCards}</div>
            : !vp.portrait && <>{playerCard}{enemyCards}</>}
        {!vp.portrait && ultUi && !netting && anim.current.fade[0] > 0 && <div class={me.form === 'origin' && attachReadouts && vp.h <= 340 ? 'ult-float origin-ult-short' : 'ult-float'}>
          <InspectButton inspect={() => inspectSkill(-3)} disabled={!!blocked} class={`ult-btn ${ultUi.armed ? 'armed' : ''} ${ultUi.waste ? 'waste' : ''}`} title={`${ultUi.waste ? `${ultUi.waste}。` : ''}快捷鍵 U`} onClick={ultUi.fire}>{blocked ? t(blocked) : ultUi.armed ? (ultUi.waste ? '還是要放？' : '再點一次施放！') : <>大招・{ultUi.name}</>}</InspectButton>
          {transformButton}
          {ultUi.waste && <div class="ult-waste">⚠ {ultUi.waste}</div>}
        </div>}
        </>}
        {popups.map((p) => {
          const c = p.cinematicPoint ?? center(p.side);
          const block = p.cls === 'block', shatter = p.cls === 'shield-break';
          const top = Math.max(p.cinematicPoint ? 14 : 26, c.y - 19) + (block || shatter ? 10 : 0);
          const x = Math.max(20, Math.min(W - 20, c.x + (block ? -12 : shatter ? 12 : p.dx)));
          return <span key={p.id} class={`pop ${p.cls}`} style={{ left: `${(x / W) * 100}%`, top: `${(top / H) * 100}%` }}>{p.label && <small>{p.label}</small>}{p.text}</span>;
        })}
        {bs.godhand && (bs.godhand.rewinds > 0 || loveLock) && <div class="gh-counter"><Icon name="heart" />{bs.godhand.rewinds > 0 && <span>（被倒退 {bs.godhand.rewinds} 次）</span>}{loveLock && <em>只能攻擊！</em>}</div>}
        {ultCall && <div class={`ult-call${ultCall.compact || hpOnly ? ' compact' : ''}`} key={ultCall.id} style={ultCall.color ? { '--uc': ultCall.color } : undefined}><span class="uc-sub">{ultCall.sub ?? (ultCall.who ? `${ultCall.who} 的大招` : '統領者・潮汐默旭 的大絕招')}</span><b class="uc-name">{ultCall.name}</b></div>}
        {cut && <div class={`final-cut ${cut.tone ?? ''}`} onClick={() => { introSkip.current = true; }} role="button" aria-label="跳過劇情"><i class="bi-bar top" /><i class="bi-bar bottom" /><div class="fc-card"><b class="fc-title">{cut.title}</b>{cut.lines.map((l, i) => <p key={i} style={{ animationDelay: `${0.3 + i * 0.9}s` }}>{l}</p>)}</div><span class="bi-skip">點一下跳過</span></div>}
        {pulls && <div class="gh-pulls" key={pulls.id}>{pulls.names.map((n, i) => <span key={i} style={{ animationDelay: `${i * 0.18}s` }}>{n}</span>)}</div>}
        {rewind !== 0 && <div class="gh-rewind" key={rewind}>⟲ 時間倒退了</div>}
        {(field || bs.domain || Object.keys(zones).length > 0 || celestial) && <div class="battle-conditions">
          {celestial && <div class={`field-chip cel-chip ${celestial}`} title={celestial === 'sun' ? '統領者火屬性招式 ×1.3、灼傷機率加倍；海水被蒸乾，我方水屬性技能 ×1.3' : '統領者防禦 +20%、額外疊加寒氣的機率加倍；月光照出影子，我方暗屬性技能必定命中、暴擊率 +15%'}><i />{celestial === 'sun' ? '曜日臨海' : '玄月沉海'}<span>{celestial === 'sun' ? '統領者火 ×1.3／我方水 ×1.3' : '統領者防禦 +20%／我方暗必中'}</span></div>}
          {bs.domain && <div class="domain-chip" style={{ borderColor: DOMAINS[bs.domain].color, color: DOMAINS[bs.domain].color }} title={DOMAINS[bs.domain].desc}><Icon name="sparkle" /> 領域・{DOMAINS[bs.domain].name}<span>{DOMAINS[bs.domain].short}</span></div>}
          {field && <div class="field-chip" style={{ borderColor: FIELDS[field.id].color }} title={FIELDS[field.id].desc}><i style={{ background: FIELDS[field.id].color }} />{FIELDS[field.id].name}<span>剩 {field.turns} 回合</span></div>}
          {(Object.keys(zones) as ZoneId[]).map((id) => <div key={id} class="field-chip zone-chip" style={{ borderColor: ZONES_INFO[id].color }} title={ZONES_INFO[id].desc}><i style={{ background: ZONES_INFO[id].color }} />{ZONES_INFO[id].name}<small>{zones[id]!.owner === 0 ? '我方' : '對手'}</small><span>剩 {zones[id]!.turns} 回合</span></div>)}
        </div>}
        {mode === 'reel' && !vp.portrait && reel}
        {toast && <div class="item-toast" key={toast.id}><Sprite form={toast.form} size={48} /><span class="grow"><b><Icon name="heal" /> {toast.text}</b><Bar value={toast.hp} max={toast.max} /><span class="num small">HP {toast.from} → {toast.hp}/{toast.max}</span></span></div>}

      </>}
      modal={askForest ? t('生命傳承') : askForfeit ? '確定認輸？' : info !== null ? infoTitle : picking ? pickingTitle : undefined}
      onPanelClose={askForest ? cancelForest : askForfeit ? () => setAskForfeit(false) : info !== null ? () => setInfo(null) : mode === 'switch' || mode === 'pivot' || mode === 'itemTarget' ? () => setMode(mode === 'itemTarget' ? 'items' : 'main') : undefined}
      panel={(askForest || askForfeit || info !== null || picking) && <>
      {pvp && <div class="pvp-panel-clock">{pvpClock}</div>}
      {askForest ? (
        <Win class="big-panel forest-plan" title="生命傳承" onClose={cancelForest} closeLabel="取消">
          <div class="small dim">犧牲後本場無法復活。以下依目前狀態預估。</div>
          {forestPlan(bs, 0).map(({ally, heal, atk, def, spd}) => (
            <div class="forest-share" key={ally.uid}>
              <Sprite form={ally.form} mutant={ally.mutant} size={44} />
              <div><b>{formOf(ally).name}</b> <span class="accent">HP +{heal}</span>
                <div class="small">{t('攻擊')} +{atk} · {t('防禦')} +{def} · {t('速度')} +{spd}</div>
              </div>
            </div>
          ))}
          <div class="confirm-btns">
            <MenuItem onClick={cancelForest}>取消</MenuItem>
            <MenuItem hot onClick={() => { cancelForest(); submit({type:'skill',slot:WILL}); }}>{t('確認犧牲')}</MenuItem>
          </div>
        </Win>
      ) : askForfeit ? (
        <Win class="big-panel forfeit-panel" title="確定認輸？">
          <p class="small dim">認輸就算輸，押下的珍珠不會退回。</p>
          <div class="confirm-btns">
            <MenuItem hot onClick={() => setAskForfeit(false)}>繼續對戰</MenuItem>
            <MenuItem onClick={() => { setAskForfeit(false); pvp?.forfeit(); }}>認輸</MenuItem>
          </div>
        </Win>
      ) : info !== null ? <InfoPanel log={log} bs={bs} side={info} idx={infoIdx} boss={boss} onClose={() => setInfo(null)} /> : picking && (
        <Win class="big-panel" title={pickingTitle} onClose={mode !== 'force' ? () => setMode(mode === 'itemTarget' ? 'items' : 'main') : undefined} closeLabel="返回">
          <div class="pick-grid">
            {bs.sides[0].team.map((m, i) => {
              const isActive = i === bs.sides[0].active;
              const max = battleMaxHp(bs, 0, m);
              const disabled = mode === 'itemTarget'
                ? (itemPick === 'revive' ? m.hp > 0 || bs.sides[0].vol[m.uid]?.sacrificed : m.hp <= 0 || (m.hp >= max && !(itemPick === 'superpotion' && (m.status || m.status2))))
                : m.hp <= 0 || isActive;
              return (
                <button class="pick" disabled={disabled} key={m.uid}
                  onClick={() => (mode === 'itemTarget' ? submit({ type: 'item', item: itemPick!, target: i }) : chooseSwitch(i))}>
                  <Sprite form={m.form} size={48} mutant={m.mutant} />
                  <span class="grow">
                    <span class="row-gap"><b>{FORMS[m.form].name}</b><span class="num">Lv{m.lv}</span>{isActive && m.hp > 0 && <span class="small dim">出場中</span>}</span>
                    <Bar value={m.hp} max={max} />
                    <span class="small dim">{Math.max(0, m.hp)}/{max}{m.status ? ` · ${statusLabel(m.status)}` : ''}{m.status2 ? ` · ${statusLabel(m.status2)}` : ''}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Win>
      )}
      </>}
      dock={mode === 'reel' && vp.portrait ? reel : (<>
        {portraitReadouts}
        <div class={`dock-split battle-dock${reaper?' soul-dock':''}${duo ? " battle-duo" : ""}`}>
          <Win class="msg">
            <div class="battle-clock">
              {pvpClock}
              <div class="turn-count">第 {shownTurn}{bs.godhand && ` / ${bs.godhand.survive}`} 回合
              </div>
              {mode === 'main' && (wet || planted || chainLabel.length > 0 || chain?.focus) &&
                <small class="combo-state">{wet && <b>潮濕</b>}{planted && <b>草種</b>}{chain?.focus ? <b>蓄勢</b> : chainLabel.map(x => typeof x === 'string' ? t(x) : x)}</small>}
              <button class="speed" onClick={toggleFast} aria-pressed={fast}>{fast ? '▶▶ 快速' : '▶ 一般'}</button>
            </div>
            <div class="tide-strip">
              <div class="tide-meter" style={{color:tide.color}}>
                <i>{[1,2,3].map(i=><span key={i} style={{opacity:i<=tide.left?1:.22}}/>)}</i>
                <b>{tide.name}</b><span>{tide.note}</span><em>→ {t(tide.next)}</em>
              </div>
              {pvp && shownTurn >= 48 && shownTurn <= 50 && <small>第 51 回合起扣血</small>}
              {pvp && shownTurn >= 58 && shownTurn <= 60 && <small>第 61 回合起回復剩 25%</small>}
              {!pvp && (mode === 'main' || mode === 'skills') && <small class="accent">{battleCue(bs)}</small>}
              {!gh && shownTurn >= reducedHealingTurn(bs) && <small>{pvpHealingQuartered(bs, shownTurn) ? '雙方回復剩 25%' : pvp ? '雙方回復減半' : '我方回復減半'}</small>}
              {pvpTideDrain(bs, shownTurn) && <small>雙方每回合 −5% HP</small>}
            </div>
            {!vp.portrait && mode === 'main' && targetRow}
            <div class="tap-hurry" onClick={() => { if (mode === 'busy') hurry.current = true; }}>
            {mode === 'main' && peek === MOXU_TRANSFORM_SLOT && transformReady ? (
              <div class="skill-info"><b class="big-name">{MOXU_TRANSFORM_NAME}</b><p class="small dim">{MOXU_TRANSFORM_DESC}</p></div>
            ) : hs && peek !== null ? (
              <div class="skill-info">
                <div class="row-gap"><b class="big-name">{combo?.focused ? t(`蓄勢・${hs.name}`) : hs.name}</b>{TOUCH && peek !== -1 && armed === peek && <small class="accent">再點一次使用</small>}{unavailable ? <small class="accent">{t(unavailable)}</small> : !duo && <small class="accent">{initiative(bs, peek, intent?.act)}</small>}{hs.elem ? <ElemChip e={hs.elem} /> : <span class="chip neutral">無</span>}</div>
                <p class="small">{hs.id === 'ps_root' ? t('敵方 HP 上限 30%') : hs.id === 'bell_repeat' && !volOf(bs, 0).lastAttack ? '70%' : hs.power ? hs.id !== GODHAND_COMPANION_BASIC && previewPower !== hs.power ? `威力 ${hs.power} → ${previewPower}` : `威力 ${previewPower}` : '變化技'} · <span>{t('能量')} {hs.cost}</span> · <span>{t('命中')} {Math.round(Math.min(1, hitChance(bs, 0, hs)) * 100)}%</span>{hs.id !== 'ps_root' && hs.power > 0 && (previewEffect === 0 ? ' · ' + t('免疫') : previewEffect !== 1 ? <span> · <span>屬性倍率</span> ×{previewEffect}</span> : '')}</p>
                <p class="small dim">{hs.id === 'watergun' ? '潮濕兩回合' : hs.desc} {hint && <span class="accent">{hint}</span>}</p>
              </div>
            ) : hi ? (
              <div class="skill-info"><b class="big-name">{ITEMS[hi].name}</b><p class="small dim">{ITEMS[hi].desc}</p></div>
            ) : (
              <div class="log" aria-live="polite">
                {!pvp && mode === 'main' && <Tip inline id={final ? 'final' : boss ? 'boss' : 'battle'}>{final ? (duo ? '點名字切換目標。' : '留意大絕倒數，提前換上能承受攻擊的夥伴。') : boss ? '霸主半血會狂暴，攻擊變強、防禦下降。' : '先看「下一步」再選招。標示「剋你」時，可換夥伴避開弱點。'}</Tip>}
                {log.slice(vp.portrait ? -4 : -2).map((l, i, arr) => <p key={log.length - arr.length + i} class={i === arr.length - 1 ? 'last' : 'prev'}>{l.text}</p>)}
              </div>
            )}
            </div>
          </Win>
          <Win class="cmd">
            {(mode === 'busy' || picking || mode === 'reel') && <p class="dim center">……</p>}
            {mode === 'lifestone' && (
              <div class="cmd-grid">
                <MenuItem onClick={useLifeStone} hot sub={`×${run.lifeStones ?? 0}`}>使用生命石</MenuItem>
                <MenuItem onClick={giveUp}>放棄</MenuItem>
              </div>
            )}
            {mode === 'main' && (
              <div class={me.form === 'origin' ? 'battle-main origin-actions' : 'battle-main'} onMouseLeave={() => { if (!TOUCH) setPeek(null); }}>
                {vp.portrait && targetRow}
                {compactFinale && quickActions}
                <div class="cmd-grid">
                  {forcedBasic ? (
                    <MenuItem onInspect={() => inspectSkill(forcedBasic.slot)} onClick={() => submit(forcedBasic)} sub={t('愛心封印・只能普攻')}>
                      {skillFor(me, forcedBasic.slot, bs).name}
                    </MenuItem>
                  ) : visibleSkills.map((id, i) => {
                    if (!id) return null;
                    const sk = skillFor(me, i, bs), ok = canAfford(bs, 0, i);
                    const link = previewCombo(bs, 0, sk, previewFoe);
                    return (
                      <MenuItem key={`${i}-${id}`} disabled={!ok} onInspect={() => inspectSkill(i)} sel={TOUCH && armed === i} onHover={() => { setHover(i); if (!TOUCH) setPeek(i); }} onClick={() => confirmTap(i, () => submit({ type: 'skill', slot: i }))}
                        sub={<span class="cost">{id === 'bing_volley' && volleyCooling ? t('冷卻中') : id === 'ps_root' ? `◆3 ・ ${3 - (volOf(bs,0).rootUses ?? 0)}/3` : id === 'oracle_tide' ? `卦 ${volOf(bs, 0).omenMarks?.length ?? 0}/3` : '◆'.repeat(sk.cost) || '—'}</span>}>
                        {link?.cue && link.cue !== 'spark' && ok && <span class="combo-gem" aria-label={t('連招就緒')}>✦</span>}
                        {seal?.slot===i && seal.until>=bs.turn && <span class="seal-clock">×{seal.until-bs.turn+1}</span>}
                        <SkillMark skill={sk} />
                        {vp.portrait ? <span class="move-caption">
                          <b>{link?.focused ? t(`蓄勢・${sk.name}`) : sk.name}</b>
                          <small>{sk.elem && <ElemChip e={sk.elem} />}{id === 'ps_root' ? t('敵方 HP 上限 30%') : id === 'bell_repeat' && !volOf(bs, 0).lastAttack ? '70%' : sk.power ? `威力 ${Math.round(effPower(bs, 0, 1, sk, previewFoe))}` : '變化技'}</small>
                        </span> : link?.focused ? t(`蓄勢・${sk.name}`) : sk.name}
                      </MenuItem>
                    );
                  })}
                  {!forcedBasic && !meAffordAny && <MenuItem onInspect={() => inspectSkill(-1)} onClick={() => submit({ type: 'skill', slot: -1 })}>掙扎</MenuItem>}
                </div>
                {vp.portrait && ultUi && <div class="ult-row">
                  <InspectButton inspect={() => inspectSkill(-3)} disabled={!!blocked} class={`ult-btn ${ultUi.armed ? 'armed' : ''} ${ultUi.waste ? 'waste' : ''}`} onClick={ultUi.fire}>{blocked ? t(blocked) : ultUi.armed ? (ultUi.waste ? `${ultUi.waste}，還是要放？` : '再點一次施放！') : <>大招・{ultUi.name}</>}</InspectButton>
                  {transformButton}
                  {ultUi.waste && !ultUi.armed && <div class="ult-waste">⚠ {ultUi.waste}</div>}
                </div>}
                {compactFinale ? rodAction : quickActions}
              </div>
            )}
            {(mode === 'skills' || mode === 'items') && <button class="win-close cmd-back" onClick={() => { sfx('back'); setMode('main'); }}>✕ 返回</button>}
            {mode === 'skills' && (
              <div class="cmd-grid">
                {visibleSkills.map((id, i) => {
                  if (!id) return null;
                  const sk = skillFor(me, i, bs), ok = canAfford(bs, 0, i);
                  return (
                    <MenuItem key={`${i}-${id}`} disabled={!ok} onInspect={() => inspectSkill(i)} sel={TOUCH && armed === i} onHover={() => { setHover(i); if (!TOUCH) setPeek(i); }} onClick={() => confirmTap(i, () => submit({ type: 'skill', slot: i }))}
                      sub={<span class="cost">{id === 'bing_volley' && volleyCooling ? t('冷卻中') : id === 'oracle_tide' ? `卦 ${volOf(bs, 0).omenMarks?.length ?? 0}/3` : '◆'.repeat(sk.cost) || '—'}</span>}>
                      <SkillMark skill={sk} />{sk.name}
                    </MenuItem>
                  );
                })}
                {!meAffordAny && <MenuItem onInspect={() => inspectSkill(-1)} onClick={() => submit({ type: 'skill', slot: -1 })}>掙扎</MenuItem>}
              </div>
            )}
            {mode === 'items' && (
              <div class="cmd-grid">
                {(Object.keys(ITEMS) as ItemId[]).map((id, i) => (
                  <MenuItem key={id} disabled={!run.items[id] || (id === 'ether' && volOf(bs, 0).energy >= MAX_ENERGY)} sel={TOUCH && armed === i} onHover={() => setHover(i)} sub={`×${run.items[id] ?? 0}`}
                    onClick={() => confirmTap(i, () => { if (id === 'ether') submit({ type: 'item', item: id, target: bs.sides[0].active }); else {
                      if (document.activeElement instanceof HTMLElement) infoFocus.current = document.activeElement;
                      setItemPick(id); setMode('itemTarget');
                    } })}>
                    {ITEMS[id].name}
                  </MenuItem>
                ))}
              </div>
            )}
          </Win>
        </div>
      </>
      )} />
  );
}
