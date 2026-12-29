// src/knights/ui/rivalFalls.ts — how safely a rival house is standing, on the Rivals page: the step it is on and why, what you can lend
// it, and what it used to be called if it has changed hands.
import { el } from '../../ui/dom';
import { FALLS, FALLS_WORDS as W } from '../falls';
import { fallOf, lendTo, lostBy, standingOf, whyNotLend, woesText, type Desk, type Game, type HousePage } from '../game';
import { dayOf, seasonAt } from '../house';
import { lordOf } from '../neighbours';
import { button, toned } from './parts';
import type { RivalPart } from './rivalParts';

/** Everything there is to say about how safe a house is. `step` is null for a steady one. */
export function safetyOf(game: Game, { house }: Pick<HousePage, 'house'>): { step: string | null; shaky: boolean; was: string | null } {
  const { step, why } = standingOf(game, house), fell = fallOf(game, house), { name, about } = W.step[step];
  return {
    step: step === 'steady' ? null : `${name}. ${about}${why.length ? ` ${W.why(woesText(why))}` : ''}`, shaky: step === 'shaky',
    was: fell ? W.was(lostBy(fell), lordOf(fell.who).name, seasonAt({ ...dayOf(game.house), turn: fell.turn })) : null,
  };
}

function lend(desk: Desk<Game>, { house }: HousePage): Node {
  const b = button(W.lend.say(FALLS.loan.crowns), () => { const done = lendTo(desk.game(), house); if (done.ok) desk.set(done.game); }, { note: `${W.lend.note(FALLS.loan.back)}.` });
  b.block(whyNotLend(desk.game(), house));
  return b.node;
}

export const falls: RivalPart = {
  brief: (game, { house }) => { const { step } = standingOf(game, house); return step === 'steady' ? null : W.step[step].name; },
  house: (game, page, desk) => {
    const { step, shaky, was } = safetyOf(game, page);
    return step || was ? el('div', { class: 'kh-fortunes' }, ...(was ? [el('p', { class: 'kn-soft', text: was })] : []), ...(step ? [el('p', {}, toned(shaky ? 'bad' : 'mixed', step)), lend(desk, page)] : [])) : null;
  },
};
