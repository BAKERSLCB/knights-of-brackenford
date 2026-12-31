// Somebody going down the hole under Barrow Hill by habit: how they read a door, who they send first, what they answer and when they stop.
// Rules only, with nothing to draw, so the whole house game's bots can use it too. The surveys are in delveBots.ts.
import { STAT_IDS, type StatId } from '../../src/art/knights/roster';
import {
  TELLS, answer, answers, canGoDeeper, costOf, deeper, delver, doorsOf, DELVE_TUNING as T, fallen, FOES, goHome, gotThem, guarded, hardFor, DELVE_HOUSE_TUNING, heard, knows, lastFloor, leave, listen, meet, newLore, openDoor, patchUp, rushOdds, standing, startFetch, startTrip, stillUp, tellOf,
  type Answer, type Door, type Foe, type Lore, type Thing, type Trip, type Which,
} from '../../src/knights/delve';
import { PAIR_ARMOURS, PAIR_WEAPONS, type PairArmour, type PairFighter, type PairWeapon } from '../../src/knights/pairs';
import { makeRng, type Rng } from '../../src/utils/rng';

export type Kit = readonly [PairWeapon, PairArmour];
export type Packing = readonly [Kit, Kit, Kit];
/** Three ordinary knights, none of them much better than the others. */
export const party = (kits: Packing, level = 55): PairFighter[] => kits.map(([weapon, armour], i) => ({
  id: `k${i}`, name: ['Ash', 'Bo', 'Cob'][i]!, house: 'dragon', stats: Object.fromEntries(STAT_IDS.map((s) => [s, level])) as Record<StatId, number>, weapon: { kind: weapon }, armour: { kind: armour },
}));

/** How somebody plays. `read` is what they do with a clue: use it, or not. */
export interface Habit {
  /** Whether the clue chooses the door, and who goes in front. */
  door: 'think' | 'any' | 'left' | 'right' | 'quiet' | 'bell' | 'rich' | 'poor' | 'supper'; front: 'think' | 'fresh' | 'any' | 'first';
  answer: 'think' | 'well' | 'hold' | 'finish' | 'swap' | 'use' | 'any';
  /** Go home after this many floors whatever happens, or when there isn't enough left in them. */
  stop: 'think' | number;
  /** Moves what they want left before they go on. Higher is more careful. */
  care?: number;
  /** Nobody has told them anything but what the page does: they know a boar, and whatever they have met since. */
  first?: boolean;
  /** Whether they listen at the top before they pack. */
  pack?: Packing | 'heard'; bag?: readonly Thing[];
}
export const THINKS: Habit = { door: 'think', front: 'think', answer: 'think', stop: 'think' };
/** Somebody on their very first trip, who reads the page, and somebody who only presses things. */
export const FIRST: Habit = { ...THINKS, first: true, pack: 'heard' };
export const PRESSES: Habit = { door: 'any', front: 'any', answer: 'any', stop: 'think' };
export const BLIND: Habit = { door: 'any', front: 'fresh', answer: 'think', stop: 'think' };
export const USUAL: Packing = [['sword', 'mail'], ['axe', 'plate'], ['mace', 'light']];
const USUAL_BAG: readonly Thing[] = ['net', 'bandages'];

/** What it would cost somebody, as far as they know: anything nobody has told them is as likely to be one thing as another. */
function reckon(at: Parameters<typeof costOf>[0], d: ReturnType<typeof delver>, lore: Lore | null): number {
  const { foe } = at.door; if (!lore) return costOf(at, d).health;
  const arms: readonly PairWeapon[] = knows(lore, foe, 'weapon') ? [d.who.weapon.kind] : PAIR_WEAPONS, coats: readonly PairArmour[] = knows(lore, foe, 'armour') ? [d.who.armour.kind] : PAIR_ARMOURS;
  return arms.reduce((n, kind) => n + coats.reduce((m, coat) => m + costOf(at, { ...d, who: { ...d.who, weapon: { kind }, armour: { kind: coat } } }).health, 0), 0) / arms.length / coats.length;
}
/** What going through a door ought to cost somebody, from the clue alone: whatever it could be, on average. */
function guess(t: Trip, d: Door, who: ReturnType<typeof delver>, lore: Lore | null): number {
  d = guarded(t, d, who);
  // Whoever they came for can hear them, and shouts what is behind both.
  if (t.fetch && t.floor === lastFloor(t)) return reckon({ door: d, lit: false }, who, lore);
  // A clue nobody has explained could be anything they haven't met.
  const could = lore && !lore.tells.has(d.tell) ? FOES.filter((f) => !lore.met.has(f) && T.foes[f].from <= 3) : tellOf(d.tell).of;
  return could.reduce((n, foe) => n + reckon({ door: { ...d, foe }, lit: false }, who, lore), 0) / could.length;
}
const total = (t: Trip): number => standing(t).reduce((n, d) => n + d.health, 0);

/** What `think` minds about, in health: `below` is how many times worse it is past the Black Door, where carrying costs crowns, and `lame` what more they want left to go on with somebody down. Then somebody going down, using something up, running in, going on, cutting it fine, and what one free swing takes off. Found by trying. */
export const THUMB = { below: 1.3, lame: 3, carry: 16.8, keep: 7.3, run: -4, slow: 1.6, worry: 1, free: 12 };
/** By the two bars, the way anybody could: finish it if you have more left than it has, get out if you haven't, and never waste what
 *  works. Close to the best there is (`well`), and a great deal quicker. */
export function think(t: Trip, lore: Lore | null = null): Answer {
  const f = t.fight!, all = answers(t), me = delver(t, f.front), k = T.foes[f.door.foe], suit = (a: Answer): number => (a.is !== 'use' ? 0 : lore && !knows(lore, f.door.foe, 'thing') ? 1.2 : a.thing === 'bread' && f.door.foe === 'goose' ? 9 : k.stops[a.thing] ?? 0), left = stillUp(f).reduce((n, i) => n + f.pack[i]!.health, 0), use = [...all].sort((a, b) => suit(b) - suit(a)).find((a) => a.is === 'use')!;
  const { keep, run, slow, worry, free } = THUMB, carry = THUMB.carry * (t.floor > T.black ? THUMB.below : 1), odds = rushOdds(t, f), at = { ...f, left }, risk = (cost: number, has: number): number => Math.min(cost, has) + carry * Math.min(1, Math.max(0, cost / has - worry));
  const fresh = Math.min(99, ...standing(t).filter((d) => d !== me).map((d) => reckon({ ...f, left: Math.max(1, left - 3) }, d, lore)));
  const each = all.flatMap((a): { a: Answer; cost: number }[] => {
    if (a.is === 'finish') return [{ a, cost: (1 - odds) * (me.health * 0.8 + carry + fresh * 0.8) }];
    if (a.is === 'hold') return [{ a, cost: slow + risk(reckon(at, me, lore), me.health) }];
    if (a.is === 'swap') { const d = delver(t, a.to); return [{ a, cost: run + risk(reckon({ ...at, left: Math.max(0, left - 5) }, d, lore) + 3 * k.force, d.health) }]; }
    if (a !== use) return [];
    return [{ a, cost: suit(a) > 5 ? 0 : keep + risk(reckon({ ...at, lit: a.thing === 'torch' && suit(a) > 0, left: Math.max(0, left - free * (suit(a) || T.puzzled)) }, me, lore), me.health) }];
  });
  return each.reduce((x, y) => (y.cost < x.cost ? y : x)).a;
}

/** What each answer is worth, in crowns: say it, and then go on by thinking, down a lot of other holes with other dice. */
export function worth(t: Trip, tries = 60, care = 0): { a: Answer; crowns: number; error: number }[] {
  // Try all answers before moving to the next seed. The same hole then only needs digging once.
  const each = answers(t).map((a) => ({ a, got: [] as number[] }));
  for (let i = 0; i < tries; i++) {
    const at = { ...t, seed: (t.seed * 7919 + i * 104729 + 13) >>> 0 };
    for (const { a, got } of each) got.push(playOn(answer(at, a), { ...THINKS, care }).crowns);
  }
  return each.map(({ a, got }) => {
    const mean = got.reduce((n, x) => n + x, 0) / tries;
    return { a, crowns: mean, error: Math.sqrt(got.reduce((n, x) => n + (x - mean) ** 2, 0)) / tries };
  });
}
const well = (t: Trip, care: number): Answer => worth(t, 40, care).reduce((x, y) => (y.crowns > x.crowns ? y : x)).a;

export interface Took { crowns: number; floors: number; home: boolean; down: number; rounds: number; asked: number; swapped: number }
export function trip(seed: number, h: Habit, level = 55, seen?: (before: Trip, now: Trip) => void): Took {
  const lore = h.first ? newLore() : null; if (lore) listen(lore, seed);
  const kits = h.pack === 'heard' ? packFor(seed, undefined, lore) : h.pack ?? USUAL, bag = h.bag ?? (h.pack === 'heard' ? bagFor(seed) : USUAL_BAG);
  return playOn(startTrip({ seed, party: party(kits, level), bag }), h, seen && ((t, doors) => { if (t.fight?.end) seen(doors, t); }), lore);
}
const say = (t: Trip, h: Habit, dice: Rng, lore: Lore | null): Answer => {
  const all = answers(t), is = (k: Answer['is']): Answer => all.find((x) => x.is === k) ?? { is: 'hold' };
  return h.answer === 'think' ? think(t, lore) : h.answer === 'well' ? well(t, h.care ?? 0) : h.answer === 'any' ? dice.pick(all) : is(h.answer);
};
/** From wherever they have got to, to the end. */
export const playOn = (from: Trip, h: Habit, seen?: (t: Trip, doors: Trip) => void, lore: Lore | null = null): Took => playOut(from, h, seen, lore).took;
/** The same, with the trip as it was when it was over. `leaves` says who is left on these stairs, if anybody is: without it nobody ever is. */
export function playOut(from: Trip, h: Habit, seen?: (t: Trip, doors: Trip) => void, lore: Lore | null = null, leaves?: (stairs: Trip) => string | null, visit?: (stairs: Trip, doors: Trip) => Trip): { trip: Trip; took: Took } {
  const dice = makeRng(from.seed * 31 + 7); let t = from, doors = from, asked = 0, swapped = 0, rounds = 0;
  const go = (n: Trip): void => { t = n; seen?.(n, doors); };
  for (;;) {
    if (t.at === 'doors') { const [which, front] = choose(t, h, dice, lore); doors = t; go(openDoor(t, which, front)); }
    while (t.at === 'fight') { asked++; const a = say(t, h, dice, lore); if (a.is === 'swap') swapped++; go(answer(t, a)); }
    rounds += t.fight?.rounds.length ?? 0;
    if (lore) for (const l of t.log.slice(-1)) meet(lore, l.door.foe, l.door.tell);
    if (t.at === 'over') break;
    if (visit) t = visit(t, doors);
    const stays = leaves?.(t); if (stays) t = leave(t, stays);
    const worst = [...standing(t)].sort((a, b) => a.health - b.health)[0]!;
    if (t.bag.includes('bandages') && worst.health <= T.health - T.bandages) t = patchUp(t, worst.who.id);
    if (!canGoDeeper(t) || (h.stop === 'think' ? !enough(t, h.care ?? 0) : t.floor >= h.stop)) { t = goHome(t); break; }
    t = deeper(t);
  }
  return { trip: t, took: { crowns: t.pile, floors: t.log.length, home: t.out === 'home', down: fallen(t).length, rounds, asked, swapped } };
}
/** How much three of them want left in them before the next floor. Found by trying: see `best`. */
export const WANT = [0, 14, 17, 20, 25, 27];
const enough = (t: Trip, care: number): boolean => !!t.fetch || total(t) >= WANT[t.floor]! + care + (fallen(t).length ? (t.floor >= T.black ? THUMB.lame : 3) : 0);

function choose(t: Trip, h: Habit, dice: Rng, lore: Lore | null): [Which, string] {
  const doors = doorsOf(t), up = standing(t), fresh = [...up].sort((a, b) => b.health - a.health || b.wind - a.wind)[0]!;
  const front = (d: Door): { id: string; worth: number } => {
    if (h.front === 'any') { const p = dice.pick(up); return { id: p.who.id, worth: 0 }; }
    if (h.front === 'first') return { id: up[0]!.who.id, worth: -guess(t, d, up[0]!, lore) };
    if (h.front === 'fresh') return { id: fresh.who.id, worth: -guess(t, d, fresh, lore) };
    // Whoever it costs least, and somebody who won't have much left after it costs more.
    return up.map((p) => { const cost = guess(t, d, p, lore); return { id: p.who.id, worth: -(cost + Math.max(0, cost - p.health * 0.6) * 1.5) }; }).reduce((a, b) => (b.worth > a.worth ? b : a));
  };
  // Crowns against health, and supper is worth what it puts back.
  const need = 3 * T.health - total(t), prize = (d: Door): number => (d.crowns / T.floor[t.floor - 1]!.pay) * 2.2 + (d.loot === 'supper' ? Math.min(need, T.supper.health * up.length) * 0.75 : 0);
  let which: Which;
  switch (h.door) {
    case 'left': which = 0; break;
    case 'right': which = 1; break;
    case 'quiet': which = doors[0].bell ? 1 : 0; break;
    case 'bell': which = doors[0].bell ? 0 : 1; break;
    case 'rich': which = doors[0].crowns >= doors[1].crowns ? 0 : 1; break;
    case 'poor': which = doors[0].crowns < doors[1].crowns ? 0 : 1; break;
    case 'supper': which = doors[1].loot === 'supper' ? 1 : 0; break;
    case 'any': which = dice.next() < 0.5 ? 0 : 1; break;
    case 'think': {
      const a = front(doors[0]), b = front(doors[1]);
      which = a.worth + prize(doors[0]) >= b.worth + prize(doors[1]) ? 0 : 1;
      // Preserve the extra draw used by a random leader.
      if (h.front !== 'any') return [which, which ? b.id : a.id];
    }
  }
  return [which, front(doors[which]!).id];
}

/** Going back for somebody of the same house, with this many of them, packed for what they know is there. They are `worse` than the best three by that much, because one of those is down there. The share of tries that get them out. */
export function fetches(tries: number, many: 1 | 2 | 3, level: number, { floor = 5, answer: how = 'think' as Habit['answer'], from = 1, worse = 6, seen }: { floor?: number; answer?: Habit['answer']; from?: number; worse?: number; seen?: (t: Trip) => void } = {}): number {
  let got = 0;
  for (let i = 0; i < tries; i++) {
    const seed = from + i * 7, foe = FOES[i % FOES.length]!, f = T.foes[foe], kits = [[f.weapon.good, f.armour.good], ...USUAL.slice(1)] as unknown as Packing, [a, b, c] = party(kits, level - worse), left = { ...a!, id: 'left', name: 'Dot' };
    const start = startFetch({ seed, party: [a!, b!, c!].slice(0, many), bag: USUAL_BAG, hard: hardFor(level) - DELVE_HOUSE_TUNING.fetch.easier, fetch: { who: left, floor, foe, tell: TELLS.find((t) => t.of.includes(foe))!.id } });
    if (gotThem(playOut(start, { ...THINKS, answer: how }, seen).trip)) got++;
  }
  return got / tries;
}

/** How often "gets up" is worth having: out of so many tries, how many got as far as being asked at the last door, and in how many of those it won and holding would have lost, on the very same dice. */
export function gettingUp(tries: number, many: 1 | 2 | 3, level: number, floor = 5, from = 1): { asked: number; saved: number; ruined: number } {
  let asked = 0, saved = 0, ruined = 0;
  fetches(tries, many, level, { floor, from, seen: (t) => {
    if (t.at !== 'fight' || t.floor !== floor || !t.fetch || !answers(t).some((a) => a.is === 'swap' && a.to === t.fetch!.who.id)) return;
    const up = answer(t, { is: 'swap', to: t.fetch.who.id }).at === 'stairs', hold = answer(t, { is: 'hold' }).at === 'stairs';
    asked++; if (up && !hold) saved++; if (hold && !up) ruined++;
  } });
  return { asked, saved, ruined };
}

/** Whichever set does best against everything down there, minding most about what can be heard from the top. */
const packs = new Map<string, Packing>();
export function packFor(seed: number, often1: number = T.local + 2, lore: Lore | null = null): Packing {
  const loud = heard(seed).map((id) => tellOf(id).of[0]!), key = `${loud.join(' ')} ${often1} ${lore ? [...lore.facts].join(' ') : ''}`, had = packs.get(key);
  if (had) return had;
  const often = (foe: Foe): number => T.foes[foe].often * (loud.includes(foe) ? often1 : 1) * (T.foes[foe].from > 2 ? 0.7 : 1);
  // There are two doors, so what counts is the easier of any two things.
  const cost = (p: Packing): number => {
    const all = party(p).map((who) => ({ who, health: T.health, wind: T.wind.full })), each = FOES.map((foe) => ({ often: often(foe), cost: Math.min(...all.map((d) => reckon({ door: { foe, tell: '', loot: 'coins', crowns: 1, fierce: 55 }, lit: false }, d, lore))) }));
    const pairs = each.flatMap((a) => each.flatMap((b) => (a === b ? [] : [{ w: a.often * b.often, cost: Math.min(a.cost, b.cost) }])));
    // Somebody new changes no more of what they were given than they can see a reason for.
    return pairs.reduce((n, x) => n + x.w * x.cost, 0) / pairs.reduce((n, x) => n + x.w, 0) + (lore ? 0.35 * p.flat().filter((x, i) => x !== USUAL.flat()[i]).length : 0);
  };
  const found = PACKINGS.reduce((a, b) => (cost(b) < cost(a) ? b : a)); packs.set(key, found);
  return found;
}
export function bagFor(seed: number): readonly Thing[] { return heard(seed).some((id) => tellOf(id).of[0] === 'goose') ? ['bread', 'bandages'] : USUAL_BAG; }

export interface Tally extends Took { trips: number; lost: number; at: number[]; error: number }
export function tally(h: Habit, trips: number, level = 55, from = 1): Tally {
  const all = Array.from({ length: trips }, (_, i) => trip(from + i * 7, h, level)), mean = (f: (t: Took) => number): number => all.reduce((n, t) => n + f(t), 0) / trips, crowns = mean((t) => t.crowns);
  return {
    trips, crowns, floors: mean((t) => t.floors), home: true, down: mean((t) => t.down), rounds: mean((t) => t.rounds), asked: mean((t) => t.asked), swapped: mean((t) => t.swapped), lost: mean((t) => (t.home ? 0 : 1)),
    at: Array.from({ length: T.floors }, (_, i) => mean((t) => (t.floors === i + 1 ? 1 : 0))), error: Math.sqrt(mean((t) => (t.crowns - crowns) ** 2) / trips),
  };
}
/** The most a habit can earn, for whatever amount of care suits it best: so that nothing loses only because it stopped in the wrong place. */
export function best(h: Habit, trips: number, level = 55): Tally & { care: number } {
  return [-10, -6, -3, 0, 3, 6, 10, 15, 21].map((care) => ({ ...tally({ ...h, care }, trips, level), care })).reduce((a, b) => (b.crowns > a.crowns ? b : a));
}
/** Every pair of weapons and coats, one each, with nobody doubling up. */
export const PACKINGS: readonly Packing[] = PAIR_WEAPONS.flatMap((out) => { const w = PAIR_WEAPONS.filter((x) => x !== out); return [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((p): Packing => w.map((x, i): Kit => [x, PAIR_ARMOURS[p[i]!]!]) as unknown as Packing); });
