import { EventType, IncrementalSource } from '@rrweb/types';
import { describe, type Lane } from './describe';
import { getById } from './dom';
import { formatSize, formatTime } from './format';
import type { RecordedEvent, Session } from './session';

const REFRESH_MS = 200;
const GZIP_EVERY = 10;
const STREAM_LENGTH = 7;
const JSON_LIMIT = 700;
const LANE_ORDER: Lane[] = ['page', 'pointer', 'click', 'input', 'change'];

/** 画面下の記録バーと、届いたイベントの一覧。 */
export function setupDeck(session: Session) {
  const lamp = getById('rec-lamp');
  const label = getById('rec-label');
  const time = getById('rec-time');
  const size = getById('rec-size');
  const toggle = getById<HTMLButtonElement>('rec-toggle');
  const track = getById<HTMLCanvasElement>('track');
  const list = getById('stream-list');
  const json = getById('stream-json');

  const styles = getComputedStyle(document.documentElement);
  const colors = Object.fromEntries(
    LANE_ORDER.map((lane) => [lane, styles.getPropertyValue(`--color-lane-${lane}`)]),
  ) as Record<Lane, string>;

  const drawTrack = () => {
    const ratio = window.devicePixelRatio;
    const { clientWidth, clientHeight } = track;
    if (!clientWidth) return;
    track.width = clientWidth * ratio;
    track.height = clientHeight * ratio;
    const context = track.getContext('2d');
    if (!context) return;
    context.scale(ratio, ratio);
    const laneHeight = clientHeight / LANE_ORDER.length;
    // 最初の 30 秒は幅を固定し、それ以降は全体が収まるように縮める
    const span = Math.max(30_000, session.elapsed);
    for (const { event } of session.events) {
      const { lane } = describe(event);
      const x = ((event.timestamp - session.startedAt) / span) * clientWidth;
      context.fillStyle = colors[lane];
      context.fillRect(Math.min(x, clientWidth - 2), LANE_ORDER.indexOf(lane) * laneHeight + 1, 2, laneHeight - 2);
    }
    context.fillStyle = colors.page;
    context.fillRect(Math.min((session.elapsed / span) * clientWidth, clientWidth - 1), 0, 1, clientHeight);
  };

  const drawStream = () => {
    list.replaceChildren(
      ...session.events.slice(-STREAM_LENGTH).reverse().map((recorded) => {
        const { lane, label } = describe(recorded.event);
        const item = document.createElement('li');
        item.dataset.lane = lane;
        const at = document.createElement('span');
        at.className = 'num';
        at.textContent = formatTime(recorded.event.timestamp - session.startedAt);
        const name = document.createElement('span');
        name.textContent = label;
        const bytes = document.createElement('span');
        bytes.className = 'num';
        bytes.textContent = `${recorded.bytes.toLocaleString('ja-JP')} B`;
        item.append(at, name, bytes);
        return item;
      }),
    );
    const latest = session.events.findLast(isReadable);
    const text = latest ? JSON.stringify(latest.event, null, 2) : '操作すると、ここに中身が出ます。';
    json.textContent = text.length > JSON_LIMIT ? `${text.slice(0, JSON_LIMIT)}\n…` : text;
  };

  let drawnCount = -1;
  let ticks = 0;
  let measuredBytes = -1;

  const refresh = () => {
    const { recording, events, totalBytes } = session;
    lamp.classList.toggle('is-on', recording);
    label.textContent = recording ? '記録中' : '停止中';
    toggle.textContent = recording ? '止める' : '録り直す';
    time.textContent = formatTime(session.elapsed);
    size.textContent = formatSize(totalBytes);
    drawTrack();

    if (events.length !== drawnCount) {
      drawnCount = events.length;
      getById('stat-size').textContent = formatSize(totalBytes);
      getById('stat-count').textContent = `${events.length.toLocaleString('ja-JP')} 件`;
      drawStream();
    }
    // 圧縮は重いので、間隔を空けて測る
    if (ticks++ % GZIP_EVERY === 0 && measuredBytes !== totalBytes) {
      measuredBytes = totalBytes;
      void gzipSize(events).then((bytes) => {
        getById('stat-gzip').textContent = formatSize(bytes);
      });
    }
  };

  toggle.addEventListener('click', () => {
    if (session.recording) session.stop();
    else session.start();
    refresh();
  });
  window.setInterval(refresh, REFRESH_MS);
  refresh();
}

/** 中身を読んで意味が分かるイベントか。全体の HTML は長すぎ、移動とスクロールは座標だけなので除く。 */
function isReadable({ event }: RecordedEvent) {
  return (
    event.type === EventType.IncrementalSnapshot &&
    (event.data.source === IncrementalSource.Mutation || event.data.source === IncrementalSource.Input)
  );
}

async function gzipSize(events: RecordedEvent[]) {
  const text = `[${events.map(({ json }) => json).join(',')}]`;
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
  return (await new Response(stream).arrayBuffer()).byteLength;
}
