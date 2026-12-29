// The chariot race run over and over: whether any one chariot always wins, whether building for the rivals in front of you helps, what
// each step, ground and crew is worth, and whether every house gets a turn. Used by chariots.test.ts; for the tables, run:
//   CHARIOT_SURVEY=700 npx vite-node tests/knights/chariotBots.ts
// It takes about half a minute a part. CHARIOT_PART picks one: builds, field, steps, crews or days.
import { ORDERS, type Order } from '../../src/knights/people';
import { branch } from '../../src/knights/people/roll';
import {
  anyBuild, creditsOf, HORSE_KINDS, ORDERS_GIVEN, plainBuild, runMeeting, runRace, turnout, WEAPON_KINDS, type Build, type Entrant, type Ground, type Race, type Step,
} from '../../src/knights/chariots';
import { CART_KINDS, PART_KINDS } from '../../src/knights/armoury/content';
import type { StyleId } from '../../src/knights/rivals/styles';
import type { Feeling } from '../../src/knights/bonds/types';
import { hired, plain } from './meleeBots';

export const HOUSES: readonly StyleId[] = ['soup', 'hedge', 'cows', 'noon', 'bills', 'moon', 'blunt'];
/** All 432 that can be built from Plain things and a matching pair. */
export const BUILDS: readonly Build[] = CART_KINDS.flatMap((c) => HORSE_KINDS.flatMap((h) => PART_KINDS.flatMap((p) => WEAPON_KINDS.flatMap((w) => ORDERS_GIVEN.map((o) => plainBuild(c, h, p, w, o))))));
export const partsOf = (b: Build): string[] => [b.cart.kind, b.horses[0].kind, b.part!.kind, b.weapon!.kind === 'shield' ? 'shield' : b.weapon!.kind, b.orders];
export const buildName = (b: Build): string => partsOf(b).join(' ');
export const allAt = (b: Build, step: Step): Build => ({ ...b, cart: { ...b.cart, step }, horses: [{ ...b.horses[0], step }, { ...b.horses[1], step }], part: b.part && { ...b.part, step }, weapon: b.weapon && { ...b.weapon, step } });

const LEVEL = 55, CREW = new Map<string, [Entrant['driver'], Entrant['behind']]>();
/** Two knights with 55 in everything. */
export const even = (id: string): Pick<Entrant, 'driver' | 'behind'> => { let c = CREW.get(id); if (!c) CREW.set(id, c = [plain(`${id} d`, LEVEL), plain(`${id} b`, LEVEL)]); return { driver: c[0], behind: c[1] }; };
export const entrant = (id: string, build: Build, more: Partial<Entrant> = {}): Entrant => ({ id, ...even(id), build, ...more });
/** Three houses and what they brought. Lord Grubb has seen yours. */
export const field = (i: number, mine?: Build): Entrant[] => branch(i, 'field').shuffle(HOUSES).slice(0, 3).map((h) => entrant(h, turnout(i, h, mine)));
export const won = (r: Race): string => r.carts[r.places![0]!]!.who.id;

/** How often `me` wins `n` races, each against three houses. A fair share is a quarter. */
export function share(n: number, me: (i: number) => Entrant, opts: { rivals?: (i: number, mine: Build) => readonly Entrant[]; ground?: Ground; from?: number } = {}): number {
  let wins = 0;
  for (let i = 0; i < n; i++) { const at = i + (opts.from ?? 0), e = me(at); if (won(runRace({ seed: at * 104729 + 7, entrants: [e, ...(opts.rivals ?? field)(at, e.build)], ...(opts.ground ? { ground: opts.ground } : {}) })) === e.id) wins++; }
  return wins / n;
}
export interface BuildRow { build: Build; win: number }
/** Each build meets its own rivals, so that one odd set of them can't lean on every row. */
export const rankBuilds = (n: number, from = 0): BuildRow[] => BUILDS.map((build, i) => ({ build, win: share(n, () => entrant('me', build), { from: from + i * 500 }) })).sort((a, b) => b.win - a.win);
/** The best of the best, raced again on other seeds: whoever comes top of 432 the first time was partly lucky. */
export const again = (rows: readonly BuildRow[], n: number): BuildRow[] => rows.map(({ build }) => ({ build, win: share(n, () => entrant('me', build), { from: 5e6 }) })).sort((a, b) => b.win - a.win);
/** The average of every build with each thing in it. */
export function partShares(rows: readonly BuildRow[]): Record<string, number> {
  const sum: Record<string, [number, number]> = {};
  for (const { build, win } of rows) for (const p of partsOf(build)) { const s = sum[p] ??= [0, 0]; s[0] += win; s[1]++; }
  return Object.fromEntries(Object.entries(sum).map(([k, [a, n]]) => [k, a / n]));
}
/** The best there is against these three in particular, and how the best all-round build does against the same ones. */
export function builtForThem(fields: number, all: Build, choices: readonly Build[]): { own: number; usual: number } {
  let own = 0, usual = 0;
  for (let f = 0; f < fields; f++) {
    const them = (_: number, mine: Build): Entrant[] => field(f + 9000, mine), rate = (b: Build, n: number, from: number): number => share(n, () => entrant('me', b), { rivals: them, from });
    const some = choices.map((b) => ({ b, w: rate(b, 90, 1) })).sort((a, b) => b.w - a.w).slice(0, 14), best = some.map(({ b }) => ({ b, w: rate(b, 600, 5000) })).sort((a, b) => b.w - a.w)[0]!.b;
    own += rate(best, 500, 90_000); usual += rate(all, 500, 90_000);
  }
  return { own: own / fields, usual: usual / fields };
}
/** `n` days of all eight houses, with yours bringing anything. Wins of the day by house, and what the races were like. */
export function days(n: number, builds?: (i: number) => Build): { wins: Record<string, number>; wrecked: number; thrown: number; anyWreck: number; short: number; fewest: number; under3: number } {
  const wins: Record<string, number> = {}; let races = 0, wrecked = 0, thrown = 0, anyWreck = 0, short = 0, fewest = 99, under3 = 0, crews = 0;
  for (let i = 0; i < n; i++) {
    const mine = builds?.(i) ?? anyBuild(branch(i, 'mine')), m = runMeeting({ seed: i * 7919 + 3, entrants: [entrant('me', mine), ...HOUSES.map((h) => entrant(h, turnout(i, h, mine)))] });
    wins[m.places[0]!] = (wins[m.places[0]!] ?? 0) + 1 / n; if ((m.final?.carts.length ?? 0) < 4) short++;
    for (const r of [...m.heats, ...(m.final ? [m.final] : [])]) {
      const out = r.carts.filter((c) => c.out !== null).length; races++; wrecked += out; anyWreck += out ? 1 : 0; thrown += r.carts.filter((c) => c.alone).length;
      r.carts.forEach((_, c) => { const x = creditsOf(r, c).length; crews++; fewest = Math.min(fewest, x); if (x < 3) under3++; });
    }
  }
  return { wins, wrecked: wrecked / races, thrown: thrown / races, anyWreck: anyWreck / races, short: short / n, fewest, under3: under3 / crews };
}
export const crew = (i: number, driver?: Order, behind?: Order, bond?: Feeling): Partial<Entrant> => ({ driver: hired('my d', i * 7 + 1, driver), behind: hired('my b', i * 11 + 2, behind), ...(bond ? { bond } : {}) });
const hiredField = (i: number, mine: Build): Entrant[] => field(i, mine).map((e, j) => ({ ...e, driver: hired(`${e.id} d`, i * 31 + j), behind: hired(`${e.id} b`, i * 37 + j + 9) }));
export const crewShare = (n: number, of: (i: number) => Partial<Entrant>): number => share(n, (i) => entrant('me', anyBuild(branch(i, 'mine')), of(i)), { rivals: hiredField });

const asked = Number(process.env['CHARIOT_SURVEY'] ?? 0);
if (asked) {
  const part = process.env['CHARIOT_PART'], on = (name: string): boolean => !part || part === name, pc = (v: number): string => `${(v * 100).toFixed(1)}%`;
  const any = (i: number): Build => anyBuild(branch(i, 'mine'));
  if (on('builds') || on('field')) {
    const rows = rankBuilds(on('builds') ? asked : 150);
    if (on('builds')) {
      console.log('best', rows.slice(0, 10).map((r) => `${pc(r.win)} ${buildName(r.build)}`).join('\n     '), '\nworst', rows.slice(-3).map((r) => `${pc(r.win)} ${buildName(r.build)}`).join('\n     '));
      console.log('those again, on other seeds', again(rows.slice(0, 20), 4000).slice(0, 10).map((r) => `${pc(r.win)} ${buildName(r.build)}`).join('\n     '));
      console.log('each thing', Object.entries(partShares(rows)).map(([k, v]) => `${k} ${pc(v)}`).join('  '));
    }
    if (on('field')) { const r = builtForThem(24, again(rows.slice(0, 20), 2500)[0]!.build, rows.slice(0, 160).map((x) => x.build)); console.log(`built for the three in front ${pc(r.own)}, best all-round ${pc(r.usual)}`); }
  }
  if (on('steps')) {
    const n = asked * 30;
    for (const s of [0, 1, 2] as const) console.log(['Plain', 'Fine', 'Master'][s], pc(share(n, (i) => entrant('me', allAt(any(i), s)), { rivals: (i) => field(i) })));
    for (const [slot, up] of Object.entries({ cart: (b) => ({ ...b, cart: allAt(b, 2).cart }), horses: (b) => ({ ...b, horses: allAt(b, 2).horses }), part: (b) => ({ ...b, part: allAt(b, 2).part }), weapon: (b) => ({ ...b, weapon: allAt(b, 2).weapon }) } as Record<string, (b: Build) => Build>)) console.log(`only a Master ${slot}`, pc(share(n, (i) => entrant('me', up(any(i))), { rivals: (i) => field(i) })));
    console.log('nothing bolted on', pc(share(n, (i) => entrant('me', { ...any(i), part: null }), { rivals: (i) => field(i) })), 'empty hands', pc(share(n, (i) => entrant('me', { ...any(i), weapon: null }), { rivals: (i) => field(i) })));
    for (const ground of ['firm', 'fast', 'soft', 'mud'] as const) console.log(ground.padEnd(5), HORSE_KINDS.map((h) => `${h} ${pc(share(n, (i) => entrant('me', { ...any(i), horses: [{ kind: h }, { kind: h }] }), { ground, rivals: (i) => field(i) }))}`).join('  '));
    console.log('both horses Tired', pc(share(n, (i) => { const b = any(i); return entrant('me', { ...b, horses: [{ ...b.horses[0], tired: true }, { ...b.horses[1], tired: true }] }); }, { rivals: (i) => field(i) })));
  }
  if (on('crews')) {
    const n = asked * 8;
    for (const o of ORDERS) console.log(o.padEnd(10), 'drives', pc(crewShare(n, (i) => crew(i, o))), 'behind', pc(crewShare(n, (i) => crew(i, undefined, o))));
    console.log('Squire + Berserker', pc(crewShare(n, (i) => crew(i, 'Squire', 'Berserker'))), 'the other way round', pc(crewShare(n, (i) => crew(i, 'Berserker', 'Squire'))));
    for (const b of [undefined, 'friends', 'rivals', 'notSpeaking'] as const) console.log(b ?? 'get on well enough', pc(crewShare(n, (i) => crew(i, undefined, undefined, b))));
    console.log('better by', [-10, -5, 0, 5, 10, 20].map((d) => `${d}: ${pc(share(n, (i) => entrant('me', any(i), { driver: plain('d', LEVEL + d), behind: plain('b', LEVEL + d) })))}`).join('  '));
  }
  if (on('days')) console.log(days(asked * 15));
}
