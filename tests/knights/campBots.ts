// How a sensible house spends the evening before a stage: it reads what each thing does and does whatever is worth most to it tonight.
import * as G from '../../src/knights/game';
import { CAMP, enjoysIt } from '../../src/knights/camp';
import { thingIn } from '../../src/knights/armoury';
import { overallOf, wageBill } from '../../src/knights/house';
import { numbersOf, suitability } from '../../src/knights/tourney';

/** `reads` does whatever is worth most, `keeps` the same but never sells anybody, and `early` is in bed by nine whatever happens. `trades` strikes every deal it can, and `tempts` goes after somebody else's rider whenever there is one, and `low` does something underhand every time. */
export type CampPlan = 'reads' | 'keeps' | 'early' | 'trades' | 'tempts' | 'low';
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
  if (who) { add('dine', 0.85 + liking((host ?? cross)?.feeling) - SORE, { who, ...(open.get('dine')?.picks.includes('house') && cross ? { house: cross.house } : {}) }); if (cross) add('table', 1.8 + liking(cross.feeling) - SORE, { who, house: cross.house }); }
  // The best rider in the field, if it is close enough for a hedge to settle it.
  const joust = G.stageNow(game)!.events[G.stageNow(game)!.events.length - 1]!, numbers = numbersOf(joust), mine = Math.max(0, ...here.map((k) => G.ratedFor(game, joust, k)));
  const best = G.housesFor(game, 'watch').flatMap((house) => G.toWatch(game, house).filter((w) => w.event.id === joust.id).map(({ rider }) => ({ house, rated: suitability(numbers, rider) }))).sort((a, b) => b.rated - a.rated)[0];
  if (best) add('watch', Math.abs(best.rated - mine) <= 8 ? 2.1 : 1, { house: best.house, event: joust.id });
  if (own[0]) add('own', own[0].other ? 2.4 : 0.8, { who: own[0].id, other: own[0].other });
  const { trip } = game.stages, tired = here.reduce((n, k) => n + Math.min(CAMP.horses, thingIn(game.armoury, game.armoury.wearing[k.id]?.horse)?.horse?.tired ?? 0), 0);
  add('horses', tired / 20 + (trip?.cargo.includes('joust') && !trip.cargo.includes('horse') ? 0.8 : 0));
  for (const d of lowIdeas(game)) add('underhand', d.worth, d.with);
  for (const d of dealIdeas(game)) add('deal', d.worth, d.with);
  return all.sort((a, b) => b.worth - a.worth);
}
/** What is worth doing in the dark: to whoever is just ahead of you in the table, or the leader's nearest, if they don't like you anyway. Best first. */
export function lowIdeas(game: G.Game): Idea[] {
  const table = G.seasonTable(game), at = table.findIndex((r) => r.house === game.house.colours), near = new Map(table.map((r, i) => [r.house, i < at ? 1 / (at - i) : i === at + 1 ? 0.8 : 0.2])), feel = (h: string): number => game.neighbours.neighbours.find((n) => n.house === h)?.feeling ?? 0;
  return G.tricksNow(game).flatMap((trick) => {
    const who = [...G.inCamp(game)].map((k) => ({ k, o: G.oddsFor(game, trick, k) })).sort((a, b) => b.o.works - b.o.caught - (a.o.works - a.o.caught) || (enjoysIt(b.k) ? 1 : 0) - (enjoysIt(a.k) ? 1 : 0))[0];
    return who ? G.marksFor(game, trick).map(({ house }): Idea => ({ id: 'underhand', with: { trick, house, who: who.k.id }, worth: 2.3 * who.o.works * near.get(house)! - 3 * who.o.caught - 0.12 * feel(house) + (enjoysIt(who.k) ? 0 : -0.3) })) : [];
  }).sort((a, b) => b.worth - a.worth);
}
/** What each deal is worth to a house that looks at its squad and its purse: somebody better than the fourth best it has, or crowns for somebody it can spare. */
export function dealIdeas(game: G.Game): Idea[] {
  const { sell, buy, tempt } = G.dealsTonight(game), { house } = game, rated = house.knights.map(overallOf).sort((a, b) => b - a), bill = wageBill(house), weeks = house.crowns / Math.max(1, bill), fourth = rated[3] ?? 0, out: Idea[] = [];
  const add = (deal: G.Deal, worth: number): void => { if (!G.whyNotDeal(game, deal)) out.push({ id: 'deal', with: { deal }, worth: worth + 0.06 * G.ifDealt(game, deal).reduce((n, r) => n + Math.min(0, r.points), 0) }); };
  for (const b of [...buy, ...(tempt ? [tempt] : [])]) {
    const better = b.rider.overall - fourth - Math.max(0, b.rider.age - 33), left = (house.crowns - b.crowns) / (bill + b.wage), what = tempt === b ? 'tempt' : 'buy', broken = G.takesPlaceOf(game, b.rider).length;
    if (better >= 5 && left >= 8 && !broken) add({ what, id: b.id }, what === 'buy' ? Math.min(3, 1 + better * 0.15) : Math.min(1.9, better * 0.12));
  }
  if (sell && !G.brokenBySale(game, sell.id)) {
    // Only somebody who is hardly ever picked. A good knight is worth more in the saddle than anybody pays, and even a poor one gives the others a rest.
    const spare = rated.length > 7 && overallOf(sell.knight) < (rated[6] ?? 0), broke = weeks < 1.5 && rated.length > 4;
    if (spare || broke) add({ what: broke ? 'sell' : 'more', id: sell.id }, broke ? 2.6 : 1.9);
  }
  return out.sort((a, b) => b.worth - a.worth);
}
/** Every deal there is, the ones that bring in crowns first. */
function anyDeal(game: G.Game): Idea[] {
  const { sell, buy } = G.dealsTonight(game), many = game.house.knights.length;
  return [...(sell && many > 5 ? [{ what: 'more' as const, id: sell.id }] : []), ...buy.map((b) => ({ what: 'buy' as const, id: b.id }))].filter((deal) => !G.whyNotDeal(game, deal)).map((deal) => ({ id: 'deal' as const, with: { deal }, worth: 9 }));
}
const anyTempt = (game: G.Game): Idea[] => { const { tempt } = G.dealsTonight(game), deal = tempt && { what: 'tempt' as const, id: tempt.id }; return deal && !G.whyNotDeal(game, deal) ? [{ id: 'deal', with: { deal }, worth: 9 }] : []; };
export function evening(game: G.Game, plan: CampPlan): G.Game {
  if (!G.campOpen(game)) return game;
  const best = plan === 'early' ? { id: 'early' as const, with: {} } : (plan === 'trades' ? anyDeal(game)[0] : plan === 'tempts' ? anyTempt(game)[0] : plan === 'low' ? lowIdeas(game)[0] : undefined) ?? ideas(game).find((i) => plan !== 'keeps' || i.id !== 'deal' || i.with?.deal?.what === 'buy' || i.with?.deal?.what === 'tempt')!, done = G.spendEvening(game, best.id, best.with);
  if (!done.ok) throw new Error(`${best.id}: ${done.message}`);
  return done.game;
}
