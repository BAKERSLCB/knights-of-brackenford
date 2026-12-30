// src/knights/tourney/races.ts — a day of chariots as part of a competition: who is in which heat, the final, and where everybody came.
// The races themselves are in src/knights/chariots/. Here each one is put away small, and the next is worked out from what was kept.
import type { HouseId } from '../../art/knights/palette';
import { drawHeats, finalists, raceSeed, standings, type Cart, type Entrant as Crew, type Race, type Ran } from '../chariots';
import { numbersOf } from './offer';
import type { FieldResult, RaceDay } from './sports';
import type { Competition, Entrant, RaceDone, RaceHit, RanCart, Standing } from './types';

const LABELS = ['First heat', 'Second heat', 'Final'] as const;
export interface NextRace { label: string; seed: number; /** On the grid, in order. */ houses: readonly HouseId[]; yours: boolean; final: boolean }

const housesIn = (c: Competition): HouseId[] => [...new Set(c.entrants.map((e) => e.house))];
/** Your house, if any of yours are in this. */
const mineIn = (c: Competition): HouseId | null => c.entrants.find((e) => c.mine.includes(e.id))?.house ?? null;
/** Whoever is in a house's chariot: the driver, and the knight behind. */
export const crewIn = (c: Pick<Competition, 'entrants'>, house: string): readonly [Entrant, Entrant] => c.entrants.filter((e) => e.house === house) as unknown as readonly [Entrant, Entrant];

/** One house's chariot, as the race wants it. */
function crewFor(c: Competition, house: HouseId): Crew {
  const [driver, behind] = crewIn(c, house), { build, bond } = driver.chariot!;
  return { id: house, driver, behind, build, ...(bond ? { bond } : {}) };
}
/** A race that was kept, with everybody back in their carts. */
export function ranAgain(c: Competition, r: RaceDone): Ran {
  return { places: r.places, carts: r.carts.map(({ house, orders, ...cart }): Cart => { const who = crewFor(c, house); return { ...cart, who: { ...who, build: { ...who.build, orders } } }; }) };
}
/** A house's chariot as it ended the last race it was in, heat or final. Null if it wasn't there. */
export function lastCart(c: Competition, house: HouseId): Cart | null {
  const last = [...(c.races ?? [])].reverse().find((r) => r.carts.some((x) => x.house === house));
  return last ? ranAgain(c, last).carts.find((x) => x.who.id === house)! : null;
}
/** What there is to keep of a race. */
export const ranFrom = (label: string, { carts, places, beats }: Race): RaceDone => {
  const hits = beats.flatMap((b) => b.moments.flatMap(({ who, what, on }): RaceHit[] => (what === 'thrown' ? [{ what, on: on!, by: who }] : what === 'wrecked' ? [{ what, on: who, ...(on === undefined ? {} : { by: on }) }] : [])));
  return { label, places: places!, ...(hits.length ? { hits } : {}), carts: carts.map(({ who, ...cart }): RanCart => ({ ...cart, house: who.id as HouseId, orders: who.build.orders })) };
};

const heatsOf = (c: Competition): readonly [Ran, Ran] => (c.races ?? []).slice(0, 2).map((r) => ranAgain(c, r)) as unknown as readonly [Ran, Ran];
/** Whose smith is here to put a cart back together. Everybody's but yours, if yours is at home. */
function smiths(c: Competition): ReadonlySet<string> { const mine = mineIn(c), without = c.camp && !c.camp.includes('smith'); return new Set(housesIn(c).filter((h) => !(without && h === mine))); }

/** Everybody in the next race, as they will start it. */
function gridNow(c: Competition): Crew[] {
  const n = c.races?.length ?? 0;
  if (n > 2) return [];
  return n === 2 ? finalists({ heats: heatsOf(c), smiths: smiths(c) }) : drawHeats(c.offer.seed, housesIn(c))[n]!.map((h) => crewFor(c, h as HouseId));
}
/** The next race, or null once they are all over, and in anything that isn't chariots. A final nobody has a cart for doesn't happen. */
export function nextRace(c: Competition): NextRace | null {
  if (!numbersOf(c.offer).races) return null;
  const n = c.races?.length ?? 0, houses = gridNow(c).map((e) => e.id as HouseId), mine = mineIn(c);
  return houses.length ? { label: LABELS[n]!, seed: raceSeed(c.offer.seed, n === 2 ? 'final' : (n as 0 | 1)), houses, yours: mine !== null && houses.includes(mine), final: n === 2 } : null;
}
/** What the sport needs to run the next one. */
export const lineUp = (c: Competition): Pick<RaceDay, 'crews' | 'final' | 'me'> => { const next = nextRace(c)!; return { crews: gridNow(c), final: next.final, me: next.yours ? mineIn(c) : null }; };

/** Best house first. Both of a crew come where their cart came. */
export function racePlaces(c: Competition): Standing[] {
  const last = c.races?.[2];
  return standings(heatsOf(c), last ? ranAgain(c, last) : null).flatMap((house, i) => crewIn(c, house).map(({ id }) => ({ id, place: i + 1 })));
}
/** One of a day's worst moments, with the people in it. */
export interface Blow {
  what: RaceHit['what'];
  /** Which race of the day, from 0. */
  race: number;
  /** Whoever was in the cart: the knight behind if they were knocked out of it, or everybody still aboard a wreck. */
  on: { house: HouseId; people: readonly Entrant[] };
  /** Who gets the blame: whoever was swinging, or the driver of the cart that did it. Null if it was the wall, or their own fault. */
  by: { house: HouseId; who: Entrant } | null;
}
/** Everybody knocked out of a cart, and every wreck, in the order they happened. */
export const blowsIn = (c: Competition): Blow[] => (c.races ?? []).flatMap(({ carts, hits = [] }, race) => hits.map(({ what, on, by }): Blow => {
  const hit = carts[on]!, [driver, behind] = crewIn(c, hit.house), did = by === undefined ? null : carts[by]!.house;
  return { what, race, on: { house: hit.house, people: what === 'thrown' ? [behind] : hit.alone ? [driver] : [driver, behind] }, by: did && { house: did, who: crewIn(c, did)[what === 'thrown' ? 1 : 0] } };
}));
/** The whole day as one, for whoever learns from it. */
export function raceTold(c: Competition): FieldResult {
  const mine = mineIn(c), raced = (c.races ?? []).filter((r) => r.carts.some((x) => x.house === mine)).length;
  return { places: racePlaces(c), did: Object.fromEntries(c.mine.map((id) => [id, { turns: raced * TURNS_EACH, mishaps: 0 }])), hurt: 0 };
}
/** A race teaches about as much as this many rounds of an odd contest. */
const TURNS_EACH = 3;
