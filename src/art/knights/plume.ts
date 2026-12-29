// src/art/knights/plume.ts — the gold plume of the season's best jouster. It goes on top of whatever they have on their head, and it is drawn
// after the head, so it needs no drawing of its own for each hat. Ask for it with `look.plume`.
import type { Brush } from './brush';
import { GOLD, type Ramp } from './palette';
import { Easel, EDGE } from './people/easel';
import type { Figure } from './roster';
import type { PixelBuffer } from '../pixel';

const BACK: Ramp = [GOLD[0], GOLD[1], GOLD[1], GOLD[2], GOLD[3]];

type Point = readonly [x: number, y: number];
/** Along a curve from one point to another, bent towards the two between. */
function along([a, b, c, d]: readonly [Point, Point, Point, Point], t: number): Point {
  const u = 1 - t, at = (i: 0 | 1): number => u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * d[i];
  return [at(0), at(1)];
}
/** One ostrich feather: strands hanging off a stem that curls right over. `strand` gets where each one starts and ends, and how thick it is. */
function feather(stem: readonly [Point, Point, Point, Point], strands: number, size: number, strand: (from: Point, to: Point, r: number, i: number) => void): void {
  for (let i = 0; i < strands; i++) {
    const t = (i + 1) / strands, [x, y] = along(stem, t), [px, py] = along(stem, t - 0.08), n = Math.hypot(x - px, y - py) || 1, dx = (x - px) / n, dy = (y - py) / n, long = size * (0.75 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.1)));
    // Out to both sides, swept back towards the tip.
    for (const s of [1, -1]) strand([x - dx * size * 0.4, y - dy * size * 0.4], [x + (dx * 0.7 + dy * s) * long, y + (dy * 0.7 - dx * s) * long], size * 0.34, i);
  }
}

/** On a moving figure. The middle of the skull is at (0, 0), facing right, or facing away with `side` at -1. */
export function drawPlume(b: Brush, sway: number, side: 1 | -1 = 1): void {
  const s = sway * 1.5, turn = ([x, y]: Point): [number, number] => [x * side, y];
  const stem = [[-3, -11], [-4, -26], [-15, -29 + s * 0.4], [-21, -16 + s]] as const;
  feather(stem, 7, 5, (from, to, r, i) => b.limb(i % 2 ? BACK : GOLD, turn(from), turn(to), r + 0.6, 1));
  b.stamp();
  for (let t = 0; t < 1; t += 0.2) { const [x, y] = turn(along(stem, t)), [u, v] = turn(along(stem, t + 0.2)); b.line(GOLD[4], x, y, u, v); }
  b.stamp(null);
  b.ball(GOLD, -2 * side, -11, 2.2); b.stamp();
}

/** On a portrait, 72 × 72, streaming away over their left shoulder. */
export function paintPlume(e: Easel): void {
  const stem = [[29, 14], [25, -1], [9, 0], [5, 24]] as const;
  feather(stem, 11, 6.4, (from, to, r, i) => e.limb(i % 2 ? BACK : GOLD, [from[0], from[1]], [to[0], to[1]], r, 0.7));
  e.stamp(EDGE, 1.3);
  for (let t = 0; t < 1; t += 0.1) { const [x, y] = along(stem, t), [u, v] = along(stem, t + 0.1); e.stroke(GOLD[4], 1.1, x, y, u, v); }
  e.stamp(null); e.ball(GOLD, 29.5, 14, 3.2); e.stamp(EDGE, 1.2);
}
/** Just the plume, clear all round, to lay over one of the eight named knights' portraits. */
export function plumeOver(): PixelBuffer { const e = new Easel(); paintPlume(e); return e.finish(true); }

const worn = new WeakMap<Figure['look'], Figure['look']>();
/** The same person with the gold plume on. */
export function withPlume<F extends Figure>(who: F): F {
  let look = worn.get(who.look);
  if (!look) worn.set(who.look, look = { ...who.look, plume: true });
  return { ...who, look };
}
