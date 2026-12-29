// The quest board and the postcard gallery play one short beat on selection.
// Sharing, the lab's shelf of cached cards and reduced motion use the original still.
import { postcardArt, postcardFilm, type Film, type Postcard } from '../../art/knights/quests';
import { toCanvas } from '../joust/canvas';
import { isCalm } from './motion';

export const showPostcard = (card: Postcard, alt: string): Shown => showFilm(isCalm() ? { still: postcardArt(card) } : postcardFilm(card), alt);

export interface Shown { canvas: HTMLCanvasElement; stop(): void }
/** Play one once, for `long` milliseconds, or for ever if it is made to go round. */
export function showFilm({ still, frame }: Film, alt: string, long = 1600, round = false): Shown {
  const canvas = toCanvas(still);
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', alt);
  if (!frame || isCalm()) return { canvas, stop() {} };

  const ctx = canvas.getContext('2d')!, pixels = ctx.createImageData(still.w, still.h);
  let first: number | undefined, last = 0, request = 0;
  const paint = (data: Uint8ClampedArray): void => {
    pixels.data.set(data);
    ctx.putImageData(pixels, 0, 0);
  };
  const stop = (): void => {
    if (request) cancelAnimationFrame(request);
    request = 0;
    if (last) paint(still.data);
    last = 0;
  };
  const step = (now: number): void => {
    first ??= now;
    const ran = Math.floor((now - first) / 50) * 50, ms = round ? ran % long : ran;
    if (ms >= long || !canvas.isConnected || canvas.closest('[inert]') || document.hidden || isCalm()) return stop();
    if (ms !== last) { paint(frame(ms).data); last = ms; }
    request = requestAnimationFrame(step);
  };
  request = requestAnimationFrame(step);
  return { canvas, stop };
}
