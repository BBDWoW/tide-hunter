// 正式版的對戰伺服器：Cloudflare Workers ＋ Durable Objects（一個房間碼一個 Room，負責當裁判）。
// 部署：npx wrangler deploy（設定在 wrangler.toml）。遊戲連到 wss://<網址>/ws?create=1 或 /ws?code=1234
import { PvpRoom } from '../src/game/pvpRoom';
import { attach, isRoomCode, randomCode, SERVER_VERSION } from './hub';

interface Env { ROOMS: DurableObjectNamespace }

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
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
