// 連線對戰的網路連線：開發模式連本機測試伺服器（npx tsx server/dev.ts），正式版連 Cloudflare。
import { loadMeta } from '../game/meta';
import { APP_VERSION } from '../game/version';
import { PVP_PROTOCOL, type ClientMsg, type ServerMsg } from '../game/pvp';
import { pvpName, pvpToken } from '../game/pvpLocal';

/** 帳號的登入憑證（直接讀，避免和 account.ts 互相 import）：伺服器用來確認是不是授權帳號 */
function accountToken(): string | undefined {
  try { const s = JSON.parse(localStorage.getItem('tidehunter.account') || 'null'); return typeof s?.token === 'string' ? s.token : undefined; } catch { return undefined; }
}

/** 正式版的伺服器網址：部署好 Cloudflare 之後填在 .env 的 VITE_PVP_URL（例如 wss://tide-hunter-pvp.xxx.workers.dev） */
export const PVP_URL: string = (import.meta.env.VITE_PVP_URL as string | undefined) || (import.meta.env.DEV ? `ws://${location.hostname}:8787` : '');
export const pvpAvailable = () => !!PVP_URL;

export class PvpClient {
  private ws: WebSocket | null = null;
  private subs = new Set<(m: ServerMsg) => void>();
  code = '';
  private closed = false;
  private retries = 0;
  onStatus?: (s: 'open' | 'lost' | 'retrying' | 'closed') => void;

  constructor(private mode: { create: true } | { code: string }) { this.open(); }

  private open() {
    const q = 'create' in this.mode && !this.code ? 'create=1' : `code=${this.code || ('code' in this.mode ? this.mode.code : '')}`;
    const ws = new WebSocket(`${PVP_URL.replace(/\/$/, '')}/ws?${q}`);
    this.ws = ws;
    ws.onopen = () => { this.retries = 0; this.onStatus?.('open'); this.send({ t: 'hello', title: loadMeta().title ?? undefined, name: pvpName(), ver: APP_VERSION, proto: PVP_PROTOCOL, token: pvpToken(), auth: accountToken() }); };
    ws.onmessage = (e) => {
      let m: ServerMsg; try { m = JSON.parse(String(e.data)); } catch { return; }
      if (m.t === 'lobby') this.code = m.lobby.code;
      if (m.t === 'error' && !this.code) this.closed = true; // 還沒進房間就失敗：不要自動重連
      for (const fn of this.subs) fn(m);
    };
    ws.onclose = () => {
      if (this.closed) { this.onStatus?.('closed'); return; }
      // 進過房間後斷線：自動重連（最多 5 次）
      if (this.code && this.retries < 5) { this.retries++; this.onStatus?.('retrying'); setTimeout(() => this.open(), 1500 * this.retries); }
      else this.onStatus?.('lost');
    };
  }
  on(fn: (m: ServerMsg) => void) { this.subs.add(fn); return () => this.subs.delete(fn); }
  send(m: ClientMsg) { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m)); }
  close() { this.closed = true; this.ws?.close(); }
}
