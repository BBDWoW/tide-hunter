// 本機測試用的對戰伺服器：npx tsx server/dev.ts（預設 ws://localhost:8787）
// 遊戲用開發模式開啟時會自動連到這裡；正式版連 Cloudflare（server/worker.ts）。
import { enqueueGift, GIFT_ADMIN, reserveGift, sendGift } from './gifts';
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { handleAccount, memoryStore, normName, routeAccount, tokenOwner, type AcctStore } from './accounts';
import { ghostFromSave, memoryBoardStore, statsFromSave, updateBoard, viewBoard, viewGhosts } from './board';
import { PvpRoom } from '../src/game/pvpRoom';
import { accountAuthorizer, attach, isRoomCode, randomCode, SERVER_VERSION } from './hub';

const port = Number(process.env.PORT) || 8787;
const rooms = new Map<string, PvpRoom>();
// 帳號：記憶體版（重開伺服器就清空）
const accounts = new Map<string, AcctStore>();
// 排行榜：記憶體版
const board = memoryBoardStore();
const server = createServer(async (req, res) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type, authorization' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
  const url = new URL(req.url ?? '/', 'http://x');
  if (url.pathname === '/board') {
    const token = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
    let owner = token ? tokenOwner(token) : null;
    if (owner && (!accounts.has(owner) || (await handleAccount(accounts.get(owner)!, 'check', {}, token)).status !== 200)) owner = null;
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', ...cors, 'access-control-allow-methods': 'GET, OPTIONS' }); res.end(JSON.stringify(await viewBoard(board, owner))); return;
  }
  if (url.pathname === '/ghosts') {
    const token = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', ...cors, 'access-control-allow-methods': 'GET, OPTIONS' }); res.end(JSON.stringify(await viewGhosts(board, token ? tokenOwner(token) : null))); return;
  }
  if (!url.pathname.startsWith('/api/') || req.method !== 'POST') { res.writeHead(404, cors); res.end(); return; }
  let raw = ''; for await (const c of req) raw += c;
  let input: Record<string, unknown> = {}; try { input = JSON.parse(raw || '{}'); } catch { /* 空的 */ }
  const token = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '') || null;
  if (url.pathname === '/api/gift') {
    const admin = accounts.get(GIFT_ADMIN);
    const r = await sendGift(input, async () => !!admin && (await handleAccount(admin, 'check', {}, token)).status === 200,
      gift => reserveGift(board, gift), (owner, gift) => enqueueGift(accounts.get(owner)!, gift, Date.now()));
    res.writeHead(r.status, { 'content-type': 'application/json; charset=utf-8', ...cors }); res.end(JSON.stringify(r.body)); return;
  }
  const r = await routeAccount(url.pathname, input, token, (owner, op) => {
    if (!accounts.has(owner)) accounts.set(owner, memoryStore());
    return handleAccount(accounts.get(owner)!, op, input, token).then(async (r) => {
      if (r.status === 200 && (op === 'save' || op === 'register') && input.save) { const st = statsFromSave(input.save as Record<string, string>); if (st) await updateBoard(board, owner, { ...st, crew: ghostFromSave(input.save as Record<string, string>) }); }
      return r;
    });
  });
  res.writeHead(r.status, { 'content-type': 'application/json; charset=utf-8', ...cors }); res.end(JSON.stringify(r.body));
});
server.listen(port);
const wss = new WebSocketServer({ server });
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
  // 專屬夥伴的授權帳號：環境變數 TIDE_COMPANION_GIFT_ACCOUNT
  const authorize = accountAuthorizer(process.env.TIDE_COMPANION_GIFT_ACCOUNT, async (owner, token) => {
    const store = accounts.get(owner); if (!store) return null;
    const r = await handleAccount(store, 'check', {}, token);
    return r.status === 200 ? { name: String(r.body.name ?? ''), pusen: r.body.pusen === true, blessings:r.body.blessings as [string,string][]|undefined, origins:r.body.origins as [string,string[]][]|undefined } : null;
  }, tokenOwner, normName);
  const h = attach(room, { send: (d) => ws.send(d), close: () => ws.close() }, create, authorize);
  ws.on('message', (d) => h.onMessage(String(d)));
  ws.on('close', () => h.onClose());
});
console.log(`對戰測試伺服器：ws://localhost:${port}（版本 ${SERVER_VERSION}）`);
