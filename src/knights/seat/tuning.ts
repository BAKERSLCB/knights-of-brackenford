// src/knights/seat/tuning.ts — the numbers for losing your own house and winning it back. All drafts, for the bots to correct.
export const SEAT = {
  /** The first season you can lose it at the end of, and how many seasons nobody tries again once you have it back. */
  from: 4, rests: 3,
  /** How many things have to go wrong for a season to be a bad one. One of them has to be in your own hands (`IN_YOUR_HANDS`). A rival house needs only one. */
  bad: 2,
  /** Weeks of owing wages, in one season, before it counts. */
  owing: 4,
  /** Knights who go with you: the most loyal. */
  knights: 3,
  /** Crowns you leave with at the least, and what it does to your name. */
  pocket: 200, renown: -10,
  /** Whoever goes with you will remember it. So does the house that moves in. */
  joust: {
    /** Your champion can ride for it from this week of the season after, once a season. */
    week: 9,
    /** Their champion is this many points worse at everything for every season you have been out: it is a comfortable keep. */
    softer: 4,
    renown: 12,
  },
  /** Your liege gives it back after this many whole seasons, if nobody has won it. */
  gives: 3,
} as const;
