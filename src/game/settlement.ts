// 回港確認後發放獎勵。港口與圖鑑分別記下已完成的航程，寫入中斷時可以安全重試。
import { recordCrew, recordPartner } from './logbook';
import { settleEggs } from './eggs';
import { settleBounty } from './bounty';
import { addBayMon, bayCap, bringBackSlots, loadMeta, pearlsFor, releaseValue, returnFromRun, saveMeta, withBayLock, type Meta } from './meta';
import { FINAL_PEARLS, loadRun, MAX_STAR, pearlMul, saveRun, starOf, totalStation, updateDex, type RunState } from './run';

export function settlementPearls(run: RunState, meta: Meta): number {
  if (run.settlement?.pearls !== undefined) return run.settlement.pearls;
  const challenge = run.daily?.startsWith('W') ? meta.weekly : meta.daily;
  if (run.daily && challenge?.day === run.daily && challenge.paid) return 0;
  const win = run.settlement!.win;
  const multiplier = pearlMul(run.star ?? 0);
  const extra = run.finale === 'won' ? Math.round(FINAL_PEARLS * multiplier) : 0;
  return Math.round(pearlsFor({ station: totalStation(run), battlesWon: run.battlesWon, caught: run.caught, win }) * multiplier) + extra;
}

export function settlementCandidates(run: RunState) {
  return run.daily || run.soul?.phase==='defeat' ? [] : run.party.filter(mon => !mon.bayId);
}

function commitSettlement(id: string): boolean {
  const run = loadRun();
  const settlement = run?.settlement;
  if (!run || !settlement || settlement.id !== id) return false;
  const meta = loadMeta();
  if (meta.lastSettlementId !== id) {
    const candidates = settlementCandidates(run);
    const kept = new Set<string>();
    const pearls = settlementPearls(run, meta);
    // 完成名單檢查前保留修改選擇的機會。
    const keepers = settlement.kept.slice(0, bringBackSlots(meta));
    const replacements = new Set(keepers.map(choice => choice.replaceId).filter(id => meta.bay.some(resident => resident.id === id)));
    if (meta.bay.length + keepers.length - replacements.size > Math.max(meta.bay.length, bayCap(meta))) return false;
    if (!settlement.submitted) {
      settlement.submitted = true;
      settlement.pearls = pearls;
      if (!saveRun(run)) return false;
    }
    if (run.daily) {
      const key = run.daily.startsWith('W') ? 'weekly' : 'daily';
      const daily = meta[key]?.day === run.daily ? meta[key]! : { day: run.daily, best: 0, win: false, finalWon: false, paid: false };
      daily.best = Math.max(daily.best, totalStation(run));
      daily.win ||= settlement.win;
      if (run.finale === 'won') daily.finalWon = true;
      daily.paid = true;
      meta[key] = daily;
    } else if (settlement.win && (run.star ?? 0) >= (meta.maxStar ?? 0) && (meta.maxStar ?? 0) < MAX_STAR) {
      meta.maxStar = (run.star ?? 0) + 1;
    }
    // ★5 打倒統領者：記錄最快的遊玩時間（排行榜從雲端存檔讀這個）
    if (!run.daily && run.finale === 'won' && starOf(run) >= MAX_STAR && run.timed && (run.playMs ?? 0) > 0 && (!meta.best5 || run.playMs! < meta.best5.ms)) {
      meta.best5 = { ms: Math.round(run.playMs!), at: Date.now() };
    }
    recordCrew(meta, run);
    returnFromRun(meta, run.party);
    for (const { uid, replaceId } of keepers) {
      const mon = candidates.find(partner => partner.uid === uid);
      if (!mon || kept.has(uid)) continue;
      const replacesResident = replaceId && meta.bay.some(resident => resident.id === replaceId);
      const resident = addBayMon(meta, mon, replacesResident ? replaceId : undefined);
      recordPartner(resident, run, uid);
      if (replacesResident && meta.selected === replaceId) meta.selected = resident.id;
      kept.add(uid);
    }
    const released = candidates.filter(mon => !kept.has(mon.uid)).reduce((sum, mon) => sum + releaseValue(mon), 0);
    meta.pearls += pearls + released;
    meta.totalPearls += pearls + released;
    meta.runs++;
    settleEggs(meta, run.eggs ?? []);
    settleBounty(meta, run);
    meta.lastSettlementId = id;
    if (!saveMeta(meta)) return false;
  }

  const dexSaved = updateDex(dex => {
    if (dex.lastSettlementId === id) return;
    dex.bestStation = Math.max(dex.bestStation, totalStation(run));
    if (settlement.win) dex.clears++;
    dex.lastSettlementId = id;
  });
  return dexSaved && saveRun(null);
}

export function completeSettlement(id: string): Promise<boolean> {
  return withBayLock(() => commitSettlement(id));
}
