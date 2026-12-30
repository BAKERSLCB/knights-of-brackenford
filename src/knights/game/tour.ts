// src/knights/game/tour.ts — where the house is on the season's tour: which stage this week is, what has been held, and what stops a
// knight from entering the next thing. Only questions, so that competitions.ts can ask them. Setting off and settling up are in stages.ts.
import type { HouseId } from '../../art/knights';
import { hasRoom } from '../keep';
import { knightIn, whereabouts } from '../house';
import { branch } from '../people/roll';
import { ROAD_WORDS } from '../road';
import { STAGE_WORDS as SAY, STAGES, stageTable, tableOf, type StageResult, type TableRow } from '../stages';
import { againToday, isPassing, numbersOf, stopsOn, TOUR, type CargoId, type Competition, type Legs, type Offer, type RivalHouse, type Stop } from '../tourney';
import { rivalsOf } from './houses';
import { looseAt } from './underhand';
import type { Game } from './systems';

/** The season's stages. None in one from before there was a tour. */
export const tourOf = (game: Pick<Game, 'competitions'>): Stop[] => stopsOn(game.competitions.calendar);
export const onTour = (game: Pick<Game, 'competitions'>): boolean => game.competitions.calendar.some((o) => o.stage);
/** This week's stage, or null in a week at home. */
export const stageNow = (game: Pick<Game, 'competitions' | 'house'>): Stop | null => tourOf(game).find((s) => s.week === game.house.week) ?? null;
/** The morning cup at a stage, or null: there is none in a season from before there were any, in the first, or at the Grand Tourney. */
export const cupAt = (game: Pick<Game, 'competitions' | 'house'>, stop: Stop | null | undefined): Offer | null => (stop?.host && game.competitions.cups
  ? { id: `${stop.id}-cup`, competition: 'novices', season: stop.events[0]!.season, week: stop.week, seed: branch(game.house.seed, `${stop.id} cup`).int(0, 0x7fffffff), cup: stop.id } : null);
export const cupOffer = (game: Pick<Game, 'competitions' | 'house'>): Offer | null => cupAt(game, stageNow(game));
/** The stage this trip is for: this week's, or next week's for whoever is camped beside it already. */
export const roadTo = (game: Pick<Game, 'competitions' | 'stages'>): Stop | null => tourOf(game).find((s) => s.id === game.stages.trip?.stage) ?? null;
/** Yours, this season. */
export const yourStage = (game: Pick<Game, 'competitions' | 'house'>): Stop | null => tourOf(game).find((s) => s.host === game.house.colours) ?? null;

/** Everything held at this week's stage so far, with you or without. */
export const heldToday = ({ competitions, stages }: Pick<Game, 'competitions' | 'stages'>): Competition[] => [...competitions.ridden.filter((c) => c.offer.stage || c.offer.cup), ...stages.missed];
/** What is on next at the stage, or null once it is all over. */
export function nextUp(game: Pick<Game, 'competitions' | 'stages' | 'house'>): Offer | null {
  const held = new Set(heldToday(game).map((c) => c.offer.id));
  return stageNow(game)?.events.find((o) => !held.has(o.id)) ?? null;
}
/** How many events somebody has done today. */
export const doneToday = (game: Pick<Game, 'competitions' | 'stages'>, id: string): number => heldToday(game).filter((c) => c.entrants.some((e) => e.id === id)).length;
/** The legs somebody would do this on: a second event the same day is never done on fresh ones. */
export const legsToday = (game: Pick<Game, 'competitions' | 'stages'>, offer: Offer, id: string, legs: Legs | undefined): { legs?: Legs } => { const now = offer.stage ? againToday(legs, doneToday(game, id)) : legs; return now ? { legs: now } : {}; };
/** The rival houses, with what each rider has done already today. */
export function asOfToday(game: Pick<Game, 'competitions' | 'stages'>, houses: readonly RivalHouse[]): RivalHouse[] {
  const held = heldToday(game);
  if (!held.length) return [...houses];
  return houses.map((h) => ({ ...h, riders: h.riders.map((r) => { const today = held.filter((c) => !isPassing(r) && c.entrants.some((e) => e.id === r.id)).length; return today ? { ...r, today } : r; }) }));
}

/** Busy, but only with this same stage, so they can still go in for something else. */
export const isAtStage = ({ house }: Pick<Game, 'house'>, offer: Offer, id: string): boolean => { const at = whereabouts(house, id); return at.at === 'busy' && at.errand.id === (offer.stage?.id ?? offer.road ?? offer.cup); };
/** Why somebody who isn't there can't be in this, or null. */
export const whyNotBehind = ({ stages: { trip } }: Pick<Game, 'stages'>, offer: Offer, id: string): string | null => ((offer.stage || offer.road || offer.cup) && trip?.party && !trip.party.includes(id) ? ROAD_WORDS.no.behind : null);
/** What has to be on the wagon for this. */
export const kitFor = (offer: Offer): CargoId | null => STAGES.needs[numbersOf(offer).sport ?? 'joust'] ?? null;

/** Why nobody of yours can enter this event of a stage today, or null. */
export function whyNotStage(game: Pick<Game, 'stages' | 'competitions'>, offer: Offer): string | null {
  const { trip } = game.stages, kit = kitFor(offer), pending = !!trip?.road && !trip.road.done;
  if (offer.road) return trip?.stage !== offer.road || !pending ? ROAD_WORDS.no.arrived : kit && !trip.cargo.includes(kit) ? ROAD_WORDS.no.kit : null;
  if (offer.cup) return trip?.stage !== offer.cup ? SAY.no.road : trip.how === 'home' ? SAY.no.away : pending ? ROAD_WORDS.no.stuck : trip.how === 'alone' ? SAY.no.alone : heldToday(game).some((c) => c.offer.stage) ? SAY.cup.closed : trip.how === 'wagon' && !trip.cargo.includes('joust') ? SAY.no.left.joust! : null;
  if (!offer.stage) return null;
  if (trip?.stage !== offer.stage.id) return SAY.no.road;
  if (trip.how === 'home') return SAY.no.away;
  if (pending) return ROAD_WORDS.no.stuck;
  if (trip.how === 'alone') return kit === 'joust' ? null : SAY.no.alone;
  return trip.how === 'wagon' && kit && !trip.cargo.includes(kit) ? SAY.no.left[kit] ?? SAY.no.away : null;
}
/** How many more events somebody has in them today. */
export const leftToday = (game: Pick<Game, 'competitions' | 'stages' | 'keep'>, id: string): number => TOUR.most + (hasRoom(game.keep, 'costumes') ? 1 : 0) - doneToday(game, id);
/** Why this one can't, or null. */
export const whyNotTwice = (game: Pick<Game, 'competitions' | 'stages' | 'house' | 'keep'>, offer: Offer, id: string): string | null => (offer.stage && leftToday(game, id) <= 0 ? SAY.no.twice(knightIn(game.house, id)?.name ?? '') : null);

/** What the wagon means for an event, to go on the competition. Nothing, at your own place. */
export const campFor = (game: Pick<Game, 'stages'>, offer: Offer): Pick<Competition, 'camp' | 'watched' | 'scouted' | 'loosened'> => {
  const { trip } = game.stages, hint = trip?.evening?.hint, loose = looseAt(game, offer), seen = { ...(hint?.what === 'watched' && hint.event === offer.id ? { watched: hint.rider } : {}), ...(trip?.scouted?.what === 'watched' && trip.scouted.event === offer.id ? { scouted: trip.scouted.rider } : {}), ...(loose.length ? { loosened: loose } : {}) };
  if (!trip || trip.how === 'host' || !(offer.stage || offer.road || offer.cup)) return seen;
  // Everybody on a bridge is on it until they fall off it, so nobody's horse goes lame between two jousts. Nor does one that somebody saw to last night.
  return { camp: (offer.road || trip.evening?.did === 'horses') && !trip.cargo.includes('horse') ? [...trip.cargo, 'horse'] : trip.cargo, ...seen };
};

/** The eight houses, yours first. */
export const eightHouses = (game: Pick<Game, 'house' | 'houses'>): HouseId[] => [game.house.colours, ...rivalsOf(game).map((h) => h.house)];
/** The season's table, best first. */
export const seasonTable = (game: Pick<Game, 'house' | 'houses' | 'stages'>): TableRow[] => tableOf(eightHouses(game), game.stages.results);
export const tableAt = (game: Pick<Game, 'house' | 'houses'>, result: StageResult): { house: HouseId; points: number }[] => stageTable(eightHouses(game), result);
