// src/knights/game/stages.ts — a stage of the tour in the house game: setting off, sitting an event out, and the points. An event you enter
// is a competition like any other (competitions.ts), and comes back through `eventOver`. The rules are in src/knights/stages/.
import { counted } from '../../utils/count';
import { ordinal } from '../../utils/ordinal';
import type { HouseId } from '../../art/knights';
import { CAMP_WORDS } from '../camp';
import { captainOf } from '../captain';
import { change, downTheHole, giveXp, knightIn, note, spend, whereabouts } from '../house';
import { BOOKS } from '../delve';
import { checkStages, newStages, ONWARD_WORDS as ONWARD, spaceFor, STAGE_WORDS as SAY, STAGES as T, withEvent, type StagesState, type Trip } from '../stages';
import { housePoints, numbersOf, PLACE_NUMBERS, placings, rideWithout, tireFrom, type CargoId, type Competition, type Stop } from '../tourney';
import { kitFor, nextUp, onTour, seasonTable, stageNow, tableAt } from './tour';
import { campOpen, toBed } from './camp';
import { whyNoChariot } from './chariots';
import { isOpen } from './opening';
import { rivalsAt } from './competitions';
import { meetRaid } from './raids';
import { backHome, bestParty, neverArrived, onTheRoad, roadStory, takeTheRoad, theyArrive, whyNotParty } from './road';
import { countEmpty, endOfTents, inTents, practise, tentsBy, wakeInTents } from './onward';
import { dayAfter } from './grudges';
import { bestJousters, countJousts, giveThePlume } from './plume';
import { settleTrophies } from './trophies';
import { recordGerald } from './gerald';
import type { System } from './system';
import type { Game } from './systems';
import { calledFor, houseName, lordAt } from '../neighbours';

type Done = { ok: true; game: Game } | { ok: false; message: string };
const no = (message: string): Done => ({ ok: false, message });

/** Whether there is anything left to do about this week's stage. A week at home can look after itself. */
const toDo = (game: Game): boolean => onTheRoad(game) || stageNow(game) !== null && (!game.stages.trip || game.competitions.running !== null || nextUp(game) !== null);

/** The day is over and nobody has been to look at how it went, or at whether to go straight on. */
export const unseenEnd = (game: Game): boolean => { const stop = stageNow(game), { trip } = game.stages; return !!stop && trip?.stage === stop.id && !trip.seen && !game.competitions.running && !nextUp(game); };
export const seeEnd = (game: Game): Game => (unseenEnd(game) ? { ...game, stages: { ...game.stages, trip: { ...game.stages.trip!, seen: true } } } : game);

/** What a stage is called. */
export function placeName(game: Pick<Game, 'house' | 'neighbours'>, { host }: Pick<Stop, 'host'>): string {
  if (!host) return SAY.nobody;
  const lord = lordAt(game, host);
  return host === game.house.colours ? SAY.yours : SAY.at(lord ? calledFor(lord) : houseName(game, host));
}

/** Only pack for the announced events. If there's no cart, leave room for the rest of the wagon. */
export function stageKits(game: Game, stop: Stop) {
  const known = stop.events.filter((o) => !o.stage!.secret);
  const noCart = known.some((o) => numbersOf(o).races) ? whyNoChariot(game) : null;
  const kits = new Set(known.flatMap((o) => (noCart && numbersOf(o).races ? [] : kitFor(o) ?? [])));
  return { noCart, kits };
}

/** Why you can't go like this, or null. */
export function whyNotGo(game: Game, how: Trip['how'], cargo: readonly CargoId[] = []): string | null {
  const stop = stageNow(game), { trip } = game.stages, over = spaceFor(cargo) - T.wagon;
  if (!stop) return SAY.no.stage;
  if (trip) return SAY.no.late;
  const home = stop.host === game.house.colours;
  if (home && how !== 'host') return SAY.no.home;
  if (!home && how === 'host') return SAY.no.road;
  if (how !== 'wagon') return null;
  if (over > 0) return SAY.no.space(over);
  return cargo.includes('feast') && game.house.crowns < T.feast.crowns ? SAY.no.poor(T.feast.crowns) : null;
}
/** What the host charges to stable your horses: one for everybody who goes, and the spare. If you can't pay all of it, they take what there is. */
export const stablingFor = ({ house }: Pick<Game, 'house'>, stop: Stop, cargo: readonly CargoId[], party: readonly string[]): number =>
  (stop.events[0]?.stage?.quirk === 'stabling' && stop.host !== house.colours ? Math.min(Math.max(0, house.crowns), PLACE_NUMBERS.stabling * (party.length + (cargo.includes('horse') ? 1 : 0))) : 0);
/** Whether you are at this week's stage, and so can see for yourself what the ground is like. */
export const isThere = (game: Pick<Game, 'stages'>, { id }: Pick<Stop, 'id'>): boolean => game.stages.results.some((r) => r.id === id) || (game.stages.trip?.stage === id && game.stages.trip.how !== 'home' && !onTheRoad(game));
/** Off you go, or not. There is one wagon, and it goes once. Without a `party`, it is whoever is best for what is on. */
export function setOff(game: Game, how: Trip['how'], cargo: readonly CargoId[] = [], party?: readonly string[]): Done {
  const stop = stageNow(game), travels = how === 'wagon' || how === 'alone', going = party ?? (stop && travels ? bestParty(game, stop, how, cargo) : []), why = whyNotGo(game, how, cargo) ?? whyNotParty(game, how, going);
  if (why || !stop) return no(why ?? SAY.no.stage);
  const paid = how === 'wagon' && cargo.includes('feast') ? spend(game.house, T.feast.crowns, SAY.feast) : { ok: true as const, house: game.house };
  if (!paid.ok) return paid;
  const stabling = travels ? stablingFor(paid, stop, how === 'wagon' ? cargo : [], going) : 0;
  // A jouster alone has the jousting kit on, and nothing else.
  const off: Game = { ...game, house: stabling ? change(paid.house, { crowns: -stabling }, SAY.stabling) : paid.house, stages: { ...game.stages, trip: { stage: stop.id, how, cargo: how === 'wagon' ? [...new Set(cargo)] : how === 'alone' ? ['joust'] : [] } } };
  return travels ? takeTheRoad(off, stop, placeName(game, stop), going) : { ok: true, game: off };
}

/** Set off, and get as far as the first thing you could be in: a jouster on their own waits for the joust, and nobody waits for a house that stayed at home. */
export function setOffWith(game: Game, how: Trip['how'], cargo: readonly CargoId[] = [], party?: readonly string[]): Done {
  const off = setOff(game, how, cargo, party);
  if (!off.ok) return off;
  if (how === 'home') return { ok: true, game: holdTheRest(off.game) };
  let g = off.game;
  if (how === 'alone') for (let o = nextUp(g); o && kitFor(o) !== 'joust'; o = nextUp(g)) g = goesBy(g);
  return { ok: true, game: g };
}

/** The next event goes ahead with nobody of yours in it. If you hadn't chosen what to do with the evening, that was an early night. */
export const sitOut = (game: Game): Game => goesBy(toBed(game));
/** The same, for somebody who isn't there yet. */
export function goesBy(game: Game): Game {
  const offer = game.competitions.running ? null : nextUp(game), c = offer && rideWithout(offer, rivalsAt(game, offer), game.house.colours);
  return c ? eventOver({ ...game, legs: { tiredness: tireFrom(game.legs.tiredness, c) }, stages: { ...game.stages, missed: [...game.stages.missed, c] } }, c) : game;
}

/** Put an event's points on the table, and settle up if it was the last of the day. `finish` calls this for every one you entered. */
export function eventOver(game: Game, c: Competition): Game {
  const { stage, week } = c.offer;
  if (!stage) return game;
  const places = placings(c), first = c.entrants.find((e) => e.id === places.find((p) => p.place === 1)!.id)!;
  const stages = withEvent(game.stages, { id: stage.id, week, host: stage.host, of: stage.of }, { id: c.offer.id, competition: c.offer.competition, points: housePoints(c, places), house: first.house, ...(numbersOf(c.offer).asHouse ? {} : { name: first.name }) });
  if (stages === game.stages) return game;
  const now = recordGerald(countJousts({ ...game, stages }, c), c), result = stages.results.find((r) => r.id === stage.id)!;
  return result.done ? settleUp(now, result.id) : now;
}

/** The day is over: the best house is named, the wagon is unpacked, and after the Grand Tourney so is the season. */
function settleUp(game: Game, id: string): Game {
  const { stages, house: { colours } } = game, result = stages.results.find((r) => r.id === id)!, { trip } = stages, table = tableAt(game, result), at = table.findIndex((r) => r.house === colours), { points } = table[at]!;
  const place = placeName(game, result), best = table[0]!.house, there = trip?.stage === id && trip.how !== 'home';
  let h = note(game.house, { what: best === colours ? 'stageWon' : 'stage', told: { best: houseName(game, best), place: result.host === colours ? SAY.at(game.house.name) : place.replace(/^The /, 'the ') }, text: best === colours ? SAY.won(place, points) : there ? SAY.took(place, houseName(game, best), ordinal(at + 1), points) : SAY.missed(place, houseName(game, best)) });
  if (best === colours) h = change(h, { renown: T.best }, SAY.best);
  if (there && trip.cargo.includes('goods')) h = change(h, { crowns: T.goods }, SAY.goods);
  if (there && trip.cargo.includes('feast')) h = change(h, { renown: T.feast.renown }, SAY.feastWent);
  const after = meetRaid(backHome(dayAfter({ ...settleTrophies(game, result), house: h }, id)));
  return result.host ? after : giveThePlume(endOfSeason(after));
}

function endOfSeason(game: Game): Game {
  const { stages, house } = game, table = seasonTable(game), mine = table.find((r) => r.house === house.colours)!, prize = T.season[mine.place - 1], top = table[0]!;
  // Whoever leads the house gets their picture in the paper, or its best jouster.
  const face = mine.place === 1 ? captainOf(house.knights)?.id ?? bestJousters(game).find((r) => knightIn(house, r.id))?.id : undefined;
  const h = note(house, { what: mine.place === 1 ? 'champions' : 'season', ...(face ? { knightId: face } : {}), told: { champion: houseName(game, top.house), points: counted(top.points, 'point'), place: ordinal(mine.place) }, text: mine.place === 1 ? SAY.champion(mine.points) : SAY.season(houseName(game, top.house), top.points, ordinal(mine.place)) });
  return { ...game, house: prize && mine.points ? change(h, prize, SAY.prize) : h, stages: { ...stages, past: [...stages.past, { season: house.season, table: table.map((r) => ({ house: r.house, points: r.points })) }].slice(-T.keeps) } };
}

/** Hold whatever is left of this week's stage without you. */
export function holdTheRest(game: Game): Game {
  let g = game;
  while (nextUp(g) && !g.competitions.running) g = sitOut(g);
  return g;
}

/** How a season ended: who won it and where you came, or null if it hasn't, or it was before anybody counted. */
export function seasonEnd({ stages, house }: Pick<Game, 'stages' | 'house'>, season = house.season): { champion: HouseId; place: number; points: number } | null {
  const table = stages.past.find((p) => p.season === season)?.table ?? [], at = table.findIndex((r) => r.house === house.colours);
  return at < 0 ? null : { champion: table[0]!.house, place: at + 1, points: table[at]!.points };
}
/** Seasons this house has won. */
export const titles = ({ stages, house }: Pick<Game, 'stages' | 'house'>): number => stages.past.filter((p) => p.table[0]?.house === house.colours).length;

// ── Weeks at home ──────────────────────────────────────────────────────────

/** Why this knight can't train hard this week, or null. */
export function whyNotDrill(game: Game, id: string): string | null {
  if (stageNow(game)) return SAY.no.drill;
  if (inTents(game).some((k) => k.id === id)) return null;
  if (downTheHole(game.house, id)) return BOOKS.errand;
  return whereabouts(game.house, id).at === 'home' ? null : SAY.no.busy;
}
/** Train hard, or stop. It takes the whole week, and the rest they would have had. */
export function drillThem(game: Game, id: string, on: boolean): Game {
  const drill = game.stages.drill.filter((o) => o !== id);
  return { ...game, stages: { ...game.stages, drill: on && !whyNotDrill(game, id) ? [...drill, id] : drill } };
}
/** Whoever really did, once anybody who has gone off since is left out. */
export const drilling = (game: Game): string[] => game.stages.drill.filter((id) => knightIn(game.house, id) && !whyNotDrill(game, id));

export const stages: System<Game, 'stages'> = {
  id: 'stages',
  fresh: (house): StagesState => newStages(house.season),
  check: checkStages,
  steps: [
    // An unpaid house doesn't train at all, hard or otherwise.
    { id: 'drill', when: 'training', run: (game) => (game.house.owed ? game : { ...game, house: drilling(game).reduce((h, id) => giveXp(h, id, T.drill.xp, SAY.drill, 'drill'), practise(game)) }) },
    // After the competitions' own step, which finishes anything you walked out of.
    { id: 'stages', when: 'competitions', run: (game) => { const stop = stageNow(game); const by = tentsBy(game); return countEmpty(holdTheRest(stop ? neverArrived(game, placeName(game, stop)) : by ? endOfTents(game, placeName(game, by)) : game)); } },
  ],
  screens: [{ id: 'stage', label: 'This week', when: (game) => isOpen(game, 'knights'), waiting: toDo, load: () => import('../ui/screens/stage'),
    notice: (game) => { const stop = stageNow(game); return onTheRoad(game) ? null : tentsBy(game) ? ONWARD.title : stop ? (game.competitions.running || (game.stages.trip && !nextUp(game) && !unseenEnd(game)) ? null : placeName(game, stop)) : onTour(game) && isOpen(game, 'knights') && !game.competitions.calendar.some((o) => o.week === game.house.week) ? SAY.week.title : null; } },
  { id: 'road', label: 'The road', load: () => import('../ui/screens/road'), notice: (game) => (onTheRoad(game) && !game.competitions.running ? roadStory(game)!.title : null) },
  { id: 'camp', label: 'The camp', load: () => import('../ui/screens/camp'), notice: (game) => (campOpen(game) ? CAMP_WORDS.door : null) }],
  morning: (game) => { const { trip } = game.stages; return theyArrive(wakeInTents({ ...game, stages: { ...game.stages, ...(game.stages.season === game.house.season ? {} : { season: game.house.season, results: [], jousters: {}, cups: {} }), missed: [], drill: [] } }, trip, (stop) => placeName(game, stop))); },
};
