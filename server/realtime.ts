import type { Server as HttpServer, IncomingMessage } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { db } from './db.js';

export interface RealtimeEvent {
  type:
    | 'notification:new'
    | 'chat:message'
    | 'chat:read'
    | 'chat:wallpaper'
    | 'friendship:updated';
  payload: any;
}

const clientsByUser = new Map<string, Set<WebSocket>>();
let heartbeatTimer: NodeJS.Timeout | null = null;

function addUserSocket(userId: string, ws: WebSocket) {
  let set = clientsByUser.get(userId);
  if (!set) {
    set = new Set<WebSocket>();
    clientsByUser.set(userId, set);
  }
  set.add(ws);
}

function removeUserSocket(userId: string, ws: WebSocket) {
  const set = clientsByUser.get(userId);
  if (!set) return;
  set.delete(ws);
  if (set.size === 0) {
    clientsByUser.delete(userId);
  }
}

export function sendRealtimeEvent(userId: string, event: RealtimeEvent): void {
  if (!userId) return;
  const set = clientsByUser.get(userId);
  if (!set || set.size === 0) return;

  const serialized = JSON.stringify({
    ...event,
    ts: new Date().toISOString(),
  });

  for (const ws of set) {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(serialized);
      } catch {
        // Ignore broken pipe
      }
    }
  }
}

function extractToken(req: IncomingMessage): string {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  try {
    const parsed = new URL(req.url || '/', 'http://localhost');
    const qToken = parsed.searchParams.get('token');
    if (qToken) return qToken.trim();
  } catch {
    // Ignore malformed URL
  }
  return '';
}

export function attachRealtimeServer(server: HttpServer) {
  const wss = new WebSocketServer({ noServer: true });

  wss.on('connection', (ws: WebSocket, _req: IncomingMessage, userId: string) => {
    (ws as any).__isAlive = true;
    (ws as any).__userId = userId;
    addUserSocket(userId, ws);

    ws.on('pong', () => {
      (ws as any).__isAlive = true;
    });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg?.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
        }
      } catch {
        // Ignore non-JSON frames
      }
    });

    ws.on('close', () => {
      removeUserSocket(userId, ws);
    });

    ws.on('error', () => {
      removeUserSocket(userId, ws);
    });

    try {
      ws.send(JSON.stringify({ type: 'connected', userId, ts: new Date().toISOString() }));
    } catch {
      // Ignore
    }
  });

  if (!heartbeatTimer) {
    heartbeatTimer = setInterval(() => {
      for (const [uid, set] of clientsByUser.entries()) {
        for (const ws of set) {
          if ((ws as any).__isAlive === false) {
            removeUserSocket(uid, ws);
            ws.terminate();
            continue;
          }
          (ws as any).__isAlive = false;
          try {
            ws.ping();
          } catch {
            removeUserSocket(uid, ws);
          }
        }
      }
    }, 30000);
  }

  server.on('upgrade', async (req, socket, head) => {
    try {
      const reqPath = (req.url || '').split('?')[0];
      if (reqPath !== '/ws') {
        return; // Let Vite HMR or other upgrade handlers (if any) handle non-/ws paths
      }

      const token = extractToken(req);
      const validation = await db.validateSession(token);
      if (!validation.isValid || !validation.user?.id) {
        socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
        socket.destroy();
        return;
      }

      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req, validation.user!.id);
      });
    } catch {
      socket.write('HTTP/1.1 500 Internal Server Error\r\nConnection: close\r\n\r\n');
      socket.destroy();
    }
  });

  return wss;
}
