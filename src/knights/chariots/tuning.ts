// src/knights/chariots/tuning.ts — every number in the chariot race, and what moving it does.
//
// Knights are read as their distance from 55, which is about what a house sends. A place is worth roughly one `pos`.
// The kinds were found by the bots (`tests/knights/chariotBots.ts`), so change one and run them again.
import type { CartKind, PartKind } from '../armoury/content';
import type { Feeling } from '../bonds/types';
import type { Ground, HorseKind, Orders, WeaponKind } from './types';

/** What a thing does. Anything left out does nothing. */
export interface Knobs {
  /** How much it takes before it breaks. */
  hull?: number;
  /** Down the straight. */
  pace?: number;
  /** Round the turns: more is less likely to hit the wall, and better at holding the inside. */
  bend?: number;
  /** In a shove. */
  mass?: number;
  /** How quickly the horses tire. Less is better. */
  drain?: number;
  /** Multiplies the chance of hitting the wall, and what it does. Less is better. */
  clip?: number;
  wall?: number;
  /** Something to catch hold of: helps whoever rams it. */
  catch?: number;
  /** Extra damage from ramming somebody, and from anybody touching the hubs. */
  ram?: number;
  hubs?: number;
  /** Multiplies the chance of a pole landing on the crew. Less is better. */
  high?: number;
  /** The same for a shield, against poles and axes. */
  guard?: number;
  /** The share of a ramming a shield takes. */
  brace?: number;
  /** The weapon: the chance that it lands, what it takes off a cart, and what ground it costs them. */
  hit?: number;
  bite?: number;
  tangle?: number;
}

export const CHARIOT_TUNING = {
  even: 55,
  pace: { base: 50, driver: 0.26, /** Ground gained on the straight for each point of pace. */ lead: 0.022, /** For each point the horses have over 60. */ horse: 0.009, /** Luck, either way. */ luck: 0.28 },
  /** The start: nobody is more than this far ahead. */
  grid: 0.5,
  /** How the two on board get on: points on the driver, and on whoever is hitting people. */
  bond: { friends: { drive: 4, hit: 0 }, rivals: { drive: 0, hit: 6 }, notSpeaking: { drive: -9, hit: -9 } } satisfies Record<Feeling, { drive: number; hit: number }>,
  /** Points off a driver on their own, each time they are hit. */
  sore: 5,
  /** The chance of being hurt on the way out of a cart, by how they left it, and for how many weeks. On fresh legs: tired ones are hurt more. Together, about one race day in six. */
  hurt: { chance: { thrown: 0.25, wrecked: 0.08 }, weeks: [1, 3] as const },

  cart: { light: { hull: 9.6, pace: 2.2, bend: 20.7 }, racer: { hull: 10.1, pace: 5.7, bend: 0.2, mass: 10.6 }, war: { hull: 14.3, pace: 0, bend: -5, mass: 17.2 } } as Record<CartKind, Knobs>,
  horse: { fast: { pace: 6.8, drain: 1.32 }, steady: { pace: -3.3, drain: 0.63, mass: 2.4 }, heavy: { pace: -4.2, drain: 1.05, mass: 12.4 } } as Record<HorseKind, Knobs>,
  // Each part costs something and does a lot. A small cheap help is right against everybody, and then nobody needs to look at who they are racing.
  part: { ram: { pace: -2.8, ram: 3.2 }, hubs: { pace: -2.6, hubs: 3.6 }, sides: { pace: -2.4, high: 0.06 }, axle: { pace: -1.6, clip: 0.4, wall: 0.7, catch: 12 } } as Record<PartKind, Knobs>,
  weapon: { pole: { pace: -1.3, hit: 0.76 }, axe: { pace: -1, hit: 0.4, bite: 1.8 }, net: { pace: 0.45, hit: 0.6, tangle: 1.35 }, shield: { pace: -2.4, guard: 0.06, brace: 0.15 } } as Record<WeaponKind, Knobs>,
  /** Added for each step above Plain. To what a thing is good at: what it is bad at stays about as bad. The boards and the shield already stop nearly everything, so better ones are lighter. */
  better: {
    cart: { light: { pace: 0.25, bend: 1.2 }, racer: { pace: 0.6 }, war: { hull: 0.5, mass: 1.2 } } as Record<CartKind, Knobs>,
    horse: { fast: { pace: 0.6 }, steady: { drain: -0.03 }, heavy: { mass: 2 } } as Record<HorseKind, Knobs>,
    part: { ram: { ram: 0.5 }, hubs: { hubs: 0.4 }, sides: { high: -0.02, pace: 0.7 }, axle: { clip: -0.06, wall: -0.05 } } as Record<PartKind, Knobs>,
    weapon: { pole: { hit: 0.05 }, axe: { bite: 0.3 }, net: { tangle: 0.15 }, shield: { guard: -0.02, brace: 0.06, pace: 0.4 } } as Record<WeaponKind, Knobs>,
  },
  /** What each ground does to a kind of horse, and to every turn. */
  ground: {
    firm: { clip: 0, horse: {} },
    fast: { clip: 0, horse: { fast: { pace: 1.5 }, heavy: { drain: 0.1 } } },
    soft: { clip: 0, horse: { fast: { pace: -2 }, heavy: { pace: 2 } } },
    mud: { clip: 0.06, horse: { fast: { pace: -2, drain: 0.1 }, steady: { drain: 0.1 }, heavy: { pace: 1.5 } } },
  } as Record<Ground, { clip: number; horse: Partial<Record<HorseKind, Knobs>> }>,
  /** What a Tired horse starts without, out of 100, for each of the pair. */
  tired: 4,

  /** Relative odds of what a crew does at a turn, by what they were told. `save` changes its mind at halfway. */
  orders: {
    inside: { in: 2.7, wide: 1.3, ram: 0.5 }, hunt: { in: 1.25, wide: 0.7, ram: 2.6 },
    save: { in: 0.5, wide: 2.6, ram: 0.5 }, late: { in: 3.15, wide: 0.5, ram: 0.7 },
  } satisfies Record<Orders | 'late', Record<'in' | 'wide' | 'ram', number>>,
  /** And what they think of it when they get there. */
  sense: { /** Under this, the horses would rather not. */ spent: 35, spentIn: 0.4, spentWide: 2, wider: 0.8, /** Over this, there is no need to rest them. */ fresh: 85, freshWide: 0.7, /** At the last turn nobody is saving anything. */ last: 0.25, /** A cart with this much left stays off the wall. */ frail: 3, frailIn: 0.6, wreckIn: 0.6, wreckWide: 0.5 },

  inside: {
    gain: 1.5, tires: 25.4, /** The dice in who gets there first. */ luck: 45, squeezed: 1.15,
    /** The chance of the wall: for an even driver, for each point they are better, of `bend`, of tired horses, and with something lying there. */
    clip: 0.34, driver: 0.0045, bend: 0.0093, tired: 0.0008, blocked: 0.13, least: 0.03, hurt: 3.95, costs: 0.9,
  },
  wide: { costs: 0.42, rests: 29, /** The chance of finding whatever is lying in it. */ blocked: 0.2 },
  /** Ramming. `wild` is how little the weight decides. A rammer is `open` to anybody cutting inside, and swings at air if they went wide. */
  ram: { tires: 14, luck: 16, strength: 0.75, alone: 8, inside: 26, other: 0, nose: 6.3, dodge: 0.7, dodgeWide: 0.45, hurt: 2.55, weight: 0.043, shoves: 1, gains: 0.53, miss: 0.39, bounce: 0.73, /** The share of their bite the hubs have on somebody squeezed, and on somebody you rammed. */ squeezeHubs: 0.7, ramHubs: 0.6 },
  arms: {
    /** How close is close enough. */ reach: 1.9, /** Each point of whoever is swinging. */ skill: 0.013, /** Each point of Defense in whoever is swung at. */ defense: 0.006,
    /** How often they get a swing in. */ tries: 0.63, hunts: 0.75, throws: 0.6, throwSkill: 0.012,
    /** A pole costs them this, and puts the knight behind out of the cart this often. A second hit always does. */ knock: 0.19, hurl: 0.53, /** A shield's use against an axe, as a share of its use against a pole. */ axeGuard: 0.6,
  },
  /** How often there is a cow, on the second lap. Never in a final. */
  cow: 0.33,
  /** Between a heat and the final: the share of what was lost that comes back. */
  patch: { cart: 0.5, smith: 1, horses: 0.5 },
} as const;
