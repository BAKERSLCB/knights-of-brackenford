// src/art/knights/delve/shovel.ts — the gardener's pride. Same fluted blade on the board and in the turf.
import type { PixelBuffer } from '../../pixel';
import { Brush } from '../brush';
import { GOLD, WOOD, type Ramp } from '../palette';

const RIBBON: Ramp = [0x4e1223, 0x88243e, 0xc33842, 0xe85c4c, 0xff9c66];

export function drawShovel(b: Brush): void {
  // A D grip, bound to ash with a strip of gold.
  b.limb(WOOD, [0, -12], [0, 9], 1.6, 2);
  b.stamp();
  for (const sign of [-1, 1]) b.limb(GOLD, [0, -9], [sign * 6, -17], 1.6, 1.2);
  b.limb(GOLD, [-6, -17], [6, -17], 2);
  b.limb(GOLD, [-1, -9], [1, -9], 1.6);
  b.stamp();
  // Two tails and the knot.
  b.poly(RIBBON, (x) => x < -6 ? 2 : 1, 0, -7, -7, -9, -13, -7, -10, -6, -10, -3, -6, -5, 0, -4);
  b.poly(RIBBON, 3, 0, -7, -3, -1, -7, 1, -6, -3, -9, -2, -7, -6);
  b.ball(RIBBON, 0, -6, 3.2, 2);
  b.stamp();
  // Folded lip, fluted sides and one bright cutting edge.
  b.poly(GOLD, (x, y) => y > 16 - Math.abs(x) * .58 ? 4 : x < -6 ? 4 : x < -1 ? 2 : x < 1 ? 3 : x < 6 ? 1 : 2,
    -10, 4, 10, 4, 9, 14, 6, 17, 0, 20, -6, 17, -9, 14);
  b.limb(GOLD, [-9, 4], [9, 4], 1.6);
  b.limb(GOLD, [0, 2], [0, 14], 2.8, 0.8);
  b.stamp();
  b.line(GOLD[4], -9, 3, -4, 3);
  b.dot(GOLD[4], 0, 6);
  b.stamp(null);
}

export function shovelArt(): PixelBuffer {
  const b = new Brush(42, 42, 21, 21);
  b.at(0, 0, 38, () => drawShovel(b));
  for (const [x, y, r] of [[-13, -9, 3], [11, 8, 2]]) {
    b.line(GOLD[3], x, y - r, x, y + r);
    b.line(GOLD[4], x + 1 - r, y, x + r - 1, y);
  }
  b.stamp(null);
  return b.out;
}
