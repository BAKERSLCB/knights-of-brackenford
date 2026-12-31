// src/knights/ui/wagon.ts — the packing slip, from the same load as the picture and the party.
import { cargoArt } from '../../art/knights/road/cargo';
import { el } from '../../ui/dom';
import { toCanvas } from '../joust/canvas';
import { CARGO, spaceFor, STAGE_WORDS as SAY, STAGES } from '../stages';
import { CARGO_IDS, type CargoId } from '../tourney';
import { mark } from './marks';
import { list, plural } from './words';

export function cargoIcon(id: CargoId): HTMLCanvasElement {
  const c = toCanvas(cargoArt(id));
  c.className = 'kh-cargo';
  c.setAttribute('aria-hidden', 'true');
  return c;
}

/** What is on board, in packing order. Two spaces for the lances, three for a chariot, etc. */
export function cargoStrip(cargo: readonly CargoId[], capacity: number): HTMLElement {
  const row = el('span', { class: 'kh-luggage', attrs: { role: 'img', 'aria-label': cargo.length ? list(cargo.map((id) => CARGO[id].name)) : SAY.page.empty } });
  row.style.gridTemplateColumns = `repeat(${capacity}, minmax(0, 1fr))`;
  for (const id of cargo) {
    const crate = el('span', { attrs: { title: CARGO[id].name } }, cargoIcon(id));
    crate.style.gridColumn = `span ${STAGES.spaces[id]}`;
    row.append(crate);
  }
  for (let i = spaceFor(cargo); i < capacity; i++) row.append(el('span', { class: 'is-empty' }));
  return row;
}

/** A tap on a packed item always frees the space, even when nothing else fits.
 * Keep the buttons themselves in place for keyboard focus and the scroll position. */
export function packer(start: readonly CargoId[], capacity: number, needed: ReadonlySet<CargoId>, onChange: (cargo: readonly CargoId[]) => void, unavailable: Partial<Record<CargoId, string | null>> = {}): HTMLElement {
  let cargo = start;
  // Keep the kit for announced events in the first row, even after taking it off.
  const order = [...CARGO_IDS].sort((a, b) => Number(needed.has(b)) - Number(needed.has(a)));
  const tiles = order.map((id) => {
    const status = el('small', { class: 'kh-packing-state' });
    const node = el('button', { class: 'kn-btn kn-plain kh-bundle', attrs: { type: 'button', 'data-cargo': id }, onClick: () => {
      if (node.getAttribute('aria-disabled')) return;
      cargo = cargo.includes(id) ? cargo.filter((c) => c !== id) : [...cargo, id];
      show(); onChange(cargo);
    } }, cargoIcon(id), el('span', {}, el('b', { text: CARGO[id].name }), status, el('small', { text: CARGO[id].does })));
    return { id, node, status };
  });
  function show(): void {
    const room = capacity - spaceFor(cargo);
    for (const { id, node, status } of tiles) {
      const on = cargo.includes(id), weight = STAGES.spaces[id];
      const reason = on ? null : unavailable[id] ?? (weight > room ? SAY.page.makeRoom(plural(weight - room, 'space')) : null);
      node.setAttribute('aria-pressed', String(on));
      if (reason) node.setAttribute('aria-disabled', 'true'); else node.removeAttribute('aria-disabled');
      const action = on ? SAY.page.packed : needed.has(id) ? SAY.page.needed : SAY.page.packIt;
      status.replaceChildren(mark(on ? 'good' : reason ? 'locked' : needed.has(id) ? 'bad' : 'chosen'), reason ?? `${action} · ${plural(weight, 'space')}`);
    }
  }
  show();
  return el('div', { class: 'kh-bundles', attrs: { role: 'group', 'aria-label': SAY.page.load } }, ...tiles.map((t) => t.node));
}
