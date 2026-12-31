// src/knights/game/below.ts — somebody left under Barrow Hill: who can be, for how long, who can go back for them, and what becomes of a
// house that doesn't. It is the only way anybody of yours can die, and only ever because the player said so and then nobody went.
//
// They are still in `house.knights`, busy, and still paid. `delve.below` is the truth of it: everything else is put right from that.
import type { Figure } from '../../art/knights/roster';
import { feelingBetween, forget, wentDownFor } from '../bonds';
import { REMEMBERED, BOOKS, couldLeave, DELVE_HOUSE_TUNING as T, WHY_NOT, type Left, type Trip } from '../delve';
import { FAMILIES } from '../families';
import { atHome, bonded, change, dayOf, hurt, knightIn, note, remember, seasonAt, turnOf, weekAt, weeksIn, type HouseKnight, type HouseState } from '../house';
import { WEIGHTS } from '../memory';
import { diceFor } from '../quests/dice';
import { ours, putOnRecord } from './memory';
import { grewUpAs, lose, soulId } from './souls';
import type { Game } from './systems';
import { tourOf } from './tour';

/** Whoever is down there now. */
export interface Below extends Left {
  since: number;
  /** The turn they can be fetched in. It is that week or never, and it never moves. */
  until: number;
  /** How many times somebody has been back for them. */
  tries: number;
}
/** Somebody who wasn't fetched. Everything the house keeps of them is here, because they are gone from everywhere else. */
export interface Grave {
  id: string; name: string; title: string; byname?: string; figure: Figure; turn: number; seasons: number;
  /** The best thing they won, if they won anything. */
  best?: string;
  /** Who they were, in a line. */
  line: string;
  /** Somebody went back, and couldn't get to them. */
  tried?: true;
  /** The player has read it. */
  seen?: true;
}

// ── Leaving ────────────────────────────────────────────────────────────────

/** The first week after this one, this season, with no stage and nothing on the calendar, as a turn. Null if there isn't one. */
export function nextHomeTurn(game: Pick<Game, 'house' | 'competitions'>): number | null {
  const { house, competitions } = game, stops = tourOf(game);
  for (let week = house.week + 1; week <= weeksIn(house); week++) if (!stops.some((s) => s.week === week) && !competitions.calendar.some((o) => o.week === week)) return turnOf(house) + week - house.week;
  return null;
}
/**
 * Whoever could be left behind from here, and until when, or null. Never somebody under 18, never from a house too small to send three
 * back, and never when the season would end first: nobody is down there across the end of one.
 */
export function mayLeave(game: Game, t: Trip): { id: string; name: string; until: number; /** It is the last week at home before the Grand Tourney, so they miss it. */ last: boolean } | null {
  const d = couldLeave(t), k = d && knightIn(game.house, d.who.id), until = nextHomeTurn(game);
  if (!k || until === null || game.delve.below || game.house.knights.length < T.below.fewest || (k.age !== undefined && k.age < T.below.age)) return null;
  const later = { ...game.house, week: weekAt({ ...dayOf(game.house), turn: until }) };
  return { id: k.id, name: k.name, until, last: nextHomeTurn({ ...game, house: later }) === null };
}
/** Where they are, for every list there is. They stay busy until this file has dealt with them, whatever week it is. */
const kept = (h: HouseState, { who: { id }, until }: Below): HouseState => ({ ...h, busy: { ...h.busy, [id]: { kind: 'below', id: 'delve', title: BOOKS.errand, freeFrom: until + 2 } } });
const without = <V>(from: Readonly<Record<string, V>>, id: string): Record<string, V> => Object.fromEntries(Object.entries(from).filter(([k]) => k !== id));
/** What of the house's they have on. The old sword and coat are nobody's. */
export const gearOn = ({ weapon, armour }: Left['who']): string[] => [weapon, armour].flatMap((p) => ('id' in p && typeof p.id === 'string' ? [p.id] : []));
const idsOn = ({ who }: Left): string[] => gearOn(who);

/** They have been left. From here it is a date. */
export function leftThere(game: Game, left: Left, until: number): Game {
  const below: Below = { ...left, since: turnOf(game.house), until, tries: 0 }, on = idsOn(left), { who: { id, name } } = left, week = weekAt({ ...dayOf(game.house), turn: until });
  const house = note(kept(game.house, below), { what: 'leftBelow', knightId: id, text: BOOKS.left(name, week), told: { name } });
  const armoury = { ...game.armoury, things: game.armoury.things.map((t) => (on.includes(t.id) ? { ...t, away: { why: 'below' as const, until: until + 2 } } : t)) };
  const next: Game = { ...game, house, armoury, delve: { ...game.delve, below } };
  return putOnRecord(next, [{ what: 'leftBelow', by: ours(next), to: ours(next, id), weight: WEIGHTS.leftBelow }]);
}

// ── Going back ─────────────────────────────────────────────────────────────

/** The week they can be fetched in, this season. */
export const fetchWeek = (game: Pick<Game, 'house'>, { until }: Below): number => weekAt({ ...dayOf(game.house), turn: until });
/** Whether this is the week. It never asks what is on the calendar: that can move, and the way must be open when it was said it would be. */
export const fetchNow = ({ delve: { below }, house }: Pick<Game, 'delve' | 'house'>): boolean => !!below && turnOf(house) >= below.until;
/** Why nobody can go back for them today, or null. */
export function whyNotFetch(game: Game): string | null {
  const { below, trip } = game.delve;
  if (!below) return WHY_NOT.early;
  if (trip) return WHY_NOT.under;
  if (!fetchNow(game)) return WHY_NOT.blocked(fetchWeek(game, below));
  if (game.competitions.running) return WHY_NOT.running;
  return atHome(game.house).length ? null : WHY_NOT.alone;
}
/** Everybody else in the house is in bed, so if the week ended now the skeletons would bring them up. */
export const nobodyStands = ({ house, delve: { below } }: Pick<Game, 'house' | 'delve'>): boolean => house.knights.every((k) => k.id === below?.who.id || (house.hurt[k.id] ?? 0) > turnOf(house));

/** They are out, one way or another: free again, or as free as anybody in bed is. */
function out(game: Game, below: Below): Game {
  const { id } = below.who, on = idsOn(below);
  // A promise that ran out while they were down there has two weeks to be kept, once they are home to see it.
  const soon = turnOf(game.house) + 2, knights = game.house.knights.map((k) => (k.id === id && k.promise && k.promise.id !== 'grand' && k.promise.until < soon ? { ...k, promise: { ...k.promise, until: soon } } : k));
  return { ...game, house: { ...game.house, knights, busy: without(game.house.busy, id) }, delve: { ...game.delve, below: null }, armoury: { ...game.armoury, things: game.armoury.things.map((t) => { if (!on.includes(t.id) || t.away?.why !== 'below') return t; const { away: _, ...here } = t; return here; }) } };
}
/** Somebody went and got them. `led` is whoever went in front at the last. */
export function fetched(game: Game, below: Below, led: string): Game {
  const { id, name } = below.who, g = out(game, below), turn = turnOf(g.house);
  if (!knightIn(g.house, id)) return g;
  let house = note(remember(g.house, id, ['fetched']), { what: 'fetched', knightId: id, text: BOOKS.fetched(name), told: { name } });
  house = hurt(house, id, T.fetch.hurt, BOOKS.hurt);
  house = bonded(house, wentDownFor(house.knights, led, id, turn, diceFor(house.seed, turn, 'fetched')));
  return putOnRecord({ ...g, house }, [{ what: 'fetched', by: ours(g, led), to: ours(g, id), weight: WEIGHTS.fetched }]);
}

/**
 * Everybody else is in bed as the week ends, so the skeletons bring them up. It is asked before anybody mends, because that is when the
 * player was told so: somebody who would be on their feet by the morning can't have gone.
 */
export function broughtUp(game: Game): Game {
  const { below } = game.delve;
  if (!below || !fetchNow(game) || !knightIn(game.house, below.who.id) || !nobodyStands(game)) return game;
  // It tried everything it had, so it doesn't lose somebody for being small. What they had on stays where it is.
  const g = out(game, below), on = idsOn(below), { id, name } = below.who;
  const house = hurt(note(g.house, { what: 'fetched', knightId: id, text: BOOKS.broughtUp(name), told: { name, how: 'broughtUp' } }), id, T.fetch.broughtUp, BOOKS.hurt);
  return { ...g, house, armoury: { ...g.armoury, things: g.armoury.things.filter((t) => !on.includes(t.id)) } };
}
/** What the end of the week does to whoever is still there, once it is the week. Never from a roll. */
export function lastOrders(start: Game): Game {
  const game = broughtUp(start), { below } = game.delve;
  if (!below || !fetchNow(game)) return game;
  return knightIn(game.house, below.who.id) ? lostBelow(game, below) : out(game, below);
}

// ── If nobody goes ─────────────────────────────────────────────────────────

/** The best thing they did, in a few words, or nothing. */
function bestOf({ deeds = {}, record: { won } }: HouseKnight): string | undefined {
  const cups = (['won:grand', 'won:quarterday', 'won:lists'] as const).find((d) => deeds[d]);
  return cups ? REMEMBERED.won[cups] : won ? REMEMBERED.jousts(won) : undefined;
}
/** How they are remembered. */
export function graveOf({ house }: Pick<Game, 'house'>, k: HouseKnight): Grave {
  const { id, name, title, byname, look, mount, traits } = k, best = bestOf(k), line = traits.flatMap((t) => REMEMBERED.traits[t] ?? [])[0] ?? REMEMBERED.anybody;
  return { id, name, title, ...(byname ? { byname } : {}), figure: { look, mount, traits }, turn: turnOf(house), seasons: house.season - seasonAt({ ...dayOf(house), turn: k.joined }) + 1, ...(best ? { best } : {}), line };
}
/**
 * Nobody went. They leave the house here and nowhere else: never by `letGo` or `sendAway`, which would have them looking for another one.
 * Everybody who is left feels it, whoever they were closest to most.
 */
export function lostBelow(game: Game, below: Below): Game {
  const { id } = below.who, k = knightIn(game.house, id)!, on = idsOn(below), turn = turnOf(game.house), g = out(game, below), born = grewUpAs(id);
  const knights = forget(g.house.knights.filter((o) => o !== knightIn(g.house, id)), id);
  let house: HouseState = { ...g.house, knights, hurt: without(g.house.hurt, id) };
  house = change(house, { renown: T.below.renown }, BOOKS.lost(k.name), 'lostBelow', { knightId: id, told: { name: k.name, house: house.name } });
  const jousters = without(g.stages.jousters ?? {}, id);
  const gone: Game = { ...g, house, stages: { ...g.stages, ...(g.stages.jousters ? { jousters } : {}) }, armoury: { ...g.armoury, things: g.armoury.things.filter((t) => !on.includes(t.id)), wearing: without(g.armoury.wearing, id) }, delve: { ...g.delve, graves: [...(g.delve.graves ?? []), { ...graveOf(game, k), ...(below.tries ? { tried: true as const } : {}) }] } };
  const close = knights.filter((o) => { const was = knightIn(game.house, o.id); return was && feelingBetween(was, k) === 'friends'; }).map((o) => o.id), rest = knights.filter((o) => !close.includes(o.id)).map((o) => o.id);
  const facts = ([[close, T.below.friends], [rest, T.below.others]] as const).flatMap(([who, points]) => (who.length ? [{ what: 'lostBelow' as const, by: ours(gone), to: ours(gone, ...who), other: ours(game, id), weight: WEIGHTS.lostBelow, points }] : []));
  const told = putOnRecord(gone, facts, game, { died: true });
  return born ? lose(told, soulId(born.family, FAMILIES[born.family].souls.indexOf(born.soul)), turn, true) : told;
}
/** Everybody who didn't come back up, by name, so that nobody new is ever called the same. */
export const remembered = ({ delve: { graves = [] } }: Pick<Game, 'delve'>): readonly Grave[] => graves;
/** One the player hasn't read yet. */
export const unread = (game: Pick<Game, 'delve'>): Grave | null => remembered(game).find((g) => !g.seen) ?? null;
export const haveRead = (game: Game, id: string): Game => ({ ...game, delve: { ...game.delve, graves: remembered(game).map((g) => (g.id === id ? { ...g, seen: true as const } : g)) } });

/** Whatever else has happened to the save, whoever is down there is in the house and busy, or nobody is down there. */
export function putRight(game: Game): Game {
  const { below } = game.delve;
  if (!below) return game;
  if (!knightIn(game.house, below.who.id)) return out(game, below);
  const at = game.house.busy[below.who.id];
  return at?.kind === 'below' && at.freeFrom >= below.until + 2 ? game : { ...game, house: kept(game.house, below) };
}
