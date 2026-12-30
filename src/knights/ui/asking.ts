// src/knights/ui/asking.ts — "Ask about them" on the Rivals page: about what a rider would cost, whether they would come and why, and
// sending Perkin to ask their lord. The answer comes at the next morning court.
import { el } from '../../ui/dom';
import { askAbout, askingOpen, whyNotAsk, wouldCost, wouldJoin } from '../game';
import { ASK_WORDS as W } from '../deals';
import { button, toned } from './parts';
import type { RivalPart } from './rivalParts';

/** Reasons shown. */
const SHOWN = 2;

export const asking: RivalPart = {
  rider: (game, { id, name }, desk) => {
    if (!askingOpen(game)) return null;
    const { asked } = game.bids, holder = el('div', { class: 'kh-ask' });
    if (asked?.id === id) return el('p', {}, toned('mixed', W.gone(name)));
    const first = button(W.ask, () => {
      const now = desk.game(), { yes, why } = wouldJoin(now, id), send = button(W.send, () => {
        const done = askAbout(desk.game(), id);
        if (!done.ok) { desk.say(done.message); return; }
        desk.set(done.game); desk.say(W.gone(name));
        holder.replaceChildren(el('p', {}, toned('mixed', W.gone(name))));
      });
      send.block(whyNotAsk(now));
      holder.replaceChildren(el('p', { text: W.about(wouldCost(now, id)) }), el('p', {}, toned(yes ? 'good' : 'bad', yes ? W.yes : W.no)), ...why.slice(0, SHOWN).map((text) => el('p', { class: 'kn-soft', text })), send.node);
      send.node.focus({ preventScroll: true });
    });
    holder.append(first.node);
    return holder;
  },
};
