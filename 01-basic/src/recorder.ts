import { record } from 'rrweb';
import Player from 'rrweb-player';
import 'rrweb-player/dist/style.css';
import { getById } from './dom';

// Player が受け取るイベントの型を、そのまま記録側でも使う
type RecordedEvents = ConstructorParameters<typeof Player>[0]['props']['events'];

export function setupRecorder() {
  const startButton = getById<HTMLButtonElement>('start');
  const stopButton = getById<HTMLButtonElement>('stop');
  const status = getById('status');
  const playerRoot = getById('player');
  const playerEmpty = getById('player-empty');

  let events: RecordedEvents = [];
  let stopRecording: (() => void) | undefined;

  startButton.addEventListener('click', () => {
    // 前回のプレイヤーが残っていると、それ自体が記録対象に入る
    playerRoot.replaceChildren();
    playerEmpty.hidden = false;
    startButton.disabled = true;
    stopButton.disabled = false;
    status.textContent = '記録中';

    events = [];
    // record() は呼んだ時点の DOM 全体を記録し、以降は差分を emit に渡す。
    // 戻り値は記録を止める関数。
    stopRecording = record({
      emit: (event) => {
        events.push(event);
      },
    });
  });

  stopButton.addEventListener('click', () => {
    stopRecording?.();
    stopRecording = undefined;

    startButton.disabled = false;
    stopButton.disabled = true;
    status.textContent = `記録済み（イベント ${events.length} 件）`;
    playerEmpty.hidden = true;

    new Player({
      target: playerRoot,
      props: {
        events,
        width: playerRoot.clientWidth,
        height: 360,
        autoPlay: false,
      },
    });
  });
}
