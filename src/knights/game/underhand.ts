// src/knights/game/underhand.ts — doing something underhand the night before a stage, in the house game: what can be done and to whom, what
// comes of it, and what is done to you. The odds and the words are in src/knights/camp/underhand.ts. It is one of the things to do with an
// evening (camp.ts). Being caught is a fact in the long memory, and "watched this season" is only ever read from there.
import { type HouseId } from '../../art/knights';
import { comesOfTrick, enjoysIt, TRICK_IDS, TRICK_WORDS as SAY, trickOdds, UNDERHAND as T, type Came, type DoneToYou, type Odds, type Trick, type TrickId } from '../camp/underhand';
import { change, dayOf, note, seasonAt, turnOf, type HouseKnight } from '../house';
import { WEIGHTS, type Fact } from '../memory';
import { warm, houseName } from '../neighbours';
import { branch } from '../people/roll';
import { numbersOf, suitability, type Entrant, type Offer, type RivalHouse } from '../tourney';
import { ratedFor, whoComes } from './competitions';
import { inCamp } from './camp';
import { rivalsOf } from './houses';
import { ours, putOnRecord } from './memory';
import { kitFor, seasonTable, stageNow } from './tour';
import type { Game } from './systems';
import { houseThen } from './falls';

const thisSeason = ({ house, memory }: Pick<Game, 'house' | 'memory'>, what: Fact['what'], by: HouseId | null): boolean => memory.facts.some((f) => f.what === what && (by === null || f.by.house === by) && seasonAt({ ...dayOf(house), turn: f.turn }) === house.season);
/** You have been caught at something this season, so everybody is looking. */
export const watchedNow = (game: Pick<Game, 'house' | 'memory'>): boolean => thisSeason(game, 'caught', game.house.colours);

// ── What there is to do ────────────────────────────────────────────────────

/** The joust, and whatever is shot at with bows. Nobody can plan for a secret. */
const eventFor = (game: Game, what: TrickId): Offer | undefined => (what === 'rumour' ? undefined : stageNow(game)?.events.filter((o) => !o.stage?.secret && kitFor(o) === (what === 'girth' ? 'joust' : 'bows'))[0]);
const best = (offer: Offer, all: readonly Entrant[]): Entrant | undefined => [...all].sort((a, b) => suitability(numbersOf(offer), b) - suitability(numbersOf(offer), a))[0];

/** Two riders of a house who aren't speaking because of something you said. It is only so for as long as the fact is fresh. */
function rumours({ house, memory }: Pick<Game, 'house' | 'memory'>): string[] {
  return memory.facts.filter((f) => f.what === 'rumour' && f.by.house === house.colours && turnOf(house) - f.turn < T.rumour.weeks).flatMap((f) => f.to.people);
}
export interface Mark { house: HouseId; rider: { id: string; name: string }; other?: { id: string; name: string } }
/** Everybody this could be done to tonight, a house at a time. */
export function marksFor(game: Game, what: TrickId): Mark[] {
  const offer = eventFor(game, what), coming = offer ? whoComes(game, offer) : [], sore = rumours(game);
  return rivalsOf(game).flatMap(({ house, riders }): Mark[] => {
    if (what === 'rumour') { const [a, b] = [...riders].sort((x, y) => y.overall - x.overall); return a && b && !sore.includes(a.id) && !sore.includes(b.id) ? [{ house, rider: { id: a.id, name: a.name }, other: { id: b.id, name: b.name } }] : []; }
    const rider = offer && best(offer, coming.filter((e) => e.house === house));
    return rider ? [{ house, rider: { id: rider.id, name: rider.name } }] : [];
  });
}
export const tricksNow = (game: Game): TrickId[] => TRICK_IDS.filter((t) => marksFor(game, t).length > 0);
export const oddsFor = (game: Game, what: TrickId, k: HouseKnight): Odds => trickOdds(what, k.stats, watchedNow(game));
/** Exactly what it would do to this one. */
export const trickDoes = (what: TrickId, { rider, other }: Mark): string => SAY[what].does(rider.name, other?.name);

/** Do it. The game comes back with everybody who minds minding. */
export function doTrick(game: Game, what: TrickId, house: HouseId | undefined, who: string | undefined): { ok: true; game: Game; trick: Trick } | { ok: false; message: string } {
  const mark = marksFor(game, what).find((m) => m.house === house), k = inCamp(game).find((o) => o.id === who), stop = stageNow(game);
  if (!mark || !k || !stop) return { ok: false, message: mark ? SAY.who : SAY.no.trick };
  const came = comesOfTrick(branch(game.house.seed, `underhand ${stop.id} ${what}`).next(), oddsFor(game, what, k)), theirs = { house: mark.house, people: [mark.rider.id, ...(mark.other ? [mark.other.id] : [])] };
  const likes = enjoysIt(k), facts: Omit<Fact, 'turn'>[] = [{ what: 'askedLow', by: ours(game), to: ours(game, k.id), weight: likes ? 1 : WEIGHTS.askedLow, points: likes ? T.asked.enjoys : T.asked.minds }];
  let g = game;
  if (came === 'caught') {
    const { cost } = T;
    for (const { house: h } of g.neighbours.neighbours) g = { ...g, neighbours: warm(g.neighbours, h, h === mark.house ? cost.them : cost.others) };
    g = { ...g, house: change(note(g.house, { what: 'news', text: SAY.crier.yours(g.house.name, houseName(game, mark.house)) }), { renown: Math.max(-g.house.renown, cost.renown) }, SAY[what].label) };
    facts.push({ what: 'caught', by: ours(game, k.id), to: theirs, weight: WEIGHTS.caught });
  }
  // Nobody knows about the ones that work but you.
  if (came === 'works' && what === 'rumour') facts.push({ what: 'rumour', by: ours(game), to: theirs, weight: WEIGHTS.rumour, knows: [ours(game)] });
  return { ok: true, game: putOnRecord(g, facts), trick: { what, rider: mark.rider.id, ...(mark.other ? { other: mark.other.id } : {}), came } };
}

// ── What is done to you ────────────────────────────────────────────────────

/** Two houses try it on whoever is above them, once a season between them. Somebody up with the horses always catches one at a girth. */
export function inTheNight(game: Game, horses: boolean): { game: Game; toYou?: DoneToYou } {
  const stop = stageNow(game), table = seasonTable(game), at = (house: HouseId): number => table.findIndex((r) => r.house === house), { theirs } = T;
  if (!stop || !table.some((r) => r.points > 0) || thisSeason(game, 'tricked', null)) return { game };
  const dice = branch(game.house.seed, `in the night ${stop.id}`), who = rivalsOf(game).filter((h) => theirs.styles.includes(h.style) && at(game.house.colours) < at(h.house) && dice.next() < theirs.chance)[0];
  if (!who) return { game };
  const ways = theirs.tricks.filter((t) => eventFor(game, t)), what = ways.length ? dice.pick(ways) : null, offer = what && eventFor(game, what), k = offer && [...inCamp(game)].sort((a, b) => ratedFor(game, offer, b) - ratedFor(game, offer, a))[0];
  if (!what || !k) return { game };
  const rolled: Came = comesOfTrick(dice.next(), T.tricks[what]), came: Came = what === 'girth' && horses ? 'caught' : rolled;
  if (came === 'nothing') return { game };
  const them = { house: who.house, people: [] }, seen = came === 'caught';
  const told = seen ? { ...game, house: note(game.house, { what: 'news', text: SAY.crier.theirs(houseName(game, who.house), game.house.name) }) } : game;
  return { toYou: { what, rider: k.id, came, by: who.house }, game: putOnRecord(told, [{ what: 'tricked', by: them, to: ours(game, k.id), weight: WEIGHTS.tricked, ...(seen ? {} : { knows: [them] }) }]) };
}
export interface NightNews { good: boolean; text: string }
/** What you find in the morning, before anybody has entered anything. */
export function nightNews(game: Game): NightNews | null {
  const e = game.stages.trip?.evening, t = e?.toYou;
  if (!t || t.came === 'nothing' || (t.what !== 'girth' && t.what !== 'bows')) return null;
  const k = game.house.knights.find((o) => o.id === t.rider), text = SAY.toYou[t.what][t.came].split('{rider}').join(k?.name ?? 'Somebody').split('{house}').join(houseName(game, t.by));
  return { good: t.came === 'caught', text: [text, t.came === 'works' ? SAY.toYou.nobody : t.what === 'girth' && e?.did === 'horses' ? SAY.toYou.horses : ''].filter(Boolean).join(' ') };
}

// ── What it does on the day ────────────────────────────────────────────────

const worked = (t: Trick | undefined, what: TrickId): string[] => (t?.what === what && t.came === 'works' ? [t.rider] : []);
const tonight = ({ stages: { trip } }: Pick<Game, 'stages'>, offer: Offer, what: TrickId): string[] => (trip?.evening && offer.stage?.id === trip.stage ? [...worked(trip.evening.trick, what), ...worked(trip.evening.toYou, what)] : []);
/** Whoever sits on a loose girth at this event. It goes on the competition. */
export const looseAt = (game: Pick<Game, 'stages'>, offer: Offer): string[] => tonight(game, offer, 'girth');
/** Whoever shoots with the wrong bow at this one, and by how much. */
export const wrongBow = (game: Pick<Game, 'stages'>, offer: Offer, id: string): number => (kitFor(offer) === 'bows' && tonight(game, offer, 'bows').includes(id) ? T.bows : 0);

const SIDES: readonly string[] = ['melee', 'castle', 'pairs'];
/** Rival houses at this event, with whatever was done to them in the dark. */
export function afterDark(game: Game, offer: Offer, houses: readonly RivalHouse[]): RivalHouse[] {
  const sore = SIDES.includes(numbersOf(offer).sport ?? 'joust') ? rumours(game) : [], less = (n: number, by: number): number => Math.max(1, n - by);
  return houses.map((h) => (h.riders.some((r) => sore.includes(r.id) || wrongBow(game, offer, r.id)) ? { ...h, riders: h.riders.map((r) => {
    const bow = wrongBow(game, offer, r.id), by = sore.includes(r.id) ? T.rumour.worse : 0, { stats: s } = r;
    return bow || by ? { ...r, stats: by ? { strength: less(s.strength, by), speed: less(s.speed, by), defense: less(s.defense, by), melee: less(s.melee, by), archery: less(s.archery, by), piety: less(s.piety, by) } : { ...s, archery: less(s.archery, bow) } } : r;
  }) } : h));
}

/** Being caught, yours or theirs, for the Crier's column about the week just gone. */
export const scandals = (game: Pick<Game, 'house' | 'memory' | 'falls' | 'neighbours'>, turn: number): string[] => game.memory.facts.filter((f) => f.turn === turn && ((f.what === 'caught' && f.by.house === game.house.colours) || (f.what === 'tricked' && !f.knows)))
  .map((f) => (f.what === 'caught' ? SAY.crier.yours(game.house.name, houseThen(game, f.to.house, f.turn)) : SAY.crier.theirs(houseThen(game, f.by.house, f.turn), game.house.name)));
