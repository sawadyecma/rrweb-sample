type EventData =
  // 開始時に 1 回だけ残す、ページの外枠（html 要素と head）と画面の大きさ
  | { type: 'page'; html: string; width: number; height: number }
  // 表示。変わるたびに body 全体を残す
  | { type: 'view'; html: string }
  // 操作
  | { type: 'move' | 'click' | 'scroll'; x: number; y: number };

/** 記録の 1 件。time は記録開始からのミリ秒。 */
export type RecordedEvent = EventData & { time: number };

/** 記録を始める。戻り値は記録を止める関数。 */
export function record(emit: (event: RecordedEvent) => void): () => void {
  // 開始時点の状態
  emit({ time: 0, type: 'page', html: pageHtml(), width: innerWidth, height: innerHeight });
  emit({ time: 0, type: 'view', html: bodyHtml() });
  emit({ time: 0, type: 'scroll', x: scrollX, y: scrollY });

  const startedAt = performance.now();
  const add = (data: EventData) => emit({ ...data, time: performance.now() - startedAt });

  // 表示
  const addView = () => add({ type: 'view', html: bodyHtml() });
  const observer = new MutationObserver(addView);
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  });

  const listeners = new AbortController();
  const on = <K extends keyof DocumentEventMap>(
    type: K,
    listener: (event: DocumentEventMap[K]) => void,
  ) => document.addEventListener(type, listener, { signal: listeners.signal });

  // 入力値は属性ではないので、変わっても MutationObserver には届かない
  on('input', addView);

  // 操作
  on('pointermove', (event) => add({ type: 'move', x: event.clientX, y: event.clientY }));
  // click は Enter キーでの送信でも起き、押した位置が分からないので、pointerdown を使う
  on('pointerdown', (event) => add({ type: 'click', x: event.clientX, y: event.clientY }));
  on('scroll', () => add({ type: 'scroll', x: scrollX, y: scrollY }));

  return () => {
    observer.disconnect();
    listeners.abort();
  };
}

/** html 要素と head を文字列にする。CSS を読み込む指定は head に入っている。 */
function pageHtml(): string {
  const html = document.documentElement.cloneNode() as HTMLElement;
  html.append(document.head.cloneNode(true));
  for (const script of html.querySelectorAll('script')) script.remove();
  return html.outerHTML;
}

/** body を文字列にする。 */
function bodyHtml(): string {
  const body = document.body.cloneNode(true) as HTMLElement;
  // 入力値とチェックは outerHTML に出ないので、属性に書き写す
  for (const input of body.querySelectorAll('input')) {
    const value = input.type === 'password' ? '*'.repeat(input.value.length) : input.value;
    input.setAttribute('value', value);
    input.toggleAttribute('checked', input.checked);
  }
  return body.outerHTML;
}
