// 本機測試用的對戰伺服器：npx tsx server/dev.ts（預設 ws://localhost:8787）
// 遊戲用開發模式開啟時會自動連到這裡；正式版連 Cloudflare（server/worker.ts）。
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { handleAccount, memoryStore, normName, routeAccount, tokenOwner, type AcctStore } from './accounts';
import { memoryBoardStore, statsFromSave, updateBoard, viewBoard } from './board';
import { handleNotify, memorySponsorStore, parseForm, probeInfo, thanksList } from './sponsor';
import { PvpRoom } from '../src/game/pvpRoom';
import { accountAuthorizer, attach, isRoomCode, randomCode, SERVER_VERSION } from './hub';

const port = Number(process.env.PORT) || 8787;
const rooms = new Map<string, PvpRoom>();
// 帳號：記憶體版（重開伺服器就清空）
const accounts = new Map<string, AcctStore>();
// 贊助：記憶體版。測試金鑰用環境變數 ECPAY_HASH_KEY、ECPAY_HASH_IV
const sponsors = memorySponsorStore();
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
  if (url.pathname.startsWith('/sponsor/')) {
    const send = (status: number, body: string, type = 'application/json; charset=utf-8') => { res.writeHead(status, { 'content-type': type, ...cors }); res.end(body); };
    if (url.pathname === '/sponsor/notify' && req.method === 'POST') {
      let raw = ''; for await (const c of req) raw += c;
      const r = await handleNotify(sponsors, parseForm(raw), process.env.ECPAY_HASH_KEY ?? '', process.env.ECPAY_HASH_IV ?? '');
      return send(r.status, r.text, 'text/plain; charset=utf-8');
    }
    if (url.pathname === '/sponsor/thanks') return send(200, JSON.stringify({ names: await thanksList(sponsors) }));
    if (url.pathname === '/sponsor/test') return send(200, JSON.stringify(await probeInfo(sponsors)));
    return send(404, '{}');
  }
  if (!url.pathname.startsWith('/api/') || req.method !== 'POST') { res.writeHead(404, cors); res.end(); return; }
  let raw = ''; for await (const c of req) raw += c;
  let input: Record<string, unknown> = {}; try { input = JSON.parse(raw || '{}'); } catch { /* 空的 */ }
  const token = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '') || null;
  const r = await routeAccount(url.pathname, input, token, (owner, op) => {
    if (!accounts.has(owner)) accounts.set(owner, memoryStore());
    return handleAccount(accounts.get(owner)!, op, input, token).then(async (r) => {
      if (r.status === 200 && (op === 'save' || op === 'register') && input.save) { const st = statsFromSave(input.save as Record<string, string>); if (st) await updateBoard(board, owner, st); }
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
    return r.status === 200 ? String(r.body.name ?? '') || null : null;
  }, tokenOwner, normName);
  const h = attach(room, { send: (d) => ws.send(d), close: () => ws.close() }, create, authorize);
  ws.on('message', (d) => h.onMessage(String(d)));
  ws.on('close', () => h.onClose());
});
console.log(`對戰測試伺服器：ws://localhost:${port}（版本 ${SERVER_VERSION}）`);
