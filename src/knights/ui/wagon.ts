// src/knights/ui/wagon.ts — the wagon and its eight spaces: what is on it, drawn, and a button for everything that could be.
import { el } from '../../ui/dom';
import { CARGO, spaceFor, STAGE_WORDS as SAY, STAGES } from '../stages';
import { CARGO_IDS, type CargoId } from '../tourney';
import { mark } from './marks';
import { plural } from './words';

const INK: Readonly<Record<string, string>> = { b: '#8a5a2b', d: '#4a2f18', s: '#c3ccd6', g: '#7d8794', r: '#c8452f', y: '#f0c04a', w: '#f3e3bd', n: '#6a8f3c', k: '#1b1a24', p: '#d98a8a' };
/** Twelve dots across and ten down, one letter a dot (INK), and nothing at a full stop. */
const PICTURES: Readonly<Record<CargoId, string>> = {
  joust: '..........rw/.........rw./........wr../.......rw.../kkkk..wr..../kryk.rw...../kyrkwr....../kryk......../.kk........./............',
  armour: '....ssss..../...ssssss.../...skkkks.../...ssssss.../....gssg..../.ssssssssss./.sgssssssgs./.s.ssyyss.s./...ssssss.../...gg..gg...',
  bows: '...bb......./.....bb...../......wb..../.......wb.../yssssssswbrr/.......wb.../......wb..../.....bb...../...bb......./............',
  smith: '.......bb.../....ggggb.../....ggggb.../........b.../............/.sssssssss../sssssssssss./...ggggg..../....ggg...../..ggggggg...',
  healer: '....wwww..../....wbbw..../....bbbb..../.wwwwwwwwww./.wwwwrrwwww./.wwwrrrrwww./.wwwrrrrwww./.wwwwrrwwww./.wwwwwwwwww./............',
  horse: '.......b.b../......bbbbb./.....dbbkbb./....dbbbbbbb/....dbbbb.bb/...dbbbb..../bbbbbbbb..../bbbbbbbb..../b.b...b.b.../d.d...d.d...',
  feast: '....w..w..../.....ww...../..pppppppp../.pwppppppwp./yyyyyyyyyyyy/ybybybybybyb/.yyyyyyyyyy./.gggggggggg./..gggggggg../............',
  goods: '...nn..rr.../..nnnnrrrr../..pppprrrr../.bbbbbbbbbb./.bdbdbdbdbb./.bbbbbbbbbb./.bbdbdbdbdb./.bbbbbbbbbb./..bbbbbbbb../............',
  chariot: 'rr........../rrr........./rrrr....rr../rrrrrrrrrr../ryyryyryyr../rrrrrrrrrrbb/..bbbbb...bb/.bb.b.bb..../.bbbkbbb..../..bbbbb.....',
};
export function cargoIcon(id: CargoId): HTMLCanvasElement {
  const c = el('canvas', { class: 'kh-cargo', attrs: { width: '12', height: '10', 'aria-hidden': 'true' } }), ctx = c.getContext('2d')!;
  PICTURES[id].split('/').forEach((row, y) => [...row].forEach((dot, x) => { const ink = INK[dot]; if (ink) { ctx.fillStyle = ink; ctx.fillRect(x, y, 1, 1); } }));
  return c;
}

/** The wagon with these on it, in the order they went on. */
export function wagonArt(cargo: readonly CargoId[]): HTMLElement {
  const used = spaceFor(cargo), free = Math.max(0, STAGES.wagon - used);
  return el('div', { class: 'kh-wagon', attrs: { role: 'img', 'aria-label': `${SAY.page.pack(used, STAGES.wagon)}: ${cargo.map((c) => CARGO[c].name).join(', ')}` } },
    el('div', { class: 'kh-load' }, ...cargo.map((c) => { const n = el('span', { class: 'kh-crate' }, cargoIcon(c)); n.style.gridColumn = `span ${STAGES.spaces[c]}`; return n; }), ...Array.from({ length: free }, () => el('span', { class: 'kh-space' }))), el('div', { class: 'kh-wheels' }, el('i'), el('i')));
}

/** Choosing what goes. `needed` is said about whatever this stage can't be done without. */
export function packer(start: readonly CargoId[], needed: ReadonlySet<CargoId>, onChange: (cargo: readonly CargoId[]) => void): HTMLElement {
  let cargo = [...start];
  const picture = el('div'), count = el('p', { class: 'kh-spaces', attrs: { role: 'status' } }), missing = el('p', { class: 'kn-soft' });
  const tiles = CARGO_IDS.map((id) => {
    const node = el('button', { class: 'kn-btn kn-plain kh-pack', attrs: { type: 'button', 'aria-pressed': 'false' }, onClick: () => { if (node.getAttribute('aria-disabled')) return; cargo = cargo.includes(id) ? cargo.filter((c) => c !== id) : [...cargo, id]; show(); onChange(cargo); } },
      cargoIcon(id), el('span', {}, el('span', { class: 'kn-label' }, mark('chosen'), CARGO[id].name), el('small', {}, el('b', { text: `${plural(STAGES.spaces[id], 'space')}. ` }), CARGO[id].does)));
    return { id, node };
  });
  function show(): void {
    const used = spaceFor(cargo);
    picture.replaceChildren(wagonArt(cargo)); count.textContent = SAY.page.pack(used, STAGES.wagon);
    for (const { id, node } of tiles) {
      const on = cargo.includes(id);
      node.setAttribute('aria-pressed', String(on));
      if (!on && used + STAGES.spaces[id] > STAGES.wagon) node.setAttribute('aria-disabled', 'true'); else node.removeAttribute('aria-disabled');
    }
    const left = CARGO_IDS.filter((c) => needed.has(c) && !cargo.includes(c));
    missing.textContent = cargo.length ? left.map((c) => CARGO[c].without).join(' ') : SAY.page.empty;
  }
  show();
  return el('div', { class: 'kh-packing' }, el('div', { class: 'kh-packed' }, picture, count, missing), el('div', { class: 'kh-packs', attrs: { role: 'group', 'aria-label': 'What goes on the wagon' } }, ...tiles.map((t) => t.node)));
}
