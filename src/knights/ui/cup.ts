// src/knights/ui/cup.ts — the morning cup on the stage page: who could go in for it, how it went, and who was seen there. It asks for
// nothing: starting the first event is the way to say no. The rules are in src/knights/game/cup.ts.
import { el } from '../../ui/dom';
import { asSeen, campOpen, couldReach, cupOffer, cupRiders, cupToday, isKnown, legsIn, seenAt, tellCup, type Desk, type Game } from '../game';
import { recordOf } from '../rivals';
import { learns } from '../people';
import { STAGE_WORDS } from '../stages';
import { placings, textOf, type Competition } from '../tourney';
import { face } from './faces';
import { houseNamed } from './houseNames';
import { button } from './parts';
import type { RivalPart } from './rivalParts';
import { LEGS_WORDS } from './words';

const SAY = STAGE_WORDS.cup;

/** How it went for yours, and whoever they met, in a line each. */
export function cupStory(game: Game, c: Competition): string[] {
  const id = c.mine[0]!, name = (who: string): string => c.entrants.find((e) => e.id === who)!.name, last = [...c.bouts].reverse().find((b) => b.left === id || b.right === id)!, place = placings(c).find((p) => p.id === id)!.place, saw = seenAt(game, c);
  return [place === 1 ? SAY.won(name(id)) : (place === 2 ? SAY.final : SAY.out)(name(id), name(last.winner)), ...(saw.length ? [`${SAY.saw} ${saw.map(({ rider, could }) => SAY.could(rider.name, rider.age, houseNamed(rider.house), could)).join(' ')}`] : [])];
}

/** The cup's place on the stage page on the day, or nothing. `save` puts the game that comes back away and draws the page again. */
export function cupCard(desk: Desk<Game>, save: (game: Game) => void): HTMLElement[] {
  const game = desk.game(), offer = cupOffer(game), done = cupToday(game);
  if (!offer) return [];
  const { title } = textOf(offer);
  if (done) return [el('section', { class: 'kn-card kn-paper kh-cup' }, el('h2', { text: title }), ...cupStory(game, done).map((text) => el('p', { text })))];
  const able = cupRiders(game);
  if (!able.length) return [];
  return [el('section', { class: 'kn-card kn-paper kh-cup' }, el('h2', { text: title }), el('p', { text: `${textOf(offer).pitch} ${SAY.who}${campOpen(game) ? ` ${SAY.evening}` : ''}` }),
    el('div', { class: 'kh-picks', attrs: { role: 'group', 'aria-label': SAY.pick } }, ...able.map((k) => el('button', { class: 'kn-btn kn-plain kh-pick', attrs: { type: 'button' }, onClick: () => save(tellCup(desk.game(), k.id)) },
      face(asSeen(game, k), game.house.colours, 52), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label', text: SAY.send(k.name) }), el('small', { text: SAY.aged(k.age ?? 0, LEGS_WORDS[legsIn(game, k.id)]) })))),
    button(SAY.ride, () => desk.go('entry', offer.id)).node))];
}

export const cups: RivalPart = {
  rider: (game, r) => { const seen = recordOf(game.rivals, r.id).scouted && learns(r.age), known = isKnown(game, r.id); return seen || known ? el('p', { text: [...(seen ? [SAY.rider(couldReach(r))] : []), ...(known ? [SAY.isKnown] : [])].join(' ') }) : null; },
};
