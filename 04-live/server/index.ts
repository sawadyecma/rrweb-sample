import { serve, upgradeWebSocket } from '@hono/node-server';
import { Hono } from 'hono';
import { WebSocketServer } from 'ws';
import { LiveSession } from './live-session.ts';
import { API_PORT } from './port.ts';

const sessions = new Map<string, LiveSession>();
const app = new Hono();

// 配信者: つなぐと配信の ID を返し、以降はイベントを 1 件ずつ受け取る
app.get(
  '/api/live/publish',
  upgradeWebSocket(() => {
    const session = new LiveSession();
    return {
      onOpen(_, ws) {
        sessions.set(session.id, session);
        ws.send(session.id);
      },
      onMessage(message) {
        session.publish(JSON.parse(String(message.data)));
      },
      onClose() {
        sessions.delete(session.id);
        session.end();
      },
    };
  }),
);

// 視聴者: 受け取るだけで、何も送らない
app.get(
  '/api/live/:id/watch',
  upgradeWebSocket((c) => {
    const session = sessions.get(c.req.param('id') ?? '');
    return {
      onOpen(_, ws) {
        if (session) session.join(ws);
        else ws.close(4404);
      },
      onClose(_, ws) {
        session?.leave(ws);
      },
    };
  }),
);

serve(
  {
    fetch: app.fetch,
    // 認証がないので、このマシンの外からは接続できないようにする
    hostname: '127.0.0.1',
    port: API_PORT,
    websocket: {
      server: new WebSocketServer({ noServer: true, maxPayload: 10 * 1024 * 1024 }),
    },
  },
  () => console.log(`API: http://127.0.0.1:${API_PORT}`),
);
