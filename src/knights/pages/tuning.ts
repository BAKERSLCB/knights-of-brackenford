// src/knights/pages/tuning.ts — every number about pages, whoever teaches them, and the coach. First drafts, for the bots and Leon to correct.
import type { Range } from '../people/tuning';

export const PAGES = {
  /** Beds for pages, and how many more the pages' loft adds (src/knights/keep/). They don't take a knight's bed. */
  beds: 2, loft: 2,
  /** The weeks of a short season (house/time.ts) a child comes to ask, and how likely one is to. With a loft one always does, and the last week is only for a house that has one. */
  asks: [{ week: 3, chance: 1 }, { week: 6, chance: 0.5 }, { week: 9, chance: 0 }] as readonly { week: number; chance: number }[],
  /** How old they are when they ask, and when they can first ride. */
  age: [14, 15] as Range, rides: 16,
  /** How good they are on the day they ask, and how far each stat could go from there. A beginner off the hiring board starts better and stops sooner. */
  overall: [18, 30] as Range, room: [30, 48] as Range, wobble: 4,
  /** Experience a week, with nobody to teach them and with somebody. 10 is a point in something. A knight at home trains for 20. */
  alone: 10, taught: 16,
  /** And with somebody, this many points in whatever their teacher is best at, never past how good the teacher is. */
  lesson: 1,
  /** The chance they have picked up one of their teacher's traits by the time they ride, good or bad. */
  trait: 0.4,
  /** The seasons they sign for on the day they can ride. */
  signs: 3,
  /** How good a page has to become before whoever taught them has got their wish. */
  good: 50,
} as const;

export const COACH = {
  /** What they are paid, of the wage they had. */
  pay: 0.5,
  /** Points a week for one knight in whatever the coach was best at, never past how good the coach was. */
  points: 2,
} as const;
