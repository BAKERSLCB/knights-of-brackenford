// One trip, one resolution. Reading the clues never advances the dice, week or cost.
import { makeRng } from '../../../utils/rng';
import { help, type Place } from './field';
import { TRAIL_WORDS as SAY } from './trailWords';
import { YARD } from './tuning';
import type { Animal, Gear, Rider, Yard } from './types';
import { advance, find, nameProblem, nextName, rooms, skill, unavailable } from './yard';

const T = YARD.trail;
export type Approach = 'watch' | 'close' | 'retreat';
export type Site = 0 | 1;
export interface Plan {
  week: number; place: Place; rider: Rider; mount: string; companion?: string; gear: Gear;
}
export const quarry = (place: Place) => place === 'wood' ? 'hound' : 'falcon';
export const outfit = (place: Place): Gear => place === 'wood' ? 'bait' : 'net';
export const local = (place: Place): Rider => place === 'wood' ? 'torra' : 'cael';
export const hurt = (y: Yard, rider: Rider) => y.wellIn[rider] > y.week;
export const price = (y: Yard, gear: Gear): number => y.provisions[gear] ? 0 : T.cost[gear];
export function mounts(y: Yard): Animal[] {
  return y.animals.filter((a) => a.species === 'horse' && (a.borrowed || !unavailable(y, a)));
}
export function companions(y: Yard): Animal[] {
  return y.animals.filter((a) => a.species !== 'horse' && !unavailable(y, a));
}
export function defaultPlan(y: Yard, place: Place, companion?: string): Plan {
  const rider = ([local(place), 'torra', 'cael'] as const).find((r) => !hurt(y, r)) ?? local(place);
  const group = companions(y);
  const partner = group.find((a) => a.id === companion) ?? group.find((a) => a.species === quarry(place));
  const mount = mounts(y).sort((a, b) => rideBonus(b, place) - rideBonus(a, place))[0]!;
  return {
    week: y.week, place, rider, mount: mount.id, gear: outfit(place), ...(partner ? { companion: partner.id } : {}),
  };
}
export function stopTrip(y: Yard, p: Plan): string | null {
  if (p.week !== y.week || y.pending) return SAY.past;
  if (rooms(y, quarry(p.place)).free < 1) return SAY.room;
  if (hurt(y, p.rider)) return SAY.rest(y.wellIn[p.rider]);
  if (!mounts(y).some((a) => a.id === p.mount)) return SAY.mount;
  if (p.companion !== undefined && !companions(y).some((a) => a.id === p.companion)) return SAY.pet;
  return y.crowns < price(y, p.gear) ? SAY.poor : null;
}
export function rideBonus(a: Animal, place: Place): number { return skill(a, place === 'wood' ? 1 : 0); }
export function tracks(y: Yard, place: Place) {
  const rng = makeRng(y.seed ^ (place === 'wood' ? 0x4b03c : 0x58713) ^ Math.imul(y.trips, 0x35349));
  const roll = rng.int(1, 100);
  const site: Site = rng.pick([0, 1]);
  return { roll, site };
}

export function prospect(y: Yard, p: Plan, approach: Approach, site: Site) {
  const T = YARD.trail.score, a = find(y, p.companion ?? ''), horse = find(y, p.mount)!;
  const right = site === tracks(y, p.place).site;
  const gain = help(a, p.place, p.gear);
  const base = T.base + (p.rider === local(p.place) ? T.knight : 0) + rideBonus(horse, p.place)
    + (p.gear === outfit(p.place) ? T.kit : 0) + (approach === 'close' ? T.close : 0)
    + (right ? T.right : T.wrong);
  const chance = Math.min(T.max, base + gain);
  return { chance, right, extra: chance - Math.min(T.max, base) };
}

function rescue(y: Yard, place: Place): Animal {
  const rng = makeRng(y.seed ^ 0x31ca ^ Math.imul(y.trips, 0xf27a));
  const species = quarry(place), hound = species === 'hound';
  return {
    id: 'trail-' + y.trips, name: nextName(y, species), species, born: 0, restsUntil: 0,
    coat: hound ? 'chestnut' : 'black', habit: hound ? rng.pick(['ducks', 'boots']) : rng.pick(['bells', 'shiny']),
    gifts: [rng.int(2, 5), rng.int(2, 5)], worth: T.rescued[species],
  };
}

export interface Result {
  ending: 'escaped' | 'found' | 'retreated'; fee: number; hurt: boolean;
  chance: number; extra: number; right: boolean;
}
export function resolveTrip(y: Yard, p: Plan, approach: Approach, site: Site): { yard: Yard; result: Result } | null {
  if (stopTrip(y, p)) return null;
  const forecast = prospect(y, p, approach, site), fee = price(y, p.gear);
  const found = approach !== 'retreat' && tracks(y, p.place).roll <= forecast.chance;
  const injured = approach === 'close' && !found;
  const home = advance(y, T.weeks);
  const yard: Yard = {
    ...home, crowns: y.crowns - fee, trips: y.trips + 1,
    provisions: fee ? y.provisions : { ...y.provisions, [p.gear]: y.provisions[p.gear] - 1 },
    wellIn: injured ? { ...y.wellIn, [p.rider]: home.week + T.hurt } : y.wellIn,
    ...(found ? { pending: rescue(y, p.place) } : {}),
  };
  const ending = found ? 'found' : approach === 'retreat' ? 'retreated' : 'escaped';
  return { yard, result: { ...forecast, ending, fee, hurt: injured } };
}

/** A blank name is a mistake. Only an explicit release lets the animal go. */
export function settle(y: Yard, id: string, name: string | null): Yard {
  const { pending, ...home } = y;
  if (!pending || pending.id !== id) return y;
  if (name === null) return home;
  if (!rooms(y, pending.species).free || nameProblem(y, name)) return y;
  return { ...home, animals: [...y.animals, { ...pending, name: name.trim() }] };
}
