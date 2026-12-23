import { crystals } from '../data/origin';
import { Icon } from './Icon';
// 棲息灣：所有夥伴住的地方。最上面一格是「出航夥伴」，沒帶上船的可以派遣出海，多的夥伴可以分解成少量珍珠
import { sizeLabel } from '../game/size';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { FORMS } from '../data/creatures';
import { SKILLS } from '../data/skills';
import { RARITY_ORDER } from '../data/types';
import { bayCap, bayStartLevel, bayAtSea, dismantle, dismantleValue, loadMeta, META_KEY, saveMeta, selectedBay, withBayLock, type BayMon } from '../game/meta';
import { fx } from '../render/fx';
import { drawBay } from '../render/scene';
import { Elems, IvStars, RarityTag, Sprite, StageTag } from './components';
import { GameScreen, Hint, SceneCanvas, Win, type Viewport } from './layout';
import { EGG_INFO, NEST_CAP, type EggZone } from '../game/eggs';
import { cannotDispatch, claimDispatch, currentDispatch, DISPATCH_HOURS, DISPATCH_MAX, dispatchEstimate, isDispatched, isDone, recallDispatch, ROLES, roleElems, roleOf, type RoleId, startDispatch, timeLeft, type DispatchHours } from '../game/dispatch';
import { MenuItem } from './Screens';
import { EggNest } from './Egg';
import { loadDex, loadRun, ZONES } from '../game/run';

/** 可以派遣的海域：淺灘，加上圖鑑裡有發現紀錄的海域 */
function unlockedSeas(): EggZone[] {
  const places = new Set<string>(['shallows', ...Object.values(loadDex().discoveries ?? {}).map((d) => d.place ?? '')]);
  return (Object.keys(EGG_INFO) as EggZone[]).filter((z) => places.has(z));
}

export function Bay({ vp, onBack, onGacha, hint }: { vp: Viewport; onBack: () => void; onGacha: () => void; hint?: string }) {
  const [meta, setMeta] = useState(loadMeta);
  const [cur, setCur] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [note, setNote] = useState(hint ?? '');
  const [now, setNow] = useState(Date.now);
  const [plan, setPlan] = useState<{ ids: string[]; hours: DispatchHours } | null>(null);
  const [recallAsk, setRecallAsk] = useState(false);
  const seas = unlockedSeas();
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15_000); return () => clearInterval(t); }, []);
  const detailRef = useRef<HTMLDivElement>(null);
  const departureRef = useRef<HTMLDivElement>(null);
  const scrollTarget = useRef<'detail' | 'departure' | null>(null);
  const revealCard = (card: HTMLElement | null) => {
    const reduceMotion = fx.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches;
    card?.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
  };
  useLayoutEffect(() => {
    const target = scrollTarget.current;
    scrollTarget.current = null;
    if (target) revealCard(target === 'detail' ? detailRef.current : departureRef.current);
  }, [cur, meta.selected]);
  const refresh = () => setMeta(loadMeta());
  useEffect(() => {
    const sync = (e: StorageEvent) => { if (e.key === META_KEY) refresh(); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const sel = selectedBay(meta);
  const b = meta.bay.find((x) => x.id === cur) ?? null;
  const atSea = bayAtSea();
  // 稀有度高的排前面
  const list = [...meta.bay].sort((x, y) => RARITY_ORDER.indexOf(FORMS[y.root].rarity) - RARITY_ORDER.indexOf(FORMS[x.root].rarity) || y.bond - x.bond);

  const showPartner = (x: BayMon) => {
    setConfirm(false);
    if (cur === x.id) { revealCard(detailRef.current); return; }
    scrollTarget.current = 'detail';
    setCur(x.id);
  };
  const choose = (x: BayMon) => {
    const m = loadMeta();
    if (isDispatched(m, x.id)) return;
    m.selected = x.id;
    saveMeta(m);
    scrollTarget.current = 'departure';
    refresh();
    setNote(loadRun() ? `下一趟冒險，${FORMS[x.root].name} 會跟你一起出海！` : `${FORMS[x.root].name} 會跟你一起出海！`);
  };
  const scrap = async (x: BayMon) => {
    const v = await withBayLock(() => dismantle(loadMeta(), x.id));
    refresh(); setCur(null); setConfirm(false);
    setNote(v ? `${FORMS[x.root].name} 回到了大海，留下 ◆ ${v} 顆珍珠。` : `${FORMS[x.root].name} 正在冒險中，現在不能分解。`);
  };

  const nameOf = (id: string) => { const x = meta.bay.find((y) => y.id === id); return x ? FORMS[x.root].name : '夥伴'; };
  const send = async () => {
    if (!plan?.ids.length) return;
    const d = await withBayLock(() => { const m = loadMeta(); const r = startDispatch(m, plan.ids, plan.hours, bayAtSea(), seas); if (r) saveMeta(m); return r; });
    refresh(); setPlan(null);
    setNote(d ? `${d.members.map((x) => nameOf(x.bayId)).join('、')} 出發前往${ZONES[d.zone].name}，${timeLeft(d)}後回來！` : '現在不能派遣這些夥伴。');
  };
  const claim = async () => {
    const r = await withBayLock(() => { const m = loadMeta(); const got = claimDispatch(m); if (got) saveMeta(m); return got; });
    refresh();
    if (!r) return;
    const lines = r.members.map((x) => [
      x.jackpot ? `${nameOf(x.bayId)} 挖到大寶藏：◆ ${x.pearls}` : `${nameOf(x.bayId)}：◆ ${x.pearls}`,
      x.egg ? `找到${EGG_INFO[r.zone].name}` : x.eggSold ? '找到蛋但巢滿了，換成珍珠' : '',
      x.bond ? `羈絆 +${x.bond}` : '',
    ].filter(Boolean).join('・'));
    setNote([`隊伍從${ZONES[r.zone].name}回來了，一共帶回 ◆ ${r.pearls} 顆珍珠，還撿到${r.find}！`, ...lines].join('\n'));
  };
  const recall = async () => {
    await withBayLock(() => { const m = loadMeta(); if (recallDispatch(m)) saveMeta(m); });
    refresh(); setRecallAsk(false);
    setNote('派遣隊伍提早回到了棲息灣。');
  };
  const trip = currentDispatch(meta);
  const canSend = meta.bay.filter((x) => !cannotDispatch(meta, x, atSea));
  const toggle = (id: string) => plan && setPlan({ ...plan, ids: plan.ids.includes(id) ? plan.ids.filter((y) => y !== id) : plan.ids.length < DISPATCH_MAX ? [...plan.ids, id] : plan.ids });

  const card = (x: BayMon, big = false) => (
    <span class="grow">
      <span class="row-gap"><b class={big ? 'big-name' : ''}>{x.blessed&&<span class="origin-gold">✦ </span>}{x.mutant ? '✦ ' : ''}{FORMS[x.root].name}</b><RarityTag r={FORMS[x.root].rarity} />{!big && x.iv && <IvStars iv={x.iv} />}</span>
      {big && <span class="row-gap"><Elems list={FORMS[x.root].elems} /><StageTag form={x.root} />{x.iv && <IvStars iv={x.iv} />}</span>}
      <span class="small">出海 Lv{bayStartLevel(x, meta)}・羈絆 <span class="hearts">{Array.from({ length: Math.min(10, x.bond) }, (_, i) => <Icon key={i} name="heart" size="0.9em" />)}</span>{x.bond}</span>
      {big && x.materials && <span class="row-gap">{x.materials.map(key => <span key={key} class="small" style={{ color: crystals[key]?.color }}>◆ {FORMS[key]?.name}</span>)}</span>}
      {x.size && <span class="small">體型 {sizeLabel(x.form, x.size)}</span>}
      {big && <span class="small dim">{x.legacy ? `傳承技能「${SKILLS[x.legacy]?.name}」` : '還沒有傳承技能'}{x.evoMemory.length ? '・進化記憶：提早 2 級進化' : ''}{x.form !== x.root ? `・上次的樣子：${FORMS[x.form]?.name}` : ''}</span>}
    </span>
  );

  return (
    <GameScreen vp={vp} scene={<SceneCanvas draw={(c, t) => drawBay(c, t, list.map((x) => ({ id: x.form, mutant: x.mutant })), vp.portrait)} label="棲息灣" />}
      panel={
        <Win class="big-panel bay" title={`棲息灣　${meta.bay.length}/${bayCap(meta)}　珍珠 ◆ ${meta.pearls}`} onClose={onBack} closeLabel="返回標題">
          {note && note.split('\n').map((line, i) => <p key={i} class="accent small">{line}</p>)}
          <h3 class="sub-h"><Icon name="boat" /> 出航夥伴</h3>
          {sel ? <div class="pick bay-sel" ref={departureRef}><Sprite form={sel.root} size={96} mutant={sel.mutant} />{card(sel, true)}</div>
            : <p class="small dim">還沒有選擇出航夥伴，從下面挑一隻吧。</p>}
          <h3 class="sub-h with-hint"><Icon name="boat" /> 派遣出海<Hint title="派遣出海">
            <p>一次最多派三隻沒帶上船的夥伴出海，只要選時間，海域是隨機的（只會去你去過的海）。</p>
            <p>每隻夥伴依主要屬性有不同的派遣專長：</p>
            <ul class="small">{(Object.keys(ROLES) as RoleId[]).map((r) => <li key={r}><b>{roleElems(r)}</b> <span class="dispatch-role">{ROLES[r].name}</span> {ROLES[r].desc}</li>)}</ul>
            <p>去得越久收穫越好；8 小時每隻羈絆 +1。越遠的海帶回越多。</p>
            <p>提早召回的話，這次什麼都拿不到。</p>
          </Hint></h3>
          {trip ? (() => {
            const done = isDone(trip, now), pct = Math.min(100, Math.max(0, (now - trip.start) / (trip.end - trip.start) * 100));
            return (
              <div class={`dispatch-trip ${done ? 'done' : ''}`}>
                <span class="row-gap"><b>{`前往${ZONES[trip.zone].name}`}</b><span class="small dim">{`${trip.hours} 小時`}</span>
                  <span class="small">{done ? <b class="accent">已經回來！</b> : <><span>剩下</span> <span>{timeLeft(trip, now)}</span></>}</span></span>
                <i class="dispatch-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></i>
                {trip.members.map((d) => {
                  const x = meta.bay.find((y) => y.id === d.bayId);
                  return (
                    <div key={d.bayId} class="dispatch-row">
                      {x && <Sprite form={x.root} size={40} mutant={x.mutant} still />}
                      <span class="grow">
                        <span class="row-gap"><b>{nameOf(d.bayId)}</b><span class="dispatch-role">{ROLES[d.role].name}</span></span>
                        <span class="small dim">{done ? '帶著收穫回到港口了' : ROLES[d.role].doing}</span>
                      </span>
                    </div>
                  );
                })}
                <div class="row-gap">
                  {done ? <button class="chip-btn hot" onClick={claim}>領取</button>
                    : recallAsk ? <><button class="chip-btn danger" onClick={recall}>確定召回</button><button class="chip-btn" onClick={() => setRecallAsk(false)}>算了</button></>
                    : <button class="chip-btn" onClick={() => setRecallAsk(true)}>召回</button>}
                </div>
              </div>
            );
          })() : plan ? (
            <div class="dispatch-plan">
              <span class="small dim">{`選擇夥伴（${plan.ids.length}/${DISPATCH_MAX}）`}</span>
              {canSend.length ? <div class="dispatch-pick">
                {canSend.map((x) => {
                  const on = plan.ids.includes(x.id);
                  return (
                    <button key={x.id} class={`bay-cell ${on ? 'cur' : ''}`} aria-pressed={on} disabled={!on && plan.ids.length >= DISPATCH_MAX} onClick={() => toggle(x.id)}>
                      <Sprite form={x.root} size={40} mutant={x.mutant} still />
                      <span class="small">{FORMS[x.root].name}</span>
                      <span class="dispatch-role">{ROLES[roleOf(x)].name}</span>
                    </button>
                  );
                })}
              </div> : <p class="small dim">現在沒有可以派遣的夥伴（出航夥伴和冒險中的夥伴不能派）。</p>}
              <span class="small dim">去多久</span>
              <div class="row-gap">{DISPATCH_HOURS.map((h) => <button key={h} class={`chip-btn ${plan.hours === h ? 'hot' : ''}`} aria-pressed={plan.hours === h} onClick={() => setPlan({ ...plan, hours: h })}>{`${h} 小時`}</button>)}</div>
              {plan.ids.map((id) => {
                const x = meta.bay.find((y) => y.id === id);
                if (!x) return null;
                const e = dispatchEstimate(x, plan.hours, seas);
                return (
                  <span key={id} class="small dispatch-est">
                    <b>{FORMS[x.root].name}</b>
                    <span class="dim">{ROLES[e.role].desc}</span>
                    <span>{[`預計 ◆ ${e.pearls[0]}～${e.pearls[1]}`, e.egg ? `${Math.round(e.egg * 100)}% 帶回潮汐卵` : '', e.bond ? `羈絆 +${e.bond}` : ''].filter(Boolean).map((t) => <span key={t}>{t}</span>)}</span>
                  </span>
                );
              })}
              <span class="small dim">海域隨機，只會去你去過的海。</span>
              <div class="row-gap">
                <button class="chip-btn hot" disabled={!plan.ids.length} onClick={send}>出發！</button>
                <button class="chip-btn" onClick={() => setPlan(null)}>算了</button>
              </div>
            </div>
          ) : (
            <div class="row-gap">
              <button class="chip-btn hot" onClick={() => setPlan({ ids: [], hours: 4 })}>派遣</button>
              <span class="small dim">選最多三隻夥伴、選好時間就出發。</span>
            </div>
          )}
          {b && (
            <div class="bay-detail" ref={detailRef}>
              <div class="pick"><Sprite form={b.root} size={48} mutant={b.mutant} />{card(b, true)}</div>
              {isDispatched(meta, b.id) && trip ? <p class="small accent">{isDone(trip, now) ? `${ZONES[trip.zone].name}的航行結束了，到上面領取吧！` : `正在${ZONES[trip.zone].name}航行，還要 ${timeLeft(trip, now)}`}</p> : <>
              <div class="row-gap">
                {!confirm && <><button class="chip-btn" disabled={meta.selected === b.id} onClick={() => choose(b)}>{meta.selected === b.id ? '已選定' : '設為出航夥伴'}</button>
                <button class="chip-btn" onClick={() => {
                  const current = loadMeta();
                  current.favorite = current.favorite === b.id ? undefined : b.id;
                  saveMeta(current);
                  refresh();
                }}>{meta.favorite === b.id ? '取消最愛' : '設為最愛'}</button></>}
                {meta.selected !== b.id && atSea.has(b.id) && <span class="small dim">冒險中，回港後才能分解</span>}
                {meta.selected !== b.id && !atSea.has(b.id) && (confirm
                  ? <><button class="chip-btn danger" onClick={() => scrap(b)}>確定分解（◆ {dismantleValue(b)}）</button><button class="chip-btn" onClick={() => setConfirm(false)}>算了</button></>
                  : <button class="chip-btn" onClick={() => setConfirm(true)}>分解（◆ {dismantleValue(b)}）</button>)}
              </div>
              <span class="small dim">派遣專長 <span class="dispatch-role">{ROLES[roleOf(b)].name}</span> {ROLES[roleOf(b)].desc}</span>
              </>}
              <details><summary class="chip-btn">夥伴履歷</summary>
                {b.met && <p class="small">初遇　<b>{b.met.zone}</b>　{b.met.day}</p>}
                <p class="small">出戰　{b.battles ?? 0}　擊敗霸主　{b.bosses ?? 0}　擊倒統領者　{b.clears ?? 0}</p>
                <p class="accent">{b.clears ? '牠陪你看過日月交會的海。' : b.bond >= 5 ? '還沒解開纜繩，牠就已在船邊等你。' : '牠正在熟悉你的腳步聲。'}</p>
              </details>
            </div>
          )}
          {((meta.eggs?.length ?? 0) > 0) && <><h3 class="sub-h with-hint"><Icon name="egg" /> 潮汐卵的巢<Hint title="潮汐卵的巢"><p>巢最多放 {NEST_CAP} 顆蛋。每出海一局（不管輸贏），蛋就前進一格。</p><p>用珍珠暖蛋，可以降低孵化失敗的機率。</p></Hint></h3><EggNest meta={meta} onChange={(msg) => { refresh(); setNote(msg); }} /></>}
          <h3 class="sub-h">所有夥伴</h3>
          {list.length ? (
            <div class="bay-grid">
              {list.map((x) => (
                <button key={x.id} class={`bay-cell ${x.id === meta.selected ? 'on' : ''} ${x.id === cur ? 'cur' : ''}`} onClick={() => showPartner(x)} aria-label={FORMS[x.root].name}>
                  <Sprite form={x.root} size={48} mutant={x.mutant} still />
                  <span class="small">{FORMS[x.root].name}</span>
                  {x.id === meta.selected && <span class="bay-flag"><Icon name="boat" /></span>}
                  {atSea.has(x.id) && <span class="small accent">冒險中</span>}
                  {isDispatched(meta, x.id) && trip && <span class="small accent">{isDone(trip, now) ? '回來了' : '派遣中'}</span>}
                </button>
              ))}
            </div>
          ) : <p class="small dim">棲息灣還是空的。</p>}
          <MenuItem onClick={onGacha} hot><Icon name="rod" /> 前往招募</MenuItem>
        </Win>
      } />
  );
}
