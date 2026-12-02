// 正式版的對戰伺服器：Cloudflare Workers ＋ Durable Objects（一個房間碼一個 Room，負責當裁判）。
// 部署：npx wrangler deploy（設定在 wrangler.toml）。遊戲連到 wss://<網址>/ws?create=1 或 /ws?code=1234
import { PvpRoom } from '../src/game/pvpRoom';
import { attach, isRoomCode, randomCode, SERVER_VERSION } from './hub';
import { handleAccount, routeAccount, type AcctStore } from './accounts';

interface Env { ROOMS: DurableObjectNamespace; ACCOUNTS: DurableObjectNamespace }

// 遊戲在 GitHub Pages、伺服器在 workers.dev：要允許跨網域呼叫（登入用的是 Authorization 標頭，不用 cookie）
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '86400' };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...CORS } });

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    // 帳號：/api/register、/api/login、/api/load、/api/save、/api/logout、/api/password
    if (url.pathname.startsWith('/api/')) {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
      if (req.method !== 'POST') return json(405, { error: '只接受 POST' });
      let input: Record<string, unknown> = {};
      try { input = await req.json(); } catch { return json(400, { error: '資料格式不正確' }); }
      const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '') || null;
      const r = await routeAccount(url.pathname, input, token, async (owner, op) => {
        const res = await env.ACCOUNTS.get(env.ACCOUNTS.idFromName(owner)).fetch(new Request(`https://acct/${op}`, { method: 'POST', body: JSON.stringify({ input, token }) }));
        return { status: res.status, body: await res.json() as Record<string, unknown> };
      });
      return json(r.status, r.body);
    }
    if (url.pathname !== '/ws') return new Response(`tide-hunter pvp ${SERVER_VERSION}`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('需要 WebSocket', { status: 426 });
    const create = url.searchParams.get('create') === '1';
    const code = create ? randomCode() : url.searchParams.get('code') ?? '';
    if (!isRoomCode(code)) return new Response('房間碼要是 4 位數字', { status: 400 });
    url.searchParams.set('code', code);
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(new Request(url.toString(), req));
  },
};

export class Room {
  private room: PvpRoom | null = null;
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url), code = url.searchParams.get('code') ?? '', create = url.searchParams.get('create') === '1';
    if (!this.room) { this.room = new PvpRoom(code, SERVER_VERSION); this.room.onEmpty = () => { this.room = null; }; }
    const pair = new WebSocketPair(), client = pair[0], server = pair[1];
    server.accept();
    const h = attach(this.room, { send: (d) => server.send(d), close: () => server.close() }, create);
    server.addEventListener('message', (e) => h.onMessage(String(e.data)));
    server.addEventListener('close', () => h.onClose());
    server.addEventListener('error', () => h.onClose());
    return new Response(null, { status: 101, webSocket: client } as ResponseInit);
  }
}

/** 一個帳號一個 Durable Object：帳號資料、登入憑證、雲端存檔都存在這裡 */
export class Account {
  private store: AcctStore;
  constructor(ctx: { storage: AcctStore }) { this.store = ctx.storage; }
  async fetch(req: Request): Promise<Response> {
    const op = new URL(req.url).pathname.slice(1);
    const { input, token } = await req.json() as { input: Record<string, unknown>; token: string | null };
    const r = await handleAccount(this.store, op, input ?? {}, token);
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }
}
