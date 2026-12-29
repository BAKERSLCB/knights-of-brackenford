// How a sensible house deals with whatever is on the road: it reads what each choice does and takes the one that costs least.
import * as G from '../../src/knights/game';
import { waysOut, withCare, type Way, type What } from '../../src/knights/road';
import type { CargoId } from '../../src/knights/tourney';

export interface Choice { way: Way; who?: string; thing?: CargoId; worth: number }
/** What losing each thing is worth, in crowns. */
const DEAR: Readonly<Record<CargoId, number>> = { joust: 400, armour: 90, bows: 60, smith: 35, healer: 40, horse: 45, feast: 45, goods: 55, chariot: 200 };
const worth = (w: What, people: number, cheapest: number): number => (w.crowns ?? 0) + 6 * (w.renown ?? 0) + 8 * (w.feeling ?? 0) - 1.5 * (w.tires ?? 0) * people - 1.5 * (w.tiresOne ?? 0) - 90 * (w.hurts ?? 0) - (w.late ? 70 : 0) - (w.loses === 'chosen' ? cheapest : w.loses === 'any' ? 50 : w.loses ? DEAR[w.loses] : 0);

/** Everything that can be done now, best first. */
export function choices(game: G.Game): Choice[] {
  const { cargo, road } = game.stages.trip!, party = G.partyNow(game), thing = [...cargo].sort((a, b) => DEAR[a] - DEAR[b])[0];
  return waysOut(road!.what).filter((w) => !G.whyNotWay(game, w)).map((way) => {
    const { takes } = way, who = takes && [...party].sort((a, b) => b.stats[takes] - a.stats[takes])[0]?.id, p = G.wayChance(game, way, who), value = (w: What): number => worth(withCare(w, cargo), party.length, thing ? DEAR[thing] : 0);
    return { way, ...(who ? { who } : {}), ...(way.picks && thing ? { thing } : {}), worth: p * value(way.good) + (way.bad ? (1 - p) * value(way.bad) : 0) - (way.costs ?? 0) };
  }).sort((a, b) => b.worth - a.worth);
}
/** Deal with it, and go round anything on a horse. */
export function getThere(game: G.Game): G.Game {
  if (!G.onTheRoad(game)) return game;
  const best = G.roadFight(game) ? undefined : choices(game)[0], done = best ? G.takeWay(game, best.way.id, best) : G.rideOn(game);
  if (!done.ok) throw new Error(done.message);
  return done.game;
}
