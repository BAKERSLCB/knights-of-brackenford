// src/knights/delve/house.ts — what the hole is like for a house: how bad it is, what it pays, and what becomes of a trip nobody sees to the
// end. The fights have numbers of their own in tuning.ts. What a trip does to a house is src/knights/game/delve.ts.
import { guarding, hitting, type PairFighter } from '../pairs';
import { answer, goHome } from './delve';
import { DELVE_TUNING } from './tuning';
import type { Trip } from './types';

/** First guesses, checked by the bots (tests/knights/delveBots.ts and gameBots.ts): the tables are in docs/knights/delve.md and balance.md. */
export const DELVE_HOUSE_TUNING = {
  /**
   * How much worse it is for a better house. `from` is a house of ordinary knights. `share` is how much of every point past that it keeps up
   * with: less than all of them, so getting better still helps. Good gear isn't counted, so it is an edge the player keeps.
   */
  hard: { from: 55, share: 0.7, min: -4, max: 22 },
  /** What the crowns behind a door are multiplied by: `base`, and `each` more for every point worse it is. */
  pays: { base: 2, each: 0.07, min: 1.8, max: 3.5 },
  /** Renown, by the floor they walked out from. */
  renown: [0, 1, 2, 4, 8, 14],
  /** Experience for all three, for each floor they won. A week at home is 20. */
  xp: 8,
  /** Weeks for somebody who fell, above the Black Door and below it, and for each of them when all three did. */
  hurt: { above: 1, below: 2, carried: 1 },
  /** How tired it leaves them. A stage is 30, and a week at home gives back 25. */
  tires: { each: 20, fell: 30 },
  /** The least floor that is worth the paper's while when nobody has walked out from as deep. */
  news: 3,
  /** How often there is something odd at the very bottom, as long as the house hasn't got them all. */
  find: 0.5,
  /** Leaving somebody: the fewest in the house and how old they have to be. Then what it costs when nobody goes back: renown, and loyalty from their friends and from everybody else. */
  below: { fewest: 4, age: 18, renown: -10, friends: -12, others: -5 },
  /** One wall per season. The first is certain, the others have this chance. Treasures never go on the pile. */
  wall: { age: 18, chance: 1 / 3, health: 4, xp: 60,
    crown: { crowns: 500, renown: 40 }, rings: { crowns: 700, renown: 25 }, cat: { crowns: 0, renown: 60 } },
  /** Going back: how much easier it is than the house's own hole, and the weeks they miss, fetched or carried up by the skeletons. */
  fetch: { easier: 10, hurt: 1, broughtUp: 3 },
} as const;
const T = DELVE_HOUSE_TUNING, clamp = (n: number, { min, max }: { min: number; max: number }): number => Math.min(max, Math.max(min, n));

/** How good a house is down there: its best three, whoever it sends. Sending three weaker ones doesn't make it any easier. */
export function levelOf(knights: readonly Pick<PairFighter, 'stats'>[]): number {
  const best = knights.map((k) => (hitting(k) + guarding(k)) / 2).sort((a, b) => b - a).slice(0, DELVE_TUNING.party);
  return best.length ? best.reduce((n, x) => n + x, 0) / best.length : T.hard.from;
}
/** `|| 0` because a rounded nothing can be a minus nothing, which doesn't survive a save. */
export const hardFor = (level: number): number => clamp(Math.round((level - T.hard.from) * T.hard.share), T.hard) || 0;
export const paysFor = (hard: number): number => clamp(T.pays.base + T.pays.each * hard, T.pays);
export const renownFor = (floor: number): number => T.renown[floor - 1] ?? 0;

/**
 * Where a trip ends up if nobody sees to it. Never a better way out than the stairs: from there they come home with the lot, and from the
 * doors with nothing, or anybody could look at the next floor's clues and then leave. In a fight, they hold.
 */
export function turnBack(t: Trip): Trip {
  if (t.at === 'over') return t;
  if (t.at === 'stairs') return goHome(t);
  if (t.at === 'doors') return { ...t, pile: 0, at: 'over', out: 'back' };
  return turnBack(answer(t, { is: 'hold' }));
}
