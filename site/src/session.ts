import type { eventWithTime } from '@rrweb/types';
import { record } from 'rrweb';

// メモリに持ち続けるので、開きっぱなしでも増え続けないように止める
const MAX_DURATION_MS = 5 * 60_000;

export const BUG_TAG = 'nan-total';

export type RecordedEvent = { event: eventWithTime; json: string; bytes: number };

/** ページ全体の記録。イベントはこのタブのメモリにだけ持ち、保存も送信もしない。 */
export class Session {
  events: RecordedEvent[] = [];
  totalBytes = 0;

  #stop: (() => void) | undefined;
  #startedAt = 0;
  #stoppedAt = 0;
  #limitTimer: number | undefined;
  #encoder = new TextEncoder();

  get recording() {
    return this.#stop !== undefined;
  }

  get startedAt() {
    return this.#startedAt;
  }

  get elapsed() {
    return (this.recording ? Date.now() : this.#stoppedAt) - this.#startedAt;
  }

  /** 前の記録を捨てて、最初から記録する。 */
  start() {
    this.stop();
    this.events = [];
    this.totalBytes = 0;
    this.#startedAt = Date.now();
    // rrweb はページに 1 つの記録しか動かせない。再生画面などは rr-block で記録から外している
    this.#stop = record({
      emit: (event) => {
        const json = JSON.stringify(event);
        const bytes = this.#encoder.encode(json).length;
        this.events.push({ event, json, bytes });
        this.totalBytes += bytes;
      },
    });
    this.#limitTimer = window.setTimeout(() => this.stop(), MAX_DURATION_MS);
  }

  stop() {
    if (!this.#stop) return;
    this.#stop();
    this.#stop = undefined;
    this.#stoppedAt = Date.now();
    window.clearTimeout(this.#limitTimer);
  }

  /** 不具合が起きた時刻を、記録の中に目印として残す。 */
  markBug() {
    if (this.recording) record.addCustomEvent(BUG_TAG, {});
  }
}
