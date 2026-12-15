// 版本與更新紀錄：每次更新時，在 src/data/changelog.json 最上面加一筆
// 正式版（1.0.0）之前的紀錄移到專案根目錄的 changelog-history.json（不打包進遊戲）
import changelog from '../data/changelog.json';

/** title：更新通知顯示的標題（沒有就顯示 v版本號） */
export interface ChangeEntry { version: string; date: string; title?: string; items: string[] }
// 空白版本僅供客戶端與伺服器對版，不建立更新通知或未讀標記。
export const APP_VERSION = changelog[0].version;
export const CHANGELOG: ChangeEntry[] = changelog.filter(entry => entry.items.length > 0);
const NEWS_VERSION = CHANGELOG[0].version;

const SEEN_KEY = 'tidehunter.seenVersion';
export const hasUnreadNews = () => { try { return localStorage.getItem(SEEN_KEY) !== NEWS_VERSION; } catch { return false; } };
export const markNewsRead = () => { try { localStorage.setItem(SEEN_KEY, NEWS_VERSION); } catch { /* 略過 */ } };

/** 向伺服器查詢最新版本號；查不到就回傳 null */
export async function fetchLatestVersion(): Promise<string | null> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const v = (await res.json()) as { version?: string };
    return v.version ?? null;
  } catch { return null; }
}
