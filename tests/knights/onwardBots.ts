// How a sensible house decides between home and going straight on, and what it does with a week in tents.
import * as G from '../../src/knights/game';
import { tiringRoad } from '../../src/knights/road';
import { STAGES } from '../../src/knights/stages';
import { knightIn, overallOf, type HouseKnight } from '../../src/knights/house';
import { restedBy } from '../../src/knights/tourney';

/** `reads` goes on when it is worth it, and the others always do or never do. */
export type OnwardPlan = 'reads' | 'always' | 'never';
const bestOf = (all: readonly HouseKnight[]): HouseKnight[] => [...all].sort((a, b) => overallOf(b) - overallOf(a));

/** How much worse than by way of home each of these would be on the day, in tiredness. Below nothing is better. */
export function costOf(game: G.Game, id: string): number {
  const stop = G.nextStop(game)!, now = game.legs.tiredness[id], age = knightIn(game.house, id)?.age;
  return restedBy(now, age, STAGES.tents.less) - restedBy(now, age) - tiringRoad(G.howFar(game, stop));
}
/** What a week in tents may cost the best three between them before a house would sooner go home: a quest or two and a look at the locals are worth about this. */
const WORTH = 3;
/** Whoever it would pay to take straight on, or nobody. The next stage has to be worth going to with only them, and everybody goes home before the Grand Tourney, which wants the best of the whole house. */
export function worthGoing(game: G.Game): string[] {
  const all = bestOf(G.partyNow(game).filter((k) => !game.house.hurt[k.id])), ids = all.map((k) => k.id), o = G.onwardFor(game, ids), first = bestOf(game.house.knights)[0]!.id;
  return o && o.stop.host && !o.cannot.length && !o.empty && ids.length >= 3 && ids.includes(first) && ids.slice(0, 3).reduce((n, id) => n + costOf(game, id), 0) <= WORTH ? ids : [];
}
export function onward(game: G.Game, plan: OnwardPlan): G.Game {
  if (!G.canGoOn(game) || plan === 'never') return game;
  const ids = plan === 'always' ? G.partyNow(game).map((k) => k.id) : worthGoing(game), done = G.goOn(game, ids);
  return done.ok ? done.game : game;
}
/** Anybody at home who is better than the third best in camp, or fresher than they are, comes over. Somebody always stays. */
export function backup(game: G.Game): G.Game {
  const free = bestOf(G.couldCome(game)), stop = G.stageNow(game);
  if (!stop || free.length < 2) return game;
  const here = bestOf(G.inCamp(game)), third = overallOf(here[2] ?? here[0]!), few = here.length < 5, ids = free.filter((k) => !['tired', 'spent'].includes(G.legsThere(game, stop, k.id)) && (few || overallOf(k) > third)).slice(0, Math.min(3, free.length - 1)).map((k) => k.id), done = G.sendFor(game, ids, 'x');
  return done.ok ? done.game : game;
}
/** The best three rest. Somebody else goes on whichever quest suits them, and somebody else again has a look at whoever the host is sending to the joust. */
export function inTheField(game: G.Game): G.Game {
  const spare = bestOf(G.inTents(game)).slice(3).filter((k) => G.legsIn(game, k.id) !== 'spent');
  const tell = (g: G.Game, k: HouseKnight, d: G.Doing): G.Game => { const done = G.doWith(g, k.id, d); return done.ok ? done.game : g; };
  let g = game;
  for (const o of G.farOffers(game)) {
    const free = spare.filter((k) => G.doingNow(g, k.id).what === 'rest'), best = free.map((k) => ({ k, p: G.farOuting(g, o.id, [k.id])?.chance ?? 0 })).sort((a, b) => b.p - a.p)[0];
    if (best && best.p >= 0.6) g = tell(g, best.k, { what: 'quest', id: o.id });
  }
  const [watch] = [...G.toScout(g)].reverse(), [who] = spare.filter((k) => G.doingNow(g, k.id).what === 'rest').reverse();
  return watch && who ? tell(g, who, { what: 'scout', event: watch.event.id }) : g;
}
