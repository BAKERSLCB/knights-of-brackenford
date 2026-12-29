// src/knights/chariots/meeting.ts — a day of it: eight chariots, two heats of four, and a final for the first two from each.
import { branch } from '../people/roll';
import { runRace } from './race';
import { CHARIOT_TUNING as T } from './tuning';
import { GRID, type Cart, type Entrant, type Ground, type Orders, type Race } from './types';

export const FIELD = GRID * 2;
export type Heat = 0 | 1;

/** Who is in which heat, as places in the list given. The same seed always draws the same. */
export function drawHeats(seed: number, entered: readonly string[]): readonly [readonly string[], readonly string[]] {
  if (entered.length !== FIELD) throw new Error(`Chariots need ${FIELD} houses`);
  const all = branch(seed, 'heats').shuffle(entered);
  return [all.slice(0, GRID), all.slice(GRID)];
}
/** Each race has its own seed, so the heat you aren't in is the same whatever you do in yours. */
export const raceSeed = (seed: number, race: Heat | 'final'): number => Math.floor(branch(seed, `race ${race}`).next() * 2 ** 31);

/** What a heat leaves for the final, or null if it is firewood. */
export function patched(c: Cart, smith = false): Entrant['worn'] | null {
  if (c.out !== null) return null;
  const by = smith ? T.patch.smith : T.patch.cart;
  return { hull: c.hull + (c.full - c.hull) * by, horse: c.horse + (startOf(c) - c.horse) * T.patch.horses };
}
/** What its horses came with, which is all a rest can give them back. */
const startOf = ({ who }: Cart): number => 100 - who.build.horses.filter((h) => h.tired).length * T.tired;

/** As much of a race as the rest of the day has to know. */
export type Ran = Pick<Race, 'carts' | 'places'>;

/** The first two of a heat, in order. */
export const through = (heat: Ran): readonly Cart[] => (heat.places ?? []).slice(0, 2).map((i) => heat.carts[i]!);

export interface FinalSetup {
  seed: number;
  ground?: Ground;
  heats: readonly [Ran, Ran];
  /** Whose smith came with the wagon. */
  smiths?: ReadonlySet<string>;
  /** Anybody who changed their orders after the heat. Nothing else can be changed. */
  orders?: Readonly<Record<string, Orders>>;
}
/** Who lines up for the final. Somebody can qualify and have nothing left to race in. */
export function finalists({ heats, smiths, orders = {} }: Omit<FinalSetup, 'seed' | 'ground'>): Entrant[] {
  return heats.flatMap(through).flatMap((c) => {
    const worn = patched(c, smiths?.has(c.who.id)), told = orders[c.who.id];
    return worn ? [{ ...c.who, worn, ...(told ? { build: { ...c.who.build, orders: told } } : {}) }] : [];
  });
}
/** Null if nobody who qualified has anything left to race in. */
export function runFinal(setup: FinalSetup): Race | null {
  const entrants = finalists(setup);
  return entrants.length ? runRace({ seed: raceSeed(setup.seed, 'final'), entrants, final: true, ...(setup.ground ? { ground: setup.ground } : {}) }) : null;
}

/** Best first by how far they got: still going, then whoever lasted longest, then whoever was furthest on. */
const further = (a: Cart, b: Cart): number => (b.out ?? 99) - (a.out ?? 99) || b.pos - a.pos;
/** All eight, best first. The final first, then anybody who qualified and couldn't start, then both thirds and both fourths. */
export function standings(heats: readonly [Ran, Ran], final: Ran | null): string[] {
  const raced = final ? final.places!.map((i) => final.carts[i]!.who.id) : [];
  const missed = heats.flatMap(through).filter((c) => !raced.includes(c.who.id)).sort(further);
  const at = (place: number): Cart[] => heats.map((h) => h.carts[h.places![place]!]!).sort(further);
  return [...raced, ...[...missed, ...at(2), ...at(3)].map((c) => c.who.id)];
}

export interface Meeting { heats: readonly [Race, Race]; final: Race | null; /** All eight houses, best first. */ places: readonly string[] }
/** The whole day at once, for bots and for a stage you stayed away from. */
export function runMeeting({ seed, entrants, ground, smiths, orders }: { seed: number; entrants: readonly Entrant[] } & Pick<FinalSetup, 'ground' | 'smiths' | 'orders'>): Meeting {
  const by = new Map(entrants.map((e) => [e.id, e])), on = ground ? { ground } : {};
  const heats = drawHeats(seed, entrants.map((e) => e.id)).map((ids, i) => runRace({ seed: raceSeed(seed, i as Heat), entrants: ids.map((id) => by.get(id)!), ...on })) as [Race, Race];
  const final = runFinal({ seed, heats, ...on, ...(smiths ? { smiths } : {}), ...(orders ? { orders } : {}) });
  return { heats, final, places: standings(heats, final) };
}
