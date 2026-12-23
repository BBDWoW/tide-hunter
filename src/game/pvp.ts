// 連線對戰（PVP）的共用規則：房間設定、隊伍資料、建立夥伴、檢查隊伍、視角翻轉、通訊格式。
// 伺服器（server/）和遊戲畫面都用這一份，確保兩邊規則一樣。
import { cleanMaterials, ORIGIN } from '../data/origin';
import { WILL } from './pusen';
import { MOXU_EXCHANGE, MOXU_TRANSFORM_SLOT } from '../data/moxu';
import { GODHAND_COMPANION } from '../data/godhand';
import { FORMS } from '../data/creatures';
import { HELD, type HeldId } from '../data/held';
import { SKILLS } from '../data/skills';
import { STAGE_SLOTS } from '../data/types';
import { battleSkills, canAfford, createBattle, ITEMS, type Action, type BattleState, type BEvent, type ItemId, type SideId } from './battle';
import { ancestryOf, IV_RANGE, makeMon, maxHp, pickBasic, type Mon } from './creature';
import { makeRng } from './rng';

export const PVP_PROTOCOL = 1;
export const PVP_LEVELS = [5, 10, 15, 20, 25, 30] as const;
export const PVP_SIZES = [1, 2, 3, 4, 5, 6] as const;
export const PVP_MAX_WAGER = 1000;
export const PVP_TURN_SECONDS = 30;
export const PVP_RECONNECT_SECONDS = 60;

/** 房間設定：房主決定，對方同意才開打。items：雙方各帶幾個道具；held：能不能帶攜帶道具（裝備） */
export interface PvpSettings { fair?: boolean; level: number; size: number; wager: number; items: Partial<Record<ItemId, number>>; held: boolean }
export const PVP_ITEM_MAX = 5;
export const DEFAULT_SETTINGS: PvpSettings = { level: 30, size: 3, wager: 0, items: { potion: 2, superpotion: 0, revive: 1, ether: 1 }, held: true };

/** 隊伍裡的一隻：形態、技能、個體值、攜帶道具（等級由房間決定） */
export interface PvpEntry { materials?: string[]; blessed?: boolean; form: string; skills: string[]; iv?: number[]; held?: HeldId | null; mutant?: boolean; legacy?: string | null; bayId?: string }

export function cleanSettings(s: Partial<PvpSettings>): PvpSettings {
  const level = PVP_LEVELS.includes(Number(s.level) as never) ? Number(s.level) : DEFAULT_SETTINGS.level;
  const size = PVP_SIZES.includes(Number(s.size) as never) ? Number(s.size) : DEFAULT_SETTINGS.size;
  const wager = Math.max(0, Math.min(PVP_MAX_WAGER, Math.floor(Number(s.wager) || 0)));
  const items: Partial<Record<ItemId, number>> = {};
  for (const id of Object.keys(ITEMS) as ItemId[]) items[id] = Math.max(0, Math.min(PVP_ITEM_MAX, Math.floor(Number(s.items?.[id]) || 0)));
  if (s.fair === true) return { fair: true, level: 30, size, wager: 0, items: {}, held: false };
  return { level, size, wager, items, held: s.held !== false };
}

/** 這個形態在這個等級之前學得會的技能（含進化前） */
export function learnableSkills(form: string, level: number): string[] {
  const out: string[] = [];
  for (const anc of ancestryOf(form)) for (const [l, id] of anc.learn) if (l <= level && SKILLS[id] && !out.includes(id) && id !== 'oracle_tide') out.push(id);
  const basic = pickBasic(form, out);
  if (!out.includes(basic)) out.unshift(basic);
  return out;
}
export const pvpBasic = (form: string, level: number) => pickBasic(form, learnableSkills(form, level));
export const skillSlots = (form: string) => STAGE_SLOTS[FORMS[form].stage];

/** 隱藏角色裡，專屬配發的夥伴（神之手夥伴、潮汐・默旭）可以帶進連線對戰 */
export const PVP_EXCLUSIVE = new Set<string>([GODHAND_COMPANION, 'tide_moxu']);
export const pvpUsable = (form: string) => !!FORMS[form] && (!FORMS[form].secret || form === 'pusen' || PVP_EXCLUSIVE.has(form));
/** 棲息灣的這隻能不能編進連線隊伍。始祖要帶著四枚結晶才行，融合出來的不會住進棲息灣。 */
export const bayUsable = (b: { form: string; materials?: string[] }) => b.form === ORIGIN ? !!cleanMaterials(b.materials) : pvpUsable(b.form);
/** 檢查一隻是否合法，不合法回傳原因 */
export function checkEntry(e: PvpEntry, level: number, exclusive = false, pusen = false, origin = false): string | null {
  const f = FORMS[e?.form];
  if (!f || (e.form === 'pusen' ? !pusen : e.form === ORIGIN ? !origin || !cleanMaterials(e.materials) : f.secret && !PVP_EXCLUSIVE.has(e.form))) return '有不存在或不能上場的夥伴';
  // 專屬夥伴：伺服器確認是授權帳號登入，才可以上場
  if (PVP_EXCLUSIVE.has(e.form) && !exclusive) return '有不存在或不能上場的夥伴'; // 不透露有專屬夥伴這件事
  if (!Array.isArray(e.skills) || !e.skills.length) return `${f.name} 沒有技能`;
  if (e.skills.length > skillSlots(e.form)) return `${f.name} 的技能太多`;
  if (new Set(e.skills).size !== e.skills.length) return `${f.name} 有重複的技能`;
  const can = learnableSkills(e.form, level);
  const extra = e.skills.filter((id) => !can.includes(id));
  // 傳承技能（從棲息灣帶來的）可以多一招
  if (extra.some(id => typeof id !== 'string' || /^(ps_|gift_|og_)/.test(id)) || extra.includes(MOXU_EXCHANGE)) return `${f.name} 有 Lv${level} 學不會的技能`;
  if (extra.length > 1 || (extra.length === 1 && (extra[0] !== e.legacy || !SKILLS[extra[0]]))) return `${f.name} 有 Lv${level} 學不會的技能`;
  if (e.iv && (!Array.isArray(e.iv) || e.iv.length !== 4 || e.iv.some((x) => typeof x !== 'number' || Math.abs(x) > IV_RANGE))) return `${f.name} 的個體值不正確`;
  if (e.held && (!HELD[e.held] || e.form === ORIGIN)) return `${f.name} 的攜帶道具不正確`;
  return null;
}
export function teamIssue(team: PvpEntry[], st: PvpSettings, exclusive = false, pusen = false, origin = false): { msg: string; teamSlot?: number } | null {
  if (!Array.isArray(team) || team.length !== st.size) return { msg: `要選 ${st.size} 隻夥伴` };
  for (const [teamSlot, e] of team.entries()) {
    const err = checkEntry(st.fair ? { ...e, legacy: null } : e, st.level, exclusive && !st.fair, pusen && !st.fair, origin && !st.fair);
    if (err) return { msg: err, teamSlot };
    if (e.held && !st.held) return { msg: '這個房間不能帶攜帶道具', teamSlot };
  }
  return null;
}

export function checkTeam(team: PvpEntry[], st: PvpSettings, exclusive = false, pusen = false, origin = false) {
  return teamIssue(team, st, exclusive, pusen, origin)?.msg ?? null;
}

/** 依房間等級建立上場的夥伴（滿血、沒有異常） */
export function buildMon(e: PvpEntry, level: number, uid: string): Mon {
  const m = makeMon(e.form, level, false, false, () => 0.5);
  m.uid = uid;
  if(e.blessed===true) m.blessed=true;
  if(e.form===ORIGIN) m.materials=cleanMaterials(e.materials)??[];
  m.skills = [...e.skills];
  m.iv = e.iv ? [...e.iv] : [0, 0, 0, 0];
  m.held = e.held ?? undefined;
  if (e.form === 'tide_moxu') m.moxuGift = true; // 專屬默旭：有兩個大招（五海歸一、日月御潮・覺醒）
  if (e.mutant) m.mutant = true;
  m.ult = 0;
  m.hp = maxHp(m);
  return m;
}

/** 開戰：雙方隊伍、同一個種子。side 0 = 房主，side 1 = 加入的人 */
export function startPvpBattle(seed: number, names: [string, string], teams: [PvpEntry[], PvpEntry[]], st: PvpSettings): BattleState {
  const mons = teams.map((t, side) => t.map((e, i) => buildMon(st.fair ? { ...e, held: null, iv: undefined, mutant: false, skills: e.skills.filter(skill => learnableSkills(e.form, st.level).includes(skill)) } : e, st.level, `p${side}m${i}`)));
  const s = createBattle(makeRng(seed), { team: mons[0], name: names[0], preserveSkills: true }, { team: mons[1], name: names[1], preserveSkills: true }, false);
  s.pvp = true;
  return s;
}

/** 第一招用得出來的技能（時間到時自動使用） */
export function autoAction(s: BattleState, side: SideId): Action {
  const m = s.sides[side].team[s.sides[side].active];
  const slot = battleSkills(s, m).findIndex((_, i) => canAfford(s, side, i));
  return { type: 'skill', slot };
}

// ── 視角翻轉：每個玩家都看到自己是 side 0 ──
const flipSide = (x: SideId): SideId => (x === 0 ? 1 : 0);
export function flipState(s: BattleState): BattleState {
  const c: BattleState = JSON.parse(JSON.stringify(s));
  c.sides = [c.sides[1], c.sides[0]];
  c.needSwitch = [c.needSwitch[1], c.needSwitch[0]];
  if (c.traps) c.traps = [c.traps[1], c.traps[0]];
  if (c.over?.winner != null) c.over = { ...c.over, winner: flipSide(c.over.winner) };
  for (const z of Object.values(c.zones ?? {})) if (z) z.owner = flipSide(z.owner);
  for (const sd of c.sides) for (const v of Object.values(sd.vol)) if (v.seededBy != null) v.seededBy = flipSide(v.seededBy);
  return c;
}
export function flipEvents(evs: BEvent[]): BEvent[] {
  return evs.map((e) => {
    const c = { ...e } as BEvent & { side?: SideId; winner?: SideId; owner?: SideId };
    if (typeof c.side === 'number') c.side = flipSide(c.side);
    if (c.t === 'end' && c.winner != null) c.winner = flipSide(c.winner);
    if (c.t === 'clash') c.casts = [c.casts[1],c.casts[0]];
    if (c.t === 'zone') c.owner = flipSide(c.owner);
    return c as BEvent;
  });
}
/** 對手還沒上場的夥伴換成佔位資料：只留 uid 與能不能戰鬥，不送種類、技能、等級 */
export const PVP_HIDDEN_FORM = 'bellshell_1';
export function view(s: BattleState, you: SideId, foeSeen: readonly number[] = []): BattleState {
  const c = you === 0 ? JSON.parse(JSON.stringify(s)) as BattleState : flipState(s);
  const foe = c.sides[1];
  foe.team = foe.team.map((m, i) => (i === foe.active || foeSeen.includes(i) ? m : { uid: m.uid, form: PVP_HIDDEN_FORM, lv: 1, xp: 0, hp: m.hp > 0 ? 1 : 0, skills: [], status: null, hidden: true }));
  for (const uid of Object.keys(foe.vol)) if (!foe.team.some((m, i) => m.uid === uid && !m.hidden && (i === foe.active || foeSeen.includes(i)))) delete foe.vol[uid];
  return c;
}
export const viewEvents = (evs: BEvent[], you: SideId) => (you === 0 ? evs : flipEvents(evs));
/** 玩家送來的行動是以自己為 side 0；換人的位置不用轉 */
export const sanitizeAction = (a: unknown): Action | null => {
  const x = a as Action;
  if (!x || typeof x !== 'object') return null;
  if (x.type === 'skill' && Number.isInteger(x.slot) && ((x.slot >= -3 && x.slot < 8 && x.slot !== -2) || x.slot === WILL || x.slot === MOXU_TRANSFORM_SLOT)) {
    if (x.replacement === undefined) return { type: 'skill', slot: x.slot };
    if (!Number.isInteger(x.replacement) || x.replacement < 0 || x.replacement >= 6) return null;
    return { type: 'skill', slot: x.slot, replacement: x.replacement };
  }
  if (x.type === 'switch' && Number.isInteger(x.to) && x.to >= 0 && x.to < 6) return { type: 'switch', to: x.to };
  if (x.type === 'item' && (Object.keys(ITEMS) as string[]).includes(x.item) && Number.isInteger(x.target) && x.target >= 0 && x.target < 6) return { type: 'item', item: x.item, target: x.target };
  return null;
};

// ── 通訊格式 ──
export type ClientMsg =
  | { t: 'hello'; title?: string; name: string; ver: string; proto: number; token: string; /** 帳號的登入憑證（伺服器用來確認是不是授權帳號） */ auth?: string }
  | { t: 'settings'; settings: PvpSettings }
  | { t: 'team'; team: PvpEntry[] }
  | { t: 'ready'; ready: boolean }
  | { t: 'act'; turn: number; action: Action }
  | { t: 'force'; to: number }
  | { t: 'forfeit' }
  | { t: 'rematch' };

export interface PvpLobby { titles?: (string | null)[]; code: string; you: SideId; names: [string | null, string | null]; settings: PvpSettings; ready: [boolean, boolean]; hasTeam: [boolean, boolean] }
export type ServerMsg =
  | { t: 'lobby'; lobby: PvpLobby }
  | { t: 'error'; msg: string; teamSlot?: number }
  | { t: 'start'; state: BattleState; deadline: number; settings: PvpSettings; items: Partial<Record<ItemId, number>> }
  | { t: 'update'; events: BEvent[]; state: BattleState; deadline: number; items: Partial<Record<ItemId, number>> }
  | { t: 'waiting'; opponentDone: boolean; forecast?: { turn: number; name: string } }
  | { t: 'end'; result: 'win' | 'lose' | 'draw'; reason: 'ko' | 'forfeit' | 'left'; wager: number }
  | { t: 'opponentAway'; seconds: number }
  | { t: 'opponentBack' };

/** 房間碼：4 位數 */
export const isRoomCode = (c: string) => /^\d{4}$/.test(c);
