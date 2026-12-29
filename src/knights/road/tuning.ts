// src/knights/road/tuning.ts — every number about travelling: how far away each house is, how often something happens on the way, and
// what a good or a bad week does at home. First guesses, checked with bots (docs/knights/balance.md, "On the road").
import type { Far } from './types';

export const ROAD = {
  /** How the seven other houses are dealt out around yours, and how far it is to the Grand Tourney for everybody. */
  spread: ['near', 'near', 'day', 'day', 'day', 'far', 'far'] as readonly Far[], grand: 'day' as Far,
  /** What the road takes out of whoever travels it. A joust takes 30, and a week at home gives back 25. */
  tires: { near: 0, day: 4, far: 8 } satisfies Record<Far, number>,
  /** In a full season: this many of the trips have something on them, this many of those are a fight, and one more is the Masked Stranger. The rest are quiet. */
  meets: { troubles: 3, fights: 1, stranger: 1 },
  /** The first season, by week. The very first trip is just a road. */
  first: { 6: 'trouble', 10: 'fight' } as Readonly<Record<number, 'trouble' | 'fight'>>,
  /** The ogre only trusts a house people have heard of. */
  ogre: { renown: 30, season: 2 },
  /** From this week of the first season somebody has to mind the land. */
  mindFrom: 8,
  /** The chance somebody manages: this much for every point of what it takes, and never more or less than these. `nobody` is a house with nobody in it. */
  chance: { each: 0.0118, least: 0.1, most: 0.92, nobody: 0.15 },
  /** Tiring this much is "a little", and this much is "a lot". */
  words: { little: 8, lot: 15 },
} as const;
