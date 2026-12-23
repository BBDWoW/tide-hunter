// 連線對戰的房間＋裁判：收雙方的行動，用同一份戰鬥引擎算結果，再發給雙方。
// 不管用哪種伺服器（本機測試的 server/dev.ts、Cloudflare 的 server/worker.ts）都用這一份。
import { gelUltBlock } from './battleUlt';
import { ORIGIN, sameMaterials } from '../data/origin';
import { WILL } from './pusen';
import { MOXU_TRANSFORM_SLOT } from '../data/moxu';
import { pivotIndex, godHandBasicAction, active, volOf, skillFor, aiForcedSwitch, canAfford, forcedSwitch, ITEMS, resolveTurn, type Action, type BattleState, type BEvent, type ItemId, type SideId } from './battle';
import {
  autoAction, checkTeam, teamIssue, cleanSettings, DEFAULT_SETTINGS, PVP_PROTOCOL, PVP_RECONNECT_SECONDS, PVP_TURN_SECONDS,
  sanitizeAction, startPvpBattle, view, viewEvents, type ClientMsg, type PvpEntry, type PvpSettings, type ServerMsg,
} from './pvp';

export interface PvpConn { send(msg: ServerMsg): void }
interface Player { title?: string; token: string; name: string; conn: PvpConn | null; team: PvpEntry[] | null; ready: boolean; away?: unknown; /** 伺服器已確認是授權帳號：可以帶專屬夥伴 */ exclusive: boolean; pusen: boolean; /** 這個帳號收過的始祖：棲息灣編號 → 四枚結晶 */ origins: Map<string,string[]>; blessings:Map<string,string> }
export interface PvpClock { now(): number; set(fn: () => void, ms: number): unknown; clear(id: unknown): void; seed(): number }
const realClock: PvpClock = { now: () => Date.now(), set: (fn, ms) => setTimeout(fn, ms), clear: (id) => clearTimeout(id as ReturnType<typeof setTimeout>), seed: () => (Math.random() * 2 ** 32) >>> 0 };

export class PvpRoom {
  players: [Player | null, Player | null] = [null, null];
  settings: PvpSettings = { ...DEFAULT_SETTINGS };
  state: BattleState | null = null;
  phase: 'lobby' | 'act' | 'force' | 'over' = 'lobby';
  private pending: [Action | null, Action | null] = [null, null];
  /** 雙方剩下的道具 */
  private bags: [Partial<Record<ItemId, number>>, Partial<Record<ItemId, number>>] = [{}, {}];
  private picks: [number | null, number | null] = [null, null];
  /** 各方上場過的夥伴（team 索引）：沒上場過的不送給對手 */
  private seen: [number[], number[]] = [[], []];
  private timer: unknown = null;
  private deadline = 0;
  /** 房間沒人時呼叫（讓伺服器把房間收掉） */
  onEmpty?: () => void;

  constructor(public code: string, public version: string, private clock: PvpClock = realClock) {}

  // ── 連線 ──
  connect(conn: PvpConn, hello: Extract<ClientMsg, { t: 'hello' }>, exclusive = false, pusen = false, granted:[string,string][]=[], grantedOrigins:[string,string[]][]=[]): SideId | null {
    const blessings=new Map(granted), origins=new Map(grantedOrigins);
    if (hello.proto !== PVP_PROTOCOL || hello.ver !== this.version) { conn.send({ t: 'error', msg: `對方的遊戲版本跟你不一樣（伺服器 v${this.version}），請先更新` }); return null; }
    const name = String(hello.name || '玩家').slice(0, 12);
    const found = this.players.findIndex((p) => p?.token === hello.token);
    let side: SideId;
    if (found >= 0) {
      side = found as SideId;
      const p = this.players[side]!; p.conn = conn; p.name = name; p.exclusive = exclusive; p.pusen = pusen; p.blessings=blessings; p.origins=origins;
      if (this.phase === 'lobby' && p.team && (checkTeam(p.team,this.settings,exclusive,pusen,origins.size>0)||!blessingsMatch(p.team,blessings)||!originsMatch(p.team,origins))) { p.ready = false; p.team = null; }
      if (p.away) { this.clock.clear(p.away); p.away = undefined; this.send(other(side), { t: 'opponentBack' }); }
    } else {
      const free = this.players.findIndex((p) => !p);
      if (free < 0 || this.phase !== 'lobby') { conn.send({ t: 'error', msg: '房間已經滿了' }); return null; }
      side = free as SideId;
      this.players[side] = { token: hello.token, name, conn, team: null, ready: false, exclusive, pusen, blessings, origins };
    }
    this.players[side]!.title = typeof hello.title === 'string' ? hello.title.slice(0, 30) : undefined;
    this.lobby();
    if (this.state && this.phase !== 'lobby') conn.send({ t: 'start', state: this.viewFor(side), deadline: this.deadline, settings: this.settings, items: this.bags[side] });
    return side;
  }

  disconnect(side: SideId) {
    const p = this.players[side];
    if (!p) return;
    p.conn = null;
    if (this.phase === 'lobby' || this.phase === 'over') {
      this.players[side] = null;
      if (this.phase === 'lobby') this.players.forEach((q) => q && (q.ready = false));
      this.lobby();
    } else {
      // 對戰中斷線：給 60 秒重新連線，沒回來就判輸
      this.send(other(side), { t: 'opponentAway', seconds: PVP_RECONNECT_SECONDS });
      p.away = this.clock.set(() => { p.away = undefined; if (!p.conn) this.end(other(side), 'left'); }, PVP_RECONNECT_SECONDS * 1000);
    }
    if (!this.players.some((q) => q?.conn)) this.onEmpty?.();
  }

  // ── 訊息 ──
  message(side: SideId, msg: ClientMsg) {
    const p = this.players[side];
    if (!p) return;
    switch (msg.t) {
      case 'settings':
        if (side !== 0 || this.phase !== 'lobby') return;
        this.settings = cleanSettings(msg.settings);
        // 設定改了：雙方要重新確認、隊伍重新檢查
        for (const q of this.players) if (q) { q.ready = false; if (q.team && checkTeam(q.team, this.settings, q.exclusive, q.pusen, q.origins.size > 0)) q.team = null; }
        return this.lobby();
      case 'team': {
        if (this.phase !== 'lobby') return;
        const err = teamIssue(msg.team, this.settings, p.exclusive, p.pusen, p.origins.size > 0);
        if (err) { p.team = null; p.ready = false; this.send(side, { t: 'error', ...err }); return this.lobby(); }
        if(!blessingsMatch(msg.team,p.blessings)){
          p.team=null;p.ready=false;
          this.send(side,{t:'error',msg:'始源祝福尚未同步，請重新進入房間。'});return this.lobby();
        }
        if(!originsMatch(msg.team,p.origins)){
          p.team=null;p.ready=false;
          this.send(side,{t:'error',msg:'夥伴資料尚未同步，請重新進入房間。'});return this.lobby();
        }
        p.team = msg.team.map((e) => ({ ...e })); p.ready = false;
        return this.lobby();
      }
      case 'ready':
        if (this.phase !== 'lobby') return;
        p.ready = !!msg.ready && !!p.team;
        this.lobby();
        if (this.players.every((q) => q?.ready && q.team)) this.start();
        return;
      case 'act': return this.act(side, msg.action);
      case 'force': return this.force(side, msg.to);
      case 'forfeit': if (this.phase === 'act' || this.phase === 'force') this.end(other(side), 'forfeit'); return;
      case 'rematch':
        if (this.phase !== 'over') return;
        this.phase = 'lobby'; this.state = null;
        for (const q of this.players) if (q) q.ready = false;
        return this.lobby();
      default: return;
    }
  }

  // ── 對戰流程 ──
  private start() {
    const [a, b] = this.players as [Player, Player];
    this.state = startPvpBattle(this.clock.seed(), [a.name, b.name], [a.team!, b.team!], this.settings);
    this.phase = 'act'; this.pending = [null, null]; this.seen = [[], []];
    this.bags = [{ ...this.settings.items }, { ...this.settings.items }];
    this.armTimer();
    for (const side of [0, 1] as SideId[]) this.send(side, { t: 'start', state: this.viewFor(side), deadline: this.deadline, settings: this.settings, items: this.bags[side] });
  }

  private armTimer() {
    if (this.timer) this.clock.clear(this.timer);
    this.deadline = this.clock.now() + PVP_TURN_SECONDS * 1000;
    this.timer = this.clock.set(() => this.timeout(), PVP_TURN_SECONDS * 1000);
  }

  /** 時間到：還沒選的自動用第一招／第一隻還能戰鬥的 */
  private timeout() {
    const s = this.state; if (!s) return;
    if (this.phase === 'act') for (const side of [0, 1] as SideId[]) if (!this.pending[side]) this.pending[side] = autoAction(s, side);
    if (this.phase === 'force') for (const side of [0, 1] as SideId[]) if (s.needSwitch[side] && this.picks[side] == null) this.picks[side] = aiForcedSwitch(s, side);
    this.advance();
  }

  private act(side: SideId, raw: unknown) {
    const s = this.state; if (!s || this.phase !== 'act' || this.pending[side]) return;
    if (volOf(s, side).stopTurn === s.turn) {
      this.pending[side] = { type: 'pass' };
      this.advance(); return;
    }
    // 強制普攻先於道具扣庫存和換人驗證，舊客戶端也不會白白消耗道具。
    const a = godHandBasicAction(s, side) ?? sanitizeAction(raw);
    if (!a) return this.send(side, { t: 'error', msg: '行動不正確' });
    const sd = s.sides[side];
    if (a.type === 'skill' && a.replacement !== undefined &&
        (!skillFor(active(s, side), a.slot, s).fx?.pivot || pivotIndex(s, side, a.replacement) < 0)) {
      return this.send(side, { t: 'error', msg: '不能換成這隻' });
    }
    if (a.type === 'switch' && ((volOf(s, side).bindUntil ?? 0) >= s.turn || a.to === sd.active || !(sd.team[a.to]?.hp > 0))) return this.send(side, { t: 'error', msg: '不能換成這隻' });
    if (a.type === 'skill' && (a.slot === -3 || a.slot === MOXU_TRANSFORM_SLOT) && !canAfford(s, side, a.slot)) return this.send(side, { t: 'error', msg: gelUltBlock(s,side) ?? '大招能量還沒集滿' });
    if (a.type === 'skill' && a.slot === WILL && !canAfford(s,side,WILL)) return this.send(side,{t:'error',msg:'無法發動生命傳承'});
    if (a.type === 'item') {
      const left = this.bags[side][a.item] ?? 0, tm = sd.team[a.target];
      if (left <= 0) return this.send(side, { t: 'error', msg: `${ITEMS[a.item].name}已經用完了` });
      if (!tm || (ITEMS[a.item].revive ? tm.hp > 0 || sd.vol[tm.uid].sacrificed : tm.hp <= 0)) return this.send(side, { t: 'error', msg: '不能對這隻使用' });
      this.bags[side][a.item] = left - 1;
    }
    this.pending[side] = a.type === 'skill' && a.slot >= 0 && !canAfford(s, side, a.slot) ? { type: 'skill', slot: -1 } : a;
    this.send(side, { t: 'waiting', opponentDone: !!this.pending[other(side)] });
    const picked = this.pending[side]!;
    const forecast = volOf(s, other(side)).peekTurn === s.turn
      ? { turn: s.turn, name: picked.type === 'skill' ? skillFor(active(s, side), picked.slot, s).name : picked.type === 'switch' ? '換人' : '道具' }
      : undefined;
    this.send(other(side), { t: 'waiting', opponentDone: true, forecast });
    this.advance();
  }

  private force(side: SideId, to: number) {
    const s = this.state; if (!s || this.phase !== 'force' || !s.needSwitch[side] || this.picks[side] != null) return;
    const sd = s.sides[side];
    if (!Number.isInteger(to) || !(sd.team[to]?.hp > 0)) return this.send(side, { t: 'error', msg: '不能派這隻上場' });
    this.picks[side] = to;
    this.advance();
  }

  private advance() {
    const s = this.state; if (!s) return;
    if (this.phase === 'act') {
      if (!this.pending[0] || !this.pending[1]) return;
      const evs = resolveTurn(s, this.pending as [Action, Action]);
      this.pending = [null, null];
      this.after(evs);
    } else if (this.phase === 'force') {
      if ([0, 1].some((sd) => s.needSwitch[sd] && this.picks[sd] == null)) return;
      const evs: BEvent[] = [];
      for (const sd of [0, 1] as SideId[]) if (s.needSwitch[sd]) evs.push(...forcedSwitch(s, sd, this.picks[sd]!));
      this.picks = [null, null];
      this.after(evs);
    }
  }

  private after(evs: BEvent[]) {
    const s = this.state!;
    // 沒有回合上限：打到一方全倒、認輸或斷線為止
    this.phase = s.over ? 'over' : s.needSwitch[0] || s.needSwitch[1] ? 'force' : 'act';
    if (!s.over) this.armTimer();
    this.broadcast(evs);
    if (s.over) this.end(s.over.winner, 'ko');
  }

  private broadcast(evs: BEvent[]) {
    // 這回合中途換上場（例如上場後馬上倒下）的也算揭露過
    for (const e of evs) if (e.t === 'switch' && !this.seen[e.side].includes(e.index)) this.seen[e.side].push(e.index);
    for (const side of [0, 1] as SideId[]) this.send(side, { t: 'update', events: viewEvents(evs, side), state: this.viewFor(side), deadline: this.deadline, items: this.bags[side] });
  }

  private end(winner: SideId | null, reason: 'ko' | 'forfeit' | 'left') {
    if (this.timer) this.clock.clear(this.timer);
    this.timer = null; this.phase = 'over';
    for (const side of [0, 1] as SideId[]) this.send(side, { t: 'end', result: winner == null ? 'draw' : winner === side ? 'win' : 'lose', reason, wager: this.settings.wager });
  }

  // ── 小工具 ──
  /** 依這一方的視角送戰況：先記下雙方目前在場的夥伴，再把對手沒上場過的藏起來 */
  private viewFor(side: SideId): BattleState {
    const s = this.state!;
    for (const k of [0, 1] as SideId[]) if (!this.seen[k].includes(s.sides[k].active)) this.seen[k].push(s.sides[k].active);
    return view(s, side, this.seen[other(side)]);
  }
  private lobby() {
    for (const side of [0, 1] as SideId[]) {
      this.send(side, { t: 'lobby', lobby: { titles: this.players.map(p => p?.title ?? null), code: this.code, you: side, names: [this.players[0]?.name ?? null, this.players[1]?.name ?? null], settings: this.settings, ready: [!!this.players[0]?.ready, !!this.players[1]?.ready], hasTeam: [!!this.players[0]?.team, !!this.players[1]?.team] } });
    }
  }
  private send(side: SideId, msg: ServerMsg) { try { this.players[side]?.conn?.send(msg); } catch { /* 連線已斷 */ } }
}
const other = (s: SideId): SideId => (s === 0 ? 1 : 0);

// 每隻始祖都要對得上伺服器發出的紀錄，改存檔換結晶或重複上場都不行。
export function originsMatch(team:PvpEntry[],allowed:Map<string,string[]>){
  const used=new Set<string>();
  for(const e of team){
    if(e.form!==ORIGIN)continue;
    if(!e.bayId||used.has(e.bayId)||!sameMaterials(allowed.get(e.bayId),e.materials))return false;
    used.add(e.bayId);
  }
  return true;
}
export function blessingsMatch(team:PvpEntry[],allowed:Map<string,string>){
  const used=new Set<string>();
  for(const e of team){
    if(e.blessed!==true)continue;
    if(!e.bayId||allowed.get(e.bayId)!==e.form||used.has(e.bayId))return false;
    used.add(e.bayId);
  }
  return true;
}
