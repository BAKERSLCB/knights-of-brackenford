// src/knights/game/cup.ts — the morning cup: four riders under twenty, before the first event of a stage. It is no part of the stage's
// points and not on the calendar, so nothing that adds up a stage knows about it. Who turns up is `cupDraw` in src/knights/tourney/stage.ts.
// It is ridden, or told, like any other competition, and comes back through `cupWon`.
import { knightIn, note, type HouseKnight } from '../house';
import { WEIGHTS } from '../memory';
import { reachOf, overallAs } from '../people';
import { cupTaken, STAGE_WORDS, STAGES } from '../stages';
import { isOver, isPassing, placings, type Competition, type Rival } from '../tourney';
import { enterCompetition, finish, leaveThemToIt, whyNot } from './competitions';
import { rivalsOf } from './houses';
import { ours, putOnRecord } from './memory';
import { onTheRoad } from './road';
import { cupOffer, heldToday, whyNotStage } from './tour';
import type { Game } from './systems';

/** This morning's, once it has been ridden, or null. */
export const cupToday = (game: Game): Competition | null => heldToday(game).find((c) => c.offer.cup) ?? null;
/** Whoever could still go in for it: under twenty, there, and fit. Nobody, once the first event has begun. */
export const cupRiders = (game: Game): HouseKnight[] => { const offer = cupOffer(game); return offer && !game.competitions.running && !onTheRoad(game) && !cupToday(game) && !whyNotStage(game, offer) ? game.house.knights.filter((k) => whyNot(game, offer, k.id) === null) : []; };
/** Enter somebody and hear about it afterwards. */
export function tellCup(game: Game, id: string): Game {
  const offer = cupOffer(game), done = offer && enterCompetition(game, offer.id, [id]);
  if (!done?.ok) return game;
  let g = done.game;
  while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
  return finish(g).game;
}

/** Write down who took it. Two in a season, and everybody has heard of them. */
export function cupWon(game: Game, c: Competition): Game {
  const first = placings(c).find((p) => p.place === 1)!.id;
  if (!c.offer.cup || isPassing({ id: first })) return game;
  const cups = { ...game.stages.cups, [first]: (game.stages.cups?.[first] ?? 0) + 1 }, now: Game = { ...game, stages: { ...game.stages, cups } }, k = knightIn(game.house, first);
  if (!k || cups[first] !== STAGES.cup.known) return now;
  return putOnRecord({ ...now, house: note(now.house, { what: 'news', knightId: first, text: STAGE_WORDS.cup.known(k.name) }) }, [{ what: 'cups', by: ours(game, first), to: ours(game), weight: WEIGHTS.cups }]);
}
/** Whether they have won enough of them this season to cost more. */
export const isKnown = ({ stages }: Pick<Game, 'stages'>, id: string): boolean => cupTaken(stages, id);

/** The rivals somebody of yours rode against in it, and how good each might become. */
export const seenAt = (game: Game, c: Competition): { rider: Rival; could: number }[] => rivalsOf(game).flatMap((h) => h.riders)
  .filter((r) => c.bouts.some((b) => (b.left === r.id && c.mine.includes(b.right)) || (b.right === r.id && c.mine.includes(b.left)))).map((rider) => ({ rider, could: couldReach(rider) }));
export const couldReach = (r: Pick<Rival, 'stats' | 'ceilings' | 'age' | 'order'>): number => overallAs(reachOf(r), r.order);
