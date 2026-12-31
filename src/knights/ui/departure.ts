// The two things to check before choosing the party. Keep the final placings and
// the stories of events already held in tourTable.ts.
import type { PixelBuffer } from '../../art/pixel';
import { departureArt, roadside } from '../../art/knights/road/wagon';
import { el } from '../../ui/dom';
import { kitFor, stageKits, whyNoChariot, whyNotGo, type Game } from '../game';
import { toCanvas } from '../joust/canvas';
import { CARGO, spaceFor, STAGE_WORDS as SAY, STAGES } from '../stages';
import { numbersOf, pointsAt, textOf, type CargoId, type Offer, type Stop } from '../tourney';
import { crowns } from './faces';
import { button, screen, toned } from './parts';
import { cargoIcon, cargoStrip, packer } from './wagon';
import { WAGON_CSS } from './wagonStyle';
import { list, plural } from './words';

const W = SAY.page;
const arrow = (): HTMLElement => el('i', { class: 'kh-chevron', attrs: { 'aria-hidden': 'true' } });

/** Don't let the icon, kit or purse give away a secret. */
function billRow(o: Offer, cargo: readonly CargoId[] | null, noCart: string | null): HTMLElement {
  const secret = o.stage?.secret, { title, pitch } = secret ? SAY.secret : textOf(o);
  const kit = secret ? null : kitFor(o), prize = secret ? null : numbersOf(o).prizes.find((p) => p.place === 1);
  const missing = kit === 'chariot' && noCart ? W.noRace : kit && cargo && !cargo.includes(kit) ? W.needs(CARGO[kit].name.toLowerCase()) : '';
  const details = el('p', { class: 'kh-pitch', text: prize ? `${pitch} ${W.renown(prize.renown)}` : pitch });
  details.hidden = true;
  const label = el('span', {}, el('b', { text: title }), ...(missing ? [toned('bad', missing)] : []));
  const win = el('span', { class: 'kh-stakes' }, ...(prize ? [crowns(prize.crowns), el('small', { text: plural(pointsAt(o, 1), 'point') })] : []));
  const toggle = el('button', { class: 'kn-btn kn-plain kh-contest', attrs: { type: 'button', 'aria-expanded': 'false' }, onClick: () => {
    details.hidden = !details.hidden; toggle.setAttribute('aria-expanded', String(!details.hidden));
  } }, ...(kit ? [cargoIcon(kit)] : []), label, win, arrow());
  return el('li', {}, toggle, details);
}

export function programme(stop: Stop, cargo: readonly CargoId[] | null, noCart: string | null, trophies: HTMLElement[]): HTMLElement {
  const events = el('ol', { class: 'kh-events' }, ...stop.events.map((o) => billRow(o, cargo, noCart)));
  return el('div', { class: 'kh-programme' }, el('div', { class: 'kh-contest-title' }, el('h2', { text: W.on }), el('small', { text: W.winner })), events, ...trophies);
}

export interface WagonView {
  title: string;
  capacity: number;
  paint(cargo: readonly CargoId[]): PixelBuffer;
}

function houseWagon(game: Game): WagonView {
  const badge = game.banner.raised?.badge ?? game.house.knights[0]?.look.emblem ?? 'cross';
  return { title: W.load, capacity: STAGES.wagon, paint: (cargo) => departureArt(game.house.colours, cargo, badge) };
}

function picture(view: WagonView, cargo: readonly CargoId[]): HTMLCanvasElement {
  const scene = toCanvas(view.paint(cargo));
  scene.className = 'kh-wagon'; scene.setAttribute('aria-hidden', 'true');
  return scene;
}

export function loaded(game: Game, cargo: readonly CargoId[], edit: () => void): HTMLElement {
  const view = houseWagon(game);
  return wagonCard({ ...view, paint: (items) => roadside(view.paint(items)) }, cargo, edit);
}

export function wagonCard(view: WagonView, cargo: readonly CargoId[], edit: () => void): HTMLElement {
  const count = W.pack(spaceFor(cargo), view.capacity);
  return el('div', { class: 'kh-loaded' },
    el('div', { class: 'kh-contest-title' }, el('h2', { text: view.title }), el('b', { text: count })),
    el('button', { class: 'kn-btn kn-plain kh-repack', attrs: { type: 'button' }, onClick: edit }, picture(view, cargo),
      el('span', { class: 'kh-slip' }, cargoStrip(cargo, view.capacity), el('span', { text: W.edit }), arrow())));
}

/** The close-up packing page. Back discards the draft. Done keeps it until you set off. */
export function editLoad(game: Game, stop: Stop, start: readonly CargoId[], cancel: () => void, accept: (cargo: readonly CargoId[]) => void): HTMLElement {
  return packingPage(houseWagon(game), stop, start, {
    cancel, accept, purse: game.house.crowns, kits: stageKits(game, stop).kits,
    unavailable: { chariot: whyNoChariot(game), feast: whyNotGo(game, 'wagon', ['feast']) },
  });
}

export function missedEvents(stop: Stop, cargo: readonly CargoId[]): string[] {
  return stop.events.flatMap((o) => {
    const kit = o.stage?.secret ? null : kitFor(o);
    return kit && !cargo.includes(kit) ? [textOf(o).title] : [];
  });
}

interface Packing {
  purse: number;
  kits: ReadonlySet<CargoId>;
  unavailable?: Partial<Record<CargoId, string | null>>;
  cancel(): void;
  accept(cargo: readonly CargoId[]): void;
}

export function packingPage(view: WagonView, stop: Stop, start: readonly CargoId[], options: Packing): HTMLElement {
  let cargo = start;
  const count = el('b', { attrs: { role: 'status' } }), art = el('div', { class: 'kh-packed' }), warning = el('div', { class: 'kh-total', attrs: { role: 'status' } });
  function draw(now: readonly CargoId[]): void {
    cargo = now;
    const left = missedEvents(stop, cargo);
    count.textContent = W.pack(spaceFor(cargo), view.capacity);
    art.replaceChildren(picture(view, cargo), cargoStrip(cargo, view.capacity));
    warning.replaceChildren(left.length ? toned('bad', W.missed(list(left))) : el('span', { text: cargo.length ? W.unload : W.empty }));
  }
  const choices = packer(cargo, view.capacity, options.kits, draw, options.unavailable);
  draw(cargo);
  return screen({ title: view.title, back: { name: 'Back', go: options.cancel }, status: [count, crowns(options.purse)],
    body: [el('style', { text: WAGON_CSS }), el('div', { class: 'kh-packing' }, art, choices)],
    left: [warning], right: [button(W.useLoad, () => options.accept(cargo), { kind: 'main' }).node] });
}
