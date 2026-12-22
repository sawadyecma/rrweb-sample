import { record } from 'rrweb';
import { getById } from './dom.ts';
import { EventSender } from './event-sender.ts';

const SAVE_INTERVAL_MS = 5_000;

export function setupRecorder() {
  const startButton = getById<HTMLButtonElement>('start');
  const stopButton = getById<HTMLButtonElement>('stop');
  const status = getById('status');
  const replayLink = getById<HTMLAnchorElement>('replay-link');

  let sender: EventSender | undefined;
  let stopRecording: (() => void) | undefined;
  let timer: number | undefined;

  startButton.addEventListener('click', () => {
    startButton.disabled = true;
    stopButton.disabled = false;
    replayLink.hidden = true;
    status.textContent = '記録中';

    const currentSender = new EventSender();
    sender = currentSender;
    stopRecording = record({ emit: (event) => currentSender.add(event) });

    const save = async () => {
      let message: string;
      try {
        await currentSender.flush();
        message = `記録中（保存済み ${currentSender.savedCount} 件）`;
      } catch {
        message = '記録中（保存できていません。自動で再送します）';
      }
      // 待っている間に記録が止まっていたら、停止側の表示を上書きしない
      if (stopRecording) status.textContent = message;
    };
    // 最初のイベントは DOM 全体を含んで大きいので、間隔を待たずに送っておく
    void save();
    timer = window.setInterval(save, SAVE_INTERVAL_MS);
  });

  // 保存に失敗したときは、同じボタンで再試行する
  stopButton.addEventListener('click', async () => {
    if (!sender) return;
    stopRecording?.();
    stopRecording = undefined;
    window.clearInterval(timer);

    stopButton.disabled = true;
    status.textContent = '保存中';
    try {
      await sender.flush();
    } catch {
      stopButton.disabled = false;
      stopButton.textContent = '保存を再試行';
      status.textContent = '保存できませんでした。サーバーが動いているか確認してください';
      return;
    }

    startButton.disabled = false;
    stopButton.textContent = '記録停止';
    status.textContent = `保存済み（イベント ${sender.savedCount} 件）`;
    replayLink.href = `/replay.html?id=${sender.sessionId}`;
    replayLink.hidden = false;
  });

  // 停止を押さずにタブを閉じたり移動したりしても、直前までの分を残す
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') sender?.flushOnHide();
  });
}
