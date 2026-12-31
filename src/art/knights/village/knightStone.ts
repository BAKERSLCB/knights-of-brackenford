// src/art/knights/village/knightStone.ts — the stone beside Barrow Hill, for everybody who didn't come back up out of it. There is only ever one,
// tied round with a strip of the house's own cloth. It stands on the middle of its bottom edge.
import { noise2, type PixelBuffer } from '../../pixel';
import { Brush } from '../brush';
import { CREAM, livery, type HouseId, type Ramp } from '../palette';
import { LOOKS, type Season } from './seasons';

const STONE: Ramp = [0x4c4a57, 0x6e6c79, 0x918f9a, 0xb4b2b8, 0xd3d1d0];

export function knightStoneArt(house: HouseId, season: Season = 'summer'): PixelBuffer {
  const b = new Brush(36, 48, 18, 44), { cloth, trim } = livery(house), { grass, rough } = LOOKS[season], TURF: Ramp = [rough.dark, grass.dark, grass.mid, grass.light, grass.hi];
  b.poly(TURF, (_x, y) => (y < 0 ? 3 : 1), -16, 1, -11, -2, 11, -2, 16, 1, 10, 3, -10, 3); b.stamp();
  // Somebody chose it, and stood it up straight. Lit from the top left, like everything else.
  b.poly(STONE, (x, y) => { const light = 0.55 - x / 20 - (y + 18) / 60 + (noise2(Math.floor(x / 2), Math.floor(y / 2), 91) - 0.5) * 0.5; return light > 0.95 ? 4 : light > 0.52 ? 3 : light > 0.12 ? 2 : 1; }, -12, 1, -12, -23, -10, -30, -5, -34, 1, -35, 7, -33, 11, -28, 12, -21, 12, 1); b.stamp();
  // Names, too small to read from here.
  for (const [y, from, to] of [[-28, -5, 4], [-25, -7, 6], [-22, -6, 3]] as const) { b.line(STONE[1], from, y, to, y); b.line(STONE[4], from, y + 1, to, y + 1); } b.stamp(null);
  b.poly(cloth, (x) => (x < -6 ? 3 : x > 7 ? 1 : 2), -12.5, -15, 12, -15, 12, -9, -12.5, -9); b.stamp(); b.line(trim[2], -12, -10, 11, -10); b.stamp(null);
  b.poly(cloth, 3, 4, -11, 7, -11, 6, -2, 2, -3); b.stamp(); b.poly(cloth, 1, 7, -11, 9.5, -11, 11, -3, 7.5, -2); b.stamp(); b.ball(cloth, 6.5, -12, 2.8, 2.4, 0, 0.2); b.stamp();
  if (season === 'snow') { b.poly(CREAM, 4, -10.5, -29, -5, -34.5, 1, -35.5, 7, -33.5, 10.5, -28, 6, -31, 0, -32.5, -6, -31); b.stamp(null); }
  return b.out;
}
