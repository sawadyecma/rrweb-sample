import { Replayer } from 'rrweb';
import 'rrweb/dist/style.css';
import type { LiveMessage } from '../server/live-session.ts';
import { getById } from './dom.ts';
import './style.css';

// 配信側より少し遅らせて再生する。rrweb はマウスの移動を 500 ミリ秒ぶんまとめて送るので、
// それより短いと、届いたときには再生する時刻を過ぎていて動きが飛ぶ
const DELAY_MS = 1_000;

const status = getById('status');
const id = new URLSearchParams(location.search).get('id');

if (id) watch(id);
else status.textContent = '配信ページに出るリンクから開いてください。';

function watch(sessionId: string) {
  const replayer = createLiveReplayer(getById('player'));
  const socket = new WebSocket(`/api/live/${encodeURIComponent(sessionId)}/watch`);

  socket.addEventListener('message', ({ data }) => {
    const message: LiveMessage = JSON.parse(data);
    if (message.type === 'event') {
      replayer.addEvent(message.event);
      return;
    }

    const lastEvent = message.events.at(-1);
    if (!lastEvent) return;
    // 配信側の現在時刻を求めて、そこから DELAY_MS 前を再生の起点にする。
    // この端末の Date.now() を使うと、配信側と時計がずれているときに表示が遅れる
    const publisherNow = lastEvent.timestamp + message.idleMs;
    replayer.startLive(publisherNow - DELAY_MS);
    // 起点より前のイベントはすぐ反映され、後のイベントは時刻が来たら反映される
    for (const event of message.events) replayer.addEvent(event);
    status.textContent = `視聴中（約 ${DELAY_MS / 1000} 秒遅れ）`;
  });

  socket.addEventListener('close', ({ code }) => {
    if (code === 1000) status.textContent = '配信は終了しました';
    else if (code === 4404) status.textContent = 'この配信は見つかりません。終了した可能性があります';
    else status.textContent = 'サーバーとの接続が切れました。再読み込みしてください';
  });
}

function createLiveReplayer(root: HTMLElement) {
  const replayer = new Replayer([], {
    root,
    liveMode: true,
    // 有効のままだと、addEvent() で渡した過去の DOM の変化が仮想 DOM に入ったままになり、
    // 途中から見たときに画面へ反映されない
    useVirtualDom: false,
  });

  // Replayer は配信側の画面と同じ大きさで描くので、表示幅に合わせて縮める
  let width = 0;
  let height = 0;
  const fit = () => {
    if (width === 0) return;
    const scale = Math.min(root.clientWidth / width, 1);
    replayer.wrapper.style.transform = `scale(${scale})`;
    root.style.height = `${height * scale}px`;
  };
  replayer.on('resize', (size) => {
    ({ width, height } = size as { width: number; height: number });
    root.hidden = false;
    fit();
  });
  window.addEventListener('resize', fit);

  return replayer;
}
