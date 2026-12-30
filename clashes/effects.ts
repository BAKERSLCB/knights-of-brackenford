import type { Vec } from '../src/art/knights/brush';
import { makeRng } from '../src/utils/rng';
import { BLOCK, PARRY, DUCK, BASH, HELM } from './timing';

type Ctx = CanvasRenderingContext2D;
type Edge = (who: 'bram' | 'torra', ms: number) => Vec;

// Integer brushes, including the diagonal flashes. Never stroke a subpixel path.
function mark(c: Ctx, x: number, y: number, size: number, paint: string) {
  c.fillStyle = paint;
  const inset = (size - 1) / 2;
  c.fillRect(Math.round(x - inset), Math.round(y - inset), size, size);
}

const swings = [
  ['bram', BLOCK - 175, BLOCK],
  ['torra', PARRY - 125, PARRY],
  ['bram', DUCK - 100, DUCK + 200],
  ['torra', HELM - 175, HELM + 25],
] as const;

// Walk the last few samples of the real edge, even during a hold or a reverse
// seek. Leave the inside of the arc clear so the hands stay readable.
export function trails(c: Ctx, t: number, edge: Edge) {
  for (const [who, start, end] of swings) {
    const heavy = who === 'bram';
    const lifetime = heavy ? 125 : 100;
    if (t <= start || t >= end + lifetime) continue;
    const from = Math.max(t - lifetime, start);
    let [x, y] = edge(who, from);
    for (let ms = from + 5; ms <= Math.min(t, end); ms += 5) {
      const [u, v] = edge(who, ms);
      const length = Math.hypot(u - x, v - y);
      const p = 1 - (t - ms) / lifetime;
      const width = Math.ceil(p * (heavy ? 4 : 3));
      if (length > .25) {
        const glow = heavy ? '#ffb35444' : '#78e7ff4d';
        const core = heavy ? '#fff0af' : '#e1ffff';
        const n = Math.ceil(length);
        for (let i = 0; i < n; i++) {
          const a = x + (u - x) * i / n, b = y + (v - y) * i / n;
          mark(c, a, b, width, glow);
          if (p > .25) mark(c, a, b, width - 1, core + (p > .65 ? 'dc' : '80'));
        }
      }
      x = u; y = v;
    }
  }
}

const random = makeRng(261);
const flecks = Array.from({ length: 18 }, (_, i) => {
  const angle = (i + random.next() * .85) * Math.PI / 9;
  return {
    dx: Math.cos(angle), dy: Math.sin(angle),
    life: random.int(165, 345), distance: random.int(14, 35),
  };
});

// Bursts fan out from the actual collision. Keep the centre empty, especially
// on the frame where the viewer stops to check if the weapons really touch.
export function impacts(c: Ctx, t: number, contact: (ms: number) => Vec) {
  for (const hit of [BLOCK, PARRY, BASH, HELM]) {
    const age = t - hit;
    if (age < 0 || age > 350) continue;
    const [x, y] = contact(hit);
    const steel = hit === PARRY, shove = hit === BASH, high = hit === HELM;
    const hot = steel ? '#edffff' : shove ? '#ffe7ad' : '#fffbd5';
    const mid = steel ? '#73eafa' : shove ? '#f4be7bb0' : '#ffbf38';
    const cool = steel ? '#84bdfa' : shove ? '#c6845366' : '#eb722b';
    const count = shove ? 10 : 18;
    for (let i = 0; i < count; i++) {
      const f = flecks[shove ? (i * 2) % 17 : i];
      const p = age / f.life;
      if (p >= 1) continue;
      const r = (i % 3 === 0 ? 5 : 8) + f.distance * (2 - p) * p;
      const dx = f.dx - (shove ? .6 : high ? .18 : 0);
      const dy = f.dy - (high ? .6 : .15);
      const ax = x + dx * r, ay = y + dy * r + 14 * p * p;
      if (ay >= 130) continue;
      if (shove && i % 2 === 0) {
        mark(c, ax, ay, p < .35 ? 3 : 2, p < .45 ? mid : cool);
      } else {
        // A long streak on the first frames breaks up into falling embers.
        const length = (i % 3 === 0 ? 14 : i % 2 === 0 ? 5 : 0) * Math.max(0, 1 - p * 3);
        for (let j = 1; j <= length; j++) {
          mark(c, ax + dx * j, ay + dy * j, j < length * .4 ? 2 : 1, j > length * .5 ? mid : hot);
        }
        mark(c, ax, ay, p < .42 && i % 3 === 0 ? 2 : 1, p < .34 && length ? hot : p < .67 ? mid : cool);
      }
    }
  }
}
