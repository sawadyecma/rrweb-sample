import { EventType, IncrementalSource, MouseInteractions, type eventWithTime } from '@rrweb/types';

export type Lane = 'page' | 'pointer' | 'click' | 'input' | 'change';

/** イベントを、画面に出す日本語と色分けの種類に置き換える。 */
export function describe(event: eventWithTime): { lane: Lane; label: string } {
  if (event.type === EventType.FullSnapshot) return { lane: 'page', label: 'ページの HTML 全体' };
  if (event.type === EventType.Meta) return { lane: 'page', label: 'URL と画面の大きさ' };
  if (event.type === EventType.Custom) return { lane: 'click', label: '目印（不具合の発生）' };
  if (event.type !== EventType.IncrementalSnapshot) return { lane: 'page', label: 'ページの読み込み' };

  const { data } = event;
  switch (data.source) {
    case IncrementalSource.Mutation:
      return { lane: 'change', label: '画面の変化' };
    case IncrementalSource.MouseMove:
    case IncrementalSource.TouchMove:
    case IncrementalSource.Drag:
      return { lane: 'pointer', label: `ポインターの移動（${data.positions.length}点）` };
    case IncrementalSource.MouseInteraction:
      return data.type === MouseInteractions.Click
        ? { lane: 'click', label: 'クリック' }
        : { lane: 'pointer', label: '押す・離す・フォーカス' };
    case IncrementalSource.Scroll:
      return { lane: 'pointer', label: 'スクロール' };
    case IncrementalSource.Input:
      return { lane: 'input', label: '入力' };
    case IncrementalSource.ViewportResize:
      return { lane: 'change', label: '画面の大きさの変更' };
    case IncrementalSource.Selection:
      return { lane: 'pointer', label: '文字の選択' };
    default:
      return { lane: 'change', label: 'そのほかの変化' };
  }
}
