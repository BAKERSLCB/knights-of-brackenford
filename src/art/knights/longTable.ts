// src/art/knights/longTable.ts — supper in a borrowed barn. The people sit between these two paintings.
// All the colours come off their banners, including the cloth hanging over the edge of the table.
import { PixelBuffer } from '../pixel';
import { GOLD, livery, type HouseId } from './palette';

export const BARN = { w: 448, h: 136, seat: 56, board: 97 } as const;
const ink = 0x271824, timber = 0x582d28, oak = 0x86452c, pine = 0xbb6636;
const { w, h, seat, board } = BARN;

function oval(b: PixelBuffer, x: number, y: number, rx: number, ry: number, colour: number): void {
  for (let n = -ry; n <= ry; n++) {
    const half = Math.round(rx * Math.sqrt(1 - (n / ry) ** 2));
    b.fillRect(x - half, y + n, 2 * half + 1, 1, colour);
  }
}

/** Moonlit windows between the stalls. The moon is visible only through one of them. */
function windowOf(b: PixelBuffer, x: number): void {
  const arch = (r: number, colour: number): void => {
    oval(b, x, 42, r, r, colour);
    b.fillRect(x - r, 42, r * 2 + 1, 32, colour);
  };
  arch(22, oak); arch(20, ink); arch(17, 0x272953);
  b.fillRect(x - 17, 41, 35, 31, 0x363e79); b.fillRect(x - 17, 58, 35, 14, 0x4c5891);
  if (x === w / 2) { oval(b, x, 36, 8, 8, 0xffebb9); oval(b, x + 3, 33, 7, 7, 0x272953); }
  for (let n = 0; n < 7; n++) b.set(x - 12 + (n * 19 + x) % 25, 32 + (n * 11 + x) % 19, 0xd9d8ed);
  for (const dx of [-9, 8]) b.fillRect(x + dx, 27, 2, 46, ink);
  b.fillRect(x - 17, 47, 36, 2, ink);
}

export function barnArt(houses: readonly HouseId[]): PixelBuffer {
  const b = new PixelBuffer(w, h);
  b.fillRect(0, 0, w, h, ink);
  for (let x = 0; x < w; x += 14) {
    b.fillRect(x, 0, 13, board, x % 28 ? 0x482729 : 0x3f2426);
    b.fillRect(x + 1, 0, 1, board, timber);
    for (let i = 0; i < 4; i++) b.fillRect(x + 3 + (x + 3 * i) % 9, (x * 87 + i * 23) % 80, 1, 12, 0x351f25);
  }
  for (let x = 0; x <= w; x += seat) {
    if (x % (seat * 2)) {
      for (const d of [-1, 1]) for (let i = 0; i < 7; i++) b.line(x, 39 - i, x + d * 39, -i, i === 0 ? ink : i === 1 ? pine : timber);
      b.fillRect(x - 6, 2, 12, board, ink); b.fillRect(x - 4, 2, 8, board, timber);
      for (const y of [16, 42]) { b.fillRect(x - 5, y, 10, 4, ink); b.set(x - 3, y + 1, oak); b.set(x + 3, y + 1, oak); }
    } else windowOf(b, x);
  }
  b.fillRect(0, 0, w, 13, ink); b.fillRect(0, 0, w, 9, timber); b.fillRect(0, 7, w, 2, oak);
  for (let x = 0; x < w; x += 8) b.fillRect(x, x % 7, x % 19, 1, x % 3 ? oak : 0x3f2426);
  houses.forEach((house, i) => {
    const { cloth, trim } = livery(house), x = i * seat + seat / 2;
    b.fillRect(x - 18, 8, 36, 4, ink); b.fillRect(x - 17, 9, 34, 2, GOLD[1]);
    for (let j = -13; j <= 13; j++) {
      const len = 38 - Math.floor(Math.abs(j) * 0.75), tone = Math.abs(j) === 13 ? 1 : j < -10 || j > 8 ? 2 : j < 3 ? 1 : 0;
      b.fillRect(x + j, 9, 1, len + 2, ink);
      b.fillRect(x + j, 9, 1, len, Math.abs(j) > 11 ? trim[tone] : cloth[tone]);
      b.fillRect(x + j, 9 + len - 3, 1, 3, trim[tone]);
      if (Math.abs(j) <= 7) b.fillRect(x + j, 20 + Math.abs(j), 1, 15 - 2 * Math.abs(j), Math.abs(j) >= 5 ? trim[1] : cloth[1]);
    }
    b.set(x, 27, trim[3]);
  });
  return b;
}

const colours = { '#': ink, c: 0xa54925, b: 0xd77531, t: 0xf3ae44, y: 0xffdf83, g: 0x698536, a: 0xded3bd, r: 0xb9392d, d: 0x744332, m: 0x95838a };
const bread = [
  '...##########...',
  '..#yybyyybytt#..',
  '.#ytcbttcbttbt#.',
  '#ttctttctttcbtb#',
  '#bbbttttbbbbbbc#',
  '.#cbbbcbcccccc#.',
  '..############..',
];
const roast = [
  '....................aa.',
  '......#######.....#aaa#',
  '....##yyybtbt##..#aa.a#',
  '...#ytttbbbcttt##td#...',
  '..#tttbbcbctyytbtbc#...',
  '.#tbbbcbcc#ttbbccc#....',
  '.#bbcbbccc#bbcccc#.....',
  '..#cccddddd#ccdd#..g...',
  'ggg#####dd######.gggg..',
];
const apples = ['...#gg......', '...d........', '..rrr..#gg..', '.ryrrr.#....', '.rrrddrrr...', '..dddryrrr..', '...g.rrrdd..'];
const mug = [
  '.########...', '#aaaammmm#..', '#dbdcdcdd###', '#dbdcdcdd#a#', '#dbdcdcdd#m#',
  '#dbdcdcdd#m#', '#dbdcdcdd###', '#aaaammmm#..', '.########...',
];

/** The plates are oval because you have to be standing on a stool to see this much of supper. */
export function supperArt(houses: readonly HouseId[], candles = true): PixelBuffer {
  const b = new PixelBuffer(w, h);
  b.fillRect(0, board, w, h - board, ink);
  b.fillRect(0, board + 1, w, 19, pine); b.fillRect(0, board + 21, w, 6, oak);
  for (let x = 0; x < w; x += 5) b.fillRect(x, board + 1 + (x * 47) % 19, 3 + x % 15, 1, x % 7 ? oak : 0xd98241);
  b.fillRect(0, board + 19, w, 2, 0xf1a34c); b.fillRect(0, board + 28, w, 11, timber);
  houses.forEach((house, i) => {
    const x = i * seat + seat / 2, { cloth, trim } = livery(house);
    for (let j = -17; j <= 17; j++) {
      const tone = j < -13 || (j > 3 && j <= 10) ? 2 : j > 10 ? 0 : 1;
      b.fillRect(x + j, board + 16, 1, h, Math.abs(j) > 15 ? trim[tone] : cloth[tone]);
      b.fillRect(x + j, board + 16, 1, 3, cloth[3]);
      b.fillRect(x + j, board + 19, 1, 2, cloth[2]);
      b.fillRect(x + j, board + 24 + Math.floor(Math.abs(j) / 2), 1, 2, trim[tone]);
    }
    oval(b, x, 111, 18, 4, timber); oval(b, x, 109, 17, 4, ink); oval(b, x, 108, 16, 4, 0xa2827c);
    oval(b, x, 107, 16, 4, 0xf2cf9c); oval(b, x, 107, 13, 3, 0xab7152);
    const dish = [roast, apples, bread][i % 3]!;
    b.sprite(dish, colours, x - Math.floor(dish[0]!.length / 2), 109 - dish.length, i % 2 === 1);
    b.sprite(mug, colours, x + 14, 99, i % 2 === 1);
    if (!candles || i % 2) return;
    b.fillRect(x + 26, 83, 5, 27, ink); b.fillRect(x + 27, 83, 3, 13, 0xffdf9d);
    b.fillRect(x + 27, 96, 3, 11, GOLD[1]); b.fillRect(x + 27, 97, 1, 10, GOLD[3]);
    for (const y of [96, 107]) { b.fillRect(x + 24, y, 9, 3, ink); b.fillRect(x + 25, y, 7, 1, GOLD[3]); }
  });
  return b;
}

/** The next tour, read across the top, back through the middle and across again. */
export function tourParchment(): PixelBuffer {
  const b = new PixelBuffer(432, 156);
  b.fillRect(0, 0, b.w, b.h, 0xeed197);
  for (let x = 0; x < b.w; x++) for (let y = 0; y < b.h; y++) {
    const edge = Math.min(x, y, b.w - 1 - x, b.h - 1 - y), noise = (x * 7723 + y * 3347 + x * y * 107) % 97;
    if (edge < noise % 7 || noise < 2) b.set(x, y, 0xdfbb82);
    else if (noise < 9) b.set(x, y, 0xf5db9f);
  }
  for (let x = 0; x < b.w; x++) {
    const y = Math.round(65 + 30 * Math.sin(x / 54) + 4 * Math.sin(x / 6));
    b.fillRect(x, y - 4, 1, 10, 0xab9c73); b.fillRect(x, y - 3, 1, 8, 0xfbdf9e); b.fillRect(x, y - 2, 1, 6, 0x8eafa0);
    if (x % 5 < 2) b.set(x, y + x % 3, 0xf9e9b3);
  }
  for (let i = 0; i < 90; i++) {
    const x = i * 103 % b.w, y = (i * 97 + 23) % b.h;
    if (i % 4 === 0) {
      for (let j = -10; j <= 10; j++) b.fillRect(x + j, y - 10 + Math.abs(j), 1, 11 - Math.abs(j), j < 0 ? 0xddb676 : 0xc29664);
      b.line(x - 10, y, x, y - 10, 0xa16b47); b.line(x, y - 10, x + 10, y, 0xa16b47);
      for (let j = -4; j < 4; j++) b.fillRect(x + j, y - 9 + Math.abs(j), 1, 5 - Math.abs(j), 0xffecba);
    } else {
      b.fillRect(x - 1, y, 2, 3, 0x965f3f);
      for (let j = 0; j < 7; j++) b.fillRect(x - (j >> 1), y - 6 + j, (j >> 1) * 2 + 1, 1, j < 4 ? 0x95a25b : 0x79804c);
    }
  }
  for (let i = 0; i < 3; i++) for (let x = 72; x <= 360; x += 5) b.fillRect(x, 26 + 52 * i, 3, 2, 0x703928);
  for (let y = 26; y < 78; y += 5) for (let i = 0; i < 2; i++) b.fillRect(i === 0 ? 360 : 72, y + 52 * i, 2, 3, 0x703928);
  return b;
}

/** The host's colours above a keep. A gold roof for the Grand. */
export function keepOnTour(house: HouseId | null): PixelBuffer {
  const b = new PixelBuffer(26, 28);
  const { cloth, trim } = house ? livery(house) : { cloth: GOLD, trim: GOLD };
  b.fillRect(3, 12, 20, 14, timber); b.fillRect(4, 13, 18, 12, 0xab7953);
  b.fillRect(10, 17, 6, 8, timber); b.fillRect(11, 16, 4, 8, timber);
  for (const x of [1, 17]) {
    b.fillRect(x, 10, 8, 16, timber); b.fillRect(x + 1, 12, 6, 13, 0xdda66d); b.fillRect(x + 1, 12, 2, 13, 0xffe0a1);
    b.fillRect(x + 3, 14, 2, 4, timber);
    for (let j = 0; j < 5; j++) b.fillRect(x + 3 - j, 7 + j, j * 2 + 2, 1, j === 4 ? timber : cloth[2]);
  }
  b.fillRect(10, 1, 1, 12, timber);
  b.fillRect(11, 2, 10, 6, cloth[1]); b.fillRect(11, 2, 10, 4, cloth[2]); b.fillRect(13, 2, 2, 6, trim[3]);
  return b;
}
