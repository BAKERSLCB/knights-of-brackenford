// src/knights/camp/tuning.ts — every number about the evening before a stage: when there is one, what each house brings, and what each
// thing you can do with it does. First guesses, checked with bots (docs/knights/balance.md, "In camp").
import type { StyleId } from '../rivals/styles';
import type { CargoId } from '../tourney';

export const CAMP = {
  /** The first week of the first season with an evening in it. Before that there is enough to learn. */
  from: 6,
  /** What a host thinks of you for coming to supper, and a guest for being asked. */
  dine: 1, table: 2,
  /** What Lady Marrowfat thinks of anybody who says no to her supper. */
  refused: -2,
  /** The chance of a sore head, and how much more tired it leaves somebody. */
  sore: { chance: 0.25, tires: 8 },
  /** Two who aren't speaking: the chance they make it up, and the chance it gets worse. */
  quarrel: { mends: 0.6, worse: 0.1 },
  /** The chance that whoever you are watching has seen you. What it is worth in a joust is `watched` in TENT_TUNING, src/knights/tourney/tuning.ts. */
  seen: 0.1,
  /** Anybody younger than this can be nervous. Somebody sitting with them is worth this much Piety for the day. */
  nervous: { under: 20, piety: 4 },
  /** What an evening's care takes off a horse. A week in the stable takes 25. */
  horses: 15,
  /**
   * What a rival house leaves at home, by its lord or lady's taste, and how often. The host has everything, and so has everybody at the Grand
   * Tourney. No kit is left behind by more than two of them, because there are only so many spare colours for the locals who fill in.
   */
  leaves: { cows: ['bows', 0.35], blunt: ['bows', 0.35], noon: ['armour', 0.2], moon: ['armour', 0.25] } as Readonly<Partial<Record<StyleId, readonly [CargoId, number]>>>,
  /** What goes on after the kits, in the order each of them would think of it. */
  likes: {
    soup: ['feast', 'healer', 'goods', 'horse', 'smith'], hedge: ['horse', 'goods', 'smith', 'healer', 'feast'], cows: ['horse', 'healer', 'goods', 'smith', 'feast'], noon: ['feast', 'goods', 'healer', 'horse', 'smith'],
    bills: ['goods', 'smith', 'healer', 'horse', 'feast'], moon: ['healer', 'goods', 'feast', 'horse', 'smith'], blunt: ['smith', 'horse', 'healer', 'goods', 'feast'],
  } as Readonly<Record<StyleId, readonly CargoId[]>>,
} as const;
