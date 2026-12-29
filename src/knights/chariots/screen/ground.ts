// src/knights/chariots/screen/ground.ts — everything that stays put: grass, the track, the wall down its middle, the stands and the rail.
// Painted once for a race, then only stacked.
import { dressed, type Badge, type HouseId, type Pattern } from '../../../art/knights';
import { haystack, oak, shrub, standard, supporter, trumpeter, type Prop } from '../../../art/knights/iso';
import { Brush } from '../../../art/knights/brush';
import { CREAM, GOLD } from '../../../art/knights/palette';
import { PixelBuffer } from '../../../art/pixel';
import { makeRng } from '../../../utils/rng';
import { toCanvas } from '../../joust/canvas';
import { H, HALF, IN, LAP, LINE, onScreen, OUT, RADIUS, spot, W } from './oval';

type Ctx = CanvasRenderingContext2D;
export interface Colours { house: HouseId; pattern?: Pattern; badge: Badge }
export interface Ground { base: HTMLCanvasElement; crowd: [HTMLCanvasElement, HTMLCanvasElement]; wall: HTMLCanvasElement; rail: HTMLCanvasElement }

export function sheet(draw: (g: Ctx) => void): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; draw(g); return c;
}
type Pt = readonly [number, number];
const poly = (g: Ctx, p: readonly Pt[], fill: string): void => { g.fillStyle = fill; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const put = (g: Ctx, p: Prop, x: number, y: number): void => { g.drawImage(toCanvas(p.buf), Math.round(x) - p.x, Math.round(y) - p.y); };
/** The wall down the middle: how far it goes, how thick and how high. */
const WALL = { long: HALF + 26, thick: 15, high: 11 } as const;
/** Where the geese stand. There is one for each lap still to run. */
export const PERCHES = [0, 1, 2].map((i) => { const [x, y] = onScreen(128 + i * 24, 0); return [x, y - WALL.high] as const; });

export function paintGround(colours: readonly Colours[], mud: boolean): Ground {
  const rng = makeRng(77), oval = (g: Ctx, lane: number, fill: string, dy = 0): void => poly(g, Array.from({ length: 160 }, (_, i) => { const o = spot((i / 160) * LAP, lane), [x, y] = onScreen(o.u, o.v); return [x, y + dy] as const; }), fill);
  const dirt = mud ? { edge: '#5b4330', out: '#8d6b48', mid: '#836240', near: '#785838', kerb: '#5d432c', specks: ['#9a7852', '#6c4f33', '#93714b', '#5f452d'] } : { edge: '#7a5a3a', out: '#c39a62', mid: '#bb9059', near: '#b18650', kerb: '#8a6a44', specks: ['#d3ad76', '#a97f4a', '#cda56c', '#9a7242'] };
  const base = sheet((g) => {
    g.fillStyle = '#6f9f45'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { g.fillStyle = rng.pick(['#638f3d', '#7cae4e', '#5a8537']); g.fillRect(rng.int(0, W), rng.int(0, H), rng.int(2, 4), 1); }
    oval(g, OUT + 9, '#4f7432', 3); oval(g, OUT + 6, dirt.edge); oval(g, OUT, dirt.out); oval(g, 8, dirt.mid); oval(g, -20, dirt.near); oval(g, -IN, dirt.kerb); oval(g, -IN - 4, '#79a94b');
    for (let i = 0; i < 5200; i++) { const o = spot(rng.next() * LAP, -IN + 4 + rng.next() * (IN + OUT - 8)), [x, y] = onScreen(o.u, o.v); g.fillStyle = rng.pick(dirt.specks); g.fillRect(Math.round(x), Math.round(y), rng.int(1, 4), 1); }
    if (mud) for (let i = 0; i < 26; i++) { const o = spot(rng.next() * LAP, -30 + rng.next() * 76), [x, y] = onScreen(o.u, o.v), r = rng.int(6, 15); g.fillStyle = '#4e4338'; g.beginPath(); g.ellipse(x, y, r, r * 0.4, 0, 0, 7); g.fill(); g.fillStyle = '#8ea3b0'; g.fillRect(Math.round(x - r * 0.4), Math.round(y - 1), Math.round(r * 0.6), 1); }
    // The line, in checks.
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) {
      const u = LINE - HALF + j * 7, v = RADIUS - IN + 4 + i * 12.2; poly(g, [onScreen(u, v), onScreen(u + 7, v), onScreen(u + 7, v + 12.2), onScreen(u, v + 12.2)], (i + j) % 2 ? '#f4ead2' : '#33293a');
    }
    // The grass in the middle, and what has been left on it.
    for (let i = 0; i < 240; i++) { const [x, y] = onScreen(-HALF + rng.next() * HALF * 2, (rng.next() - 0.5) * 100); g.fillStyle = rng.pick(['#6a9940', '#8abb58', '#e9d25f']); g.fillRect(Math.round(x), Math.round(y), 2, 1); }
    put(g, haystack(), ...onScreen(-60, -44)); put(g, shrub(1), ...onScreen(205, -40));
  });
  const wall = sheet((g) => {
    const { long, thick, high } = WALL, pts = (z: number, grow = 0): Pt[] => ([[-long - grow, -thick - grow], [long + grow, -thick - grow], [long + grow, thick + grow], [-long - grow, thick + grow]] as const).map(([u, v]) => { const [x, y] = onScreen(u, v); return [x, y - z]; });
    const lo = pts(0), hi = pts(high); poly(g, [lo[3]!, lo[2]!, hi[2]!, hi[3]!], '#8d8296'); poly(g, [lo[1]!, lo[2]!, hi[2]!, hi[1]!], '#6b6177'); poly(g, hi, '#cfc6c4'); poly(g, pts(high, -4), '#b7adb0');
    for (let u = -long + 12; u < long; u += 18) { const [x, y] = onScreen(u, thick); g.fillStyle = '#6f657c'; g.fillRect(Math.round(x), Math.round(y - high), 1, high); }
    const on = (p: Prop, u: number): void => { const [x, y] = onScreen(u, 0); put(g, p, x, y - high); };
    colours.forEach(({ house, pattern, badge }, i) => on(standard(dressed(house, pattern), badge, 3), -150 + i * 74));
    for (const u of [-long + 10, long - 10]) {
      const b = new Brush(40, 90, 20, 82), red = dressed(colours[0]!.house).cloth;
      for (const x of [-9, 0, 9]) {
        const far = x === 0 ? 0 : 3, top = x === 0 ? -52 : -44; b.poly(CREAM, (px) => (px < x - 1 ? 3 : px < x + 2 ? 2 : 1), x - 5, far, x - 3, top, x + 3, top, x + 5, far); b.stamp();
        b.ball(GOLD, x, top - 3, 3.6); b.stamp(); b.poly(red, 2, x - 4.6, -8, x + 4.6, -8, x + 4.2, -14, x - 4.2, -14); b.stamp(null);
      }
      on({ buf: b.out, x: 20, y: 82 }, u);
    }
  });
  const crowd = ([0, 1] as const).map((beat) => sheet((g) => {
    const buf = new PixelBuffer(W, H), pick = makeRng(5), rows = 3, V = -(RADIUS + OUT + 12), U = -(HALF + RADIUS + OUT + 12), up = (u: number, v: number, z: number): Pt => { const [x, y] = onScreen(u, v); return [x, y - z]; };
    for (let r = rows; r >= 0; r--) {
      const d = r * 11, z = r * 11, tall = 14;
      poly(g, [up(-HALF - 60, V - d, z), up(HALF + 40, V - d, z), up(HALF + 40, V - d, z - tall), up(-HALF - 60, V - d, z - tall)], r % 2 ? '#5d3c2a' : '#6e4932');
      poly(g, [up(U - d, -100, z), up(U - d, 118, z), up(U - d, 118, z - tall), up(U - d, -100, z - tall)], r % 2 ? '#7a5238' : '#8a6044');
      if (r === rows) continue;
      const line = (n: number, f: (i: number) => Pt): void => {
        for (let i = 0; i < n; i++) {
          const p: [number, number, number] = [pick.next(), pick.next(), pick.next()], loyal = pick.next() < 0.6, theirs = pick.pick(colours), jump = pick.next() < 0.55;
          if (pick.next() < 0.07) continue;
          const [x, y] = f(i); supporter(buf, x, y + 6 + pick.next() * 2, loyal ? dressed(theirs.house, theirs.pattern) : null, p, beat === 1 && jump);
        }
      };
      line(37, (i) => up(-HALF - 52 + i * 13.4, V - d - 5, z + 1)); line(16, (i) => up(U - d - 5, -96 + i * 13.4, z + 1)); g.drawImage(toCanvas(buf), 0, 0); buf.data.fill(0);
    }
    const [tx, ty] = onScreen(HALF + 96, -(RADIUS + 44)); put(g, trumpeter(dressed(colours[0]!.house), beat), tx, ty);
  })) as [HTMLCanvasElement, HTMLCanvasElement];
  const rail = sheet((g) => {
    for (let i = 0; i <= 62; i++) {
      const at = (n: number): Pt => { const o = spot(-40 + (n / 62) * (2 * HALF + Math.PI * RADIUS * 0.72 + 40), OUT + 10); return onScreen(o.u, o.v); }, [x, y] = at(i), [x2, y2] = at(i + 1);
      g.fillStyle = '#4a2f22'; g.fillRect(Math.round(x) - 1, Math.round(y) - 12, 4, 14); g.fillStyle = '#a5744a'; g.fillRect(Math.round(x) - 1, Math.round(y) - 12, 2, 13);
      if (i < 62) for (const [dz, col] of [[9, '#c08d5c'], [8, '#7d5236'], [4, '#c08d5c'], [3, '#7d5236']] as const) { g.strokeStyle = col; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y - dz); g.lineTo(x2, y2 - dz); g.stroke(); }
    }
    put(g, oak(1), 60, 408); put(g, shrub(0), 130, 450); put(g, shrub(1), 790, 438); put(g, oak(2), 808, 118);
  });
  return { base, crowd, wall, rail };
}
