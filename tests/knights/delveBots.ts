// The hole under Barrow Hill, gone down over and over: whether reading the clues is worth it, whether holding and swapping well is, and
// whether any one habit or set of gear beats thinking. Used by delve.test.ts. For the tables in docs/knights/delve.md, about a minute:
//   DELVE_SURVEY=1500 npx vite-node tests/knights/delveBots.ts
import { STAT_IDS, type StatId } from '../../src/art/knights/roster';
import {
  answer, answers, canGoDeeper, costOf, deeper, delver, doorsOf, DELVE_TUNING as T, fallen, FOES, goHome, heard, holeOf, knows, listen, meet, newLore, openDoor, patchUp, rushOdds, standing, startTrip, stillUp, suits, tellOf, THINGS,
  type Answer, type Door, type Foe, type Lore, type Thing, type Trip, type Which,
} from '../../src/knights/delve';
import { delvePace, filmFloor, type DelveFilm } from '../../src/knights/delve/screen/film';
import { someone } from '../../src/labs/knights/delve/state';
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
  door: 'think' | 'any' | 'left' | 'rich' | 'poor' | 'supper'; front: 'think' | 'fresh' | 'any' | 'first';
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
function guess(d: Door, who: ReturnType<typeof delver>, lore: Lore | null): number {
  // A clue nobody has explained could be anything they haven't met.
  const could = lore && !lore.tells.has(d.tell) ? FOES.filter((f) => !lore.met.has(f) && T.foes[f].from <= 3) : tellOf(d.tell).of;
  return could.reduce((n, foe) => n + reckon({ door: { ...d, foe }, lit: false }, who, lore), 0) / could.length;
}
const total = (t: Trip): number => standing(t).reduce((n, d) => n + d.health, 0);

/** What `think` minds about, in health: somebody going down, using something up, running in, going on, cutting it fine, and what one free swing takes off. Found by trying. */
export const THUMB = { carry: 16.8, keep: 7.3, run: -4, slow: 1.6, worry: 1, free: 12 };
/** By the two bars, the way anybody could: finish it if you have more left than it has, get out if you haven't, and never waste what
 *  works. Close to the best there is (`well`), and a great deal quicker. */
export function think(t: Trip, lore: Lore | null = null): Answer {
  const f = t.fight!, all = answers(t), me = delver(t, f.front), k = T.foes[f.door.foe], suit = (a: Answer): number => (a.is !== 'use' ? 0 : lore && !knows(lore, f.door.foe, 'thing') ? 1.2 : a.thing === 'bread' && f.door.foe === 'goose' ? 9 : k.stops[a.thing] ?? 0), left = stillUp(f).reduce((n, i) => n + f.pack[i]!.health, 0), use = [...all].sort((a, b) => suit(b) - suit(a)).find((a) => a.is === 'use')!;
  const { carry, keep, run, slow, worry, free } = THUMB, odds = rushOdds(t, f), at = { ...f, left }, risk = (cost: number, has: number): number => Math.min(cost, has) + carry * Math.min(1, Math.max(0, cost / has - worry));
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
  return answers(t).map((a) => {
    const got = Array.from({ length: tries }, (_, i) => playOn(answer({ ...t, seed: (t.seed * 7919 + i * 104729 + 13) >>> 0 }, a), { ...THINKS, care }).crowns), mean = got.reduce((n, x) => n + x, 0) / tries;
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
/** The same, with the trip as it was when it was over. */
export function playOut(from: Trip, h: Habit, seen?: (t: Trip, doors: Trip) => void, lore: Lore | null = null): { trip: Trip; took: Took } {
  const dice = makeRng(from.seed * 31 + 7); let t = from, doors = from, asked = 0, swapped = 0, rounds = 0;
  const go = (n: Trip): void => { t = n; seen?.(n, doors); };
  for (;;) {
    if (t.at === 'doors') { const [which, front] = choose(t, h, dice, lore); doors = t; go(openDoor(t, which, front)); }
    while (t.at === 'fight') { asked++; const a = say(t, h, dice, lore); if (a.is === 'swap') swapped++; go(answer(t, a)); }
    rounds += t.fight?.rounds.length ?? 0;
    if (lore) for (const l of t.log.slice(-1)) meet(lore, l.door.foe, l.door.tell);
    if (t.at === 'over') break;
    const worst = [...standing(t)].sort((a, b) => a.health - b.health)[0]!;
    if (t.bag.includes('bandages') && worst.health <= T.health - T.bandages) t = patchUp(t, worst.who.id);
    if (!canGoDeeper(t) || (h.stop === 'think' ? !enough(t, h.care ?? 0) : t.floor >= h.stop)) { t = goHome(t); break; }
    t = deeper(t);
  }
  return { trip: t, took: { crowns: t.pile, floors: t.log.length, home: t.out === 'home', down: fallen(t).length, rounds, asked, swapped } };
}
/** How much three of them want left in them before the next floor. Found by trying: see `best`. */
const WANT = [0, 14, 17, 20, 25, 27];
const enough = (t: Trip, care: number): boolean => total(t) >= WANT[t.floor]! + care + (fallen(t).length ? 3 : 0);

function choose(t: Trip, h: Habit, dice: Rng, lore: Lore | null): [Which, string] {
  const doors = doorsOf(t), up = standing(t), fresh = [...up].sort((a, b) => b.health - a.health || b.wind - a.wind)[0]!;
  const front = (d: Door): { id: string; worth: number } => {
    if (h.front === 'any') { const p = dice.pick(up); return { id: p.who.id, worth: 0 }; }
    if (h.front === 'first') return { id: up[0]!.who.id, worth: -guess(d, up[0]!, lore) };
    if (h.front === 'fresh') return { id: fresh.who.id, worth: -guess(d, fresh, lore) };
    // Whoever it costs least, and somebody who won't have much left after it costs more.
    return up.map((p) => { const cost = guess(d, p, lore); return { id: p.who.id, worth: -(cost + Math.max(0, cost - p.health * 0.6) * 1.5) }; }).reduce((a, b) => (b.worth > a.worth ? b : a));
  };
  // Crowns against health, and supper is worth what it puts back.
  const need = 3 * T.health - total(t), prize = (d: Door): number => (d.crowns / T.floor[t.floor - 1]!.pay) * 2.2 + (d.loot === 'supper' ? Math.min(need, T.supper.health * up.length) * 0.75 : 0);
  let which: Which;
  switch (h.door) {
    case 'left': which = 0; break;
    case 'rich': which = doors[0].crowns >= doors[1].crowns ? 0 : 1; break;
    case 'poor': which = doors[0].crowns < doors[1].crowns ? 0 : 1; break;
    case 'supper': which = doors[1].loot === 'supper' ? 1 : 0; break;
    case 'any': which = dice.next() < 0.5 ? 0 : 1; break;
    case 'think': which = front(doors[0]).worth + prize(doors[0]) >= front(doors[1]).worth + prize(doors[1]) ? 0 : 1;
  }
  return [which, front(doors[which]!).id];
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

// ── What it is like to watch ─────────────────────────────────────────────────
/** From the door to the end of it, in seconds, at the ordinary speed. Being asked something isn't counted. */
export const secondsOf = (f: DelveFilm): number => { let real = 0; for (let t = 0; t < f.length; t += 10 * delvePace(f, t)) real += 10; return real / 1000; };
export interface Watched { seconds: number; swings: number; nothing: number; big: string[] }
/** One floor: how long, how much of it did nothing at all, and what anybody would tell somebody about afterwards. */
export function watch(before: Trip, now: Trip): Watched {
  const f = filmFloor(before, now, (id) => someone((['torra', 'bram', 'pip'] as const)[Number(id.slice(1))]!)), acts = now.fight!.rounds.flatMap((r) => r.acts), swings = acts.filter((a) => a.is === 'bite' || a.is === 'blow');
  const big = [acts.some((a) => a.is === 'bite' && a.floored) && 'floored', acts.some((a) => a.is === 'blow' && a.off) && 'something off', f.cues.some((c) => c.noise === 'crash') && 'crash', acts.some((a) => a.is === 'rush') && 'rush', f.loose.some((l) => l.what === 'helm') && 'helmet'].filter((x): x is string => !!x);
  return { seconds: secondsOf(f), swings: swings.length, nothing: swings.filter((a) => a.how === 'miss').length, big };
}
/** Every floor of a lot of trips. */
export function watchAll(h: Habit, trips: number): Watched[] {
  const all: Watched[] = []; for (let s = 1; s <= trips; s++) trip(s, h, 55, (before, now) => all.push(watch(before, now))); return all;
}
export const at = (all: readonly number[], share: number): number => [...all].sort((a, b) => a - b)[Math.min(all.length - 1, Math.floor(all.length * share))]!;

/** How often each kind of answer is the best there was, out of the times it could be given: what everything on the page is worth, said down
 *  a hundred other holes with other dice, for somebody who has got there by thinking. */
export function answerShares(trips: number, care = 0, from = 1): Record<Answer['is'], { offered: number; best: number }> {
  const count = Object.fromEntries((['finish', 'hold', 'swap', 'use'] as const).map((k) => [k, { offered: 0, best: 0 }])) as Record<Answer['is'], { offered: number; best: number }>;
  for (let i = 0; i < trips; i++) {
    const seed = (from + i) * 7; playOn(startTrip({ seed, party: party(USUAL), bag: i % 2 ? ['net', 'meat'] : ['torch', 'bandages'] }), { ...THINKS, care }, (t) => {
      if (t.at !== 'fight') return; const all = worth(t, 100, care); count[all.reduce((a, b) => (b.crowns > a.crowns ? b : a)).a.is].best++;
      for (const k of new Set(all.map((x) => x.a.is))) count[k].offered++;
    });
  }
  return count;
}

const TRIPS = Number(process.env.DELVE_SURVEY ?? 0);
/** The survey comes in four parts, which can be run at once: DELVE_PART=mind, habits, packs or watch. All of them if it isn't said. */
const part = (name: string): boolean => (process.env.DELVE_PART ?? name).split(',').includes(name);
if (TRIPS) {
  const show = (name: string, t: Tally & { care?: number }): void => console.log(name.padEnd(34), t.crowns.toFixed(0).padStart(4), `±${t.error.toFixed(1)}`, '| floors', t.floors.toFixed(1), '| lost it all', `${Math.round(t.lost * 100)}%`, '| knocked down', t.down.toFixed(2), '| rounds', t.rounds.toFixed(0), '| asked', t.asked.toFixed(1), 'swapped', t.swapped.toFixed(1), '| ended on', t.at.map((n) => Math.round(n * 100)).join('/'), t.care === undefined ? '' : `care ${t.care}`);
  if (part('mind')) {
    for (const level of [45, 55, 65]) { console.log(`── Knights of ${level}`); show('Thinks', best(THINKS, TRIPS, level)); show('Ignores the clues', best(BLIND, TRIPS, level)); }
    console.log('── What each kind of thinking is worth');
    show('Thinks, packs for what it hears', best({ ...THINKS, pack: 'heard' }, TRIPS));
    for (const [name, h] of [['Never reads a door', { door: 'any' }], ['Never chooses who goes first', { front: 'fresh' }], ['Somebody anyhow goes first', { front: 'any' }], ['Always holds', { answer: 'hold' }], ['Always finishes', { answer: 'finish' }], ['Always swaps', { answer: 'swap' }], ['Always uses something', { answer: 'use' }], ['Says anything', { answer: 'any' }]] as const) show(name, best({ ...THINKS, ...h }, TRIPS));
    console.log('── The very first trip');
    for (const [name, h] of [['Reads the page', FIRST], ['Reads it, packs the usual', { ...FIRST, pack: USUAL }], ['Doesn’t, but answers well', { ...BLIND, first: true }], ['Only presses things', PRESSES]] as const) show(name, best(h, TRIPS));
  }
  if (part('habits')) {
    console.log('── Habits');
    for (const [name, h] of [['Always the left door', { door: 'left' }], ['Always the richer door', { door: 'rich' }], ['Always the poorer door', { door: 'poor' }], ['Always supper', { door: 'supper' }], ['Same one in front', { front: 'first' }]] as const) show(name, best({ ...THINKS, ...h }, TRIPS));
    for (let n = 1; n <= T.floors; n++) show(`Always home after floor ${n}`, tally({ ...THINKS, stop: n }, TRIPS));
    for (let n = 1; n <= T.floors; n++) show(`Ignores clues, home after ${n}`, tally({ ...BLIND, stop: n }, TRIPS));
  }
  if (part('packs')) {
    console.log('── What is packed');
    const packs = PACKINGS.map((p) => ({ p, t: tally({ ...THINKS, pack: p }, TRIPS) })).sort((a, b) => b.t.crowns - a.t.crowns);
    for (const { p, t } of [...packs.slice(0, 4), ...packs.slice(-3)]) show(p.map((k) => k.join(' ')).join(', '), t);
    for (const w of PAIR_WEAPONS) console.log(`without a ${w}`.padEnd(20), (packs.filter(({ p }) => !p.some((k) => k[0] === w)).reduce((n, { t }) => n + t.crowns, 0) / 6).toFixed(1));
    for (const [i, a] of THINGS.entries()) for (const b of THINGS.slice(i + 1)) show(`${a} and ${b}`, tally({ ...THINKS, bag: [a, b] }, TRIPS));
    console.log('── What is behind the doors');
    const seen = new Map<Foe, number>(); for (let s = 1; s <= TRIPS; s++) for (const d of holeOf(s).flat()) seen.set(d.foe, (seen.get(d.foe) ?? 0) + 1);
    for (const foe of FOES) {
      const door: Door = { foe, tell: '', loot: 'coins', crowns: 1, fierce: 55 }, cost = (k: Kit): number => costOf({ door, lit: false }, { who: party([k, k, k])[0]!, health: T.health, wind: 100 }).health, all = PAIR_WEAPONS.flatMap((w) => PAIR_ARMOURS.map((a): Kit => [w, a])).map((k) => ({ k, c: cost(k), s: suits(foe, party([k, k, k])[0]!) })).sort((a, b) => a.c - b.c);
      console.log(foe.padEnd(10), `behind ${((seen.get(foe) ?? 0) / TRIPS).toFixed(2)} doors a hole`, `| best ${all[0]!.k.join(' ')} ${all[0]!.c.toFixed(1)}`, `| middle ${all[6]!.c.toFixed(1)}`, `| worst ${all[11]!.k.join(' ')} ${all[11]!.c.toFixed(1)}`);
    }
  }
  if (part('watch')) {
    console.log('── What it is like to watch');
    for (const [name, h] of [['Thinks', THINKS], ['Ignores the clues', BLIND], ['Only presses things', PRESSES]] as const) {
      const all = watchAll(h, Math.ceil(TRIPS / 10)), secs = all.map((w) => w.seconds), share = (f: (w: Watched) => boolean): string => `${Math.round((all.filter(f).length / all.length) * 100)}%`, sum = (f: (w: Watched) => number): number => all.reduce((n, w) => n + f(w), 0);
      console.log(name.padEnd(22), `${all.length} floors`, `| seconds ${[0.1, 0.5, 0.9].map((q) => at(secs, q).toFixed(1)).join(' / ')}`, `| over 20 s ${share((w) => w.seconds > 20)}`, `| swings a floor ${(sum((w) => w.swings) / all.length).toFixed(1)}, doing nothing ${((sum((w) => w.nothing) / sum((w) => w.swings)) * 100).toFixed(1)}%`);
      console.log(' '.repeat(22), `something to tell somebody ${share((w) => w.big.length > 0)}, ${(sum((w) => w.big.length) / all.length).toFixed(1)} a floor:`, ['floored', 'something off', 'crash', 'rush', 'helmet'].map((k) => `${k} ${share((w) => w.big.includes(k))}`).join(', '));
    }
    console.log('── How often each answer is the best one, when it is offered');
    for (const [k, { offered, best: right }] of Object.entries(answerShares(Math.ceil(TRIPS / 6), -6))) console.log(k.padEnd(8), `offered ${offered}`, `best ${Math.round((right / offered) * 100)}%`);
  }
}
