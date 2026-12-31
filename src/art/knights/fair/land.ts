// Handful of shapes shared by the fairgrounds, all on the same 384 by 96 grid.
import { PixelBuffer } from '../../pixel';
import { makeRng } from '../../../utils/rng';

export function oval(b: PixelBuffer, x: number, y: number, rx: number, ry: number, col: number): void {
  for (let dy = -ry; dy <= ry; dy++) {
    const d = Math.round(rx * Math.sqrt(1 - dy * dy / (ry * ry)));
    b.fillRect(x - d, y + dy, 1 + d * 2, 1, col);
  }
}
export function shape(b: PixelBuffer, ink: number, ...coords: number[]): void {
  const points = [];
  for (let i = 0; i < coords.length; i += 2) points.push({ x: coords[i]!, y: coords[i + 1]! });
  b.fillPoly(points, ink);
}

/** Sun through the gaps between the oaks, and the path, left empty for the riders. */
export function wood(): PixelBuffer {
  const b = new PixelBuffer(384, 96), r = makeRng(561);
  b.fillRect(0, 0, 384, 96, 0xffcf82);
  b.fillRect(0, 0, 384, 17, 0xffaf72);
  oval(b, 240, 26, 24, 24, 0xffdf95);
  oval(b, 240, 26, 19, 19, 0xfff3bb);
  for (let i = 0; i < 30; i++) b.fillRect(r.int(0, 380), r.int(6, 36), r.int(2, 25), 1, 0xffefd1, 0.6);
  for (const [y, colour] of [[31, 0xe69c72], [41, 0xc67f63], [48, 0x915963]] as const) {
    for (let x = -20; x < 400; x += 2) {
      const ridge = y - Math.round(6 * Math.sin(x * .035 + y / 8)) + r.int(-1, 2);
      b.fillRect(x, ridge, 2, 35, colour);
      if (r.int(0, 2) !== 0) continue;
      const crown = ridge - r.int(2, 12);
      shape(b, colour, x - 3, ridge + 3, x, crown, x + 4, ridge + 3);
    }
  }
  for (let x = -5; x < 392; x += r.int(3, 10)) {
    const y = r.int(44, 54);
    oval(b, x, y, 11, 6, 0x584355);
    oval(b, x, y - 3, 8, 4, 0x7d5552);
  }
  for (let y = 52; y < 96; y++) {
    const turf = y < 59 || (y > 68 && y < 73) || y > 88;
    const colours = turf ? [0x748541, 0x9e9f47, 0xc0b54c, 0xeac769] : [0xb67149, 0xd19257, 0xe8ac65, 0xf5c179];
    b.fillRect(0, y, 384, 1, colours[1]!);
    for (let i = 0; i < 27; i++) b.fillRect(r.int(0, 384), y, r.int(2, 16), 1, r.pick(colours));
  }
  return b;
}

/** Two identical halves wrap round the camera. One scrolls behind the riders, one in front. */
export function oaks(near: boolean): PixelBuffer {
  const b = new PixelBuffer(384, 96), r = makeRng(near ? 883 : 381);
  if (!near) for (const x of [11, 81, 163, 307, 364]) {
    const h = r.int(43, 54), wide = r.int(3, 8), bark = 0x523448;
    shape(b, bark, x - 2 * wide, h, x - wide, h - 6, x + 1, 12, x - 6, 0, x + 9, 0, x + wide, h - 3, x + 2 * wide, h);
    b.line(x + 2, 33, x - 19, 4, bark);
    shape(b, bark, x + 2, 28, x + 19, 0, x + 23, 0, x + 4, 33);
    b.line(x + 2, 34, x + 2, h - 6, 0x873f42);
    b.line(x + 4, 29, x + 4, h - 5, 0xb85c41);
    for (let i = 0; i < 16; i++) {
      const dx = r.int(-24, 24), y = r.int(-6, 12);
      oval(b, x + dx, y + 2, 11, 8, 0x783d49);
      oval(b, x + dx, y, 10, 7, r.pick([0xd86338, 0xa43f39, 0x953839, 0xd84b31]));
      for (let k = 0; k < 8; k++) b.fillRect(x + dx + r.int(-9, 8), y + r.int(-6, 5), 3, 2, 0xff9f48, 0.5);
    }
  }
  for (let x = 0; x < 384; x++) {
    const y = near ? 93 : 51, h = r.int(1, 5), base = near ? 0x393239 : 0x555632;
    b.fillRect(x, y, 1, 5, base);
    b.line(x, y, x + r.int(-2, 1), y - h, r.pick([base, 0x506137, 0x818639]));
    if (r.int(0, 12) === 0) b.fillRect(x - 1, y - h, 2, 2, r.pick([0xfabf35, 0xffeb95, 0xfa693a]));
  }
  return b;
}
