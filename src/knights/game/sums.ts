// src/knights/game/sums.ts — the title sums in the house game: what is banked, what is still to come, and what there is to play for. Only
// questions. The sums themselves are in src/knights/stages/sums.ts, and how the steward puts them is in src/knights/ui/sums.ts.
import type { HouseId } from '../../art/knights';
import { CAMP } from '../camp';
import { knightIn, turnOf } from '../house';
import { banked, couldPass, couldPassYou, stillIn, STAGES, whatYouNeed, worstPlace, type Need, type ToCome } from '../stages';
import { numbersOf, pointsAt, TOUR, type Offer, type Stop } from '../tourney';
import { whyNoChariot } from './chariots';
import { canEnter } from './competitions';
import { rivalsOf } from './houses';
import { bestJousters } from './plume';
import { couldCome } from './onward';
import { onTheRoad } from './road';
import type { Game } from './systems';
import { doneToday, eightHouses, heldToday, kitFor, seasonTable, tourOf, whyNotStage } from './tour';

/** What is left when the season isn't: a place that pays, the plume, or somebody to finish above. */
export type Instead = { what: 'place'; place: number; crowns: number; /** Whoever has it now. Nobody, if you do. */ holds: HouseId | null; /** It can't be taken off you. */ sure: boolean } | { what: 'plume'; name: string } | { what: 'pass' | 'stay'; house: HouseId } | { what: 'lunch' };
export interface TitleSums {
  need: Need;
  /** Everybody who can no longer win the season, yours included. */
  out: readonly HouseId[];
  /** Everything still to come, in order. */
  events: readonly Offer[];
  /** The house to cheer for, before the last event of all, if you are out of it and it isn't settled. */
  cheer: HouseId | null;
  /** The house that has won it already. */
  champion: HouseId | null;
  /** Only once you can't win the season. */
  instead: Instead | null;
}

/** Your own stage, before its week: what goes before the joust can still change, and so can whose stage it is. */
const isUnsettled = ({ house }: Game, { host, week }: Stop): boolean => host === house.colours && week > house.week;
/** What each place is worth. While it could turn out to be a knockout or not, whichever is less, so that nobody is ruled out too soon. */
const worthOf = (game: Game, stop: Stop, offer: Offer): number[] => eightHouses(game).map((_, at) => (isUnsettled(game, stop) ? Math.min(TOUR.ranked[at]!, TOUR.knockout[at]!) : pointsAt(offer, at + 1)));
/** Whoever might turn up without the kit for this, whether or not anybody knows it yet: `leaves` in src/knights/camp/tuning.ts. */
const shyOf = (game: Game, stop: Stop, offer: Offer): HouseId[] => (stop.host ? rivalsOf(game).flatMap(({ house, style }) => { const left = CAMP.leaves[style]?.[0]; return house !== stop.host && left && (isUnsettled(game, stop) || left === kitFor(offer)) ? [house] : []; }) : []);

/**
 * Whether somebody of yours could still be in this. It is only shut for good: by what is on the wagon, or because nobody there has another event
 * in them. A cart can still be bought, whatever is on the road can be got past, and a morning cup or a joust on the way comes to an end.
 */
function isOpen(game: Game, stop: Stop, offer: Offer, next: boolean): boolean {
  const { stages, competitions } = game, { trip } = stages, early = stop.week > game.house.week;
  // Whoever doesn't get as far as the next stage's tents goes home, and packs again.
  if (trip?.stage !== stop.id || competitions.running?.offer.id === offer.id || (early && onTheRoad(game))) return true;
  const { road: _, ...there } = trip, then: Game = { ...game, stages: { ...stages, trip: there }, competitions: { ...competitions, running: null } };
  if (whyNotStage(then, offer) !== null) return false;
  return !next || early || couldCome(then).length > 0 || canEnter(then, offer) || (numbersOf(offer).races === true && whyNoChariot(game) !== null);
}

/** The season as the steward sees it, or null if it is too soon to say, or all over. */
export function titleSums(game: Game): TitleSums | null {
  const stops = tourOf(game), held = new Set([...heldToday(game).map((c) => c.offer.id), ...game.stages.results.flatMap((r) => r.events.map((e) => e.id))]);
  const ahead = stops.filter((s) => s.week >= game.house.week).map((stop) => ({ stop, events: stop.events.filter((o) => !held.has(o.id)) })).filter((s) => s.events.length);
  if (stops.length < STAGES.sums || !ahead.length || ahead.length > STAGES.sums) return null;
  const houses = eightHouses(game), all = banked(houses, game.stages.results), first = ahead[0]!;
  const events: ToCome[] = ahead.flatMap(({ stop, events: left }, i) => left.map((o, n) => ({ id: o.id, worth: worthOf(game, stop, o), open: isOpen(game, stop, o, i === 0 && n === 0), soon: stop === first.stop, shy: shyOf(game, stop, o) })));
  const need = whatYouNeed(all, events), alive = stillIn(all, events), others = alive.filter((h) => h !== houses[0]), offers = ahead.flatMap((s) => s.events);
  return {
    need, out: houses.filter((h) => !alive.includes(h)), events: offers, champion: alive.length === 1 ? alive[0]! : null,
    cheer: need.what === 'out' && offers.length === 1 && others.length > 1 ? favourite(game, others) : null, instead: need.what === 'out' ? instead(game, all, events, need.best, need.now) : null,
  };
}

/** Whichever of these you get on with best. Between two you like the same, the one further behind: nobody cheers for a favourite. */
function favourite(game: Game, houses: readonly HouseId[]): HouseId {
  const liked = (h: HouseId): number => game.neighbours.neighbours.find((n) => n.house === h)?.feeling ?? 0, order = seasonTable(game).map((r) => r.house).filter((h) => houses.includes(h)).reverse();
  return order.reduce((a, b) => (liked(b) > liked(a) ? b : a));
}

function instead(game: Game, all: ReturnType<typeof banked>, events: readonly ToCome[], best: number, now: number): Instead {
  const prize = STAGES.season[best - 1], order = seasonTable(game).map((r) => r.house), you = order.indexOf(all[0]!.house);
  if (prize) return { what: 'place', place: best, crowns: prize.crowns, holds: now <= best ? null : order[best - 1]!, sure: worstPlace(all, events) <= best };
  const rider = plumeHope(game, events);
  if (rider) return { what: 'plume', name: rider };
  const pass = order.slice(0, you).reverse().find((h) => couldPass(all, events, h)), stay = order.slice(you + 1).find((h) => couldPassYou(all, events).includes(h));
  return pass ? { what: 'pass', house: pass } : stay ? { what: 'stay', house: stay } : { what: 'lunch' };
}

/** One of yours who leads the jousters, or could: they win every joust there is, put everybody on the grass, and whoever leads stays at home. */
function plumeHope(game: Game, events: readonly ToCome[]): string | null {
  const { house, stages, competitions } = game, table = bestJousters(game), top = table[0], T = STAGES.plume, { trip } = stages;
  const jousts = events.filter((e) => e.open).flatMap((e) => { const o = competitions.calendar.find((c) => c.id === e.id)!; return (numbersOf(o).sport ?? 'joust') === 'joust' ? [o] : []; }), most = jousts.reduce((n, o) => n + 3 * ((o.stage!.host ? T.won : T.grand) + T.fall), 0);
  const mine = table.find((j) => j.house === house.colours && knightIn(house, j.id) && (house.hurt[j.id] ?? 0) <= turnOf(house) && (!trip?.party || trip.party.includes(j.id)) && doneToday(game, j.id) < TOUR.most);
  return top && mine && jousts.length && (mine.id === top.id || mine.points + most > top.points) ? mine.name : null;
}
