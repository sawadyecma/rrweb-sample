import type { eventWithTime } from 'rrweb';

type Chunk = { seq: number; events: eventWithTime[] };

/**
 * イベントをためて、まとめてサーバーに送る。
 * まとまり（chunk）には通し番号を付け、保存が確認できるまで手元に残す。
 */
export class EventSender {
  readonly sessionId = crypto.randomUUID();
  savedCount = 0;

  #buffer: eventWithTime[] = [];
  #unsaved = new Set<Chunk>();
  #nextSeq = 0;
  #flushing: Promise<void> | undefined;

  add(event: eventWithTime) {
    this.#buffer.push(event);
  }

  /** たまっている分をすべて送る。送れなければ例外を投げ、送れなかった分は次の flush() で再送する。 */
  flush(): Promise<void> {
    this.#cutChunk();
    this.#flushing ??= this.#sendAll().finally(() => {
      this.#flushing = undefined;
    });
    return this.#flushing;
  }

  /**
   * ページが閉じられるかもしれないときに使う。
   * keepalive を付けたリクエストは、ページが閉じても最後まで送られる（合計 64 KiB まで）。
   */
  flushOnHide() {
    this.#cutChunk();
    for (const chunk of this.#unsaved) {
      this.#send(chunk, { keepalive: true }).catch(() => {
        // 送れなかった分は #unsaved に残るので、ページが生きていれば次の flush() で送られる
      });
    }
  }

  #cutChunk() {
    if (this.#buffer.length === 0) return;
    this.#unsaved.add({ seq: this.#nextSeq++, events: this.#buffer });
    this.#buffer = [];
  }

  async #sendAll() {
    for (const chunk of this.#unsaved) await this.#send(chunk);
  }

  async #send(chunk: Chunk, init?: RequestInit) {
    const response = await fetch(`/api/sessions/${this.sessionId}/chunks/${chunk.seq}`, {
      ...init,
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(chunk.events),
    });
    if (!response.ok) throw new Error(`保存に失敗しました（HTTP ${response.status}）`);
    if (this.#unsaved.delete(chunk)) this.savedCount += chunk.events.length;
  }
}
