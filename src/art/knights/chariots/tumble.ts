// src/art/knights/chariots/tumble.ts — a chariot coming to bits, seen side on: the cart going over its own nose, whoever was in it
// cartwheeling, the wheel that started it, and the haystack.
//
// Pictures only. Whoever calls these says where each one goes and when.
import { noise2, type PixelBuffer } from '../../pixel';
import { dressed } from '../arms';
import { dim, drawKnight, FRAMES, kit } from '../body';
import { Brush, type Vec } from '../brush';
import { CREAM, GOLD, IRON, LEATHER, STEEL, WOOD, type HouseId, type Ramp } from '../palette';
import { poseAt, type Pose } from '../pose';
import { figureOf, type Figure, type Someone } from '../roster';
import { CART_SIZE, cartArt, wheelArt, type CartLook } from './cart';

const STRAW: Ramp = [0x7a5620, 0xb8892f, 0xe0b94c, 0xf3d777, 0xfff0b0];
const STONE: Ramp = [0x4a4656, 0x77748a, 0xa9a8b8, 0xd3d4dc, 0xf7f7f4];
const TAU = Math.PI * 2;

// ── The one doing the cartwheels ────────────────────────────────────────────
export const TUMBLE_SIZE = { w: 132, h: 132, x: 66, y: 66 } as const;
/** Pictures in one whole turn. */
export const TUMBLE_STEPS = 24;
/** Arms flung out like the spokes of a wheel. The legs are drawn apart, because a surcoat hides most of a chibi's. */
const star = (wag: number): Pose => ({
  ...poseAt('idle', 0, false), held: 'none', lean: 0, nod: -6, near: [-13, -9 - wag], far: [15, -9 + wag],
  nearFoot: { x: -5, y: -9, toe: 0 }, farFoot: { x: 5, y: -9, toe: 0 }, sway: 2 * wag, blink: false, shout: true,
});
/** One long leg, from the hip to a boot. `point` is which way the toe goes, in degrees. */
function longLeg(b: Brush, hose: Ramp, hip: Vec, knee: Vec, foot: Vec, point: number, far: boolean): void {
  const cloth = far ? dim(hose) : hose, hide = far ? dim(LEATHER) : LEATHER;
  b.limb(cloth, hip, knee, 5, 4.4); b.limb(cloth, knee, foot, 4.4, 3.8); b.stamp();
  b.at(foot[0], foot[1], point, () => { b.limb(hide, [0, -4], [0, 1], 4.2, 4.4); b.limb(hide, [-0.5, 2], [6.5, 2.4], 3.7, 3); b.stamp(); b.line(hide[0], -4, 5, 8, 5); b.line(GOLD[2], -3, -4, 3, -4); b.stamp(null); });
}
const hoseOf = (who: Figure, house: HouseId): Ramp => kit(who, dressed(house, who.look.pattern)).hose;

/** Somebody mid-cartwheel, `step` of a turn clockwise. (x, y) is their belt, which they turn about. */
export function cartwheelFrame(who: Someone, house: HouseId, step: number): PixelBuffer {
  const { w, h, x, y } = TUMBLE_SIZE, b = new Brush(w, h, x, y), knight = figureOf(who), n = ((step % TUMBLE_STEPS) + TUMBLE_STEPS) % TUMBLE_STEPS, wag = n % 6 < 3 ? 1.5 : -1.5, hose = hoseOf(knight, house), { hip } = FRAMES[knight.look.build];
  b.at(0, 0, (n * 360) / TUMBLE_STEPS, () => b.at(0, -hip + 5, 0, () => {
    longLeg(b, hose, [5, hip + 2], [14, hip + 9 + wag], [21, hip + 19], -34, true); longLeg(b, hose, [-5, hip + 2], [-14, hip + 9 - wag], [-20, hip + 20], 30, false);
    drawKnight(b, knight, dressed(house, knight.look.pattern), star(wag));
  }));
  return b.out;
}

const KICKS: readonly (readonly [near: readonly [Vec, Vec], far: readonly [Vec, Vec]])[] = [
  [[[-10, -12], [-13, -28]], [[11, -13], [20, -24]]], [[[-12, -11], [-19, -25]], [[9, -14], [14, -30]]], [[[-13, -10], [-24, -20]], [[8, -14], [10, -30]]], [[[-11, -12], [-17, -26]], [[10, -13], [17, -27]]],
];
/** How many pictures of a kick there are. */
export const STUCK_FRAMES = KICKS.length;
/** Upside down in something soft: all there is to see is legs. (x, y) is where they go in. */
export function stuckFrame(who: Someone, house: HouseId, kick: number): PixelBuffer {
  const { w, h, x, y } = TUMBLE_SIZE, b = new Brush(w, h, x, y), knight = figureOf(who), hose = hoseOf(knight, house), { cloth, trim } = dressed(house, knight.look.pattern), [near, far] = KICKS[((kick % STUCK_FRAMES) + STUCK_FRAMES) % STUCK_FRAMES]!;
  longLeg(b, hose, [6, 2], ...far, 172, true); longLeg(b, hose, [-6, 2], ...near, 190, false);
  // The surcoat, which has fallen the wrong way.
  b.poly(cloth, (px) => (px < -5 ? 3 : px > 7 ? 1 : 2), -13, -5, -4, -7, 5, -7, 14, -4, 19, 12, -18, 12); b.stamp(); b.line(trim[3], -13, -4, -4, -6, 5, -6, 14, -3); b.stamp(null);
  return b.out;
}

/** The right way up again, with some of the haystack still on. (x, y) is the ground under them. Frames 0 to 3 are stars going round. */
export function dazedFrame(who: Someone, house: HouseId, frame: number): PixelBuffer {
  const { w, h, x } = TUMBLE_SIZE, b = new Brush(w, h, x, 112), knight = figureOf(who), f = ((frame % 4) + 4) % 4, tip = [-4, 0, 4, 0][f]!;
  const { head } = drawKnight(b, knight, dressed(house, knight.look.pattern), { ...poseAt('idle', 0, false), held: 'none', near: [-9, 5], far: [12, 5], lean: tip * 0.6, nod: tip, blink: true, shout: false });
  // Only the top half is ever out of the hay.
  b.out.data.fill(0, 94 * w * 4);
  b.at(head[0], head[1], tip, () => {
    // Most of it on one side, a stalk on each horn, and one in the beard that will still be there on Sunday.
    for (let i = 0; i < 34; i++) { const sx = -13 + noise2(i, 1, 41) * 21, sy = -9 - noise2(i, 2, 41) * 6 + Math.abs(sx + 4) * 0.25, long = 4 + noise2(i, 3, 41) * 6, way = (noise2(i, 4, 41) - 0.5) * 2.6; b.line(STRAW[i % 4 === 0 ? 1 : i % 4 === 1 ? 4 : 3], sx, sy, sx + Math.sin(way) * long, sy - Math.abs(Math.cos(way)) * long * 0.8); }
    b.stamp(STRAW[0]); b.line(STRAW[4], -19, -7, -9, -3); b.line(STRAW[3], 9, 9, 18, 4); b.line(STRAW[3], -3, 13, -11, 17); b.stamp(null);
  });
  for (let i = 0; i < 3; i++) { const a = (f / 4) * (TAU / 3) + (i * TAU) / 3; b.grid(['..w..', '.www.', 'wwwww', '.www.', '.w.w.'], { w: GOLD[3] }, head[0] + Math.cos(a) * 25, head[1] - 24 + Math.sin(a) * 6); b.stamp(); }
  return b.out;
}

// ── The cart ────────────────────────────────────────────────────────────────
export const OVER_SIZE = { w: 150, h: 150, x: 75, y: 75 } as const;
/** Pictures of a cart in one turn end over end. */
export const OVER_STEPS = 24;
/** A cart that has lost its near wheel, pitched `step` of a turn on to its nose. (x, y) is the middle of the body. */
export function cartOver(look: CartLook, q: number, step: number, spin = 0): PixelBuffer {
  const { w, h, x, y } = CART_SIZE, whole = new Brush(w, h, x, y), { back, front } = cartArt(look, q);
  for (const part of [wheelArt(look, q, 0, spin), back, front, wheelArt(look, q, 1, 0, true)]) whole.blit(part, 0, 0);
  const o = OVER_SIZE, b = new Brush(o.w, o.h, o.x, o.y);
  b.at(0, 0, (step * 360) / OVER_STEPS, () => b.picture(whole.out, x, y - 16, 1));
  return b.out;
}

// ── The wheel ───────────────────────────────────────────────────────────────
export const THROWN_SIZE = { w: 34, h: 34, x: 17, y: 17 } as const;
/** How far the rim is from the hub. */
export const THROWN_RADIUS = 11.5;
/** Pictures of the spokes going round before they look the same again. */
export const THROWN_TURNS = 6;
/**
 * A wheel with an iron tyre, on its own. `turn` is how far round it has rolled. `flat` runs from 0, standing up, to 1, lying down, and
 * `lean` is which way it is tipping, in degrees. (x, y) is the hub.
 */
export function thrownWheel(turn: number, flat = 0, lean = 0): PixelBuffer {
  const { w, h, x, y } = THROWN_SIZE, b = new Brush(w, h, x, y), r = THROWN_RADIUS, thin = 1 - 0.58 * flat, a0 = (turn / THROWN_TURNS) * (Math.PI / 3);
  b.at(0, 0, lean, () => {
    const p = (a: number, by: number, dy = 0): Vec => [Math.cos(a) * by, Math.sin(a) * by * thin + dy], ring = (ramp: Ramp, by: number, wide: number, dy = 0): void => { for (let i = 0; i < 20; i++) b.limb(ramp, p((i / 20) * TAU, by, dy), p(((i + 1) / 20) * TAU, by, dy), wide); };
    // The tyre's own thickness shows once it starts to lie down.
    ring(IRON, r, 1.6, 1 + 1.6 * flat); b.stamp(); ring(IRON, r, 1.5); ring(WOOD, r - 2.2, 1.3);
    for (let i = 0; i < 3; i++) { const a = a0 + (i / 3) * Math.PI; b.limb(WOOD, p(a, r - 2), p(a + Math.PI, r - 2), 1); }
    b.stamp(); b.ball(STEEL, 0, 0, 2.9, 2.9 * thin); b.stamp();
  });
  return b.out;
}

// ── What they hit ───────────────────────────────────────────────────────────
export const MILESTONE_SIZE = { w: 28, h: 34, x: 14, y: 26 } as const;
/** A milestone, whitewashed so that nobody could possibly miss it. Nobody does. */
export function milestoneArt(knocked = false): PixelBuffer {
  const { w, h, x, y } = MILESTONE_SIZE, b = new Brush(w, h, x, y);
  b.at(0, 0, knocked ? 13 : 0, () => {
    b.poly(STONE, (px) => (px < -3 ? 4 : px > 4 ? 1 : 3), -7, 1, -7, -13, -4, -17, 3, -17, 7, -13, 7, 1); b.stamp();
    for (const px of [-3, 0, 3]) b.line(STONE[0], px, -11, px, -6);
    if (knocked) b.line(STONE[0], 1, -17, 3, -14, 1, -12);
    b.stamp(null);
  });
  for (const [px, r] of [[-8, 2.4], [7, 2.8], [1, 2]] as const) b.ball([0x16402a, 0x23602f, 0x357f38, 0x55a046, 0x86c65f], px, 0, r, r * 0.7); b.stamp();
  return b.out;
}

export const HAY_SIZE = { w: 124, h: 80, x: 62, y: 68 } as const;
/**
 * A haystack. Whole until somebody arrives, and after that in two halves with room for them in between. The front half is only edged in
 * dark straw, so that the join looks like more hay.
 */
export function hayArt(part: 'whole' | 'back' | 'front'): PixelBuffer {
  const { w, h, x, y } = HAY_SIZE, b = new Brush(w, h, x, y), wide = part === 'whole' ? 1 : 1.12, seed = part === 'front' ? 72 : 71, front = part === 'front';
  if (!front) { b.ball(STRAW, -19 * wide, -14, 24, 18); b.ball(STRAW, 19 * wide, -14, 24, 18); b.ball(STRAW, 0, part === 'back' ? -20 : -27, 27, part === 'back' ? 21 : 27); }
  if (part !== 'back') { b.ball(STRAW, -22 * wide, -9, 22, 13); b.ball(STRAW, 22 * wide, -9, 22, 13); b.ball(STRAW, 0, -12, 26, 15); }
  b.poly(STRAW, 1, -40 * wide, -6, 40 * wide, -6, 37 * wide, 4, -37 * wide, 4); b.stamp(front ? STRAW[0] : undefined);
  const tall = front ? 24 : part === 'back' ? 38 : 50, top = (px: number): number => tall * Math.sqrt(Math.max(0, 1 - (px / (44 * wide)) ** 2));
  for (let i = 0; i < 170; i++) {
    const px = (noise2(i, 1, seed) - 0.5) * 78 * wide, py = 3 - noise2(i, 2, seed) * top(px), side = px < 0 ? 1 : -1;
    b.line(STRAW[i % 5 === 0 ? 4 : i % 3 === 0 ? 0 : i % 2 ? 1 : 3], px, py, px + 4 * side, py + 3);
  }
  // Stalks sticking out of the top edge, so that it is straw and not a pudding.
  for (let i = 0; i < 44; i++) { const px = (i / 43 - 0.5) * 80 * wide, from = 2 - top(px); b.line(STRAW[i % 3 === 0 ? 1 : i % 3 === 1 ? 4 : 3], px, from + 2, px + (px / 40) * 4 + (noise2(i, 3, seed) - 0.5) * 7, from - 2 - noise2(i, 4, seed) * 4); }
  b.stamp(null);
  return b.out;
}
export const STRAW_COLOURS: readonly number[] = STRAW.slice(1);
export const WOOD_COLOURS: readonly number[] = [WOOD[2], WOOD[3], WOOD[1], CREAM[2]];
