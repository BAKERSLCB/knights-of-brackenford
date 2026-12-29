// src/knights/trouble/types.ts — raids and uprisings as plain data, saved as `trouble`.
import type { HouseId } from '../../art/knights/palette';
import type { FamilyId } from '../families';
import type { PlotId } from '../land';

/** What you mean to do about a raid. Paying is over as soon as it is done, so it is never only meant. */
export type RaidPlan = 'stand' | 'hide';
/** What raiders take: what is growing, what is in the barn once that is in, what is grazing, or what has been cut. */
export const LOOT_IDS = ['crop', 'grain', 'herd', 'logs'] as const;
export type LootId = (typeof LOOT_IDS)[number];

export interface Raid {
  /** The turn they come. It is always a stage's week, and you always hear the week before. */
  turn: number;
  plot: PlotId;
  /** The house that sent them, or null for nobody's. You only find out by beating them. */
  by: HouseId | null;
  /** How many hands they bring, counted as yours are. */
  size: number;
  plan: RaidPlan;
  /** A hired watch is on its way. */
  watch: boolean;
  /** Once it is over. */
  done?: RaidDone;
}
export interface RaidDone { how: RaidPlan | 'pay'; good: boolean; /** Hands on your side when they came. */ ours: number; /** The knight at the front, if one was at home. */ who?: string; /** That knight was hurt. */ hurt?: true; crowns: number; renown: number; sacks: number; loot?: LootId }

/** A plot they got to. It lasts until the season ends. */
export interface Ruin { turn: number; loot: LootId; /** You paid to have it put right. A crop doesn't grow back. */ mended?: true }

export type ChoiceId = 'giveIn' | 'talk' | 'shut';
export interface Uprising {
  /** The turn somebody told you, to your face, and the turn they come. Never less than `UNREST.notice` weeks between. */
  told: number; on: number;
  by: FamilyId;
  done?: { how: ChoiceId | 'nobody'; good: boolean; who?: string; crowns: number; renown: number; sacks: number };
}
/** Something that happened, for the season's reckoning. */
export interface Past { what: 'raid' | 'uprising'; turn: number; /** It went your way. */ good: boolean }

export interface TroubleState {
  raid: Raid | null;
  /** They were paid once, and have told their friends. */
  paid: boolean;
  ruins: Readonly<Partial<Record<PlotId, Ruin>>>;
  /** Weeks of most of the land being unhappy, less what has been put right. */
  anger: number;
  uprising: Uprising | null;
  /** The last turn you stood everybody a barrel, or 0. */
  barrel: number;
  /** The first turn anybody pays dues again. */
  strike: number;
  past: readonly Past[];
}
