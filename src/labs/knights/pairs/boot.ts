// src/labs/knights/pairs/boot.ts — `/#pairslab`: any two pairs, with anything, on any seed.
//
// Saves nothing. The address carries all of it, so a good fight can be sent to someone:
// #pairslab?left=torra.sword.mail,cael.spear.light&right=bram.axe.light,osric.mace.plate&orders=both.fetch~each.leave&seed=12
import { KNIGHT_IDS } from '../../../art/knights';
import { ARMOUR_INFO, DOWN_INFO, IF_DOWN, PAIR_ARMOURS, PAIR_WEAPONS, WAY_INFO, WAYS_TO_FIGHT, WEAPON_INFO, type Side } from '../../../knights/pairs';
import { openPairs, type Phase } from '../../../knights/pairs/screen';
import { houseAudio } from '../../../knights/ui/settings';
import { button, h, labLink, reloadOnHop } from '../controls';
import { KNIGHTS_LAB_HASH, PAIRS_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { boutFromHash, fightFor, figuresFor, hashFor, nextSeed, shuffled, someone, stranger, type Bout, type Slot } from './state';
import { PAIRS_LAB_CSS } from './style';

export interface PairsLab { root: HTMLElement; bout(): Bout; phase(): Phase; stop(): void }

export function bootPairsLab(): PairsLab {
  document.title = 'Pairs lab · Knights of Brackenford';
  let bout = boutFromHash(location.hash, nextSeed(Date.now() % 99999)), draft = bout;
  const share = (): void => history.replaceState(null, '', location.pathname + location.search + hashFor(bout));
  const show = (b: Bout) => ({ fight: fightFor(b), figures: figuresFor(b), occasion: `Seed ${b.seed}` });
  const pairsButton = button('Pairs', () => showPanel(panel.hidden), { attrs: { 'aria-expanded': 'false', 'aria-controls': 'pf-panel' } });

  // ── Who, and with what ───────────────────────────────────────────────────
  const pick = <T extends string>(name: string, all: readonly T[], label: (x: T) => string, value: T, set: (x: T) => void): HTMLSelectElement => {
    const s = h('select', { attrs: { 'aria-label': name } }, ...all.map((x) => { const at = h('option', { text: label(x), attrs: { value: x } }); if (x === value) at.setAttribute('selected', ''); return at; }));
    s.addEventListener('change', () => { set(s.value as T); drawPanel(); });
    return s;
  };
  const form = h('div', { class: 'pf-form' });
  const panel = h('section', { class: 'pf-panel', attrs: { id: 'pf-panel', role: 'dialog', 'aria-label': 'Choose both sides', tabindex: '-1' } }, form,
    h('div', { class: 'pf-foot' }, button('Anything', () => { draft = shuffled(nextSeed(draft.seed)); drawPanel(); }), button('Close', () => showPanel(false)), button('Fight', () => { showPanel(false); rebook(draft); }, { class: 'pf-go' })));
  panel.hidden = true;
  const NOBODY = 'nobody', STRANGER = 'stranger';
  function drawPanel(): void {
    const taken = [...draft.left, ...draft.right].map((s) => s.id);
    form.replaceChildren(...(['left', 'right'] as const).map((side: Side) => {
      const team = draft[side], put = (i: number, s: Slot | null): void => { const next = s ? [...team.slice(0, i), s, ...team.slice(i + 1)] : team.filter((_, n) => n !== i); draft = { ...draft, [side]: next }; };
      const order = (o: Partial<Bout['orders'][Side]>): void => { draft = { ...draft, orders: { ...draft.orders, [side]: { ...draft.orders[side], ...o } } }; };
      const row = (i: number): HTMLElement => {
        const s = team[i], free = KNIGHT_IDS.filter((id) => id === s?.id || !taken.includes(id)), who: string[] = [...(s && !free.includes(s.id as never) ? [s.id] : []), ...free, STRANGER, ...(i ? [NOBODY] : [])];
        const names = pick(`${side} ${i + 1}`, who, (id) => (id === STRANGER ? 'A stranger' : id === NOBODY ? 'Nobody' : someone(id).name), s?.id ?? NOBODY, (id) => put(i, id === NOBODY ? null : { ...(s ?? { weapon: 'sword', armour: 'light' }), id: id === STRANGER ? stranger(nextSeed(draft.seed + i + (side === 'left' ? 7 : 70))) : id }));
        return h('div', { class: 'pf-row' }, names, ...(s ? [pick('Weapon', PAIR_WEAPONS, (w) => WEAPON_INFO[w].name, s.weapon, (weapon) => put(i, { ...s, weapon })), pick('Armour', PAIR_ARMOURS, (a) => ARMOUR_INFO[a].name, s.armour, (armour) => put(i, { ...s, armour }))] : []));
      };
      const { way, down } = draft.orders[side];
      return h('fieldset', {}, h('legend', { text: side === 'left' ? 'Yours' : 'Theirs' }), row(0), row(1),
        ...(team.length > 1 ? [h('div', { class: 'pf-row' }, pick('How they fight', WAYS_TO_FIGHT, (w) => WAY_INFO[w].name, way, (w) => order({ way: w })), pick('If one goes down', IF_DOWN, (d) => DOWN_INFO[d].name, down, (d) => order({ down: d })))] : []));
    }));
  }
  function showPanel(open: boolean): void {
    if (open) { draft = bout; drawPanel(); }
    const had = panel.contains(document.activeElement);
    panel.hidden = !open; pairsButton.setAttribute('aria-expanded', String(open)); screen.pause(open);
    if (open) panel.focus({ preventScroll: true }); else if (had) pairsButton.focus({ preventScroll: true });
  }

  // ── The fight ────────────────────────────────────────────────────────────
  // Ahead of the screen's own stylesheet, which has the last word on anything they share.
  const style = h('style', { text: KNIGHTS_LAB_CSS + PAIRS_LAB_CSS });
  document.head.append(style);
  const screen = openPairs(document.body, {
    ...show(bout), audio: houseAudio(),
    endings: [{ label: 'Anything', act: () => rebook(shuffled(nextSeed(bout.seed))) }, { label: 'New seed', act: () => rebook({ ...bout, seed: nextSeed(bout.seed) }) }],
    tools: { start: [labLink('Art lab', KNIGHTS_LAB_HASH, 'Go to the art lab')], end: [pairsButton] },
  });
  screen.root.classList.add('kl'); screen.root.append(panel);
  function rebook(to: Bout): void { bout = to; share(); screen.load(show(to)); }

  const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape' && !panel.hidden) showPanel(false); };
  window.addEventListener('keydown', onKey);
  const unhop = reloadOnHop(PAIRS_LAB_HASH);
  share();
  return { root: screen.root, bout: () => bout, phase: screen.phase, stop: () => { window.removeEventListener('keydown', onKey); unhop(); screen.close(); style.remove(); } };
}
