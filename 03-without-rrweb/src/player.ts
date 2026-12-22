import type { RecordedEvent } from './record';

const CLICK_MARK_MS = 300;

/** 記録を再生するプレイヤーを target の中に作る。 */
export function createPlayer(target: HTMLElement, events: RecordedEvent[]) {
  const page = events[0];
  if (page?.type !== 'page') throw new Error('記録の先頭に page イベントがありません');
  const duration = events[events.length - 1].time;

  // sandbox に allow-scripts を付けないので、記録したページの JavaScript は動かない。
  // inert は、再生中の画面をクリックやキーで操作できないようにするため。
  target.innerHTML = `
    <div class="screen">
      <div class="stage">
        <iframe title="記録した画面" sandbox="allow-same-origin" inert></iframe>
        <div class="cursor"></div>
      </div>
    </div>
    <div class="controls">
      <button type="button">再生</button>
      <input type="range" min="0" max="${duration}" step="any" value="0" aria-label="再生位置" />
    </div>
  `;
  const screen = target.querySelector<HTMLElement>('.screen')!;
  const stage = target.querySelector<HTMLElement>('.stage')!;
  const iframe = target.querySelector('iframe')!;
  const cursor = target.querySelector<HTMLElement>('.cursor')!;
  const playButton = target.querySelector('button')!;
  const seekBar = target.querySelector<HTMLInputElement>('input')!;

  // 記録したときの画面の大きさで表示し、枠に収まるように縮める
  const scale = screen.clientWidth / page.width;
  screen.style.height = `${page.height * scale}px`;
  stage.style.width = `${page.width}px`;
  stage.style.height = `${page.height}px`;
  stage.style.scale = String(scale);

  const doc = iframe.contentDocument!;
  doc.open();
  doc.write(`<!doctype html>${page.html}`);
  doc.close();

  /** time までに起きた、その種類の最後のイベントを返す。 */
  const latest = <T extends RecordedEvent['type']>(time: number, ...types: T[]) =>
    events.findLast(
      (event): event is RecordedEvent & { type: T } =>
        event.time <= time && (types as string[]).includes(event.type),
    );

  /** time の時点の画面を作る。前の状態に頼らないので、どの時刻へも直接飛べる。 */
  let shownView: RecordedEvent | undefined;
  const show = (time: number) => {
    const view = latest(time, 'view');
    if (view && view !== shownView) {
      doc.body.replaceWith(new DOMParser().parseFromString(view.html, 'text/html').body);
      shownView = view;
    }

    const scroll = latest(time, 'scroll');
    if (scroll) iframe.contentWindow!.scrollTo(scroll.x, scroll.y);

    const pointer = latest(time, 'move', 'click');
    cursor.hidden = !pointer;
    if (pointer) cursor.style.translate = `${pointer.x}px ${pointer.y}px`;

    const click = latest(time, 'click');
    cursor.classList.toggle('clicked', !!click && time - click.time < CLICK_MARK_MS);
  };

  let frame: number | undefined;
  const pause = () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    playButton.textContent = '再生';
  };
  const play = () => {
    playButton.textContent = '一時停止';
    const from = seekBar.valueAsNumber < duration ? seekBar.valueAsNumber : 0;
    const startedAt = performance.now();
    const tick = () => {
      if (!iframe.isConnected) return; // プレイヤーが画面から外された
      const time = Math.min(from + performance.now() - startedAt, duration);
      seekBar.valueAsNumber = time;
      show(time);
      if (time < duration) frame = requestAnimationFrame(tick);
      else pause();
    };
    frame = requestAnimationFrame(tick);
  };

  playButton.addEventListener('click', () => (frame === undefined ? play() : pause()));
  seekBar.addEventListener('input', () => {
    pause();
    show(seekBar.valueAsNumber);
  });
  show(0);
}
