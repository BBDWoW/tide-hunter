// 房間管理（本機測試伺服器和 Cloudflare 共用的部分）：依房間碼找房間、建立新房間。
import changelog from '../src/data/changelog.json';
import { isRoomCode, type ClientMsg, type ServerMsg } from '../src/game/pvp';
import { PvpRoom } from '../src/game/pvpRoom';
import type { SideId } from '../src/game/battle';

export const SERVER_VERSION = (changelog as { version: string }[])[0].version;

export interface Socket { send(data: string): void; close(): void }

/** 一條連線：第一則訊息必須是 hello，之後才轉給房間 */
export function attach(room: PvpRoom, ws: Socket, create: boolean): { onMessage(raw: string): void; onClose(): void } {
  let side: SideId | null = null;
  const conn = { send: (m: ServerMsg) => ws.send(JSON.stringify(m)) };
  const exists = room.players.some((p) => p);
  if (create && exists) { conn.send({ t: 'error', msg: '這個房間碼剛好被用走了，請再建立一次' }); ws.close(); }
  if (!create && !exists) { conn.send({ t: 'error', msg: '找不到這個房間，請確認房間碼' }); ws.close(); }
  return {
    onMessage(raw) {
      let msg: ClientMsg;
      try { msg = JSON.parse(raw); } catch { return; }
      if (side == null) {
        if (msg.t !== 'hello') return;
        side = room.connect(conn, msg);
        if (side == null) ws.close();
        return;
      }
      room.message(side, msg);
    },
    onClose() { if (side != null) room.disconnect(side); },
  };
}

export const randomCode = () => String(Math.floor(1000 + Math.random() * 9000));
export { isRoomCode };
