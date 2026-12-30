// src/knights/delve/tuning.ts — every number in the hole under Barrow Hill, and what moving it does. All of them are first guesses.
//
// Chances are added together, so 0.1 is ten in a hundred. The bots (tests/knights/delveBots.ts) found the tables, and they lean on
// each other: move one and run them again.
import type { PairArmour, PairWeapon } from '../pairs';
import type { Foe, Loot, Thing } from './types';

export interface FoeNumbers {
  /** How many there are, and what each can take. */
  pack: number; health: number;
  bite: number; hurt: { low: number; high: number };
  /** The right thing to hit it with, and the wrong one. The others are neither. */
  weapon: { good: PairWeapon; bad: PairWeapon };
  armour: { good: PairArmour; bad: PairArmour };
  /** What stops it for a while, and for how many rounds. Anything missing does nothing at all. */
  stops: Partial<Readonly<Record<Thing, number>>>;
  /** It is faith that counts, not strength. */
  holy?: boolean;
  /** The last of them runs. */
  runs?: boolean;
  /** The first floor it is found on, and how often beside the others. */
  from: number; often: number;
}

export const DELVE_TUNING = {
  party: 3, bag: 2,
  /** The floors above the Black Door, and all of them. */
  black: 4, floors: 6,
  /** For each floor: how fierce, and what a plain heap of coins is worth. The step after the Black Door is the frightening one. */
  floor: [{ fierce: 40, pay: 12 }, { fierce: 46, pay: 16 }, { fierce: 52, pay: 24 }, { fierce: 58, pay: 36 }, { fierce: 67, pay: 65 }, { fierce: 76, pay: 110 }],
  loot: { coins: { pay: 1, fierce: 0 }, chest: { pay: 1.6, fierce: 7 }, supper: { pay: 0.5, fierce: 0 } } satisfies Record<Loot, { pay: number; fierce: number }>,
  /** What a hot supper puts back for everybody standing, and a bandage for one of them. */
  supper: { health: 3, wind: 40 }, bandages: 6,
  /** How many more there are of the two that can be heard from the top. */
  local: 7,
  health: 14,
  /** It loses interest after this many rounds. */
  rounds: 14,
  hit: { base: 0.6, min: 0.05, max: 0.95 },
  /** This many points better is worth a whole extra hit in every swing. */
  stat: 130,
  step: 2.5,
  hurt: { low: 2, high: 4.4, hard: 4 },
  force: { sword: 1, axe: 1.14, spear: 1.02, mace: 1.08 } satisfies Record<PairWeapon, number>,
  shield: 0.05,
  /** The right weapon and the wrong one, and the same for what they have on. This is what reading the clue is worth. */
  weapon: { good: 0.24, bad: -0.28 }, armour: { good: -0.24, bad: 0.2 },
  /** Hitting something in a net, and how much less it bites with a torch in its face. */
  held: 0.2, lit: 0.22,
  /** Whether each of a pack comes this round. One always does. */
  comes: 0.45,
  wind: { full: 100, swing: 9, back: 3, low: 30, aim: 0.16, open: 0.12, axe: 1.35, light: 0.85, plate: 1.25, /** Between floors, for whoever was in front and for the others. */ front: 14, rest: 32 },
  foes: {
    boar: { pack: 1, health: 19, bite: 0.55, hurt: { low: 2.2, high: 4.6 }, weapon: { good: 'spear', bad: 'sword' }, armour: { good: 'light', bad: 'mail' }, stops: { net: 2, torch: 1 }, from: 1, often: 3 },
    wolves: { pack: 3, health: 7, bite: 0.55, hurt: { low: 1.2, high: 3 }, weapon: { good: 'sword', bad: 'axe' }, armour: { good: 'mail', bad: 'light' }, stops: { meat: 3, torch: 1 }, runs: true, from: 1, often: 3 },
    skeletons: { pack: 3, health: 7, bite: 0.5, hurt: { low: 1.2, high: 3 }, weapon: { good: 'mace', bad: 'spear' }, armour: { good: 'mail', bad: 'light' }, stops: {}, from: 1, often: 3 },
    bear: { pack: 1, health: 21, bite: 0.48, hurt: { low: 3, high: 5.6 }, weapon: { good: 'axe', bad: 'mace' }, armour: { good: 'light', bad: 'mail' }, stops: { net: 2, meat: 3 }, from: 1, often: 3 },
    troll: { pack: 1, health: 24, bite: 0.45, hurt: { low: 3, high: 5.6 }, weapon: { good: 'axe', bad: 'mace' }, armour: { good: 'plate', bad: 'light' }, stops: { meat: 3 }, from: 2, often: 3 },
    basilisk: { pack: 1, health: 19, bite: 0.55, hurt: { low: 2.2, high: 4.6 }, weapon: { good: 'mace', bad: 'spear' }, armour: { good: 'light', bad: 'plate' }, stops: { net: 2, torch: 1 }, from: 2, often: 3 },
    ghost: { pack: 1, health: 19, bite: 0.55, hurt: { low: 2.2, high: 4.6 }, weapon: { good: 'sword', bad: 'axe' }, armour: { good: 'light', bad: 'mail' }, stops: { torch: 1 }, holy: true, from: 2, often: 3 },
    dragon: { pack: 1, health: 22, bite: 0.5, hurt: { low: 2.8, high: 5.4 }, weapon: { good: 'spear', bad: 'sword' }, armour: { good: 'mail', bad: 'plate' }, stops: { meat: 3 }, from: 3, often: 3 },
    goose: { pack: 1, health: 20, bite: 0.6, hurt: { low: 2.6, high: 5.4 }, weapon: { good: 'spear', bad: 'sword' }, armour: { good: 'plate', bad: 'mail' }, stops: { net: 2 }, from: 3, often: 2 },
  } as Readonly<Record<Foe, FoeNumbers>>,
} as const;
