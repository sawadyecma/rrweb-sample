import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { API_PORT } from './port.ts';
import { listSessions, loadEvents, saveChunk } from './storage.ts';

const app = new Hono();

// id はフォルダ名になるので、使える文字を UUID のものに限る（../ などを通さない）
app.put(
  '/api/sessions/:id{[0-9a-f-]+}/chunks/:seq{[0-9]+}',
  bodyLimit({ maxSize: 10 * 1024 * 1024 }),
  async (c) => {
    const events: unknown = await c.req.json().catch(() => undefined);
    if (!Array.isArray(events)) {
      return c.json({ message: 'イベントの配列を送ってください' }, 400);
    }

    await saveChunk(c.req.param('id'), Number(c.req.param('seq')), events);
    return c.body(null, 204);
  },
);

app.get('/api/sessions', async (c) => c.json(await listSessions()));

app.get('/api/sessions/:id{[0-9a-f-]+}/events', async (c) => {
  const events = await loadEvents(c.req.param('id'));
  if (events.length === 0) return c.json({ message: '記録が見つかりません' }, 404);
  return c.json(events);
});

// 認証がないので、このマシンの外からは接続できないようにする
serve({ fetch: app.fetch, hostname: '127.0.0.1', port: API_PORT }, () => {
  console.log(`API: http://127.0.0.1:${API_PORT}`);
});
