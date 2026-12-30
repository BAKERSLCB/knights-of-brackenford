// src/art/grounds/parts.ts — reusable building parts: walls and pitched roofs, painted
// through an IsoPainter in ground space (see iso3d.ts). Lighting convention: light from the screen's top-left, so
// faces rank brightest → darkest as: −u roof slope, top, +v wall (screen
// left), −v roof slope, +u wall (screen right).
import { shade, mix } from '../pixel';
import { IsoPainter, pmod, type PlaneShade } from './iso3d';
import { WHITE } from './palette';

/** Roof tiles: courses follow height contours (parallel to the eave). */
export function roofTiles(c: number): (u: number, v: number, z: number, along: number) => number {
  return (_u, _v, z, along) => {
    const row = Math.floor(z / 3);
    if (pmod(z, 3) < 0.9) return shade(c, 0.78);
    return pmod(along + pmod(row, 2) * 3, 6) < 1 ? shade(c, 0.9) : c;
  };
}

type RoofShade = (u: number, v: number, z: number, along: number) => number;

// ── Building block ──────────────────────────────────────────────────────────

export interface Block {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  /** Wall height in px. */
  h: number;
}

/**
 * The two visible walls of a block, with an eave shadow band under the roof
 * line and a highlight on the front vertical corner.
 */
export function walls(iso: IsoPainter, b: Block, c: number, surface: (c: number) => PlaneShade): void {
  const left = c;
  const right = shade(c, 0.76);
  iso.wallV(b.v1, b.u0, b.u1, 0, b.h, left, surface(left));
  iso.wallU(b.u1, b.v0, b.v1, 0, b.h, right, surface(right));
  // Eave shadow: 2px darker band under the roof edge.
  iso.wallV(b.v1, b.u0, b.u1, b.h - 2, b.h, shade(left, 0.82));
  iso.wallU(b.u1, b.v0, b.v1, b.h - 2, b.h, shade(right, 0.82));
  // Plinth: 2px darker strip at ground level.
  iso.wallV(b.v1, b.u0, b.u1, 0, 2, shade(left, 0.7));
  iso.wallU(b.u1, b.v0, b.v1, 0, 2, shade(right, 0.7));
  // Front corner highlight (where the lit and shaded walls meet).
  iso.line([b.u1, b.v1, 2], [b.u1, b.v1, b.h - 3], mix(left, WHITE, 0.35));
}

/** Plane z = a·u + b·v + c through three ground-space points. */
function planeOf(p: readonly [number, number, number][]): { a: number; b: number; c: number } {
  const [p1, p2, p3] = [p[0]!, p[1]!, p[2]!];
  const ux = p2[0] - p1[0];
  const uy = p2[1] - p1[1];
  const uz = p2[2] - p1[2];
  const vx = p3[0] - p1[0];
  const vy = p3[1] - p1[1];
  const vz = p3[2] - p1[2];
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const a = -nx / nz;
  const b = -ny / nz;
  return { a, b, c: p1[2] - a * p1[0] - b * p1[1] };
}

/** Fill a sloped (non-vertical) face, shading with its ground-space (u, v, z). */
function slope(
  iso: IsoPainter,
  pts: readonly [number, number, number][],
  color: number,
  roof: RoofShade,
  along: 'u' | 'v',
): void {
  const pl = planeOf(pts);
  iso.poly(pts, color, (x, y) => {
    // Invert the projection onto the plane z = a·u + b·v + c.
    const X = x + 0.5 - iso.ox;
    const v = (y + 0.5 - iso.oy + pl.c - X / 2 + pl.a * X) / (1 - pl.a - pl.b);
    const u = X + v;
    const z = pl.a * u + pl.b * v + pl.c;
    return roof(u, v, z, along === 'u' ? u : v);
  });
}

/** Light ridge line along a roof's apex. */
function ridge(iso: IsoPainter, a: [number, number, number], b: [number, number, number], c: number): void {
  iso.line(a, b, mix(c, WHITE, 0.45));
}

/** Gable roof with the ridge running along u (gable end on the +u wall). */
export function gableU(iso: IsoPainter, b: Block, rise: number, c: number, wall: number, roof = roofTiles, o = 2): void {
  const vm = (b.v0 + b.v1) / 2;
  const top = b.h + rise;
  slope(iso, [[b.u0 - o, b.v0 - o, b.h], [b.u1 + o, b.v0 - o, b.h], [b.u1 + o, vm, top], [b.u0 - o, vm, top]], shade(c, 0.78), roof(shade(c, 0.78)), 'u');
  iso.poly([[b.u1, b.v0, b.h], [b.u1, b.v1, b.h], [b.u1, vm, top]], shade(wall, 0.76));
  slope(iso, [[b.u0 - o, vm, top], [b.u1 + o, vm, top], [b.u1 + o, b.v1 + o, b.h], [b.u0 - o, b.v1 + o, b.h]], c, roof(c), 'u');
  ridge(iso, [b.u0 - o, vm, top], [b.u1 + o, vm, top], c);
}

/** Gable roof with the ridge running along v (gable end on the +v wall). */
export function gableV(iso: IsoPainter, b: Block, rise: number, c: number, wall: number, roof = roofTiles, o = 2): void {
  const um = (b.u0 + b.u1) / 2;
  const top = b.h + rise;
  slope(iso, [[b.u0 - o, b.v0 - o, b.h], [um, b.v0 - o, top], [um, b.v1 + o, top], [b.u0 - o, b.v1 + o, b.h]], shade(c, 1.1), roof(shade(c, 1.1)), 'v');
  iso.poly([[b.u0, b.v1, b.h], [b.u1, b.v1, b.h], [um, b.v1, top]], wall);
  slope(iso, [[um, b.v0 - o, top], [b.u1 + o, b.v0 - o, b.h], [b.u1 + o, b.v1 + o, b.h], [um, b.v1 + o, top]], shade(c, 0.74), roof(shade(c, 0.74)), 'v');
  ridge(iso, [um, b.v0 - o, top], [um, b.v1 + o, top], c);
}

/** Hip roof rising to a ridge (or a point, for square blocks). */
export function hipRoof(iso: IsoPainter, b: Block, rise: number, c: number, roof = roofTiles, o = 2): void {
  const um = (b.u0 + b.u1) / 2;
  const vm = (b.v0 + b.v1) / 2;
  const top = b.h + rise;
  const ru = Math.max(0, (b.u1 - b.u0 - (b.v1 - b.v0)) / 2); // ridge half-length along u
  const A: [number, number, number] = [um - ru, vm, top];
  const B: [number, number, number] = [um + ru, vm, top];
  const nw: [number, number, number] = [b.u0 - o, b.v0 - o, b.h];
  const ne: [number, number, number] = [b.u1 + o, b.v0 - o, b.h];
  const se: [number, number, number] = [b.u1 + o, b.v1 + o, b.h];
  const sw: [number, number, number] = [b.u0 - o, b.v1 + o, b.h];
  const back = shade(c, 0.8);
  const leftC = shade(c, 1.1);
  const rightC = shade(c, 0.72);
  slope(iso, ru > 0 ? [nw, ne, B, A] : [nw, ne, A], back, roof(back), 'u');
  slope(iso, [nw, A, sw], leftC, roof(leftC), 'v');
  slope(iso, ru > 0 ? [sw, A, B, se] : [sw, A, se], c, roof(c), 'u');
  slope(iso, [ne, se, B], rightC, roof(rightC), 'v');
  iso.line(sw, A, mix(c, WHITE, 0.3));
  iso.line(se, B, shade(c, 0.6));
  if (ru > 0) ridge(iso, A, B, c);
}
