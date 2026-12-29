// How a sensible house spends the evening before a stage: it reads what each thing does and does whatever is worth most to it tonight.
import * as G from '../../src/knights/game';
import { CAMP } from '../../src/knights/camp';
import { thingIn } from '../../src/knights/armoury';
import { overallOf } from '../../src/knights/house';
import { numbersOf, suitability } from '../../src/knights/tourney';

/** `reads` does whatever is worth most, and `early` is in bed by nine whatever happens. */
export type CampPlan = 'reads' | 'early';
type Idea = { id: G.Row['id']; with?: G.EveningWith; worth: number };
/** What a sore head costs, on whoever can best spare the legs. */
const SORE = CAMP.sore.chance * CAMP.sore.tires * 0.05;

export function ideas(game: G.Game): Idea[] {
  const open = new Map(G.eveningRows(game).filter((r) => !r.why).map((r) => [r.id, r])), here = [...G.inCamp(game)].sort((a, b) => overallOf(a) - overallOf(b)), who = (here.find((k) => G.legsIn(game, k.id) === 'fresh') ?? here[0])?.id, lady = G.expectedBy(game), all: Idea[] = [];
  const add = (id: Idea['id'], worth: number, by?: G.EveningWith): void => { if (open.has(id)) all.push({ id, worth: worth - (lady && id !== 'dine' ? 2 : 0), ...(by ? { with: by } : {}) }); };
  // Whoever thinks least of you is worth the most trouble.
  const cross = [...game.neighbours.neighbours].filter((n) => G.housesFor(game, 'table').includes(n.house)).sort((a, b) => a.feeling - b.feeling)[0], own = G.yourOwn(game);
  // A friend is worth keeping, and somebody you could make one of is worth more.
  const host = game.neighbours.neighbours.find((n) => n.house === G.stageNow(game)?.host), liking = (feeling = 0): number => Math.min(0.8, Math.max(-0.8, -feeling * 0.2));
  add('early', 0.3);
  if (who) { add('dine', 1.3 + liking((host ?? cross)?.feeling) - SORE, { who, ...(open.get('dine')?.picks.includes('house') && cross ? { house: cross.house } : {}) }); if (cross) add('table', 1.8 + liking(cross.feeling) - SORE, { who, house: cross.house }); }
  // The best rider in the field, if it is close enough for a hedge to settle it.
  const joust = G.stageNow(game)!.events[G.stageNow(game)!.events.length - 1]!, numbers = numbersOf(joust), mine = Math.max(0, ...here.map((k) => G.ratedFor(game, joust, k)));
  const best = G.housesFor(game, 'watch').flatMap((house) => G.toWatch(game, house).filter((w) => w.event.id === joust.id).map(({ rider }) => ({ house, rated: suitability(numbers, rider) }))).sort((a, b) => b.rated - a.rated)[0];
  if (best) add('watch', Math.abs(best.rated - mine) <= 6 ? 1.7 : 0.9, { house: best.house, event: joust.id });
  if (own[0]) add('own', own[0].other ? 2.4 : 0.8, { who: own[0].id, other: own[0].other });
  const { trip } = game.stages, tired = here.reduce((n, k) => n + Math.min(CAMP.horses, thingIn(game.armoury, game.armoury.wearing[k.id]?.horse)?.horse?.tired ?? 0), 0);
  add('horses', tired / 20 + (trip?.cargo.includes('joust') && !trip.cargo.includes('horse') ? 0.6 : 0));
  return all.sort((a, b) => b.worth - a.worth);
}
export function evening(game: G.Game, plan: CampPlan): G.Game {
  if (!G.campOpen(game)) return game;
  const best = plan === 'early' ? { id: 'early' as const, with: {} } : ideas(game)[0]!, done = G.spendEvening(game, best.id, best.with);
  if (!done.ok) throw new Error(`${best.id}: ${done.message}`);
  return done.game;
}
