// src/knights/game/shows.ts — what your last stage left behind it: only questions, so that hiring, families and the calendar can ask
// them. Holding one is in hosting.ts, and what makes a good or a bad one is in src/knights/hosting/.
import type { HouseId } from '../../art/knights';
import { gradeOf, showIn, type Grade } from '../hosting';
import { rivalsOf } from './houses';
import type { Game } from './systems';

/** How the one you held last season went, or null if there wasn't one. */
export function lastTime({ hosting, house }: Pick<Game, 'hosting' | 'house'>): Grade | null { const h = showIn(hosting.held, house.season - 1); return h ? gradeOf(h) : null; }
export const wentWell = (game: Pick<Game, 'hosting' | 'house'>): boolean => lastTime(game) === 'good';
/** Who has your stage when you can't: whoever won last season, or came second if that was you. */
export function standsIn(game: Pick<Game, 'stages' | 'house' | 'houses'>): HouseId {
  const { past } = game.stages, last = past[past.length - 1];
  return last?.table.find((r) => r.house !== game.house.colours)?.house ?? rivalsOf(game)[0]!.house;
}
