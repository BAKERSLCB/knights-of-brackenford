// src/knights/house/time.ts — how long a season is, and which week of which season a turn falls in. Pure, and imports nothing, so any folder can use it.
//
// The first season is short, to learn in. Every one after it is long enough for a week at home before each stage of the tour. A house from
// before there was a tour has had more than one short season, so each house keeps how many it had. Never divide a turn by a number of weeks:
// ask here.

export const YEAR = { /** Weeks in a short season. */ first: 12, /** And in all the others. */ weeks: 18 } as const;

/** How many of a house's seasons were short ones, from the first. */
export interface Years { short: number }
/** A week counted from the start of the game, for a house with these years. */
export interface Day extends Years { turn: number }
export interface Date extends Years { season: number; week: number }

export const weeksIn = ({ short, season }: Years & { season: number }): number => (season <= short ? YEAR.first : YEAR.weeks);
/** The turns gone before a season starts. Seasons before the first count too: a horse can be older than the house. */
const before = ({ short }: Years, season: number): number => (season <= short + 1 ? (season - 1) * YEAR.first : short * YEAR.first + (season - 1 - short) * YEAR.weeks);

/** Weeks since the start, from 1. It never goes back to 1. */
export const turnOf = (d: Date): number => before(d, d.season) + d.week;
export const dayOf = (d: Date): Day => ({ turn: turnOf(d), short: d.short });
export const seasonAt = ({ turn, short }: Day): number => (turn <= short * YEAR.first ? Math.ceil(turn / YEAR.first) : short + Math.ceil((turn - short * YEAR.first) / YEAR.weeks));
export const weekAt = (d: Day): number => d.turn - before(d, seasonAt(d));
/** The first and the last turn of a season. */
export const startOf = (years: Years, season: number): number => before(years, season) + 1;
export const endOf = (years: Years, season: number): number => before(years, season + 1);

// Everything that comes round once a year was written down for a short season. In a long one it keeps its place in the year.
/** The week that week `n` of a short season falls on this season. */
export const weekFor = (d: Years & { season: number }, n: number): number => (weeksIn(d) === YEAR.first ? n : Math.ceil(((n - 1) * YEAR.weeks) / YEAR.first) + 1);
/** Which of a short season's twelve weeks it feels like, for the weather and the harvest. */
export const timeOfYear = (d: Date): number => {
  if (weeksIn(d) === YEAR.first) return d.week;
  let n = 1;
  while (n < YEAR.first && weekFor(d, n + 1) <= d.week) n++;
  return n;
};
/** Whether something that happens in week `n` of a short season happens this week. */
export const fallsNow = (d: Date, n: number): boolean => weekFor(d, n) === d.week;
/** Whole seasons gone by from one turn to another, neither of them needing to be the start of one. */
export const seasonsSince = (from: number, { turn, short }: Day): number => {
  const a = { turn: from, short }, b = { turn, short };
  return Math.max(0, seasonAt(b) - seasonAt(a) - (weekAt(b) < weekAt(a) ? 1 : 0));
};
/** The same week of the season, this many seasons ago. */
export const seasonsAgo = (d: Day, n: number): number => { const season = seasonAt(d) - n; return turnOf({ short: d.short, season, week: Math.min(weekAt(d), weeksIn({ short: d.short, season })) }); };
