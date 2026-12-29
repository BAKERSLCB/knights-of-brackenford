// src/knights/falls/tuning.ts — the numbers for rival houses that fall. All drafts, for the bots to correct.
export const FALLS = {
  /** The first season any house can fall at the end of, and the seasons there have to be between one and the next. */
  from: 4, apart: 4,
  /** Finishing this far down the seven is a bad season. */
  bottom: 2,
  /** A house with land lost to you in this many seasons, this one included, was pushed. */
  pushed: 2,
  /** The most plots you gain by it, and what the liege makes the new lord's land up to. */
  gains: 2, plots: 5,
  /** Crowns the new lord starts with. */
  purse: 900,
  /** Weeks its best rider waits at your gate. */
  waits: 4,
  /** What you can lend a house in trouble, once a season for each, what comes back if they are still there, and what the lord thinks of you for it. */
  loan: { crowns: 150, back: 180, feeling: 3 },
  /** When whoever lost their house comes to see you: this many weeks later at the soonest, and not after this many. */
  exile: { from: 5, until: 16 },
} as const;
