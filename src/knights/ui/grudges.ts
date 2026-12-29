// src/knights/ui/grudges.ts — who is looking for whom at a stage: the card on the stage page, a line on whoever could go, and one on the
// Rivals page. The rules are in src/knights/rivals/grudges.ts.
import { HOUSES } from '../../art/knights';
import { el } from '../../ui/dom';
import { asSeen, grudgesNow, type Game } from '../game';
import { GRUDGE_WORDS as SAY } from '../rivals';
import { TOUR } from '../tourney';
import { face } from './faces';
import type { RivalPart } from './rivalParts';

const { page } = SAY;

/** Everything about each grudge there is to settle at this stage, before anybody has chosen who goes. Nothing if there is none. */
export function grudgeCards(game: Game, stage: string): HTMLElement[] {
  const all = grudgesNow(game, stage);
  return all.length ? [el('section', { class: 'kn-card kn-paper kh-talk' }, el('h2', { text: page.title }), ...all.map(({ grudge: g, rival, yours, renown }) => {
    const house = HOUSES[rival.house].name, about = g.mine ? page.yours(yours.name, rival.title, house, TOUR.spite) : page.theirs(rival.title, house, yours.name, TOUR.spite);
    return el('div', { class: 'kh-who' }, face(asSeen(game, rival), rival.house, 52), el('p', { text: `${about} ${page.ends(renown)}${g.left <= 1 ? ` ${page.last}` : ''}` }));
  }))] : [];
}
/** For the card of a knight who could go, or null. */
export function grudgeNote(game: Game, stage: string, id: string): string | null {
  const found = grudgesNow(game, stage).filter((t) => t.yours.id === id);
  return found.length ? found.map(({ grudge, rival }) => SAY.pick[grudge.mine ? 'yours' : 'theirs'](rival.name)).join('. ') : null;
}

export const grudges: RivalPart = {
  rider: (game, rider) => { const t = grudgesNow(game).find((o) => o.rival.id === rider.id); return t ? el('p', { text: SAY.rider[t.grudge.mine ? 'yours' : 'theirs'](t.yours.name) }) : null; },
};
