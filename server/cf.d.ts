// Cloudflare Workers 執行環境提供的型別（只宣告用到的部分，不另外安裝套件）
interface CfWebSocket { accept(): void; send(d: string): void; close(code?: number, reason?: string): void; addEventListener(t: 'message', fn: (e: { data: unknown }) => void): void; addEventListener(t: 'close' | 'error', fn: () => void): void }
declare const WebSocketPair: { new (): { 0: CfWebSocket; 1: CfWebSocket } };
interface DurableObjectStub { fetch(req: Request): Promise<Response> }
interface DurableObjectNamespace { idFromName(name: string): unknown; get(id: unknown): DurableObjectStub }
