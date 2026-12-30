// src/knights/game/picks.ts — who the entry pages have picked before you touch anything. It is a suggestion, so it never costs a promise,
// a worn-out knight or the rest of the day while there is anybody else, and it brings a full team where a house fights as one.
import type { HouseKnight } from '../house';
import { numbersOf, type Offer } from '../tourney';
import { feeFor, ratedFor, seatsFor, whyNot } from './competitions';
import { legsIn } from './legs';
import { wouldBreak } from './oaths';
import { leavesOut } from './promises';
import { leftToday, stageNow } from './tour';
import type { Game } from './systems';

/** At a stage with more to come: the one to leave out of this so that somebody can still ride in the last of it, once nobody has two events left in them. */
function keptBack(game: Game, offer: Offer, free: readonly HouseKnight[]): string | null {
  const events = offer.stage ? stageNow(game)?.events ?? [] : [], last = events[events.length - 1];
  if (!last || last.id === offer.id || free.some((k) => leftToday(game, k.id) > 1)) return null;
  return [...free].sort((a, b) => ratedFor(game, last, b) - ratedFor(game, last, a))[0]?.id ?? null;
}

/** Everybody there is no reason to leave out of this, best first, on the legs they have today. If that isn't the `few` it takes, whoever there is the least reason to leave out makes up the number. */
export function goodFor(game: Game, offer: Offer, few: number): HouseKnight[] {
  const free = game.house.knights.filter((k) => whyNot(game, offer, k.id) === null), kept = keptBack(game, offer, free), owed = leavesOut(game, offer, []);
  // Your word comes first, then their legs, and then the rest of the day.
  const against = (k: HouseKnight): number => (owed.includes(k) ? -1 : (wouldBreak(game, k.id, { competition: offer.competition }) ? 4 : 0) + (legsIn(game, k.id) === 'spent' ? 2 : 0) + (k.id === kept ? 1 : 0));
  const all = free.map((k) => ({ k, no: against(k), rated: ratedFor(game, offer, k) })).sort((a, b) => a.no - b.no || b.rated - a.rated), good = all.filter((o) => o.no <= 0);
  return (good.length < few ? all.slice(0, few) : good).map((o) => o.k);
}

/** Who to send if nobody says otherwise: a full team where the house fights as one, as far as the purse goes, and otherwise as few as it takes. */
export function bestPick(game: Game, offer: Offer): string[] {
  const [few, many] = seatsFor(game, offer), fee = feeFor(game, offer), good = goodFor(game, offer, few);
  const most = numbersOf(offer).asHouse ? Math.max(few, Math.min(many, fee ? Math.floor(game.house.crowns / fee) : many)) : few;
  return good.length < few ? [] : good.slice(0, most).map((k) => k.id);
}
