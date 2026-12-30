// src/knights/ui/beaten.ts — what one of yours has to say after losing. One of them, and only if nobody from the house won anything.
import type { Game } from '../game';
import { knightIn } from '../house';
import { excuseFor, lessonText, type Ending } from '../people';
import { numbersOf, type Bout, type Competition, type CompetitionResult } from '../tourney';

const LATE = ['sudden death', 'judges'];
function endingOf(c: Competition, id: string, lost: Bout | undefined): Ending {
  if (!lost) return 'other';
  if (lost.by === 'walkover') return c.bouts.some((b) => b.lame === id) ? 'lame' : 'other';
  const { sport = 'joust' } = numbersOf(c.offer);
  return sport === 'foot' ? 'foot' : sport !== 'joust' ? 'other' : lost.fallen === id ? 'fell' : LATE.includes(lost.by) ? 'late' : 'points';
}

/** Whoever speaks, and what they say, or null. In a team it is somebody who lost their own. */
export function beatenWords(game: Game, c: Competition, { finishes }: Pick<CompetitionResult, 'finishes'>): { id: string; says: string } | null {
  if (!finishes.length || finishes.some((f) => f.place === 1)) return null;
  const lost = (id: string): Bout | undefined => [...c.bouts].reverse().find((b) => (b.left === id || b.right === id) && b.winner !== id), { knightId: id } = finishes.find((f) => lost(f.knightId)) ?? finishes[0]!, k = knightIn(game.house, id);
  if (!k) return null;
  const last = lost(id), says = excuseFor(c.offer.seed, k, endingOf(c, id, last));
  return { id, says: `“${says}${last?.lesson ? ` ${lessonText(last.lesson)}` : ''}”` };
}
