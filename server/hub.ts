// 房間管理（本機測試伺服器和 Cloudflare 共用的部分）：依房間碼找房間、建立新房間。
import changelog from '../src/data/changelog.json';
import { isRoomCode, type ClientMsg, type ServerMsg } from '../src/game/pvp';
import { PvpRoom } from '../src/game/pvpRoom';
import type { SideId } from '../src/game/battle';

export const SERVER_VERSION = (changelog as { version: string }[])[0].version;

export interface Socket { send(data: string): void; close(): void }

/** 一條連線：第一則訊息必須是 hello，之後才轉給房間 */
/** authorize：用帳號登入憑證確認是不是授權帳號（可以帶專屬夥伴）。沒給就一律不授權 */
export type Authorize = (authToken: string | undefined) => Promise<boolean | { exclusive: boolean; pusen: boolean; blessings?:[string,string][]; origins?:[string,string[]][] }>;
export function attach(room: PvpRoom, ws: Socket, create: boolean, authorize?: Authorize): { onMessage(raw: string): void; onClose(): void } {
  let side: SideId | null = null, pending: Promise<void> | null = null, closed = false;
  const queue: ClientMsg[] = [];
  const conn = { send: (m: ServerMsg) => ws.send(JSON.stringify(m)) };
  const exists = room.players.some((p) => p);
  if (create && exists) { conn.send({ t: 'error', msg: '這個房間碼剛好被用走了，請再建立一次' }); ws.close(); }
  if (!create && !exists) { conn.send({ t: 'error', msg: '找不到這個房間，請確認房間碼' }); ws.close(); }
  return {
    onMessage(raw) {
      let msg: ClientMsg;
      try { msg = JSON.parse(raw); } catch { return; }
      if (side == null) {
        // 驗證帳號中先排隊，驗證完依序送進房間
        if (pending) { queue.push(msg); return; }
        if (msg.t !== 'hello') return;
        const hello = msg;
        pending = (authorize ? authorize(typeof hello.auth === 'string' ? hello.auth : undefined).catch(() => false) : Promise.resolve(false)).then((ok) => {
          if (closed) return;
          side = room.connect(conn, hello, typeof ok === 'boolean' ? ok : ok.exclusive, typeof ok === 'object' && ok.pusen, typeof ok === 'object'?ok.blessings:undefined, typeof ok === 'object'?ok.origins:undefined);
          if (side == null) { ws.close(); return; }
          for (const m of queue.splice(0)) room.message(side, m);
        });
        return;
      }
      room.message(side, msg);
    },
    onClose() { closed = true; if (side != null) room.disconnect(side); },
  };
}

/**
 * 建立帳號授權檢查：先從憑證找出帳號，再向帳號系統確認憑證有效、取得帳號名稱，
 * 名稱和授權帳號（TIDE_COMPANION_GIFT_ACCOUNT）一樣才算授權。
 * checkToken(owner, token)：回傳帳號名稱；憑證無效回傳 null
 */
export function accountAuthorizer(giftAccount: string | undefined, checkToken: (owner: string, token: string) => Promise<string | {name:string; pusen?:boolean; blessings?:[string,string][]; origins?:[string,string[]][]} | null>, tokenOwner: (t: string) => string | null, normName: (n: string) => string): Authorize {
  return async (token) => {
    if (!token || token.length > 300) return false;
    const owner = tokenOwner(token);
    if (!owner) return false;
    const result = await checkToken(owner, token);
    if (!result) return false;
    const name = typeof result === 'string' ? result : result.name;
    if (!name || normName(name) !== owner) return false;
    const exclusive = !!giftAccount && owner === normName(giftAccount);
    if(typeof result==='object'&&(result.blessings?.length||result.origins?.length))return {exclusive,pusen:!!result.pusen,blessings:result.blessings,...(result.origins?.length&&{origins:result.origins})};
    return typeof result === 'object' && result.pusen === true ? {exclusive, pusen:true} : exclusive;
  };
}

export const randomCode = () => String(Math.floor(1000 + Math.random() * 9000));
export { isRoomCode };
