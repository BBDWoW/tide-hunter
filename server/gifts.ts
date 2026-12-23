// 只在伺服器使用。暱稱查找及收件人綁定由排行榜負責，公開 API 不回傳登入帳號。
import { SUBJECT_LIMIT, MESSAGE_LIMIT, INBOX_LIMIT, type Letter } from '../src/game/mail';
import { FORMS } from '../src/data/creatures';
import { cleanMaterials, ORIGIN } from '../src/data/origin';
import { META_KEY, newBayMon, type Meta } from '../src/game/meta';
import { boardName, type BoardRow, type BoardStore } from './board';
import type { AcctResult, AcctStore, CloudSave } from './accounts';

export const GIFT_ADMIN = '30972738';
export interface Gift {
  id: string;
  nickname: string;
  pearls: number;
  form: string;
  mutant: boolean;
  materials?: string[];
  choice?: string;
  subject?: string;
  message?: string;
}
interface Pending { id?: string; pearls: number; form: string; mutant: boolean; materials?: string[] }
/** 收過的始祖：棲息灣編號與四枚結晶，連線對戰用來核對 */
export type OriginGrant = [string, string[]];
interface Reservation {
  gift: string;
  owner?: string;
  choices?: { key: string; owner: string; rank: number; dex: number }[];
}
const fail = (status: number, error: string): AcctResult => ({ status, body: { error } });
export const denied = () => fail(403, '沒有贈送權限');
const success = (body: Record<string, unknown>): AcctResult => ({ status: 200, body });
export const uuid = (x: unknown): x is string => typeof x === 'string' && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(x);

export function parseGift(raw: Record<string, unknown>): Gift | null {
  if (!raw || !uuid(raw.id) || typeof raw.nickname !== 'string') return null;
  const nickname = raw.nickname.normalize('NFKC').trim().replace(/\s+/g, ' ');
  if (!nickname || nickname !== boardName(nickname) || ['無名的獵手', '匿名漁夫'].includes(nickname)) return null;
  const { subject = '', message = '' } = raw;
  if (typeof subject !== 'string' || subject.length > SUBJECT_LIMIT || /[\r\n]/.test(subject) ||
      typeof message !== 'string' || message.length > MESSAGE_LIMIT) return null;
  const { pearls = 0, form = '', mutant = false, choice } = raw;
  if (typeof pearls !== 'number' || !Number.isSafeInteger(pearls) || pearls < 0 || pearls > 999999 ||
      typeof form !== 'string' || typeof mutant !== 'boolean' || (choice !== undefined && !uuid(choice))) return null;
  if (form ? !Object.hasOwn(FORMS, form) || (FORMS[form].secret && form !== 'pusen' && form !== ORIGIN) : (!pearls && !message.trim()) || mutant) return null;
  // 只有始祖要帶結晶，而且牠沒有異變配色
  const materials = form === ORIGIN ? cleanMaterials(raw.materials) : undefined;
  if (materials === null || (materials ? mutant : raw.materials !== undefined)) return null;
  return { id: raw.id, nickname, pearls, form, mutant, ...(materials && { materials }), choice, subject: subject.trim(), message: message.trim() };
}

// 先固定收件人，再跨物件送出。即使回應遺失、玩家改名，也不會發到第二個帳號。
export async function reserveGift(store: BoardStore, gift: Gift): Promise<AcctResult> {
  const key = 'gift:' + gift.id;
  // 排行榜只保留信件摘要供重試核對，不永久留存信件原文。
  const legacy = JSON.stringify([gift.nickname, gift.pearls, gift.form, gift.mutant, ...(gift.materials ?? [])]);
  const fingerprint = gift.subject || gift.message
    ? Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
        new TextEncoder().encode(JSON.stringify([legacy, gift.subject, gift.message]))))).join('-')
    : legacy;
  const old = await store.get<Reservation>(key);
  if (old && old.gift !== fingerprint) return fail(409, '贈送內容有變動，請重新送出');
  if (old?.owner) return success({ owner: old.owner });
  const rows = [...(await store.list<BoardRow>({ prefix: 'r:' })).values()];
  const matches = rows.filter(r => r.name === gift.nickname);
  if (!matches.length) return fail(404, '查無這個公開暱稱');
  let owner = matches[0].owner;
  if (matches.length > 1 || old?.choices || gift.choice) {
    const ranked = rows.filter(r => r.dex > 0).sort((a, b) => b.dex - a.dex || a.dexAt - b.dexAt);
    const choices = matches.map(r => ({
      owner: r.owner, rank: ranked.indexOf(r) + 1, dex: r.dex,
      key: old?.choices?.find(c => c.owner === r.owner && c.dex === r.dex && c.rank === ranked.indexOf(r) + 1)?.key ?? crypto.randomUUID(),
    }));
    const selected = choices.find(c => c.key === gift.choice && c.rank > 0 && c.rank <= 50);
    if (!selected) {
      await store.put(key, { gift: fingerprint, choices });
      return success({ choices: choices.filter(c => c.rank > 0 && c.rank <= 50).map(({ key, rank, dex }) => ({ key, rank, dex })) });
    }
    owner = selected.owner;
  }
  await store.put(key, { owner, gift: fingerprint });
  return success({ owner });
}

// 始祖的編號固定用贈送編號，入帳與連線核對才對得上
const originBayId = (g: Pending) => 'm' + g.id;
function merge(save: CloudSave, queue: Pending[], now: number): CloudSave | null {
  try {
    const meta: Meta = save.data[META_KEY] === undefined
      ? { version: 1, pearls: 0, totalPearls: 0, upgrades: {}, recruits: [], bay: [], runs: 0 }
      : JSON.parse(save.data[META_KEY]);
    if (meta?.version !== 1 || !Array.isArray(meta.bay)) return null;
    for (const g of queue) {
      if (g.pearls) {
        for (const k of ['pearls', 'totalPearls'] as const) {
          if (!Number.isSafeInteger(meta[k]) || !Number.isSafeInteger(meta[k] + g.pearls)) return null;
          meta[k] += g.pearls;
        }
      }
      if (g.form) {
        meta.bay.push({ ...newBayMon(g.form, g.mutant), id: g.materials ? originBayId(g) : 'm' + crypto.randomUUID(), ...(g.materials && { materials: g.materials }) });
        meta.recruitDiscoveries ??= {};
        meta.recruitDiscoveries[g.form] ??= new Date(now).toISOString().slice(0, 10);
      }
    }
    const data = { ...save.data, [META_KEY]: JSON.stringify(meta) };
    if (JSON.stringify(data).length > 1_500_000) return null;
    return { ...save, data, updated: now, rev: save.rev + 1, rewardRev: save.rev + 1 };
  } catch { return null; }
}

// 以下兩個函式皆由收件人帳號的儲存交易包住。寄送時不改存檔版本，讓在線玩家先存完。
export async function enqueueGift(store: AcctStore, gift: Gift, now: number): Promise<AcctResult> {
  const key = 'receipt:' + gift.id;
  if (await store.get(key)) return success({ queued: true, duplicate: true });
  const save = await store.get<CloudSave>('save');
  if (!save || boardName(save.data['tidehunter.pvp.name']) !== gift.nickname)
    return fail(409, '玩家已改名，請確認最新暱稱');
  const { id, pearls, form, mutant, materials, subject = '', message = '' } = gift;
  if (form || pearls) {
    const queue = await store.get<Pending[]>('pendingGifts') ?? [];
    if (queue.length >= 100) return fail(409, '待入帳獎勵已滿，請玩家先登入');
    queue.push({ id, pearls, form, mutant, ...(materials && { materials }) });
    if (!merge(save, queue, now)) return fail(409, '玩家存檔暫時無法接收獎勵');
    await store.put('pendingGifts', queue);
  }
  const letters = await store.get<Letter[]>('inbox') ?? [];
  letters.unshift({ id, subject, message, pearls, form, mutant, sentAt: now, read: false });
  await store.put('inbox', letters.slice(0, INBOX_LIMIT));
  await store.put(key, { now });
  return success({ queued: true });
}

// 讀信不動雲端進度，入帳狀態以交易內的待領清單為準。
export async function inbox(store: AcctStore, readId: unknown, summary: boolean): Promise<AcctResult> {
  const letters = await store.get<Letter[]>('inbox') ?? [];
  if (summary) return success({ unread: letters.some(m => !m.read) });
  if (readId !== undefined) {
    const letter = letters.find(m => m.id === readId);
    if (!letter) return fail(404, '找不到這封信');
    if (!letter.read) {
      letter.read = true;
      await store.put('inbox', letters);
    }
  }
  const pending = new Set((await store.get<Pending[]>('pendingGifts') ?? []).map(g => g.id));
  return success({ letters: letters.map(m => ({ ...m, pending: pending.has(m.id) })) });
}

export async function applyGifts(store: AcctStore, save: CloudSave, now: number) {
  const queue = await store.get<Pending[]>('pendingGifts');
  if (!queue?.length) return save;
  const next = merge(save, queue, now);
  if (!next) return save;
  if (queue.some(g => g.form === 'pusen')) await store.put('pusenGranted', true);
  const origins = queue.filter(g => g.materials).map((g): OriginGrant => [originBayId(g), g.materials!]);
  if (origins.length) await store.put('originGrants', [...await store.get<OriginGrant[]>('originGrants') ?? [], ...origins]);
  await store.delete('pendingGifts');
  return next;
}

// 先驗證授權再比對暱稱，外部無法直接指定收件帳號或呼叫內部操作。
export async function sendGift(raw: Record<string, unknown>, authorize: () => Promise<boolean>,
  reserve: (gift: Gift) => Promise<AcctResult>, enqueue: (owner: string, gift: Gift) => Promise<AcctResult>) {
  if (!await authorize()) return denied();
  const gift = parseGift(raw);
  if (!gift) return fail(400, '請確認暱稱與贈送內容');
  const result = await reserve(gift);
  if (typeof result.body.owner !== 'string') return result;
  return enqueue(result.body.owner, gift);
}
