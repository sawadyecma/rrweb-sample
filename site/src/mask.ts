import { buildNodeWithSN, createCache, createMirror, serializeNodeWithId } from 'rrweb-snapshot';
import { getById } from './dom';

/** 左の画面を rrweb の記録処理に通し、その結果を右に組み立てる。 */
export function setupMask() {
  const source = getById('mask-source');
  const result = getById('mask-result');
  const inputs = getById<HTMLInputElement>('mask-inputs');
  const text = getById<HTMLInputElement>('mask-text');
  const block = getById<HTMLInputElement>('mask-block');

  const render = () => {
    const snapshot = serializeNodeWithId(source, {
      doc: document,
      mirror: createMirror(),
      blockClass: 'rr-block',
      blockSelector: block.checked ? '.card' : null,
      maskTextClass: 'rr-mask',
      maskTextSelector: text.checked ? '.customer' : null,
      skipChild: false,
      inlineStylesheet: false,
      // record() の maskAllInputs も、内部ではこの指定に置き換わる
      maskInputOptions: inputs.checked ? { password: true, text: true } : { password: true },
      maskTextFn: undefined,
      maskInputFn: undefined,
      slimDOMOptions: {},
    });
    if (!snapshot) return;
    const node = buildNodeWithSN(snapshot, {
      doc: document,
      mirror: createMirror(),
      hackCss: false,
      cache: createCache(),
    });
    if (!(node instanceof HTMLElement)) return;
    node.removeAttribute('id');
    result.replaceChildren(node);
  };

  source.addEventListener('input', render);
  for (const option of [inputs, text, block]) option.addEventListener('change', render);
  render();
}
