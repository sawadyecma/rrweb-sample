import { record } from 'rrweb';
import { getById } from './dom.ts';

// この件数の差分がたまるたびに、ページ全体を撮り直す。
// サーバーは撮り直した時点より前を捨てるので、途中から見る人に送る量が増え続けない
const CHECKOUT_EVERY_NTH = 1_000;

export function setupPublisher() {
  const startButton = getById<HTMLButtonElement>('start');
  const stopButton = getById<HTMLButtonElement>('stop');
  const status = getById('status');
  const watchLink = getById<HTMLAnchorElement>('watch-link');

  let socket: WebSocket | undefined;
  let stopRecording: (() => void) | undefined;

  startButton.addEventListener('click', () => {
    startButton.disabled = true;
    status.textContent = '接続中';

    const currentSocket = new WebSocket('/api/live/publish');
    socket = currentSocket;

    currentSocket.addEventListener('open', () => {
      stopButton.disabled = false;
      status.textContent = '配信中';
      // 02-server-storage と違い、ためずに 1 件ずつすぐ送る
      stopRecording = record({
        emit: (event) => currentSocket.send(JSON.stringify(event)),
        checkoutEveryNth: CHECKOUT_EVERY_NTH,
      });
    });

    // サーバーから届くのは、配信の ID だけ
    currentSocket.addEventListener('message', ({ data }) => {
      watchLink.href = `/watch.html?id=${data}`;
      watchLink.hidden = false;
    });

    // 停止を押したとき、接続できなかったとき、途中で切れたときのどれもここに来る
    currentSocket.addEventListener('close', ({ code }) => {
      stopRecording?.();
      stopRecording = undefined;

      startButton.disabled = false;
      stopButton.disabled = true;
      watchLink.hidden = true;
      status.textContent =
        code === 1000
          ? '配信を終了しました'
          : 'サーバーとの接続が切れました。もう一度「配信開始」を押してください';
    });
  });

  stopButton.addEventListener('click', () => {
    stopRecording?.();
    stopRecording = undefined;
    socket?.close(1000);
  });
}
