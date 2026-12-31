// src/knights/beasts/tuning.ts — every number in a beast fight, and what moving it does.
//
// Chances are added together, so 0.1 is ten in a hundred. The `fit`, `caught`, `guard`, `takes` and `shy` tables were found by the
// survey (tests/knights/beastsBots.ts): they lean on each other, so move one and run it again.
import type { PairArmour, PairWeapon } from '../pairs';
import type { BeastKind, BeastMood, Help, Stance } from './types';

export interface KindNumbers {
  /** How many there are, and what each can take. */
  pack: number; health: number;
  /** The chance it gets hold of somebody, before anything else is counted. */
  bite: number;
  hurt: { low: number; high: number };
  /** Landing a blow on it with each weapon. */
  fit: Readonly<Record<PairWeapon, number>>;
  /** Being caught by it in each armour, and what the armour takes off. */
  caught: Readonly<Record<PairArmour, number>>;
  soak: Readonly<Record<PairArmour, number>>;
  /** Being caught by it, for how somebody fights. */
  guard: Readonly<Record<Stance, number>>;
  /** The chance a net holds it or it stops to eat, and for how many rounds. */
  takes: Readonly<Record<Exclude<Help, 'torch'>, number>>;
  holds: Readonly<Record<Exclude<Help, 'torch'>, number>>;
  /** How much less it catches somebody with a torch burning. */
  shy: number;
}
export interface MoodNumbers { bite?: number; health?: number; /** Added to `takes`. */ meat?: number; net?: number; /** Rounds longer it eats for. */ eats?: number; /** Added to `shy`. */ shy?: number; /** Taken off every hit from a point or an edge. */ hide?: number; fit?: Partial<Readonly<Record<PairWeapon, number>>> }

export const BEASTS_TUNING = {
  /** The handlers rope it after this many rounds, and nobody has won. */
  rounds: 14,
  /** What a knight can take. */
  health: 14,
  hit: { base: 0.6, min: 0.05, max: 0.95 },
  /** This many points better than the beast is worth a whole extra hit in every swing. Lower makes better knights win more. */
  stat: 150,
  /** Points that each step of a weapon or armour is worth. */
  step: 2.5,
  /** What a blow takes off, and from where it's a hard one. */
  hurt: { low: 2, high: 4.4, hard: 4 },
  /** The net or the meat goes in now, so the first rush is always met without it. */
  helps: 2,
  /** Hitting something that is tangled up or eating. */
  held: 0.22,
  force: { sword: 1, axe: 1.4, spear: 1.05, mace: 1.1 } satisfies Record<PairWeapon, number>,
  shield: 0.08,
  /** What a second and third way of not being caught are worth beside the best one. Higher makes one careful build beat everything. */
  dodges: 0.4,
  /** A spear held still, and something running straight at it: how often it does the work itself, and how hard. */
  set: { chance: 0.14, force: 1.2 },
  at: { hit: 0.05, force: 1.15 },
  /** Whether each wolf comes this round. One always does. */
  comes: { stand: 0.35, move: 0.5, at: 0.45, torch: -0.12 },
  wind: { full: 100, swing: 9, back: 3, rest: 3, piety: 0.06, low: 30, aim: 0.16, open: 0.12, axe: 1.35, move: 1.2, light: 0.85, plate: 1.25 },
  /** A day of it. `guess` is the fights behind the chance on the page, and `look` behind a rival's own, which are for somebody this good (`usual`) against a beast as good as they are. `misjudge` is how far out a rival can be about each way of doing it: higher makes them choose worse. */
  day: { guess: 60, look: 60, usual: 60, misjudge: 0.12 },
  /** On the tour. `turns` is what a fight teaches, and `hurt` the chance that being mauled means a week in the infirmary. */
  tour: { turns: 4, hurt: 0.35 },
  /** How good the beast is in a house's second season, how much better each season after, and where it stops. The same scale as a knight's stats. */
  fierce: { from: 52, each: 1, most: 62 },
  /** Lady Blunt's champion. Eight short bouts. One defence at a time, against a trick that worked last year. */
  gerald: { rounds: 8, fiercer: 14, ducks: 0.35, parries: 0.08, founders: 2 },
  kinds: {
    boar: {
      pack: 1, health: 21, bite: 0.63, hurt: { low: 2.4, high: 5 },
      fit: { sword: 0.04, axe: -0.09, spear: 0.03, mace: 0.01 }, caught: { light: -0.21, mail: 0.04, plate: 0.09 }, soak: { light: 0, mail: 0.8, plate: 1.4 },
      guard: { stand: -0.02, move: -0.19, at: 0.12 }, takes: { net: 0.68, meat: 0.55 }, holds: { net: 2, meat: 1 }, shy: 0.06,
    },
    wolves: {
      pack: 3, health: 8, bite: 0.82, hurt: { low: 1.2, high: 3 },
      fit: { sword: 0.09, axe: -0.1, spear: 0, mace: 0.02 }, caught: { light: -0.24, mail: 0.06, plate: 0.12 }, soak: { light: 0, mail: 0.9, plate: 0.9 },
      guard: { stand: -0.05, move: -0.08, at: 0.13 }, takes: { net: 0.79, meat: 0.6 }, holds: { net: 2, meat: 2 }, shy: 0.09,
    },
    bear: {
      pack: 1, health: 23, bite: 0.43, hurt: { low: 3, high: 6 },
      fit: { sword: 0.01, axe: -0.06, spear: 0.06, mace: 0 }, caught: { light: -0.11, mail: 0.01, plate: 0.02 }, soak: { light: 0, mail: 0.7, plate: 1.3 },
      guard: { stand: 0.01, move: -0.15, at: 0.04 }, takes: { net: 0.95, meat: 0.56 }, holds: { net: 1, meat: 2 }, shy: 0.04,
    },
  } as Readonly<Record<BeastKind, KindNumbers>>,
  moods: {
    hungry: { bite: 0.04, meat: 0.25, eats: 1 },
    jumpy: { bite: 0.03, shy: 0.15, net: -0.1 },
    scarred: { bite: -0.05, hide: 0.6 },
    young: { health: 0.92, fit: { axe: -0.08, mace: -0.08 } },
  } as Readonly<Record<BeastMood, MoodNumbers>>,
} as const;
