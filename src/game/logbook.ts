import type { BEvent } from './battle';
import type { RunState } from './run';
import type { BayMon, Meta } from './meta';
import { FORMS } from '../data/creatures';

export interface VoyageStats {
  crew: Record<string, { form: string; battles: number; bosses: number; damage: number }>;
  best: number;
  taken: number;
  common: boolean;
  started: boolean;
}
export const newStats = (): VoyageStats => ({ crew: {}, best: 0, taken: 0, common: true, started: true });

export function noteTurn(run: RunState, events: BEvent[], lead: number) {
  const book = run.book ??= { ...newStats(), started: false };
  for (const e of events) {
    if (e.t === 'switch' && !e.side) lead = e.index;
    if (e.t !== 'dmg') continue;
    if (!e.side) book.taken += e.amount;
    else if (!e.uncredited) {
      const m = run.party[lead];
      if (!m) continue;
      const entry = book.crew[m.uid] ??= { form: m.form, battles: 0, bosses: 0, damage: 0 };
      entry.damage += e.amount;
      book.best = Math.max(book.best, e.amount);
    }
  }
  return lead;
}

export function noteBattle(run: RunState, ids: string[], bossWin: boolean) {
  const book = run.book ??= { ...newStats(), started: false };
  for (const m of run.party) {
    if (!ids.includes(m.uid)) continue;
    const entry = book.crew[m.uid] ??= { form: m.form, battles: 0, bosses: 0, damage: 0 };
    entry.form = m.form;
    entry.battles++;
    if (bossWin) entry.bosses++;
    if (!['N','B'].includes(FORMS[m.form].rarity)) book.common = false;
  }
}

export function recordPartner(b: BayMon, run: RunState, uid: string) {
  const stats = run.book?.crew[uid];
  b.battles = (b.battles ?? 0) + (stats?.battles ?? 0);
  b.bosses = (b.bosses ?? 0) + (stats?.bosses ?? 0);
  if (run.finale === 'won' && stats) b.clears = (b.clears ?? 0) + 1;
}

export function recordCrew(meta: Meta, run: RunState) {
  if (run.daily) return;
  for (const mon of run.party) {
    const resident = meta.bay.find(b => b.id === mon.bayId);
    if (resident) recordPartner(resident, run, mon.uid);
  }
  if (!run.settlement?.win) return;
  meta.lastCrew = run.party.map(({form, mutant}) => ({form, mutant}));
  const log = run.book;
  if (!log?.started || !Object.keys(log.crew).length) return;
  meta.feats ??= {};
  meta.feats.solo ||= Object.keys(log.crew).length === 1;
  meta.feats.unhurt ||= log.taken === 0;
  meta.feats.common ||= log.common;
}
