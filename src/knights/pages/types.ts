// src/knights/pages/types.ts — pages, and the one retired knight who stayed to coach. Plain data, saved as `pages`.
import type { Figure, StatId } from '../../art/knights/roster';
import type { Recruit } from '../people';

/** The weeks one knight spent teaching one page. Kept with their traits, because a teacher can leave before the page can ride. */
export interface Lessons { id: string; name: string; weeks: number; traits: readonly string[] }

export interface Page {
  /** Everything about them that they will still have as a knight. Their stats, overall and age move on as they learn. */
  who: Recruit;
  /** Experience towards the next point. */
  xp: number;
  /** Whoever teaches them: one of your knights, or the coach. Null while nobody does, and it means nobody once that knight has gone. */
  teacher: string | null;
  /** Everybody who ever has. */
  lessons: readonly Lessons[];
  /** The turn they came. */
  since: number;
}

export interface Coach {
  /** The id they rode under. */
  id: string;
  name: string; title: string;
  figure: Pick<Figure, 'look' | 'mount'>;
  traits: readonly string[];
  /** What they were best at, and how good at it they were on the day they stopped. */
  stat: StatId; best: number;
  /** Crowns a week. */
  pay: number;
  since: number;
  /** Whether last week was paid. Nobody coaches for nothing. */
  paid: boolean;
}

/** Somebody who was a page here and rides now, or did. */
export interface Raised { id: string; name: string; /** Whoever taught them longest, if anybody did. */ by: { id: string; name: string } | null; /** The turn they first could ride. */ turn: number; /** What they picked up from their teacher. */ trait?: string }

export interface PagesState {
  here: readonly Page[];
  /** The child who has come to ask this week. */
  asking: Recruit | null;
  coach: Coach | null;
  /** One of your knights in their last season, as they will be when they start as coach. */
  staying: Coach | null;
  /** Whom the coach was told to teach, or null for whoever needs it most. */
  pupil: string | null;
  raised: readonly Raised[];
}
