// src/knights/pairs/types.ts — the words a pairs fight is written in. Plain data: no DOM, no art, no dice.
import type { StatId } from '../../art/knights/roster';
import type { Side, Step } from '../../match/joust';
import type { FootKind, Kinds } from '../armoury';
import type { Feeling } from '../bonds';

export type { Side };

/** The most on a side. One each is a fight too: the orders then have nobody to apply to. */
export const PAIR = 2;

/** What can be carried. The pole and the net are for chariots. */
export const PAIR_WEAPONS = ['sword', 'axe', 'spear', 'mace'] as const satisfies readonly FootKind[];
export type PairWeapon = (typeof PAIR_WEAPONS)[number];
export const PAIR_ARMOURS = ['light', 'mail', 'plate'] as const satisfies readonly Kinds['armour'][];
export type PairArmour = (typeof PAIR_ARMOURS)[number];

/** How they fight while both are up: two on one, one each, or back to back. */
export const WAYS_TO_FIGHT = ['both', 'each', 'backs'] as const;
export type WayToFight = (typeof WAYS_TO_FIGHT)[number];
/** What whoever is left does when the other goes down. */
export const IF_DOWN = ['fetch', 'leave', 'yield'] as const;
export type IfDown = (typeof IF_DOWN)[number];
/** How somebody fights with nobody beside them: straight in, waiting to hit back, or tiring them out. Each beats one and loses to another. */
export const STANCES = ['rush', 'wait', 'wear'] as const;
export type Stance = (typeof STANCES)[number];
/** What a side is told. `stance` is for one against one, where there is nobody for the rest to be about: then `yield` means stopping when they are nearly done, and anything else means fighting on. */
export interface Orders { way: WayToFight; down: IfDown; stance?: Stance }
/** What a side actually did in one exchange. */
export type Doing = WayToFight | IfDown;

/** One thing somebody fights with or in. `id` is which of a house's it is, if it owns it. */
export interface FootPiece<K extends string> { kind: K; step?: Step; id?: string }
export interface FootKit { weapon: FootPiece<PairWeapon>; armour: FootPiece<PairArmour> }

/** One of a pair, and what they came with. The house may own any of it, or it may be the old set. */
export interface PairFighter {
  id: string;
  name: string;
  house: string;
  stats: Readonly<Record<StatId, number>>;
  weapon: { kind: PairWeapon; step?: Step };
  armour: { kind: PairArmour; step?: Step };
  /** Hurt from an earlier round today that hasn't gone yet. */
  hurt?: number;
}

export interface PairMan {
  who: PairFighter;
  side: Side;
  /** How much they can still take. At nothing they are on the floor. */
  health: number;
  full: number;
  /** Breath, from 0 to 100. */
  wind: number;
  /** Times they went down. */
  falls: number;
  /** Times they were hit while they lay there. */
  kicked: number;
  /** Who dragged them back up, if anybody did. It only happens once. */
  fetchedBy: string | null;
  /** Rivals floored. */
  floored: number;
}

/** The choices made before the fight, and `wind`, which is what they cost. */
export type Because = 'weapon' | 'shield' | 'armour' | 'way' | 'down' | 'wind' | 'stance';
/** The choice that decided something, and whose it was. */
export interface Reason { why: Because; side: Side }

export interface PairBlow {
  by: string;
  on: string;
  /** What it took off. Nothing if it missed. */
  hurt: number;
  /** What they have left after it. */
  left: number;
  hard: boolean;
  floored: boolean;
  /** Armour took most of it. */
  turned: boolean;
  /** Straight back at whoever has just missed. Only in one against one. */
  counter?: true;
  /** The choice it would have gone differently without. Null when it was only a good swing or a bad one. */
  because: Reason | null;
}
/** Somebody went back for the other one. Whether it worked is `up`. */
export interface Fetch { by: string; on: string; up: boolean }

/** Everything that happened in one exchange, in the order it should be shown: fetches, blows, then boots. */
export interface Exchange {
  number: number;
  did: Readonly<Record<Side, Doing>>;
  fetches: readonly Fetch[];
  blows: readonly PairBlow[];
  /** Whoever was left lying there, and who put the boot in. */
  boots: readonly { by: string; on: string }[];
  /** Everybody's breath as it ends, by id. */
  wind: Readonly<Record<string, number>>;
}

export type PairsWonBy = 'floored' | 'yield' | 'judges';
export interface PairsVerdict { winner: Side; by: PairsWonBy }

export interface PairsSide { team: readonly PairFighter[]; orders: Orders; /** How the two of them get on. */ feeling?: Feeling | null }
export interface PairsSetup { seed: number; left: PairsSide; right: PairsSide }

export interface PairsFight {
  readonly seed: number;
  readonly orders: Readonly<Record<Side, Orders>>;
  readonly feeling: Readonly<Record<Side, Feeling | null>>;
  /** Your two, then theirs. */
  readonly men: readonly PairMan[];
  readonly exchanges: readonly Exchange[];
  /** Null until it is decided. */
  readonly verdict: PairsVerdict | null;
}
