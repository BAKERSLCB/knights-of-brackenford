// src/knights/ui/honour.ts — a page of their own for a knight who has just earned a signature move or a name: who, what, and what it does.
// It comes before the money. The name is stamped on with a thump. Calm, it is simply there, and the edge of the page glows.
import { withReaction } from '../../art/knights/reaction';
import { el } from '../../ui/dom';
import { asSeen, type Desk, type Game, type Honour } from '../game';
import { answerName, knightIn } from '../house';
import { knownAs } from '../people';
import { honourPostcard } from '../postcard';
import type { Competition } from '../tourney';
import { face } from './faces';
import { isCalm, shake } from './motion';
import { button, screen } from './parts';
import { houseAudio } from './settings';

export const HONOUR = {
  /** Time to see who it is before it lands, and how long it takes to. */
  waitMs: 420, fallMs: 190, from: 2.6, tilt: -4,
  words: { move: 'A signature move', name: 'They’re calling them', replaces: (old: string) => `It would replace “${old}”.`, go: 'Carry on', sticks: 'Let it stick', never: 'Not on my watch' },
} as const;
export const HONOUR_CSS = `
.kh .kh-honour { position: relative; display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 6px 24px; min-height: min(100%, 190px); }
.kh .kh-honour > div { display: grid; justify-items: start; gap: 10px; min-width: 0; }
.kh .kh-honour .kh-stamp { padding: 6px 14px 8px; border: 4px solid currentColor; border-radius: 6px; rotate: ${HONOUR.tilt}deg; margin: 6px 0; max-width: 100%; color: #a3301f; font: 400 clamp(28px, 6.4cqw, 52px)/1 var(--kn-pixel); text-wrap: balance; box-shadow: inset 0 0 0 2px var(--kn-paper, transparent), inset 0 0 0 3px currentColor; mix-blend-mode: multiply; }
@container kn-page (max-width: 640px) { .kh .kh-honour { gap: 6px 16px; } .kh .kh-honour > .kh-face { width: 120px !important; height: 120px !important; } .kh .kh-honour > div { gap: 6px; } }
`;

/** Down onto the page, and then everybody jumps. */
function stampOn(stamp: HTMLElement, page: HTMLElement): void {
  const audio = houseAudio(), land = (gap: number): void => { audio.playSfx('stamp', { delay: gap }); audio.playSfx('cheer', { gain: 0.5, delay: gap + 0.12 }); };
  if (isCalm() || typeof stamp.animate !== 'function') { land(0); shake(page, 'knock'); return; }
  const { waitMs, fallMs, from } = HONOUR;
  stamp.animate([{ opacity: 0, transform: `scale(${from})` }, { opacity: 1, transform: 'scale(1)' }], { duration: fallMs, delay: waitMs, easing: 'cubic-bezier(.7, 0, 1, .6)', fill: 'backwards' }).onfinish = () => { if (page.isConnected) { land(0); shake(page, 'knock'); } };
}

/** `go` is what comes after it. A name is answered here, or waits with the others if the page is left. */
export function honourPage(desk: Desk<Game>, c: Competition, honour: Honour, title: string, go: () => void): HTMLElement {
  const game = desk.game(), { house } = game, k = knightIn(house, honour.knightId)!, SAY = HONOUR.words, move = honour.what === 'move' ? honour.move : null, offer = honour.what === 'name' ? honour.offer : null;
  const name = move ? move.name : offer!.name, stamp = el('strong', { class: 'kh-stamp', text: name });
  const page = el('section', { class: 'kn-card kn-paper kh-honour' }, face(withReaction(asSeen(game, k), 'victory'), house.colours, 168), el('div', {}, el('h2', { text: move ? `${knownAs(k)}. ${SAY.move}` : `${k.name}. ${SAY.name}` }), stamp,
    el('p', { text: move ? move.promise : offer!.because }), ...(offer?.instead ? [el('p', { class: 'kn-soft', text: SAY.replaces(offer.instead) })] : [])));
  const answer = (sticks: boolean) => (): void => { const now = desk.game(), said = answerName(now.house, k.id, offer!.id, sticks); if (said.ok) { desk.set({ ...now, house: said.house }); desk.saveNow(); } go(); };
  const node = screen({ title, body: [el('style', { text: HONOUR_CSS }), page], left: honourPostcard(game, c, k.id, move ? `${k.name} has a move` : knownAs({ name: k.name, byname: name }), move ? `${name}. ${move.promise}` : offer!.because),
    right: move ? [button(SAY.go, go, { kind: 'main' }).node] : [button(SAY.never, answer(false)).node, button(SAY.sticks, answer(true), { kind: 'main' }).node] });
  requestAnimationFrame(() => stampOn(stamp, page));
  return node;
}
