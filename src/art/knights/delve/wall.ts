// src/art/knights/delve/wall.ts — a hole in one of the stones. Nobody needs to put a hand in it.
import type { PixelBuffer } from '../../pixel';
import { dressed } from '../arms';
import { drawKnight } from '../body';
import { Brush } from '../brush';
import { CREAM, GOLD, IRON, type HouseId, type Ramp } from '../palette';
import { poseAt } from '../pose';
import type { Figure, Fitting } from '../roster';

const STONE: Ramp = [0x1f132c, 0x332642, 0x584568, 0x816b82, 0xb29e98];
const TABBY: Ramp = [0x491625, 0x9d3e23, 0xde7627, 0xffb74e, 0xffe19b];

/** One cat, awake in the good hand or curled up on top of the hill. */
export function drawCat(b: Brush, asleep: boolean): void {
  b.ball(TABBY, -2, -4, 9, 5.6);
  b.stamp();
  for (const x of [-7, -3, 1]) b.line(TABBY[1], x, -9, x + 2, -6);
  b.limb(TABBY, [-10, -5], [-8, -1], 2.4);
  b.limb(TABBY, [-8, -1], [2, 0], 2.4, 1.8);
  b.line(TABBY[1], -5, -3, -6, 1);
  b.line(TABBY[1], -2, -2, -3, 1);
  b.stamp(TABBY[0]);
  b.at(6, asleep ? -4 : -9, asleep ? 12 : -7, () => {
    b.ball(TABBY, 0, 0, 6.6, 5.4);
    b.poly(TABBY, 3, -6, 0, -6, -8, -1, -4, 1, -4, 6, -8, 6, 0);
    b.stamp();
    for (const s of [-1, 1]) {
      b.line(TABBY[1], 4 * s, -4, 5 * s, -5);
      b.line(TABBY[1], s, -4, 0, -2);
      b.ball(CREAM, 1.3 * s, 2.5, 1.9, 1.4);
      if (asleep) b.line(TABBY[0], 2 * s, 0, 3 * s, 1, 5 * s, 0);
      else {
        b.ball(GOLD, 3 * s, 0, 1.7, 2.1);
        b.line(TABBY[0], 3 * s, -1, 3 * s, 1);
        b.line(TABBY[0], s, -1, 5 * s, -3);
      }
    }
    b.dot(TABBY[0], 0, 1);
    b.stamp(null);
  });
}

type Treasure = 'crown' | 'rings' | 'cat';
function prize(b: Brush, what: Treasure): void {
  if (what === 'cat') return drawCat(b, false);
  if (what === 'rings') {
    // The king had eleven. Nobody has asked.
    for (let row = 0; row < 2; row++) for (let i = 0; i < 6 - row; i++) {
      const x = (i - 2.5 + row / 2) * 4.2, y = row * -5 - 3;
      b.ball(GOLD, x, y, 2.8, 3.3);
      b.stamp();
      b.ball(IRON, x, y, 1.4, 1.8);
      b.dot(CREAM[4], x - 1, y - 2);
      b.stamp(null);
    }
  } else {
    b.poly(GOLD, (x, y) => y < -7 || x < -4 ? 3 : x > 5 ? 1 : 2, -9, 0, -12, -14, -5, -7, 0, -16, 5, -7, 12, -14, 9, 0);
    b.stamp();
    for (const x of [-12, 0, 12]) b.ball(GOLD, x, x ? -14 : -16, 1.8);
    b.stamp();
    b.line(GOLD[1], -9, -5, 9, -5);
    b.line(GOLD[4], -9, -4, 9, -4);
    b.ball(TABBY, 0, -5, 2.5, 3);
    b.dot(CREAM[4], -1, -6);
    b.stamp(null);
  }
  for (const x of [-13, 10]) {
    b.line(CREAM[4], x, -19, x, -15);
    b.line(CREAM[4], x - 2, -17, x + 2, -17);
  }
}

/** Three rows of masonry, the bite marks, then a glint of gold. */
export function wallArt(what: Treasure): PixelBuffer {
  const b = new Brush(72, 54, 36, 27);
  for (const y of [-16, 0, 16]) for (const x of y ? [-16, 16] : [-29, 0, 29]) {
    b.at(x, y, 0, () => {
      b.poly(STONE, (_x, py) => py < -5 ? 3 : py > 4 ? 1 : 2, -15, -6, 13, -7, 15, 4, 12, 7, -14, 7);
      b.stamp(STONE[0]);
      b.line(STONE[1], 9, -7, 6, -4, 8, -1);
      b.stamp(null);
    });
  }
  b.ball(STONE, 0, 1, 23, 18);
  b.stamp();
  b.poly(STONE, 0, -20, -5, -11, -13, 11, -14, 19, -7, 21, 6, 14, 14, -13, 15, -21, 8);
  b.stamp();
  b.at(0, 8, 0, () => prize(b, what));
  for (const s of [-1, 1]) {
    for (const x of [-15, -7, 2, 12]) {
      const y = s * (16 - Math.abs(x) / 4) + 1;
      b.poly(CREAM, 2, x - 2, y, x + 2, y, x + 1, y - s * 4);
      b.stamp(STONE[0]);
      b.line(STONE[1], x - 1, y + s, x + 2, y + 2 * s);
      b.stamp(null);
    }
  }
  b.line(GOLD[4], -7, -4, 0, -4);
  b.line(CREAM[4], -4, -8, -4, 0);
  b.stamp(null);
  return b.out;
}

/** Just after the snap. Keep the treasure in the weapon hand. */
export function worthItArt(who: Figure, house: HouseId, what: Treasure, sit: boolean): PixelBuffer {
  const b = new Brush(98, 90, 52, 77);
  b.ball(STONE, 0, -1, 32, 4);
  b.stamp(null);
  const pose = poseAt('idle', 0, false);
  pose.held = 'none';
  pose.near = [-15, -10];
  pose.far = [10, 5];
  pose.nod = -6;
  if (sit) {
    pose.hip = [-4, 11];
    pose.lean = -9;
    pose.nearFoot = { x: 5, y: 0, toe: -26 };
    pose.farFoot = { x: 18, y: 0, toe: -32 };
  }
  const { hand, far } = drawKnight(b, who, dressed(house, who.look.pattern), pose, undefined, undefined, { showShield: false });
  b.at(hand[0], hand[1] - 4, 0, () => prize(b, what));
  b.line(0xbd2236, far[0], far[1] + 5, far[0], far[1] + 7);
  b.dot(0xed3743, far[0] + 2, far[1] + 9);
  b.stamp(null);
  return b.out;
}

/** At the smith's bench. The shield is off so they can try the thing on for size. */
export function tryOnArt(who: Figure, house: HouseId, fitted: Fitting): PixelBuffer {
  const b = new Brush(80, 74, 36, 69), { shield: _, bandaged: _wrap, ...look } = who.look;
  b.ball(IRON, 1, -1, 19, 2.5);
  b.stamp(null);
  const pose = poseAt('idle', 0, false);
  pose.held = 'none';
  pose.near = [-7, 10];
  pose.far = [11, -2];
  pose.nod = 5;
  drawKnight(b, { ...who, look: { ...look, fitted } }, dressed(house, look.pattern), pose);
  return b.out;
}
