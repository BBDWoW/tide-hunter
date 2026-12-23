import { collapsed, passivesOff } from '../game/battle';
import { TapGuard } from './tapGuard';
import { tides } from '../game/tideCycle';
import { passives, stoneDefense } from '../game/reactions';
// 戰鬥畫面的零件：血條框、資料面板、霸主登場／打倒畫面、稀有度標籤、漁夫的釣竿動畫
// 主流程在 Battle.tsx。
import { MOXU_ASCENDED } from '../data/moxu';
import { combos, signatures, rewards, triggers, progress } from '../game/combo';
import { Icon } from './Icon';
import { HELD } from '../data/held';
import { FORMS } from '../data/creatures';
import { type StatusId } from '../data/skills';
import { GODHAND_BURN_TURNS, GODHAND_COMPANION } from '../data/godhand';
import { ELEM, RARITY, type Elem } from '../data/types';
import {
  STATUS_NAME, active, chillCap, chargeCap, burnEver, burnScale, essenceOf, type Essence, hasUlt, battleSkills, battleStats, isGodHand, MAX_ENERGY, statusLabel,
  type Action, type BattleState, type SideId,
} from '../game/battle';
import { blockRate, dodgeRate, formOf } from '../game/creature';
import { fisherCanvas } from '../render/scene';
import { UltLine, AbilityLines, Bar, Elems, Energy, IvStars, RarityTag, SkillLine, Sprite, StageTag } from './components';
import { Hint, Win } from './layout';

// 霸主的稱號（登場字卡）
export const BOSS_TITLE: Record<string, string> = {
  whale: '吞潮的巨口', frostking: '萬年冰冠之王', lavadragon: '裂谷的熔岩君主', mainframe_leviathan: '資料深海的主宰',
  nether_whale: '無光之海的沉默者', tide_moxu: '統領萬潮之人', vine_antler_deer: '森林的守望者', void_star_dragon: '吞噬星光的虛無', domain_realm_core: '改寫世界的核心',
};

/** 對手下一步的預告 */
export interface Intent { key: string; act: Action; icon: string; name: string; elem: Elem | null; atk: boolean; ult?: boolean }

export interface Disp { form: string; lv: number; hp: number; max: number; energy: number; status: StatusId | null; shield: number; summonShield?: { current: number; max: number }; trap?: number; convergenceLoss?: number; mutant?: boolean; status2?: StatusId | null; ult?: number; ever?: boolean; essence?: Essence; phantoms?: number; mirage?: number; charge?: number }

/** 漁夫的釣竿：漁夫從左下跳出來 → 甩竿，魚線帶著魚鉤橫掃過每一隻對手 → 落回去 */
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export function drawRod(c: CanvasRenderingContext2D, t: number, foes: ({ cx: number; cy: number } | null)[]) {
  const img = fisherCanvas(false), fw = img.width * 2, fh = img.height * 2; // 放大兩倍，看得清楚
  const jump = clamp01(t / 0.35), fall = clamp01((t - 1.35) / 0.3);
  const fx = 24 + jump * 14, fy = 160 - Math.sin(jump * Math.PI * 0.5) * 84 + fall * 110;
  // 跳出來時的水花
  if (t < 0.45) { c.fillStyle = 'rgba(220,245,255,0.8)'; for (let i = 0; i < 8; i++) c.fillRect(Math.round(fx + 6 + Math.cos(i) * (6 + t * 30)), Math.round(120 - Math.abs(Math.sin(i * 2)) * t * 40), 2, 2); }
  c.imageSmoothingEnabled = false; c.drawImage(img, Math.round(fx), Math.round(fy - fh), fw, fh);
  // 甩竿：0.35～1.35 秒，魚鉤從漁夫身邊沿著弧線甩過整片海面
  const sw = clamp01((t - 0.35) / 1.0);
  if (sw > 0 && fall < 1) {
    const hx0 = fx + fw, hy0 = fy - fh + 2; // 竿尖
    const ease = sw < 0.5 ? 2 * sw * sw : 1 - Math.pow(-2 * sw + 2, 2) / 2;
    const hookX = hx0 + ease * 210, hookY = 70 + Math.sin(ease * Math.PI * 2) * 18 - Math.sin(ease * Math.PI) * 20;
    // 魚線（二次曲線）
    c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 1; c.beginPath(); c.moveTo(hx0, hy0);
    c.quadraticCurveTo((hx0 + hookX) / 2, Math.min(hy0, hookY) - 40, hookX, hookY); c.stroke();
    // 甩過的軌跡
    for (let k = 1; k < 10; k++) {
      const e2 = Math.max(0, ease - k * 0.025), x = hx0 + e2 * 210, y = 70 + Math.sin(e2 * Math.PI * 2) * 18 - Math.sin(e2 * Math.PI) * 20;
      c.fillStyle = `rgba(255,231,160,${0.5 - k * 0.05})`; c.fillRect(Math.round(x), Math.round(y), 2, 2);
    }
    // 魚鉤
    c.fillStyle = '#ffe7a0'; c.fillRect(Math.round(hookX), Math.round(hookY), 2, 5); c.fillRect(Math.round(hookX) - 2, Math.round(hookY) + 4, 3, 2); c.fillRect(Math.round(hookX) - 3, Math.round(hookY) + 2, 1, 2);
    // 掃過對手時閃一下
    for (const f of foes) if (f && Math.abs(f.cx - hookX) < 14) { c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(f.cx, f.cy, 14, 0, 7); c.fill(); }
  }
}
export function BossDown({ form, zone, onSkip }: { form: string; zone: string; onSkip: () => void }) {
  return (
    <div class="boss-intro win" onClick={onSkip} role="button" aria-label="繼續">
      <TapGuard />
      <i class="bi-bar top" /><i class="bi-bar bottom" />
      <div class="bi-card">
        <span class="bi-zone">{zone}</span>
        <b class="bi-name">討伐成功！</b>
        <span class="bi-title">— {form === MOXU_ASCENDED ? '日月分離，八域的潮聲各自歸海' : `${FORMS[form].name} 被擊敗了，海面恢復了平靜`} —</span>
      </div>
      <span class="bi-skip">點一下繼續</span>
    </div>
  );
}

export function BossIntro({ phase, form, lv, zone, onSkip }: { phase: 'dark' | 'card' | 'out'; form: string; lv: number; zone: string; onSkip: () => void }) {
  const f = FORMS[form];
  return (
    <div class={`boss-intro ${phase}`} onClick={onSkip} role="button" aria-label="跳過登場畫面">
      <TapGuard on={phase !== 'dark'} />
      <i class="bi-bar top" /><i class="bi-bar bottom" />
      {phase !== 'dark' && (
        <div class="bi-card">
          <span class="bi-zone">{zone}</span>
          <b class="bi-name">{f.name}</b>
          <span class="bi-title">— {BOSS_TITLE[form] ?? '這片海域的支配者'} —</span>
          <span class="bi-meta">{form === 'tide_moxu' && <URTag />}<Elems list={f.elems} /><span class="lv">Lv{lv}</span></span>
        </div>
      )}
      <span class="bi-skip">點一下跳過</span>
    </div>
  );
}

/** 神之手的稀有度：發光的無限符號 */
export const InfTag = () => <span class="rar rar-inf" title="無法衡量" aria-label="稀有度：無限">∞</span>;
/** 統領者的稀有度：閃著彩虹光的 UR */
export const URTag = () => <span class="rar rar-ur" title="超越傳說" aria-label="稀有度：UR">UR</span>;
/** 依角色顯示稀有度標籤（神之手 ∞、統領者 UR） */
export const RarTag = ({ form, r }: { form: string; r?: keyof typeof RARITY }) => (form === 'godhand' ? <InfTag /> : (form === 'tide_moxu' || form === MOXU_ASCENDED) ? <URTag /> : r ? <RarityTag r={r} /> : null);

export const loveLockNow = (bs: BattleState) => !!bs.godhand && bs.godhand.loveTurn === bs.turn && !isGodHand(active(bs, 0));

function chillBadge(n?: number) {
  return n ? <span class="st st-freeze">{n === 5 ? '冰凍' : <>寒氣×{n}</>}</span> : null;
}

function statusTime(turns?:number, status?:StatusId, stacks?:number){
  if (status === 'poison') return '×' + (stacks ?? 1) + ' · ' + (turns ?? 3);
  if(!turns || turns<0)return '';
  return turns===GODHAND_BURN_TURNS || turns>=90 ? ' ∞' : ' '+turns;
}

export function HudBox({ side, d, rarity, boss, charged, locked, turns, turns2, chill, poisonStacks, parasite, onOpen, intent, crewLeft, warn, cls = '', note, sel, style }: { style?: Record<string, string>; side: SideId; d: Disp; rarity?: keyof typeof RARITY; boss?: boolean; charged?: boolean; locked?: boolean; turns?: number; turns2?: number; chill?: number; poisonStacks?: number; parasite?: number; onOpen?: () => void; intent?: Intent | null; crewLeft?: number; warn?: boolean; cls?: string; note?: string; sel?: boolean }) {
  const f = FORMS[d.form];
  const disabled = d.status === 'collapse' || d.status2 === 'collapse';
  const interactive = !!onOpen && !cls.includes('hud-hp-only');
  return (
    <div class={`hud hud-${side} ${cls} ${sel ? 'targeted' : ''} clickable`} style={style} onClick={interactive ? onOpen : undefined} role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined} aria-label={interactive ? `查看 ${f.name} 的資料` : undefined}
      onKeyDown={interactive ? (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen?.(); }
      } : undefined}>
      <div class="hud-top">
        <b class="hud-name">{f.name}</b>{d.mutant && <span class="mutant-tag">✦</span>}
        <RarTag form={d.form} r={rarity} />
        {boss && <span class="boss-tag">{(d.form === 'tide_moxu' || d.form === MOXU_ASCENDED) ? '統領者' : '霸主'}</span>}
        {!!crewLeft && <span class="crew-left" title="船隊剩下的夥伴">{'●'.repeat(crewLeft)}</span>}
        {d.form !== 'godhand' && <span class="lv">Lv{d.lv}</span>}
      </div>
      <div class="hud-sub"><Elems list={f.elems} />{(f.id === 'godhand' || f.id === GODHAND_COMPANION) && <span class="st st-shield">無屬性・異常無效</span>}{!disabled && d.phantoms != null && <span class="st st-phantom">幻影 {d.phantoms}</span>}{!disabled && !!d.mirage && <span class="st st-phantom">幻境 {d.mirage}</span>}{!!d.charge && <span class="st st-charge-stack">電荷 {d.charge}</span>}{!!parasite && <span class="st st-parasite">寄生 {parasite}</span>}{chillBadge(chill)}{d.status2 && <span class={`st st-${d.status2}${d.ever && d.status2 === 'burn' ? ' st-ever' : ''}`}>{d.ever && d.status2 === 'burn' ? '永燃' : statusLabel(d.status2)}{statusTime(turns2, d.status2, poisonStacks)}</span>}{d.status && <span class={`st st-${d.status}${d.ever && d.status === 'burn' ? ' st-ever' : ''}`}>{d.ever && d.status === 'burn' ? '永燃' : statusLabel(d.status)}{statusTime(turns, d.status, poisonStacks)}</span>}{!disabled && d.shield > 0 && <span class="st st-shield">護盾 {d.shield}</span>}{(d.trap ?? 0) > 0 && <span class="st st-trap">暗礁 {d.trap}</span>}{!disabled && charged && <span class="st st-charge">蓄力</span>}{!disabled && locked && <span class="st st-lock">鎖定</span>}</div>
      <Bar value={d.hp} max={d.max} />
      {d.summonShield && (
        <div class="summon-shield">
          <div class="summon-shield-label"><b>召喚護盾</b><span class="hpnum">{d.summonShield.current}/{d.summonShield.max}</span></div>
          <div class="bar summon-shield-bar" role="progressbar" aria-label="召喚護盾" aria-valuenow={d.summonShield.current} aria-valuemin={0} aria-valuemax={d.summonShield.max}>
            <i style={{ width: `${d.summonShield.current / d.summonShield.max * 100}%` }} />
          </div>
        </div>
      )}
      {d.essence && <div class={`essence-gauge ${d.essence.value >= d.essence.max ? 'full' : ''}`} title={`生命精華 ${d.essence.value}/${d.essence.max}`}>
        <div class="essence-bar"><i style={{ width: `${Math.min(100, d.essence.value / Math.max(1, d.essence.max) * 100)}%` }} /></div><span>{d.essence.value}</span>
      </div>}
      {d.ult != null && <div class={`ult-gauge ${d.ult >= 100 ? 'full' : ''}`} title={`大招能量 ${d.ult}%`}><i style={{ width: `${d.ult}%` }} /><span>{d.ult >= 100 ? '大招' : 'ULT'}</span></div>}
      <div class="hud-foot">
        <Energy value={d.energy} max={MAX_ENERGY} />
        <span class="hpnum">{d.hp}/{d.max}</span>
      </div>
      {!!d.convergenceLoss && <div class="hud-note convergence-loss">全能力 −{d.convergenceLoss}%</div>}
      {note && <div class="hud-note">{note}</div>}
      {intent && <div class={`hud-intent ${warn ? 'warn' : ''} ${intent.ult ? 'ult' : ''}`} title={warn ? '對你的夥伴效果絕佳！' : undefined}><span class="intent-label">下一步</span><strong>{intent.ult ? <b class="intent-ult">大招</b> : <Icon name={intent.icon} />} {intent.name}</strong>{warn && <b class="intent-threat">剋你</b>}</div>}
    </div>
  );
}

// 戰鬥中查看資料：自己看得到技能，對手只看得到狀態與被動特性
export const STAGE_LABEL = { atk: '攻擊', def: '防禦', spd: '速度' } as const;
import { statusHelp } from "./Tactics";
import { battleRole, bossRules, pattern } from "../game/battlePatterns";
export function InfoPanel({ log, bs, side, idx, boss, onClose }: { log: { turn: number; text: string }[]; bs: BattleState; side: SideId; idx?: number; boss: boolean; onClose: () => void }) {
  const m = idx != null ? bs.sides[side].team[idx] : active(bs, side), f = formOf(m), v = bs.sides[side].vol[m.uid], st = battleStats(bs, side, m), mx = st.hp;
  const stages = (Object.keys(STAGE_LABEL) as (keyof typeof STAGE_LABEL)[]).filter((k) => v.stages[k]);
  const durations = [
    ['潮濕',v.wetUntil], ['熔鱗反傷',v.auraUntil], ['技能封鎖',v.sealed?.until],
    ['不滅之火',v.invulnUntil], ['全知之瞳',v.sightUntil], ['暴擊提升',v.critUntil], ['引魂燈',v.lanternUntil], ['反擊強化',v.edgeUntil],
  ] as const;
  const mine = side === 0, ever = burnEver(m, v), essence = essenceOf(bs, side, m);
  const rule = combos[m.form], signature = signatures[m.form];
  return (
    <Win class="big-panel battle-info" title={mine ? '我方資料' : boss ? '霸主資料' : '對手資料'} onClose={onClose}>
      <div class="pick">
        <Sprite form={m.form} size={96} mutant={m.mutant} />
        <span class="grow">
          <span class="row-gap"><b class="big-name">{m.mutant ? '✦ ' : ''}{f.name}</b>{m.form === 'godhand' || m.form === 'tide_moxu' || m.form === MOXU_ASCENDED ? <RarTag form={m.form} /> : <RarityTag r={f.rarity} />}{m.form !== 'godhand' && <><StageTag form={m.form} /><span class="num">Lv{m.lv}</span></>}</span>
          <span class="row-gap"><Elems list={f.elems} /><span class="small dim">{f.category}</span>{mine && <><IvStars iv={m.iv} /><span class="small accent">{battleRole(m)}</span></>}</span>
          <Bar value={m.hp} max={mx} />
          <span class="row-gap">{mine && <span class="small">{Math.max(0, m.hp)}/{mx}</span>}<Energy value={v.energy} max={MAX_ENERGY} /></span>
        </span>
      </div>
      <div class="row-gap">
        {Object.entries(v.marks??{}).map(([key,left])=><span key={key} class="st st-up">✦ {key==='wet'?'潮濕':key==='parasite'?'寄生':STATUS_NAME[key as keyof typeof STATUS_NAME]} · {left}</span>)}
        {!!v.parasite && <span class="st st-parasite">寄生 {v.parasite}</span>}
        {!!v.charge && <span class="st st-charge-stack">電荷 {v.charge}/{chargeCap(bs, side)}</span>}
        {!collapsed(m) && v.phantoms != null && <span class="st st-phantom">幻影 {v.phantoms}</span>}
        {!collapsed(m) && !!v.mirage && <span class="st st-phantom">幻境 {v.mirage}</span>}
        {!!v.glitchHits && <span class="st st-glitch"><span>錯亂自擊</span> {v.glitchHits}/3</span>}
        {chillBadge(m.frostLock ? 5 : m.chill)}{m.status && <span class={`st st-${m.status}${ever && m.status === 'burn' ? ' st-ever' : ''}`}>{ever && m.status === 'burn' ? '永燃' : statusLabel(m.status)}{statusTime(m.statusTurns, m.status, m.poisonStacks)}</span>}{m.status2 && <span class={`st st-${m.status2}${ever && m.status2 === 'burn' ? ' st-ever' : ''}`}>{ever && m.status2 === 'burn' ? '永燃' : statusLabel(m.status2)}{statusTime(m.status2Turns, m.status2, m.poisonStacks)}</span>}
        {!!v.convergenceLoss && <span class="st st-down">全能力 −{v.convergenceLoss}%</span>}
        {stages.filter(k=>!collapsed(m)||v.stages[k]<0).map((k) => <span key={k} class={`st ${v.stages[k] > 0 ? 'st-up' : 'st-down'}`}>{STAGE_LABEL[k]} {v.stages[k] > 0 ? '▲' : '▼'}{Math.abs(v.stages[k])} {v.stages[k] === 5 && 'MAX'}</span>)}
        {!collapsed(m) && v.shield > 0 && <span class="st st-shield">護盾 {v.shield}</span>}
        {durations.map(([label,end])=>end!=null && end>=bs.turn &&
          <span key={label} class="st st-clock">{label} <b>◷ {end-bs.turn+1}</b></span>)}
        {!collapsed(m) && v.mirror && <span class="st st-shield">鏡像反射 ×1</span>}
        {!collapsed(m) && !!v.evade && <span class="st st-up">閃避 ×{v.evade}</span>}
        {!collapsed(m) && v.charged && <span class="st st-charge">蓄力</span>}
        {!collapsed(m) && v.lockOn && <span class="st st-lock">鎖定</span>}
      </div>
      {mine && <p class="small">攻擊 {st.atk}・防禦 {st.def}・速度 {st.spd}</p>}
      <p class="small dim">閃避 {collapsed(m) ? 0 : Math.round(dodgeRate(f) * 100)}%・格擋 {collapsed(m) ? 0 : Math.round(blockRate(f) * 100)}%</p>
      {!mine && pattern(bs)===m.form && bossRules[m.form] && <p class="small accent">{bossRules[m.form]}</p>}
      {passives[m.form] && !passivesOff(bs,m) && <p class="small accent">
        {passives[m.form]}{m.form==='chubby2' && <b> · <span>目前防禦加成</span> +{Math.round((stoneDefense(m,mx)-1)*100)}%</b>}
      </p>}
      {!collapsed(m) && signature && <p class="small accent">{signature} <b>{progress(m.form, v.chain)}</b></p>}
      {!collapsed(m) && rule && <div class="small with-hint"><span class="grow"><b class="accent">連招</b> · <span>{triggers[rule[0]]}</span> → <span>{rewards[rule[1]]}</span></span>
        <Hint title="連招"><p>命中後冷卻一回合；換下場會重置連段。</p></Hint></div>}
      {(v.wetUntil ?? 0) >= bs.turn && <p class="small accent">潮濕可接電招、冰招、泡沫或水之波動</p>}
      {(v.plantedUntil ?? -1)>=bs.turn && <p class="small accent">草種・水招可觸發萌芽</p>}
      {!!v.sprouts && <p class="small accent"><span>萌芽</span> ×{v.sprouts}</p>}
      {!!v.erosion && <p class="small accent"><span>深淵侵蝕</span> −{v.erosion}%</p>}
      {v.echoHit && <p class="small accent">倒響</p>}
      {!collapsed(m) && v.riposte && v.riposte.turn >= bs.turn && <p class="small accent">反擊預備</p>}
      {m.held && <p class="small">攜帶 <b><Icon name={HELD[m.held].icon} /> {HELD[m.held].name}</b>：{HELD[m.held].desc}</p>}
      {mine && !collapsed(m) && Object.entries(bs.sides[0].mods?.reso ?? {}).map(([e, b]) => <p class="small accent" key={e}>屬性共鳴：{ELEM[e as Elem].name}技能 +{Math.round((b ?? 0) * 100)}%</p>)}
      {essence && <p class="small accent">生命精華 <b>{essence.value}/{essence.max}</b></p>}
      {!!v.parasite && <p class="small">每回合被吸取最大生命的 3%，護盾可抵擋。換下場就會解除。</p>}
      {!!m.chill && <p class="small">每層寒氣讓速度降低 5%，滿 {chillCap(bs, side)} 層冰凍一次。</p>}
      {[m.status, m.status2].map((id, i) => id && <p class="small with-hint"><span class="grow">{id==='glitch' && (v.virusUntil ?? -1)>=bs.turn ? '終焉病毒生效中，四格招式有 60% 機率改用其他可用攻擊並必中自己。自擊 3 次後崩解，大招除外。' : statusHelp[id]}{id==='burn' && idx == null && burnScale(bs, side) > 1 && <span>灼傷傷害 <b>+{Math.round((burnScale(bs, side) - 1) * 100)}%</b>。</span>}{id==='glitch' && v.virusUntil!=null && <span>這次錯亂引發的崩解持續 2 回合。</span>}</span>{i === 0 && <Hint title="異常狀態"><p>可用珍珠精華治癒異常。</p></Hint>}</p>)}
      {collapsed(m) ? null : bs.nulled?.includes(m.uid)
        ? <p class="small accent">原初改寫：本場特性已封鎖</p>
        : <AbilityLines form={f.id} />}
      <UltLine form={m.form} gauge={hasUlt(bs, side, m) ? m.ult ?? 0 : undefined} />
      {mine && <div class="skills-col">{battleSkills(bs, m).map((id) => id && <SkillLine id={id} key={id} />)}</div>}
      {mine && <details class="small"><summary class="chip-btn">自然潮汐・每三回合輪替</summary>
        {tides.map(x=><p key={x.name}><b style={{color:x.color}}>{x.name}</b> · <span>{x.note}</span></p>)}
        <p>三格代表剩餘回合。潮汐與場地技能分開計算。</p></details>}
      <details><summary class="chip-btn">戰鬥紀錄</summary>{log.slice().reverse().map(line => <p class="small"><b class="accent">#{line.turn} </b>{line.text}</p>)}</details>
    </Win>
  );
}
