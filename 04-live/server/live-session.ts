import { randomUUID } from 'node:crypto';
import { EventType, type eventWithTime } from '@rrweb/types';
import type { WSContext } from 'hono/ws';

/** サーバーから視聴者へ送るメッセージ。init は接続した直後に 1 回だけ送る。 */
export type LiveMessage =
  | { type: 'init'; events: eventWithTime[]; idleMs: number }
  | { type: 'event'; event: eventWithTime };

/** 1 つの配信。配信者から届いたイベントを、視聴者全員にそのまま流す。 */
export class LiveSession {
  readonly id = randomUUID();

  // 途中から見る人に渡す分。最後に撮ったページ全体と、その後の差分だけを持つ
  #events: eventWithTime[] = [];
  #lastReceivedAt = 0;
  #viewers = new Set<WSContext>();

  publish(event: eventWithTime) {
    // rrweb はページ全体（FullSnapshot）の直前に必ず Meta を出す。
    // ページ全体があればそれより前は要らないので、ここで捨てる
    if (event.type === EventType.Meta) this.#events = [];
    this.#events.push(event);
    this.#lastReceivedAt = Date.now();

    for (const viewer of this.#viewers) send(viewer, { type: 'event', event });
  }

  join(viewer: WSContext) {
    send(viewer, {
      type: 'init',
      events: this.#events,
      idleMs: Date.now() - this.#lastReceivedAt,
    });
    this.#viewers.add(viewer);
  }

  leave(viewer: WSContext) {
    this.#viewers.delete(viewer);
  }

  end() {
    for (const viewer of this.#viewers) viewer.close(1000);
    this.#viewers.clear();
  }
}

function send(viewer: WSContext, message: LiveMessage) {
  viewer.send(JSON.stringify(message));
}
