// src/knights/ui/fixture.ts — this week's stage on the village's notice: a card in the host's colours, with the host on it.
import { bannerArt, keepsakeArt, type HouseId } from '../../art/knights';
import { contrastRatio } from '../../ui/contrast';
import { el } from '../../ui/dom';
import type { Fixture, Game } from '../game';
import { toCanvas } from '../joust/canvas';
import { dressed, face } from './faces';
import { lordLook } from './lordFaces';
import { NIGHT } from './tokens';

const PICTURE = 48;
/** Whoever is holding it, your own banner, or the cup nobody owns. */
function picture(game: Game, host: HouseId | null): HTMLElement {
  const lord = game.neighbours.neighbours.find((n) => n.house === host);
  if (lord) return face(lordLook(lord.who), lord.house, PICTURE);
  return el('span', { class: 'kh-fixture-art', attrs: { 'aria-hidden': 'true' } }, toCanvas(host ? bannerArt(host, game.banner.raised ?? { pattern: 'plain', badge: 'cross' }) : keepsakeArt({ id: 'cup' })));
}

export function fixtureCard(game: Game, { text, note, host, on }: Fixture, go: () => void): HTMLElement {
  const node = el('button', { class: 'kn-btn kn-plain kh-fixture', attrs: { type: 'button' }, onClick: go }, ...(on && !host && !game.competitions.running?.offer.stage ? [] : [picture(game, host)]), el('span', {}, el('span', { class: 'kn-label', text }), ...(note ? [el('small', { text: note })] : [])));
  if (!host) return node;
  dressed(node, host);
  // Some houses wear cream and some wear black, so the words take whichever can be read on it.
  const cloth = node.style.getPropertyValue('--cloth');
  node.style.setProperty('--on', contrastRatio(NIGHT.text, cloth) > contrastRatio(NIGHT.ink, cloth) ? NIGHT.text : NIGHT.ink);
  return node;
}
