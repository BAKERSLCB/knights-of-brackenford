// Trial numbers for breeding and riding. The three existing kinds of horse still decide the basic kit.
import type { KindOf } from '../../match/joust';
import type { Scores } from './types';

export const STUD = {
  /** The first winter a new house can arrange next year's foal, and the last week to book in blossom. */
  opens: 10, winter: 10, blossom: 2,
  /** Bess gives her time. Otherwise a local keeper charges for the whole foaling season. */
  keep: 76, withStables: 50, sire: 24, dam: 18,
  /** A retired horse may stand for this many seasons after leaving competition. */
  atGrass: 2,
  /** A horse can be good at any two things. Good care develops skill, never breeding stock. */
  cap: 5, total: 12, close: 2,
  base: {
    fast: { pace: 5, balance: 2, nerve: 3 },
    steady: { pace: 2, balance: 3, nerve: 5 },
    heavy: { pace: 3, balance: 5, nerve: 2 },
  } satisfies Record<KindOf<'horse'>, Scores>,
  lessons: 3, perTrack: 2, remember: 5,
  handling: 2, leadFrom: 4, groundwork: 7, wean: 10,
  /** One trained winner a year. Its teaching travels with it. */
  market: { forWeeks: 4, price: 88, lesson: 12, riderWeeks: 4 },
  tuition: 20, local: 12, effort: 18,
  /** Percentage of the call advantage. Never a percentage chance of winning the match. */
  touch: { base: 6, aptitude: 2, gift: 3, ground: 3, skillStep: 15, knows: 3, second: 3, max: 34 },
} as const;
