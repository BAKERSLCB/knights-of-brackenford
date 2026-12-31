// src/knights/delve/tuning.ts — every number in the hole under Barrow Hill, and what moving it does. All of them are first guesses.
//
// Chances are added together, so 0.1 is ten in a hundred. The bots (tests/knights/delveBots.ts) found the tables, and they lean on
// each other: move one and run them again.
import type { PairArmour, PairWeapon } from '../pairs';
import type { Bell, Foe, Loot, Thing } from './types';

export interface FoeNumbers {
  /** How many there are, and what each can take. */
  pack: number; health: number;
  bite: number;
  /** How hard, beside a boar. */
  force: number;
  /** The right thing to hit it with, and the wrong one. The others are neither. */
  weapon: { good: PairWeapon; bad: PairWeapon };
  armour: { good: PairArmour; bad: PairArmour };
  /** What stops it for a while, and for how many rounds. Anything missing only puzzles it. */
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
  /** One place at the hill each season. A rival might stay home. The others want this much health between
   *  them to try the next floor, a little more with somebody to carry. Compare tests/knights/depthBots.ts. */
  shovel: { spring: 2, skip: 0.16, reserve: [0, 13, 16, 19, 23, 26], carrying: 3, swapBelow: 7 },
  /** The floors above the Black Door, and all of them. */
  black: 4, floors: 6,
  /** How much of what was found past the Black Door has to stay there when somebody has to be carried. */
  carry: 0.5,
  /** Going back for somebody: how many floors of it there are, and what they have left when they get up. */
  fetch: { floors: 3, health: 6 },
  /** For each floor: how fierce, and what a plain heap of coins is worth. The step after the Black Door is the frightening one. */
  floor: [{ fierce: 40, pay: 12 }, { fierce: 46, pay: 16 }, { fierce: 52, pay: 24 }, { fierce: 58, pay: 36 }, { fierce: 70, pay: 65 }, { fierce: 84, pay: 110 }],
  loot: { coins: { pay: 1, fierce: 0 }, chest: { pay: 1.6, fierce: 10 }, supper: { pay: 0.5, fierce: 0 } } satisfies Record<Loot, { pay: number; fierce: number }>,
  /** A net can muffle a third of the bells. Another third need a fit leader. Ringing any adds alarm to fierce. A tool or spear takes quiet off instead. */
  bell: { kinds: ['net', 'net', 'lift', 'lift', 'torch', 'spear'] as const satisfies readonly Bell[], alarm: 12, lift: 8, quiet: 6 },
  /** What a hot supper puts back for everybody standing, and a bandage for one of them. */
  supper: { health: 3, wind: 40 }, bandages: 6,
  /** How many more there are of the two that can be heard from the top. */
  local: 7,
  health: 14,
  /** After this many rounds there is one last rush, and one of them stays down. If it was the knight, the next one gets `again` rounds before theirs. */
  rounds: 6, again: 2,
  /** The fight stops to ask at the end of the first round with this much of either of them gone, or after this many. */
  ask: { mine: 0.55, theirs: 0.7, rounds: 3 },
  /** How likely a swing or a bite is to land properly, before anything else is counted. */
  edge: { base: 0.6, min: 0.12, max: 0.92 },
  /** This many points better is worth a whole extra edge. */
  stat: 130,
  step: 2.5,
  /** How much of what lands is the big one. */
  big: 0.36,
  /** Of what doesn't land properly: how much still catches them, and how much puts them on their heels. What is left is a miss, and a
   *  miss is the only thing down there that does nothing. */
  nearly: { blow: { glance: 0.42, shove: 0.34 }, bite: { scrape: 0.42, shove: 0.34 } },
  blow: { deep: { low: 5.6, high: 7.6 }, cut: { low: 3, high: 4.8 }, glance: { low: 1, high: 2 }, shove: 1 },
  bite: { maul: { low: 4.6, high: 6.4 }, bite: { low: 2.2, high: 3.8 }, scrape: 1, /** Breath. */ shove: 20, clang: 8 },
  force: { sword: 1, axe: 1.14, spear: 1.02, mace: 1.08 } satisfies Record<PairWeapon, number>,
  /** How many of the bites that would only just have landed a sword's shield stops. */
  shield: 0.06,
  /** The right weapon and the wrong one, and the same for what they have on. This is what reading the clue is worth. */
  weapon: { good: 0.38, bad: -0.38 }, armour: { good: -0.3, bad: 0.24 },
  /** How many rounds the wrong thing from the shed is looked at for. */
  puzzled: 1,
  /** Hitting something in a net or on its face, how much worse it bites after it has been shoved, and with a torch in its face. */
  held: 0.36, reeling: 0.3, lit: 0.24,
  /** Whoever runs in always lands their first swing, always as the big one, and it takes this much more off. */
  flying: 3,
  /** Whether each of a pack comes this round. One always does. */
  comes: 0.45,
  /** One rush, for everything. Whoever has more left usually wins it: `share` is what all of it against none of it is worth. The right
   *  things help. Whoever loses it goes down, or if it was the knight, this much still comes off the other one. */
  rush: { even: 0.38, share: 1.2, gear: 0.05, stat: 260, wind: -0.1, min: 0.1, max: 0.93, costs: 4 },
  wind: { full: 100, swing: 9, back: 3, low: 30, aim: 0.16, open: 0.12, axe: 1.35, light: 0.85, plate: 1.25, /** Between floors, for whoever was in front and for the others. */ front: 14, rest: 32 },
  /** The boar, the wolves and the bear mind the same things here as in the Beast Pen (src/knights/beasts/tuning.ts): nobody should learn one twice. */
  foes: {
    boar: { pack: 1, health: 23, bite: 0.55, force: 1.4, weapon: { good: 'spear', bad: 'sword' }, armour: { good: 'light', bad: 'mail' }, stops: { net: 3 }, from: 1, often: 3 },
    wolves: { pack: 3, health: 9, bite: 0.55, force: 0.84, weapon: { good: 'sword', bad: 'spear' }, armour: { good: 'mail', bad: 'light' }, stops: { torch: 3 }, runs: true, from: 1, often: 3 },
    bear: { pack: 1, health: 26, bite: 0.5, force: 1.6, weapon: { good: 'axe', bad: 'sword' }, armour: { good: 'light', bad: 'mail' }, stops: { meat: 3 }, from: 1, often: 3 },
    skeletons: { pack: 3, health: 9, bite: 0.5, force: 0.84, weapon: { good: 'mace', bad: 'spear' }, armour: { good: 'mail', bad: 'light' }, stops: {}, from: 1, often: 3 },
    troll: { pack: 1, health: 29, bite: 0.48, force: 1.65, weapon: { good: 'axe', bad: 'mace' }, armour: { good: 'plate', bad: 'light' }, stops: { meat: 3 }, from: 2, often: 3 },
    basilisk: { pack: 1, health: 23, bite: 0.55, force: 1.4, weapon: { good: 'mace', bad: 'spear' }, armour: { good: 'light', bad: 'plate' }, stops: { net: 3 }, from: 2, often: 3 },
    ghost: { pack: 1, health: 23, bite: 0.55, force: 1.4, weapon: { good: 'sword', bad: 'axe' }, armour: { good: 'light', bad: 'mail' }, stops: { torch: 3 }, holy: true, from: 2, often: 3 },
    dragon: { pack: 1, health: 26, bite: 0.52, force: 1.5, weapon: { good: 'spear', bad: 'mace' }, armour: { good: 'mail', bad: 'plate' }, stops: { meat: 3 }, from: 3, often: 3 },
    goose: { pack: 1, health: 25, bite: 0.6, force: 1.5, weapon: { good: 'spear', bad: 'axe' }, armour: { good: 'plate', bad: 'mail' }, stops: { net: 3 }, from: 3, often: 2 },
  } as Readonly<Record<Foe, FoeNumbers>>,
} as const;
