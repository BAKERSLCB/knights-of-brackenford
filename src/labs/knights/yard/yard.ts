// The stud book in the lab. All changes take the last book and return the next one.
// Invalid or repeated orders leave the same book in hand.
import { KNIGHTS } from '../../../art/knights/roster';
import { makeRng } from '../../../utils/rng';
import { YARD as T } from './tuning';
import type { Animal, Lesson, Pair, Species, Yard } from './types';
import { FAMILY, WHY } from './words';

export function startYard(seed: number = T.seed): Yard {
  const horse = { species: 'horse', born: 0, restsUntil: 0 } as const;
  const hound = { species: 'hound', born: 0, restsUntil: 0 } as const;
  const falcon = { species: 'falcon', born: 0, restsUntil: 0 } as const;
  return { seed, trips: 0, wellIn: { torra: 0, cael: 0 }, provisions: { bait: 0, net: 0 }, pens: T.pens, week: 1, crowns: T.crowns, stalls: T.stalls, animals: [
    { ...horse, id: 'bramble', name: KNIGHTS.torra.mount.name!, coat: KNIGHTS.torra.mount.coat, habit: 'gates', gifts: [4, 2], worth: 85 },
    { ...horse, id: 'pudding', name: KNIGHTS.cael.mount.name!, coat: KNIGHTS.cael.mount.coat, habit: 'puddles', gifts: [2, 5], worth: 75 },
    { ...horse, id: 'willow', name: 'Willow', coat: 'white', habit: 'hats', gifts: [5, 3], worth: 100 },
    { ...horse, id: 'loan', name: 'Old Boots', coat: 'roan', habit: 'sighs', gifts: [2, 2], worth: 0, borrowed: true },
    { ...hound, id: 'biscuit', name: 'Biscuit', coat: 'dun', habit: 'ducks', gifts: [5, 2], worth: 36 },
    { ...hound, id: 'pipkin', name: 'Pipkin', coat: 'bay', habit: 'boots', gifts: [2, 5], worth: 31 },
    { ...falcon, id: 'dart', name: 'Dart', coat: 'grey', habit: 'bells', gifts: [5, 3], worth: 38 },
    { ...falcon, id: 'silk', name: 'Silk', coat: 'chestnut', habit: 'shiny', gifts: [3, 4], worth: 42 },
  ] };
}

export const advance = (y: Yard, weeks = 1): Yard => y.pending ? y : { ...y, week: y.week + weeks };
export const find = (y: Yard, id: string): Animal | undefined => y.animals.find((a) => a.id === id);
export const owned = (a: Animal): boolean => !a.borrowed && !a.sale;
export function rooms(y: Yard, species: Species) {
  const stable = species === 'horse', limit = stable ? y.stalls : y.pens;
  const used = y.animals.filter((a) => (a.species === 'horse') === stable && owned(a)).length;
  return { used, limit, free: limit - used };
}
const change = (y: Yard, a: Animal): Yard => ({ ...y, animals: y.animals.map((p) => p.id === a.id ? a : p) });

/** Parents and grandparents, including those in other houses now. */
function family(y: Yard, a: Animal): Set<string> {
  const ids = new Set([a.id]);
  for (const p of a.parents ?? []) {
    ids.add(p);
    for (const gp of find(y, p)?.parents ?? []) ids.add(gp);
  }
  return ids;
}
export function unavailable(y: Yard, a: Animal | undefined): string | null {
  if (y.pending || !a) return WHY.missing;
  if (a.borrowed) return WHY.borrowed;
  if (a.sale) return WHY.gone;
  if (a.young) return WHY.young;
  if (y.week < a.restsUntil) return WHY.resting(a.restsUntil);
  return null;
}

export function unrelated(y: Yard, a: Animal, b: Animal): boolean {
  const kin = family(y, a);
  return ![...family(y, b)].some((id) => kin.has(id));
}
export function whyNotPair(y: Yard, [first, second]: Pair): string | null {
  const a = find(y, first), b = find(y, second);
  if (!a || !b) return WHY.missing;
  if (a.id === b.id) return WHY.same;
  if (a.species !== b.species) return WHY.species;
  const busy = unavailable(y, a) ?? unavailable(y, b);
  if (busy) return busy;
  if (!unrelated(y, a, b)) return WHY.kin;
  if (rooms(y, a.species).free < 1) return WHY.room;
  return y.crowns < T.pair[a.species] ? WHY.poor : null;
}

export function nextName(y: Yard, species: Species): string {
  const names = FAMILY[species].names;
  for (const name of names) if (!nameProblem(y, name)) return name;
  let serial = y.animals.length;
  while (nameProblem(y, names[0] + ' ' + serial)) serial++;
  return names[0] + ' ' + serial;
}
export function nameProblem(y: Yard, name: string, except?: string): string | null {
  const short = name.trim().toLowerCase();
  if (!short) return WHY.unnamed;
  if (short.length > T.nameLength) return WHY.long;
  return y.animals.some((a) => a.id !== except && a.name.toLowerCase() === short) ? WHY.duplicate : null;
}

/** Wait a week for a birth. A visit to another screen, the order of the parents and passing
 * time never change the draw. Each parent passes on one gift. An unrelated sale has no effect. */
export function breed(y: Yard, pair: Pair): Yard {
  if (whyNotPair(y, pair)) return y;
  const [a, b] = [...pair].sort().map((id) => find(y, id)!);
  const { species } = a;
  const serial = y.animals.filter((p) => p.species === species && p.parents).length;
  const stream = { horse: 0, hound: 0xab5c, falcon: 0xe8a7 };
  const rng = makeRng(y.seed ^ stream[species] ^ Math.imul(serial + 1, 0x72b8c51));
  const [first, second] = rng.shuffle([a, b]), gifts = [first.gifts[0], second.gifts[1]] as const;
  const id = 'born-' + species + '-' + serial;
  const born = advance(y, T.weeksToBirth);
  const young: Animal = {
    id, name: nextName(y, species), species, coat: rng.pick([a.coat, b.coat]), habit: rng.pick([a.habit, b.habit]),
    parents: [a.id, b.id], young: true, born: born.week, restsUntil: 0, gifts,
    worth: T.worth[species] + T.perGift * (gifts[0] + gifts[1]),
  };
  const rested = y.animals.map((p) => pair.includes(p.id) ? { ...p, restsUntil: born.week + T.rest } : p);
  return { ...born, crowns: y.crowns - T.pair[species], animals: [...rested, young] };
}

export function teach(y: Yard, id: string, name: string, lesson: Lesson): Yard {
  const a = find(y, id);
  if (y.pending || !a?.young || !owned(a) || (lesson !== 0 && lesson !== 1)) return y;
  if (nameProblem(y, name, id)) return y;
  const { young: _, ...adult } = a;
  return advance(change(y, { ...adult, name: name.trim(), lesson }), T.weeksToTeach);
}
export const skill = (a: Animal, index: Lesson): number => a.gifts[index] + (a.lesson === index ? T.bonus : 0);
export function practice(a: Animal, course: Lesson) {
  const clock = (points: number): number => (T.ride.base - points * T.ride.perPoint) / 10;
  return { before: clock(a.gifts[course]), after: clock(skill(a, course)) };
}
export function sell(y: Yard, id: string): Yard {
  const a = find(y, id);
  if (!a || unavailable(y, a)) return y;
  const sale = { buyer: FAMILY[a.species].buyer, week: y.week, crowns: a.worth };
  return { ...change(y, { ...a, sale }), crowns: y.crowns + sale.crowns };
}
