// Three strips moving at different speeds. Their edges meet again after 384 pixels.
import { mix, noise2, PixelBuffer } from '../../pixel';

export type Light = 'morning' | 'sunset' | 'fair';

const sky = {
  morning: [0x67b6e7, 0xffecc1, 0x7eaabc, 0x537e89, 0x579050],
  sunset: [0x8561a4, 0xffb969, 0xb57684, 0x765473, 0x4b4961],
  fair: [0x77cdeb, 0xffe6bc, 0x90bcad, 0x4a8c81, 0x68964a],
};

function round(b: PixelBuffer, x: number, y: number, r: number, h: number, color: number): void {
  for (let dy = -h; dy <= h; dy++) {
    const w = Math.round(r * Math.sqrt(1 - (dy / h) ** 2));
    b.fillRect(x - w, y + dy, w * 2 + 1, 1, color);
  }
}

export function horizon(light: Light): PixelBuffer {
  const b = new PixelBuffer(384, 40), [top, bottom, hills] = sky[light];
  for (let i = 0; i < 10; i++) b.fillRect(0, i * 4, 384, 4, mix(top, bottom, Math.min(i / 6, 1)));
  const sun = light === 'sunset' ? 260 : 108;
  round(b, sun, 16, 12, 12, mix(bottom, 0xfff0b0, .5));
  round(b, sun, 16, 10, 10, 0xfff5c9);
  for (let i = 0; i < 8; i++) {
    const x = i * 48 + 24, y = 4 + Math.floor(noise2(i, 3, 8) * 16);
    b.fillRect(x - 22, y + 1, 44, 2, mix(hills, bottom, .7));
    for (const [dx, w, h] of [[-12, 9, 2], [-4, 7, 5], [4, 6, 3], [10, 5, 1]]) {
      round(b, x + dx, y, w, h, light === 'sunset' ? 0xffc488 : 0xfff4df);
    }
  }
  for (let i = 0; i < 2; i++) for (let x = 0; x < b.w; x++) {
    const wave = 2 * Math.PI * x / b.w;
    const y = 21 + i * 5 + 4 * Math.cos(3 * wave + i * 4) + 1.6 * Math.sin(8 * wave) + noise2(x >> 1, i, 23);
    b.fillRect(x, y, 1, 24, i ? hills : mix(bottom, hills, .5));
  }
  return b;
}

export function skyline(light: Light): PixelBuffer {
  const b = new PixelBuffer(384, 35), [, sun,, far, near] = sky[light];
  // The keep on a hill.
  const wall = mix(sun, far, .68), roof = light === 'sunset' ? 0x593750 : 0xa75446;
  for (const x of [70, 235]) {
    b.fillRect(x - 18, 22, 36, 10, wall);
    for (const [dx, h] of [[-16, 11], [14, 16], [2, 20], [-6, 12]]) {
      const y = 31 - h, at = x + dx;
      b.fillRect(at - 4, y, 8, h, wall);
      b.fillRect(at + 1, y, 3, h, far);
      b.fillRect(at - 2, y + 3, 1, 3, far);
      for (let j = 0; j < 6; j++) b.fillRect(at - j, y - 6 + j, 2 * j + 1, 1, roof);
      if (h === 20) {
        b.fillRect(at, y - 10, 1, 6, far);
        b.fillRect(at + 1, y - 10, 6, 3, 0xe74140);
        b.set(at + 7, y - 9, 0xe74140);
      }
    }
  }
  for (let i = 0; i < 96; i++) {
    const x = i * 4, tree = noise2(i, 4, 71);
    const y = 28 + Math.sin(x * Math.PI / 32) * 2;
    const r = 2 + Math.floor(4 * tree);
    if (light === 'sunset') {
      for (let j = 0; j < 3; j++) for (let k = 0; k < r; k++) {
        const w = Math.round((k + j) * .55);
        b.fillRect(x - w, y - 2.3 * r + j * r * .67 + k, 2 * w + 1, 1, j === 2 ? near : far);
      }
    } else {
      round(b, x, y, r, r + 1, mix(near, far, tree));
      round(b, x - 1, y - r * .5, r - 1, r - 1, mix(near, sun, tree * .35));
    }
    b.fillRect(x, y + 2, 4, 10, near);
  }
  return b;
}

export function rail(b: PixelBuffer, y: number): void {
  for (const dy of [0, 5]) {
    b.fillRect(0, y + dy, b.w, 3, 0x6b4333);
    b.fillRect(0, y + dy, b.w, 1, 0xf8d585);
  }
  for (let x = 7; x < b.w; x += 24) {
    b.fillRect(x, y - 2, 4, 13, 0x592e29);
    b.fillRect(x, y - 2, 3, 11, 0xb7793f);
    b.fillRect(x, y - 2, 3, 1, 0xffe39e);
    b.set(x + 1, y + 1, 0x53364a);
    b.set(x + 1, y + 6, 0x53364a);
  }
}

export function turf(light: Light): PixelBuffer {
  const b = new PixelBuffer(384, 96);
  const sunset = light === 'sunset', grass = sunset ? 0x927247 : 0x84a74c;
  const dirt = sunset ? 0xb97b52 : 0xd69b55, grit = sunset ? 0xdd9a62 : 0xf0bd6b;
  b.fillRect(0, 30, b.w, 66, grass);
  rail(b, 22);
  const lanes = sunset ? [40, 84] : [36, 62, 89];
  for (const y of lanes) {
    b.fillRect(0, y - 6, b.w, 13, mix(dirt, 0x5b3b37, .18));
    b.fillRect(0, y - 4, b.w, 10, dirt);
    b.fillRect(0, y + 5, b.w, 1, grit);
    for (let i = 0; i < 120; i++) {
      const x = Math.floor(noise2(i, y, 19) * b.w), dy = Math.floor(noise2(i, y, 42) * 14) - 6;
      b.fillRect(x, y + dy, 1 + i % 6, 1, i % 2 ? grit : mix(dirt, grass, .48));
    }
  }
  for (let i = 0; i < 570; i++) {
    const x = Math.floor(noise2(i, 0, 91) * b.w), y = 29 + Math.floor(noise2(i, 1, 121) * 67);
    if (lanes.some(l => Math.abs(y - l) < 7)) continue;
    b.fillRect(x, y, 2 + i % 3, 1, i % 2 ? mix(grass, grit, .55) : mix(grass, 0x23453a, .38));
    if (i % 7 === 0) { b.set(x, y - 1, 0x325f40); b.set(x, y - 2, i % 3 ? 0xffde55 : 0xfff1b4); }
  }
  return b;
}
