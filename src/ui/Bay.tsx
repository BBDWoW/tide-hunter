import { Icon } from './Icon';
// 棲息灣：所有夥伴住的地方。最上面一格是「出航夥伴」，多的夥伴可以分解成少量珍珠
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
import { NEST_CAP } from '../game/eggs';
import { MenuItem } from './Screens';
import { EggNest } from './Egg';
import { loadRun } from '../game/run';

export function Bay({ vp, onBack, onGacha, hint }: { vp: Viewport; onBack: () => void; onGacha: () => void; hint?: string }) {
  const [meta, setMeta] = useState(loadMeta);
  const [cur, setCur] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [note, setNote] = useState(hint ?? '');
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
              <div class="row-gap">
                <button class="chip-btn" disabled={meta.selected === b.id} onClick={() => choose(b)}>{meta.selected === b.id ? '已選定' : '設為出航夥伴'}</button>
                {meta.selected !== b.id && atSea.has(b.id) && <span class="small dim">冒險中，回港後才能分解</span>}
                {meta.selected !== b.id && !atSea.has(b.id) && (confirm
                  ? <><button class="chip-btn danger" onClick={() => scrap(b)}>確定分解（◆ {dismantleValue(b)}）</button><button class="chip-btn" onClick={() => setConfirm(false)}>算了</button></>
                  : <button class="chip-btn" onClick={() => setConfirm(true)}>分解（◆ {dismantleValue(b)}）</button>)}
              </div>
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
                </button>
              ))}
            </div>
          ) : <p class="small dim">棲息灣還是空的。</p>}
          <MenuItem onClick={onGacha} hot><Icon name="rod" /> 前往招募</MenuItem>
        </Win>
      } />
  );
}
