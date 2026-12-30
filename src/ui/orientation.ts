// src/ui/orientation.ts — a phone held upright is blocked, everywhere.
//
// On a touch device in portrait a card covers the whole game until the phone is sideways.
// iOS Safari will not let a page lock orientation, so the card asks, and where the browser
// allows it (an installed app, mostly Android) we also ask for a landscape lock. Desktop
// windows are never blocked, however narrow: the gate and the CSS both need a coarse
// (touch) pointer.

import { BRAND, type Brand } from '../brand';
import { el } from './dom';
import { COLOR_TOKENS as C } from './tokens';
import { fillWordmark } from './wordmark';

/** A touch device held upright. Shared by the CSS and the JS. */
export const PORTRAIT_QUERY = '(orientation: portrait) and (pointer: coarse)';

/**
 * Whether the game shows ('play') or the rotate card covers it ('rotate').
 * Only a touch device held upright is ever blocked, and then the whole game is.
 * Pure.
 */
export function orientationGate(g: { portrait: boolean; coarse: boolean }): 'play' | 'rotate' {
  return g.portrait && g.coarse ? 'rotate' : 'play';
}

/** What the card says: the first line large, the second under it. */
export const ROTATE_LINES = ['Knights fight sideways.', 'Turn your phone, and mind the horse.'] as const;

/** <html> carries this while the rotate card is up. */
export const ROTATE_ON_CLASS = 'nrl-rotate-on';

type MatchMediaFn = (query: string) => Pick<MediaQueryList, 'matches' | 'addEventListener'>;

export interface LandscapeGuardHooks {
  /** Called when the phone is turned upright. */
  onBlock: () => void;
  /** Called when it is turned sideways again. */
  onUnblock: () => void;
}

/**
 * Watch orientation and fire onBlock / onUnblock on every change (and once at
 * start if already upright). Returns whether the phone is upright right now.
 * `matchMedia` is injectable so tests run without a DOM.
 */
export function watchOrientation(hooks: LandscapeGuardHooks, matchMedia: MatchMediaFn): boolean {
  const mq = matchMedia(PORTRAIT_QUERY);
  let blocked = mq.matches;
  if (blocked) hooks.onBlock();
  mq.addEventListener('change', (e) => {
    const next = (e as MediaQueryListEvent).matches;
    if (next === blocked) return;
    blocked = next;
    if (blocked) hooks.onBlock();
    else hooks.onUnblock();
  });
  return blocked;
}

const STYLE_ID = 'nrl-rotate-styles';

function ensureRotateStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  // Shown by the gate's class on <html>, and only while upright on a touch device.
  style.textContent = `
.nrl-rotate { display: none; }
@media ${PORTRAIT_QUERY} {
  html.${ROTATE_ON_CLASS} .nrl-rotate {
    display: flex; position: fixed; inset: 0; z-index: 10000;
    flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 1.5rem;
    background: ${C.field}; color: ${C.text}; text-align: center; font: 500 1rem/1.4 "Inter", system-ui, sans-serif;
  }
}
/* A phone with the rider in it, held as this one is. It turns, and the rider is the right way up. */
.nrl-rotate-phone {
  display: grid; margin: 42px 0; border: 5px solid ${C.text}; border-radius: 12px; overflow: hidden; background: ${C.line};
  transform: rotate(90deg); animation: nrl-rotate-turn 3.6s ease-in-out infinite;
}
.nrl-rotate-phone > * { display: block; image-rendering: pixelated; }
.nrl-rotate :is(.nrl-rotate-title, .nrl-rotate-mark) { margin: 0; font: 400 2rem/1 "Jersey 10", "Inter", sans-serif; }
.nrl-rotate-text { margin: 0; text-wrap: balance; color: ${C.text2}; }
.nrl-rotate .nrl-rotate-mark { margin-top: 14px; font-size: 1.375rem; }
.nrl-rotate-mark .nrl-wordmark-accent { color: ${C.accent}; }
@keyframes nrl-rotate-turn {
  0%, 25% { transform: rotate(90deg); }
  50%, 85% { transform: rotate(0deg); }
  100% { transform: rotate(90deg); }
}
@media (prefers-reduced-motion: reduce) {
  .nrl-rotate-phone { animation: none; }
}`;
  document.head.appendChild(style);
}

/** Options for {@link initLandscapeGuard}. */
export interface LandscapeGuardOpts extends LandscapeGuardHooks {
  /** Whose name the card carries. */
  brand?: Brand;
  /** What is in the picture of a phone, the right way up. Painted the first time the card is wanted. */
  picture?: () => HTMLElement;
}

/** The card: a rider in a phone, two lines, and the wordmark at the foot, which the brand names. */
export function rotateCard(brand: Brand = BRAND, ...picture: HTMLElement[]): HTMLElement {
  const [title, text] = ROTATE_LINES;
  return el('div', { class: 'nrl-rotate', attrs: { role: 'alertdialog', 'aria-label': `${title} ${text}` } }, ...picture,
    el('p', { class: 'nrl-rotate-title', text: title }), el('p', { class: 'nrl-rotate-text', text }),
    fillWordmark(el('p', { class: 'nrl-rotate-mark' }), brand));
}

/** Handle to the mounted guard. */
export interface LandscapeGuard {
  /** Re-read orientation and show or hide the card. */
  refresh(): void;
  /** Whether the phone is upright on a touch device now. */
  upright(): boolean;
}

/**
 * Mount the rotate card, which covers the game whenever a touch device is held
 * upright. Call once at boot, before the title screen. A coarse-pointer device is also asked
 * to lock landscape; that fails on iOS Safari and the failure is ignored.
 */
export function initLandscapeGuard(opts: LandscapeGuardOpts): LandscapeGuard {
  ensureRotateStyles();
  const phone = el('div', { class: 'nrl-rotate-phone', attrs: { 'aria-hidden': 'true' } }), card = rotateCard(opts.brand, phone);
  document.body.appendChild(card);

  const coarse = window.matchMedia('(pointer: coarse)');
  let upright = false;
  let locked = false;

  const refresh = (): void => {
    const gate = orientationGate({ portrait: upright, coarse: coarse.matches });
    document.documentElement.classList.toggle(ROTATE_ON_CLASS, gate === 'rotate');
    // Best effort, touch only. Real locks work installed / fullscreen (mainly Android).
    if (!coarse.matches || locked) return;
    locked = true;
    const o = screen.orientation as (ScreenOrientation & { lock?: (o: string) => Promise<void> }) | undefined;
    try {
      void o?.lock?.('landscape')?.catch(() => undefined);
    } catch {
      /* iOS Safari throws instead of rejecting */
    }
  };

  upright = watchOrientation({
    onBlock: () => {
      upright = true;
      if (opts.picture && !phone.childElementCount) phone.append(opts.picture());
      opts.onBlock();
      refresh();
    },
    onUnblock: () => {
      upright = false;
      opts.onUnblock();
      refresh();
    },
  }, (q) => window.matchMedia(q));
  refresh();

  return {
    refresh,
    upright: () => upright,
  };
}
