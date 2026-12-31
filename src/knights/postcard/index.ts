// src/knights/postcard — a picture of a moment worth bragging about, to share or to keep (docs/knights/postcards.md).
import type { Edition } from '../crier';
import type { Game, Homecoming } from '../game';
import type { Competition } from '../tourney';
import { crierCard, momentCard } from './card';
import { competitionMoment, honourMoment, plumeMoment, questMoment, type Moment } from './moments';
import { postcardButton } from './page';
import { fileName, PAPER_NAME } from './words';

const momentButton = (game: Game, m: Moment): HTMLElement =>
  postcardButton(() => ({ alt: `${m.headline}. ${m.under} ${m.alt}`, file: fileName(m.season, m.week), paint: () => momentCard(game, m) }));

/** A button for a competition just finished, or nothing if it is best forgotten. Pass the game after `finish()`. */
export function competitionPostcard(game: Game, c: Competition): HTMLElement[] {
  const m = competitionMoment(game, c);
  return m ? [momentButton(game, m)] : [];
}
/** For a move or a name somebody has just earned there: the fall that did it, or the podium. Nothing if they did neither. */
export function honourPostcard(game: Game, c: Competition, knightId: string, headline: string, under: string): HTMLElement[] {
  const m = honourMoment(game, c, knightId, headline, under);
  return m ? [momentButton(game, m)] : [];
}
/** For the best jouster of the season, on the day, if they are one of yours. */
export function plumePostcard(game: Game): HTMLElement[] {
  const m = plumeMoment(game);
  return m ? [momentButton(game, m)] : [];
}
export const questPostcard = (game: Game, news: Homecoming): HTMLElement => momentButton(game, questMoment(game, news));
export const crierPostcard = (game: Game, paper: Edition): HTMLElement => postcardButton(() => {
  const lines = [paper.lead, ...paper.others].map((s) => `${s.headline}. ${s.under}`);
  if (paper.sport) lines.push(`${paper.sport.title}. ${paper.sport.text} ${paper.sport.source}`);
  return { alt: `${PAPER_NAME}. ${lines.join(' ')}`, file: fileName(paper.season, paper.week), paint: () => crierCard(game, paper) };
});
