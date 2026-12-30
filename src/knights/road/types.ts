// src/knights/road/types.ts — the shapes the road works in. Plain data, so a save can hold it.
import type { StatId } from '../../art/knights/roster';
import type { CargoId, CompetitionId } from '../tourney';

export const FARS = ['near', 'day', 'far'] as const;
export type Far = (typeof FARS)[number];

/** Everything something on the road can do to you. The page says all of it before you choose (`whatText`), so there is nothing else it can do. */
export interface What {
  crowns?: number;
  renown?: number;
  /** What it takes out of everybody who came, and out of whoever did it. */
  tires?: number;
  tiresOne?: number;
  /** Something comes off the wagon for good: this, the thing you picked, or whatever the river likes. */
  loses?: CargoId | 'chosen' | 'any';
  /** You miss the first event. */
  late?: true;
  /** How the house in it feels about you afterwards. */
  feeling?: number;
  /** Weeks at home whoever did it misses afterwards, besides this stage, or whoever is unluckiest if nobody did. */
  hurts?: number;
}
/** What happens, and how it is told. {who} is whoever did it, {house} the house in it, {thing} what was lost. */
export interface Outcome extends What { says: string }

/** One thing you can do about it. */
export interface Way {
  id: string;
  label: string;
  /** Somebody has to do it, and this is what it takes. You choose who. */
  takes?: StatId;
  /** Nobody can do anything about it but hope. */
  luck?: number;
  /** Only with this on the wagon. */
  with?: CargoId;
  /** Only with something on the wagon that isn't this one. You pick which goes. */
  picks?: true;
  /** Only if there is more than one event to be late for. */
  waits?: true;
  /** What you pay to try, however it goes. */
  costs?: number;
  good: Outcome;
  /** If it takes somebody or luck, and it doesn't come off. */
  bad?: Outcome;
}

export interface Trouble {
  title: string;
  /** What you see. */
  pitch: string;
  /** Somebody else's wagon, or their mother. */
  house?: 'another' | 'host';
  /** Only with these on the wagon. */
  only?: CargoId;
  ways: readonly Way[];
}
/** A joust in the middle of the road. It is an ordinary competition, and you can always go round. */
export interface Fight { title: string; pitch: string; competition: CompetitionId; ride: string; about: string; /** Once it is over, whether anybody was held off or beaten. */ rode: { good: string; bad: string }; leave: { label: string; crowns: number; says: string } }

/** Something at home that wants watching while you are away. */
export interface Concern { title: string; pitch: string; takes: StatId; good: HomeOutcome; bad: HomeOutcome }
export interface HomeOutcome { crowns?: number; renown?: number; sacks?: number; /** One of the families, and whether they are pleased. */ family?: 1 | -1; says: string }
