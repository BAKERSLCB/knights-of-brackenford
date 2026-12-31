// A niche in the keep. The brass corners and the two small candles surround the real portrait.
// The same niche empty has a hook, so there is no invented face among the knights' own.
import { noise2, PixelBuffer } from '../pixel';
import { livery, type HouseId } from './palette';

const ink = 0x201624, recess = 0x302134, old = 0x563128, ochre = 0xb96b34, gold = 0xf9c755, shine = 0xffeb9b;
export function niche(colours: HouseId, filled: boolean, memorial: boolean): PixelBuffer {
  const b = new PixelBuffer(64, 78), { cloth, trim } = livery(colours);
  b.fillRect(0, 0, 64, 78, 0x271c29);
  for (let y = 0; y < 78; y += 9) for (let x = y % 2 ? -8 : 0; x < 64; x += 16) {
    const stone = [0x5b4041, 0x614442, 0x4f3741, 0x543b40][Math.floor(noise2(x, y, 73) * 4)]!;
    b.fillRect(x, y, 15, 8, stone);
    b.fillRect(x + 1, y, 13, 1, 0x815147);
    b.fillRect(x + 1, y + 6, 14, 2, 0x392634);
    b.set(x + 13, y + 1, 0x926052);
  }
  function arch(radius: number, bottom: number, tone: number): void {
    for (let y = 0; y <= radius; y++) {
      const half = Math.round(Math.sqrt(radius * radius - y * y));
      b.fillRect(32 - half, 33 - y, 2 * half + 1, y + bottom - 32, tone);
    }
  }
  arch(28, 69, ink); arch(26, 67, old); arch(25, 66, filled ? gold : 0xad6842);
  arch(24, 65, ochre); arch(22, 63, ink); arch(20, 61, filled ? cloth[0] : recess);
  for (const x of [4, 55]) {
    b.fillRect(x, 33, 5, 36, old);
    b.fillRect(x + 1, 33, 1, 34, ochre);
    for (const y of [31, 35, 61, 65]) {
      b.fillRect(x - 2, y, 9, 4, ink); b.fillRect(x - 1, y, 8, 3, old);
      b.fillRect(x, y, 6, 1, filled ? gold : ochre);
    }
  }
  const diamond = (x: number, y: number, r: number, tone: number) => {
    for (let j = -r; j <= r; j++) b.fillRect(x - r + Math.abs(j), y + j, 1 + 2 * (r - Math.abs(j)), 1, tone);
  };
  diamond(32, 9, 7, ink); diamond(32, 9, 6, ochre); diamond(32, 8, 5, gold);
  diamond(32, 8, 3, filled ? trim[2] : old); diamond(31, 7, 1, shine);
  if (filled) {
    for (let x = 14; x < 51; x++) {
      const dy = Math.abs(32 - x), top = 16 + Math.round(dy * dy / 30);
      b.fillRect(x, top, 1, 61 - top, cloth[dy < 13 ? 1 : 0]);
      if (dy === 16) b.fillRect(x, top, 1, 61 - top, trim[1]);
    }
  } else {
    for (const d of [1, 0]) {
      const tone = d ? ink : gold;
      diamond(32 + d, 31 + d, 4, tone);
      b.fillRect(31 + d, 31 + d, 3, 14, tone); b.fillRect(33 + d, 43 + d, 5, 3, tone); b.fillRect(37 + d, 39 + d, 2, 6, tone);
    }
    b.set(31, 30, shine); b.fillRect(31, 34, 1, 7, shine);
  }
  b.fillRect(1, 68, 62, 8, ink); b.fillRect(2, 68, 60, 4, old); b.fillRect(3, 68, 58, 1, ochre);
  for (let i = 0; i < 3; i++) diamond(23 + i * 9, 70, 2, filled ? trim[3] : ochre);
  for (const x of [10, 54]) {
    b.fillRect(x - 4, 66, 9, 2, old); b.fillRect(x - 3, 65, 7, 2, ochre);
    b.fillRect(x - 1, 59, 3, 6, 0xfdd596); b.fillRect(x, 58, 1, 2, ink);
    if (filled) {
      for (let j = 0; j < 3; j++) diamond(x, 56, 3 - j, [0xf18c35, 0xffcc51, 0xfff5bf][j]!);
      b.set(x + 1, 53, gold);
    }
  }
  if (memorial) for (let i = 0; i < 3; i++) {
    b.line(46 + i, 67, 61, 52 + i, ink); b.line(46 + i, 68, 60, 54 + i, 0x1c1624);
  }
  return b;
}
