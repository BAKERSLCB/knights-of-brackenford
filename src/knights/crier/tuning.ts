// src/knights/crier/tuning.ts — how the editor chooses. A bigger number is a better story.
import type { StoryKind } from './types';

export const NEWSWORTHY: Readonly<Record<StoryKind, number>> = {
  // The whole season, and it is yours. Nothing beats it.
  champions: 110,
  // Nothing else that happened there goes in beside it.
  horse: 100,
  // A house changing hands happens once or twice in a career.
  fell: 95,
  scandal: 90,
  // A win also gets `prize` below, so the Grand Tourney beats everything and a goose does not.
  win: 60, houseWin: 60,
  // Falling off is funnier than nearly winning.
  fall: 58, crash: 57, smash: 52, flattened: 57, mauled: 57, flattens: 43, questLost: 56, unpaid: 55, questWon: 54, ownSide: 50, runnerUp: 48, held: 46, feud: 51, feast: 44, unhorsing: 42, houseLoss: 40,
  // Somebody else's season comes after your own knight winning the Grand Tourney, and before anything else that happened there.
  season: 86, plumeWon: 82, stageWon: 76, plume: 59, stage: 45,
  // A knight goes in the last week of a season, when everything else happens too. Only the season itself is bigger.
  retired: 84,
  knighted: 75, land: 53, friends: 41,
  // Coming home from deeper than anybody has before is worth `record` more.
  delved: 54,
  // Somebody left down there, and somebody home again. When nobody went, only winning the whole season is bigger, and those two never share a week.
  hand: 78, leftBelow: 80, fetched: 88, lostBelow: 108,
  retiring: 47, left: 38, joined: 36, loss: 30, raise: 20, fit: 18,
  // Only when nothing else happened at all.
  quiet: 0,
};

export const CRIER = {
  /** Added to a win: one for this many crowns, one for this much renown, and never more than `most`. */
  prize: { crowns: 50, renown: 4, most: 25 },
  record: 18,
  /** Added when there is a line written for that very competition or kind of quest. */
  special: 6,
  /** Taken off a story of the same kind as last week's lead. */
  again: 12,
  /** Stories under the lead, at most. */
  others: 2,
  ads: 3,
  /** Needs more than `ads` times this many ads. No line or ad comes back within this many editions while there is another to use. */
  memory: 8,
  /** The first four weeks stay as they were. Form counts event wins at this many completed stages. */
  sport: { from: 5, form: 2 },
  /** Challengers beaten on a bridge before losing it counts as a good try. */
  heldFrom: 2,
} as const;
