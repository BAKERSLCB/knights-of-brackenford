import type { Produce, Stock } from './types';

export const FARM = {
  trial: 8, lastSowing: 3, cost: 6, buyer: 9,
  // Available on the morning of the first week and preserved automatically as the last one ends.
  strip: { first: 7, last: 8 }, yard: { first: 9, last: 9 },
  contract: { ducks: 3, cattle: 4, hens: 3, bees: 5, sheep: 5, pigs: 6 } satisfies Record<Stock,number>,
  stall: { delivery:8, riding:4, perWin:4, cap:3, family:4 },
  rations: { apples:2, pigs:2, wheat: 2, barley: 2, oats: 1, turnips: 3, peas: 3, hay: 0, sheep: 2, ducks: 1, cattle: 2, hens: 1, bees: 2 } satisfies Record<Produce, number>,
  hayRest: 18, padTrust: 1, maxRations: 5, puddingRest: 6, millWeek: 6, road:{loaves:25,cheese:10},
} as const;
