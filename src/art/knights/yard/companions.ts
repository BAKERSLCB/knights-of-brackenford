// Pixel poses for companions, with the same coats on a portrait, on a perch and on a trip.
import { Brush } from '../brush';
import { COATS } from '../horse';
import { CREAM, GOLD, IRON, WOOD, type Ramp } from '../palette';
import type { Stage } from '../quests/stage';
import type { Coat } from '../roster';

export interface Companion { species: 'hound' | 'falcon'; coat: Coat; young?: true }
const RED: Ramp = [0x662430, 0x952939, 0xc63436, 0xed5858, 0xffb17a];
const eye = (b: Brush, x: number, y: number, blink: boolean): void => {
  if (blink) b.line(IRON[0], x - 2, y, x + 2, y);
  else {
    b.ball(IRON, x, y, 2.9, 3.2); b.stamp();
    b.grid(['ww', 'ww'], { w: 0xffffff }, x + 1, y - 1);
  }
  b.stamp(null);
};

function hound(b: Brush, a: Companion, frame: number): void {
  const { hide, mane } = COATS[a.coat], body = a.young ? 8 : 13, y = a.young ? -14 : -20;
  const wag = Math.sin(frame * Math.PI / 4);
  // Tail and white tip.
  b.limb(hide, [-body, y], [-body - 10, y - 5 + wag * 3], 3.5, 3);
  b.limb(CREAM, [-body - 10, y - 5 + wag * 3], [-body - 16, y - 17 + wag * 4], 3.7, 1.9); b.stamp();
  for (const x of [-body - 2, -body + 4, body + 5, body - 3]) {
    b.limb(hide, [x, y], [x, -4], 3.8, 2.4); b.limb(CREAM, [x, -5], [x, -2], 2.9);
    b.limb(CREAM, [x, -2], [x + 3, -2], 2.3); b.stamp();
  }
  b.limb(hide, [-body, y], [body, y - 2], 9.2, 10.5); b.stamp();
  b.ball(mane, -4, y - 6, body, 4.8, 0); b.stamp(null);
  b.limb(hide, [body, y], [body + 2, y - 15], 9.5, 8.2); b.stamp();
  b.ball(CREAM, body + 5, y - 3, 5, 9); b.stamp(null);
  b.at(body + 3, y - 15, 6 * wag, () => {
    b.limb(RED, [-8, 6], [9, 9], 2.9); b.stamp(); b.ball(GOLD, 6, 12, 2.8); b.stamp();
    b.ball(hide, 0, -3, 12.3, 11.5);
    b.limb(hide, [4, -4], [13, 0], 6.7, 4.4); b.stamp();
    b.ball(CREAM, 11, 2, 7, 4.6); b.stamp(null);
    b.ball(IRON, 16, -1, 3.3, 2.7); b.stamp();
    b.limb(mane, [-8, -9], [-11, a.young ? 7 : 4], 4.8, 4.4); b.stamp();
    b.line(mane[3], -8, -10, -11, -6, -12, 0); b.stamp(null);
    b.limb(RED, [12, 6], [11, 9 + .6 * wag], 2, 1.4); b.stamp();
    b.line(IRON[0], 7, 3, 10, 5, 15, 4); b.stamp(null); eye(b, 5, -5, frame === 6);
  });
}

function falcon(b: Brush, a: Companion, frame: number): void {
  const { hide, mane } = COATS[a.coat], y = a.young ? -14 : -22;
  b.poly(mane, 2, -4, y - 2, -25, -6, -20, 2, -2, -8); b.stamp();
  b.line(CREAM[2], -21, -8, -17, 0); b.line(CREAM[2], -18, -10, -14, -1); b.stamp(null);
  b.ball(hide, 1, y, 13.8, a.young ? 11 : 18, 18); b.stamp();
  b.ball(CREAM, 5, y + 4, 10, a.young ? 9 : 13, 15); b.stamp(null);
  for (let j = 0; j < 3; j++) {
    const x = j % 2 ? 6 : 9;
    b.line(hide[1], x - 2, y + j * 4, x, y + j * 4 + 2, x + 2, y + j * 4);
  }
  b.stamp(null);
  for (const x of [-5, 6]) { b.limb(GOLD, [x, -5], [x, -2], 2.1); b.limb(GOLD, [x - 2, -1], [x + 3, -1], 1.7); b.stamp(); }
  b.at(0, y - 6, frame < 4 ? 1 : 7, () => {
    for (let i = 0; i < 3; i++) {
      b.limb(mane, [-3, i * 3], [-20 + i * 4, 13 + i * 2], 6.3, 1.6); b.stamp();
      b.line(hide[3], -14 + i * 4, 9 + i * 2, -9 + i * 3, 6 + i * 2); b.stamp(null);
    }
  });
  b.at(7, y - 14, frame > 5 ? -8 : 5, () => {
    b.ball(mane, 0, 0, 12.3, 11.4); b.stamp();
    b.ball(CREAM, 3, 4, 9.6, 6); b.stamp(null);
    b.poly(GOLD, 3, 11, -2, 20, 2, 16, 7, 15, 4, 9, 3); b.stamp();
    b.limb(mane, [-1, 0], [1, 11], 3.5, 1); b.stamp(null);
    b.ball(GOLD, 5, -1, 4.9); b.stamp(null); eye(b, 5, -1, frame === 5);
    b.line(mane[0], -2, -6, 9, -4); b.stamp(null);
  });
}

export function companionPortrait(a: Companion) {
  const b = new Brush(48, 44, a.species === 'hound' ? 7 : 21, a.young ? 46 : 55);
  if (a.species === 'hound') hound(b, a, 0); else falcon(b, a, 0);
  return b.out;
}

export function animal(s: Stage, a: Companion, x: number, y: number, left: boolean, frame: number): void {
  const bird = a.species === 'falcon';
  s.shadow(x, y, bird ? 14 : 24);
  if (bird) {
    s.b.limb(WOOD, [x, y], [x, y - 23], 3);
    s.b.limb(WOOD, [x - 15, y - 23], [x + 15, y - 23], 3.3); s.b.stamp();
    s.b.limb(RED, [x, y - 17], [x, y - 12], 3.1); s.b.stamp();
  }
  s.put(x, y - (bird ? 26 : 0), left, (b) => bird ? falcon(b, a, frame) : hound(b, a, frame));
}
