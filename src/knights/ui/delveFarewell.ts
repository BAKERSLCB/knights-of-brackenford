// src/knights/ui/delveFarewell.ts — somebody nobody went back for. One page before the Crier, on the morning it is too late, and the same people
// again at the bottom of the hole's page, for good. It says who they were and one fact. It is the only page in the game with no jokes on it.
import { bareheaded, HOUSES, KNIGHT_IDS, KNIGHTS } from '../../art/knights';
import { knightStoneArt } from '../../art/knights/village/knightStone';
import { el, hintScroll } from '../../ui/dom';
import { REMEMBERED } from '../delve';
import { remembered, type Game, type Grave } from '../game';
import { toCanvas } from '../joust/canvas';
import { knownAs } from '../people';
import { face } from './faces';
import { button, thumbs } from './parts';
import { plural } from './words';

/** What the hole's page is told when it is the stone that was tapped, and what the list of them is called there. */
export const NOT_FORGOTTEN = 'not-forgotten';

export const STONE_CSS = `.kh .kh-stone { flex: none; display: grid; place-items: end center; overflow: hidden; border-radius: 8px; background: var(--kn-raised); } .kh .kh-stone canvas { height: 92%; image-rendering: pixelated; }`;
/** The menu waits too: there is one way off this page. */
const FAREWELL_CSS = `
.kh:has(> .kh-over > .kh-goodbye) > :is(.kh-rail, .kh-menu) { display: none; } .kh:has(> .kh-over > .kh-goodbye) > .kh-over { left: 0; --kn-notch-l: initial; }
.kh .kh-goodbye { grid-template-rows: minmax(0, 1fr) auto; } .kh .kh-goodbye > .kn-body { display: grid; align-content: safe center; justify-content: center; } .kh .kh-goodbye-who { display: grid; grid-template-columns: auto minmax(0, 340px); gap: 20px; align-items: center; }
.kh .kh-goodbye-who > div { display: grid; gap: 8px; } .kh .kh-goodbye-who p { font-size: var(--kn-text-button); line-height: 1.45; text-wrap: pretty; } .kh .kh-goodbye-who .kn-soft { font-size: var(--kn-text-body); }
${STONE_CSS}
`;
const LIST_CSS = `
.kh .kh-remembered { display: grid; gap: 8px; justify-items: start; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--kn-line); } .kh .kh-remembered ul { width: 100%; display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 10px 16px; }
.kh .kh-remembered li { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0 10px; align-items: start; } .kh .kh-remembered li strong { font: 400 var(--kn-text-name)/1.05 var(--kn-pixel); overflow-wrap: anywhere; } .kh .kh-remembered li p { font-size: var(--kn-text-body); line-height: 1.35; }
${STONE_CSS}
`;

/** Them, with nothing on their head. If the save has lost what they looked like, it is the stone, and their name is beside it either way. */
export function likenessOf({ figure }: Partial<Pick<Grave, 'figure'>>, house: Game['house']['colours'], size: number): HTMLElement {
  if (figure) try {
    const bare = bareheaded(figure), { look } = bare;
    // Somebody drawn as a picture is found by their head, and one that isn't there would be an empty frame.
    if (look.face || KNIGHT_IDS.some((id) => KNIGHTS[id].look.head === look.head)) return face(bare, house, size);
  } catch { /* The stone, then. */ }
  const node = el('span', { class: 'kh-stone', attrs: { 'aria-hidden': 'true' } }, toCanvas(knightStoneArt(HOUSES[house] ? house : 'lastlight-teal')));
  node.style.width = node.style.height = `${size}px`;
  return node;
}
/** How long, if anybody kept count. */
const served = ({ seasons }: Grave): string[] => (Number.isInteger(seasons) && seasons > 0 ? [REMEMBERED.seasons(seasons)] : []);
const spoken = ({ name, byname }: Grave): string => knownAs({ name, ...(byname ? { byname } : {}) });

/** The page for one of them. `on` is what "Go on" does. */
export function farewell(game: Game, grave: Grave, on: () => void): HTMLElement {
  const { name, title, byname, best, line } = grave, body = el('div', { class: 'kn-body', attrs: { tabindex: '-1' } }, el('style', { text: FAREWELL_CSS }), el('div', { class: 'kh-goodbye-who' }, likenessOf(grave, game.house.colours, 132),
    el('div', {}, el('h1', { text: title || name }), ...(byname ? [el('p', { class: 'kn-soft', text: spoken(grave) })] : []), el('p', { text: [...served(grave), ...(best ? [best] : []), line].join(' ') }), el('p', { text: grave.tried ? REMEMBERED.tried : REMEMBERED.nobody }))));
  hintScroll(body);
  return el('section', { class: 'kn kn-screen kh-goodbye', attrs: { 'aria-label': title || name } }, body, thumbs([], [button(REMEMBERED.on, on).node]));
}

/** Everybody who didn't come back up, oldest first, for the bottom of the hole's page. Null while there is nobody. */
export function notForgotten(game: Game): HTMLElement | null {
  const graves = remembered(game);
  if (!graves.length) return null;
  return el('section', { class: 'kh-remembered', attrs: { id: NOT_FORGOTTEN, 'aria-label': REMEMBERED.heading } }, el('style', { text: LIST_CSS }), el('h2', { text: REMEMBERED.heading }),
    el('ul', {}, ...graves.map((g) => el('li', {}, likenessOf(g, game.house.colours, 56), el('div', {}, el('strong', { text: spoken(g) }), el('p', { class: 'kn-soft', text: served(g).length ? plural(g.seasons, 'season') : '' }), el('p', { text: g.line }))))));
}
