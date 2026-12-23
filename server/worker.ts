// 正式版的對戰伺服器：Cloudflare Workers ＋ Durable Objects（一個房間碼一個 Room，負責當裁判）。
// 部署：npx wrangler deploy（設定在 wrangler.toml）。遊戲連到 wss://<網址>/ws?create=1 或 /ws?code=1234
import { enqueueGift, GIFT_ADMIN, reserveGift, sendGift, type Gift } from './gifts';
import { PvpRoom } from '../src/game/pvpRoom';
import { accountAuthorizer, attach, isRoomCode, randomCode, SERVER_VERSION } from './hub';
import { handleAccount, normName, routeAccount, tokenOwner, type AcctStore } from './accounts';
import { ghostFromSave, statsFromSave, updateBoard, viewBoard, viewGhosts, type BoardStore } from './board';

interface Env { ROOMS: DurableObjectNamespace; ACCOUNTS: DurableObjectNamespace; BOARD: DurableObjectNamespace; TIDE_COMPANION_GIFT_ACCOUNT?: string }

// 遊戲在 GitHub Pages、伺服器在 workers.dev：要允許跨網域呼叫（登入用的是 Authorization 標頭，不用 cookie）
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '86400' };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...CORS } });

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    // 排行榜：★5 最快通關、圖鑑收服數量（有帶登入憑證的話，附上自己的名次）
    if (url.pathname === '/board') {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...CORS, 'access-control-allow-methods': 'GET, OPTIONS' } });
      const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
      // 先跟帳號確認憑證是真的，才給自己的名次（不然有人能假造憑證查別人的帳號對應哪個名字）
      let owner = token ? tokenOwner(token) : null;
      if (owner) {
        const ck = await env.ACCOUNTS.get(env.ACCOUNTS.idFromName(owner)).fetch(new Request('https://acct/check', { method: 'POST', body: JSON.stringify({ input: {}, token }) }));
        if (ck.status !== 200) owner = null;
      }
      const res = await env.BOARD.get(env.BOARD.idFromName('main')).fetch(new Request('https://board/view', { method: 'POST', body: JSON.stringify({ owner }) }));
      return new Response(await res.text(), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS } });
    }
    // 幽靈船：隨機幾支別的玩家的隊伍（帶登入憑證的話不會拿到自己的）
    if (url.pathname === '/ghosts') {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...CORS, 'access-control-allow-methods': 'GET, OPTIONS' } });
      const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
      const owner = token ? tokenOwner(token) : null;
      const res = await env.BOARD.get(env.BOARD.idFromName('main')).fetch(new Request('https://board/ghosts', { method: 'POST', body: JSON.stringify({ owner }) }));
      return new Response(await res.text(), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS } });
    }
    // 帳號：/api/register、/api/login、/api/load、/api/save、/api/logout、/api/password
    if (url.pathname.startsWith('/api/')) {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
      if (req.method !== 'POST') return json(405, { error: '只接受 POST' });
      let input: Record<string, unknown> = {};
      try { input = await req.json(); } catch { return json(400, { error: '資料格式不正確' }); }
      const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '') || null;
      if (url.pathname === '/api/gift') {
        const call = async (stub: DurableObjectStub, path: string, body: unknown) => {
          const res = await stub.fetch(new Request('https://internal/' + path, { method: 'POST', body: JSON.stringify(body) }));
          return { status: res.status, body: await res.json() as Record<string, unknown> };
        };
        const account = (owner: string) => env.ACCOUNTS.get(env.ACCOUNTS.idFromName(owner));
        const r = await sendGift(input, async () => {
          if (!token || !token.startsWith(GIFT_ADMIN + '.') || token.length > 300) return false;
          const result = await call(account(GIFT_ADMIN), 'check', { token, input: {} });
          return result.status === 200 && result.body.name === GIFT_ADMIN;
        }, gift => call(env.BOARD.get(env.BOARD.idFromName('main')), 'reserve', gift),
           (owner, gift) => call(account(owner), 'enqueue', gift));
        return json(r.status, r.body);
      }
      const r = await routeAccount(url.pathname, input, token, async (owner, op) => {
        const res = await env.ACCOUNTS.get(env.ACCOUNTS.idFromName(owner)).fetch(new Request(`https://acct/${op}`, { method: 'POST', body: JSON.stringify({ input, token, owner }) }));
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
  private env: Env;
  constructor(_ctx: unknown, env: Env) { this.env = env; }
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url), code = url.searchParams.get('code') ?? '', create = url.searchParams.get('create') === '1';
    if (!this.room) { this.room = new PvpRoom(code, SERVER_VERSION); this.room.onEmpty = () => { this.room = null; }; }
    const pair = new WebSocketPair(), client = pair[0], server = pair[1];
    server.accept();
    // 專屬夥伴：向帳號系統確認是授權帳號
    const env = this.env;
    const authorize = accountAuthorizer(env.TIDE_COMPANION_GIFT_ACCOUNT, async (owner, token) => {
      const res = await env.ACCOUNTS.get(env.ACCOUNTS.idFromName(owner)).fetch(new Request('https://acct/check', { method: 'POST', body: JSON.stringify({ input: {}, token }) }));
      if (res.status !== 200) return null;
      return await res.json() as {name:string; pusen?:boolean; blessings?:[string,string][]; origins?:[string,string[]][]};
    }, tokenOwner, normName);
    const h = attach(this.room, { send: (d) => server.send(d), close: () => server.close() }, create, authorize);
    server.addEventListener('message', (e) => h.onMessage(String(e.data)));
    server.addEventListener('close', () => h.onClose());
    server.addEventListener('error', () => h.onClose());
    return new Response(null, { status: 101, webSocket: client } as ResponseInit);
  }
}

/** 一個帳號一個 Durable Object：帳號資料、登入憑證、雲端存檔都存在這裡 */
export class Account {
  private store: AcctStore;
  private env: Env;
  constructor(ctx: { storage: AcctStore }, env: Env) { this.store = ctx.storage; this.env = env; }
  async fetch(req: Request): Promise<Response> {
    const op = new URL(req.url).pathname.slice(1);
    if (op === 'enqueue') {
      const gift = await req.json() as Gift;
      const r = await this.store.transaction!(tx => enqueueGift(tx, gift, Date.now()));
      return json(r.status, r.body);
    }
    const { input, token, owner } = await req.json() as { input: Record<string, unknown>; token: string | null; owner?: string };
    const r = await handleAccount(this.store, op, input ?? {}, token, Date.now(), this.env.TIDE_COMPANION_GIFT_ACCOUNT);
    // 存檔成功：把成績交給排行榜（失敗不影響存檔）
    if (r.status === 200 && owner && (op === 'save' || op === 'register') && input?.save) {
      const stats = statsFromSave(input.save as Record<string, string>);
      if (stats) Object.assign(stats, { crew: ghostFromSave(input.save as Record<string, string>) });
      if (stats) await this.env.BOARD.get(this.env.BOARD.idFromName('main')).fetch(new Request('https://board/update', { method: 'POST', body: JSON.stringify({ owner, stats }) })).catch(() => {});
    }
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }
}

/** 排行榜（只有一個）：每個玩家一筆成績 */
export class Board {
  private store: BoardStore;
  constructor(ctx: { storage: BoardStore }) { this.store = ctx.storage; }
  async fetch(req: Request): Promise<Response> {
    const op = new URL(req.url).pathname.slice(1);
    if (op === 'reserve') {
      const gift = await req.json() as Gift;
      const r = await this.store.transaction!(tx => reserveGift(tx, gift));
      return json(r.status, r.body);
    }
    const body = await req.json() as { owner?: string | null; stats?: Parameters<typeof updateBoard>[2] };
    if (op === 'ghosts') return new Response(JSON.stringify(await viewGhosts(this.store, body.owner)));
    if (op === 'update' && body.owner && body.stats) { await updateBoard(this.store, body.owner, body.stats); return new Response('ok'); }
    if (op === 'view') return new Response(JSON.stringify(await viewBoard(this.store, body.owner)));
    return new Response('not found', { status: 404 });
  }
}

