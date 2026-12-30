// src/art/knights/village/trophies.ts — the seven silly trophies, the shelf they stand on in the village, and what there is instead once
// somebody has all seven. Each stands on the middle of its bottom edge, and fits one place on the shelf.
import { PixelBuffer } from '../../pixel';
import { Brush } from '../brush';
import { CREAM, GOLD, IRON, STEEL, WOOD, type Ramp } from '../palette';
import { trimmed } from './keepsakes';

export const TROPHY_ART = ['ladle', 'hedge', 'cowbell', 'pillow', 'receipt', 'moon', 'brick'] as const;
export type TrophyArt = (typeof TROPHY_ART)[number];

const INK = 0x2a1d2b, RED: Ramp = [0x6e2320, 0x9c332a, 0xc84a38, 0xe27258, 0xf5a98e], CLAY: Ramp = [0x7a2f1c, 0xa8452a, 0xcf6238, 0xe88654, 0xf8b98c];
const GLASS: Ramp = [0x6fa3b5, 0x9fcfdb, 0xc3e8ee, 0xdff6f8, 0xffffff], LEAF: Ramp = [0x1f5230, 0x2f7238, 0x48953f, 0x72b94d, 0xa9dc6c], SOUP: Ramp = [0x9c4a14, 0xcf6f1e, 0xf0942c, 0xffbd55, 0xffe39a];
const LINEN: Ramp = [0x6a6c9c, 0x9fa3cc, 0xd3d8f0, 0xf0f3ff, 0xffffff], PLUM: Ramp = [0x3f2050, 0x5e3275, 0x82499e, 0xa86cc2, 0xd3a4e4], MOON: Ramp = [0x9a7a2c, 0xd2ab45, 0xf6dc78, 0xfff0ac, 0xfffbe0];

export function trophyArt(id: TrophyArt): PixelBuffer {
  const b = new Brush(36, 36, 18, 31);
  switch (id) {
    case 'ladle':
      // On a stand of its own, and still dripping.
      b.poly(WOOD, (_x, y) => (y < -2 ? 3 : 2), -9, -3, 9, -3, 10, 0, -10, 0); b.stamp(); b.limb(WOOD, [6, -3], [6, -13], 1.2); b.stamp();
      b.limb(STEEL, [-3, -8], [6, -20], 1.4, 1.4, 0.15); b.limb(STEEL, [6, -20], [9, -21], 1.3); b.limb(STEEL, [9, -21], [9.5, -17], 1.2); b.stamp();
      b.poly(STEEL, (x) => (x < -7 ? 4 : x < -3 ? 3 : x < 0 ? 2 : 1), -11, -12, 1, -12, 0, -8, -3, -5, -7, -5, -10, -8); b.stamp();
      b.ball(SOUP, -5, -12, 5.6, 2.2, 0, 0.25); b.stamp(); b.dot(LEAF[2], -7, -13); b.dot(LEAF[3], -4, -12); b.stamp(null);
      b.line(SOUP[2], -9, -11, -9, -8); b.dot(SOUP[3], -9, -5); b.stamp(null); break;
    case 'hedge':
      b.poly(GLASS, (x, y) => (x + y < -20 ? 3 : 2), -8, -19, -5, -22, 5, -22, 8, -19, 8, -4, -8, -4); b.stamp();
      b.line(WOOD[1], 0, -5, 0, -11, -4, -15); b.line(WOOD[1], 1, -5, 1, -12, 4, -17); b.stamp(null);
      for (const [x, y, t] of [[-5, -16, 2], [-3, -14, 3], [4, -18, 2], [5, -16, 3], [2, -13, 2]] as const) { b.dot(LEAF[t], x, y); b.dot(LEAF[t], x + 1, y); b.dot(LEAF[t - 1]!, x, y + 1); }
      b.line(GLASS[4], -6, -18, -6, -9); b.dot(GLASS[4], -4, -19); b.stamp(null);
      b.poly(WOOD, (_x, y) => (y < -3 ? 3 : 2), -10, -5, 10, -5, 10, 0, -10, 0); b.stamp(); b.line(GOLD[3], -4, -3, 4, -3); b.line(GOLD[2], -4, -2, 4, -2); b.stamp(null); break;
    case 'cowbell':
      b.poly(RED, (x) => (x < 0 ? 3 : 2), -6, -22, 6, -22, 6, -14, 3, -14, 3, -19, -3, -19, -3, -14, -6, -14); b.stamp();
      b.ball(IRON, 1, -2, 2.4); b.stamp();
      b.poly(GOLD, (x) => (x < -4 ? 4 : x < 1 ? 3 : x < 5 ? 2 : 1), -5, -17, 5, -17, 10, -3, -10, -3); b.stamp();
      // Somebody has painted the champion on it.
      b.grid(['kk.....kk', 'kwwwwwkkk', '.wkwwkkw.', '.wkwwkkw.', '.wwwwwww.', '.ppppppp.', '.pkpppkp.', '..ppppp..'], { k: INK, w: CREAM[4], p: 0xf2a9a4 }, 0, -9); b.stamp(null); break;
    case 'pillow':
      b.poly(LINEN, (x, y) => (y < -10 ? 3 : x > 6 || y > -3 ? 1 : 2), -11, -15, -7, -15, 0, -16.5, 7, -15, 11, -15, 11, -11, 11.5, -8, 11, -4, 11, 0, 7, 0, 0, 1, -7, 0, -11, 0, -11, -4, -11.5, -8, -11, -11); b.stamp();
      for (const x of [-8, -4, 3, 7]) b.line(0x8b95dc, x, -14, x, -2);
      // Where the head goes, and what the head did.
      b.ball(LINEN, 0, -9, 5, 3.4, 0, -0.5); b.poly(GLASS, 1, 2, -7, 6, -7, 6, -3, 4, -2, 3, -4); b.dot(GLASS[4], 4, -6); b.stamp(null);
      for (const [x, y] of [[-11, -15], [10, -15], [-11, -1], [10, -1]] as const) b.poly(GOLD, 3, x, y, x + 2, y, x + 2, y + 2, x, y + 2); b.stamp();
      b.line(0xfff6c8, 5, -22, 8, -22, 5, -19, 8, -19); b.stamp(); break;
    case 'receipt':
      // Longer than it needs to be, and still going when it reaches the floor.
      b.poly(CREAM, (x) => (x < -5 ? 4 : x < 2 ? 3 : 2), -9, -21, -7, -23, -5, -21, -3, -23, -1, -21, 1, -23, 3, -21, 5, -23, 5, -4, -9, -4); b.stamp();
      b.ball(CREAM, -2, -3, 9, 3.2, 0, -0.1); b.stamp(); b.ball(CREAM, 7, -3, 3.2, 3.2, 0, -0.3); b.stamp(); b.dot(INK, 7, -3); b.dot(CREAM[0], 6, -4); b.dot(CREAM[0], 8, -2);
      for (const y of [-20, -18, -16]) { b.line(CREAM[0], -7, y, -1, y); b.line(CREAM[0], 2, y, 3, y); } b.line(INK, -7, -14, 3, -14); b.stamp(null);
      b.ball(RED, 0, -10, 4, 2.8, -18); b.stamp(); b.line(CREAM[4], -2, -10, 1, -11); b.stamp(null); break;
    case 'moon':
      b.poly(IRON, 2, -7, -3, 7, -3, 8, 0, -8, 0); b.stamp();
      for (let a = 50; a <= 310; a += 6) { const r = a * Math.PI / 180, thick = 1 + 3.2 * Math.sin((a - 50) / 260 * Math.PI); b.ball(MOON, 1 + Math.cos(r) * (9 - thick * 0.75), -13 + Math.sin(r) * (9 - thick * 0.75), thick, thick, 0, 0.35); }
      b.stamp();
      // It knows you are looking.
      b.line(INK, -6, -17, -4, -16); b.dot(INK, -4, -14); b.dot(INK, -4, -13); b.dot(CREAM[4], -5, -14); b.line(MOON[0], -4, -9, -2, -10); b.dot(MOON[0], -7, -11); b.stamp(null);
      b.line(STEEL[2], 9, -7, 8, -5, 6, -3); b.line(STEEL[4], 5, -7, 9, -6); b.stamp(); b.ball(GOLD, 8, -2.4, 2.6, 2.4); b.stamp(); b.dot(INK, 8, -2); b.stamp(null); break;
    case 'brick':
      // On velvet. She said it was the least it deserved, and also the most.
      b.poly(PLUM, (x, y) => (y < -5 ? 3 : x > 4 ? 1 : 2), -9, -7, 0, -6, 9, -7, 10, -3, 9, 0, 0, -1, -9, 0, -10, -3); b.stamp();
      for (const x of [-9.5, 9.5]) b.ball(GOLD, x, -1.5, 1.6); b.stamp();
      b.poly(CLAY, 3, -9, -14, -5, -18, 9, -18, 6, -14); b.poly(CLAY, 2, -9, -14, 6, -14, 6, -6, -9, -6); b.poly(CLAY, 1, 6, -14, 9, -18, 9, -10, 6, -6); b.stamp();
      b.poly(CLAY, 1, -4, -15, -2, -17, 4, -17, 2, -15); b.dot(CLAY[3], -7, -12); b.dot(CLAY[1], -3, -9); b.dot(CLAY[3], 1, -11); b.dot(CLAY[1], 4, -8); b.dot(CREAM[1], -8, -7); b.stamp(null); break;
  }
  return trimmed(b.out);
}

/** One place on the shelf, inside its boards, and how many there are. There are six. */
const PLACE = { w: 25, h: 25, across: 2, up: 3 } as const, BOARD = 2, FEET = 3;
export const SHELF_PLACES = PLACE.across * PLACE.up;
/** The shelf at home, with whatever you have on it, in the order given. The seventh has nowhere to go. */
export function trophyShelfArt(held: readonly TrophyArt[]): PixelBuffer {
  const w = PLACE.across * (PLACE.w + BOARD) + BOARD, h = PLACE.up * (PLACE.h + BOARD) + BOARD, b = new Brush(w + 8, h + FEET + 8, 4, 6);
  for (const x of [1, w - 5]) b.poly(WOOD, 1, x, h - 1, x + 4, h - 1, x + 4, h + FEET, x, h + FEET);
  b.stamp(); b.poly(WOOD, 0, 0, 0, w, 0, w, h, 0, h); b.stamp();
  // Boards behind, darker than what stands in front of them.
  for (let x = 5; x < w; x += 6) b.line(0x4d2f20, x, 1, x, h - 2);
  for (let c = 0; c <= PLACE.across; c++) b.poly(WOOD, c === 0 ? 3 : 2, c * (PLACE.w + BOARD), 0, c * (PLACE.w + BOARD) + BOARD, 0, c * (PLACE.w + BOARD) + BOARD, h, c * (PLACE.w + BOARD), h);
  for (let r = 0; r <= PLACE.up; r++) { const y = r * (PLACE.h + BOARD); b.poly(WOOD, 2, 0, y, w, y, w, y + BOARD, 0, y + BOARD); b.line(WOOD[4], 0, y, w - 1, y); }
  b.stamp(null); b.poly(WOOD, (_x, y) => (y < -2 ? 4 : 3), -2, -3, w + 2, -3, w + 2, 0, -2, 0); b.stamp();
  held.slice(0, SHELF_PLACES).forEach((id, i) => {
    const art = trophyArt(id), c = i % PLACE.across, r = Math.floor(i / PLACE.across);
    b.blit(art, 4 + BOARD + c * (PLACE.w + BOARD) + Math.floor((PLACE.w - art.w) / 2), 6 + (r + 1) * (PLACE.h + BOARD) - art.h);
  });
  return trimmed(b.out);
}

/** All seven, on top of each other, from the ground up: the flat ones first. */
const PILE: readonly TrophyArt[] = ['hedge', 'brick', 'cowbell', 'pillow', 'ladle', 'receipt', 'moon'];
/** How far each settles into the one below, so that it is a pile and not a queue. */
const SINKS: Readonly<Record<TrophyArt, number>> = { hedge: 0, brick: 1, cowbell: 1, pillow: 6, ladle: 7, receipt: 8, moon: 3 };
const PILE_TALL = 152;
/** Where the pile glitters: across, and up from the ground. */
const STARS = [[-26, 126], [25, 112], [-28, 82], [28, 66], [-25, 38], [24, 22]] as const;
/** All seven at once, on what is left of the shelf. `lean` is which way it is going, from -2 to 2. It hasn't fallen yet. `twinkle`, from 0 to 2, moves the stars about. */
export function trophyPileArt(lean = 0, twinkle = 0): PixelBuffer {
  const b = new Brush(80, PILE_TALL, 40, PILE_TALL - 2);
  b.poly(WOOD, (_x, y) => (y < -3 ? 3 : 2), -21, -4, 14, -6, 15, -3, -20, 0); b.poly(WOOD, 1, 4, -4, 23, -2, 22, 1, 3, -1); b.stamp(); b.poly(WOOD, 2, -13, -7, 17, -7, 17, -4, -13, -4); b.stamp();
  let y = -7;
  PILE.forEach((id, i) => {
    const art = trophyArt(id), x = Math.round((i % 2 ? 2 : -2) * (i ? 1 : 0) + lean * (i / 6) ** 1.6 * 5);
    b.blit(art, 40 + x - Math.floor(art.w / 2), PILE_TALL - 2 + y + SINKS[id] - art.h); y -= art.h - SINKS[id];
  });
  STARS.forEach(([x, up], i) => { const s = (i + twinkle) % 3; if (!s) return; b.dot(GOLD[4], x, -up); for (const d of s === 2 ? [1, 2] : [1]) for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]] as const) b.dot(d === 1 ? GOLD[4] : GOLD[3], x + dx, dy - up); });
  b.stamp();
  // Not trimmed: the foot of it stays put while the top doesn't.
  return b.out;
}
