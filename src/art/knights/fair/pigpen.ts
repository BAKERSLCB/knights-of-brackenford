import { PixelBuffer, noise2 } from '../../pixel';
import { supporter } from '../iso/dressing';
import { haybale, pieStall } from '../iso/fieldProps';
import { livery } from '../palette';
import { rail } from './downs';

const rope = 0x59312b, cream = 0xfff0b5;

function wallow(b: PixelBuffer, cx: number, cy: number, width: number, variant: number): void {
  for (let i = -width; i <= width; i++) {
    const h = Math.round((7 + noise2(i >> 2, variant, 17) * 5) * Math.sqrt(1 - (i / width) ** 2));
    const y = cy + 2 * Math.sin(i / 13) + noise2(i >> 3, variant, 31);
    b.fillRect(cx + i, y - h - 1, 1, 2 * h + 2, 0x995434);
    b.fillRect(cx + i, y - h, 1, 2 * h, 0x733d30);
    if (h >= 6) b.fillRect(cx + i, y - h + 3, 1, h + 2, 0x8e4732);
  }
  for (let i = 0; i < 40; i++) {
    const x = cx + (noise2(i, variant, 9) - .5) * width * 1.85, y = cy + noise2(i, variant, 92) * 13 - 5;
    b.fillRect(x, y, i % 6 + 1, 1, i % 4 ? 0x532a28 : 0xde9960);
  }
}

export function pen(): PixelBuffer {
  const b = new PixelBuffer(384, 96);
  b.fillRect(0, 29, 384, 67, 0x739245);
  b.fillRect(0, 40, 384, 56, 0xd79852);
  for (let i = 0; i < 900; i++) {
    const x = noise2(i, 1, 75) * b.w, y = 40 + noise2(i, 2, 81) * 56;
    b.fillRect(x, y, i % 5 + 1, 1, i % 2 ? 0xb97542 : 0xf1b85f);
    if (!(i % 24)) b.line(x, y, x + 5, y - 2, cream);
  }
  wallow(b, 103, 78, 74, 0);
  wallow(b, 281, 78, 74, 1);
  wallow(b, 185, 95, 106, 2);
  rail(b, 31);
  const stall = pieStall(livery('lastlight-ruby'));
  const hay = haybale();
  for (const [x, y] of [[-5, 19], [24, 22], [11, 6], [9, 36], [38, 38]]) b.blit(hay.buf, x, y);
  for (let i = 0; i < 6; i++) {
    const x = 80 + i * 44, f = i % 2 === 0 ? -1 : 1;
    for (let j = 0; j < 3; j++) {
      const dx = f * (j - 1), off = 22 + i % 2 * 6;
      b.line(x + dx, off, x + dx, 33, 0x688f34);
      b.fillRect(x + dx * 2, off, 2, 2, 0xffcb4c);
    }
  }
  b.blit(stall.buf, 306, -3);
  return b;
}

/** The neighbours see the turn a moment before the divers do. */
export function neighbours(up: boolean): PixelBuffer {
  const b = new PixelBuffer(768, 80);
  for (let i = 0; i < 25; i++) {
    const x = 88 + i * 22;
    if (i % 6 === 2 || i === 12) continue;
    supporter(b, x, 64 - i % 3, null, [noise2(i, 0, 56), .8, .6], up);
  }
  for (let i = 0; i < 648; i++) {
    const j = i % 27, t = (i % 216) / 216, y = 4 + 32 * t * (1 - t);
    b.fillRect(i, y, 1, 2, rope);
    b.fillRect(i, y + 2, 1, Math.max(0, 13 - Math.abs(j - 13)), [0xe1443e, cream, 0x36879d, cream][Math.floor(i / 27) % 4]);
  }
  return b;
}

/** Lost from the counter if she gets past both knights on the right. */
export function pie() {
  const b = new PixelBuffer(16, 10);
  for (let i = 0; i < 4; i++) {
    b.fillRect(1 + i, 5 + i, 14 - 2 * i, 2, rope);
    b.fillRect(2 + i, 5 + i, 12 - 2 * i, 1, 0xd5863d);
    b.fillRect(4 - i, i, 8 + 2 * i, 2, rope);
    b.fillRect(5 - i, i + 1, 6 + 2 * i, 1, 0xffb64e);
  }
  for (const x of [5, 8, 11]) b.line(x, 2, x - 1, 3, rope);
  b.fillRect(2, 4, 12, 1, cream);
  return b;
}
