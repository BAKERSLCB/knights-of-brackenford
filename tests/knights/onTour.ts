// For tests that need to be at a stage of the tour: off with the wagon, everybody who can go, everything on it that this stage asks for, and whatever is on the road dealt with.
import { kitFor, nextUp, openGrazing, setOff, sitOut, stageNow, type Game } from '../../src/knights/game';
import { atHome, turnOf } from '../../src/knights/house';
import type { SiteId } from '../../src/knights/grounds';
import { packFor } from '../../src/knights/stages';
import { getThere } from './roadBots';
import { seasonCalendar, type CargoId, type CompetitionId, type Offer } from '../../src/knights/tourney';

export function goThere(game: Game): Game {
  const stop = stageNow(game)!, kits = new Set(stop.events.map(kitFor).filter((k): k is CargoId => !!k));
  const yours = stop.host === game.house.colours, free = atHome(game.house).map((k) => k.id), off = setOff(game, yours ? 'host' : free.length ? 'wagon' : 'home', packFor(kits), yours || !free.length ? undefined : free);
  if (!off.ok) throw new Error(off.message);
  return getThere(off.game);
}
/** There, and everything before this event is over, with nobody of yours in it. */
export function readyFor(game: Game, competition: CompetitionId): Game {
  let g = goThere(game);
  while (nextUp(g)!.competition !== competition) g = sitOut(g);
  return g;
}

/** With a field, lists and whatever else, up already. */
export const withSites = (game: Game, ...more: SiteId[]): Game => ({ ...game, grounds: { ...game.grounds, built: { ...game.grounds.built, ...Object.fromEntries((['field', 'lists', ...more] as const).map((id) => [id, turnOf(game.house)])) }, at: { field: openGrazing(game)[0]!, ...game.grounds.at } } });

/** A house saved halfway through a season from before there was a tour, which finishes it as it was. */
export const oldSeason = (game: Game): Game => ({ ...game, competitions: { ...game.competitions, calendar: seasonCalendar(game.house.seed, game.house.season) } });

/** For playing every event of any week: set off first if it is a stage's, and let an event go by if nobody of yours is in it. */
export const setOut = (game: Game): Game => (stageNow(game) && !game.stages.trip ? goThere(game) : game);
export const letItPass = (game: Game, offer: Offer): Game => (offer.stage ? sitOut(game) : game);
