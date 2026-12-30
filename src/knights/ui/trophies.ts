// src/knights/ui/trophies.ts — the seven silly trophies on a page and in the village: their pictures, the line on a stage's page, and the shelf.
import { trophyArt, trophyPileArt, trophyShelfArt, inTown, villagerArt } from '../../art/knights';
import type { Guest } from '../../labs/knights/villageStage';
import { el } from '../../ui/dom';
import { ownerOf, trophiesOpen, trophyAt, type Desk, type Game } from '../game';
import type { Cargo } from '../homecoming';
import { toCanvas } from '../joust/canvas';
import type { Stop } from '../tourney';
import { heldOf, TROPHIES, TROPHY_IDS, TROPHY_WORDS as SAY, type TrophyId } from '../trophies';
import { isCalm } from './motion';

/** One of them, at so many CSS pixels to an art pixel. */
export function trophyPicture(id: TrophyId, scale = 2): HTMLElement {
  const art = toCanvas(trophyArt(id)); art.style.width = `${art.width * scale}px`;
  return el('span', { class: 'kh-trophy-art', attrs: { 'aria-hidden': 'true' } }, art);
}
/** All of them at once, in a heap. */
export function trophyPile(scale = 1.5): HTMLElement {
  const art = toCanvas(trophyPileArt(1)); art.style.width = `${art.width * scale}px`;
  return el('span', { class: 'kh-trophy-art is-pile', attrs: { 'aria-hidden': 'true' } }, art);
}

/** Before you decide to go: that this stage's trophy is theirs, or that you have it and could lose it. At your own, whatever could be taken home from it. Tapping it shows all seven. */
export function trophyLine(desk: Desk<Game>, stop: Stop): HTMLElement[] {
  const game = desk.game(), at = trophyAt(game, stop), held = stop.host === game.house.colours ? heldOf(game.trophies) : [];
  if (!at && !held.length) return [];
  const { name } = at ? TROPHIES[at.id] : { name: '' };
  return [el('button', { class: `kn-btn kn-plain kh-trophy${at ? (at.yours ? ' is-yours' : '') : ' is-lot'}`, attrs: { type: 'button' }, onClick: () => desk.go('trophies') },
    el('span', { class: 'kh-trophy-row' }, ...(at ? [trophyPicture(at.id, 1.5)] : held.map((id) => trophyPicture(id, 1)))), el('span', { text: at ? (at.yours ? SAY.atStake : SAY.theirs)(name) : SAY.atYours }))];
}
/** What changed hands at this stage, once it is over. Nothing, if nothing did. */
export function trophyNews(game: Game, stop: Stop): HTMLElement[] {
  const { last } = game.trophies, id = last?.stage === stop.id ? last.won ?? last.lost : undefined;
  if (!id) return [];
  return [el('p', { class: 'kh-trophy-news' }, trophyPicture(id), el('strong', { text: last!.won ? SAY.won(TROPHIES[id].name) : SAY.lost(TROPHIES[id].name, ownerOf(game, id)) }))];
}

// ── In the village ─────────────────────────────────────────────────────────

/** What the guest is called when it is tapped. */
export const SHELF = 'trophies';
/** At the back of the square, against the wall of the keep. It is road, so nothing can be built there. */
export const SHELF_AT = inTown({ gx: 7.2, gy: 4.08 });
/** Two of the village who have been told to hold it up. */
const HOLDERS = [{ ...inTown({ gx: 6.95, gy: 4.72 }), right: true, look: { gown: 0xc95b37, hat: 'cap' as const, beard: true } }, { ...inTown({ gx: 7.95, gy: 4.3 }), right: false, look: { gown: 0x5484bb, hat: 'kerchief' as const, long: true } }];
/** Which way it is going. It has not fallen yet. */
const SWAY = [0, 1, 2, 1, 0, -1, -2, -1] as const, SWAY_MS = 240;

const painted = new Map<string, HTMLCanvasElement>();
const once = (key: string, paint: () => Parameters<typeof toCanvas>[0]): HTMLCanvasElement => { let c = painted.get(key); if (!c) painted.set(key, c = toCanvas(paint())); return c; };
/** What is on the shelf with one of them still on its way home. The seventh comes with all of them on the cart, so then there is nothing on it. */
export const onShelf = (game: Pick<Game, 'trophies'>, coming: Cargo | null): TrophyId[] => (coming === 'all-seven' ? [] : heldOf(game.trophies).filter((id) => coming !== `trophy-${id}`));

/** The shelf with your trophies on it, or the heap that all seven of them make. `coming` is whatever is on a cart just now. */
export function shelfAbout(game: Game, ms: number, coming: Cargo | null): Guest[] {
  if (!trophiesOpen(game)) return [];
  const held = onShelf(game, coming), still = isCalm();
  if (held.length < TROPHY_IDS.length) return [{ id: SHELF, ...SHELF_AT, right: true, image: once(`shelf/${held.join()}`, () => trophyShelfArt(held)), shadow: 29, whole: true }];
  const beat = still ? 0 : Math.floor(ms / SWAY_MS), lean = SWAY[beat % SWAY.length]!;
  return [
    { id: SHELF, ...SHELF_AT, right: true, image: once(`pile/${lean}/${beat % 3}`, () => trophyPileArt(lean, beat % 3)), shadow: 22, whole: true },
    ...HOLDERS.map(({ look, ...at }, i): Guest => { const frame = still ? 1 : (beat + i) % 4; return { id: `${SHELF}/${i}`, ...at, image: once(`holder/${i}/${frame}`, () => villagerArt(look, 'cheer', frame)), shadow: 5, mute: true }; }),
  ];
}
