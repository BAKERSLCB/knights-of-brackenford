// src/knights/chariots/screen/screen.ts — watch a chariot race. It is given one that is already over, and plays it.
//
// There is nothing to decide here, so there is nothing to save and closing it loses nothing. Before the flag it shows who brought what,
// during the race it keeps a list of what your choices did, and afterwards it sorts them.
import { livery } from '../../../art/knights';
import { el } from '../../../ui/dom';
import { tap } from '../../joust/hud';
import { JOUST_CSS } from '../../joust/style';
import type { KnightsAudio } from '../../sound/engine';
import { isCalm } from '../../ui/motion';
import { addNote, buildLine, resultLine, sorted, type Note } from '../telling';
import { LAPS, type Race } from '../types';
import { filmOf, type Film, type Seen } from './film';
import type { Rig } from './rig';
import { ChariotScene } from './scene';
import { raceSoundtrack } from './sound';
import { CHARIOT_CSS } from './style';

export const SPEEDS = [1, 2, 6] as const;
export type Speed = (typeof SPEEDS)[number];
/** Waiting for the flag, watching, then reading how it went. */
export type Phase = 'line' | 'race' | 'after';

/** One race and how it looks. `rigs` go by place on the grid, and so does `me`. */
export interface Showing {
  race: Race;
  rigs: readonly Rig[];
  /** Which cart is yours, or null when none is. */
  me: number | null;
  /** Small print, such as "First heat". */
  occasion?: string;
}
export interface ChariotScreenOptions extends Showing {
  /** What can be done once it is over. The last one is the main button. */
  endings: readonly { label: string; act(): void }[];
  speed?: Speed;
  onSpeed?(speed: Speed): void;
  /** The film has been seen to the end, for the first time. */
  onSeen?(): void;
  /** Lines to put under the result, such as who was hurt. */
  aftermath?: readonly string[];
  audio?: Pick<KnightsAudio, 'follow' | 'tick' | 'ready' | 'leave'>;
  /** Extra buttons either end of the top strip. */
  tools?: { start?: readonly Node[]; end?: readonly Node[] };
}
export interface ChariotScreen { root: HTMLElement; phase(): Phase; film(): Film; load(next: Showing & Pick<ChariotScreenOptions, 'aftermath'>): void; /** Drop the flag. */ go(): void; pause(on: boolean): void; close(): void }

const cloth = (r: Rig): string => `#${livery(r.house).cloth[2].toString(16).padStart(6, '0')}`;
/** How long a shout hangs about, in milliseconds. */
const STALE = 2500;
/** What's left of a chariot, as a row of blocks. */
interface Pips { node: HTMLElement; set(left: number, of?: number): void }
function pipRow(): Pips {
  const node = el('span', { class: 'cr-pips' }); let was = '', all = 0;
  return { node, set(left, of = all) { if (was === `${left}/${of}`) return; was = `${left}/${of}`; all = of; node.replaceChildren(...Array.from({ length: of }, (_, i) => el('u', i < left ? {} : { class: 'is-gone' }))); node.classList.toggle('is-low', left <= 1); } };
}

export function openChariots(host: HTMLElement, o: ChariotScreenOptions): ChariotScreen {
  let show: Showing = o, aftermath = o.aftermath ?? [], film!: Film, phase: Phase = 'line', speed: Speed = o.speed ?? 1, notes: Note[] = [], lap = 0, order = '', covered = false, closed = false, seenIt = false, wantsSize = true, raf = 0, last = performance.now(), quiet = 0;
  const scene = new ChariotScene(isCalm);

  const badge = el('b'), sub = el('span'), places = el('ol', { class: 'cr-order', attrs: { 'aria-label': 'The order' } });
  const speeds = SPEEDS.map((s) => tap(`${s}×`, () => { speed = s; o.onSpeed?.(s); syncSpeed(); }, { attrs: { 'aria-label': `Speed ${s} times` } }));
  const top = el('header', { class: 'cr-top' }, ...(o.tools?.start ?? []), el('div', { class: 'cr-lap' }, badge, sub), places, el('div', { class: 'cr-speeds', attrs: { role: 'group', 'aria-label': 'Speed' } }, ...speeds), ...(o.tools?.end ?? []));
  const over = el('div', { class: 'cr-over', attrs: { 'aria-hidden': 'true' } }), caller = el('p', { class: 'cr-caller', attrs: { 'aria-live': 'polite' } }), stage = el('div', { class: 'cr-stage', attrs: { role: 'group', 'aria-label': 'The race' } }, scene.node, over, caller);
  const list = el('div', { class: 'cr-list', attrs: { tabindex: '0', role: 'region', 'aria-label': 'What your choices did' } }), buttons = el('div', { class: 'cr-buttons' }), side = el('aside', { class: 'cr-side' }, list, buttons);
  const root = el('main', { class: 'jl cr' }, top, stage, side), style = el('style', { text: JOUST_CSS + CHARIOT_CSS });
  let chips: { li: HTMLElement; n: HTMLElement; pips: Pips }[] = [], tags: { node: HTMLElement; pips: Pips }[] = []; const pops = new Map<string, HTMLElement>();

  const syncSpeed = (): void => speeds.forEach((b, i) => b.setAttribute('aria-pressed', String(SPEEDS[i] === speed)));
  const me = (i: number): boolean => i === show.me;

  function start(): void {
    const { race, rigs, me: mine } = show; film = filmOf(race, { names: rigs.map((r) => r.name), me: mine }); scene.load(film, rigs); phase = 'line'; notes = []; lap = 0; order = '';
    chips = rigs.map((r, i) => { const n = el('i'), p = pipRow(), li = el('li', me(i) ? { class: 'is-me' } : {}, n, el('b', { text: me(i) ? 'You' : r.name }), p.node); li.style.setProperty('--cloth', cloth(r)); return { li, n, pips: p }; });
    tags = rigs.map((r, i) => { const p = pipRow(), node = el('div', { class: me(i) ? 'cr-tag is-me' : 'cr-tag' }, el('span', {}, el('b', { text: me(i) ? 'You' : r.name }), p.node)); return { node, pips: p }; });
    pops.clear(); over.replaceChildren(...tags.map((x) => x.node)); places.replaceChildren(...chips.map((c) => c.li));
    badge.textContent = 'On the line'; sub.textContent = show.occasion ?? ''; caller.textContent = mine === null ? 'Four chariots. Three laps. One cow, sometimes.' : 'You can’t shout from here. It’s up to them now.';
    list.replaceChildren(el('h2', { text: 'Who brought what' }), el('ul', {}, ...rigs.map((r, i) => { const li = el('li', { class: 'cr-entry' }, el('b', { text: me(i) ? 'You' : r.name }), el('span', { text: buildLine(r.build) })); li.style.setProperty('--cloth', cloth(r)); return li; })));
    list.scrollTop = 0; buttons.replaceChildren(tap('Drop the flag', go, { class: 'cr-go' })); o.audio?.ready(); wantsSize = true;
  }
  function go(): void {
    if (phase !== 'line' || covered) return; phase = 'race'; badge.textContent = `Lap 1 of ${LAPS}`; caller.textContent = ''; buttons.replaceChildren();
    showNotes(); o.audio?.follow(raceSoundtrack(film)); wantsSize = true;
  }
  const noteLine = (n: Note): HTMLElement => el('li', n.good ? {} : { class: 'is-bad' }, n.text, ...(n.times > 1 ? [' ', el('em', { text: n.times === 2 ? 'Twice.' : `${n.times} times.` })] : []));
  function showNotes(): void {
    if (show.me === null) return;
    list.replaceChildren(el('h2', { text: 'What your choices did' }), notes.length ? el('ul', {}, ...[...notes].reverse().map(noteLine)) : el('p', { class: 'cr-none', text: 'Nothing yet.' }));
  }
  scene.onSeen = (s: Seen): void => {
    if (s.say || s.kind === 'line') quiet = 0;
    if (s.say) caller.textContent = s.say; else if (s.kind === 'line') { const won = show.race.places![0]!, standing = film.paths[won]!.out === null; caller.textContent = !standing ? `Nobody’s left to cross the line. ${me(won) ? 'You' : show.rigs[won]!.name} got furthest.` : me(won) ? 'You’re first across the line!' : `${show.rigs[won]!.name} takes it.`; }
    if (s.credit) { addNote(notes, s.credit, s.beat); showNotes(); }
  };
  function finish(): void {
    phase = 'after'; const { helped, cost } = sorted(notes), block = (title: string, of: readonly Note[]): HTMLElement[] => (of.length ? [el('h2', { text: title }), el('ul', {}, ...of.map(noteLine))] : []);
    badge.textContent = 'Finished'; list.replaceChildren(el('p', { class: 'cr-result', text: resultLine(show.race, film.cast) }), ...aftermath.map((text) => el('p', { class: 'cr-none', text })), ...block('What helped', helped), ...block('What it cost you', cost)); list.scrollTop = 0;
    buttons.replaceChildren(tap('Watch again', () => { start(); go(); }), ...o.endings.map(({ label, act }, i) => tap(label, () => { if (phase === 'after' && !covered) act(); }, i === o.endings.length - 1 ? { class: 'cr-go' } : {})));
    if (!seenIt) { seenIt = true; o.onSeen?.(); }
  }

  function resize(): void { wantsSize = false; scene.resize(stage.clientWidth, stage.clientHeight); }
  function paint(): void {
    const { tags: at, pops: now, close } = scene.draw(), t = scene.t, begun = film.stretches.filter((s) => s.from <= t), k = begun[begun.length - 1];
    if (phase === 'race' && k && k.lap !== lap) { lap = k.lap; badge.textContent = `Lap ${lap} of ${LAPS}`; }
    const by = phase === 'line' ? show.rigs.map((_, i) => i) : t >= film.finish ? [...show.race.places!] : scene.order(), key = by.join();
    if (key !== order) { order = key; places.append(...by.map((i) => chips[i]!.li)); by.forEach((i, n) => { chips[i]!.n.textContent = phase === 'line' ? '' : String(n + 1); }); }
    show.rigs.forEach((_, i) => {
      const a = at.find((x) => x.cart === i), { node, pips: p } = tags[i]!; node.style.visibility = a && !close ? 'visible' : 'hidden'; chips[i]!.li.classList.toggle('is-out', !a);
      if (a) { node.style.transform = `translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px)`; p.set(a.pips, a.of); chips[i]!.pips.set(a.pips, a.of); } else chips[i]!.pips.set(0);
    });
    const live = new Set(now.map((p) => p.key)); for (const [k2, node] of pops) if (!live.has(k2)) { node.remove(); pops.delete(k2); }
    now.forEach((p, n) => {
      let node = pops.get(p.key); if (!node) { node = el('div', { class: p.good ? 'cr-pop' : 'cr-pop is-bad' }, el('span', { text: p.text })); pops.set(p.key, node); over.append(node); }
      const stacked = now.slice(0, n).filter((q) => Math.abs(q.x - p.x) < 120 && Math.abs(q.y - p.y) < 30).length; node.style.transform = `translate(${Math.min(stage.clientWidth - 50, Math.max(50, p.x)).toFixed(1)}px, ${Math.max(24, p.y - stacked * 28).toFixed(1)}px)`; node.style.opacity = String(Math.min(1, (1300 - p.age) / 250));
    });
  }
  function loop(at: number): void {
    if (closed) return; raf = requestAnimationFrame(loop);
    // Coming back to a sleeping tab picks up where it left off.
    const real = Math.min(100, Math.max(0, at - last)); last = at; if (wantsSize) resize(); if (covered) return;
    if (phase === 'line') scene.idle(real); else { const was = scene.t; scene.tick(real, phase === 'race' ? speed : 1); o.audio?.tick(scene.t, real ? (scene.t - was) / real : 0); }
    if (phase === 'race' && (quiet += real) > STALE) caller.textContent = '';
    if (phase === 'race' && scene.done) finish();
    paint(); scene.warm(phase === 'line' ? 9 : 1.5);
  }

  const onResize = (): void => { wantsSize = true; };
  document.head.append(style); host.append(root); window.addEventListener('resize', onResize); syncSpeed(); start(); raf = requestAnimationFrame(loop);
  return {
    root, phase: () => phase, film: () => film, go,
    load(next) { show = next; aftermath = next.aftermath ?? []; seenIt = false; start(); },
    pause(on) { covered = on; last = performance.now(); },
    close() { if (closed) return; closed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); o.audio?.leave(); root.remove(); style.remove(); },
  };
}
