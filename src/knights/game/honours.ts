// src/knights/game/honours.ts — what a competition has just made of your knights: a signature move, or a name that people have started using.
// Worked out from the house before and after it, so nothing has to be saved.
import { knightIn, nameOffers, type HouseState, type NameOffer } from '../house';
import { moveOf, type SignatureMove } from '../people';

export type Honour = { what: 'move'; knightId: string; move: SignatureMove } | { what: 'name'; knightId: string; offer: NameOffer };

/** Moves first: they are what the name is about, as often as not. Only for these knights, and only what is new. */
export function honoursSince(before: HouseState, after: HouseState, ids: readonly string[]): Honour[] {
  const asked = new Set(nameOffers(before).map((o) => `${o.knightId} ${o.id}`));
  const moves = ids.flatMap((id): Honour[] => { const move = moveOf(knightIn(after, id)?.move); return move && knightIn(before, id)?.move !== move.id ? [{ what: 'move', knightId: id, move }] : []; });
  return [...moves, ...nameOffers(after).flatMap((offer): Honour[] => (ids.includes(offer.knightId) && !asked.has(`${offer.knightId} ${offer.id}`) ? [{ what: 'name', knightId: offer.knightId, offer }] : []))];
}
