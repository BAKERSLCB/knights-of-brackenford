// src/knights/ui/undone.ts — the card that comes up before the week ends with something still undone. Each row goes
// and sees to it, and the week can always be ended anyway. What goes on it is src/knights/game/undone.ts.
import { setBackLayer } from '../../ui/back';
import { el, hintScroll } from '../../ui/dom';
import type { Undone } from '../game';
import { button } from './parts';

export interface UndoneCard { node: HTMLElement; ask(rows: readonly Undone[]): void; close(): void }

/** `under` is everything else in the village, which can't be reached while this is up. */
export function undoneCard(under: readonly HTMLElement[], go: (screen: string, about?: string) => void, end: () => void): UndoneCard {
  const list = el('div', { class: 'kh-undone-list' }), stay = button('Not yet', () => close(), { kind: 'main' });
  const card = el('section', { class: 'kn-card kn-paper', attrs: { role: 'alertdialog', 'aria-modal': 'true', 'aria-label': 'Before the week ends', tabindex: '-1' } },
    el('h2', { text: 'Before the week ends' }), list, el('div', { class: 'kh-undone-foot' }, button('End the week anyway', () => { close(); end(); }, { kind: 'careful' }).node, stay.node));
  const node = el('div', { class: 'kh-undone' }, card);
  node.hidden = true;
  hintScroll(list);
  function close(): void { if (node.hidden) return; node.hidden = true; for (const u of under) u.toggleAttribute('inert', false); }
  node.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  return {
    node, close,
    ask(rows) {
      list.replaceChildren(...rows.map((r) => button(r.what, () => { close(); go(r.screen, r.about); }, { note: r.cost }).node));
      node.hidden = false; list.scrollTop = 0; for (const u of under) u.toggleAttribute('inert', true);
      // The newest layer is the one Back closes, so it has to be put on again each time.
      setBackLayer(node, close);
      card.focus({ preventScroll: true });
    },
  };
}
