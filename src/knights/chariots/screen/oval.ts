// src/knights/chariots/screen/oval.ts — the track: two straights and two ends round a low wall, and where everything on it is on screen.
//
// A place on it is how far round (`s`, along the middle line, from the left end of the near straight) and which lane (out from that line).
export const W = 868, H = 466;
const CX = 446, CY = 262, GX = 0.8, GY = 0.4;
/** Half a straight, and the middle line's radius round the ends. */
export const HALF = 215, RADIUS = 118;
export const LAP = 4 * HALF + 2 * Math.PI * RADIUS;
/** How far the track goes either side of its middle line. */
export const OUT = 62, IN = 52;
/** Where the line is, from the start of the lap. Everybody lines up behind it. */
export const LINE = 255;

export interface Spot { u: number; v: number; th: number }
export const onScreen = (u: number, v: number): [number, number] => [CX + (u - v) * GX, CY + (u + v) * GY];
export const onGround = (x: number, y: number): [number, number] => { const a = (x - CX) / GX, b = (y - CY) / GY; return [(a + b) / 2, (b - a) / 2]; };
/** Where that is on the ground, and which way the track is going there. */
export function spot(s: number, lane: number): Spot {
  const q = ((s % LAP) + LAP) % LAP, c = Math.PI * RADIUS, r = RADIUS + lane;
  if (q < 2 * HALF) return { u: -HALF + q, v: r, th: 0 };
  if (q < 2 * HALF + c) { const f = (q - 2 * HALF) / RADIUS; return { u: HALF + r * Math.sin(f), v: r * Math.cos(f), th: -f }; }
  if (q < 4 * HALF + c) return { u: HALF - (q - 2 * HALF - c), v: -r, th: -Math.PI };
  const f = (q - 4 * HALF - c) / RADIUS; return { u: -HALF - r * Math.sin(f), v: -r * Math.cos(f), th: -Math.PI - f };
}
/** A point near something on the track: `f` in front of it, `n` out to its side, `z` up. In pixels. */
export function near(o: Spot, f: number, n: number, z: number): [number, number] {
  const c = Math.cos(o.th), s = Math.sin(o.th), [x, y] = onScreen(o.u + f * c - n * s, o.v + f * s + n * c); return [x, y - z];
}
/** How near the eye a point round it is, for putting things in front of each other. */
export const depth = (o: Spot, f: number, n: number): number => { const c = Math.cos(o.th), s = Math.sin(o.th); return f * (c + s) + n * (c - s); };
/** The far side of the wall down the middle is drawn before it, and the near side after. */
export const beyond = (u: number, v: number): boolean => (v < 0 && u < HALF) || u < -HALF;
