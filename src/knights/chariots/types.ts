// src/knights/chariots/types.ts — the words a chariot race is written in. Plain data: no DOM, no art, no dice.
import type { CartKind, PartKind } from '../armoury/content';
import type { Step, KindOf } from '../../match/joust';
import type { Feeling } from '../bonds/types';
import type { Fighter } from '../melee/types';

export type { Fighter, Step };

/** Three laps with a turn at each end. */
export const LAPS = 3;
export const TURNS = LAPS * 2;
/** How many race at once. A final can have fewer, if somebody qualified in pieces. */
export const GRID = 4;

export type HorseKind = KindOf<'horse'>;
/** What the knight behind can be given. The shield is the big one from the joust. */
export const WEAPON_KINDS = ['pole', 'axe', 'net', 'shield'] as const;
export type WeaponKind = (typeof WEAPON_KINDS)[number];
/** What the crew are told before the start. They follow it most of the time. */
export const ORDERS_GIVEN = ['inside', 'hunt', 'save'] as const;
export type Orders = (typeof ORDERS_GIVEN)[number];

/** The state of the ground. Left out, it is firm. */
export const GROUNDS = ['firm', 'fast', 'soft', 'mud'] as const;
export type Ground = (typeof GROUNDS)[number];

/** One thing, and how well made it is. Without a step it's Plain. `id` is for whoever has to mend it. The race never looks. */
export interface Fitted<K extends string> { kind: K; step?: Step; id?: string }
/** `tired` is a horse that came to the start with less to give. */
export interface Harnessed extends Fitted<HorseKind> { tired?: true }

export interface Build {
  cart: Fitted<CartKind>;
  /** They don't have to match. A pair pulls like the average of the two. */
  horses: readonly [Harnessed, Harnessed];
  /** What is bolted on. Null is a cart with nothing on it. */
  part: Fitted<PartKind> | null;
  /** Null is empty hands. */
  weapon: Fitted<WeaponKind> | null;
  orders: Orders;
}

/** One house's chariot, as it is entered. */
export interface Entrant {
  /** Whose it is. Nobody races against themselves, so it's never the same twice in one race. */
  id: string;
  driver: Fighter;
  behind: Fighter;
  /** How the two on board get on. */
  bond?: Feeling;
  build: Build;
  /** What a heat left of it, for the final. Missing is as good as new. */
  worn?: { hull: number; horse: number };
}

/** What a crew does at a turn. */
export type Line = 'in' | 'wide' | 'ram';
export type Lane = 'in' | 'wide';

/** What made something happen: one of the seven choices, or the ground everybody has to race on. */
export type Cause = 'driver' | 'behind' | 'cart' | 'horses' | 'part' | 'weapon' | 'orders' | 'ground';

/**
 * Everything that can happen. `who` did it, and `on` is who it was done to.
 * On the straight: `up` and `down` (a place gained or lost), `struck`, `thrown` (the knight behind is out of the cart), `chopped`,
 * `netted`, `blocked`. At a turn: `clean`, `clipped`, `wreckage`, `cow`, `squeezed`, `rested`, `rammed`, `bounced`, `missed`, `spiked`.
 * And `wrecked`, at either.
 */
export type Happening =
  | 'up' | 'down' | 'struck' | 'thrown' | 'chopped' | 'netted' | 'blocked'
  | 'clean' | 'clipped' | 'wreckage' | 'cow' | 'squeezed' | 'rested' | 'rammed' | 'bounced' | 'missed' | 'spiked' | 'wrecked';

/** The choice behind a moment: which one, whose it was, and whether it did them any good. Carts are by their place on the grid. */
export interface Credit { cause: Cause; of: number; good: boolean }
export interface Moment {
  who: number;
  what: Happening;
  on?: number;
  /** One for each side at most, whoever it did more for first. */
  credits: readonly Credit[];
  /** How much of a cart it took off, if it did. */
  hurt?: number;
}

export interface Cart {
  who: Entrant;
  /** How far ahead it is, in cart lengths or so. Only the difference between two of them means anything. */
  pos: number;
  /** What the horses have left, out of 100. */
  horse: number;
  /** What is left of the cart, and what there was. */
  hull: number;
  full: number;
  /** Hits the crew have taken since the last one that put somebody out. */
  hurt: number;
  /** The knight behind is out of it, and the driver is on their own. */
  alone: boolean;
  nets: number;
  /** The beat it was wrecked in, counted from 1. */
  out: number | null;
}

export interface Beat {
  /** From 1. Odd ones are straights and even ones are turns. */
  number: number;
  kind: 'straight' | 'turn';
  /** What each crew went for, at a turn. Null for a cart that is out, and on the straight. */
  lines: readonly (Line | null)[];
  /** In the order they should be shown. */
  moments: readonly Moment[];
  /** Everybody as it left them. */
  carts: readonly Cart[];
}

/** Something in a lane that isn't a chariot, at one turn. */
export interface Cow { turn: number; lane: Lane }

export interface Race {
  readonly seed: number;
  readonly ground: Ground;
  readonly final: boolean;
  /** As they lined up. */
  readonly grid: readonly Cart[];
  /** As they are now. */
  readonly carts: readonly Cart[];
  readonly beats: readonly Beat[];
  /** Lanes with a wreck in them, at each end of the track. */
  readonly wrecks: readonly [Readonly<Partial<Record<Lane, true>>>, Readonly<Partial<Record<Lane, true>>>];
  readonly cow: Cow | null;
  /** Grid places, best first. Null until it is run. */
  readonly places: readonly number[] | null;
}
