// src/knights/claims/types.ts — a claim on somebody's land, theirs or yours. Plain data only, so a save can hold it.
import type { HouseId } from '../../art/knights/palette';
import type { PlotId } from '../land/types';

/** Why anybody would claim land. Nobody listens without one. `back` is only ever theirs: you took it from them first. `weak` is only ever yours: they are shaky. */
export const REASON_IDS = ['family', 'beaten', 'weak', 'hedge', 'back'] as const;
export type ReasonId = (typeof REASON_IDS)[number];

/** Your claim this season, once it has been ridden. */
export interface Claimed { season: number; house: HouseId; plot: PlotId; won: boolean }
export const ENDINGS = ['kept', 'lost', 'paid', 'gave', 'lapsed'] as const;
export type Ending = (typeof ENDINGS)[number];
/** A claim on your land. */
export interface Against {
  house: HouseId;
  why: ReasonId;
  plot: PlotId;
  /** The turn you hear of it, and the turn it is ridden. */
  heard: number; rides: number;
  ended: Ending | null;
}
export interface ClaimsState {
  mine: Claimed | null;
  theirs: Against | null;
  /** Every plot you have taken from another house, oldest first. The rest of them are counting. */
  took: readonly { house: HouseId; turn: number }[];
}
