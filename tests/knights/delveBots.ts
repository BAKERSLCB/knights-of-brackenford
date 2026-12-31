// The hole under Barrow Hill, gone down over and over: whether reading the clues is worth it, whether holding and swapping well is, and
// whether any one habit or set of gear beats thinking. Used by delve.test.ts. For the tables in docs/knights/delve.md, about a minute:
//   DELVE_SURVEY=1500 npx vite-node tests/knights/delveBots.ts
import { costOf, FOES, holeOf, startTrip, suits, THINGS, DELVE_TUNING as T, type Answer, type Door, type Foe, type Trip } from '../../src/knights/delve';
import { delvePace, filmFloor, type DelveFilm } from '../../src/knights/delve/screen/film';
import { PAIR_ARMOURS, PAIR_WEAPONS } from '../../src/knights/pairs';
import { someone } from '../../src/labs/knights/delve/state';
import { best, BLIND, FIRST, PACKINGS, PRESSES, party, playOn, tally, THINKS, trip, USUAL, worth, type Habit, type Kit, type Tally } from './delvePlay';
export * from './delvePlay';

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
