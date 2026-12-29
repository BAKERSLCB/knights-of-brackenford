// src/knights/falls/types.ts — a rival house on its way down, and the ones that have gone. Plain data only, so a save can hold it.
import type { HouseId } from '../../art/knights/palette';
import type { LordId } from '../neighbours/lords';

/** How a house is standing. After `shaky` it falls. */
export const STEP_IDS = ['steady', 'stretched', 'shaky'] as const;
export type StepId = (typeof STEP_IDS)[number];
/** What makes a season a bad one: they couldn't pay their riders, came in the bottom two of the seven, lost land to you, or had trouble on their own land. */
export const WOE_IDS = ['broke', 'last', 'land', 'trouble'] as const;
export type WoeId = (typeof WOE_IDS)[number];

export interface Standing { step: StepId; /** What went wrong last season. Empty for a good one. */ why: readonly WoeId[] }
/** A house that changed hands. */
export interface Fallen { house: HouseId; /** The turn it happened. */ turn: number; /** Who had it until then. */ who: LordId; /** It was your doing. */ pushed: boolean; /** They have been to see you since. */ came?: true }

export interface FallsState {
  /** Any house that isn't here is steady. */
  at: Readonly<Partial<Record<HouseId, Standing>>>;
  /** Trouble reported this season by another part of the game. */
  woes: readonly { house: HouseId; why: WoeId }[];
  /** What you have lent this season, to be paid back at the end of the next one. */
  lent: readonly { house: HouseId; season: number; crowns: number }[];
  /** Oldest first. */
  fell: readonly Fallen[];
}
