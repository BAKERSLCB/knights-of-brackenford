// The Bell Ringers wear his turquoise. His camp bed is built for a knight. It nearly fits.
import type { PixelBuffer } from '../../pixel';
import { Brush } from '../brush';
import { CREAM, GOLD, WOOD, type Ramp } from '../palette';

export const GERALD_FUR: Ramp = [0x191223, 0x2b2036, 0x483448, 0x6d5063, 0x996e77];
const SILK: Ramp = [0x082c38, 0x07505f, 0x0a8589, 0x28c2ac, 0x8aefd3];
const NOSE: Ramp = [0x120f1c, 0x231924, 0x34283a, 0x5f5165, 0x82778a];

/** Same bell at his neck and on the pennants. */
function bell(b: Brush): void {
  b.ball(GOLD, 0, -5, 1.7); b.ball(GOLD, 0, 4.5, 1.6);
  b.ball(GOLD, 0, 0, 4.2, 5); b.limb(GOLD, [-4.6, 2.6], [4.6, 2.6], 1.2); b.stamp();
  b.line(GOLD[0], -3, 1, 3, 1); b.line(GOLD[4], -2, -3, -3, -1); b.stamp(null);
}

/** A padded teal coat, white ruff and a bell on a short strap that hangs as he rears. */
export function coat(b: Brush, pitch: number, tail: number): void {
  b.poly(SILK, 1, -6, -42, 8, -47, 25, -28, 15, -20, -7, -33, -12, -38 + tail); b.stamp();
  b.poly(SILK, 3, -6, -44, 10, -47, 12, -40, 2, -36, -9, -33 + tail, -6, -39 + tail); b.stamp();
  b.line(GOLD[3], -4, -43, -2, -37, -7, -35 + tail); b.line(SILK[4], -4, -44, 7, -47); b.stamp(null);
  b.poly(CREAM, 3, 8, -46, 18, -46, 27, -29, 24, -20, 21, -25, 17, -22, 16, -27, 11, -24, 12, -30, 6, -28, 9, -34, 4, -34); b.stamp();
  b.limb(SILK, [10, -45], [18, -31], 4, 4); b.limb(SILK, [18, -31], [23, -30], 4, 3); b.stamp();
  b.line(GOLD[3], 7, -44, 15, -30, 20, -27); b.stamp(null);
  b.at(21, -30, -pitch * 0.72 + tail * 2, () => { b.at(1, 7, 0, () => bell(b)); });
}

/** A cream blaze, a sharp eyebrow and an amber eye. */
export function blaze(b: Brush, shut: boolean): void {
  b.poly(CREAM, 3, 0, -8, 5, -7, 9, -3, 8, 0, 5, 2, 1, 0, 3, -2); b.stamp(null);
  b.line(CREAM[4], 2, -7, 6, -5); b.line(NOSE[1], 2, -5, 7, -3);
  if (shut) b.line(NOSE[0], 3, -1, 6, 0, 7, -1);
  else b.grid(['kkkkk', 'kwwak', 'kaokk', '.kkk.'], { k: NOSE[0], w: 0xffffff, a: GOLD[2], o: GOLD[4] }, 5, -1.3);
  b.stamp(null);
}

export function bellPennant(): PixelBuffer {
  const b = new Brush(28, 34, 14, 14);
  b.poly(SILK, (x) => x < -6 ? 3 : x < 7 ? 2 : 1, -11, -10, 11, -10, 11, 10, 0, 17, -11, 10);
  b.limb(WOOD, [-12, -11], [12, -11], 1.2); b.stamp();
  b.line(GOLD[3], -9, -9, -9, 8, 0, 14, 9, 8, 9, -9); b.stamp(null); bell(b);
  return b.out;
}

export function sleepingGerald(breath = 0): PixelBuffer {
  const b = new Brush(58, 34, 29, 30), fur = GERALD_FUR;
  b.limb(WOOD, [-24, -5], [23, -5], 2);
  for (const x of [-21, 20]) b.limb(WOOD, [x, -9], [x, -1], 2);
  b.limb(CREAM, [-20, -6], [20, -6], 3); b.stamp();
  b.ball(fur, -6, -11 - breath, 18, 11, 6); b.ball(fur, -22, -16 - breath, 3); b.stamp();
  b.poly(SILK, 2, -17, -20 - breath, -6, -23 - breath, 5, -19 - breath, 5, -7, -1, -4, -16, -6); b.stamp();
  b.line(SILK[4], -15, -20 - breath, -6, -22 - breath, 3, -19 - breath); b.line(GOLD[3], -15, -8, -3, -6, 3, -9); b.stamp(null);
  b.ball(CREAM, 9, -12, 7, 8); b.ball(fur, 5, -6, 6, 4); b.ball(fur, 16, -13, 9, 7); b.ball(fur, 11, -19, 3); b.stamp();
  b.ball(CREAM, 19, -12, 3, 5, -20); b.ball(CREAM, 23, -9, 4, 3); b.ball(NOSE, 26, -10, 2); b.stamp(null);
  b.line(NOSE[0], 17, -12, 19, -11, 21, -12); b.line(CREAM[3], 4, -5, 5, -4); b.stamp(null);
  b.line(CREAM[4], 17, -24 - breath, 21, -24 - breath, 17, -20 - breath, 21, -20 - breath); b.stamp();
  return b.out;
}
