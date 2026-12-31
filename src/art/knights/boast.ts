// src/art/knights/boast.ts — the slate in the square, a spring morning and a hat meant for supper.
import { PixelBuffer } from '../pixel';
import { HOUSES, livery, type HouseId } from './palette';
import { villagerArt } from './village/villagers';

const ink = 0x27182b, slate = 0x20343b, chalk = 0xfff5cf, oak = 0xae6237;
export const WAT = 'lionheart', GEOFFREY = 'royal-guard';
export const WALL = { w: 204, h: 84 } as const;
const figures = ['010110010010111', '110001010100111', '110001010001110', '101101111001001', '111100110001110', '011100111101111', '111001010010010', '111101111101111'];

/** A lone number is the two men's prediction. A line under a number is the worst finish you'll accept.
 * A flag is a promise to beat those colours. All three have the same full reading when tapped. */
export function slateArt(mark: HouseId | number, sworn: boolean): PixelBuffer {
  const b = new PixelBuffer(24, 23);
  b.fillRect(0, 0, 24, 22, ink); b.fillRect(1, 1, 22, 20, oak); b.fillRect(1, 1, 22, 1, 0xffcb7a);
  b.fillRect(2, 2, 20, 17, ink); b.fillRect(3, 3, 18, 15, slate);
  b.fillRect(1, 19, 22, 1, 0xe39949); b.fillRect(4, 18, 5, 2, chalk);
  for (let i = 0; i < 4; i++) b.set(1 + 21 * (i % 2), i < 2 ? 1 : 20, ink);
  if (typeof mark === 'number') {
    Array.from(figures[mark - 1]!).forEach((bit, i) => { if (bit === '1') b.fillRect(9 + i % 3 * 2, 5 + Math.floor(i / 3) * 2, 2, 2, chalk); });
    if (sworn) b.line(6, 17, 18, 16, 0xffcb4a);
  } else {
    const { cloth, trim } = livery(mark);
    for (let j = -5; j <= 5; j++) {
      const height = 12 - Math.abs(j);
      b.fillRect(12 + j, 5, 1, height, trim[3]);
      if (Math.abs(j) < 5) b.fillRect(12 + j, 6, 1, height - 3, cloth[j < 0 ? 3 : 2]);
    }
  }
  return b;
}

export function chalkArt(mark: HouseId | number, sworn: boolean, bare: boolean, frame: number): PixelBuffer {
  const b = new PixelBuffer(54, 32);
  for (const x of [6, 39]) { b.fillRect(x, 26, 10, 5, ink); b.fillRect(x + 1, 27, 8, 3, 0x8a7a82); }
  b.blit(villagerArt({ gown: HOUSES[WAT].cloth, hair: 0x938a87, beard: true, skin: 'brown', hat: bare ? 'none' : 'cap' }, 'sit', frame), -12, -12);
  b.blit(villagerArt({ gown: HOUSES[GEOFFREY].cloth, hair: 0xe0d3cb, skin: 'rosy', beard: true, hat: 'hood' }, 'sit', frame + 1), 20, -12);
  b.blit(slateArt(mark, sworn), 15, 9);
  return b;
}

/** A view across the roof tops. Today the sun has got up before the herald. */
export function morningArt(): PixelBuffer {
  const { w, h } = WALL, b = new PixelBuffer(w, h);
  [0x5698c5, 0x6ab3d1, 0x89cada, 0xb4dcca, 0xffdb9c].forEach((c, i) => b.fillRect(0, 10 * i, w, 12, c));
  for (let y = -9; y <= 9; y++) {
    const half = Math.round(Math.sqrt(81 - y ** 2));
    b.fillRect(102 - half, 20 + y, 2 * half + 1, 1, 0xfff2b4);
  }
  for (const x of [-3, 45, 94, 157]) {
    const y = 7 + (x * 7) % 23;
    b.fillRect(x, y + 5, 33, 1, 0xf3ecdc); b.fillRect(x + 5, y + 3, 16, 2, 0xf3ecdc);
    b.fillRect(x + 13, y, 10, 5, 0xfff6e2); b.fillRect(x + 23, y + 3, 4, 2, 0xfff6e2);
  }
  for (let x = 0; x < w; x++) {
    const y = 42 + Math.round(4 * Math.cos(x / 20) - 7 * Math.sin(x / 26));
    b.fillRect(x, y, 1, h - y, 0x719688);
    b.fillRect(x, y + 8, 1, 12, 0x548168);
  }
  for (const x of [7, 32, 60, 147, 174, 200]) {
    const y = 36 - x % 14;
    b.fillRect(x + 5, y + 1, 5, 12, 0x744241); b.fillRect(x + 4, y, 7, 2, 0xa9553d);
    b.fillRect(x - 12, y + 13, 25, 20, 0x593542); b.fillRect(x - 10, y + 17, 21, 12, 0xffdda1);
    for (let j = 0; j <= 15; j++) {
      b.fillRect(x - j, y + j, 1 + 2 * j, 1, 0x663849);
      b.fillRect(x - j + 1, y + j, j, 1, j % 4 ? 0xe5874c : 0xbc583d);
      b.fillRect(x, y + j, j, 1, j % 4 ? 0xad503e : 0x933e39);
    }
    for (const j of [-6, 0, 6]) b.fillRect(x + j - 1, y + 19, 3, 6, 0x603b3b);
  }
  for (let i = 0; i < 80; i++) {
    const x = (i * 37) % w, y = 53 + (i * 71) % 11;
    b.fillRect(x, y, 8, 6, 0x3c6456); b.fillRect(x + 1, y - 1, 5, 2, i % 2 ? 0x78aa45 : 0xbacf66);
  }
  b.fillRect(0, 60, w, 24, 0x503545);
  for (let j = 0; j < 3; j++) for (let x = j % 2 ? -14 : 0; x < w; x += 28) {
    const y = 61 + j * 8;
    b.fillRect(x, y, 27, 7, j ? 0x96858a : 0xc49f83); b.fillRect(x, y, 26, j ? 1 : 3, j ? 0xc19c86 : 0xffdfa0);
    b.fillRect(x + 3, y + 5, 7, 1, 0x796270); b.fillRect(x + 16, y + 3, 2, 2, 0x876a6d);
  }
  for (const start of [1, 27, 156, 190]) for (let i = 0; i < 16; i++) {
    const x = start + (i * 7) % 16, y = 56 + (i * 9 + start) % 17;
    b.fillRect(x, y, 4, 5, 0x2d5441); b.fillRect(x, y - 1, 3, 3, 0x659739);
    b.fillRect(x, y, 2, 1, i % 4 ? 0x9ec345 : 0xffcc39);
  }
  return b;
}

/** A wool cap, in your colours or Wat's. Each bite takes out a scallop. */
export function capArt(house: HouseId, bites: number): PixelBuffer {
  const b = new PixelBuffer(22, 14), { cloth, trim } = livery(house);
  b.sprite([
    '.........#######......', '......###hhhhhhh##....', '....##hgggbbbbbbhh#...', '...#hgggbbbbbbbsssh#..',
    '..#hgggbbbbbbbsssss#..', '..#hggbbbbbbssssss#...', '.#hggbbbbbbsssss##....', '.#hbbbbbsssssss##.....',
    '.#ssbbbbbbssssss##....', '#ttttttttttttttttt#...', '#hgggggggggggbbbbb#...', '#bbbbbssssssssssss#...',
    '.#################....',
  ], { '#': ink, h: cloth[4], g: cloth[3], b: cloth[2], s: cloth[1], t: trim[3] });
  for (let n = 0; n < bites; n++) {
    const x0 = 16 - 5 * n, y0 = 2 + n * 2;
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      const d = (x - x0) ** 2 + (y - y0) ** 2;
      if (d <= 24) b.data[(y * b.w + x) * 4 + 3] = 0;
      else if (d < 36 && b.get(x, y).alpha) b.set(x, y, ink);
    }
  }
  return b;
}
