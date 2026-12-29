// src/knights/camp/types.ts — the shapes an evening in camp works in. Plain data, so a save can hold it.
import type { HouseId } from '../../art/knights/palette';
import type { Piece, Slot } from '../../match/joust';
import type { Struck } from '../deals';
import type { CompetitionId } from '../tourney';
import type { ChoiceId } from './content';
import type { DoneToYou, Trick } from './underhand';

/** Everything an evening can do. The page says all of it before you choose (`doesText`), so there is nothing else it can do. */
export interface Does {
  /** What the house in it thinks of you afterwards. */
  feeling?: number;
  /** You are told one thing about tomorrow. */
  hint?: true;
  /** How much more tired whoever you took is, and one of the other house's. */
  tires?: number;
  tiresThem?: number;
  /** Two who weren't speaking are friends, or have it all to do again. */
  mends?: true;
  worse?: true;
  /** More Piety for whoever it was, until the stage is over. */
  piety?: number;
  /** What it takes off every horse that came. */
  rests?: number;
  /** You see what one rival will bring, and they give more away. Or how their side will line up. */
  watches?: true;
  /** They saw you, and one thing you were shown is wrong. Nobody says so until it is over. */
  acts?: true;
  /** No horse of yours goes lame between two jousts tomorrow. */
  sound?: true;
}
/** Something that may come of it as well, and how it is told. {who} is whoever you took, {other} the second of a pair, {house} the house in it. */
export interface Maybe { chance: number; does: Does; says: string }
/** `always` happens, and then at most one of `maybe`. */
export interface Plan { always: Does; maybe: readonly Maybe[]; /** How it went if none of `maybe` did. */ says: string }

/** What you have to choose: one of yours, a house, two who aren't speaking or one who is nervous, whom a house is sending to one of the events, a deal, or something underhand. */
export type Picks = 'who' | 'house' | 'own' | 'event' | 'deal' | 'trick';
export interface Choice {
  label: string; pitch: string;
  /** In the order they are asked. */
  picks: readonly Picks[];
  plan: Plan;
  /** For `own`, with somebody nervous and not a pair. */
  alone?: Plan;
}

/** What somebody has told you about tomorrow. */
export type Hint =
  /** What the host's secret is. */
  | { what: 'secret'; competition: CompetitionId }
  /** What one rival is really bringing to the joust, in one place. */
  | { what: 'gear'; rider: string; slot: Slot }
  /** Who a house is sending to the joust. */
  | { what: 'champion'; rider: string }
  /** Everything about whoever a house is sending to this event, or about their side. `lie` is the one thing put on for your benefit. */
  | { what: 'watched'; rider: string; event: string; /** It is a fight on foot, so what you saw is how their side lines up. */ side?: true; lie?: { slot: Slot; piece: Piece } | 'orders' };

/** What you did with it. Saved before you see how it went. */
export interface Evening {
  did: ChoiceId;
  who?: string;
  /** The second of two who weren't speaking. */
  other?: string;
  house?: HouseId;
  /** Which of `maybe` came of it. Missing if none did. */
  came?: number;
  /** Whichever of theirs woke up with a sore head. */
  them?: string;
  hint?: Hint;
  /** Who changed hands, or didn't. */
  deal?: Struck;
  /** What you did to somebody in the dark, and what somebody did to you. */
  trick?: Trick;
  toYou?: DoneToYou;
  /** You said no to a supper nobody says no to. */
  refused?: true;
}
