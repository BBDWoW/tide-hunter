// 本機測試用的對戰伺服器：npx tsx server/dev.ts（預設 ws://localhost:8787）
// 遊戲用開發模式開啟時會自動連到這裡；正式版連 Cloudflare（server/worker.ts）。
import { WebSocketServer } from 'ws';
import { PvpRoom } from '../src/game/pvpRoom';
import { attach, isRoomCode, randomCode, SERVER_VERSION } from './hub';

const port = Number(process.env.PORT) || 8787;
const rooms = new Map<string, PvpRoom>();
const wss = new WebSocketServer({ port });
wss.on('connection', (ws, req) => {
  const url = new URL(req.url ?? '/', 'http://x');
  const create = url.searchParams.get('create') === '1';
  let code = url.searchParams.get('code') ?? '';
  if (create) { do code = randomCode(); while (rooms.has(code)); }
  if (!isRoomCode(code)) { ws.send(JSON.stringify({ t: 'error', msg: '房間碼要是 4 位數字' })); ws.close(); return; }
  let room = rooms.get(code);
  if (!room) {
    room = new PvpRoom(code, SERVER_VERSION);
    room.onEmpty = () => rooms.delete(code);
    if (create) rooms.set(code, room);
  }
  const h = attach(room, { send: (d) => ws.send(d), close: () => ws.close() }, create);
  ws.on('message', (d) => h.onMessage(String(d)));
  ws.on('close', () => h.onClose());
});
console.log(`對戰測試伺服器：ws://localhost:${port}（版本 ${SERVER_VERSION}）`);
