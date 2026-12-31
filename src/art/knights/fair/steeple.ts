import { PixelBuffer, noise2 } from '../../pixel';
import { supporter } from '../iso/dressing';
import { livery } from '../palette';
import { rail } from './downs';

const cream = 0xffefc2, beam = 0x553037, red = 0xd13b3a;

export function paddock(): PixelBuffer {
  const b = new PixelBuffer(384, 96);
  b.fillRect(0, 30, 384, 66, 0x9bb84c);
  b.fillRect(0, 60, 384, 22, 0xd6ae61);
  b.fillRect(0, 85, 384, 11, 0x65894c);
  for (let i = 0; i < 900; i++) {
    const x = Math.floor(noise2(i, 2, 35) * b.w), y = Math.floor(noise2(i, 5, 99) * 65) + 31;
    b.fillRect(x, y, i % 4 + 1, 1, y >= 60 && y < 82 ? i % 2 ? 0xf1ca78 : 0xc49753 : i % 2 ? 0xc6cd57 : 0x789148);
    if (i % 8 === 0 && y >= 84) { b.line(x, y, x - 1, y - 4, 0x29673a); b.fillRect(x - 2, y - 5, 3, 2, i % 3 ? 0xffe052 : 0xfff4ea); }
  }
  rail(b, 38); rail(b, 49);
  for (const x of [12, 134, 250, 370]) {
    b.fillRect(x, 6, 3, 56, beam);
    b.fillRect(x, 6, 1, 55, 0xedb755);
    b.fillRect(x - 1, 5, 5, 3, 0xf9c743);
    for (let dx = 0; dx < 20; dx++) {
      const y = 10 + Math.round(Math.sin(dx * .37 + x));
      b.fillRect(x + dx + 3, y, 1, 11 - Math.floor(dx / 2), red);
      b.set(x + dx + 3, y, cream);
    }
  }
  return b;
}

export function fence(high: boolean): PixelBuffer {
  const b = new PixelBuffer(34, 26), h = high ? 17 : 12;
  for (const x of [5, 25]) {
    b.fillRect(x - 1, 18 - h, 6, h + 6, beam);
    b.fillRect(x, 19 - h, 3, h + 3, 0xf1af5e);
    b.fillRect(x - 1, 19 - h, 5, 2, cream);
  }
  for (const y of [21 - h, 15]) {
    b.fillRect(1, y, 32, 5, beam);
    for (let i = 0; i < 6; i++) b.fillRect(2 + 5 * i, y + 1, 5, 3, i % 2 ? 0xe04435 : cream);
  }
  return b;
}

export function ford(deep: boolean): PixelBuffer {
  const b = new PixelBuffer(66, 24);
  for (let y = 0; y < b.h; y++) {
    const x = 4 + Math.sin(y * .8) * 2;
    b.fillRect(x, y, 55, 1, 0x7d5239);
    b.fillRect(x + 4, y, 47, 1, deep ? 0x906546 : 0x3897ad);
    b.fillRect(x + 10, y, 36, 1, deep ? 0xaf7850 : 0x5ec3ca);
  }
  for (let i = 0; i < 32; i++) {
    const x = 7 + Math.floor(noise2(i, 1, 248) * 47), y = Math.floor(noise2(i, 2, 248) * b.h);
    b.fillRect(x, y, i % 6 + 2, 1, deep ? 0xe5ac71 : 0xc8ffff);
  }
  return b;
}

export function post(finish: boolean): PixelBuffer {
  const b = new PixelBuffer(28, 30);
  b.fillRect(11, 1, 5, 28, beam);
  b.fillRect(12, 1, 2, 27, 0xe1aa61);
  b.fillRect(1, 1, 26, 16, beam);
  if (finish) {
    for (let x = 0; x < 6; x++) for (let y = 0; y < 3; y++) {
      b.fillRect(2 + x * 4, 3 + y * 4, 4, 4, (x + y) % 2 ? 0x202833 : cream);
    }
  } else {
    b.fillRect(2, 2, 24, 14, 0xf6bb41);
    for (const x of [5, 15]) for (let i = -5; i <= 5; i++) b.fillRect(x + 4 - Math.abs(i), 9 + i, 4, 1, 0x251d34);
  }
  return b;
}

/** A crowd that only turns up for the last hundred yards. */
export function grandstand(up: boolean): PixelBuffer {
  const b = new PixelBuffer(278, 64);
  for (let x = 0; x < b.w; x += 4) {
    b.fillRect(x, 28, 4, 33, x % 8 === 0 ? 0x945539 : 0x753835);
    b.fillRect(x, 29, 4, 1, 0xdb9a4a);
  }
  for (let i = 0; i < 14; i++) {
    const x = 10 + i * 19, colors = ['lastlight-azure', 'lastlight-ruby', 'emerald'] as const;
    supporter(b, x, 51 - i % 3 * 3, livery(colors[i % 3]), [noise2(i, 0, 63), .7, .5], up);
  }
  rail(b, 52);
  for (let x = 1; x < b.w; x += 18) {
    const color = x % 4 === 1 ? cream : red;
    b.fillRect(x, 0, 18, 6, color);
    for (let j = 0; j < 9; j++) b.fillRect(x + j, 6 + j, 18 - j * 2, 1, color);
  }
  return b;
}
