// The two things to check before choosing the party. Keep the final placings and
// the stories of events already held in tourTable.ts.
import { departureArt } from '../../art/knights/road/wagon';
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

function picture(game: Game, cargo: readonly CargoId[]): HTMLCanvasElement {
  const badge = game.banner.raised?.badge ?? game.house.knights[0]?.look.emblem ?? 'cross';
  const scene = toCanvas(departureArt(game.house.colours, cargo, badge));
  scene.className = 'kh-wagon'; scene.setAttribute('aria-hidden', 'true');
  return scene;
}

export function loaded(game: Game, cargo: readonly CargoId[], edit: () => void): HTMLElement {
  const count = W.pack(spaceFor(cargo), STAGES.wagon);
  return el('div', { class: 'kh-loaded' },
    el('div', { class: 'kh-contest-title' }, el('h2', { text: W.load }), el('b', { text: count })),
    el('button', { class: 'kn-btn kn-plain kh-repack', attrs: { type: 'button' }, onClick: edit }, picture(game, cargo),
      el('span', { class: 'kh-slip' }, cargoStrip(cargo, STAGES.wagon), el('span', { text: W.edit }), arrow())));
}

/** The close-up packing page. Back discards the draft. Done keeps it until you set off. */
export function editLoad(game: Game, stop: Stop, start: readonly CargoId[], cancel: () => void, accept: (cargo: readonly CargoId[]) => void): HTMLElement {
  let cargo = start;
  const count = el('b', { attrs: { role: 'status' } }), art = el('div', { class: 'kh-packed' }), warning = el('div', { class: 'kh-total', attrs: { role: 'status' } });
  function draw(now: readonly CargoId[]): void {
    cargo = now;
    const left = stop.events.filter((o) => !o.stage?.secret && kitFor(o) && !cargo.includes(kitFor(o)!)).map((o) => textOf(o).title);
    count.textContent = W.pack(spaceFor(cargo), STAGES.wagon);
    art.replaceChildren(picture(game, cargo), cargoStrip(cargo, STAGES.wagon));
    warning.replaceChildren(left.length ? toned('bad', W.missed(list(left))) : el('span', { text: cargo.length ? W.unload : W.empty }));
  }
  const { kits } = stageKits(game, stop);
  const choices = packer(cargo, STAGES.wagon, kits, draw, { chariot: whyNoChariot(game), feast: whyNotGo(game, 'wagon', ['feast']) });
  draw(cargo);
  return screen({ title: W.load, back: { name: 'Back', go: cancel }, status: [count, crowns(game.house.crowns)],
    body: [el('style', { text: WAGON_CSS }), el('div', { class: 'kh-packing' }, art, choices)],
    left: [warning], right: [button(W.useLoad, () => accept(cargo), { kind: 'main' }).node] });
}
