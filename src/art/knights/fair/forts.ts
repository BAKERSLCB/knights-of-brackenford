// The two plywood keeps either side of a plank bridge. Painted apart from their flags.
import { PixelBuffer } from '../../pixel';
import { makeRng } from '../../../utils/rng';
import { oval, shape } from './land';

export function crossing(): PixelBuffer {
  const b = new PixelBuffer(384, 96), rng = makeRng(721);
  b.fillRect(0, 0, 384, 96, 0x805694);
  for (const [y, col] of [[9, 0xb7769c], [18, 0xee9291], [32, 0xffb57e]] as const) b.fillRect(0, y, 384, 49 - y, col);
  oval(b, 192, 27, 19, 19, 0xffb889);
  oval(b, 192, 27, 15, 15, 0xffde92);
  oval(b, 192, 27, 14, 14, 0xfff1bc);
  for (let i = 0; i < 50; i++) {
    const x = rng.int(0, 380), y = rng.int(0, 26);
    b.fillRect(x, y, rng.int(2, 32), 1, 0xffe6bd, .42);
    b.set(x, y / 3, 0xfff5d9);
  }
  for (const [y, col] of [[37, 0xad6e8b], [44, 0x6f537d], [49, 0x43385e]] as const) {
    for (let x = 0; x <= 400; x += rng.int(12, 31)) {
      const h = 6 + Math.floor(Math.abs(x - 192) / 14) + rng.int(0, 5);
      shape(b, col, x - 41, y + 5, x, y - h, x + 22, y + 5);
      b.fillRect(x - 41, y, 68, 21, col);
    }
  }
  b.fillRect(0, 50, 384, 46, 0x36496d);
  for (let i = 0; i < 160; i++) {
    const y = rng.int(50, 95), x = rng.int(0, 383);
    b.fillRect(x, y, rng.int(2, 13), 1, Math.abs(x - 188) < 20 ? 0xec9d81 : 0x966a8d);
  }
  for (let i = 0; i < 2; i++) {
    const y = i ? 79 : 53, plank = i ? 0xb57445 : 0x815043;
    b.fillRect(0, y, 384, 11, 0x48293b);
    for (let x = 0; x < 384; x += 12) {
      b.fillRect(x, y, 11, 7, plank);
      b.fillRect(x, y, 11, 1, i ? 0xf0ae68 : 0xc18963);
      b.fillRect(x, y + 8, 12, 1, 0x7b4741);
      b.set(x + 3, y + 4, 0x422638);
      if (x % 48 === 0) b.fillRect(x, y + 2, 5, i ? 12 : 23, 0x492b3d);
    }
  }
  return b;
}

export function fort(red: boolean): PixelBuffer {
  const b = new PixelBuffer(72, 96), r = makeRng(red ? 72 : 41);
  const timber = 0x382438, trim = 0xffd477, hue = red ? 0xba3450 : 0x097e80, light = red ? 0xff655c : 0x3ac2b2;
  function tower(x: number, y: number, w: number, base: number): void {
    b.fillRect(x, y, w, base - y, timber);
    for (let j = 1; j < w - 1; j += 5) {
      b.fillRect(x + j, y + 1, 4, base - y - 1, r.pick([0x995544, 0xa86142, 0xac6245, 0x885345]));
      b.fillRect(x + j, y + 2, 1, base - y - 5, 0xce8751);
    }
    for (const yy of [y + 1, y + 17, base - 8]) {
      b.fillRect(x, yy, w, 5, timber); b.fillRect(x + 1, yy, w - 2, 3, 0x663744);
      b.fillRect(x + 1, yy, w - 2, 1, 0xe99454);
      for (let j = x + 4; j < x + w; j += 7) b.set(j, yy + 2, 0xfcd687);
    }
    for (let j = 0; j < w - 3; j += 8) {
      b.fillRect(x + j, y - 5, 6, 6, timber); b.fillRect(x + j + 1, y - 4, 4, 5, 0xa86549);
      b.fillRect(x + j, y - 5, 5, 1, 0xfbb46a);
    }
    b.fillRect(x + 5, y + 8, w - 10, 5, slit);
    b.fillRect(x + 6, y + 9, w - 12, 2, 0xeb8941);
    b.fillRect(x + 8, y + 9, w - 16, 2, 0xffde83);
  }
  const slit = 0x1a1730;
  tower(-1, 24, 26, 94);
  tower(21, 38, 31, 94);
  tower(46, 33, 21, 94);
  b.fillRect(27, 65, 17, 29, timber);
  oval(b, 35, 66, 8, 7, timber);
  for (let j = 0; j < 3; j++) b.fillRect(29 + j * 5, 64, 3, 27, 0x68403e);
  b.fillRect(27, 70, 17, 2, 0x2e2434);
  b.fillRect(27, 82, 17, 2, 0x2e2434);
  for (const at of [5, 50]) {
    const y = at === 5 ? 43 : 55;
    shape(b, trim, at, y, at + 13, y, at + 13, y + 18, at + 6, y + 24, at, y + 18);
    shape(b, hue, at + 1, y, at + 12, y, at + 12, y + 17, at + 6, y + 22, at + 1, y + 17);
    b.fillRect(at + 1, y + 1, 2, 16, light);
    b.fillRect(at + 5, y + 5, 3, 10, trim); b.fillRect(at + 3, y + 7, 7, 3, trim);
  }
  b.fillRect(33, 4, 2, 33, timber);
  b.fillRect(33, 4, 1, 33, trim);
  oval(b, 34, 4, 2, 2, trim);
  b.fillRect(0, 90, 70, 6, timber);
  b.fillRect(0, 91, 70, 1, 0xca7956);
  return b;
}
