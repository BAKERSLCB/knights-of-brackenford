// src/labs/knights/chariots/boot.ts — `/#chariotlab`: any two chariots, any seed, with nobody's house at stake.
//
// Saves nothing. The address carries both chariots, the ground and the seed, so a good race can be sent to someone.
import { CART_KINDS, KIND_TEXT, PART_KINDS } from '../../../knights/armoury/content';
import { GROUNDS, GROUND_TEXT, HORSE_KINDS, ORDERS_GIVEN, ORDERS_TEXT, WEAPON_KINDS, WEAPON_TEXT, type Build } from '../../../knights/chariots';
import { openChariots, type ChariotScreen } from '../../../knights/chariots/screen';
import { openKnightsAudio } from '../../../knights/sound';
import { button, h, labLink, reloadOnHop } from '../controls';
import { CHARIOT_LAB_HASH, KNIGHTS_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { buildCode, buildOf, hashFor, meetFromHash, meetRace, nextSeed, USUAL_ME, type Meet } from './state';

const LAB_CSS = `
.cr .cl-panel { position: absolute; z-index: 5; inset: 56px 12px 12px; overflow: auto; padding: 12px 14px; border-radius: 10px; background: var(--panel); border: 2px solid var(--line); display: grid; grid-template-columns: 1fr 1fr; gap: 6px 18px; align-content: start; }
.cr .cl-panel h2 { margin: 0; font: 400 22px/1 "Jersey 10", sans-serif; color: var(--gold); } .cr .cl-panel fieldset { border: 0; margin: 0; padding: 0; display: grid; gap: 5px; align-content: start; }
.cr .cl-panel label { display: grid; grid-template-columns: 74px minmax(0, 1fr) 84px; gap: 6px; align-items: center; } .cr .cl-panel select { min-height: 40px; min-width: 0; border-radius: 6px; border: 1px solid var(--line); background: var(--raised); color: var(--text); font: 500 14px/1 Inter, system-ui, sans-serif; padding: 0 6px; }
.cr .cl-foot { grid-column: 1 / -1; position: sticky; bottom: -12px; padding: 6px 0 10px; background: var(--panel); display: flex; gap: 6px; justify-content: flex-end; align-items: center; } .cr .cl-foot label { display: flex; margin-right: auto; }
@media (orientation: portrait) { .cr .cl-panel { grid-template-columns: 1fr; } }
`;
export interface ChariotLab { root: HTMLElement; screen: ChariotScreen; stop(): void }

const STEPS = ['Plain', 'Fine', 'Master'], pick = (label: string, options: readonly (readonly [string, string])[], value: string): HTMLSelectElement => { const s = h('select', { attrs: { 'aria-label': label } }, ...options.map(([v, text]) => h('option', { attrs: { value: v }, text }))); s.value = value; return s; };
/** The seven choices less the crew, as a column of lists. */
function builder(title: string, was: Build, asked?: boolean): { node: HTMLElement; read(): Build | null } {
  const parts = buildCode(was).split('.'), kinds = parts.map((p) => p.replace(/\d/, '')), text = KIND_TEXT;
  const rows = ([['Cart', CART_KINDS.map((k) => [k, text.cart[k].name])], ['Horses', HORSE_KINDS.map((k) => [k, text.horse[k].name])], ['Bolted on', PART_KINDS.map((k) => [k, text.part[k].name])], ['Weapon', WEAPON_KINDS.map((k) => [k, WEAPON_TEXT[k].name])], ['Orders', ORDERS_GIVEN.map((k) => [k, ORDERS_TEXT[k].name])]] as [string, [string, string][]][])
    .map(([label, options], i) => ({ label, kind: pick(label, options, kinds[i]!), step: i < 4 ? pick(`${label}, how well made`, STEPS.map((s, n) => [String(n), s]), /\d/.exec(parts[i]!)?.[0] ?? '0') : null }));
  const on = pick(title, [['no', 'What they like'], ['yes', 'This one']], asked ? 'yes' : 'no');
  return { node: h('fieldset', {}, h('h2', { text: title }), ...(asked !== undefined ? [h('label', {}, h('span', { text: 'Bring' }), on)] : []), ...rows.map((r) => h('label', {}, h('span', { text: r.label }), r.kind, ...(r.step ? [r.step] : [])))), read: () => (asked !== undefined && on.value === 'no' ? null : buildOf(rows.map((r) => r.kind.value + (r.step && r.step.value !== '0' ? r.step.value : '')).join('.'))) };
}

export function bootChariotLab(): ChariotLab {
  document.title = 'Chariot lab · Knights of Brackenford';
  let meet: Meet = meetFromHash(location.hash, nextSeed(Date.now() % 99999)); const share = (): void => history.replaceState(null, '', location.pathname + location.search + hashFor(meet));
  const { audio, close } = openKnightsAudio(() => ({ volume: 0.7, muted: false }));
  const showing = () => ({ ...meetRace(meet), me: 0, occasion: `Seed ${meet.seed}` });
  const style = h('style', { text: KNIGHTS_LAB_CSS + LAB_CSS }); document.head.append(style);
  const build = button('Build', () => (panel ? shut() : open()));
  const screen = openChariots(document.body, { ...showing(), audio, tools: { start: [labLink('Art lab', KNIGHTS_LAB_HASH, 'Go to the art lab')], end: [build] }, endings: [{ label: 'Change something', act: () => open() }, { label: 'Another race', act: () => run({ ...meet, seed: nextSeed(meet.seed) }) }] });
  screen.root.classList.add('kl'); let panel: HTMLElement | null = null;
  function run(to: Meet): void { meet = to; share(); shut(); screen.load(showing()); }
  function shut(): void { panel?.remove(); panel = null; screen.pause(false); }
  function open(): void {
    shut(); screen.pause(true); const mine = builder('Yours', meet.me), theirs = builder('The first rival’s', meet.them ?? USUAL_ME, !!meet.them), ground = pick('Ground', GROUNDS.map((g) => [g, GROUND_TEXT[g].name]), meet.ground);
    const go = (seed: number): void => run({ me: mine.read()!, them: theirs.read(), ground: GROUNDS.find((g) => g === ground.value)!, seed });
    panel = h('section', { class: 'cl-panel', attrs: { role: 'dialog', 'aria-label': 'Build two chariots' } }, mine.node, theirs.node, h('div', { class: 'cl-foot' }, h('label', {}, h('span', { text: 'Ground' }), ground), button('Close', shut), button('New seed', () => go(nextSeed(meet.seed))), button('Same seed', () => go(meet.seed), { class: 'cr-go' })));
    screen.root.append(panel);
  }
  const unhop = reloadOnHop(CHARIOT_LAB_HASH); share();
  return { root: screen.root, screen, stop: () => { unhop(); screen.close(); close(); style.remove(); } };
}
