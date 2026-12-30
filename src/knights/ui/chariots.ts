// src/knights/ui/chariots.ts — a day of chariots on a page: what each one looks like, the heats and the final so far, and changing what
// your crew are told before the next race. Choosing the crew is crew.ts, and the race itself is src/knights/chariots/screen/.
import type { HouseId } from '../../art/knights';
import { el } from '../../ui/dom';
import { KIND_TEXT } from '../armoury';
import { ORDERS_GIVEN, ORDERS_TEXT, WEAPON_TEXT, type Build, type Ground, type Orders } from '../chariots';
import { chariotStill, type Rig } from '../chariots/screen';
import { drawnAs, riderIn, type Game, type Rider } from '../game';
import { lordAt } from '../neighbours';
import { cartLine, recordOf, type RivalRecord } from '../rivals';
import { crewIn, nextRace, type Competition, type RaceDone } from '../tourney';
import { dressed, face } from './faces';
import { houseNamed, shortlyNamed } from './houseNames';
import { mark } from './marks';

/** "Lady Strake", or the house if nobody has the name. */
export const lordOf = (game: Game, house: HouseId): string => lordAt(game, house)?.name ?? houseNamed(house);
/** The same, short enough for a chip. */
const shortly = (game: Game, house: HouseId): string => { const lord = lordAt(game, house); return lord ? lord.name.split(' ').pop()! : shortlyNamed(house); };

/** One chariot to draw, with your own horses in their own coats. */
export const rigOf = (game: Game, house: HouseId, crew: readonly [Rider, Rider], build: Build): Rig => ({ name: shortly(game, house), ...drawnAs(game, house, crew, build) });
export const crewOn = (game: Game, c: Competition, house: HouseId): readonly [Rider, Rider] => crewIn(c, house).map((e) => riderIn(game, c, e.id)) as unknown as readonly [Rider, Rider];

const PLACE = ['1st', '2nd', '3rd', '4th'] as const;
/** What a cart came home as. */
const state = ({ out, alone, hull, full }: RaceDone['carts'][number]): string => (out !== null ? 'Wrecked' : `${alone ? 'Lost a knight. ' : ''}${hull >= full ? 'Not a scratch' : hull / full > 0.6 ? 'A bit bent' : 'Held together with string'}`);

/** What can be seen from the rail: "War cart, ram, axe". */
const brought = ({ cart, part, weapon }: Build): string => [KIND_TEXT.cart[cart.kind].name, ...(part ? [KIND_TEXT.part[part.kind].name.toLowerCase()] : []), ...(weapon ? [WEAPON_TEXT[weapon.kind].name.toLowerCase()] : [])].join(', ');
/** The heats, the final and who is in what, best first in each. */
export function raceBoard(game: Game, c: Competition): HTMLElement {
  const next = nextRace(c), yours = c.mine.length ? game.house.colours : null;
  const row = (house: HouseId, place: string, note: string, cls: string): HTMLElement => dressed(el('p', { class: `kh-side kh-flag${house === yours ? ' is-mine' : ''}${cls}` },
    el('span', {}, `${place} ${shortly(game, house)}`, ...(house === yours ? [el('small', { text: ' yours' })] : [])), el('small', { text: note })), house);
  return el('div', { class: 'kh-board' },
    ...(c.races ?? []).map((r, n) => el('section', {}, el('h3', { text: r.label }), el('div', { class: 'kh-bout' }, ...r.places.map((i, at) => row(r.carts[i]!.house, PLACE[at]!, state(r.carts[i]!), n < 2 ? (at < 2 ? ' is-through' : ' is-out') : at ? '' : ' is-through'))))),
    ...(next ? [el('section', {}, el('h3', { text: next.label }), el('div', { class: 'kh-bout is-next' }, ...next.houses.map((h) => row(h, '', brought(crewIn(c, h)[0].chariot!.build), ''))))] : []));
}
/** The race nobody of yours was in, in two lines. */
export function toldOf(game: Game, r: RaceDone): readonly [string, string] {
  const name = (at: number): string => lordOf(game, r.carts[r.places[at]!]!.house), wrecks = r.carts.filter((x) => x.out !== null), who = wrecks.map((x) => lordOf(game, x.house)), thrown = r.carts.filter((x) => x.alone && x.out === null).map((x) => lordOf(game, x.house));
  const lost = wrecks.length > 2 ? `${wrecks.length} of the four are firewood` : wrecks.length ? `${who.join(' and ')} went home on foot, carrying a wheel` : thrown.length ? `${thrown[0]} finished one knight short, and hasn’t gone back to look` : 'Nobody was wrecked, and the crowd has asked for its money back';
  return [`${r.label}: ${name(0)} won it, and ${name(1)} came second.`, `${lost}.`];
}

/** What anybody in this crew remembers about the last time one of you left a chariot, the latest only. */
export function cartsBetween(game: Game, crew: readonly Rider[]): string[] {
  const all = crew.map(({ id }) => recordOf(game.rivals, id)).filter((r) => r.cart), when = (r: RivalRecord): number => r.cart!.season * 100 + r.cart!.week;
  return all.sort((a, b) => when(b) - when(a)).slice(0, 1).map((r) => cartLine(r, game.house.season));
}

/** What to tell them. `about` says what the chosen one does. */
export function ordersPicker(now: Orders, onPick: (orders: Orders) => void): HTMLElement {
  const about = el('p', { class: 'kn-soft', attrs: { role: 'status' } }), buttons = ORDERS_GIVEN.map((id) => ({ id, node: el('button', { class: 'kn-btn kn-plain', attrs: { type: 'button', 'aria-pressed': 'false' }, onClick: () => { show(id); onPick(id); } }, el('span', { class: 'kn-label' }, mark('chosen'), ORDERS_TEXT[id].name)) }));
  const show = (id: Orders): void => { for (const b of buttons) b.node.setAttribute('aria-pressed', String(b.id === id)); about.textContent = ORDERS_TEXT[id].about; };
  show(now);
  return el('div', { class: 'kh-orders' }, el('div', { class: 'kn-picker', attrs: { role: 'group', 'aria-label': 'What to tell them' } }, ...buttons.map((b) => b.node)), about);
}

/** A picture of one, on whatever ground it is standing on. */
export const stillOf = (rig: Rig, ground: Ground): HTMLElement => el('div', { class: `kh-crew-still${ground === 'mud' || ground === 'soft' ? ' is-mud' : ''}`, attrs: { role: 'img', 'aria-label': 'Your chariot' } }, chariotStill(rig));
/** Both of a crew, small. */
export const crewFaces = (crew: readonly Rider[], house: HouseId, size = 40): HTMLElement => el('span', { class: 'kh-crew-faces' }, ...crew.map((r) => face(r, house, size)));
