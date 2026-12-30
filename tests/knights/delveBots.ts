// The hole under Barrow Hill, gone down over and over: whether reading the clues is worth it, whether holding and swapping well is, and
// whether any one habit or set of gear beats thinking. Used by delve.test.ts. For the tables in docs/knights/delve.md, about a minute:
//   DELVE_SURVEY=1500 npx vite-node tests/knights/delveBots.ts
import { STAT_IDS, type StatId } from '../../src/art/knights/roster';
import {
  answer, answers, canGoDeeper, costOf, deeper, delver, doorsOf, DELVE_TUNING as T, fallen, FOES, goHome, heard, holeOf, openDoor, patchUp, standing, startTrip, stillUp, suits, tellOf, THINGS,
  type Answer, type Door, type Foe, type Thing, type Trip, type Which,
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
  door: 'think' | 'any' | 'left' | 'rich' | 'poor' | 'supper'; front: 'think' | 'fresh' | 'any' | 'first';
  answer: 'think' | 'hold' | 'swap' | 'any';
  /** Go home after this many floors whatever happens, or when there isn't enough left in them. */
  stop: 'think' | number;
  /** Moves what they want left before they go on. Higher is more careful. */
  care?: number;
  /** Whether they listen at the top before they pack. */
  pack?: Packing | 'heard'; bag?: readonly Thing[];
}
export const THINKS: Habit = { door: 'think', front: 'think', answer: 'think', stop: 'think' };
export const BLIND: Habit = { door: 'any', front: 'fresh', answer: 'think', stop: 'think' };
export const USUAL: Packing = [['sword', 'mail'], ['axe', 'plate'], ['mace', 'light']];
const USUAL_BAG: readonly Thing[] = ['net', 'bandages'];

/** What going through a door ought to cost somebody, from the clue alone: whatever it could be, on average. */
function guess(d: Door, who: ReturnType<typeof delver>): number {
  const could = tellOf(d.tell).of.filter((f) => T.foes[f].from <= T.floors);
  return could.reduce((n, foe) => n + costOf({ door: { ...d, foe }, lit: false }, who).health, 0) / could.length;
}
const total = (t: Trip): number => standing(t).reduce((n, d) => n + d.health, 0);

function think(t: Trip): Answer {
  const f = t.fight!, left = stillUp(f).reduce((n, i) => n + f.pack[i]!.health, 0), me = delver(t, f.front), all = answers(t), k = T.foes[f.door.foe];
  if (f.door.foe === 'goose' && all.some((a) => a.is === 'use' && a.thing === 'bread')) return { is: 'use', thing: 'bread' };
  const mine = costOf({ ...f, left }, me).health;
  if (mine < me.health * 0.62) return { is: 'hold' };
  const others = all.flatMap((a) => (a.is === 'swap' ? [{ a, d: delver(t, a.to) }] : [])).map(({ a, d }) => ({ a, spare: d.health - costOf({ ...f, left }, d).health - 1.6 })).sort((a, b) => b.spare - a.spare), helps = all.find((a) => a.is === 'use' && !!k.stops[a.thing]);
  if (helps && (!others[0] || others[0].spare < 5)) return helps;
  return others[0] && others[0].spare > me.health - mine ? others[0].a : { is: 'hold' };
}

export interface Took { crowns: number; floors: number; home: boolean; down: number; rounds: number; asked: number; swapped: number }
export function trip(seed: number, h: Habit, level = 55): Took {
  const dice = makeRng(seed * 31 + 7), kits = h.pack === 'heard' ? packFor(seed) : h.pack ?? USUAL, bag = h.bag ?? (h.pack === 'heard' ? bagFor(seed) : USUAL_BAG);
  let t = startTrip({ seed, party: party(kits, level), bag }), rounds = 0, asked = 0, swapped = 0;
  for (;;) {
    const [which, front] = choose(t, h, dice); t = openDoor(t, which, front);
    while (t.at === 'fight') { asked++; const all = answers(t), a: Answer = h.answer === 'think' ? think(t) : h.answer === 'hold' ? { is: 'hold' } : h.answer === 'any' ? dice.pick(all) : all.find((x) => x.is === 'swap') ?? { is: 'hold' }; if (a.is === 'swap') swapped++; t = answer(t, a); }
    rounds += t.fight!.rounds.length;
    if (t.at === 'over') break;
    const worst = [...standing(t)].sort((a, b) => a.health - b.health)[0]!;
    if (t.bag.includes('bandages') && worst.health <= T.health - T.bandages) t = patchUp(t, worst.who.id);
    if (!canGoDeeper(t) || (h.stop === 'think' ? !enough(t, h.care ?? 0) : t.floor >= h.stop)) { t = goHome(t); break; }
    t = deeper(t);
  }
  return { crowns: t.pile, floors: t.log.length, home: t.out === 'home', down: fallen(t).length, rounds, asked, swapped };
}
/** How much three of them want left in them before the next floor. Found by trying: see `best`. */
const WANT = [0, 14, 17, 20, 25, 27];
const enough = (t: Trip, care: number): boolean => total(t) >= WANT[t.floor]! + care + (fallen(t).length ? 3 : 0);

function choose(t: Trip, h: Habit, dice: Rng): [Which, string] {
  const doors = doorsOf(t), up = standing(t), fresh = [...up].sort((a, b) => b.health - a.health || b.wind - a.wind)[0]!;
  const front = (d: Door): { id: string; worth: number } => {
    if (h.front === 'any') { const p = dice.pick(up); return { id: p.who.id, worth: 0 }; }
    if (h.front === 'first') return { id: up[0]!.who.id, worth: -guess(d, up[0]!) };
    if (h.front === 'fresh') return { id: fresh.who.id, worth: -guess(d, fresh) };
    // Whoever it costs least, and somebody who won't have much left after it costs more.
    return up.map((p) => { const cost = guess(d, p); return { id: p.who.id, worth: -(cost + Math.max(0, cost - p.health * 0.6) * 1.5) }; }).reduce((a, b) => (b.worth > a.worth ? b : a));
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
export function packFor(seed: number, listen: number = T.local + 2): Packing {
  const loud = heard(seed).map((id) => tellOf(id).of[0]!), key = `${loud.join(' ')} ${listen}`, had = packs.get(key);
  if (had) return had;
  const often = (foe: Foe): number => T.foes[foe].often * (loud.includes(foe) ? listen : 1) * (T.foes[foe].from > 2 ? 0.7 : 1);
  // There are two doors, so what counts is the easier of any two things.
  const cost = (p: Packing): number => {
    const all = party(p).map((who) => ({ who, health: T.health, wind: T.wind.full })), each = FOES.map((foe) => ({ often: often(foe), cost: Math.min(...all.map((d) => costOf({ door: { foe, tell: '', loot: 'coins', crowns: 1, fierce: 55 }, lit: false }, d).health)) }));
    return each.reduce((n, a) => n + each.reduce((m, b) => m + (a === b ? 0 : a.often * b.often * Math.min(a.cost, b.cost)), 0), 0);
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

const TRIPS = Number(process.env.DELVE_SURVEY ?? 0);
if (TRIPS) {
  const show = (name: string, t: Tally & { care?: number }): void => console.log(name.padEnd(34), t.crowns.toFixed(0).padStart(4), `±${t.error.toFixed(1)}`, '| floors', t.floors.toFixed(1), '| lost it all', `${Math.round(t.lost * 100)}%`, '| knocked down', t.down.toFixed(2), '| rounds', t.rounds.toFixed(0), '| asked', t.asked.toFixed(1), 'swapped', t.swapped.toFixed(1), '| ended on', t.at.map((n) => Math.round(n * 100)).join('/'), t.care === undefined ? '' : `care ${t.care}`);
  for (const level of [45, 55, 65]) { console.log(`── Knights of ${level}`); show('Thinks', best(THINKS, TRIPS, level)); show('Ignores the clues', best(BLIND, TRIPS, level)); }
  console.log('── What each kind of thinking is worth');
  show('Thinks, packs for what it hears', best({ ...THINKS, pack: 'heard' }, TRIPS));
  for (const [name, h] of [['Never reads a door', { door: 'any' }], ['Never chooses who goes first', { front: 'fresh' }], ['Somebody anyhow goes first', { front: 'any' }], ['Always holds', { answer: 'hold' }], ['Always swaps', { answer: 'swap' }], ['Says anything', { answer: 'any' }]] as const) show(name, best({ ...THINKS, ...h }, TRIPS));
  console.log('── Habits');
  for (const [name, h] of [['Always the left door', { door: 'left' }], ['Always the richer door', { door: 'rich' }], ['Always the poorer door', { door: 'poor' }], ['Always supper', { door: 'supper' }], ['Same one in front', { front: 'first' }]] as const) show(name, best({ ...THINKS, ...h }, TRIPS));
  for (let n = 1; n <= T.floors; n++) show(`Always home after floor ${n}`, tally({ ...THINKS, stop: n }, TRIPS));
  for (let n = 1; n <= T.floors; n++) show(`Ignores clues, home after ${n}`, tally({ ...BLIND, stop: n }, TRIPS));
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
