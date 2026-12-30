// src/art/knights/chariots/team.ts — a horse in harness, pulling. Seen six ways: four across the view's diagonals, and side on for the
// moments between them.
import type { PixelBuffer } from '../../pixel';
import { dressed, type Badge, type Pattern } from '../arms';
import { Brush } from '../brush';
import type { State } from '../clips';
import { drawHorse, type Barding } from '../horse';
import { isoHorse } from '../iso/horse';
import { ISO_SIZE } from '../iso/sprite';
import type { HouseId } from '../palette';
import type { Coat } from '../roster';
import { SIZES } from '../sprite';

export type HorseView = 'side' | 'toward' | 'away';
/** Which picture goes with an angle on the ground, and whether to turn it over. */
export function horseView(th: number): { view: HorseView; flip: boolean } {
  const deg = (((-th * 180) / Math.PI) % 360 + 360) % 360, side = Math.abs(deg - 45) < 17 || Math.abs(deg - 225) < 17;
  return side ? { view: 'side', flip: deg > 135 } : { view: deg > 45 && deg < 225 ? 'away' : 'toward', flip: (deg > 45 && deg < 135) || (deg >= 225 && deg < 315) };
}
export const horseSize = (view: HorseView): { x: number; y: number } => (view === 'side' ? SIZES.mounted : ISO_SIZE);

export interface HorseLook { coat: Coat; step?: 0 | 1 | 2; house: HouseId; pattern?: Pattern; badge: Badge }
/** `stride` is how far they have gone since this frame began, for the legs only. Side on, it keeps each hoof where it was put down. */
export function pullingFrame({ coat, step, house, pattern, badge }: HorseLook, view: HorseView, state: State, frame: number, stride = 0): PixelBuffer {
  const barding: Barding = { colours: dressed(house, pattern), emblem: badge, harness: true, ...(step ? { made: { horse: step } } : {}) };
  if (view === 'side') { const { w, h, x, y } = SIZES.mounted, b = new Brush(w, h, x, y); drawHorse(b, coat, state, frame, barding, false, stride); return b.out; }
  const { w, h, x, y } = ISO_SIZE, b = new Brush(w, h, x, y), horse = isoHorse(b, view, coat, state, frame, barding);
  if (view === 'toward') { horse.tail(); horse.body(); horse.neck(); } else { horse.neck(); horse.body(); horse.tail(); }
  return b.out;
}
