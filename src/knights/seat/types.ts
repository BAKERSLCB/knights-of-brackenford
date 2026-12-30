// src/knights/seat/types.ts — how safely your own house is standing, and what is kept for you if you lose it. Plain data only, so a save can hold it.
import type { HouseId } from '../../art/knights/palette';
import type { FamilyId, Settler } from '../families';
import type { StepId } from '../falls/types';
import type { RoomId } from '../keep';
import type { PlotId } from '../land';

/** What can go wrong in a season: weeks of owing wages, last of the eight, land lost to a claim, raiders who got away with it, and your own people at the gate. */
export const SLIP_IDS = ['owed', 'last', 'land', 'raided', 'risen'] as const;
export type SlipId = (typeof SLIP_IDS)[number];
/** The ones that are always in your own hands. The rest can be bad luck, so they never make a bad season by themselves. */
export const IN_YOUR_HANDS: readonly SlipId[] = ['owed', 'risen'];

/** While somebody else is in your keep. */
export interface Away {
  /** Whoever has it. */
  house: HouseId;
  /** The turn you left. */
  turn: number;
  /** Everybody who stayed on the land, and the rooms as you left them. */
  families: readonly Settler[];
  rooms: readonly RoomId[];
  /** The family who came with you, and the plot they left. */
  came: { id: FamilyId; plot: PlotId | null } | null;
  /** The seasons you have ridden for it and lost. */
  tried: readonly number[];
}
export interface SeatState {
  step: StepId;
  /** What went wrong last season. */
  why: readonly SlipId[];
  /** Weeks this season that ended with wages owing. */
  owing: number;
  away: Away | null;
  /** The last time you got it back: the turn, and how. */
  back: { turn: number; how: 'won' | 'given' } | null;
}
