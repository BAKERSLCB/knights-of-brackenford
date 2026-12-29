// How a sensible house decides between home and going straight on, and what it does with a week in tents.
import * as G from '../../src/knights/game';
import { tiringRoad } from '../../src/knights/road';
import { STAGES } from '../../src/knights/stages';
import { knightIn, overallOf } from '../../src/knights/house';
import { restedBy } from '../../src/knights/tourney';

/** `reads` goes on when it is worth it, and the others always do or never do. */
export type OnwardPlan = 'reads' | 'always' | 'never';

/** How much worse than by way of home each of these would be on the day, in tiredness. Below nothing is better. */
export function costOf(game: G.Game, id: string): number {
  const stop = G.nextStop(game)!, now = game.legs.tiredness[id], age = knightIn(game.house, id)?.age;
  return restedBy(now, age, STAGES.tents.less) - restedBy(now, age) - tiringRoad(G.howFar(game, stop));
}
/** Whoever it would pay to take straight on, or nobody. The next stage has to be worth going to with only them. */
export function worthGoing(game: G.Game): string[] {
  const all = G.partyNow(game).filter((k) => !game.house.hurt[k.id]), ids = all.filter((k) => costOf(game, k.id) <= 0).map((k) => k.id), best = [...game.house.knights].sort((a, b) => overallOf(b) - overallOf(a)).slice(0, 3).map((k) => k.id), o = G.onwardFor(game, ids);
  return o && !o.cannot.length && !o.empty && ids.length >= 3 && best.filter((id) => ids.includes(id)).length >= 2 ? ids : [];
}
export function onward(game: G.Game, plan: OnwardPlan): G.Game {
  if (!G.canGoOn(game) || plan === 'never') return game;
  const ids = plan === 'always' ? G.partyNow(game).map((k) => k.id) : worthGoing(game), done = G.goOn(game, ids);
  return done.ok ? done.game : game;
}
