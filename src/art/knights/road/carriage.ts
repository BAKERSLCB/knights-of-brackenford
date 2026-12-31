// The wheelwright's sample book. The ordinary wagon is painted by exactly the same hand.
import type { PixelBuffer } from '../../pixel';
import type { Badge } from '../arms';
import { Brush } from '../brush';
import { CREAM, GOLD, IRON, LEATHER, livery, WOOD, type HouseId, type Livery } from '../palette';
import { horseFrame, SIZES } from '../sprite';
import { cargoArt, type LoadItem } from './cargo';
import { departureArt, meadow, paintWagon, WAGON_SIZE } from './wagon';

export type Coach = 'borrowed' | 'household' | 'tournament' | 'noble' | 'royal';
const { w, h } = WAGON_SIZE;
const frame = (): Brush => new Brush(w, h, 0, 0);

function rails(b: Brush): void {
  for (const x of [48, 68, 121, 141]) {
    b.limb(WOOD, [x, 34], [x, 54], 1.7); b.stamp();
    b.line(CREAM[1], x - 2, 40, x + 2, 42); b.stamp(null);
  }
  for (const y of [38, 47]) { b.limb(WOOD, [45, y], [144, y + 1], 2); b.stamp(); }
  for (const x of [48, 68, 121, 141]) { b.ball(IRON, x, 38, 1.2); b.stamp(null); }
}

/** Trunk on the roof rack, iron hoops and four bright studs at each rim. */
function roadTrim(b: Brush, { trim }: Livery): void {
  b.poly(LEATHER, (_x, y) => y < 12 ? 3 : 1, 59, 16, 59, 10, 63, 7, 79, 7, 83, 10, 83, 16); b.stamp();
  for (const x of [62, 78]) { b.limb(IRON, [x, 8], [x, 16], 1.4); b.stamp(); }
  b.line(GOLD[2], 69, 11, 72, 11, 72, 13, 69, 13, 69, 11); b.stamp();
  for (const x of [66, 124]) {
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      b.ball(GOLD, x + Math.cos(a) * 11, 67 + Math.sin(a) * 11, 1.4);
    }
    b.stamp(null);
  }
  for (const x of [62, 80, 98, 116]) {
    b.poly(trim, 2, x, 22, x + 5, 26, x, 30, x - 4, 26);
    b.line(trim[4], x - 2, 26, x, 24); b.stamp(null);
  }
}

/** A roof fit for its own coronation. */
function gilt(b: Brush, { cloth, trim }: Livery): void {
  for (const x of [66, 124]) {
    for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) {
      const d = Math.round(Math.hypot(i, j));
      if (d === 10 || d === 12) b.out.set(x + i, 67 + j, GOLD[(i + j < 0 ? 2 : 0) + (d === 10 ? 2 : 1)]!);
    }
    b.ball(GOLD, x, 67, 4); b.stamp(); b.ball(cloth, x, 67, 1.8); b.stamp(null);
  }
  b.poly(cloth, (_x, y) => y < 19 ? 2 : 1, 51, 31, 59, 19, 67, 15, 118, 15, 128, 21, 135, 32, 124, 30);
  b.line(GOLD[3], 50, 30, 60, 19, 67, 15, 118, 15, 129, 22, 136, 32);
  b.line(GOLD[4], 61, 21, 122, 21, 127, 26); b.stamp();
  for (const x of [58, 76, 94, 112]) {
    b.poly(trim, 2, x - 8, 29, x + 10, 29, x + 7, 35, x + 1, 39, x - 5, 35);
    b.line(GOLD[2], x - 7, 32, x + 1, 39, x + 8, 32); b.stamp();
    b.line(cloth[0], x - 4, 30, x + 1, 34, x + 6, 30); b.ball(GOLD, x + 1, 38, 1.5); b.stamp(null);
  }
  b.poly(GOLD, (_x, y) => y < 9 ? 3 : 2, 81, 5, 89, 10, 94, 3, 100, 10, 108, 5, 105, 16, 84, 16);
  b.line(GOLD[4], 85, 14, 104, 14); b.stamp();
  for (const x of [81, 94, 108]) { b.ball(GOLD, x, x === 94 ? 3 : 5, 1.6); b.stamp(); }
  b.poly(cloth, 3, 91, 11, 94, 8, 97, 11, 94, 14); b.stamp(null);
  for (const x of [51, 121]) { b.limb(GOLD, [x, 31], [x, 40], 1.4); b.ball(GOLD, x, 31, 2.2); b.stamp(); }
}

/** A second wagon for the stores. A pennant for absolutely no good reason. */
function train(b: Brush, cargo: readonly LoadItem[], { cloth, trim }: Livery): void {
  b.out.fillRect(4, 76, 101, 4, 0x8d523b);
  b.limb(WOOD, [59, 63], [98, 66], 1.5); b.stamp();
  if (cargo.includes('horse')) {
    const { x, y } = SIZES.mounted;
    b.at(198, 70, 0, () => b.picture(horseFrame('grey', 'idle', 1), x, y, .78));
  }
  b.limb(WOOD, [11, 10], [11, 59], 1); b.ball(GOLD, 11, 9, 2.5); b.stamp();
  b.poly(cloth, (_x, y) => y < 17 ? 3 : 2, 13, 11, 34, 8, 57, 11, 73, 8, 89, 11, 75, 17, 89, 24, 69, 21, 51, 26, 32, 20, 13, 25);
  b.line(trim[3], 14, 13, 34, 10, 57, 13, 73, 10, 82, 12);
  b.line(trim[3], 14, 22, 32, 18, 51, 24, 69, 19, 81, 21); b.stamp();
  for (const [x, y] of [[22, 16], [41, 16], [60, 17]]) {
    b.poly(GOLD, 3, x - 3, y, x, y - 3, x + 3, y, x, y + 3); b.stamp(null);
  }
  for (const [item, x] of [['bows', 12], ['feast', 28], ['goods', 44]] as const) if (cargo.includes(item)) b.blit(cargoArt(item), x, 42);
  b.poly(WOOD, (_x, y) => y < 62 ? 3 : 1, 4, 55, 66, 55, 62, 67, 7, 67); b.stamp();
  b.line(GOLD[3], 7, 56, 64, 56); b.line(LEATHER[0], 7, 61, 63, 61); b.stamp(null);
  for (const x of [18, 51]) {
    b.ball(IRON, x, 70, 8); b.stamp();
    b.ball(GOLD, x, 70, 6); b.ball(cloth, x, 70, 4); b.ball(GOLD, x, 70, 2); b.stamp(null);
  }
}

export function coachArt(style: Coach, house: HouseId, cargo: readonly LoadItem[], badge: Badge): PixelBuffer {
  if (style === 'household') return departureArt(house, cargo, badge);
  const scene = frame(), cart = frame(), colours = livery(house);
  meadow(scene.out);
  if (style === 'borrowed') rails(cart);
  const aboard = style === 'royal' ? cargo.filter((id) => !['horse', 'bows', 'feast', 'goods'].includes(id)) : cargo;
  paintWagon(cart, house, aboard, badge, style !== 'borrowed');
  if (style === 'tournament') roadTrim(cart, colours);
  if (style === 'noble' || style === 'royal') gilt(cart, colours);
  if (style === 'royal') {
    train(scene, cargo, colours);
    scene.at(w, 81, 0, () => scene.picture(cart.out, w, 81, .82));
  } else if (style === 'borrowed') {
    scene.at(w / 2, 77, 0, () => scene.picture(cart.out, w / 2, 81, .8));
  } else scene.blit(cart.out, 0, 0);
  return scene.out;
}
