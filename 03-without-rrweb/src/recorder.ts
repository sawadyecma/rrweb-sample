import { getById } from './dom';
import { createPlayer } from './player';
import { record, type RecordedEvent } from './record';

export function setupRecorder() {
  const startButton = getById<HTMLButtonElement>('start');
  const stopButton = getById<HTMLButtonElement>('stop');
  const status = getById('status');
  const playerRoot = getById('player');
  const playerEmpty = getById('player-empty');

  let events: RecordedEvent[] = [];
  let stopRecording: (() => void) | undefined;

  startButton.addEventListener('click', () => {
    // 前回のプレイヤーが残っていると、それ自体が記録対象に入る
    playerRoot.replaceChildren();
    playerEmpty.hidden = false;
    startButton.disabled = true;
    stopButton.disabled = false;
    status.textContent = '記録中';

    events = [];
    stopRecording = record((event) => events.push(event));
  });

  stopButton.addEventListener('click', () => {
    stopRecording?.();
    stopRecording = undefined;

    startButton.disabled = false;
    stopButton.disabled = true;
    status.textContent = `記録済み（イベント ${events.length} 件）`;
    playerEmpty.hidden = true;

    createPlayer(playerRoot, events);
  });
}
