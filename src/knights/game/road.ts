// src/knights/game/road.ts — the road to a stage in the house game: who goes, what they meet, what it does, and who minds the land. What
// can happen, and every number, is in src/knights/road/. A joust on the road is a competition like any other, and comes back through `roadRidden`.
import { type HouseId } from '../../art/knights';
import { FAMILIES, type FamilyId } from '../families';
import { atHome, change, hurt, knightIn, note, send, spend, type HouseKnight } from '../house';
import { WEIGHTS } from '../memory';
import { warm } from '../neighbours';
import { branch, chance } from '../people/roll';
import { chanceAt, CONCERNS, concernFor, farBetween, farTo, FIGHTS, fightOffer, houseIn, isFight, meetOn, quietText, ROAD, ROAD_WORDS as SAY, thingName, tiringRoad, TROUBLES, waysOut, withCare, type Concern, type ConcernId, type Far, type FightId, type HomeOutcome, type Outcome, type Way } from '../road';
import { STAGES, type RoadDone, type Trip } from '../stages';
import { legsFor, numbersOf, PLACE_NUMBERS, tireBy, type CargoId, type Competition, type Legs, type Offer, type Stop } from '../tourney';
import { ratedFor } from './competitions';
import { rivalsOf } from './houses';
import { ours, putOnRecord } from './memory';
import { goesBy } from './stages';
import { kitFor, roadTo, stageNow, tourOf } from './tour';
import { raidToday } from './troubled';
import type { Game } from './systems';
import { houseName } from '../neighbours';

type Done = { ok: true; game: Game } | { ok: false; message: string };
const no = (message: string): Done => ({ ok: false, message });
const theirs = (game: Pick<Game, 'house' | 'houses'>): HouseId[] => rivalsOf(game).map((h) => h.house);
const withTrip = (game: Game, by: Partial<Trip>): Game => ({ ...game, stages: { ...game.stages, trip: { ...game.stages.trip!, ...by } } });

// ── How far, and who goes ──────────────────────────────────────────────────

export const howFar = (game: Pick<Game, 'house' | 'houses'>, { host }: Pick<Stop, 'host'>): Far => farTo(game.house.seed, theirs(game), host);
/** The legs somebody would have when they got there, if nothing happened on the way. */
export const legsThere = (game: Game, stop: Pick<Stop, 'host'>, id: string): Legs => legsFor(tireBy(game.legs.tiredness[id], tiringRoad(howFar(game, stop))));

/** These are this much more tired. */
export const tired = (game: Game, ids: readonly string[], by: number): Game => (by && ids.length ? { ...game, legs: { tiredness: { ...game.legs.tiredness, ...Object.fromEntries(ids.map((id) => [id, tireBy(game.legs.tiredness[id], by)])) } } } : game);
/** The first morning of a stage's week: every other house has come by road too, but for whoever holds it. */
export function theyArrive(game: Game): Game {
  const stop = stageNow(game), all = theirs(game);
  return stop ? stabled(rivalsOf(game).filter((h) => h.house !== stop.host).reduce((g, h) => tired(g, h.riders.map((r) => r.id), tiringRoad(farBetween(game.house.seed, all, h.house, stop.host))), game), stop) : game;
}
/** They pay for their stabling as well, if there is a bill for it, as far as the purse goes. */
function stabled(game: Game, { host, events }: Stop): Game {
  if (events[0]?.stage?.quirk !== 'stabling') return game;
  const books = { ...game.houses.books };
  for (const { house, riders } of rivalsOf(game)) if (house !== host) { const b = books[house]!; books[house] = { ...b, purse: Math.max(0, b.purse - PLACE_NUMBERS.stabling * riders.length) }; }
  return { ...game, houses: { ...game.houses, books } };
}

/** Who to take if nobody says otherwise: the best for everything you have the kit for, and somebody left at home if that can be helped. */
export function bestParty(game: Game, stop: Stop, how: Trip['how'], cargo: readonly CargoId[]): string[] {
  const free = atHome(game.house), on = stop.events.filter((o) => { const kit = kitFor(o); return !o.stage!.secret && (how === 'alone' ? kit === 'joust' : !kit || cargo.includes(kit)); });
  const best = (o: Offer): HouseKnight[] => [...free].sort((a, b) => ratedFor(game, o, b) - ratedFor(game, o, a)), joust = on[on.length - 1], first = joust && best(joust)[0];
  if (!first) return free.slice(0, 1).map((k) => k.id);
  if (how === 'alone') return [first.id];
  const out = new Set([first.id]), most = Math.max(1, free.length - 1);
  // The jouster keeps their legs for the joust if there is anybody else to do the rest.
  // Enough to enter everything comes first, and then full sides: a wall with a gap in it isn't much of a wall.
  for (const side of [0, 1] as const) for (const o of on.slice(0, -1)) for (const k of [...best(o).filter((b) => b !== first), first].slice(0, numbersOf(o).enter[side])) if (out.size < most) out.add(k.id);
  return free.filter((k) => out.has(k.id)).map((k) => k.id);
}
/** Why these can't be the ones who go, or null. */
export function whyNotParty(game: Game, how: Trip['how'], party: readonly string[]): string | null {
  if (how !== 'wagon' && how !== 'alone') return null;
  const free = atHome(game.house);
  if (!party.length) return SAY.no.nobody;
  if (new Set(party).size < party.length) return SAY.no.stays;
  if (how === 'alone' && party.length > 1) return SAY.no.one;
  return party.every((id) => free.some((k) => k.id === id)) ? null : SAY.no.gone;
}

// ── Setting off ────────────────────────────────────────────────────────────

/** Whoever goes is gone for the week, and tired by the road. With the wagon, something may be on it. */
export function takeTheRoad(game: Game, stop: Stop, title: string, party: readonly string[]): Done {
  const { house, stages: { trip } } = game, sent = send(house, party, { kind: 'competition', id: stop.id, title });
  if (!sent.ok || !trip) return sent.ok ? no(SAY.no.none) : sent;
  const g = tired({ ...game, house: sent.house }, party, tiringRoad(howFar(game, stop)));
  if (trip.how !== 'wagon') return { ok: true, game: withTrip(g, { party: [...party] }) };
  const concern = concernThisWeek(game);
  return { ok: true, game: withTrip(g, { party: [...party], road: roadFor(game, stop, trip.cargo), ...(concern ? { home: { concern } } : {}) }) };
}
/** What is on the road there for a wagon with this on it. */
export function roadFor(game: Pick<Game, 'house' | 'houses' | 'competitions'>, stop: Stop, cargo: readonly CargoId[]): NonNullable<Trip['road']> {
  const { seed, season, colours, renown } = game.house, what = meetOn({ seed, season, stops: tourOf(game), yours: colours, renown, cargo }, stop.id), about = houseIn(seed, what, stop, colours, theirs(game));
  return { what, ...(about ? { house: about } : {}), ...(what === 'quiet' ? { done: { way: 'on', good: true } } : {}) };
}

/** Something is in the way, and nothing has been done about it. */
export const onTheRoad = ({ stages: { trip } }: Pick<Game, 'stages'>): boolean => !!trip?.road && !trip.road.done;
/** The week is over and they are still standing there. */
export const neverArrived = (game: Game, place: string): Game => (onTheRoad(game) ? { ...withTrip(game, { how: 'home' }), house: note(game.house, { what: 'news', text: SAY.never(place) }) } : game);

// ── What you do about it ───────────────────────────────────────────────────

/** The joust in the way, or null if it isn't one. */
export function roadOffer(game: Pick<Game, 'stages' | 'house' | 'competitions'>): Offer | null {
  const { trip } = game.stages, stop = roadTo(game), what = trip?.road?.what;
  // It is ridden the week they meet it, which for whoever goes straight on is the week before.
  return stop && isFight(what) ? fightOffer(game.house.seed, game.house.season, { id: stop.id, week: game.house.week }, what) : null;
}
export const roadFight = (game: Pick<Game, 'stages'>): FightId | null => { const what = game.stages.trip?.road?.what; return isFight(what) ? what : null; };
/** Everybody who came and is still on their feet. */
export const partyNow = (game: Pick<Game, 'stages' | 'house'>): HouseKnight[] => (game.stages.trip?.party ?? []).flatMap((id) => knightIn(game.house, id) ?? []);

/** On the way to a camp and not to a stage, so there is nothing to be late for but supper. */
export const aWeekEarly = (game: Pick<Game, 'stages' | 'house' | 'competitions'>): boolean => !!game.stages.trip?.camped && !stageNow(game);
/** Why this can't be done, or null. */
export function whyNotWay(game: Game, way: Way): string | null {
  const { trip } = game.stages, stop = roadTo(game), late = way.waits || way.good.late || way.bad?.late;
  if (!onTheRoad(game) || !trip || !stop) return trip?.road ? SAY.no.arrived : SAY.no.none;
  if (way.with && !trip.cargo.includes(way.with)) return SAY.no.with(thingName(way.with));
  if (way.picks && !trip.cargo.length) return SAY.no.picks;
  if (late && !aWeekEarly(game) && stop.events.length < 2) return SAY.no.late;
  return way.costs && way.costs > game.house.crowns ? SAY.no.poor(way.costs) : null;
}
export interface WayWith { /** Whoever does it. */ who?: string; /** Whatever goes. */ thing?: CargoId }
/** The chance this goes well, with this one doing it. */
export const wayChance = (game: Game, way: Way, who?: string): number => { const k = way.takes && who ? knightIn(game.house, who) : undefined; return !way.bad ? 1 : way.takes ? (k ? chanceAt(k.stats[way.takes]) : 0) : way.luck ?? 1; };

/** Do it. Whatever it does is done here and nowhere else. */
export function takeWay(game: Game, id: string, { who, thing }: WayWith = {}): Done {
  const { trip } = game.stages, road = trip?.road, way = road && waysOut(road.what).find((w) => w.id === id), party = partyNow(game), why = way ? whyNotWay(game, way) : SAY.no.none;
  if (why || !way || !trip || !road) return no(why ?? SAY.no.none);
  if (way.takes && !party.some((k) => k.id === who)) return no(SAY.no.who);
  if (way.picks && !(thing && trip.cargo.includes(thing))) return no(SAY.pickThing);
  const paid = spend(game.house, way.costs ?? 0, SAY.paid);
  if (!paid.ok) return paid;
  const dice = branch(game.house.seed, `${trip.stage} ${road.what} ${id} ${who ?? ''}`), good = !way.bad || chance(dice, wayChance(game, way, who)), out: Outcome = { says: '', ...withCare(good ? way.good : way.bad!, trip.cargo) };
  // The river has taste, but it can't lift a jousting saddle.
  const loose = trip.cargo.filter((c) => c !== 'joust'), lost = out.loses === 'chosen' ? thing : out.loses === 'any' ? (loose.length ? dice.pick(loose) : undefined) : out.loses, unlucky = way.takes ? who : out.hurts === undefined ? undefined : dice.pick(party).id;
  let h = paid.house;
  if (out.crowns) h = change(h, { crowns: out.crowns }, out.crowns > 0 ? SAY.earned : SAY.paid);
  if (out.renown) h = change(h, { renown: out.renown }, SAY.known);
  if (out.hurts && unlucky) h = hurt(h, unlucky, out.hurts, SAY.hurt);
  let g: Game = { ...game, house: h, ...(out.feeling && road.house ? { neighbours: warm(game.neighbours, road.house, out.feeling) } : {}) };
  g = tired(g, party.map((k) => k.id), out.tires ?? 0);
  if (out.tiresOne && who) g = tired(g, [who], out.tiresOne);
  g = withTrip(g, { cargo: trip.cargo.filter((c) => c !== lost), road: { ...road, done: { way: id, good, ...(unlucky ? { who: unlucky } : {}), ...(lost ? { lost } : {}) } } });
  return { ok: true, game: !out.late ? g : aWeekEarly(g) ? tired(g, party.map((k) => k.id), STAGES.tents.late) : goesBy(g) };
}

/** Go round. It costs what the page says it costs, or whatever is in the purse. */
export function rideOn(game: Game): Done {
  const { trip } = game.stages, fight = roadFight(game);
  if (!fight || !trip?.road || !onTheRoad(game)) return no(SAY.no.none);
  const { crowns } = FIGHTS[fight].leave;
  return { ok: true, game: withTrip({ ...game, house: crowns ? change(game.house, { crowns: -crowns }, SAY.paid) : game.house }, { road: { ...trip.road, done: { way: 'leave', good: true } } }) };
}
/** The joust in the way is over. It goes on the calendar, so that the year remembers it. `finish` calls this. */
export function roadRidden(game: Game, c: Competition): Game {
  const { trip } = game.stages, { calendar } = game.competitions, who = c.mine[0]!, good = c.bouts.some((b) => b.winner === who), at = calendar.findIndex((o) => o.week >= c.offer.week);
  if (!trip?.road || trip.stage !== c.offer.road) return game;
  const done: RoadDone = { way: 'ride', good, who };
  return withTrip({ ...game, competitions: { ...game.competitions, calendar: [...calendar.slice(0, at), c.offer, ...calendar.slice(at)] } }, { road: { ...trip.road, done } });
}

const fill = (game: Game, says: string, { who, house, thing, family }: { who?: string | null | undefined; house?: HouseId | undefined; thing?: CargoId | undefined; family?: FamilyId | undefined }): string => {
  const text = says.split('{who}').join((who && knightIn(game.house, who)?.name) || 'Somebody').split('{house}').join(house ? houseName(game, house) : 'They').split('{thing}').join(thing ? thingName(thing) : 'nothing much').split('{family}').join(family ? FAMILIES[family].name : 'They');
  // A name like "the Fennimores" can start any sentence, not only the first.
  return text.replace(/(^|[.!?] )([a-z])/g, (_, before: string, letter: string) => before + letter.toUpperCase());
};
/** The river found nothing it liked. */
const dropLoss = ({ loses: _, ...rest }: Outcome): Outcome => rest;
/** What is in the way, as it is told. */
export function roadStory(game: Game): { title: string; pitch: string; /** Once something has been done about it: how it went, and what it did. */ told: string | null; did: Outcome | null } | null {
  const { trip } = game.stages, road = trip?.road;
  if (!road) return null;
  const { what, house, done } = road, of = { who: done?.who, house, thing: done?.lost };
  if (what === 'quiet') return { title: SAY.title.quiet, pitch: quietText(game.house.seed, trip.stage), told: null, did: null };
  if (isFight(what)) { const f = FIGHTS[what]; return { title: f.title, pitch: f.pitch, told: done ? fill(game, done.way === 'leave' ? f.leave.says : f.rode[done.good ? 'good' : 'bad'], of) : null, did: null }; }
  const { title, pitch } = TROUBLES[what], way = done && waysOut(what).find((w) => w.id === done.way), out = way && (done.good || !way.bad ? way.good : way.bad);
  return { title, pitch: fill(game, pitch, of), told: out ? fill(game, out.says, of) : null, did: out ? { ...withCare(done?.lost ? { ...out, loses: done.lost } : dropLoss(out), trip.cargo), says: '' } : null };
}

// ── At home ────────────────────────────────────────────────────────────────

/** What needs watching there this week, or null. Raiders are quite enough by themselves. */
export function concernThisWeek(game: Pick<Game, 'house' | 'families' | 'trouble'>): ConcernId | null {
  if (raidToday(game)) return null;
  const { seed, season, week } = game.house, id = concernFor(seed, season, week);
  // It takes two families to fall out.
  return id === 'hedge' && game.families.here.length < 2 ? 'fox' : id;
}
export interface Watch { concern: Concern; /** Whoever is best for it, of those who stay. */ who: HouseKnight | null; chance: number }
/** Who would see to it if these went, and their chances. */
export function mindedBy(game: Game, id: ConcernId, party: readonly string[] = []): Watch {
  const concern: Concern = CONCERNS[id], who = atHome(game.house).filter((k) => !party.includes(k.id)).sort((a, b) => b.stats[concern.takes] - a.stats[concern.takes])[0] ?? null;
  return { concern, who, chance: who ? chanceAt(who.stats[concern.takes]) : ROAD.chance.nobody };
}
/** Everybody is on the way home, and this is what they find. */
export function backHome(game: Game): Game {
  const { trip } = game.stages, home = trip?.home;
  if (!trip || !home || home.done) return game;
  const { concern, who, chance: odds } = mindedBy(game, home.concern), dice = branch(game.house.seed, `${trip.stage} at home${aWeekEarly(game) ? ' before' : ''}`), good = chance(dice, odds), out: HomeOutcome = good ? concern.good : concern.bad;
  const here = game.families.here.map((s) => s.id), family = out.family && here.length ? dice.pick(here) : undefined, text = homeStory(game, home.concern, { good, who: who?.id ?? null, ...(family ? { family } : {}) });
  let g: Game = withTrip(game, { home: { ...home, done: { good, who: who?.id ?? null, ...(family ? { family } : {}) } } });
  g = { ...g, house: out.crowns || out.renown ? change(g.house, { ...(out.crowns ? { crowns: out.crowns } : {}), ...(out.renown ? { renown: out.renown } : {}) }, text) : note(g.house, { what: 'news', text }) };
  if (out.sacks) g = { ...g, estate: { ...g.estate, store: Math.max(0, g.estate.store + out.sacks) } };
  return family && out.family ? putOnRecord(g, [{ what: good ? 'minded' : 'unminded', by: ours(g), to: ours(g, family), weight: WEIGHTS[good ? 'minded' : 'unminded'] }]) : g;
}
/** How it went, in words. */
export function homeStory(game: Game, id: ConcernId, done: { good: boolean; who: string | null; family?: FamilyId }): string {
  const c: Concern = CONCERNS[id];
  return done.good && !done.who ? SAY.home.itself(c.title) : fill(game, (done.good ? c.good : c.bad).says, done);
}
