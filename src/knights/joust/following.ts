// The same people, turning to watch the pass. Use film time so replay, speed
// and the camera all agree. A still picture holds the destination pose.
import { Terrace } from '../../art/knights/terrace';
import type { Following } from '../crowd';
import { FrameCache } from './canvas';
import { cheerTime, CROWD_DELAY, landingTime, type Script } from './script';
import type { ViewId } from './view';

/** Give the camera time to reach the far end, clear of the call and portraits. */
export const SONG_AFTER = 1500;

export class Rail {
  private readonly frames = new FrameCache(24);
  private readonly terrace: Terrace;

  constructor(readonly fans: Following) { this.terrace = new Terrace(fans); }

  picture(view: ViewId, s: Script | null, t: number, still: boolean, opening: boolean): HTMLCanvasElement | null {
    const iso = view === 'iso';
    // The near rail is only in the waiting shot. No one stands in the way of a fall.
    if (s && iso) return null;
    let since = opening && this.fans.greeting ? t - SONG_AFTER : -1;
    if (s) {
      const lands = landingTime(s);
      since = s.winner ? t - (lands === null ? s.contact + s.stop + CROWD_DELAY.strike : lands + CROWD_DELAY.landing) : cheerTime(s, t);
    }
    const up = !this.fans.quiet && since >= 0 && (!s || s.winner || (s.pass.edge === 'left' && since < 1250));
    const mood = !up ? 'idle' : s?.winner === 'right' ? 'wince' : 'cheer';
    const wave = !up ? 0 : still ? 3 : Math.min(3, 1 + Math.floor(since / 135));
    const beat = still || mood === 'wince' || this.fans.quiet ? 0 : Math.floor(t / (up ? 310 : 650)) % 2;
    return this.frames.get([view, mood, wave, beat].join('/'), () => this.terrace.paint(iso, mood, wave, beat));
  }
}
