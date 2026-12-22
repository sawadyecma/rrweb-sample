import type { eventWithTime } from 'rrweb';
import Player from 'rrweb-player';
import 'rrweb-player/dist/style.css';
import type { SessionSummary } from '../server/storage.ts';
import { getById } from './dom.ts';
import './style.css';

const selectedId = new URLSearchParams(location.search).get('id');

void showSessions();
if (selectedId) void showPlayer(selectedId);

async function showSessions() {
  const list = getById('session-list');
  const message = getById('session-message');

  try {
    const sessions = await fetchJson<SessionSummary[]>('/api/sessions');
    list.replaceChildren(...sessions.map(createSessionItem));
    message.textContent = sessions.length === 0 ? 'まだ記録がありません。' : '';
  } catch (error) {
    message.textContent = `一覧を読み込めませんでした: ${String(error)}`;
  }
}

function createSessionItem({ id, startedAt, durationMs, eventCount }: SessionSummary) {
  const link = document.createElement('a');
  link.href = `/replay.html?id=${id}`;
  link.textContent = new Date(startedAt).toLocaleString('ja-JP');
  if (id === selectedId) link.setAttribute('aria-current', 'page');

  const item = document.createElement('li');
  item.append(link, `（${(durationMs / 1000).toFixed(1)} 秒、イベント ${eventCount} 件）`);
  return item;
}

async function showPlayer(id: string) {
  const root = getById('player');
  const message = getById('player-message');
  message.textContent = '読み込み中';

  try {
    const events = await fetchJson<eventWithTime[]>(
      `/api/sessions/${encodeURIComponent(id)}/events`,
    );
    message.textContent = '';
    new Player({
      target: root,
      props: { events, width: root.clientWidth, height: 360, autoPlay: false },
    });
  } catch (error) {
    message.textContent = `記録を読み込めませんでした: ${String(error)}`;
  }
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}
