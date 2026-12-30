// The first season's calendar, for tests that count in turns: twelve weeks, and here every season is as short as that one.
import type { Date, Day } from '../../src/knights/house';

export const SEASON = { weeks: 12 } as const;
export const SHORT = { short: 99 } as const;
/** Turn `turn`, if every season were a short one. */
export const day_ = (turn: number): Day => ({ turn, ...SHORT });
/** A week of the first season. */
export const inYearOne = (week: number): Date => ({ season: 1, week, ...SHORT });
