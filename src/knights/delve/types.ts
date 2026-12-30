// src/knights/delve/types.ts — the words a trip down the hole is written in. Plain data: no DOM, no art, no dice.
import type { PairFighter } from '../pairs';

/** What might be behind a door. */
export const FOES = ['boar', 'wolves', 'bear', 'skeletons', 'troll', 'dragon', 'basilisk', 'ghost', 'goose'] as const;
export type Foe = (typeof FOES)[number];
/** What is behind whatever is behind the door. */
export const LOOTS = ['coins', 'chest', 'supper'] as const;
export type Loot = (typeof LOOTS)[number];
/** What can be brought from the shed. The bandages are for between floors, and the rest for when a fight goes badly. */
export const THINGS = ['net', 'meat', 'torch', 'bread', 'bandages'] as const;
export type Thing = (typeof THINGS)[number];

export interface Door {
  foe: Foe;
  /** The clue on it, by its name in words.ts. Always true, though a few are true of two of them. */
  tell: string;
  loot: Loot; crowns: number;
  /** How good it is, on the same scale as a knight's stats. */
  fierce: number;
}
export type Doors = readonly [Door, Door];
export type Which = 0 | 1;

/** One of the three, and how they are doing. At no health they are on the floor, and need carrying. */
export interface Delver { who: PairFighter; health: number; wind: number }

/** One of whatever it is. `held` is for how many rounds it is in the net or at the meat. */
export interface Fiend { health: number; full: number; held: number; gone: boolean }

/** What a blow or a bite would have gone differently without. */
export type DelveWhy = 'weapon' | 'armour' | 'wind';
export type DelveAct =
  | { is: 'bite'; by: number; on: string; hurt: number; left: number; hard: boolean; floored: boolean; because: DelveWhy | null }
  | { is: 'blow'; by: string; on: number; hurt: number; left: number; hard: boolean; killed: boolean; because: DelveWhy | null }
  /** Somebody else in front, because you said so (`swap`), or because there was nobody left there (`step`). */
  | { is: 'swap' | 'step'; from: string; to: string }
  | { is: 'use'; thing: Thing; works: boolean }
  | { is: 'flee'; by: number };
export interface DelveRound { number: number; acts: readonly DelveAct[]; /** Whoever is in front as it ends, and their breath. */ front: string; wind: number }

/** What you can say when the fight stops. */
export type Answer = { is: 'hold' } | { is: 'swap'; to: string } | { is: 'use'; thing: Thing };
/** `beaten`: it's done for, or it left. `bored`: it lost interest, and took its things with it. `lost`: everybody is on the floor. */
export type DelveEnd = 'beaten' | 'bored' | 'lost';
export interface DelveFight {
  door: Door;
  front: string;
  /** What whoever is in front had when they got there. The fight stops once, when half of it has gone. */
  from: number;
  asked: 'not yet' | 'now' | 'done';
  pack: readonly Fiend[];
  /** A torch is burning, and it minds. */
  lit: boolean;
  rounds: readonly DelveRound[];
  end: DelveEnd | null;
}

/** One floor, once it's over. Enough to tell the story from. */
export interface FloorLog { floor: number; door: Door; front: string; end: DelveEnd; crowns: number; down: readonly string[]; answer: Answer | null; hurt: number; last: string }

export interface TripSetup { seed: number; party: readonly PairFighter[]; bag: readonly Thing[] }
export interface Trip {
  readonly seed: number;
  readonly party: readonly Delver[];
  readonly bag: readonly Thing[];
  /** The floor they are on, from 1. */
  readonly floor: number;
  /** Only theirs if they walk out with it. */
  readonly pile: number;
  readonly at: 'doors' | 'fight' | 'stairs' | 'over';
  readonly fight: DelveFight | null;
  readonly log: readonly FloorLog[];
  /** How it ended, and null until it has. */
  readonly out: 'home' | 'carried' | null;
}
