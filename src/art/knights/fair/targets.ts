import { PixelBuffer } from '../../pixel';

const edge = 0x3a2135, beam = 0x995127, gold = 0xffb235, light = 0xfff4bb, red = 0xe03336;

function post(b: PixelBuffer, x: number): void {
  b.fillRect(x - 3, 2, 6, 35, edge);
  b.fillRect(x - 2, 3, 4, 33, beam);
  b.fillRect(x - 2, 4, 1, 28, 0xffc56c);
  b.fillRect(x - 5, 34, 10, 4, edge);
  b.fillRect(x - 4, 34, 8, 2, beam);
}

function ring(b: PixelBuffer, r: number, color: number): void {
  for (let y = -r; y <= r; y++) {
    const w = Math.round(Math.sqrt(r * r - y * y));
    b.fillRect(24 - w, 18 + y, w * 2 + 1, 1, color);
  }
}

export function roundel(): PixelBuffer {
  const b = new PixelBuffer(48, 40);
  post(b, 24);
  [edge, beam, light, red, light, red, gold].forEach((c, i) => ring(b, 15 - 2 * i, c));
  b.set(23, 17, light);
  return b;
}

/** The wheel's vanes sweep in across the open red centre. */
export function wheel(turn: number, closing: number): PixelBuffer {
  const b = new PixelBuffer(48, 40);
  post(b, 24);
  ring(b, 16, edge); ring(b, 15, gold); ring(b, 14, edge); ring(b, 13, 0x8b372c);
  ring(b, 10, light); ring(b, 8, red); ring(b, 3, gold);
  for (let dy = -14; dy <= 14; dy++) for (let dx = -14; dx <= 14; dx++) {
    const r = Math.hypot(dx, dy);
    if (r > 14 || r < 8 - closing) continue;
    const spoke = Math.cos(6 * Math.atan2(dy, dx) + turn * Math.PI / 4 + .24 * r);
    if (spoke > -.2) b.set(24 + dx, 18 + dy, spoke < .3 ? edge : dy > 0 ? 0x5471a0 : 0x93bde1);
  }
  return b;
}

export function shutters(open: number): PixelBuffer {
  const b = new PixelBuffer(48, 40);
  post(b, 12); post(b, 37);
  b.fillRect(7, 3, 35, 28, edge);
  ring(b, 12, light); ring(b, 9, red); ring(b, 4, gold);
  for (const sign of [-1, 1]) {
    const x = sign < 0 ? 9 - open : 24 + open;
    b.fillRect(x - 1, 5, 17, 24, edge);
    for (let i = 0; i < 3; i++) {
      b.fillRect(x + i * 5, 5, 4, 24, beam);
      b.fillRect(x + i * 5, 5, 1, 24, 0xe7954b);
    }
    for (const y of [7, 24]) {
      b.fillRect(x, y, 14, 3, 0x515071);
      b.set(x + 2, y + 1, light); b.set(x + 11, y + 1, light);
    }
    b.fillRect(x + (sign < 0 ? 11 : 1), 15, 2, 4, gold);
  }
  return b;
}

export function belfry(): PixelBuffer {
  const b = new PixelBuffer(48, 40);
  post(b, 7); post(b, 41);
  b.fillRect(1, 1, 46, 6, edge);
  b.fillRect(2, 2, 44, 3, beam);
  b.fillRect(2, 2, 44, 1, 0xffc56c);
  for (const x of [5, 39]) b.fillRect(x, 3, 3, 2, gold);
  return b;
}

export function bell(): PixelBuffer {
  const b = new PixelBuffer(24, 28);
  b.fillRect(10, 0, 5, 8, edge);
  b.fillRect(11, 1, 2, 6, gold);
  b.fillRect(9, 19, 7, 6, edge);
  b.fillRect(10, 21, 5, 3, gold);
  const widths = [3, 5, 6, 7, 7, 8, 8, 8, 8, 8, 9, 9, 11, 11, 11];
  b.fillRect(8, 5, 9, 1, edge);
  widths.forEach((w, i) => {
    const y = i + 6;
    b.fillRect(11 - w, y, w * 2 + 3, 2, edge);
    b.fillRect(12 - w, y, w * 2 + 1, 1, i === 11 ? beam : i === 12 ? light : gold);
    if (i < 11) {
      b.fillRect(10 + w, y, 3, 1, 0xc66b21);
      b.fillRect(13 - w, y, 2, 1, light);
    }
  });
  return b;
}
