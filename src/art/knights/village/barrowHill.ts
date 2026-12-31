// src/art/knights/village/barrowHill.ts — the hill behind the keep with somebody else's front door in it, and a lantern over it for every
// floor anybody has walked out from. One more burns in the doorway while somebody is still down there. It stands on the middle of its bottom edge.
import { noise2, PixelBuffer } from '../../pixel';
import { Brush } from '../brush';
import { drawCat } from '../delve/wall';
import { drawShovel } from '../delve/shovel';
import { GOLD, IRON, WOOD, type Ramp } from '../palette';
import { LOOKS, type Season } from './seasons';

export const BARROW_LANTERNS = 6;
const W = 132, H = 84, X = 66, FOOT = 78, WIDE = 58, TALL = 52, DARK: Ramp = [0x0d0a18, 0x0d0a18, 0x191430, 0x191430, 0x191430], SLAB: Ramp = [0x4c4a57, 0x6e6c79, 0x918f9a, 0xb4b2b8, 0xd3d1d0], FLAME: Ramp = [0xd9702a, 0xf39a35, 0xffc45a, 0xffe79a, 0xfffbe0];
/** Where each of them hangs, from the left. They light from the middle out, so that one or two don't look like a mistake. */
const AT = [-41, -26, -9.5, 9.5, 26, 41] as const, FIRST = [2, 3, 1, 4, 0, 5] as const;
/** How high the hill is, so far from its middle. */
const top = (x: number): number => -TALL * Math.sqrt(Math.max(0, 1 - (Math.abs(x) / WIDE) ** 2.3));

/** `door` is the one in the doorway: burning, or low, which is the other half of a blink. */
export function barrowHillArt(lit: number, season: Season = 'summer', door?: 'burning' | 'low', cat = false, shovel = false): PixelBuffer {
  const b = new Brush(W, H, X, FOOT), { grass, rough } = LOOKS[season], TURF: Ramp = [rough.dark, grass.dark, grass.mid, grass.light, grass.hi], on = new Set<number>(FIRST.slice(0, Math.max(0, lit)));
  const edge: number[] = []; for (let x = -WIDE; x <= WIDE; x += 2) edge.push(x, top(x));
  // Lit from the top left, like everything else, and broken up so that it's grass and not a pudding.
  b.poly(TURF, (x, y) => { const up = y / -TALL, light = up * 1.15 - x / WIDE * 0.62 + (noise2(Math.floor(x), Math.floor(y / 2), 77) - 0.5) * 0.42; return light > 1.12 ? 4 : light > 0.72 ? 3 : light > 0.3 ? 2 : light > -0.12 ? 1 : 0; }, ...edge, WIDE - 4, 2, WIDE - 22, 5, 22 - WIDE, 5, 4 - WIDE, 2); b.stamp();
  for (let i = 0; i < 34; i++) { const x = Math.round((noise2(i, 1, 81) - 0.5) * 2 * (WIDE - 8)), y = Math.round(top(x) + 7 + noise2(i, 2, 81) * (-top(x) - 9)); if (Math.abs(x) < 21 && y > -38) continue; b.line(TURF[noise2(i, 3, 81) < 0.5 ? 4 : 1], x, y, x + 1, y - 2); }
  b.stamp(null);
  // The way in: two uprights, a lid, and a step worn down by nobody anybody knows.
  b.poly(DARK, (_x, y) => (y > -9 ? 2 : 0), -11, 1, -11, -27, 11, -27, 11, 1); b.stamp();
  for (const s of [-1, 1] as const) { b.poly(SLAB, (x, y) => ((Math.floor(y / 7) + Math.floor(x / 5)) % 3 === 0 ? 1 : s < 0 ? 3 : 2), s * 10, 2, s * 10, -27, s * 17, -28, s * 19, 2); b.stamp(); }
  b.poly(SLAB, (x, y) => (y < -31 ? 4 : x > 12 ? 1 : 2), -21, -26, -20, -33, 20, -34, 22, -27); b.stamp(); b.line(SLAB[1], -8, -30, -5, -29, -6, -27); b.line(SLAB[1], 9, -32, 11, -30); b.stamp(null);
  b.poly(SLAB, (_x, y) => (y < 3 ? 3 : 1), -15, 1, 15, 1, 18, 6, -18, 6); b.stamp();
  // Two eyes, a long way back. They are only being nosy.
  b.dot(0xf6dc78, -3, -14); b.dot(0xf6dc78, 1, -14); b.stamp(null);
  if (door) doorLantern(b, door === 'burning');
  if (season === 'snow') { b.line(0xffffff, -19, -34, 0, -34, 19, -35); b.stamp(null); }
  AT.forEach((x, i) => {
    const y = Math.round(top(x)) + 3, light = on.has(i);
    b.line(WOOD[1], x, y + 2, x, y - 11); b.line(WOOD[2], x + 1, y + 2, x + 1, y - 11); b.line(WOOD[2], x, y - 11, x + 5, y - 11); b.stamp();
    b.poly(light ? FLAME : IRON, light ? (_x, py) => (py > y - 6 ? 2 : 3) : 1, x + 3, y - 9, x + 8, y - 9, x + 8, y - 3, x + 3, y - 3); b.stamp(); b.line(light ? GOLD[1] : IRON[2], x + 3, y - 10, x + 7, y - 10); b.dot(light ? FLAME[4] : IRON[0], x + 5, y - 6); b.dot(light ? FLAME[4] : IRON[0], x + 5, y - 7); b.stamp(null);
  });
  if (cat) b.at(-34, -18, 0, () => drawCat(b, true));
  if (shovel) b.at(33, -16, 12, () => drawShovel(b));
  return b.out;
}

/** Stood on the step where nobody could miss it, coming up. */
function doorLantern(b: Brush, burning: boolean): void {
  if (burning) { b.poly([0x3a2020, 0x6b3a22, 0xa8602c, 0xd98a3a, 0xffc45a], (x, y) => (Math.hypot(x - 5, y + 5) < 6 ? 2 : Math.hypot(x - 5, y + 5) < 9 ? 1 : 0), -7, 1, -7, -10, -2, -16, 10, -16, 10, 1); b.stamp(null); }
  b.poly(burning ? FLAME : [IRON[0], 0x5e2f1c, 0x9c4a1e, 0xc8662a, 0xf39a35], (_x, y) => (y > -5 ? 2 : 3), 2, -9, 8, -9, 8, -1, 2, -1); b.stamp();
  b.line(burning ? GOLD[2] : IRON[2], 2, -10, 8, -10); b.line(IRON[2], 2, 0, 8, 0); b.line(IRON[2], 4, -12, 6, -12); b.dot(IRON[2], 3, -11); b.dot(IRON[2], 7, -11);
  if (burning) for (const y of [-6, -5, -4]) { b.dot(FLAME[4], 5, y); b.dot(FLAME[4], 4, y + 1); }
  b.stamp(null);
}
