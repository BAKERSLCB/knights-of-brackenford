// Run the usual save checks in memory. No slot number, writer lock or device storage.
import { CHECKS, gameFrom, saveOf, type Game } from '../../../knights/game';
import type { OpenHouse } from '../../../knights/save';
import { decodeSave, encodeSave } from '../../../knights/save/envelope';

export function chapter(first: Game) {
  let revision = 0, closed = false;
  const pages = new Map<string, string>();
  const book: Pick<OpenHouse, 'save' | 'close'> = {
    save({ summary, sections }) {
      if (closed) return { ok: false, reason: 'closed', message: 'This chapter has ended.' };
      const next = new Map(pages);
      for (const [key, value] of Object.entries(sections)) next.set(key, JSON.stringify(value));
      const copy = decodeSave(encodeSave({ revision: revision + 1, savedAt: 1, summary }, next), CHECKS);
      if (copy.status !== 'ok') return { ok: false, reason: 'invalid', message: 'The chapter could not be read.' };
      for (const [key, text] of next) pages.set(key, text);
      return { ok: true, revision: ++revision };
    },
    close() { closed = true; pages.clear(); },
  };
  const open = book.save(saveOf(first));
  if (!open.ok) throw new Error(open.message);
  // Start with a fresh copy too. Reopening the same chapter always goes back to the same choice.
  const game = gameFrom(Object.fromEntries([...pages].map(([id, text]) => [id, JSON.parse(text)])));
  if (!game) throw new Error('Missing practice house');
  return { game, book };
}
