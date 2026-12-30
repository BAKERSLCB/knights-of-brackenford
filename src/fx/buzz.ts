// src/fx/buzz.ts — the phone's thump. The mixer hands it a strength with each sound that has one, so what is felt
// and what is heard always come from the same cue. It knows no game, and it is never the only sign of anything.
//
// The apps use the phone's own feels (buzzNative.ts). A browser that can vibrate gets PATTERNS. An iPhone's browser
// can't, and stays still.
import type { Buzzer, Strength } from './mixer';

declare const __NRL_PLATFORM__: string | undefined;
/** Written on the raw define so the build folds it: the website carries none of buzzNative.ts. */
const NATIVE: boolean = typeof __NRL_PLATFORM__ !== 'undefined' && __NRL_PLATFORM__ !== 'web';

/** For a browser, in milliseconds: on, off, on. */
export const PATTERNS: Readonly<Record<Strength, number | number[]>> = { tick: 12, light: 20, medium: 40, heavy: 80, win: [25, 60, 25, 60, 60] };
/** Two at once is a rattle. Within this many milliseconds of the last, only a stronger one gets through. */
export const BUZZ_GAP = 110;
const RANK: Readonly<Record<Strength, number>> = { tick: 0, light: 1, medium: 2, heavy: 3, win: 4 };

/** What each becomes for somebody who asked their phone for less motion: ticks, and nothing past medium. */
export const CALM: Readonly<Partial<Record<Strength, Strength>>> = { tick: 'tick', medium: 'medium', heavy: 'medium' };

export type Motor = (strength: Strength) => void;

/** What can shake this device, or null. A desk has the browser's half of it and nothing to shake. */
export function motorHere(nav: Partial<Pick<Navigator, 'vibrate' | 'maxTouchPoints' | 'userActivation'>> | undefined = typeof navigator === 'undefined' ? undefined : navigator): Motor | null {
  if (NATIVE) {
    // Fetched before it is wanted, or the first hit would be late.
    const app = import('./buzzNative').catch(() => null);
    return (strength) => { void app.then((a) => a?.buzz(strength)).catch(() => {}); };
  }
  if (typeof nav?.vibrate !== 'function' || !nav.maxTouchPoints) return null;
  // Before the first tap a browser refuses, and says so in the console.
  return (strength) => { if (nav.userActivation?.hasBeenActive !== false) nav.vibrate!(PATTERNS[strength]); };
}

export interface BuzzRules {
  /** The player's switch. Read each time. */
  on(): boolean;
  /** Has the phone been asked for less motion? */
  calm(): boolean;
}

export class Buzz implements Buzzer {
  private last = { at: -Infinity, rank: 0 };
  private readonly booked = new Set<ReturnType<typeof setTimeout>>();

  constructor(private readonly rules: BuzzRules, private readonly motor: Motor | null = motorHere()) {}

  /** Can this device do it at all? */
  get can(): boolean { return this.motor !== null; }

  /** `delay` is in seconds, as it is for a sound. */
  feel(strength: Strength, delay = 0): void {
    if (!this.motor) return;
    if (delay <= 0) { this.now(strength); return; }
    const timer = setTimeout(() => { this.booked.delete(timer); this.now(strength); }, delay * 1000);
    this.booked.add(timer);
  }

  /** Drop whatever is booked: the film it belonged to has been cut. */
  still(): void { for (const timer of this.booked) clearTimeout(timer); this.booked.clear(); }

  private now(asked: Strength): void {
    const strength = this.rules.calm() ? CALM[asked] : asked;
    if (!strength || !this.rules.on() || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return;
    const at = performance.now(), rank = RANK[strength];
    if (at - this.last.at < BUZZ_GAP && rank <= this.last.rank) return;
    this.last = { at, rank };
    this.motor!(strength);
  }
}
