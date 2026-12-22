import { randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { eventWithTime } from 'rrweb';

// data/<セッション ID>/<通し番号>.json に、送られてきたイベントの配列を 1 回分ずつ置く
const DATA_DIR = join(import.meta.dirname, '../data');

export type SessionSummary = {
  id: string;
  startedAt: number;
  durationMs: number;
  eventCount: number;
};

/** 同じ通し番号で何度呼んでも、ファイルは 1 つのまま。再送されてもイベントは重複しない。 */
export async function saveChunk(sessionId: string, seq: number, events: eventWithTime[]) {
  const dir = join(DATA_DIR, sessionId);
  await mkdir(dir, { recursive: true });

  // 書きかけのファイルを読まれないように、別名で書き終えてから置き換える
  const file = join(dir, `${String(seq).padStart(6, '0')}.json`);
  const tempFile = `${file}.${randomUUID()}.tmp`;
  await writeFile(tempFile, JSON.stringify(events));
  await rename(tempFile, file);
}

/** 通し番号の順につなげたイベントを返す。記録がなければ空の配列を返す。 */
export async function loadEvents(sessionId: string): Promise<eventWithTime[]> {
  const dir = join(DATA_DIR, sessionId);
  const files = (await readDirOrEmpty(dir)).filter((name) => name.endsWith('.json')).sort();
  const chunks = await Promise.all(
    files.map(async (name): Promise<eventWithTime[]> =>
      JSON.parse(await readFile(join(dir, name), 'utf8')),
    ),
  );
  return chunks.flat();
}

/** 新しい順に返す。 */
export async function listSessions(): Promise<SessionSummary[]> {
  const sessions: SessionSummary[] = [];
  for (const id of await readDirOrEmpty(DATA_DIR)) {
    const events = await loadEvents(id);
    const first = events.at(0);
    const last = events.at(-1);
    if (!first || !last) continue;

    sessions.push({
      id,
      startedAt: first.timestamp,
      durationMs: last.timestamp - first.timestamp,
      eventCount: events.length,
    });
  }
  return sessions.sort((a, b) => b.startedAt - a.startedAt);
}

async function readDirOrEmpty(dir: string): Promise<string[]> {
  try {
    return await readdir(dir);
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException;
    if (code === 'ENOENT' || code === 'ENOTDIR') return [];
    throw error;
  }
}
