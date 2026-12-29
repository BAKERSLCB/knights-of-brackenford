// src/knights/chariots/works.ts — what a chariot adds up to: seven choices and the ground, made into the numbers a race runs on.
import { CHARIOT_TUNING as T, type Knobs } from './tuning';
import type { Build, Cart, Entrant, Fighter, Ground, HorseKind, Step } from './types';

export type Works = Required<Knobs>;
/** These multiply, and everything else adds up. */
const TIMES: readonly (keyof Knobs)[] = ['clip', 'wall', 'high', 'guard'];
const NOTHING: Works = { hull: 0, pace: 0, bend: 0, mass: 0, drain: 0, clip: 1, wall: 1, catch: 0, ram: 0, hubs: 0, high: 1, guard: 1, brace: 0, hit: 0, bite: 0, tangle: 0 };

const put = (on: Works, k: Knobs, share = 1): void => {
  for (const what of Object.keys(k) as (keyof Knobs)[]) { if (TIMES.includes(what)) on[what] *= k[what]!; else on[what] += k[what]! * share; }
};
/** One thing at its step. */
const knobs = (plain: Knobs, better: Knobs, step: Step = 0): Knobs => {
  if (!step) return plain;
  const out: Record<string, number> = { ...plain };
  for (const [what, by] of Object.entries(better) as [string, number][]) out[what] = (out[what] ?? 0) + by * step;
  return out;
};
export const horseKnobs = (kind: HorseKind, step?: Step): Knobs => knobs(T.horse[kind], T.better.horse[kind], step);

const made = new Map<string, Works>();
/** A build on this ground. The same one is only worked out once. */
export function worksOf({ cart, horses, part, weapon }: Build, ground: Ground = 'firm'): Works {
  const key = `${ground} ${[cart, ...horses, part, weapon].map((x) => (x ? `${x.kind}${x.step ?? 0}` : '-')).join(' ')}`, was = made.get(key);
  if (was) return was;
  const w = { ...NOTHING };
  put(w, knobs(T.cart[cart.kind], T.better.cart[cart.kind], cart.step));
  for (const h of horses) { put(w, horseKnobs(h.kind, h.step), 0.5); put(w, T.ground[ground].horse[h.kind] ?? {}, 0.5); }
  if (part) put(w, knobs(T.part[part.kind], T.better.part[part.kind], part.step));
  if (weapon) put(w, knobs(T.weapon[weapon.kind], T.better.weapon[weapon.kind], weapon.step));
  made.set(key, w);
  return w;
}

/** How good a knight is with the reins, in the same points as a stat. */
export const asDriver = ({ stats: s }: Pick<Fighter, 'stats'>): number => (s.speed + s.piety) / 2;
/** How hard they hit from the back of a cart. */
export const hitting = ({ stats: s }: Pick<Fighter, 'stats'>): number => (s.strength + s.melee) / 2;
/** How good a knight is standing behind: hitting people, and staying on. */
export const asBehind = (k: Pick<Fighter, 'stats'>): number => hitting(k) * 0.75 + k.stats.defense * 0.25;

const bondOf = ({ bond }: Entrant): { drive: number; hit: number } => (bond ? T.bond[bond] : { drive: 0, hit: 0 });
export const drive = ({ who, alone, hurt }: Pick<Cart, 'who' | 'alone' | 'hurt'>): number => asDriver(who.driver) + bondOf(who).drive - (alone ? hurt * T.sore : 0);
export const arm = ({ who }: Pick<Cart, 'who'>): number => hitting(who.behind) + bondOf(who).hit;
export const pace = (c: Cart, w: Works): number => T.pace.base + (drive(c) - T.even) * T.pace.driver + w.pace;
export const mass = (c: Cart, w: Works): number => w.mass + (c.alone ? -T.ram.alone : (arm(c) - T.even) * T.ram.strength);
/** The chance of hitting the wall when cutting inside, before anything clever is bolted on. */
export const wallChance = (c: Pick<Cart, 'who' | 'alone' | 'hurt' | 'horse'>, w: Works, ground: Ground, blocked: boolean): number => {
  const I = T.inside;
  return I.clip - (drive(c) - T.even) * I.driver - w.bend * I.bend + (100 - c.horse) * I.tired + (blocked ? I.blocked : 0) + T.ground[ground].clip;
};
export const atLeast = (p: number): number => Math.max(T.inside.least, p);

/** The six bars, 0 to 100 each. They only have to put two chariots in the right order: a race never looks at them. */
export const BARS = ['speed', 'stay', 'corners', 'tough', 'ram', 'fight'] as const;
export type Bar = (typeof BARS)[number];
export function barsOf(who: Entrant, ground: Ground = 'firm'): Record<Bar, number> {
  const w = worksOf(who.build, ground), c: Cart = { who, pos: 0, horse: 100, hull: w.hull, full: w.hull, hurt: 0, alone: false, nets: 1, out: null };
  const swing = (arm(c) - T.even) * 1.2, kind = who.build.weapon?.kind, tired = who.build.horses.filter((h) => h.tired).length * T.tired;
  const raw: Record<Bar, number> = {
    speed: (pace(c, w) - 40) * 3.6,
    stay: 135 - w.drain * 72 - tired,
    corners: 100 - atLeast(wallChance(c, w, ground, false)) * w.clip * 190,
    tough: w.hull * 4.6 + (1 - w.high) * 26 + (1 - w.guard) * 28 + (who.behind.stats.defense - T.even) * 0.3,
    ram: 18 + mass(c, w) * 1.2 + w.ram * 10 + w.hubs * 4,
    fight: !kind || kind === 'shield' ? 8 : swing + { pole: w.hit * 100, axe: 12 + w.hit * 40 + w.bite * 14, net: w.tangle * 40 }[kind],
  };
  for (const b of BARS) raw[b] = Math.round(Math.max(4, Math.min(100, raw[b])));
  return raw;
}
