// src/knights/claims/tuning.ts — the numbers for claiming land. All drafts, for the bots and Leon to correct.
export const CLAIMS = {
  /** The first season anybody claims anything. */
  from: 3,
  /** The week of a season you claim in, and the week you ride for land of yours. Both are weeks at home, and theirs is heard of in the first. */
  week: 1, defend: 3,
  /** Nobody can be claimed below this many plots, you included. */
  least: 3,
  /** What a claim costs to make, and renown for the joust: for winning it, and for claiming land and then falling off in front of it. */
  cost: 50, won: 4, lost: -6,
  /** What it takes to make one of them go away. */
  payOff: 120,
  /** You beat them all year if you had this many times their points. */
  beaten: 1.5,
  /** Whether some house has moved a hedge this season. */
  hedge: 0.75,
  /** Seasons everybody stays wary after you take a plot. */
  wary: 4,
  /** Whether anybody claims yours in a season: this much, and this much more for each plot they are wary about. */
  theirs: 0.12, eachTaken: 0.12, atMost: 0.6,
  /** How much likelier it is to be a house you took land from, or one that is feuding with you. */
  grudge: 4, feud: 2,
  /** Points better at everything all of them ride against you, for each plot they are wary about, rounded up. */
  harder: 0.5, hardest: 2,
  /** What the lord thinks of you afterwards, whichever way it went. */
  feeling: { won: -3, lost: -1 },
} as const;
