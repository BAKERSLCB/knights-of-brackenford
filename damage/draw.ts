import type { Cast } from './cast';
import type { Vec } from '../src/art/knights/brush';
import { duel, baseline, CUT, ease, END, ground, HELM, HIT, STEP } from './film';
import { clamp } from '../src/art/knights/looseKit';
import { toCanvas } from '../src/knights/joust/canvas';
import type { PixelBuffer } from '../src/art/pixel';
import { makeRng } from '../src/utils/rng';

import { dressed } from '../src/art/knights/arms';
import { prepare, yard } from './yard';

type Duel = ReturnType<typeof duel>;
type C = CanvasRenderingContext2D;
const round = Math.round;
const rng = makeRng(258);
const drops = Array.from({ length: 32 }, (_, i) => ({
  dx: rng.int(-54, 17), height: rng.int(5, 38), size: i % 3 === 0 ? 3 : 2,
  life: rng.int(305, 610), start: rng.int(0, 85), dy: rng.int(-4, 8),
  color: ['#9c1427', '#6c1627', '#cc1b2b', '#ed3232'][i % 4]!,
}));
const grit = Array.from({ length: 17 }, (_, i) => ({
  a: rng.int(0, 628) / 100, dx: rng.int(-23, 23), dy: rng.int(4, 14), ms: rng.int(155, 350), r: (i % 3) + 1,
}));
function box(c: C, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color; c.fillRect(round(x), round(y), round(w), round(h));
}
function shade(c: C, x: number, y: number, size: number) {
  box(c, x - size, y - 1, size * 2, 4, '#441c2980');
  box(c, x - size + 4, y - 2, size * 2 - 8, 6, '#441c2944');
}
function spatter(c: C, t: number, groundOnly: boolean, cut: Vec) {
  for (const d of drops) {
    const ms = t - 914 - d.start;
    if (ms < 0 || (ms >= d.life) !== groundOnly) continue;
    const p = clamp(ms / d.life);
    const x = cut[0] + p * d.dx, y = cut[1] + (ground + d.dy - cut[1]) * p - 4 * p * (1 - p) * d.height;
    box(c, x, y, d.size, groundOnly ? 1 : d.size, groundOnly ? '#761129b0' : d.color);
    if (!groundOnly && d.size > 2) box(c, x, y, 2, 1, '#ff7754');
  }
  if (groundOnly && t >= 1450) {
    const s = 1 + round(10 * ease(t, 1450, 2530));
    box(c, 40 - s, 134, 2 * s, 2, '#871926'); box(c, 36 - s * .6, 136, s, 1, '#bf2832');
  }
}
function smoke(c: C, x: number, age: number) {
  if (age < 0 || age > 350) return;
  for (const d of grit) {
    const p = age / d.ms;
    if (p > 1) continue;
    const r = d.r * (1 - p * .8);
    box(c, x + d.dx * p, ground - d.dy * p, r * 2, r, p > .65 ? '#ffdb9260' : '#ffdf9ca0');
  }
}
function sparks(c: C, x: number, y: number, age: number, blood = false) {
  if (age < 0 || age > 350) return;
  for (const d of grit) {
    const p = age / d.ms;
    if (p > 1) continue;
    const r = 6 + (1 - (1 - p) ** 2) * (11 + d.dy);
    const sx = x + Math.cos(d.a) * r, sy = y + Math.sin(d.a) * r + 16 * p * p;
    const col = blood && d.r !== 1 ? '#fd4140' : p > .48 ? '#ff952e' : '#ffec84';
    box(c, sx, sy, d.r, d.r, col);
  }
  if (age < 85) {
    const r = 1 - age / 87;
    const flash = blood ? '#ff5637' : '#ffbf3c';
    box(c, x - 14 * r, y - 1, 28 * r, 3, flash);
    box(c, x - 1, y - 18 * r, 3, 36 * r, flash);
    box(c, x - 5 * r, y - 4 * r, 10 * r, 8 * r, '#fffadb');
    for (let a = -10; a < 10; a++) box(c, x + a * r, y - a * r, 2, 2, '#fffadb');
  }
}

// A short trail follows the actual outer edge of each weapon.
function arc(c: C, t: number, hit: number, edge: (t: number) => number[]) {
  if (t < hit - 130 || t > hit + 70) return;
  const end = Math.min(t, hit), start = t - 100;
  let [x,y] = edge(start);
  for (let m = start + 5; m <= end; m += 5) {
    const [u,v] = edge(m), p = (m - start) / 100;
    for (let k = 0; k < 5; k++) {
      const r = 1 + round(p * 2);
      box(c, x + k * .2 * (u-x), y + k * .2 * (v-y), r, r, p < .4 ? '#fff8c23f' : '#fff6c9b8');
    }
    x=u; y=v;
  }
}
// WebKit can defer a draw until the next paint. Keep each source immutable.
function stamp(c: C, b: PixelBuffer, x: number, y: number, mirror = false) {
  const scratch = toCanvas(b);
  c.save();
  if (mirror) c.scale(-1, 1);
  c.drawImage(scratch, 0, 0, b.w, b.h, round((mirror ? -x : x) - b.w / 2), round(y - (b.h === 124 ? baseline : b.h/2)), b.w, b.h);
  c.restore();
}

function render(c: C, t: number, film: Duel) {
  const { actors, loose, helmAt, crown, cut, grip, edge } = film;
  yard(c, t, arena);
  const { left, right, bx, tx, a } = actors(t);
  const parts = loose(t);
  shade(c, bx, ground, 23); shade(c, tx, ground, 22);
  if (parts.arm) shade(c, parts.arm.x, 134, 13);
  if (parts.helmet) shade(c, helmAt(t).x, 132, 14);
  if (parts.weapon) shade(c, parts.weapon.x + 14, ground, 18);
  spatter(c, t, true, cut);
  if (parts.shield) {
    shade(c, parts.shield.x, 132, 11);
    stamp(c, parts.shield.art, parts.shield.x, parts.shield.y);
  }
  arc(c, t, CUT, time => edge(time, true));
  for (const hit of [HIT, HELM]) arc(c, t, hit, time => edge(time, false));
  const closer = t >= 595 && t <= 1180;
  if (!closer) stamp(c, right, tx, ground, true);
  stamp(c, left, bx, ground);
  if (parts.weapon) stamp(c, parts.weapon.art, parts.weapon.x, parts.weapon.y);
  if (parts.arm) stamp(c, parts.arm.art, parts.arm.x, parts.arm.y);
  if (closer) stamp(c, right, tx, ground, true);
  if (parts.helmet) stamp(c, parts.helmet.art, parts.helmet.x, parts.helmet.y);
  spatter(c, t, false, cut);
  if (t > 955) {
    for (const start of [970,1110,1250,1420,1660,1930,2260,2840,3300,3900,4390]) {
      const p = (t-start)/280;
      if (p < 0 || p > 1) continue;
      box(c, bx + a.shoulder[0] - 6, (ground + a.shoulder[1]+11) * (1-p*p) + ground*p*p, 2, 3, '#b61429');
    }
  }
  for (const [ms,x] of [[780,tx+11],[1050,bx],[1285,grip[0]+18],[1450,48],[2860,bx+9],[3160,tx],[3700,bx+9],[4110,tx],[4395,helmAt(t).x]]) smoke(c,x,t-ms);
  sparks(c, ...cut, t-CUT, true);
  sparks(c, 182, 104, t-HIT);
  sparks(c, crown[0]-9, crown[1], t-HELM);
}

const cache = new Map<number, HTMLCanvasElement>();
let active: Cast | undefined, fight: Duel, arena: ReturnType<typeof prepare>;
export function paint(c: C, ms: number, calm: boolean, cast: Cast) {
  if (active !== cast) {
    cache.clear();
    fight = duel(cast); active = cast;
    const { rival } = fight;
    arena = prepare(dressed(cast.house,cast.figure.look.pattern),dressed(rival.house),cast.figure.look.emblem,rival.look.emblem);
  }
  const t = Math.min(END, Math.max(0, Math.floor(ms / STEP) * STEP));
  let picture = cache.get(t);
  if (!picture) {
    picture = document.createElement('canvas');
    picture.width = 320; picture.height = 160;
    render(picture.getContext('2d')!, t, fight);
    cache.set(t, picture);
  }
  c.imageSmoothingEnabled = false;
  const age = t - (t >= HELM ? HELM : t >= HIT ? HIT : CUT);
  const shake = calm || age < 0 || age > 150 ? 0 : round(3 * Math.cos(age/14) * (1-age/150));
  const zoom = calm ? 0 : 12 * (ease(t, 460, 865)-ease(t, 1690, 2380)) + 6 * (ease(t, 2640, 3060)-ease(t, 3780, 4260));
  const inset = 4 + 2 * round(zoom);
  const x = inset - round(zoom * .74) + shake;
  c.drawImage(picture, x, inset / 2 + round(zoom*.43) - Math.trunc(shake/2), 320 - 2*inset, 160-inset, 0, 0, 640, 320);
}
