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
import { cannotDispatch, claimDispatch, DISPATCH_EGG, DISPATCH_HOURS, dispatchOf, dispatchRange, dispatchSlots, isDone, recallDispatch, startDispatch, timeLeft, type Dispatch, type DispatchHours } from '../game/dispatch';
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
  const [plan, setPlan] = useState<{ zone: EggZone; hours: DispatchHours } | null>(null);
  const [recallId, setRecallId] = useState<string | null>(null);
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
    setConfirm(false); setPlan(null);
    if (cur === x.id) { revealCard(detailRef.current); return; }
    scrollTarget.current = 'detail';
    setCur(x.id);
  };
  const choose = (x: BayMon) => {
    const m = loadMeta();
    if (dispatchOf(m, x.id)) return;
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

  const send = async (x: BayMon) => {
    if (!plan) return;
    const d = await withBayLock(() => { const m = loadMeta(); const r = startDispatch(m, m.bay.find((y) => y.id === x.id)!, plan.zone, plan.hours, bayAtSea(), seas); if (r) saveMeta(m); return r; });
    refresh(); setPlan(null);
    setNote(d ? `${FORMS[x.root].name} 出發前往${ZONES[d.zone].name}，${d.hours} 小時後回來！` : '現在不能派遣這隻夥伴。');
  };
  const claim = async (d: Dispatch) => {
    const x = meta.bay.find((y) => y.id === d.bayId), name = x ? FORMS[x.root].name : '夥伴';
    const r = await withBayLock(() => { const m = loadMeta(); const got = claimDispatch(m, d.id); if (got) saveMeta(m); return got; });
    refresh();
    if (!r) return;
    setNote([`${name} 從${ZONES[d.zone].name}回來了，帶回 ◆ ${r.pearls} 顆珍珠和${r.find}！`,
      r.egg ? `還找到一顆${EGG_INFO[r.egg].name}！` : r.eggSold ? '牠找到一顆蛋，但巢滿了，換成了珍珠。' : '',
      r.bond ? `羈絆 +${r.bond}` : ''].filter(Boolean).join(''));
  };
  const recall = async (d: Dispatch) => {
    const x = meta.bay.find((y) => y.id === d.bayId);
    await withBayLock(() => { const m = loadMeta(); if (recallDispatch(m, d.id)) saveMeta(m); });
    refresh(); setRecallId(null);
    setNote(`${x ? FORMS[x.root].name : '夥伴'} 提早回到了棲息灣。`);
  };
  const away = (meta.dispatch ?? []);
  const slots = dispatchSlots(meta);

  const card = (x: BayMon, big = false) => (
    <span class="grow">
      <span class="row-gap"><b class={big ? 'big-name' : ''}>{x.mutant ? '✦ ' : ''}{FORMS[x.root].name}</b><RarityTag r={FORMS[x.root].rarity} />{big && <StageTag form={x.root} />}{x.iv && <IvStars iv={x.iv} />}</span>
      {big && <Elems list={FORMS[x.root].elems} />}
      <span class="small">出海 Lv{bayStartLevel(x, meta)}・羈絆 <span class="hearts">{Array.from({ length: Math.min(10, x.bond) }, (_, i) => <Icon key={i} name="heart" size="0.9em" />)}</span>{x.bond}</span>
      {x.size && <span class="small">體型 {sizeLabel(x.form, x.size)}</span>}
      {big && <span class="small dim">{x.legacy ? `傳承技能「${SKILLS[x.legacy]?.name}」` : '還沒有傳承技能'}{x.evoMemory.length ? '・進化記憶：提早 2 級進化' : ''}{x.form !== x.root ? `・上次的樣子：${FORMS[x.form]?.name}` : ''}</span>}
    </span>
  );

  return (
    <GameScreen vp={vp} scene={<SceneCanvas draw={(c, t) => drawBay(c, t, list.map((x) => ({ id: x.form, mutant: x.mutant })), vp.portrait)} label="棲息灣" />}
      panel={
        <Win class="big-panel bay" title={`棲息灣　${meta.bay.length}/${bayCap(meta)}　珍珠 ◆ ${meta.pearls}`} onClose={onBack} closeLabel="返回標題">
          {note && <p class="accent small">{note}</p>}
          <h3 class="sub-h"><Icon name="boat" /> 出航夥伴</h3>
          {sel ? <div class="pick bay-sel" ref={departureRef}><Sprite form={sel.root} size={96} mutant={sel.mutant} />{card(sel, true)}</div>
            : <p class="small dim">還沒有選擇出航夥伴，從下面挑一隻吧。</p>}
          <h3 class="sub-h with-hint"><Icon name="boat" /> 派遣出海　<span class="small dim">{`${away.length}/${slots}`}</span><Hint title="派遣出海"><p>把沒帶上船的夥伴派去去過的海域，時間到了回來領珍珠。</p><p>去得越久、越遠，收穫越好；4 小時以上有機會帶回那片海的潮汐卵，8 小時還會增加羈絆。</p><p>提早召回的話，這次什麼都拿不到。</p><p>升級棲息灣可以增加派遣欄位（最多 3 格）。</p></Hint></h3>
          {away.map((d) => {
            const x = meta.bay.find((y) => y.id === d.bayId);
            if (!x) return null;
            const done = isDone(d, now), pct = Math.min(100, Math.max(0, (now - d.start) / (d.end - d.start) * 100));
            return (
              <div key={d.id} class={`dispatch-row ${done ? 'done' : ''}`}>
                <Sprite form={x.root} size={40} mutant={x.mutant} still />
                <span class="grow">
                  <span class="row-gap"><b>{FORMS[x.root].name}</b><span class="small dim">{`${ZONES[d.zone].name}・${d.hours} 小時`}</span></span>
                  <span class="small">{done ? <b class="accent">已經回來！</b> : <><span>剩下</span> <span>{timeLeft(d, now)}</span></>}</span>
                  <i class="dispatch-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></i>
                </span>
                {done ? <button class="chip-btn hot" onClick={() => claim(d)}>領取</button>
                  : recallId === d.id ? <span class="row-gap"><button class="chip-btn danger" onClick={() => recall(d)}>確定召回</button><button class="chip-btn" onClick={() => setRecallId(null)}>算了</button></span>
                  : <button class="chip-btn" onClick={() => setRecallId(d.id)}>召回</button>}
              </div>
            );
          })}
          {away.length < slots && <p class="small dim">{away.length ? `還有 ${slots - away.length} 格空位。` : ''}點下面的夥伴，再按「派遣出海」。</p>}
          {b && (
            <div class="bay-detail" ref={detailRef}>
              <div class="pick"><Sprite form={b.root} size={48} mutant={b.mutant} />{card(b, true)}</div>
              <details><summary class="chip-btn">夥伴履歷</summary>
                {b.met && <p class="small">初遇　<b>{b.met.zone}</b>　{b.met.day}</p>}
                <p class="small">出戰　{b.battles ?? 0}　擊敗霸主　{b.bosses ?? 0}　擊倒統領者　{b.clears ?? 0}</p>
                <p class="accent">{b.clears ? '牠陪你看過日月交會的海。' : b.bond >= 5 ? '還沒解開纜繩，牠就已在船邊等你。' : '牠正在熟悉你的腳步聲。'}</p>
                <button class="chip-btn" onClick={() => {
                  const current = loadMeta();
                  current.favorite = current.favorite === b.id ? undefined : b.id;
                  saveMeta(current);
                  refresh();
                }}>{meta.favorite === b.id ? '取消最愛' : '設為最愛'}</button>
              </details>
              {dispatchOf(meta, b.id) ? <p class="small accent">{isDone(dispatchOf(meta, b.id)!, now) ? `${ZONES[dispatchOf(meta, b.id)!.zone].name}的航行結束了，到上面領取吧！` : `正在${ZONES[dispatchOf(meta, b.id)!.zone].name}航行，還要 ${timeLeft(dispatchOf(meta, b.id)!, now)}`}</p> : <>
              <div class="row-gap">
                <button class="chip-btn" disabled={meta.selected === b.id} onClick={() => choose(b)}>{meta.selected === b.id ? '已選定' : '設為出航夥伴'}</button>
                {meta.selected !== b.id && !atSea.has(b.id) && <button class={`chip-btn ${plan ? 'hot' : ''}`} disabled={!!cannotDispatch(meta, b, atSea)} title={cannotDispatch(meta, b, atSea) ?? undefined}
                  onClick={() => setPlan(plan ? null : { zone: seas[seas.length - 1] ?? 'shallows', hours: 4 })}>派遣出海</button>}
                {meta.selected !== b.id && atSea.has(b.id) && <span class="small dim">冒險中，回港後才能分解</span>}
                {meta.selected !== b.id && !atSea.has(b.id) && (confirm
                  ? <><button class="chip-btn danger" onClick={() => scrap(b)}>確定分解（◆ {dismantleValue(b)}）</button><button class="chip-btn" onClick={() => setConfirm(false)}>算了</button></>
                  : <button class="chip-btn" onClick={() => setConfirm(true)}>分解（◆ {dismantleValue(b)}）</button>)}
              </div>
              {meta.selected !== b.id && !atSea.has(b.id) && cannotDispatch(meta, b, atSea) === '派遣欄位滿了' && <span class="small dim">{`派遣欄位滿了（${slots} 格），升級棲息灣可以增加。`}</span>}
              {plan && !cannotDispatch(meta, b, atSea) && (() => {
                const [lo, hi] = dispatchRange(b, plan.zone, plan.hours), egg = DISPATCH_EGG[plan.hours];
                return (
                  <div class="dispatch-plan">
                    <span class="small dim">去哪裡</span>
                    <div class="row-gap">{seas.map((z) => <button key={z} class={`chip-btn ${plan.zone === z ? 'hot' : ''}`} aria-pressed={plan.zone === z} onClick={() => setPlan({ ...plan, zone: z })}>{ZONES[z].name}</button>)}</div>
                    <span class="small dim">去多久</span>
                    <div class="row-gap">{DISPATCH_HOURS.map((h) => <button key={h} class={`chip-btn ${plan.hours === h ? 'hot' : ''}`} aria-pressed={plan.hours === h} onClick={() => setPlan({ ...plan, hours: h })}>{`${h} 小時`}</button>)}</div>
                    <span class="small dispatch-est">{[`預計帶回 ◆ ${lo}～${hi}`, egg ? `${Math.round(egg * 100)}% 帶回${EGG_INFO[plan.zone].name}` : '', plan.hours === 8 ? '羈絆 +1' : ''].filter(Boolean).map((x) => <span key={x}>{x}</span>)}</span>
                    <button class="chip-btn hot" onClick={() => send(b)}>出發！</button>
                  </div>
                );
              })()}
              </>}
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
                  {dispatchOf(meta, x.id) && <span class="small accent">{isDone(dispatchOf(meta, x.id)!, now) ? '回來了' : '派遣中'}</span>}
                </button>
              ))}
            </div>
          ) : <p class="small dim">棲息灣還是空的。</p>}
          <MenuItem onClick={onGacha} hot><Icon name="rod" /> 前往招募</MenuItem>
        </Win>
      } />
  );
}
