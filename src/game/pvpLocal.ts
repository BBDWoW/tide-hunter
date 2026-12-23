// 連線對戰在玩家這一端的資料：預先配置的隊伍與技能、珍珠押金與戰績（都存在 meta）。
import { ORIGIN } from '../data/origin';
import { SKILLS } from '../data/skills';
import { freshVol, skillAvailable } from './battle';
import type { HeldId } from '../data/held';
import { learnableSkills, pvpBasic, bayUsable, skillSlots, type PvpEntry } from './pvp';
import { loadMeta, saveMeta, type BayMon, type Meta } from './meta';

/** 這隻在這個等級能用的技能清單（含傳承技能） */
export function skillChoices(b: BayMon, level: number): string[] {
  const list = learnableSkills(b.form, level);
  if (b.legacy && !list.includes(b.legacy)) list.push(b.legacy);
  return list;
}
/** 把配置好的技能套到這個等級：學不會的拿掉，空位用最近學會的補上 */
export function fitSkills(b: BayMon, skills: string[], level: number): string[] {
  const can = skillChoices(b, level), n = skillSlots(b.form);
  const out = [...new Set(skills.filter((id) => can.includes(id)))].slice(0, n);
  if (!out.length) out.push(pvpBasic(b.form, level));
  for (const id of [...can].reverse()) { if (out.length >= n) break; if (!out.includes(id)) out.push(id); }
  return out;
}
export const defaultSkills = (b: BayMon, level: number) => fitSkills(b, [], level);

export const skillProfile = (level: number, fair: boolean) => fair ? 'fair' : String(level);

/** 未編輯的設定沿用舊隊伍；每次回傳新陣列，換招不會改寫其他設定。 */
export function configuredSkills(b: BayMon, previous: string[], level: number, fair: boolean) {
  const selected = b.pvpSkills?.[skillProfile(level, fair)] ?? previous;
  return fitSkills(fair ? { ...b, legacy: null } : b, selected, level);
}

export function energyWarning(skills: string[], held?: HeldId | null) {
  const opening = freshVol();
  if (held === 'sparkcell') opening.energy++;
  const available = skills.filter((id, slot) => SKILLS[id] && skillAvailable(SKILLS[id], opening, 1, slot));
  if (!available.length) return '首回合沒有可用招式，攻擊只能用掙扎';
  if (!available.some(id => SKILLS[id]?.cost === 0)) return '沒有零耗能招式，能量不足時可能只能掙扎';
  return '';
}

export function entryOf(b: BayMon, skills: string[], level: number, held?: HeldId | null): PvpEntry {
  return { form: b.form, skills: fitSkills(b, skills, level), iv: b.iv ? [...b.iv] : undefined, mutant: b.mutant, legacy: b.legacy, bayId: b.id, blessed: b.blessed, materials: b.materials, held: b.form === ORIGIN ? null : held ?? null };
}

/** 存好的隊伍（只留還在棲息灣、形態存在的） */
export function savedTeam(m: Meta): { bay: BayMon; skills: string[]; held: HeldId | null }[] {
  return (m.pvpTeam ?? []).map((x) => ({ bay: m.bay.find((b) => b.id === x.bayId)!, skills: x.skills, held: x.held ?? null })).filter((x) => x.bay && bayUsable(x.bay));
}
export function teamEntries(m: Meta, size: number, level: number, heldOk: boolean, fair = false): PvpEntry[] {
  return savedTeam(m).slice(0, size).map(({ bay, skills, held }) =>
    entryOf(fair ? { ...bay, legacy: null } : bay, configuredSkills(bay, skills, level, fair), level, heldOk ? held : null));
}

// ── 珍珠押金：開打時先扣，結束時贏家拿回兩倍、平手退回 ──
/** 上次對戰沒結算（例如關掉遊戲）超過 10 分鐘，就當作輸了，把押金紀錄清掉 */
export function expireEscrow(): void {
  const m = loadMeta();
  if (m.pvpEscrow && Date.now() - m.pvpEscrow.at > 10 * 60 * 1000) { m.pvpRecord = rec(m, 'lose', -m.pvpEscrow.wager); delete m.pvpEscrow; saveMeta(m); }
}
export function payWager(wager: number, code: string): boolean {
  const m = loadMeta();
  if (m.pvpEscrow?.code === code) return true; // 斷線重連：已經押過了
  if (wager > m.pearls) return false;
  m.pearls -= wager; m.pvpEscrow = { wager, at: Date.now(), code };
  return saveMeta(m);
}
export function settleWager(result: 'win' | 'lose' | 'draw'): { change: number; pearls: number } {
  const m = loadMeta(), w = m.pvpEscrow?.wager ?? 0;
  const back = result === 'win' ? w * 2 : result === 'draw' ? w : 0;
  m.pearls += back;
  if (result === 'win') m.totalPearls += w;
  m.pvpRecord = rec(m, result, back - w);
  delete m.pvpEscrow; saveMeta(m);
  return { change: back - w, pearls: m.pearls };
}
function rec(m: Meta, r: 'win' | 'lose' | 'draw', pearls: number) {
  const x = m.pvpRecord ?? { win: 0, lose: 0, draw: 0, pearls: 0 };
  return { ...x, [r]: x[r] + 1, pearls: x.pearls + pearls };
}

/** 這台裝置的對戰身分（重連時用來找回原本的位置） */
export function pvpToken(): string {
  try {
    let t = localStorage.getItem('tidehunter.pvp.token');
    if (!t) { t = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('tidehunter.pvp.token', t); }
    return t;
  } catch { return Math.random().toString(36).slice(2); }
}
export function pvpName(): string { try { return localStorage.getItem('tidehunter.pvp.name') || '漁夫'; } catch { return '漁夫'; } }
/** 改名字：去掉前後空白，1～12 個字。回傳錯誤訊息，成功回傳 null */
export function setPvpName(n: string): string | null {
  const v = n.trim().replace(/\s+/g, ' ');
  if (!v) return '名字不能空白';
  if ([...v].length > 12) return '名字最多 12 個字';
  try { localStorage.setItem('tidehunter.pvp.name', v); return null; } catch { return '存不起來，請再試一次'; }
}
