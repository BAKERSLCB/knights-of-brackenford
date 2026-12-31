import type { KnightSound } from '../../../knights/sound/presets';
import { DOUBLE } from '../../../knights/ui/oneTap';
import { el } from '../../../ui/dom';
import type { Note, Report } from './book';
import { freshDraw } from './draw';
import { FAIR, type EventId } from './words';
import type { Trial } from './trial';

export interface Desk {
  field: HTMLElement;
  note: Note;
  again(): void;
  fresh(): void;
  next(): void;
  notes(): void;
  play(name: KnightSound): void;
  busy(active: boolean): void;
}
export interface Entry {
  id: EventId;
  fresh(seed: number): number;
  open(seed: number, desk: Desk): () => void;
}
export const button = (label: string, onClick: () => void, cls = ''): HTMLButtonElement =>
  el('button', { class: cls, text: label, attrs: { type: 'button' }, onClick });

const canvas = () => el('canvas', { attrs: { width: '768', height: '192', 'aria-hidden': 'true' } });
function painter(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.scale(2, 2);
  return ctx;
}

/** Keep the state type local to its trial. */
export function enter<S>(id: EventId, trial: Trial<S>): Entry {
  return {
    id,
    fresh: (seed) => freshDraw(id, trial, seed),
    open: (seed, desk) => open(trial, seed, desk),
  };
}

function open<S>(trial: Trial<S>, seed: number, desk: Desk): () => void {
  const motion = matchMedia('(prefers-reduced-motion: reduce)'), report: Report = { seed, calls: [], active: true };
  const left = el('b'), right = el('b'), turn = el('span'), image = canvas(), ctx = painter(image);
  const board = el('div', { class: 'fg-score' }, left, turn, right);
  const beat = el('p', { class: 'fg-beat' }), message = el('p', { class: 'fg-message' });
  const calls = el('div', { class: 'fg-calls' });
  const sheet = el('div', { class: 'fg-read', attrs: { 'aria-live': 'polite', 'aria-atomic': 'true' } }, beat, message);
  const stage = el('section', { class: 'fg-play' }, board, el('div', { class: 'fg-scene' }, image), sheet, calls);
  desk.field.replaceChildren(stage);

  let now = trial.start(seed), before = now, call = -1, at = performance.now(), last = -100, frame = 0;
  let moving = false, closed = false, refocus = false;
  let cues: ReturnType<NonNullable<Trial<S>['sounds']>> = [], cursor = 0;

  function choose(index: number): void {
    const card = trial.card(now), choice = card.calls[index];
    if (closed || moving || !choice || choice.blocked || card.result) return;
    if (!report.calls.length) desk.note.runs.push(report);
    report.calls.push(choice.label);
    moving = true; desk.busy(true);
    refocus = !!calls.querySelector('button:focus-visible');
    for (const b of calls.querySelectorAll('button')) {
      b.disabled = true;
      b.classList.toggle('is-chosen', b === calls.children[index]);
    }
    before = now;
    call = index;
    now = trial.play(before, call);
    cues = trial.sounds?.(before, now, call) ?? [];
    at = performance.now(); cursor = 0;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  }

  function read(): void {
    const info = trial.card(now), result = info.result;
    left.textContent = info.status[0];
    right.textContent = info.status[1];
    turn.textContent = result ? FAIR.finish : info.turn ?? FAIR.call(report.calls.length + 1);
    beat.textContent = info.beat ?? '';
    message.textContent = info.prompt;
    if (result) {
      report.finish = result.title;
      desk.play(result.won ? 'cheer' : 'ooh');
      beat.textContent = result.title;
      message.textContent = result.detail;
      sheet.classList.add('is-result', result.won ? 'is-won' : 'is-out');
      calls.replaceChildren(
        button(FAIR.again, desk.again, 'fg-gold'),
        button(FAIR.fresh, desk.fresh),
        button(FAIR.verdict, desk.notes), button(FAIR.next, desk.next));
      return;
    }
    calls.replaceChildren(...info.calls.map((option, i) => {
      const b = button(option.label, () => choose(i), 'fg-call');
      b.dataset.call = String(i);
      b.disabled = !!option.blocked;
      if (option.hint) b.append(el('small', { text: option.hint }));
      return b;
    }));
  }

  // A call changes the rules once. Neither timing, sound nor a calm redraw can affect the result.
  function tick(t: number): void {
    if (closed) return;
    const calm = motion.matches, elapsed = Math.max(0, t - at);
    const progress = moving ? Math.min(1, elapsed / (calm ? DOUBLE.ms : trial.duration ?? 1450)) : 1;
    if (moving && !calm) {
      while (cursor < cues.length && cues[cursor]![0] <= progress) {
        const [when, name] = cues[cursor++]!;
        if (progress - when < 0.12) desk.play(name);
      }
    }
    const arrived = moving && progress === 1;
    if (arrived) {
      moving = false; desk.busy(false); read();
      if (refocus && document.activeElement === document.body) calls.querySelector<HTMLButtonElement>('button:enabled')?.focus({ preventScroll: true });
    }
    if (arrived || frame === 0 || (!calm && (moving || t - last >= 80))) {
      ctx.save();
      trial.paint(ctx, { before, now, call, progress: calm ? 1 : progress, seconds: calm ? 0 : elapsed / 1000, calm });
      ctx.restore();
      last = t;
    }
    if (!calm || moving) frame = requestAnimationFrame(tick);
  }

  function redraw(): void { cancelAnimationFrame(frame); frame = 0; tick(performance.now()); }
  motion.addEventListener('change', redraw);
  read(); redraw();
  return () => {
    closed = true; delete report.active; desk.busy(false);
    cancelAnimationFrame(frame); motion.removeEventListener('change', redraw);
  };
}
