import { EventType } from '@rrweb/types';
import { Replayer } from 'rrweb';
import { getById } from './dom';
import { formatTime } from './format';
import { BUG_TAG, type Session } from './session';

// 不具合の少し前から見せて、直前の操作が分かるようにする
const LEAD_MS = 3_000;

/** 記録を再生するモニター。 */
export function setupMonitor(session: Session) {
  const stage = getById('stage');
  const screen = getById('screen');
  const empty = getById('stage-empty');
  const playButton = getById<HTMLButtonElement>('play');
  const jumpButton = getById<HTMLButtonElement>('jump');
  const reloadButton = getById<HTMLButtonElement>('reload');
  const seek = getById<HTMLInputElement>('seek');
  const seekTrack = getById('seek-track');
  const time = getById('time');
  const note = getById('replay-note');

  let replayer: Replayer | undefined;
  let duration = 0;
  let bugAt: number | undefined;
  let size = { width: 0, height: 0 };
  let playing = false;

  const fit = () => {
    if (!replayer || !size.width) return;
    const scale = Math.min(screen.clientWidth / size.width, (window.innerHeight * 0.6) / size.height);
    stage.style.height = `${Math.round(size.height * scale)}px`;
    const left = (screen.clientWidth - size.width * scale) / 2;
    replayer.wrapper.style.transform = `translateX(${left}px) scale(${scale})`;
  };

  const show = (position: number) => {
    seek.value = String(position);
    const text = `${formatTime(position)} / ${formatTime(duration)}`;
    time.textContent = text;
    seek.setAttribute('aria-valuetext', text);
  };

  const setPlaying = (value: boolean) => {
    playing = value;
    playButton.textContent = value ? '一時停止' : '再生';
    if (value) requestAnimationFrame(tick);
  };

  const tick = () => {
    if (!playing || !replayer) return;
    show(Math.min(replayer.getCurrentTime(), duration));
    requestAnimationFrame(tick);
  };

  const playFrom = (position: number) => {
    replayer?.play(position);
    setPlaying(true);
  };

  const load = () => {
    // Replayer は渡したイベントに書き込むので、記録そのものではなく写しを渡す
    const events = session.events.map(({ json }) => JSON.parse(json));
    if (events.length < 2) return;

    replayer?.destroy();
    screen.replaceChildren();
    empty.hidden = true;

    const current = new Replayer(events, {
      root: screen,
      skipInactive: true,
      showWarning: false,
      mouseTail: { strokeStyle: '#e5482d', lineWidth: 3, duration: 600 },
      insertStyleRules: [
        // 記録から外した部分。何もないことが分かるように斜線で示す
        '.rr-block { background: repeating-linear-gradient(135deg, #8a959344 0 6px, transparent 6px 14px) !important; }',
      ],
    });
    replayer = current;
    current.on('resize', (payload) => {
      size = payload as typeof size;
      fit();
    });
    current.on('finish', () => {
      if (replayer !== current) return;
      setPlaying(false);
      show(duration);
    });

    duration = current.getMetaData().totalTime;
    const bug = events.find((event) => event.type === EventType.Custom && event.data.tag === BUG_TAG);
    bugAt = bug && bug.timestamp - events[0].timestamp;
    seek.max = String(duration);
    seekTrack.classList.toggle('has-bug', bugAt !== undefined);
    seekTrack.style.setProperty('--bug', String((bugAt ?? 0) / duration));
    for (const control of [playButton, seek, reloadButton]) control.disabled = false;
    jumpButton.disabled = bugAt === undefined;
    note.textContent =
      bugAt === undefined
        ? 'この記録では不具合が起きていません。上のフォームでクーポンを使ってから、読み直してみてください。'
        : `${formatTime(bugAt)} に合計が NaN になりました。`;
    playFrom(0);
  };

  getById('replay-start').addEventListener('click', load);
  reloadButton.addEventListener('click', load);
  playButton.addEventListener('click', () => {
    if (!replayer) return;
    if (playing) {
      replayer.pause();
      setPlaying(false);
    } else {
      const position = Number(seek.value);
      playFrom(position >= duration ? 0 : position);
    }
  });
  jumpButton.addEventListener('click', () => {
    if (bugAt !== undefined) playFrom(Math.max(0, bugAt - LEAD_MS));
  });
  seek.addEventListener('input', () => {
    replayer?.pause(Number(seek.value));
    setPlaying(false);
    show(Number(seek.value));
  });
  window.addEventListener('resize', fit);

  return {
    onBug() {
      note.textContent = replayer
        ? '不具合が起きました。「最新の操作まで読み直す」で、その瞬間まで見られます。'
        : '不具合が起きました。再生すると、その瞬間へ飛べます。';
    },
  };
}
