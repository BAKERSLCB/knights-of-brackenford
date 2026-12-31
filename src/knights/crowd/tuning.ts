// Wins on the lists, trophies brought home and seasons won all bring people to the rail.
export const SUPPORT = {
  trophy: 3, season: 6,
  rows: [{ from: 24, seats: 14 }, { from: 12, seats: 10 }, { from: 4, seats: 6 }, { from: 0, seats: 3 }],
  /** Whole weeks with no outings before the return. */
  missed: 3,
} as const;
