// Same draw and same calls reproduce the contest. The notes belong only to the open page.
import { FAIR_LAB_HASH } from '../route';
import { EVENTS, FAIR, type EventId, type Verdict } from './words';

// The opening courses are playable without having to cycle through draws.
export const firstDraw = (event: string | null): number => event === 'hunt' ? 9 : event === 'castle' ? 55 : 11;
export function fromHash(hash: string): { event?: EventId; seed: number } {
  const q = new URLSearchParams(hash.split('?')[1]);
  const event = q.get('event'), seed = q.get('seed') ?? '';
  const draw = /^[1-9]\d{0,7}$/.test(seed) ? Number(seed) : firstDraw(event);
  return event && Object.hasOwnProperty.call(EVENTS, event) ? { event: event as EventId, seed: draw } : { seed: draw };
}
export function hashFor(id: EventId, seed: number): string { return `${FAIR_LAB_HASH}?event=${id}&seed=${seed}`; }
export function nextDraw(seed: number): number { return seed % 99_999_999 + 1; }

export interface Report {
  seed: number;
  calls: string[];
  finish?: string;
  active?: boolean;
}
export interface Note {
  verdict?: Verdict;
  note: string;
  runs: Report[];
}
export type Book = Partial<Record<EventId, Note>>;
export function entry(book: Book, event: EventId): Note {
  return book[event] ??= { note: '', runs: [] };
}
export function notesFor(book: Book): string {
  const lines: string[] = [];
  for (const id of Object.keys(EVENTS) as EventId[]) {
    const note = book[id];
    if (!note || !(note.runs.length || note.note.trim() || note.verdict)) continue;
    lines.push([EVENTS[id].title, note.verdict, note.note.trim()].filter(Boolean).join(' · '));
    for (const r of note.runs) lines.push(`${FAIR.draw(r.seed)} · ${r.calls.join(' → ')} · ${r.finish ?? (r.active ? FAIR.inPlay : FAIR.abandoned)}`);
    lines.push('');
  }
  return lines.join('\n').trim();
}
