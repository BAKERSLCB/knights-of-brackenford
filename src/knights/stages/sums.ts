// src/knights/stages/sums.ts — the title sums: from the points banked and the events still to come, what your house needs, who can still
// win, and what is left to play for if you can't. Pure, and never a guess: everything here holds however the events go, and
// tests/knights/sums.test.ts checks it against every way they could.
//
// An event is an order for all the houses, and a house takes what its place is worth. You may always stay out, and `shy` houses may turn out
// not to have the kit: locals stand in, take a place, and score for nobody. More events won settles a tie, and then the order of the houses.
import type { HouseId } from '../../art/knights/palette';

/** `won` is events won, which settles a tie. List them in the order that settles the next one: yours first. */
export interface Banked { house: HouseId; points: number; won: number }
export interface ToCome {
  id: string;
  /** Points by place, best first: one for every house. */
  worth: readonly number[];
  /** Whether you can still be in it. */
  open: boolean;
  /** Before the table you are looking at next: this stage's. */
  soon: boolean;
  /** Houses that might not have the kit for it. */
  shy?: readonly HouseId[];
}
/** Finish in this event no lower than `place`. */
export interface Aim { id: string; place: number }

/** What there is to say. `season` is for the title, and otherwise it is for the top of the table once this stage is over. */
export type Need =
  /** Nobody can catch you. */
  | { what: 'safe'; season: boolean }
  /** This is enough, whatever anybody else does. `stay` if you lead already. */
  | { what: 'do'; season: boolean; stay: boolean; aims: readonly Aim[] }
  /** Finishing ahead of one house in the last event is enough. */
  | { what: 'ahead'; season: boolean; id: string; of: HouseId }
  /** Win all of these, and this house must not take more than `most` from them. `place` is the best it may finish, if there is only one. */
  | { what: 'hold'; season: boolean; aims: readonly Aim[]; of: HouseId; most: number; place?: number }
  /** Win all of these, and all of these houses have to trip up. */
  | { what: 'hope'; season: boolean; aims: readonly Aim[]; others: readonly HouseId[] }
  /** Not at this stage, but there is time. */
  | { what: 'later'; behind: number; left: number }
  /** You can't win the season. `best` is the highest you could still finish, and `now` is where you are. */
  | { what: 'out'; best: number; now: number };

/** Points and wins as one number, so a tie settles itself: nobody wins this many events in a season. */
const WINS = 64;
const mark = (points: number, won: number): number => points * WINS + won;
const markOf = (b: Banked): number => mark(b.points, b.won);
/** What a place is worth, the win included. */
const paid = ({ worth }: ToCome, at: number): number => mark(worth[at]!, at ? 0 : 1);
const sum = (ns: readonly number[]): number => ns.reduce((a, b) => a + b, 0);
/** How far this house may go without ending above `target`, which belongs to whoever is `at` in the list. */
const slack = (all: readonly Banked[], i: number, at: number, target: number): number => target - markOf(all[i]!) - (i < at ? 1 : 0);

/** A search this long is given up, and the answer is that they still can. Only ever early on, with nine events to go. */
const PATIENCE = 40_000;
/** One event as the search sees it: the places left to share out, and which of the houses are there to take them. */
interface Share { places: readonly number[]; there: readonly boolean[] }
/** Whether these places can be shared out so that nobody goes over. Everybody there takes one, and `room` is how much each can take. */
function fits(events: readonly Share[], room: readonly number[]): boolean {
  const from = (n: number, i: number, of: 'max' | 'min'): number => sum(events.slice(n).map((e) => (e.there[i] ? Math[of](...e.places) : 0)));
  const max = events.map((_, n) => room.map((_r, i) => from(n, i, 'max'))), min = events.map((_, n) => room.map((_r, i) => from(n, i, 'min'))), all = events.map((_, n) => sum(events.slice(n).map((e) => sum(e.places))));
  // Two houses with the same events ahead of them are as good as each other.
  const alike = room.map((_, i) => events.map((e) => Number(e.there[i])).join('')), seen = new Set<string>();
  let tried = 0;
  const go = (n: number, had: readonly number[]): boolean => {
    if (n === events.length) return true;
    const left = had.map((r, i) => Math.min(r, max[n]![i]!)), key = `${n}/${left.map((r, i) => `${r}:${alike[i]}`).sort().join()}`;
    if (left.every((r, i) => r >= max[n]![i]!)) return true;
    if (left.some((r, i) => r < min[n]![i]!) || sum(left) < all[n]! || seen.has(key)) return false;
    if (++tried > PATIENCE) return true;
    seen.add(key);
    // Whoever has least room chooses first, and takes as little as they can.
    const { places, there } = events[n]!, order = left.map((_, i) => i).filter((i) => there[i]).sort((a, b) => left[a]! - left[b]!);
    const share = (k: number, spare: readonly number[], after: readonly number[]): boolean => {
      const i = order[k];
      if (i === undefined) return go(n + 1, after);
      return spare.some((p, at) => p !== spare[at - 1] && p <= left[i]! && share(k + 1, spare.filter((_, j) => j !== at), after.map((r, j) => (j === i ? r - p : r))));
    };
    return share(0, [...places].sort((a, b) => a - b), left);
  };
  return go(0, room);
}

/** Whether `house` could still finish with nobody above it but, at most, the ones in `above`. It wins everything it can be in, and everybody who can stay away does. */
function couldLead(all: readonly Banked[], events: readonly ToCome[], house: HouseId, above: readonly HouseId[] = []): boolean {
  const at = all.findIndex((b) => b.house === house), yours = at === 0, target = markOf(all[at]!) + sum(events.map((e) => (yours && !e.open ? 0 : paid(e, 0))));
  const rest = all.flatMap((b, i) => (i === at || above.includes(b.house) ? [] : [{ house: b.house, room: slack(all, i, at, target) }]));
  if (rest.some((r) => r.room < 0)) return false;
  return fits(events.map((e): Share => {
    // You are first in the list, and never have to turn up. Whoever stays away takes the best places with them, and so does anybody in `above`.
    const there = rest.map((r) => r.house !== all[0]!.house && !e.shy?.includes(r.house));
    return { there, places: e.worth.map((_, i) => paid(e, i)).slice(e.worth.length - there.filter(Boolean).length) };
  }), rest.map((r) => r.room));
}

/** Every house that could still win the season. */
export const stillIn = (all: readonly Banked[], events: readonly ToCome[]): HouseId[] => all.filter((b) => couldLead(all, events, b.house)).map((b) => b.house);

/** Whether you could still finish above this one. */
export const couldPass = (all: readonly Banked[], events: readonly ToCome[], house: HouseId): boolean => couldLead(all, events, all[0]!.house, all.slice(1).flatMap((b) => (b.house === house ? [] : [b.house])));
/** The highest you could still finish, from 1. */
export function bestPlace(all: readonly Banked[], events: readonly ToCome[]): number {
  const [you, ...others] = all.map((b) => b.house);
  const some = (n: number, from: readonly HouseId[]): HouseId[][] => (n === 0 ? [[]] : from.flatMap((h, i) => some(n - 1, from.slice(i + 1)).map((rest) => [h, ...rest])));
  for (let place = 1; place < all.length; place++) if (some(place - 1, others).some((above) => couldLead(all, events, you!, above))) return place;
  return all.length;
}
/** The lowest you could finish: everybody who could be above you at once is, so this is only a promise that it is no worse. */
export const worstPlace = (all: readonly Banked[], events: readonly ToCome[]): number => 1 + couldPassYou(all, events).length;
/** Whoever could still finish above you. */
export const couldPassYou = (all: readonly Banked[], events: readonly ToCome[]): HouseId[] => notSafe(all, events, []);

/** The most a rival can gain on you in one event, if you keep to this. Nothing promised is nothing scored. */
function swing(e: ToCome, place: number | undefined): number {
  if (place === undefined) return paid(e, 0);
  return Math.max(...e.worth.slice(0, place).map((_, y) => paid(e, y === 0 ? 1 : 0) - paid(e, y)));
}
/** Whoever could still end above you if you do all this. Each at their best, and none of them in the way of another. */
const notSafe = (all: readonly Banked[], events: readonly ToCome[], aims: readonly Aim[]): HouseId[] => {
  const gain = sum(events.map((e) => swing(e, aims.find((a) => a.id === e.id)?.place)));
  return all.flatMap((b, i) => (i > 0 && markOf(b) + gain > markOf(all[0]!) ? [b.house] : []));
};
/** Whether this is enough, whatever anybody else does. */
export const isEnough = (all: readonly Banked[], events: readonly ToCome[], aims: readonly Aim[]): boolean => notSafe(all, events, aims).length === 0;

/** The last places worth aiming for, and how hard each is: a win, the final, and the round before it, or the top three. */
const HARD: readonly { place: number; cost: number }[] = [{ place: 1, cost: 3 }, { place: 2, cost: 2 }, { place: 3, cost: 1 }];
/** The least you could promise in `mine` that would be enough over `events`, or null if winning them all isn't. */
function least(all: readonly Banked[], events: readonly ToCome[], mine: readonly ToCome[]): readonly Aim[] | null {
  const plans = mine.reduce<{ aims: Aim[]; cost: number }[]>((so, e) => so.flatMap((p) => [...HARD.map(({ place, cost }) => ({ aims: [...p.aims, { id: e.id, place: samePay(e, place) }], cost: p.cost + cost })), p]), [{ aims: [], cost: 0 }]);
  // Fewer things to do is easier to say, and to do. The sooner the better, too.
  return plans.sort((a, b) => a.cost - b.cost || a.aims.length - b.aims.length).find((p) => isEnough(all, events, p.aims))?.aims ?? null;
}
/** Two who go out in the same round are paid the same, so either will do. */
const samePay = ({ worth }: ToCome, place: number): number => worth.lastIndexOf(worth[place - 1]!) + 1;

/** Whether being further up this one than `of` is enough by itself. */
function aheadOf(all: readonly Banked[], e: ToCome, of: HouseId): boolean {
  const { worth } = e, pairs = worth.flatMap((_, y) => worth.flatMap((_w, r) => (worth[r]! < worth[y]! ? [{ y, r }] : [])));
  // Being ahead of somebody rules out last, so everybody else is measured against the worst of those too.
  return all.every((b, i) => i === 0 || (b.house === of ? pairs : pairs.map(({ y }) => ({ y, r: y === 0 ? 1 : 0 }))).every(({ y, r }) => markOf(b) + paid(e, r) <= markOf(all[0]!) + paid(e, y)));
}

/** What you need from these events, for the season or for the top of this table. Null if it can't be done with them. */
function wanted(all: readonly Banked[], events: readonly ToCome[], season: boolean): Need | null {
  const mine = events.filter((e) => e.open && e.soon), order = [...all].sort((a, b) => markOf(b) - markOf(a)), stay = order[0] === all[0];
  const aims = least(all, events, mine), only = events.length === 1 && mine.length === 1 ? mine[0]! : null;
  if (aims && !aims.length) return { what: 'safe', season };
  if (only && aims?.every((a) => a.place === 1) !== false) {
    const of = order.find((b) => b !== all[0] && aheadOf(all, only, b.house));
    if (of) return { what: 'ahead', season, id: only.id, of: of.house };
  }
  if (aims) return { what: 'do', season, stay, aims };
  if (!couldLead(all, events, all[0]!.house)) return null;
  const every = mine.map((e) => ({ id: e.id, place: 1 })), others = notSafe(all, events, every), of = others[0]!;
  if (others.length > 1) return { what: 'hope', season, aims: every, others: order.flatMap((b) => (others.includes(b.house) ? [b.house] : [])) };
  // They can win whatever you aren't in, and a win counts in a tie.
  const room = slack(all, all.findIndex((b) => b.house === of), 0, markOf(all[0]!) + sum(mine.map((e) => paid(e, 0)))) - (events.length - mine.length), most = Math.floor(room / WINS);
  const place = events.length === 1 ? events[0]!.worth.findIndex((w, i) => i > 0 && w <= most) + 1 : 0;
  return { what: 'hold', season, aims: every, of, most, ...(place ? { place } : {}) };
}

/** The one thing worth saying about the season. `events` is everything still to come, in order, with this stage's first. */
export function whatYouNeed(all: readonly Banked[], events: readonly ToCome[]): Need {
  const order = [...all].sort((a, b) => markOf(b) - markOf(a)), you = all[0]!, leads = order[0] === you, soon = events.filter((e) => e.soon), next = soon[0];
  if (!couldLead(all, events, you.house)) return { what: 'out', best: bestPlace(all, events), now: order.indexOf(you) + 1 };
  // The season itself, if this stage could settle it.
  const season = wanted(all, events, true)!;
  if (soon.length === events.length || season.what === 'safe' || season.what === 'do') return season;
  // Going top with the very next thing is the best news there is, if only until the one after.
  const now = next?.open && !leads ? wanted(all, [next], false) : null, day = wanted(all, soon, false);
  if (now?.what === 'do' && !(day?.what === 'do' && day.aims.length === 1)) return now;
  return day ?? { what: 'later', behind: order[0]!.points - you.points, left: sum(events.filter((e) => e.open).map((e) => e.worth[0]!)) };
}
