// src/art/knights/road/pieces.ts — what the pictures of the road have in common: weather, a road, your wagon, and horses to pull it.
import { mix, noise2 } from '../../pixel';
import type { Brush } from '../brush';
import { CREAM, GOLD, LEATHER, WOOD, livery, type HouseId, type Livery, type Ramp } from '../palette';
import { dye } from '../../../labs/art/chibi/ink';
import { wheel } from '../quests/hillRoad';
import { flipped, type Stage } from '../quests/stage';
import type { Coat, Figure } from '../roster';
import { figureFrame, horseFrame, SIZES } from '../sprite';

export type Weather = 'fine' | 'wet' | 'mist' | 'dusk' | 'grim';
const GRASS: Readonly<Record<Weather, Ramp>> = {
  fine: [0x2f4a35, 0x4c7040, 0x74984a, 0xa3bf5d, 0xd9e08a], wet: [0x243b3a, 0x36564a, 0x4f7355, 0x74946a, 0xa9bd8e], mist: [0x3c4a4c, 0x566a62, 0x768a74, 0x9cad8c, 0xc9d2b4],
  dusk: [0x2c2f45, 0x47505a, 0x6a7258, 0x9a955e, 0xd8bf7c], grim: [0x33362f, 0x4d5341, 0x6d7150, 0x929066, 0xbdb588],
};
const SKY: Readonly<Record<Weather, readonly number[]>> = {
  fine: [0x4f9fd6, 0x86c8ea, 0xc7e8ea, 0xfff2cf], wet: [0x4a5674, 0x65718c, 0x858fa2, 0xa7aeb6], mist: [0x8b9bae, 0xa7b4be, 0xc3cbcc, 0xdcdfd8],
  dusk: [0x54508c, 0x9a6f9a, 0xe59a7c, 0xffcf8e], grim: [0x6a6f7c, 0x8c8c90, 0xb0a99e, 0xd4c8ac],
};
const FAR: Readonly<Record<Weather, readonly [number, number]>> = { fine: [0x86b8a4, 0x68a070], wet: [0x5f7180, 0x4d6666], mist: [0xb3bfc2, 0x98a8a6], dusk: [0x7d6a94, 0x64607c], grim: [0x8a8d88, 0x72786a] };

export const PATH = { top: 112, bottom: 156 } as const;
/** Sky, two lines of hills, grass, and the road from one side to the other. */
export function country(s: Stage, w: Weather, seed: number): void {
  const [far, near] = FAR[w], wet = w === 'wet';
  s.sky(SKY[w], 0, 96); s.hill(far, 60, 10, seed); s.hill(near, 80, 6, seed + 3); s.ground(GRASS[w], s.hill(0, 99, 2, seed + 5), 61 + seed);
  const [lit, edge, dirt, pit] = wet ? [0xa79a86, 0x8d806e, 0x786c5e, 0x5d5449] : w === 'dusk' ? [0xe8c890, 0xcfa878, 0xb08c6a, 0x8a6a58] : [0xecdcae, 0xe0cda0, 0xcbb487, 0xa48a64];
  for (let x = 0; x < 256; x++) {
    const wob = Math.sin(x / 17 + seed) * 2;
    for (let y = PATH.top; y < 160; y++) if (y > PATH.top + wob && y < PATH.bottom - wob) s.out.set(x, y, y < PATH.top + 2 + wob ? lit : y < PATH.top + 5 + wob ? edge : (x * 7 + y * 13) % 53 === 0 || (Math.abs(y - 132) < 2 && noise2(x >> 3, y, seed) > 0.45) ? pit : dirt);
  }
  if (wet) for (const [x, y, r] of [[40, 146, 22], [126, 124, 15], [206, 150, 26]] as const) { s.oval(0x8fa3b4, x, y, r, r * 0.18, 0.75); s.oval(0xc3d0da, x - 4, y - 1, r * 0.5, r * 0.07, 0.8); }
}
export function tree({ b }: Stage, x: number, y: number, bare = false, k = 1): void {
  b.limb(WOOD, [x, y], [x - 2, y - 44 * k], 5 * k, 3 * k);
  if (bare) for (const [dx, dy, r] of [[-22, -66, 1.4], [16, -72, 1.4], [-10, -80, 1.2], [24, -54, 1.2]] as const) b.limb(WOOD, [x - 2, y - 40 * k], [x + dx * k, y + dy * k], 3 * k, r);
  b.stamp(); if (bare) return;
  const leaf: Ramp = [0x24462f, 0x37653a, 0x568a46, 0x86b358, 0xc0dc80];
  for (const [dx, dy, r] of [[-14, -50, 15], [12, -52, 16], [0, -66, 17], [-2, -46, 14]] as const) b.ball(leaf, x + dx * k, y + dy * k, r * k, r * k * 0.86);
  b.stamp();
}

/** Your wagon, side on, going right. `turn` tips it back about the near wheel, and `short` is a wheel short at the back. */
export function wagon(s: Stage, x: number, y: number, c: Livery, { turn = 0, short = false, over = false, bare = false }: { turn?: number; short?: boolean; /** Upside down. */ over?: boolean; /** Nothing on it. */ bare?: boolean } = {}): void {
  const { b } = s; s.shadow(x, y, 48);
  b.at(x, y - (over ? 26 : 0), over ? 180 + turn : turn, () => {
    if (!bare) {
      // A cover in your colours, over hoops, with something poking out.
      const lid = (px: number): 1 | 2 | 3 => (Math.floor((px + 60) / 12) % 2 ? 3 : px < 0 ? 2 : 1);
      b.limb(WOOD, [28, -30], [48, -58], 1.3); b.limb(WOOD, [24, -30], [40, -62], 1.3); b.stamp();
      b.poly(c.cloth, lid, -38, -24, -37, -44, -30, -54, -14, -59, 6, -59, 22, -54, 29, -44, 30, -24); b.stamp();
      for (const hx of [-26, -4, 18]) b.line(c.trim[3], hx, -26, hx, -54); b.stamp(null);
    }
    b.poly(WOOD, (_x, py) => (Math.floor(py + 60) % 5 === 0 ? 0 : 2), -44, -26, 44, -26, 40, -11, -40, -11); b.limb(WOOD, [42, -15], [62, -11], 1.8); b.stamp();
    b.ball(GOLD, 0, -19, 4.2); b.stamp();
    for (const dx of short ? [26] : [-26, 26]) wheel(b, dx, -10);
    if (short) { b.limb(LEATHER, [-30, -10], [-22, -10], 2.4); b.stamp(); }
  });
}
/** Sheets of a horse, or a rider on one, put down facing either way. */
const put = (s: Stage, art: ReturnType<typeof horseFrame>, x: number, y: number, left: boolean): void => { const { w, x: ax, y: ay } = SIZES.mounted; s.b.stamp(); s.shadow(x, y, 28); s.out.blit(left ? flipped(art) : art, Math.round(x) - (left ? w - 1 - ax : ax), Math.round(y) - ay); };
export const horse = (s: Stage, x: number, y: number, coat: Coat, frame = 0, left = false): void => put(s, horseFrame(coat, 'idle', frame), x, y, left);
export const rider = (s: Stage, who: Figure, house: HouseId, x: number, y: number, frame = 0, left = false): void => put(s, figureFrame(who, { house, state: 'idle', frame, mode: 'mounted' }), x, y, left);

export function hut({ b }: Stage, x: number, y: number, roof: Ramp, k = 1, door = false): void {
  b.poly(CREAM, (px) => (px < x ? 3 : 1), x - 17 * k, y, x - 17 * k, y - 20 * k, x + 17 * k, y - 20 * k, x + 17 * k, y); b.stamp();
  for (const dx of [-15, 0, 15]) b.line(WOOD[1], x + dx * k, y, x + dx * k, y - 20 * k); b.stamp(null);
  b.poly(roof, (px, py) => (Math.floor(py + px * 0.2) % 4 === 0 ? 1 : px < x ? 3 : 2), x - 23 * k, y - 18 * k, x - 10 * k, y - 38 * k, x + 10 * k, y - 38 * k, x + 23 * k, y - 18 * k); b.stamp();
  b.poly(WOOD, 1, x - 5 * k, y, x - 5 * k, y - 13 * k, x + 5 * k, y - 13 * k, x + 5 * k, y); b.stamp();
  if (door) { for (const a of [-0.5, 0, 0.5]) b.limb(STRAW, [x + a * 6, y - 5 * k], [x + a * 14, y - 13 * k], 1.4, 1); b.stamp(); }
}
export const STRAW: Ramp = [0x8a6424, 0xb98a34, 0xe2b850, 0xf6dc84, 0xfff4c0];
const FUZZ: Ramp = [0x5d5463, 0x8d8391, 0xc3bac2, 0xeee8ea, 0xffffff];
/** A goat, with whatever it has picked up. */
export function goat(b: Brush, x: number, y: number, left: boolean, club = false): void {
  const d = left ? -1 : 1;
  for (const dx of [-7, -3, 5, 8]) b.limb(FUZZ, [x + dx * d, y - 8], [x + dx * d, y - 1], 1.6, 1.3); b.stamp();
  b.ball(FUZZ, x, y - 12, 11, 6.4); b.limb(FUZZ, [x + 8 * d, y - 14], [x + 13 * d, y - 22], 4, 3.4); b.stamp();
  b.ball(FUZZ, x + 16 * d, y - 24, 5.4, 4.2); b.limb(FUZZ, [x + 18 * d, y - 20], [x + 18 * d, y - 15], 1.6, 0.8); b.stamp();
  b.limb(GOLD, [x + 13 * d, y - 27], [x + 8 * d, y - 34], 1.8, 0.8); b.stamp(); b.dot(0x191629, x + 16 * d, y - 25); b.stamp(null);
  if (club) { b.limb(WOOD, [x + 20 * d, y - 22], [x + 33 * d, y - 33], 1.8, 4); b.stamp(); }
}
/** Somebody else's colours that can't be taken for yours. */
export const otherThan = (yours: HouseId, them: HouseId | undefined, spare: HouseId = 'rusty-hedge'): Livery => livery(them ?? (yours === spare ? 'shadow' : spare));
export const pale = (c: number): number => mix(c, 0xffffff, 0.4);
export { dye };
