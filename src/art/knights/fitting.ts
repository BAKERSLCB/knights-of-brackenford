// src/art/knights/fitting.ts — the shield wrist. The riveted brass socket and its one red pin belong to all three.
import type { PixelBuffer } from '../pixel';
import type { Brush, Vec } from './brush';
import { CREAM, GOLD, IRON, SILVER, WOOD } from './palette';
import { Easel, EDGE } from './people/easel';
import type { Look } from './roster';

type End = Pick<Look, 'fitted' | 'bandaged'>;

/** Seen from behind (heading away) the shield is on our left. Extend the socket beyond a strapped shield. */
export function drawFitting(b: Brush, { fitted, bandaged }: End, at: Vec, shield: boolean, side: -1 | 1 = 1): void {
  if (!fitted && !bandaged) return;
  b.at(...at, -16 * side, () => {
    if (!fitted) {
      b.ball(CREAM, 0, 0, 4, 4.5);
      b.stamp();
      b.line(CREAM[1], -2, -3, 1, 3);
      b.line(CREAM[4], -1, -3, 1, 1);
      b.line(0xb51c30, 2, -1, 2, 2, 0, 3, 0, 4);
      b.stamp(null);
      return;
    }
    const d = shield ? 11 : 2, x = (i: number) => side * (d + i);
    b.limb(IRON, [0, 0], [x(1), 0], 3.7, 3.2);
    b.limb(GOLD, [x(-1), 0], [x(1), 0], 3.4);
    b.stamp();
    if (fitted === 'hook') {
      // A thick shank, clear sky in the crook and a barb turned back towards the elbow.
      b.limb(SILVER, [x(1), 0], [x(7), 0], 1.9, 1.5);
      b.limb(SILVER, [x(7), 0], [x(9), -3], 1.6);
      b.limb(SILVER, [x(9), -3], [x(8), -7], 1.5, 1.2);
      b.limb(SILVER, [x(8), -7], [x(5), -8], 1.2, 0.7);
      b.line(SILVER[3], x(5), -8, x(4), -6);
      b.stamp();
      b.line(SILVER[4], x(2), -1, x(6), -1, x(8), -3);
      b.dot(SILVER[4], x(7), -8);
    } else if (fitted === 'ladle') {
      b.limb(WOOD, [x(1), 0], [x(9), 0], 1.5);
      b.ball(GOLD, x(10), 0, 5, 4);
      b.stamp();
      b.ball(IRON, x(10), -2, 5.5, 2.6);
      b.stamp(GOLD[4]);
      b.line(GOLD[4], x(3), -1, x(5), -1);
      b.line(CREAM[4], x(8), 1, x(9), 2);
    } else {
      b.ball(IRON, x(6), 0, 5, 5);
      b.stamp();
      for (const y of [-3, 0, 3]) {
        b.limb(SILVER, [x(5), y], [x(9), y], 1.5, 1.3);
        b.line(IRON[0], x(4), y + 1, x(10), y + 1);
        b.dot(SILVER[4], x(8), y - 1);
      }
      b.stamp(IRON[0]);
      b.limb(SILVER, [x(3), -4], [x(7), -6], 2.1);
      b.stamp();
    }
    b.dot(0xed4234, x(0), 0);
    b.line(GOLD[4], x(-1), -2, x(1), -2);
    b.stamp(null);
  });
}

/** Raised beside the cheek. The same painting sits over the named portraits and on a recruit's easel. */
export function paintFitting(e: Easel, { fitted, bandaged }: End): void {
  if (!fitted && !bandaged) return;
  e.limb(IRON, [58, 76], [59, 63], 8, 5);
  e.stamp(EDGE, 1.4);
  if (!fitted) {
    e.ball(CREAM, 59, 60, 7);
    e.stamp(EDGE, 1.4);
    for (const y of [57, 61]) e.stroke(CREAM[1], 1, 53, y, 65, y + 2);
    e.dot(0xb51c30, 63, 60, 1.8);
  } else if (fitted === 'hook') {
    e.shape(SILVER, (x) => 2 + Math.sin(x * 0.7), [56, 64, 55, 56, 51, 52, 51, 46, 56, 41, 63, 41, 68, 45, 68, 50, 64, 54, 65, 48, 62, 45, 58, 45, 56, 49, 61, 55, 62, 64]);
    e.stamp(EDGE, 1.4);
    e.stroke(SILVER[4], 1.6, 52, 48, 54, 44, 59, 42);
    e.stroke(SILVER[4], 1.2, 57, 56, 58, 61);
  } else if (fitted === 'iron') {
    e.ball(IRON, 60, 54, 8, 10);
    e.stamp(EDGE, 1.5);
    for (const x of [55, 59, 63, 67]) {
      e.limb(SILVER, [x, 47], [x - 1, 54], 2.2, 2.5);
      e.stroke(IRON[1], 1, x - 1.8, 51, x + 1.5, 51);
      e.dot(SILVER[4], x - 0.6, 46, 0.9);
      e.stamp(EDGE, 0.9);
    }
    e.limb(IRON, [53, 57], [56, 53], 3.4, 3, 0.6);
    e.stamp();
  } else {
    e.limb(WOOD, [59, 64], [62, 47], 2.7);
    e.stamp();
    e.ball(GOLD, 61, 46, 9, 7);
    e.stamp(EDGE, 1.3);
    e.ball(IRON, 61, 44, 8.5, 3.9);
    e.stamp(GOLD[4], 1.3);
    e.stroke(CREAM[4], 1.6, 55, 48, 57, 50);
  }
  e.stamp(null);
  e.limb(GOLD, [54, 65], [64, 66], 3);
  e.stamp(EDGE, 1.4);
  e.dot(0xcf2b25, 59, 65, 1.6);
  e.dot(CREAM[4], 58.5, 64.5, 0.7);
  e.stamp(null);
}

export function fittingOver(look: End): PixelBuffer {
  const e = new Easel();
  paintFitting(e, look);
  return e.finish(true);
}
