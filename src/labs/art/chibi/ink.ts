// src/labs/art/chibi/ink.ts — the outline colour and the five-step colour ramp every knight is
// drawn with. This folder is an old lab's name; the art in src/art/knights/ imports it from here.
import { mix, shade } from '../../../art/pixel';
import { PaintBuffer as PixelBuffer } from './paint';

export { PixelBuffer };
export type Ramp = [deep: number, shadow: number, base: number, light: number, glint: number];
export const ink = 0x191629;

/** Perceived luminance 0..255 (Rec. 601 weights). */
const luminance = (c: number): number => 0.299 * ((c >> 16) & 0xff) + 0.587 * ((c >> 8) & 0xff) + 0.114 * (c & 0xff);

/** A colour's ramp, from its deepest shadow to its glint. */
export function dye(c: number): Ramp {
  const dark = luminance(c) < 75;
  return [
    mix(shade(c, 0.47), 0x18132a, 0.48),
    mix(shade(c, 0.74), 0x21193e, 0.18),
    c,
    mix(c, 0xedeafa, dark ? 0.18 : 0.26),
    mix(c, 0xfff7e3, 0.58),
  ];
}
