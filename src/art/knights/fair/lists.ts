// A close ring, timber rail and a stand packed four deep.
import { PixelBuffer } from '../../pixel';
import { makeRng } from '../../../utils/rng';
import { shape } from './land';

export function lists(): PixelBuffer {
  const b = new PixelBuffer(384, 96), r = makeRng(257);
  b.fillRect(0, 0, 384, 96, 0x574355);
  for (let i = 0; i < 4; i++) {
    const y = i * 6 - 1;
    b.fillRect(0, y, 384, 2, 0x352738);
    for (let x = i % 2 ? 4 : 0; x < 384; x += 7) {
      const dy = y + r.int(-1, 0);
      b.fillRect(x, dy + 4, 6, 3, r.pick([0x6a3662, 0x174567, 0x783643, 0xcd7739, 0x3d7369, 0x3f2f4d]));
      b.fillRect(x + 1, dy, 4, 4, 0x211b34);
      b.fillRect(x + 2, dy + 1, 3, 3, r.pick([0xfcc786, 0xa46146, 0xd28859, 0x873b39]));
      b.fillRect(x + 1, dy, 4, 1, r.pick([0x553040, 0x432238, 0xcc7f36]));
      b.set(x + 2, dy + 2, 0x211b34);
    }
  }
  b.fillRect(0, 23, 384, 4, 0x59303a);
  for (const x of [3, 92, 181, 270, 359]) {
    b.fillRect(x + 4, 0, 14, 27, 0x342331);
    b.fillRect(x + 5, 0, 3, 25, 0x8e4b2e);
    b.fillRect(x + 9, 0, 1, 24, 0xc47337);
    const trim = x === 181 ? 0xc24448 : 0x394c9a;
    shape(b, 0xffcb56, x, 0, x + 21, 0, x + 21, 14, x + 10, 23, x, 14);
    shape(b, trim, x + 1, 0, x + 20, 0, x + 20, 13, x + 10, 21, x + 1, 13);
    shape(b, 0xffd661, x + 10, 2, x + 16, 9, x + 10, 15, x + 5, 9);
    b.fillRect(x + 9, 6, 3, 5, trim);
  }
  b.fillRect(0, 23, 384, 1, 0xda8f55);
  b.fillRect(0, 24, 384, 2, 0x8b482d);
  b.fillRect(0, 27, 384, 69, 0x966442);
  for (let y = 30; y < 96; y++) {
    b.fillRect(0, y, 384, 1, y > 87 ? 0xb77947 : y > 46 ? 0xd79857 : 0xb9794c);
    for (let i = 0; i < 22; i++) b.fillRect(r.int(0, 384), y, r.int(1, 10), 1,
      r.pick([0xfad18b, 0xa0684b, 0xf1b866, 0xaf6a41]), .6);
  }
  for (let x = 0; x < 384; x += 7) b.fillRect(x, 51, 5, 1, 0xffdd94, .8);
  for (const x of [0, 383]) {
    for (let i = 0; i < 80; i++) {
      b.fillRect(x ? 383 - r.int(0, 15) : r.int(0, 15), r.int(28, 96), 2, 1, r.pick([0x81553a, 0x6a753b]));
    }
  }
  b.fillRect(0, 93, 384, 1, 0xffb353);
  b.fillRect(0, 94, 384, 2, 0x5e3035);
  for (let x = 6; x < 384; x += 53) {
    b.fillRect(x, 89, 7, 7, 0x482738);
    b.fillRect(x + 1, 90, 5, 6, 0x94543a);
    b.fillRect(x + 1, 90, 5, 1, 0xef9463);
    b.set(x + 3, 93, 0xd5c3a7);
  }
  return b;
}
