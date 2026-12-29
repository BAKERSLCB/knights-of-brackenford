// src/art/knights/chariots/cart.ts — a racing cart seen from any side, in the village's 2:1 view: the body in two halves, so that a crew
// can stand between them, and its wheels apart, so that one can come off.
//
// Everything is laid out on the ground first: `f` forward, `n` to the cart's right hand side as it comes toward us, `z` up. `turned`
// then says which way it is pointing. What was bought shows: the kind in its shape, what is bolted on, and a better one in its edging.
import type { CartKind, PartKind } from '../../../knights/armoury/content';
import { PixelBuffer } from '../../pixel';
import { dressed, type Badge, type Pattern } from '../arms';
import { Brush, type Tone, type Vec } from '../brush';
import { drawEmblem, trimmed } from '../gear';
import { GOLD, IRON, LEATHER, STEEL, WOOD, type HouseId, type Livery, type Ramp } from '../palette';

export const CART_SIZE = { w: 116, h: 100, x: 58, y: 68 } as const;
/** How many ways round a cart is drawn. */
export const FACINGS = 32;
/** Pictures in one turn of a wheel, before it looks the same again. */
export const SPINS = 4;
const TAU = Math.PI * 2, GX = 0.8, GY = 0.4;
/** The nearest of the drawn ways round to an angle on the ground. */
export const facing = (th: number): number => ((Math.round((th / TAU) * FACINGS) % FACINGS) + FACINGS) % FACINGS;

type Step = 0 | 1 | 2;
export interface CartLook {
  house: HouseId; pattern?: Pattern; badge: Badge;
  cart: { kind: CartKind; step?: Step };
  part: { kind: PartKind; step?: Step } | null;
}
export const cartKey = ({ house, pattern, badge, cart, part }: CartLook): string => `${house}.${pattern ?? ''}.${badge}.${cart.kind}${cart.step ?? 0}.${part ? part.kind + (part.step ?? 0) : ''}`;

/** The wall's height, how far out the wheels stand, and how big they are. */
const SHAPE: Readonly<Record<CartKind, { tall: number; wheel: number; long: number; wide: number }>> = {
  light: { tall: 20, wheel: 9, long: 12, wide: 10 }, racer: { tall: 26, wheel: 10, long: 15, wide: 11.5 }, war: { tall: 31, wheel: 10.5, long: 17, wide: 13 },
};
const AXLE = -2;
const track = (l: CartLook): number => SHAPE[l.cart.kind].wide + 2.5 + (l.part?.kind === 'axle' ? 6 : 0);

interface View { pr(f: number, n: number, z: number): Vec; deep(f: number, n: number): number; lit(f: number, n: number): Tone }
const turned = (q: number): View => {
  const th = (q / FACINGS) * TAU, c = Math.cos(th), s = Math.sin(th);
  return {
    pr: (f, n, z) => { const u = f * c - n * s, v = f * s + n * c; return [(u - v) * GX, (u + v) * GY - z]; },
    deep: (f, n) => f * (c + s) + n * (c - s),
    // The light is from the left.
    lit: (f, n) => { const x = f * (c - s) - n * (s + c); return x < -4 ? 3 : x > 6 ? 1 : 2; },
  };
};
const flat = (...p: Vec[]): number[] => p.flatMap(([x, y]) => [x, y]);

/** The body: `back` goes behind the crew and `front` in front of them. */
export function cartArt(l: CartLook, q: number): { back: PixelBuffer; front: PixelBuffer } {
  const { w, h, x, y } = CART_SIZE, lay = [new Brush(w, h, x, y), new Brush(w, h, x, y)] as const, c = dressed(l.house, l.pattern), { pr, deep, lit } = turned(q);
  const { kind, step } = l.cart, { long, wide } = SHAPE[kind], tall = SHAPE[kind].tall, sides = l.part?.kind === 'sides', high = tall + (sides ? 10 : 0);
  // The floor and the axle, under everything.
  const floor = lay[0], out = track(l);
  floor.limb(WOOD, pr(AXLE, -out, SHAPE[kind].wheel), pr(AXLE, out, SHAPE[kind].wheel), 1.6); floor.stamp();
  floor.poly(WOOD, 1, ...flat(pr(-long, -wide, 7), pr(long - 2, -wide, 7), pr(long - 2, wide, 7), pr(-long, wide, 7))); floor.stamp();

  /** One panel of the wall, from one point on the floor to another. */
  const panel = (f0: number, n0: number, h0: number, f1: number, n1: number, h1: number): void => {
    const mf = (f0 + f1) / 2, mn = (n0 + n1) / 2, b = lay[deep(mf, mn) > 0 ? 1 : 0], tone = lit(mf, mn), lo = [pr(f0, n0, 7), pr(f1, n1, 7)] as const, hi = [pr(f1, n1, h1), pr(f0, n0, h0)] as const;
    const at = (p: number, z: number): Vec => pr(f0 + (f1 - f0) * p, n0 + (n1 - n0) * p, 7 + ((h0 + (h1 - h0) * p) - 7) * z), broad = Math.abs(lo[0][0] - lo[1][0]) > 9;
    if (kind === 'light') {
      // Woven, with daylight through it, and a strip of the house's cloth.
      b.poly(WOOD, (px, py) => ((Math.floor(px / 2) + Math.floor(py / 2)) % 2 ? tone : (Math.max(0, tone - 1) as Tone)), ...flat(...lo, ...hi)); b.stamp();
      b.poly(c.cloth, tone, ...flat(at(0, 0.4), at(1, 0.4), at(1, 0.74), at(0, 0.74))); b.stamp(null);
    } else if (kind === 'war') {
      b.poly(IRON, tone, ...flat(...lo, ...hi)); b.stamp();
      b.poly(c.cloth, tone, ...flat(at(0.22, 0.2), at(0.78, 0.2), at(0.78, 0.8), at(0.22, 0.8))); b.stamp(null);
      for (const p of [0.08, 0.92]) for (const z of [0.15, 0.5, 0.85]) b.dot(IRON[4], ...at(p, z));
      b.stamp(null);
    } else {
      b.poly(c.cloth, tone, ...flat(...lo, ...hi)); b.stamp();
      b.line(c.cloth[Math.max(0, tone - 1)]!, ...flat(at(0, 0.12), at(1, 0.12))); b.stamp(null);
    }
    if (broad && kind !== 'light') { const [ex, ey] = at(0.5, 0.52); drawEmblem(b, l.badge, c, Math.round(ex), Math.round(ey)); b.stamp(null); }
    // The rail along the top, which is what everybody holds on to.
    const rail = kind === 'light' ? WOOD : c.trim, [a, z] = [pr(f0, n0, h0), pr(f1, n1, h1)];
    b.line(rail[3], ...flat(a, z)); b.line(rail[1], ...flat([a[0], a[1] + 1], [z[0], z[1] + 1])); b.stamp(null);
    if (step) trimmed(b, c, step, at(0.3, 0.8), flat(at(0, 0.9), at(1, 0.9)), ...(step === 2 ? [flat(at(0, 0.06), at(1, 0.06)), flat(at(0.03, 0), at(0.03, 1)), flat(at(0.97, 0), at(0.97, 1))] : []));
    if (sides) {
      // Boards nailed on top of all that. Nobody asked the carpenter to make it pretty.
      const up = (p: number, by: number): Vec => { const [ux, uy] = pr(f0 + (f1 - f0) * p, n0 + (n1 - n0) * p, h0 + (h1 - h0) * p); return [ux, uy - by]; }, n = broad ? 3 : 1;
      for (let i = 0; i < n; i++) { const p = i / n, r = (i + 1) / n - 0.03, lift = 9 + ((i * 5 + Math.round(Math.abs(f0))) % 3); b.poly(WOOD, (Math.min(3, tone + (i % 2)) as Tone), ...flat(up(p, -2), up(r, -2), up(r, lift), up(p, lift))); b.stamp(); }
      b.line(IRON[3], ...flat(up(0, 4), up(1, 4))); b.stamp(null);
      if (l.part?.step) trimmed(b, c, l.part.step, up(0.4, 7), flat(up(0, 6), up(1, 6)), ...(l.part.step === 2 ? [flat(up(0, 2), up(1, 2))] : []));
    }
  };
  const nose = long + 2, slim = wide * 0.45, rear = tall * 0.62, walls: [number, number, number, number, number, number][] = [
    [-long, -wide, rear, long - 3, -wide, tall - 3], [-long, wide, rear, long - 3, wide, tall - 3],
    [long - 3, -wide, tall - 3, nose, -slim, tall], [long - 3, wide, tall - 3, nose, slim, tall], [nose, -slim, tall, nose, slim, tall],
  ];
  const mid = (p: readonly number[]): number => deep((p[0]! + p[3]!) / 2, (p[1]! + p[4]!) / 2);
  const ahead = lay[deep(24, 0) > 0 ? 1 : 0], pole = (): void => { ahead.limb(WOOD, pr(nose - 1, 0, 10), pr(48, 0, 19), 1.5); ahead.limb(WOOD, pr(47, -11, 22), pr(47, 11, 22), 1.4); ahead.stamp(); };
  const beak = (): void => {
    if (l.part?.kind !== 'ram') return;
    // A bronze sheep, if you look at it kindly.
    ahead.limb(WOOD, pr(nose, 0, 15), pr(nose + 13, 0, 13), 3); ahead.stamp(); ahead.limb(IRON, pr(nose + 9, 0, 14), pr(nose + 21, 0, 12), 5, 4); ahead.stamp();
    for (const n of [-5, 5]) { ahead.ball(GOLD, ...pr(nose + 13, n, 15), 3.2); ahead.stamp(); ahead.ball(IRON, ...pr(nose + 13, n * 1.15, 15), 1.2); ahead.stamp(null); }
    if (l.part.step) trimmed(ahead, c, l.part.step, pr(nose + 18, 0, 16), flat(pr(nose + 5, -3, 14), pr(nose + 5, 3, 17)), ...(l.part.step === 2 ? [flat(pr(nose + 9, -4, 13), pr(nose + 9, 4, 17)), flat(pr(nose + 20, -3, 12), pr(nose + 20, 3, 14))] : []));
  };
  const away = deep(24, 0) <= 0; if (away) { beak(); pole(); }
  for (const p of walls.sort((a, b) => mid(a) - mid(b))) panel(...p);
  if (!away) { pole(); beak(); }
  void high;
  return { back: lay[0].out, front: lay[1].out };
}
/** How far the driver's rail is off the ground, for the reins. */
export const railOf = (kind: CartKind): number => SHAPE[kind].tall;

/** One wheel where it goes on the cart. `side` is 1 for the one nearer us. Without it there is only the axle, and what it is dragging. */
export function wheelArt(l: CartLook, q: number, side: 0 | 1, spin: number, off = false): PixelBuffer {
  const { w, h, x, y } = CART_SIZE, b = new Brush(w, h, x, y), { pr, deep } = turned(q), r = SHAPE[l.cart.kind].wheel, c = dressed(l.house, l.pattern);
  const near = deep(0, 1) >= 0 ? 1 : -1, n = track(l) * (side ? near : -near), out = Math.sign(n), rim: Ramp = l.cart.kind === 'war' ? IRON : WOOD;
  if (off) { b.limb(WOOD, pr(AXLE, n * 0.7, r), pr(AXLE - 3, n * 1.25, 1), 1.6); b.stamp(); return b.out; }
  const p = (a: number, by: number, over = 0): Vec => pr(AXLE + Math.cos(a) * by, n + out * over, r + 1 + Math.sin(a) * by), turn = spin * (TAU / 6 / SPINS);
  // Its thickness first, then its face.
  for (let i = 0; i < 18; i++) b.limb(rim, p((i / 18) * TAU, r, -2), p(((i + 1) / 18) * TAU, r, -2), 1.3, 1.3, -0.5);
  b.stamp();
  for (let i = 0; i < 18; i++) b.limb(rim, p((i / 18) * TAU, r), p(((i + 1) / 18) * TAU, r), 1.5);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI + turn; b.limb(WOOD, p(a, r - 0.5), p(a + Math.PI, r - 0.5), 0.9); }
  b.stamp();
  b.ball(l.cart.kind === 'war' ? STEEL : GOLD, ...p(0, 0, 1), 2.6); b.stamp();
  const part = l.part;
  if (part?.kind === 'hubs') {
    for (const k of [0, 1, 2]) { const a = k * (TAU / 3) + turn; b.limb(STEEL, p(a, 2, 1), p(a, 5, 11), 1.7, 0.4); b.stamp(); }
    if (part.step) trimmed(b, c, part.step, p(0, 0, 8), flat(p(0, 3, 2), p(2, 3, 2), p(4, 3, 2)), ...(part.step === 2 ? [flat(p(0, 4, 5), p(2, 4, 5), p(4, 4, 5))] : []));
  } else if (part?.kind === 'axle') {
    b.limb(IRON, p(0, 0), p(0, 0, 4), 2.4); b.ball(IRON, ...p(0, 0, 5), 2.8); b.stamp();
    if (part.step) trimmed(b, c, part.step, p(0, 0, 5), flat(p(1, 2, 3), p(4, 2, 3)), ...(part.step === 2 ? [flat(p(1, 2, 5), p(4, 2, 5))] : []));
  }
  if (l.cart.step === 2) { b.line(GOLD[3], ...flat(...[0, 1, 2, 3, 4, 5, 6].map((i) => p(2.4 + i * 0.35, r)))); b.stamp(null); }
  return b.out;
}

export const LOOSE_SIZE = { w: 30, h: 28, x: 15, y: 24 } as const;
/** A wheel on its own, `turn` of eight on its way round, or lying down at the end of it. */
export function looseWheel(turn: number | 'down', wide: number): PixelBuffer {
  const { w, h, x, y } = LOOSE_SIZE, b = new Brush(w, h, x, y);
  if (turn === 'down') { b.ball(WOOD, 0, -3, 12, 5.5); b.stamp(); b.ball(LEATHER, 0, -3.6, 9, 3.8); b.stamp(null); b.limb(WOOD, [-9, -3], [9, -4], 0.9); b.limb(WOOD, [-3, -7], [4, 0], 0.9); b.ball(GOLD, 0, -4, 1.8); b.stamp(); return b.out; }
  const lean = 0.35 + 0.65 * wide, p = (a: number, r: number): Vec => [Math.cos(a) * r * lean, -11 + Math.sin(a) * r];
  for (let i = 0; i < 18; i++) b.limb(WOOD, p((i / 18) * TAU, 9.5), p(((i + 1) / 18) * TAU, 9.5), 1.6);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI + turn * (Math.PI / 12); b.limb(WOOD, p(a, 9), p(a + Math.PI, 9), 0.9); }
  b.stamp(); b.ball(GOLD, 0, -11, 2.2); b.stamp();
  return b.out;
}

export const WRECK_SIZE = { w: 118, h: 76, x: 59, y: 50 } as const;
/** What is left of one. The kind and the colours can still be made out, if you were fond of it. */
export function wreckArt(l: CartLook, variant: number): PixelBuffer {
  const { w, h, x, y } = WRECK_SIZE, b = new Brush(w, h, x, y), c: Livery = dressed(l.house, l.pattern), war = l.cart.kind === 'war', skin: Ramp = war ? IRON : l.cart.kind === 'light' ? WOOD : c.cloth, flip = variant % 2 ? -1 : 1;
  const at = (px: number, py: number): Vec => [px * flip, py];
  for (let i = 0; i < 6; i++) { b.limb(WOOD, at(-34 + i * 13, 15 - (i % 2) * 6), at(-25 + i * 13, 17 - (i % 3) * 6), 1.1); b.stamp(); }
  // One wheel flat, the axle across, and the body on its nose.
  b.ball(WOOD, ...at(25, 9), 12.5, 5.8); b.stamp(); b.ball(LEATHER, ...at(25, 8.4), 9.4, 4); b.stamp(null); b.limb(WOOD, at(15, 9), at(35, 8), 0.9); b.limb(WOOD, at(24, 3), at(26, 14), 0.9); b.ball(GOLD, ...at(25, 8), 1.8); b.stamp();
  b.limb(WOOD, at(-36, 11), at(4, -3), 1.9); b.stamp();
  b.at(...at(-9, 1), -22 * flip, () => {
    b.poly(skin, (px) => (px < 0 ? 3 : 2), ...flat(at(-21, 5), at(15, 7), at(12, -17), at(4, -14), at(-3, -22), at(-18, -14))); b.stamp();
    if (war) { b.poly(c.cloth, 2, ...flat(at(-13, 1), at(8, 2), at(6, -11), at(-12, -11))); b.stamp(null); }
    if (l.cart.kind !== 'light') { drawEmblem(b, l.badge, c, -3 * flip, -6); b.stamp(null); }
    b.line(c.trim[3], ...flat(at(-18, -14), at(-3, -22), at(4, -14), at(12, -17))); b.stamp(null);
    if (l.cart.step) trimmed(b, c, l.cart.step, at(-8, -12), flat(at(-20, 3), at(14, 5)));
  });
  b.limb(WOOD, at(-13, 15), at(21, -20), 1.6); b.stamp(); b.limb(WOOD, at(-2, 5), at(-19, -25), 1.3, 0.7); b.stamp();
  const part = l.part?.kind;
  if (part === 'ram') { b.limb(IRON, at(34, 14), at(44, 17), 5, 4); b.stamp(); b.ball(GOLD, ...at(36, 12), 3); b.stamp(); }
  if (part === 'hubs') for (const k of [0, 1, 2]) { b.limb(STEEL, at(25, 7), at(20 + k * 6, -3 + (k % 2) * 2), 1.5, 0.4); b.stamp(); }
  if (part === 'sides') for (const k of [0, 1, 2]) { b.limb(WOOD, at(-44 + k * 7, 20 - k * 2), at(-34 + k * 7, 13 + k * 3), 2.4); b.stamp(); }
  return b.out;
}
