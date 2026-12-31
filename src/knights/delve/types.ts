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
/** A bell to muffle with a net, spot by torchlight, reach with a spear or lift clear with a fit knight. */
export type Bell = 'net' | 'lift' | 'torch' | 'spear';

export interface Door {
  foe: Foe;
  /** The clue on it, by its name in words.ts. Always true, though a few are true of two of them. */
  tell: string;
  loot: Loot; crowns: number;
  /** How good it is, on the same scale as a knight's stats. */
  fierce: number;
  bell?: Bell;
  /** Set on entry if there was a bell. Its effect is already in fierce, even after a swap or a reload. */
  alert?: boolean;
}
export type Doors = readonly [Door, Door];
export type Which = 0 | 1;

/** One of the three, and how they are doing. At no health they are on the floor, and need carrying. */
export interface Delver { who: PairFighter; health: number; wind: number }

/** One of whatever it is. `held` is for how many rounds it is in the net or at the meat, `reeling` until it has had another go, and `lost`
 *  once something has come off it. */
export interface Fiend { health: number; full: number; held: number; reeling: boolean; lost: boolean; gone: boolean }

/** What a blow or a bite would have gone differently without. */
export type DelveWhy = 'weapon' | 'armour' | 'shield' | 'wind' | 'held' | 'run';
/** How it went when it came. `clang` is their iron, and it costs it a tooth. `dodge` is them not being there, and it goes on its face.
 *  `shove` is breath and no blood. Only `miss` is nothing at all. */
export type BiteHow = 'maul' | 'bite' | 'scrape' | 'shove' | 'clang' | 'dodge' | 'miss';
/** How it went when they swung. `shove` puts it through the furniture. Only `miss` is nothing at all. */
export type BlowHow = 'deep' | 'cut' | 'glance' | 'shove' | 'miss';
export type DelveAct =
  /** `back` is what it cost whatever did it. */
  | { is: 'bite'; by: number; on: string; how: BiteHow; hurt: number; left: number; back: number; floored: boolean; because: DelveWhy | null }
  /** `off`: something came off it. */
  | { is: 'blow'; by: string; on: number; how: BlowHow; hurt: number; left: number; killed: boolean; off: boolean; because: DelveWhy | null }
  /** Both of them, flat out, and one of them stays down. `last` when nobody asked for it. `left` is what all of the pack has after. */
  | { is: 'rush'; by: string; last: boolean; won: boolean; left: readonly number[] }
  /** Somebody else in front, because you said so (`swap`), or because there was nobody left there (`step`). */
  | { is: 'swap' | 'step'; from: string; to: string }
  | { is: 'use'; thing: Thing; works: boolean }
  | { is: 'flee'; by: number };
export interface DelveRound { number: number; acts: readonly DelveAct[]; /** Whoever is in front as it ends, and their breath. */ front: string; wind: number }

/** What you can say when the fight stops. */
export type Answer = { is: 'hold' } | { is: 'finish' } | { is: 'swap'; to: string } | { is: 'use'; thing: Thing };
/** `beaten`: it's done for, or it left. `lost`: everybody is on the floor. There is nothing in between. */
export type DelveEnd = 'beaten' | 'lost';
export interface DelveFight {
  door: Door;
  front: string;
  /** What whoever is in front had when they got there. The fight stops once, when about half of it has gone, or half of whatever they are fighting. */
  from: number;
  asked: 'not yet' | 'now' | 'done';
  pack: readonly Fiend[];
  /** A torch is burning, and it minds. */
  lit: boolean;
  /** The round that is the last rush, if it gets that far. */
  rushAt: number;
  rounds: readonly DelveRound[];
  end: DelveEnd | null;
}

/** One floor, once it's over. Enough to tell the story from. */
export interface FloorLog { floor: number; door: Door; front: string; end: DelveEnd; crowns: number; down: readonly string[]; answer: Answer | null; hurt: number; last: string; /** It was won flat out. */ rushed: boolean }

/** How much worse than the plain hole this one is, and how much better it pays. Left out, it is the plain one. */
export interface Deeper { /** Added to how fierce everything is. */ readonly hard?: number; /** Multiplies the crowns behind every door. */ readonly pays?: number }
/** Somebody who was left where they fell, and what put them there. `floor` is the one they were left on. */
export interface Left { readonly who: PairFighter; readonly floor: number; readonly foe: Foe; readonly tell: string }
/** Going back for them. They are on floor `floor`, and what put them there is behind one of its doors. */
export interface FetchSetup { seed: number; party: readonly PairFighter[]; bag: readonly Thing[]; hard?: number; fetch: Left }
export interface TripSetup extends Deeper { seed: number; party: readonly PairFighter[]; bag: readonly Thing[] }
export const TREASURES = ['crown', 'rings', 'cat'] as const;
export type Treasure = (typeof TREASURES)[number];
/** A glint in the wall at the stairs. Once taken, it comes out however the trip ends. */
export interface Wall { readonly floor: number; readonly what: Treasure; readonly who: string; readonly taken?: true }
export interface Trip extends Deeper {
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
  /** How it ended, and null until it has. `back` is a trip nobody saw to the end: they came up from the doors with nothing. */
  readonly out: 'home' | 'carried' | 'back' | null;
  /** Whoever was left behind on this trip. Never more than one. */
  readonly left?: Left;
  /** Whoever this trip is for. It pays nothing, goes no deeper than they are, and leaves nobody. */
  readonly fetch?: Left;
  readonly wall?: Wall;
}
