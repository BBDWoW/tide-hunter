// 連線對戰的房間＋裁判：兩個假玩家完整打一場、逾時自動出招、認輸、斷線重連、不合法的隊伍。用法：npx tsx tools/sim/pvp.ts
import assert from 'node:assert/strict';
import { active, godHandLockedAction, godHandStealableSlots, aiChoose, battleMaxHp, changeStat, healingAmount, resolveTurn, volOf, type BattleState, type SideId } from '../../src/game/battle';
import { energyWarning, teamEntries, entryOf, defaultSkills } from '../../src/game/pvpLocal';
import { autoAction, checkTeam, checkEntry, DEFAULT_SETTINGS, learnableSkills, pvpBasic, PVP_PROTOCOL, startPvpBattle, view, type PvpEntry, type ServerMsg } from '../../src/game/pvp';
import { loadMeta } from '../../src/game/meta';
import { PvpRoom, type PvpClock } from '../../src/game/pvpRoom';

// 手動控制的時鐘：測逾時不用真的等
function fakeClock(): PvpClock & { tick(ms: number): void } {
  let t = 0, id = 0; const timers = new Map<number, { at: number; fn: () => void }>();
  return {
    now: () => t, seed: () => 12345,
    set: (fn, ms) => { timers.set(++id, { at: t + ms, fn }); return id; },
    clear: (k) => { timers.delete(k as number); },
    tick(ms) { t += ms; for (const [k, v] of [...timers]) if (v.at <= t) { timers.delete(k); v.fn(); } },
  };
}
const entry = (form: string, level = 30): PvpEntry => {
  const basic = pvpBasic(form, level);
  return { form, skills: [basic, ...learnableSkills(form, level).filter((id) => id !== basic).slice(-3)] };
};
const VER = 'test';

interface Bot { side: SideId | null; inbox: ServerMsg[]; state: BattleState | null; ended: ServerMsg | null; auto: boolean }
function bot(room: PvpRoom, name: string, token: string, auto = true, exclusive = false) {
  const b: Bot = { side: null, inbox: [], state: null, ended: null, auto };
  const conn = {
    send(m: ServerMsg) {
      b.inbox.push(m);
      if (m.t === 'start' || m.t === 'update') b.state = m.state;
      if (m.t === 'end') b.ended = m;
      if (!b.auto || !b.state || b.ended || (m.t !== 'start' && m.t !== 'update')) return;
      // 自己永遠是 side 0；輪到我就出手（用 queueMicrotask 模擬網路延遲，避免在對方的處理中重入）
      const s = b.state;
      queueMicrotask(() => {
        if (b.ended || b.state !== s || b.side == null) return;
        if (s.needSwitch[0]) room.message(b.side, { t: 'force', to: s.sides[0].team.findIndex((x) => x.hp > 0) });
        else if (!s.needSwitch[1]) room.message(b.side, { t: 'act', turn: s.turn, action: aiChoose(s, 0) });
      });
    },
  };
  const join = () => { b.side = room.connect(conn, { t: 'hello', name, ver: VER, proto: PVP_PROTOCOL, token }, exclusive); return b.side; };
  return { b, conn, join };
}
const flush = () => new Promise((r) => setTimeout(r, 0));
async function settle(clock: ReturnType<typeof fakeClock>, until: () => boolean, max = 5000) {
  for (let i = 0; i < max && !until(); i++) { await flush(); if (i % 50 === 49) clock.tick(1000); }
}

// 1. 完整打一場：雙方都看到自己是 side 0、結果一勝一敗
{
  // 客方指定第三個位置交接，兩端以各自視角同步。不能把招式傳給自己。
  const room = new PvpRoom('4512', VER, fakeClock());
  const A = bot(room, '甲', 'a1', false), B = bot(room, '乙', 'b1', false);
  A.join(); B.join();
  room.message(0, {t:'settings',settings:{level:30,size:3,wager:0}});
  for (const side of [0,1] as const) {
    room.message(side,{t:'team',team:[{form:'gull2',skills:['peck','baton','waterpulse','featherblade']},entry('grass1'),entry('fire1')]});
  }
  room.message(0,{t:'ready',ready:true}); room.message(1,{t:'ready',ready:true});
  assert.equal(room.phase,'act');
  const slot = active(B.b.state!,0).skills.indexOf('baton');
  assert.ok(slot>=0);
  room.message(1,{t:'act',turn:1,action:{type:'skill',slot,replacement:0}});
  assert.equal(B.b.inbox.at(-1)?.t,'error');
  room.message(1,{t:'act',turn:1,action:{type:'skill',slot,replacement:2}});
  room.message(0,{t:'act',turn:1,action:{type:'switch',to:1}});
  assert.equal(active(B.b.state!,0).form,'fire1');
  assert.equal(active(A.b.state!,1).form,'fire1');
}
{
  const clock = fakeClock(), room = new PvpRoom('1234', VER, clock);
  const A = bot(room, '小明', 'ta'), B = bot(room, '小華', 'tb');
  assert.equal(A.join(), 0); assert.equal(B.join(), 1);
  room.message(0, { t: 'settings', settings: { level: 20, size: 3, wager: 50 } });
  room.message(0, { t: 'team', team: [entry('dragon', 20), entry('walrus', 20), entry('fire1', 20)] });
  room.message(1, { t: 'team', team: [entry('thunderfang', 20), entry('water1', 20), entry('grass1', 20)] });
  room.message(0, { t: 'ready', ready: true }); room.message(1, { t: 'ready', ready: true });
  assert.equal(room.phase, 'act');
  assert.equal(A.b.state!.sides[0].name, '小明'); assert.equal(B.b.state!.sides[0].name, '小華');
  assert(active(A.b.state!, 0).uid.startsWith('p0')); assert(active(B.b.state!, 0).uid.startsWith('p1'));
  assert(A.b.state!.sides[0].team.every((m) => m.lv === 20));
  // 開場：對手只看得到第一隻，後面兩隻是佔位資料（不送種類與技能）
  { const foe = A.b.state!.sides[1].team; assert(!foe[0].hidden && foe[0].form === 'thunderfang'); assert(foe.slice(1).every((m) => m.hidden && m.form !== 'water1' && m.form !== 'grass1' && m.skills.length === 0), '開場就把對手後排送出去了'); }
  // 開打後雙方自動出手
  queueMicrotask(() => { A.conn.send(A.b.inbox.find((m) => m.t === 'start')!); B.conn.send(B.b.inbox.find((m) => m.t === 'start')!); });
  await settle(clock, () => !!A.b.ended && !!B.b.ended);
  assert(A.b.ended && B.b.ended, '對戰沒有結束');
  const ra = (A.b.ended as Extract<ServerMsg, { t: 'end' }>).result, rb = (B.b.ended as Extract<ServerMsg, { t: 'end' }>).result;
  assert(ra === 'draw' ? rb === 'draw' : ra !== rb, `結果不對：${ra} / ${rb}`);
  assert.equal((A.b.ended as Extract<ServerMsg, { t: 'end' }>).wager, 50);
  // 每次更新，自己的出場夥伴一定是自己隊伍的
  for (const m of A.b.inbox) if (m.t === 'update') assert(m.state.sides[0].team.every((x) => x.uid.startsWith('p0')));
  for (const m of B.b.inbox) if (m.t === 'update') assert(m.state.sides[0].team.every((x) => x.uid.startsWith('p1')));
  // 整場下來：送出的對手夥伴，只有上場過（出現在換人事件或在場）的才有真資料
  for (const bt of [A.b, B.b]) {
    const seen = new Set<number>();
    for (const m of bt.inbox) {
      if (m.t !== 'start' && m.t !== 'update') continue;
      if (m.t === 'update') for (const e of m.events) if (e.t === 'switch' && e.side === 1) seen.add(e.index);
      seen.add(m.state.sides[1].active);
      m.state.sides[1].team.forEach((x, i) => assert.equal(!!x.hidden, !seen.has(i), `第 ${i} 隻揭露狀態不對`));
    }
  }
  console.log(`完整對戰：${ra}／${rb}，${A.b.state!.turn - 1} 回合`);
}

// 2. 逾時：沒出招的人自動用第一招
{
  const clock = fakeClock(), room = new PvpRoom('2222', VER, clock);
  const A = bot(room, 'A', 'a', false), B = bot(room, 'B', 'b', false);
  A.join(); B.join();
  room.message(0, { t: 'settings', settings: { level: 30, size: 1, wager: 0 } });
  room.message(0, { t: 'team', team: [entry('dragon')] }); room.message(1, { t: 'team', team: [entry('walrus')] });
  room.message(0, { t: 'ready', ready: true }); room.message(1, { t: 'ready', ready: true });
  room.message(0, { t: 'act', turn: 1, action: { type: 'skill', slot: 0 } });
  const before = A.b.inbox.filter((m) => m.t === 'update').length;
  clock.tick(31_000);
  assert(A.b.inbox.filter((m) => m.t === 'update').length > before, '逾時沒有自動出招');
  console.log('逾時自動出招通過');
}

// 3. 認輸、斷線重連、斷線不回來判輸
{
  const clock = fakeClock(), room = new PvpRoom('3333', VER, clock);
  const A = bot(room, 'A', 'a', false), B = bot(room, 'B', 'b', false);
  A.join(); B.join();
  room.message(0, { t: 'settings', settings: { level: 30, size: 1, wager: 10 } });
  room.message(0, { t: 'team', team: [entry('dragon')] }); room.message(1, { t: 'team', team: [entry('walrus')] });
  room.message(0, { t: 'ready', ready: true }); room.message(1, { t: 'ready', ready: true });
  room.disconnect(1);
  assert(A.b.inbox.some((m) => m.t === 'opponentAway'));
  assert.equal(B.join(), 1, '同一個 token 應該能重連回原本的位置');
  assert(A.b.inbox.some((m) => m.t === 'opponentBack'));
  assert(B.b.inbox.filter((m) => m.t === 'start').length >= 2, '重連後要收到目前的戰況');
  room.disconnect(1); clock.tick(61_000);
  assert.equal((A.b.ended as Extract<ServerMsg, { t: 'end' }>)?.result, 'win');
  assert.equal((A.b.ended as Extract<ServerMsg, { t: 'end' }>)?.reason, 'left');
  // 再來一場，這次認輸
  room.message(0, { t: 'rematch' }); B.join(); B.b.ended = null; A.b.ended = null;
  room.message(0, { t: 'ready', ready: true }); room.message(1, { t: 'ready', ready: true });
  assert.equal(room.phase, 'act');
  room.message(0, { t: 'forfeit' });
  assert.equal((B.b.ended as Extract<ServerMsg, { t: 'end' }>)?.result, 'win');
  console.log('斷線重連、斷線判輸、認輸通過');
}

// 4. 不合法的隊伍、版本不同、房間滿了
{
  const clock = fakeClock(), room = new PvpRoom('4444', VER, clock);
  const A = bot(room, 'A', 'a', false); A.join();
  room.message(0, { t: 'settings', settings: { level: 10, size: 1, wager: 0 } });
  room.message(0, { t: 'team', team: [{ form: 'dragon', skills: [pvpBasic('dragon', 10), 'blaze'] }] });
  assert(A.b.inbox.some((m) => m.t === 'error' && m.msg.includes('學不會')), '學不會的技能應該被擋下');
  // 事件專用的隱藏角色不能上場；專屬配發的神之手夥伴、默旭可以
  room.message(0, { t: 'team', team: [{ form: 'godhand', skills: ['gh_toss'] }] });
  assert(A.b.inbox.some((m) => m.t === 'error' && m.msg.includes('不能上場')), '神之手（事件版）不能上場');
  room.message(0, { t: 'team', team: [{ form: 'tide_moxu_phase2', skills: ['tackle'] }] });
  assert(A.b.inbox.filter((m) => m.t === 'error' && m.msg.includes('不能上場')).length >= 2, '默旭第三形態不能直接上場');
  // 專屬夥伴：沒授權不能上場，授權帳號可以
  assert.match(checkEntry(entry('tide_moxu', 10), 10) ?? '', /不能上場/, '沒授權不能帶默旭');
  assert.match(checkEntry(entry('godhand_companion', 10), 10) ?? '', /不能上場/, '沒授權不能帶神之手');
  assert.equal(checkEntry(entry('tide_moxu', 10), 10, true), null, '授權帳號可以帶默旭');
  assert.equal(checkEntry(entry('godhand_companion', 10), 10, true), null, '授權帳號可以帶神之手');
  room.message(0, { t: 'team', team: [entry('tide_moxu', 10)] });
  assert(A.b.inbox.some((m) => m.t === 'error' && m.msg.includes('不能上場')), '房間裡沒授權的玩家送默旭要被擋');
  room.message(0, { t: 'team', team: [entry('dragon', 10), entry('walrus', 10)] });
  assert(A.b.inbox.some((m) => m.t === 'error' && m.msg.includes('要選 1 隻')));
  const inbox: ServerMsg[] = [];
  assert.equal(room.connect({ send: (m) => inbox.push(m) }, { t: 'hello', name: 'X', ver: 'old', proto: PVP_PROTOCOL, token: 'x' }), null);
  assert(inbox.some((m) => m.t === 'error' && m.msg.includes('版本')));
  const B = bot(room, 'B', 'b', false); B.join();
  const C: ServerMsg[] = [];
  assert.equal(room.connect({ send: (m) => C.push(m) }, { t: 'hello', name: 'C', ver: VER, proto: PVP_PROTOCOL, token: 'c' }), null);
  assert(C.some((m) => m.t === 'error' && m.msg.includes('滿')));
  console.log('隊伍檢查、版本檢查、房間人數通過');
}
// 5. 道具與裝備：用一個少一個、用完不能再用、不能帶裝備的房間會擋下
{
  const clock = fakeClock(), room = new PvpRoom('5555', VER, clock);
  const A = bot(room, 'A', 'a', false), B = bot(room, 'B', 'b', false); A.join(); B.join();
  room.message(0, { t: 'settings', settings: { level: 30, size: 2, wager: 0, items: { potion: 1 }, held: false } });
  room.message(0, { t: 'team', team: [{ ...entry('dragon'), held: 'sharpfang' }, entry('walrus')] });
  assert(A.b.inbox.some((m) => m.t === 'error' && m.msg.includes('攜帶道具')), '不能帶裝備的房間應該擋下');
  room.message(0, { t: 'team', team: [entry('dragon'), entry('walrus')] }); room.message(1, { t: 'team', team: [entry('fire1'), entry('grass1')] });
  room.message(0, { t: 'ready', ready: true }); room.message(1, { t: 'ready', ready: true });
  const start = A.b.inbox.find((m) => m.t === 'start') as Extract<ServerMsg, { t: 'start' }>;
  assert.equal(start.items.potion, 1); assert.equal(start.items.revive ?? 0, 0);
  room.message(0, { t: 'act', turn: 1, action: { type: 'item', item: 'potion', target: 0 } });
  room.message(1, { t: 'act', turn: 1, action: { type: 'skill', slot: 0 } });
  const up = [...A.b.inbox].reverse().find((m) => m.t === 'update') as Extract<ServerMsg, { t: 'update' }>;
  assert.equal(up.items.potion, 0, '用了道具應該少一個');
  room.message(0, { t: 'act', turn: 2, action: { type: 'item', item: 'potion', target: 0 } });
  assert(A.b.inbox.some((m) => m.t === 'error' && m.msg.includes('用完')), '用完的道具不能再用');
  // 帶裝備的房間：攜帶道具會生效
  const room2 = new PvpRoom('5556', VER, clock), C = bot(room2, 'C', 'c', false), D = bot(room2, 'D', 'd', false); C.join(); D.join();
  room2.message(0, { t: 'settings', settings: { level: 30, size: 1, wager: 0, items: {}, held: true } });
  room2.message(0, { t: 'team', team: [{ ...entry('dragon'), held: 'sharpfang' }] }); room2.message(1, { t: 'team', team: [entry('walrus')] });
  room2.message(0, { t: 'ready', ready: true }); room2.message(1, { t: 'ready', ready: true });
  assert.equal(room2.state!.sides[0].team[0].held, 'sharpfang');
  console.log('道具數量與裝備設定通過');
}

// 6. 霸主可以上場；沒有回合上限；第 20 回合起雙方回復量都減半
{
  const clock = fakeClock(), room = new PvpRoom('6666', VER, clock);
  const A = bot(room, 'A', 'a', false), B = bot(room, 'B', 'b', false); A.join(); B.join();
  room.message(0, { t: 'settings', settings: { level: 30, size: 1, wager: 0, items: { potion: 5 }, held: true } });
  room.message(0, { t: 'team', team: [entry('whale')] }); room.message(1, { t: 'team', team: [entry('void_star_dragon')] });
  assert(!A.b.inbox.some((m) => m.t === 'error'), '霸主、守護者應該可以上場');
  room.message(0, { t: 'ready', ready: true }); room.message(1, { t: 'ready', ready: true });
  const s = room.state!;
  s.turn = 150; // 超過以前的 100 回合也不會結束
  for (const sd of [0, 1] as const) { const m = s.sides[sd].team[0]; m.hp = 1; }
  room.message(0, { t: 'act', turn: 150, action: { type: 'item', item: 'potion', target: 0 } });
  room.message(1, { t: 'act', turn: 150, action: { type: 'item', item: 'potion', target: 0 } });
  assert(!A.b.ended, '第 150 回合不應該因為回合數結束');
  const heals = (A.b.inbox.filter((m) => m.t === 'update').pop() as Extract<ServerMsg, { t: 'update' }>).events.filter((e) => e.t === 'item');
  const st = room.state!;
  for (const e of heals) { if (e.t !== 'item') continue; const full = Math.floor(e.max * 0.5); assert(e.hp - e.from <= Math.ceil(full / 2) + 1, '第 20 回合後雙方回復都要減半'); }
  assert.equal(heals.length, 2); void st;
  console.log('霸主上場、沒有回合上限、雙方回復減半通過');
}

console.log('連線對戰檢查全部通過');

// 自由配招、長局傷害、回復及同時倒下透過雙方視角驗證。
{
  const a = entry('dragon'), b = entry('walrus');
  assert.equal(checkEntry(a, 30), null);
  const bay = { id: 'd', form: a.form, root: a.form, bond: 0, legacy: null, evoMemory: [] };
  assert.equal(defaultSkills(bay, 30)[0], a.skills[0]);
  const moved = [...a.skills.slice(1), a.skills[0]];
  assert.deepEqual(entryOf(bay, moved, 30).skills, moved);
  const custom = learnableSkills(a.form, 30).filter(id => id !== a.skills[0]).slice(0, 4);
  const free = entryOf(bay, custom, 30);
  assert.deepEqual(free.skills, custom);
  const settings = { ...DEFAULT_SETTINGS, size: 1, level: 30 };
  for (const fair of [true, false]) {
    const st = { ...settings, fair };
    assert.equal(checkTeam([free], st), null);
    const match = startPvpBattle(123, ['A', 'B'], [[free], [{ ...a, skills: moved }]], st);
    assert.deepEqual(active(match, 0).skills, custom);
    assert(godHandStealableSlots(match, active(match, 0)).some(x => x.slot === 0));
    volOf(match, 1).godHandBasicLock = true;
    assert.deepEqual(godHandLockedAction(match, 1, { type: 'pass' }), { type: 'skill', slot: moved.length - 1 });
    volOf(match, 0).energy = 0;
    assert.deepEqual(autoAction(match, 0), { type: 'skill', slot: -1 });
    resolveTurn(match, [autoAction(match, 0), { type: 'pass' }]);
    assert.equal(match.turn, 2);
  }
  const hand = { form: 'godhand_companion', skills: ['gh_toss', 'gh_fire', 'counterscale'] };
  assert.equal(checkTeam([hand], settings, true), null);
  assert.deepEqual(active(startPvpBattle(123, ['A', 'B'], [[hand], [free]], settings), 0).skills, hand.skills);
  assert(checkTeam([{ ...free, legacy: 'blaze', skills: ['blaze'] }], { ...settings, fair: true }));
  assert(checkEntry({ ...free, skills: [custom[0], custom[0]] }, 30));
  const s = startPvpBattle(123, ['A', 'B'], [[a], [b]], { ...DEFAULT_SETTINGS, size: 1 });
  const original = [active(s, 0).hp, active(s, 1).hp];
  for (const stat of ['atk', 'def', 'spd'] as const) {
    changeStat(s, 0, stat, 20, []);
    assert.equal(volOf(s, 0).stages[stat], 5);
    const capped: import('../../src/game/battle').BEvent[] = [];
    changeStat(s, 0, stat, 1, capped);
    assert(!capped.some((e) => e.t === 'stat'));
  }
  const pass = { type: 'pass' } as const;
  s.turn = 50;
  resolveTurn(s, [pass, pass]);
  assert.deepEqual([active(s, 0).hp, active(s, 1).hp], original);
  resolveTurn(s, [pass, pass]);
  for (const side of [0, 1] as const) assert.equal(active(s, side).hp, original[side] - Math.floor(original[side] * .05));
  for (const side of [0, 1] as const) active(s, side).hp = 1;
  s.turn = 60;
  for (const side of [0, 1] as const) assert.equal(healingAmount(s, side, active(s, side), 40), 15); // 第 60 回合為退潮，持久戰減半後再乘 75%。
  s.turn = 61;
  for (const side of [0, 1] as const) assert.equal(healingAmount(s, side, active(s, side), 40), 10);
  const events = resolveTurn(s, [pass, pass]);
  assert.equal(s.over?.winner, null);
  assert.equal(view(s, 1).over?.winner, null);
  assert.equal(events.filter((e) => e.t === 'faint').length, 2);
}

// 伺服器以當下 HP 結算藥膏，且換人後雙方視角都保留正確的出場位置。
{
  const a = entry('walrus'), b = entry('dragon');
  const s = startPvpBattle(123, ['A', 'B'], [[a, b], [b, a]], { ...DEFAULT_SETTINGS, size: 2 });
  const m = active(s, 0), max = battleMaxHp(s, 0);
  m.hp = max - 20;
  const events = resolveTurn(s, [{ type: 'item', item: 'potion', target: 0 }, { type: 'switch', to: 1 }]);
  const recovered = events.find((e) => e.t === 'item' && e.side === 0);
  assert(recovered && recovered.from === max - 20 && recovered.hp === max);
  assert.equal(active(s, 1).form, 'walrus');
  assert.equal(active(view(s, 1), 0).form, 'walrus');
}

// 專屬夥伴（神之手夥伴、潮汐・默旭）透過真正的房間打完整場：兩邊都看得到、打得完、結果一勝一敗。
{
  const pairs: [string, string][] = [['tide_moxu', 'godhand_companion'], ['godhand_companion', 'dragon'], ['tide_moxu', 'walrus'], ['godhand_companion', 'godhand_companion'], ['tide_moxu', 'tide_moxu']];
  let n = 0;
  for (const [fa, fb] of pairs) for (const size of [1, 3]) {
    const clock = fakeClock(), room = new PvpRoom(String(5000 + n), VER, clock);
    const A = bot(room, 'A', 'ea' + n, true, true), B = bot(room, 'B', 'eb' + n, true, true);
    A.join(); B.join();
    room.message(0, { t: 'settings', settings: { level: 30, size, wager: 0 } });
    const team = (f: string) => [entry(f, 30), entry('dragon', 30), entry('walrus', 30)].slice(0, size);
    room.message(0, { t: 'team', team: team(fa) }); room.message(1, { t: 'team', team: team(fb) });
    assert(!A.b.inbox.some((m) => m.t === 'error'), `${fa} 被擋下：${JSON.stringify(A.b.inbox.find((m) => m.t === 'error'))}`);
    assert(!B.b.inbox.some((m) => m.t === 'error'), `${fb} 被擋下`);
    room.message(0, { t: 'ready', ready: true }); room.message(1, { t: 'ready', ready: true });
    assert.equal(room.phase, 'act', `${fa} vs ${fb} 沒有開打`);
    assert.equal(active(A.b.state!, 0).form, fa); assert.equal(active(B.b.state!, 0).form, fb);
    queueMicrotask(() => { A.conn.send(A.b.inbox.find((m) => m.t === 'start')!); B.conn.send(B.b.inbox.find((m) => m.t === 'start')!); });
    await settle(clock, () => !!A.b.ended && !!B.b.ended, 20000);
    assert(A.b.ended && B.b.ended, `${fa} vs ${fb}（${size}v${size}）沒有結束`);
    n++;
  }
  console.log(`專屬夥伴對戰 ${n} 場都正常開打並結束`);
}

// 帳號授權：只有授權帳號、而且登入憑證有效，才能帶專屬夥伴；驗證中送來的訊息會照順序處理。
{
  const { accountAuthorizer, attach } = await import('../../server/hub');
  const { handleAccount, memoryStore, normName, tokenOwner } = await import('../../server/accounts');
  const stores = new Map<string, ReturnType<typeof memoryStore>>();
  const reg = async (name: string) => { const st = memoryStore(); stores.set(normName(name), st); return String((await handleAccount(st, 'register', { name, password: 'abc123' }, null)).body.token); };
  const gift = await reg('30972738'), other = await reg('小明');
  const authorize = accountAuthorizer('30972738', async (owner, token) => {
    const st = stores.get(owner); if (!st) return null;
    const r = await handleAccount(st, 'check', {}, token);
    return r.status === 200 ? String(r.body.name) : null;
  }, tokenOwner, normName);
  assert.equal(await authorize(gift), true, '授權帳號的憑證');
  assert.equal(await authorize(other), false, '其他帳號');
  assert.equal(await authorize(undefined), false, '沒登入');
  assert.equal(await authorize('30972738.deadbeef'), false, '假造的憑證');
  assert.equal(await accountAuthorizer(undefined, async () => '30972738', tokenOwner, normName)(gift), false, '沒設定授權帳號時誰都不行');
  await handleAccount(stores.get('30972738')!, 'logout', {}, gift);
  assert.equal(await authorize(gift), false, '登出後的憑證失效');
  const gift2 = String((await handleAccount(stores.get('30972738')!, 'login', { name: '30972738', password: 'abc123' }, null)).body.token);

  // 透過 attach 走完整流程：hello 之後馬上送隊伍（驗證還沒完成時要排隊）
  for (const [token, expectOk] of [[gift2, true], [other, false]] as const) {
    const room = new PvpRoom('7' + (expectOk ? '001' : '002'), VER, fakeClock());
    const out: ServerMsg[] = [];
    const h = attach(room, { send: (d) => out.push(JSON.parse(d)), close: () => {} }, true, authorize);
    h.onMessage(JSON.stringify({ t: 'hello', name: 'A', ver: VER, proto: PVP_PROTOCOL, token: 'dev' + expectOk, auth: token }));
    h.onMessage(JSON.stringify({ t: 'settings', settings: { level: 30, size: 1, wager: 0 } }));
    h.onMessage(JSON.stringify({ t: 'team', team: [entry('tide_moxu', 30)] }));
    for (let i = 0; i < 20; i++) await flush();
    const rejected = out.some((m) => m.t === 'error' && m.msg.includes('不能上場'));
    assert.equal(rejected, !expectOk, expectOk ? '授權帳號的默旭應該可以上場' : '其他帳號的默旭應該被擋');
    if (expectOk) assert.equal(room.players[0]?.team?.[0].form, 'tide_moxu');
  }
  console.log('專屬夥伴帳號授權通過（授權帳號可以、其他帳號／假憑證／登出後都不行）');
}

// 專屬默旭在連線對戰：兩個大招都能用（五海歸一；日月御潮・覺醒 → 第三形態 → 日月同天）。雙方位置都要測。
{
  const { MOXU_TRANSFORM_SLOT, MOXU_ASCENDED } = await import('../../src/data/moxu');
  const { hasUlt, ultReady } = await import('../../src/game/battleUlt');
  for (const mySide of [0, 1] as const) {
    const clock = fakeClock(), room = new PvpRoom('80' + mySide + '1', VER, clock);
    const A = bot(room, 'A', 'ma' + mySide, false, true), B = bot(room, 'B', 'mb' + mySide, false, true);
    A.join(); B.join();
    room.message(0, { t: 'settings', settings: { level: 30, size: 1, wager: 0 } });
    room.message(mySide, { t: 'team', team: [entry('tide_moxu', 30)] });
    room.message(mySide === 0 ? 1 : 0, { t: 'team', team: [entry('walrus', 30)] });
    room.message(0, { t: 'ready', ready: true }); room.message(1, { t: 'ready', ready: true });
    assert.equal(room.phase, 'act');
    const s = room.state!;
    const moxu = active(s, mySide);
    assert(moxu.moxuGift, '連線對戰的默旭要是專屬版');
    assert(hasUlt(s, mySide), `默旭在第 ${mySide + 1} 位時也要有大招`);
    moxu.ult = 100;
    assert(ultReady(s, mySide));
    const me = mySide === 0 ? A : B, foe = mySide === 0 ? B : A;
    me.b.inbox.length = 0;
    room.message(mySide, { t: 'act', turn: s.turn, action: { type: 'skill', slot: MOXU_TRANSFORM_SLOT } });
    assert(!me.b.inbox.some((m) => m.t === 'error'), `覺醒被拒絕：${JSON.stringify(me.b.inbox.find((m) => m.t === 'error'))}`);
    room.message(mySide === 0 ? 1 : 0, { t: 'act', turn: s.turn, action: { type: 'skill', slot: 1 } });
    assert.equal(active(room.state!, mySide).form, MOXU_ASCENDED, '覺醒後要變成第三形態');
    // 第三形態再集滿能量，可以放第三形態的大招
    active(room.state!, mySide).ult = 100;
    me.b.inbox.length = 0;
    room.message(mySide, { t: 'act', turn: room.state!.turn, action: { type: 'skill', slot: -3 } });
    assert(!me.b.inbox.some((m) => m.t === 'error'), '第三形態大招被拒絕');
    // 沒集滿能量時送覺醒要被擋
    const s2 = room.state!;
    room.message(mySide === 0 ? 1 : 0, { t: 'act', turn: s2.turn, action: { type: 'skill', slot: 1 } });
    void foe;
  }
  // 能量不夠時送覺醒會被伺服器擋下
  {
    const room = new PvpRoom('8099', VER, fakeClock());
    const A = bot(room, 'A', 'mz', false, true), B = bot(room, 'B', 'my', false, true);
    A.join(); B.join();
    room.message(0, { t: 'settings', settings: { level: 30, size: 1, wager: 0 } });
    room.message(0, { t: 'team', team: [entry('tide_moxu', 30)] }); room.message(1, { t: 'team', team: [entry('walrus', 30)] });
    room.message(0, { t: 'ready', ready: true }); room.message(1, { t: 'ready', ready: true });
    room.message(0, { t: 'act', turn: room.state!.turn, action: { type: 'skill', slot: MOXU_TRANSFORM_SLOT } });
    assert(A.b.inbox.some((m) => m.t === 'error' && m.msg.includes('能量')), '能量不夠不能覺醒');
  }
  console.log('專屬默旭的兩個大招（含覺醒成第三形態）在連線對戰可以使用');
}

// 攜帶道具「棘刺甲」：受到攻擊時把傷害的 10% 反彈給攻擊者
{
  const { SKILLS } = await import('../../src/data/skills');
  let checked = 0;
  for (let seed = 1; seed <= 30 && checked < 5; seed++) {
    const a = entry('dragon', 30), b = { ...entry('walrus', 30), held: 'thornshell' as const };
    const s = startPvpBattle(seed, ['A', 'B'], [[a], [b]], { ...DEFAULT_SETTINGS, size: 1, level: 30, held: true });
    const slot = active(s, 0).skills.findIndex((id) => (SKILLS[id]?.power ?? 0) > 0);
    const atkBefore = active(s, 0).hp, defBefore = active(s, 1).hp;
    const ev = resolveTurn(s, [{ type: 'skill', slot }, { type: 'pass' }]);
    const dealt = defBefore - active(s, 1).hp, reflected = atkBefore - active(s, 0).hp;
    if (dealt <= 0) continue;
    assert.equal(reflected, Math.max(1, Math.floor(dealt * 0.1)), `打了 ${dealt}，應該反彈 ${Math.floor(dealt * 0.1)}，實際 ${reflected}`);
    assert(ev.some((e) => e.t === 'msg' && e.text.includes('棘刺甲')));
    checked++;
  }
  assert(checked >= 3, '棘刺甲至少要測到 3 次有效攻擊');
  console.log(`棘刺甲：${checked} 次攻擊都反彈了 10% 傷害`);
}

// 未帶普攻且已被封印，舊版客戶端送道具也只能普攻，藥水保留至下一回合。
{
  const room = new PvpRoom('7654', VER, fakeClock());
  const a = bot(room, 'A', 'a', false), b = bot(room, 'B', 'b', false, true);
  a.join(); b.join();
  room.message(0, { t: 'settings', settings: { size: 1, level: 30, items: { potion: 1 } } });
  room.message(0, { t: 'team', team: [{ form: 'dragon', skills: ['dragonpulse'] }] });
  room.message(1, { t: 'team', team: [{ form: 'godhand_companion', skills: ['gh_companion_love', 'counterscale'] }] });
  for (const side of [0, 1] as const) room.message(side, { t: 'ready', ready: true });
  const s = room.state!;
  const round = (turn: number) => {
    room.message(0, { t: 'act', turn, action: turn === 1 ? { type: 'skill', slot: 0 } : { type: 'item', item: 'potion', target: 0 } });
    room.message(1, { t: 'act', turn, action: { type: 'skill', slot: turn === 1 ? 0 : 1 } });
    return [...a.b.inbox].reverse().find((m): m is Extract<ServerMsg, {t:'update'}> => m.t === 'update')!;
  };
  round(1);
  assert(volOf(s, 0).godHandBasicLock);
  active(s, 0).hp -= 60;
  const sealed = round(2);
  assert.equal(sealed.items.potion, 1);
  assert(sealed.events.some(e => e.t === 'use' && e.side === 0 && e.skill === 'tackle'));
  assert(!volOf(s, 0).godHandBasicLock);
  const before = active(s, 0).hp;
  assert.equal(round(3).items.potion, 0);
  assert(active(s, 0).hp > before);
}
{
  const meta = loadMeta(), form = 'dragon';
  meta.bay = [{ form, root: form, id: 'a', bond: 0, evoMemory: [], legacy: null }];
  meta.pvpTeam = [{ bayId: 'a', skills: ['dragonpulse'] }];
  const first = (lv: number, fair = false) => teamEntries(meta, 1, lv, false, fair)[0].skills[0];
  assert.equal(first(30), 'dragonpulse');
  meta.bay[0].pvpSkills = { '10': ['waterspout'], fair: ['hightide'] };
  assert.equal(first(10), 'waterspout');
  assert.equal(first(30, true), 'hightide');
  assert.equal(first(30), 'dragonpulse');
  assert.match(energyWarning(['azuretide', 'time_back', 'bell_repeat']), /首回合/);
  assert.match(energyWarning(['azuretide'], 'sparkcell'), /零耗能/);
  assert.equal(energyWarning(['tackle']), '');
  const room = new PvpRoom('9654', VER, fakeClock());
  const a = bot(room, 'A', 'a', false, true); a.join();
  room.message(0, { t: 'settings', settings: { fair: true, size: 2 } });
  room.message(0, { t: 'team', team: [entry(form), entry('godhand_companion')] });
  assert(a.b.inbox.some(m => m.t === 'error' && m.teamSlot === 1));
  assert.equal(room.players[0]?.team, null);
  room.message(0, { t: 'team', team: [entry(form), entry('walrus')] });
  assert(room.players[0]?.team);
}
console.log('封印保留道具、分級與公平配招、耗能提醒和退件定位通過');
