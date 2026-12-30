// src/knights/game/chariots.ts — your chariot in the house game: what it's made of today, what stands in the way, sending it off, and what
// comes back. The rules are in src/knights/armoury/crew.ts, and the race itself is src/knights/chariots/.
import { afterRace, buildOf, crewFor, fitsIn, harness, HORSE_NOTES, pullNotes, thingIn, whyNotCrew, wreckRisk, type Bill, type Crew, type Ended, type HorseNews, type HorseNote, type Wearing } from '../armoury';
import type { Coat, Figure, HouseId } from '../../art/knights';
import type { Drawn } from '../chariots/screen/rig';
import type { Build, Orders } from '../chariots/types';
import { dayOf, turnOf } from '../house';
import { COMPETITION_NUMBERS, textOf, type CompetitionId, type Offer } from '../tourney';
import { playable } from './competitions';
import { tellHorses } from './horses';
import { minded, mindings } from './minds';
import type { Game } from './systems';

/** One chariot to draw, with your own horses in their own coats. */
export function drawnAs(game: Pick<Game, 'armoury' | 'house'>, house: HouseId, [driver, behind]: readonly [Figure, Figure], build: Build): Drawn {
  const { emblem: badge, pattern } = driver.look, coat = (n: 0 | 1): Coat | undefined => thingIn(game.armoury, build.horses[n].id)?.horse?.coat;
  return { house, badge, ...(pattern ? { pattern } : {}), driver, behind, build, ...(house === game.house.colours ? { coats: [coat(0), coat(1)] as const } : {}) };
}

type Sees = Pick<Game, 'armoury' | 'house'>;
/** Whoever has the reins, and whoever is behind them, by id. */
export interface Aboard { driver: string; behind: string }

/** Whether there are races to enter yet. Until there are, nobody sells a cart and no rival buys one. */
export const racesOn = (): boolean => 'chariots' in COMPETITION_NUMBERS && playable('chariots' as CompetitionId);
/** The same for fights on foot. */
export const footOn = (): boolean => playable('foot');

/** What they'd take today if you said nothing, or null without a cart that can go. */
export const usualCrew = (game: Sees): Crew | null => crewFor(game.armoury, turnOf(game.house));
/** Everything you could put in one place on it, with why not. */
export const crewChoices = (game: Sees, place: Parameters<typeof fitsIn>[1]): ReturnType<typeof fitsIn> => fitsIn(game.armoury, place, turnOf(game.house));

/** Why nobody can race today, or null. */
export function whyNoChariot(game: Sees): string | null {
  const carts = crewChoices(game, 'cart');
  if (!carts.length) return 'You need a cart, and nobody lends one';
  return carts.some((c) => !c.why) ? null : carts[0]!.why;
}

/** One horse each, for the people who mind who has which. */
const reins = ({ horses }: Crew, { driver, behind }: Aboard): Record<string, Wearing> => ({ [driver]: horses[0] ? { horse: horses[0] } : {}, [behind]: horses[1] ? { horse: horses[1] } : {} });
/** What to say before they go like this: each horse that is a risk, and who will hold it against you. */
export function crewWarnings(game: Sees, crew: Crew, aboard: Aboard): HorseNote[] {
  const horses = crew.horses.flatMap((id) => pullNotes(thingIn(game.armoury, id ?? undefined), dayOf(game.house)));
  return [...horses, ...mindings(game, reins(crew, aboard)).map((t) => `${t}.`)].map((text) => ({ tone: 'bad', text }));
}

/** What a wreck could cost these two horses, or null if they are both the village's. */
export function wreckNote(game: Sees, crew: Crew): string | null {
  const risk = wreckRisk(crew.horses.map((id) => thingIn(game.armoury, id ?? undefined)), dayOf(game.house));
  return risk ? HORSE_NOTES.wreck(Math.round(1 / risk)) : null;
}

/** The chariot as the race reads it, for the page and its bars. */
export const chariotOf = (game: Pick<Game, 'armoury'>, crew: Crew, orders: Orders): Build => buildOf(game.armoury, crew, orders);

/** They have entered, so all of this has gone with them. Keep `build` with the competition, as its `chariot`: nothing on it can be sold or mended until they're back. */
export function sentRacing(game: Game, offer: Offer, crew: Crew, aboard: Aboard, orders: Orders): { ok: true; game: Game; build: Build } | { ok: false; message: string } {
  const turn = turnOf(game.house), message = whyNotCrew(game.armoury, crew, turn);
  if (message) return { ok: false, message };
  return { ok: true, build: chariotOf(game, crew, orders), game: minded({ ...game, armoury: harness(game.armoury, crew, turn) }, game, reins(crew, aboard), offer) };
}

/** The day is over: break what broke and see to the horses. `last` is yours as it ended the last race it was in. Call it once, as the event is put away. */
export function settleChariot(game: Game, offer: Offer, last: Ended, won: boolean, wreck?: number): { game: Game; bill: Bill; horses: readonly HorseNews[] } {
  const { armoury, bill, news } = afterRace(game.armoury, last, { ...dayOf(game.house), seed: offer.seed, at: textOf(offer).title, won, wreck });
  return { bill, horses: news, game: tellHorses({ ...game, armoury }, news, offer.id) };
}
