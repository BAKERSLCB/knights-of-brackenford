// src/knights/trophies/tuning.ts — every number in the silly trophies. All of them are first guesses.
export const TROPHY_NUMBERS = {
  /** The first turn there is a shelf and a page: the first stage. It comes with the stage, and nobody stops you to say so. */
  opens: 4,
  /** How many times one has changed hands before it is in each state, as WEAR names them. */
  wear: [0, 1, 3, 6, 10],
} as const;
