// src/knights/beasts/types.ts — the words a beast fight is written in. Plain data: no DOM, no art, no dice.
import type { PairFighter, PairWeapon } from '../pairs';

export const BEAST_KINDS = ['boar', 'wolves', 'bear'] as const;
export type BeastKind = (typeof BEAST_KINDS)[number];
/** What this one is like. It changes the right answer, and it's on show before anything is chosen. */
export const BEAST_MOODS = ['hungry', 'jumpy', 'scarred', 'young'] as const;
export type BeastMood = (typeof BEAST_MOODS)[number];
export interface Beast {
  kind: BeastKind;
  mood: BeastMood;
  /** How good it is, on the same scale as a knight's stats. */
  fierce: number;
  /** The Bell Ringers' bill, printed when the season opens. Never updated between riders. */
  gerald?: GeraldCard;
}

export type Trick = 'net' | 'meat' | PairWeapon;
export interface GeraldCard {
  wins: number; draws: number;
  learned?: { season: number; name: string; trick: Trick };
}

/** Whoever goes in, with what they came with. The same as for a fight on foot. */
export type Hunter = PairFighter;

export const STANCES = ['stand', 'move', 'at'] as const;
export type Stance = (typeof STANCES)[number];
/** One thing to help. */
export const HELPS = ['net', 'torch', 'meat'] as const;
export type Help = (typeof HELPS)[number];
export interface BeastPlan { stance: Stance; help: Help }

/** One animal: a boar and a bear come alone, wolves come in threes. */
export interface Animal {
  health: number;
  full: number;
  /** Rounds it will still be in the net, or at the meat. */
  held: number;
  /** Ran for it. */
  gone: boolean;
}

/** The choices made before the fight, and `wind`, which is what they cost. */
export type BeastWhy = 'weapon' | 'shield' | 'armour' | 'stance' | 'help' | 'wind' | 'remembered';

export type BeastAct =
  /** The net or the meat goes in. `holds` is for how many rounds, or 0 if it didn't work. */
  | { is: 'help'; on: number; holds: number; /** Only if it would have worked last time. */ dodged?: true }
  | {
    is: 'lunge'; by: number;
    /** What it took off. Nothing if it missed. */
    hurt: number;
    /** What the knight has left after it. */
    left: number;
    hard: boolean; floored: boolean;
    /** Armour took most of it. */
    turned: boolean;
    /** The choice it would have gone differently without. Null when it was only luck. */
    because: BeastWhy | null;
  }
  | {
    is: 'strike'; on: number; hurt: number; left: number; hard: boolean; killed: boolean;
    /** It ran on to a spear that was waiting for it. */
    set: boolean;
    because: BeastWhy | null;
  }
  | { is: 'flee'; by: number };

/** Everything in one round, in the order it should be shown. */
export interface BeastRound {
  number: number;
  acts: readonly BeastAct[];
  /** The knight's breath as it ends. */
  wind: number;
}

export type BeastEnd = 'killed' | 'fled' | 'mauled' | 'time' | 'bowed';
export interface BeastVerdict { won: boolean; by: BeastEnd }

export interface BeastSetup { seed: number; beast: Beast; who: Hunter; plan: BeastPlan }
export interface BeastFight extends BeastSetup {
  /** What the knight can still take. */
  readonly health: number;
  readonly full: number;
  /** Breath, from 0 to 100. */
  readonly wind: number;
  readonly pack: readonly Animal[];
  readonly rounds: readonly BeastRound[];
  /** Null until it is decided. */
  readonly verdict: BeastVerdict | null;
}
