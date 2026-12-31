// Draft numbers for the Ransom Day experiment. The house game never opens a ransom.
import type { HouseId, KnightId } from '../../../art/knights';
import type { Side } from '../../../knights/melee';
import { TOUR } from '../../../knights/tourney';

export const RANSOM = {
  seed: 8, reverse: 47, age: 18, standing: 4, supper: 6, nights: 3,
  fair: 36, silly: 180, half: 18, lower: 24, reserve: 18,
  purse: 120, short: 36, week: 8, season: 2, shortYears: 1,
  eve: TOUR.weeks[TOUR.weeks.length - 1]!, grand: TOUR.grand,
} as const;

export const SIDES = ['left', 'right'] as const;
export const COLOURS = { left: 'lastlight-teal', right: 'dragon' } as const satisfies Record<Side, HouseId>;
/** Captain first, then the deputy. Keep them fixed when the player changes seats. */
export const FOUR = {
  left: ['torra', 'osric', 'cael', 'pip'],
  right: ['aldous', 'hesper', 'bram', 'iri'],
} as const satisfies Record<Side, readonly KnightId[]>;
export const AGES = { left: 26, right: 35 };
export const CASES = ['usual', 'short', 'broke', 'stage', 'eve', 'grand', 'transfer', 'retire', 'empty', 'young'] as const;
export type Case = typeof CASES[number];
