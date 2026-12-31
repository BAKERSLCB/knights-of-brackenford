// The wagon before setting off. Like the one on the road, but close enough to see
// the house badge, every piece of kit and the passenger nobody invited.
import { noise2, PixelBuffer } from '../../pixel';
import { badgeArt, type Arms } from '../arms';
import { Brush } from '../brush';
import { CREAM, GOLD, IRON, LEATHER, livery, STEEL, WOOD, type HouseId, type Livery } from '../palette';
import { horseFrame, SIZES } from '../sprite';
import { cargoArt, type LoadItem } from './cargo';

export const WAGON_SIZE = { w: 232, h: 88 } as const;
const { w: W, h: H } = WAGON_SIZE, INK = 0x1c1927;

export function meadow(out: PixelBuffer): void {
  // First light over the fields.
  const band = (y: number, colour: number) => out.fillRect(0, y, W, H - y, colour);
  band(0, 0x688bb8); band(7, 0x81a4c9); band(13, 0xa6bfd1); band(19, 0xd1ceca);
  band(24, 0xf6d6af); band(30, 0xffdd9b); band(38, 0xffeeaf);
  for (let y = -9; y <= 9; y++) {
    const r = Math.round(Math.sqrt(88 - y * y));
    out.fillRect(151 - r, 25 + y, 2 * r + 1, 1, 0xfff9cf);
  }
  for (const [x, y, n] of [[0, 10, 29], [17, 12, 22], [4, 15, 11], [134, 29, 14], [157, 26, 10], [160, 7, 20], [171, 5, 16], [212, 19, 24]]) {
    out.fillRect(x, y, n, 1, 0xffecd2); out.fillRect(x + 3, y - 1, n - 5, 1, 0xf3dcc3);
  }
  for (const [x, y] of [[38, 6], [46, 11], [53, 7]]) {
    out.line(x - 2, y, x, y + 1, 0x555979); out.line(x, y + 1, x + 2, y, 0x555979);
  }
  for (let x = 0; x < W; x++) {
    const top = 32 + Math.sin(x / 20) * 5 + Math.cos(x / 9) * 2;
    out.fillRect(x, top, 1, 28, 0x9792ab); out.fillRect(x, 42 + Math.cos(x / 18) * 6, 1, 22, 0x737f96);
  }
  // The old keep on the ridge.
  for (const [x, y, w] of [[11, 24, 7], [17, 28, 17], [21, 17, 8], [29, 24, 6], [35, 29, 4]]) {
    out.fillRect(x, y, w, 26, 0x68688a); out.fillRect(x + w - 3, y, 3, 26, 0xb69490);
    for (let dx = 0; dx < w; dx += 3) out.fillRect(x + dx, y - 2, 2, 2, 0x68688a);
    out.fillRect(x + 1, y + 3, 1, 3, 0xffdfad);
  }
  out.fillRect(24, 9, 1, 8, 0x525170); out.fillRect(18, 9, 6, 2, 0xa04754); out.fillRect(20, 11, 4, 1, 0x7c4258);
  for (let x = 0; x < W; x++) {
    const top = 46 + Math.sin((x - 60) / 30) * 6 + Math.sin(x / 13) * 2;
    out.fillRect(x, top, 1, 24, 0x436778); out.fillRect(x, 53 + Math.sin(x / 15) * 3, 1, 14, 0x819450);
  }
  // Two ranks of firs, receding into the morning mist.
  for (const [x, y, h] of [[11, 52, 17], [44, 53, 19], [153, 55, 19], [166, 52, 13], [218, 55, 31], [1, 61, 44], [8, 62, 23], [231, 64, 54]]) {
    for (let i = 0; i < h; i++) {
      const r = Math.floor(i * 0.16 + (i % 7) * 0.4);
      out.fillRect(x - r, y - h + i, r + 1, 1, h > 21 ? 0x283f4e : 0x465f70);
      out.fillRect(x, y - h + i, r + 1, 1, h > 21 ? 0x436355 : 0x63766f);
    }
  }
  band(60, 0xb2b85e); band(64, 0x747944); band(67, 0xb78355); band(69, 0xe2ae70); band(75, 0xcf955f);
  band(81, 0xa56f4b); band(83, 0x788045); band(86, 0x424e39);
  for (let x = 0; x < W; x++) {
    const n = Math.floor(noise2(x, 75, 19) * 19);
    out.fillRect(x, 66 - n % 5, 1, n % 5, n > 9 ? 0x555f36 : 0xf2c763);
    if (n % 3 === 1) out.fillRect(x, 68 + n % 13, 2 + n % 4, 1, n > 6 ? 0xf2c980 : 0x9e624a);
    if (n % 3 === 2) out.fillRect(x, 85 - n % 5, 1, 4, n > 9 ? 0x394b3b : 0xb2aa49);
    if (n === 8) out.set(x, 80, 0xffdb78);
  }
}

/** Eight spokes, an iron tyre, the near side in the light and a brass pin through the axle. */
function wheel(b: Brush, x: number): void {
  const y = 67, { out } = b;
  for (let a = 0; a < 4; a++) {
    const dx = Math.round(10 * Math.cos(a * Math.PI / 4)), dy = Math.round(10 * Math.sin(a * Math.PI / 4));
    b.limb(WOOD, [x - dx, y - dy], [x + dx, y + dy], 1);
  }
  b.stamp();
  for (let j = -13; j <= 13; j++) for (let i = -13; i <= 13; i++) {
    const d = Math.round(Math.hypot(i, j)), light = i + j < 0;
    if (d >= 9 && d <= 13) out.set(x + i, y + j, d === 9 || d === 13 ? INK : d === 12 ? IRON[light ? 3 : 1] : WOOD[light ? 4 : 2]);
  }
  b.ball(GOLD, x, y, 3.6); b.stamp(); b.ball(IRON, x, y, 1.6); b.stamp(null);
}

function canopy(b: Brush, { cloth, trim }: Livery): void {
  // The rounded front is darker. Folded canvas scallops hang between the hoops.
  b.poly(LEATHER, 1, 56, 52, 57, 34, 68, 25, 126, 25, 134, 35, 134, 52); b.stamp();
  b.poly(cloth, (_x, y) => y < 23 ? 3 : y < 28 ? 2 : y < 31 ? 1 : 0, 50, 34, 53, 26, 59, 20, 68, 17, 119, 17, 128, 21, 135, 28, 137, 36, 128, 37, 124, 34, 50, 34);
  b.line(trim[3], 52, 31, 123, 31, 129, 34, 136, 33); b.line(cloth[4], 63, 19, 116, 19); b.stamp();
  for (const x of [52, 70, 88, 106]) {
    b.poly(CREAM, (_x, y) => y < 36 ? 3 : 2, x, 33, x + 17, 33, x + 15, 38, x + 9, 40, x + 3, 38);
    b.line(trim[2], x + 2, 36, x + 8, 38, x + 14, 36); b.stamp();
    b.line(LEATHER[0], x, 33, x + 2, 25, x + 6, 20, x + 10, 17);
    b.line(trim[3], x + 1, 32, x + 3, 25, x + 7, 20, x + 11, 17); b.stamp(null);
  }
  for (const x of [53, 122, 133]) {
    b.limb(WOOD, [x, 35], [x, 54], 1.4); b.stamp(); b.dot(trim[4], x, 36); b.stamp(null);
  }
  b.grid(['...r.r.', '...rrr.', 'w..wwk.', 'awwwwwo', 'awwwwr.', '.aaww..', '..o.o..'], { r: 0xd63e36, k: INK, w: CREAM[4], a: CREAM[1], o: GOLD[2] }, 89, 13); b.stamp();
}

function planks(b: Brush, { cloth, trim }: Livery): void {
  b.poly(WOOD, (_x, y) => y < 56 ? 3 : y < 60 ? 2 : 1, 44, 52, 145, 52, 141, 65, 48, 65); b.stamp();
  for (const y of [52, 57, 62]) {
    b.line(WOOD[0], 46, y, 142, y); b.line(WOOD[4], 46, y + 1, 142, y + 1);
  }
  b.stamp(null);
  for (const x of [50, 80, 108, 139]) {
    b.limb(IRON, [x, 52], [x, 64], 1.7); b.stamp();
    for (const y of [54, 61]) b.dot(trim[3], x - 1, y);
    b.stamp(null);
  }
  b.line(cloth[2], 80, 64, 110, 64); b.line(trim[2], 82, 65, 110, 65); b.stamp();
}

/** The horse in the shafts is always there. The spare follows at the back. */
export function paintWagon(b: Brush, house: HouseId, cargo: readonly LoadItem[], badge: Arms['badge'], covered: boolean): void {
  const { out } = b, c = livery(house), { x, y } = SIZES.mounted;
  out.fillRect(50, 75, 145, 4, 0x996045);
  out.fillRect(57, 77, 105, 3, 0x633e36);
  if (cargo.includes('horse')) {
    out.fillRect(8, 74, 42, 3, 0x854c3a);
    b.at(26, 75, 0, () => b.picture(horseFrame('grey', 'idle', 1), x, y, 0.72));
  }
  b.blit(horseFrame('bay', 'idle', 0, covered ? house : undefined), 183 - x, 78 - y);
  b.limb(WOOD, [135, 60], [185, 52], 1.5); b.stamp();
  b.line(LEATHER[0], 138, 45, 171, 47, 211, 39); b.line(LEATHER[3], 138, 44, 171, 46, 211, 38); b.stamp(null);
  if (covered) lantern(b, c);
  if (cargo.includes('joust')) {
    b.limb(WOOD, [65, 46], [16, 12], 1.7, 1.2); b.stamp();
    b.poly(STEEL, 3, 20, 12, 10, 6, 16, 15); b.stamp();
    for (let n = 0; n < 10; n++) {
      const ax = 19 + 4 * n, ay = 14 + n * 2.75;
      b.limb(n % 2 ? CREAM : c.cloth, [ax, ay], [ax + 3, ay + 2], 1.6); b.stamp(null);
    }
  }
  if (covered) canopy(b, c);
  paintCargo(b, house, cargo, badge, c);
}

// A pennant on a brass pole, and a lantern hanging by the driver's seat.
function lantern(b: Brush, c: Livery): void {
  b.limb(WOOD, [127, 5], [127, 37], 1); b.ball(GOLD, 127, 5, 2); b.stamp();
  b.poly(c.cloth, 2, 126, 6, 126, 15, 112, 13, 103, 15, 109, 10, 103, 6, 115, 7);
  b.line(c.trim[3], 108, 7, 115, 9, 124, 8); b.stamp();
  b.line(IRON[1], 132, 33, 141, 33, 141, 38); b.stamp();
  b.poly(GOLD, (_x, py) => py < 40 ? 1 : 3, 138, 40, 141, 37, 145, 40, 144, 46, 138, 46);
  b.line(GOLD[4], 140, 40, 140, 44); b.line(LEATHER[0], 138, 45, 144, 45); b.stamp();
}

function paintCargo(b: Brush, house: HouseId, cargo: readonly LoadItem[], badge: Arms['badge'], c: Livery): void {
  for (const [id, left, top] of [['feast', 51, 38], ['healer', 68, 38], ['armour', cargo.includes('bows') || cargo.includes('feast') ? 86 : 51, 37], ['smith', 103, 38], ['goods', 121, 38]] as const) {
    if (cargo.includes(id)) b.blit(cargoArt(id), left, top);
  }
  planks(b, c);
  if (cargo.includes('chariot')) {
    b.limb(IRON, [43, 50], [38, 66], 1.7); b.stamp(); b.blit(cargoArt('chariot'), 33, 51);
  }
  wheel(b, 66); wheel(b, 124);
  if (cargo.includes('joust')) {
    b.poly(c.trim, 2, 83, 46, 106, 46, 106, 60, 101, 66, 94, 70, 87, 66, 83, 60); b.stamp();
    b.poly(c.cloth, (px) => px < 94 ? 3 : 2, 85, 48, 104, 48, 104, 59, 100, 64, 94, 68, 89, 64, 85, 59); b.stamp(null);
    b.blit(badgeArt(house, badge), 83, 46);
  }
  if (cargo.includes('bows')) b.blit(cargoArt('bows'), cargo.includes('feast') ? 40 : 50, 39);
}

/** Extra road to either side of the departure picture. A shallow view can show more
 * countryside instead of losing the flag or the wheels. Leave the keep and sun in the centre. */
export function roadside(centre: PixelBuffer): PixelBuffer {
  const verge = 64, field = new PixelBuffer(W, H), wide = new PixelBuffer(W + 2 * verge, H);
  meadow(field);
  // The firs at the right edge have no houses or people to repeat.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < verge; x++) {
      const { color } = field.get(W - 1 - x, y);
      wide.set(verge - 1 - x, y, color);
      wide.set(verge + W + x, y, color);
    }
  }
  wide.blit(centre, verge, 0);
  return wide;
}

export function departureArt(house: HouseId, cargo: readonly LoadItem[], badge: Arms['badge']): PixelBuffer {
  const b = new Brush(W, H, 0, 0);
  meadow(b.out);
  paintWagon(b, house, cargo, badge, true);
  return b.out;
}
