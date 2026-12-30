// src/knights/ui/sideways.ts — the rider on the card for a phone held upright (src/ui/orientation.ts).
import { knightFrame, SIZES } from '../../art/knights';
import { PixelBuffer } from '../../art/pixel';
import { toCanvas } from '../joust/canvas';

const EDGE = 12, SKY = 0x8fc6dc, GRASS = 0x5b9a3c, SUN = 0x74b14c, POST = 0x8a5a2b, RAIL = 0xb98a52;

/** Torra in the lists, the right way up. */
export function sideways(): HTMLElement {
  const { w, h, y: ground } = SIZES.mounted, art = new PixelBuffer(w + EDGE * 2, h);
  art.fillRect(0, 0, art.w, h, SKY);
  art.fillRect(0, ground - 22, art.w, h, GRASS); art.fillRect(0, ground - 22, art.w, 3, SUN);
  for (let x = 6; x < art.w; x += 32) art.fillRect(x, ground - 44, 5, 25, POST);
  art.fillRect(0, ground - 39, art.w, 6, RAIL); art.fillRect(0, ground - 34, art.w, 1, POST);
  art.blit(knightFrame({ knight: 'torra', house: 'lastlight-teal', state: 'idle', frame: 0, mode: 'mounted' }), EDGE);
  return toCanvas(art);
}
