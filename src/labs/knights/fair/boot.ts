import { GEAR_ICONS } from '../../../art/knights/assets';
import { openKnightsAudio } from '../../../knights/sound/engine';
import { oneTapAtATime } from '../../../knights/ui/oneTap';
import { el } from '../../../ui/dom';
import { FAIR_LAB_HASH } from '../route';
import { entry, firstDraw, fromHash, hashFor, type Book } from './book';
import { cover } from './covers';
import { trials } from './events';
import { showNotes } from './notes';
import { button, type Entry } from './round';
import { EVENTS, FAIR, type EventId } from './words';
import './fair.css';

export function bootFairLab(): { root: HTMLElement; stop(): void } {
  const book: Book = {}, settings = { muted: false, volume: 0.42 };
  const { audio, close } = openKnightsAudio(() => settings);
  const head = el('header'), field = el('div', { class: 'fg-field' });
  const page = el('div', { class: 'fg-page' }, head, field), root = el('main', { class: 'fg' }, page);
  document.body.append(root);
  oneTapAtATime(root);
  let leave: (() => void) | undefined;
  let current: EventId | undefined;
  let panel: HTMLElement | undefined;
  const idList = trials.map((t) => t.id);

  function hideNotes(): void {
    panel?.remove(); panel = undefined;
    page.hidden = false;
    if (!current) menu();
    head.querySelector<HTMLButtonElement>('.fg-book')?.focus({ preventScroll: true });
  }
  function notes(): void {
    if (panel) return;
    panel = showNotes(book, idList, current, hideNotes);
    page.hidden = true;
    root.append(panel);
    panel.querySelector('button')?.focus();
  }

  const sound = button(FAIR.sound, () => {
    settings.muted = !settings.muted;
    audio.applyMasterGain();
    sound.textContent = settings.muted ? FAIR.silent : FAIR.sound;
    sound.setAttribute('aria-pressed', String(!settings.muted));
    if (!settings.muted) audio.playSfx('horn');
  }, 'fg-sound');
  sound.setAttribute('aria-pressed', 'true');
  const notebook = button(FAIR.notes, notes, 'fg-book');
  const medal = el('img', { attrs: { src: GEAR_ICONS.chalice, alt: '' } });
  const heading = (text: string) => {
    document.title = text + ' · Playtest';
    return el('h1', { text });
  };
  const address = (hash: string): void => {
    if (location.hash !== hash) history.replaceState(null, '', hash);
  };

  function menu(): void {
    leave?.(); leave = undefined; current = undefined;
    address(FAIR_LAB_HASH);
    head.replaceChildren(medal, heading(FAIR.title), el('span', { class: 'fg-aside', text: FAIR.practice }), notebook);
    field.replaceChildren(el('section', { class: 'fg-menu', attrs: { 'aria-label': 'Try an event' } }, ...trials.map((t) => {
      const { title, hook } = EVENTS[t.id], n = book[t.id], seed = n?.runs[n.runs.length - 1]?.seed ?? firstDraw(t.id);
      const b = button('', () => start(t, seed), 'fg-card');
      b.dataset.event = t.id;
      const caption = el('span', { class: 'fg-caption' }, el('b', { text: title }), el('small', { text: hook }));
      if (n?.runs.length || n?.verdict) caption.append(el('span', { class: 'fg-mark', text: n.verdict ?? FAIR.tries(n.runs.length) }));
      b.append(cover(t.id), caption);
      return b;
    })));
  }

  function start(t: Entry, seed: number): void {
    leave?.(); current = t.id; address(hashFor(t.id, seed));
    head.replaceChildren(button('‹ ' + FAIR.back, menu), heading(EVENTS[t.id].title),
      el('span', { class: 'fg-draw', text: FAIR.draw(seed) }), sound, notebook);
    leave = t.open(seed, {
      field, note: entry(book, t.id), notes, play: (name) => audio.playSfx(name),
      again: (draw) => start(t, draw),
      next: () => {
        const next = trials[(trials.indexOf(t) + 1) % trials.length]!;
        start(next, firstDraw(next.id));
      },
    });
  }
  function visit(): void {
    if (!location.hash || location.hash.split('?')[0] !== FAIR_LAB_HASH) { location.reload(); return; }
    if (panel) hideNotes();
    const { event, seed } = fromHash(location.hash), t = trials.find((trial) => event === trial.id);
    if (t) start(t, seed); else menu();
  }
  function back(e: KeyboardEvent): void {
    if (e.key === 'Escape') { if (panel) hideNotes(); else if (current) menu(); }
  }
  window.addEventListener('hashchange', visit);
  window.addEventListener('keydown', back);
  visit();
  return { root, stop() {
    leave?.(); close(); root.remove();
    window.removeEventListener('hashchange', visit);
    window.removeEventListener('keydown', back);
  } };
}
