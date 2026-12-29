// src/art/knights/village/grounds.ts — what stands on a plot once it is a showground: tents, the lists, a ring, butts, a castle made of
// planks, stands and a kitchen, each on its own tiles so that a half-built one still looks meant. What they do is src/knights/grounds/.
import { mix, noise2, PixelBuffer, shade } from '../../pixel';
import { HOUSE_IDS, livery, type Livery } from '../palette';
import { flagArt } from './decor';
import { cornerOf, drawOrder, type Drawn } from './layout';
import { fence, flagpole, gableU, Lot, MEDIEVAL as M, place, planks, prop, thatch, walls, type LotArt, type LotPainter } from './parts';
import type { Season } from './seasons';

export const GROUND_SITES = ['field', 'lists', 'ring', 'butts', 'castle', 'track', 'stands', 'grandstand', 'kitchens'] as const;
export type GroundSite = (typeof GROUND_SITES)[number];
/** Where each goes on a plot of five tiles by five, counted from its back corner. The tents go wherever nothing else does, one to a tile. */
export const SITE_SPOTS = {
  castle: { x: 0, y: 0, w: 2, h: 2 }, stands: { x: 2, y: 0, w: 3, h: 1 }, grandstand: { x: 2, y: 0, w: 3, h: 1 }, lists: { x: 2, y: 1, w: 3, h: 1 },
  butts: { x: 0, y: 2, w: 1, h: 2 }, ring: { x: 1, y: 2, w: 2, h: 2 }, kitchens: { x: 3, y: 2, w: 1, h: 2 }, track: { x: 0, y: 0, w: 5, h: 5 },
} as const;
/** Seven houses, seven tents. */
export const TENT_SPOTS = [[4, 2], [4, 3], [4, 4], [3, 4], [2, 4], [1, 4], [0, 4]] as const;

const TARGET = ['.wwww.', 'wrrrrw', 'wrwwrw', 'wrwwrw', 'wrrrrw', '.wwww.'], PARROT = ['.gg..', 'gkgr.', 'yggg.', '.gGgg', '..ggg'];
const POT = ['k....k', 'kkkkkk', 'kKkkkk', 'kkkkkk', '.kkkk.', '.f.f..'];
type On = (paint: (l: LotPainter) => void) => void;
const SAND = M.sand, SAND_DARK = M.sandDark;

/** A small bell tent, striped in the colours of whoever sleeps in it. */
function bell(l: LotPainter, u: number, v: number, c: Livery): void {
  const r = 10, z = 20, ring = Array.from({ length: 13 }, (_, i) => { const a = (-45 + i * 15) * (Math.PI / 180); return [u + Math.cos(a) * r, v + Math.sin(a) * r] as const; });
  for (let i = 0; i + 1 < ring.length; i++) { const [a, b] = [ring[i]!, ring[i + 1]!], cloth = Math.floor(i / 2) % 2 ? 0xf6ecd6 : c.cloth[2]; l.poly([[a[0], a[1], 0], [b[0], b[1], 0], [u, v, z]], i < 6 ? shade(cloth, 0.84) : cloth); }
  l.poly([[u + 1, v + r, 0], [u + 5, v + r - 1, 0], [u + 1.5, v + r * 0.45, 11]], 0x3b2a2a); l.dot(u, v, z + 1, 0xf4cf62);
}
const benches = (on: On, c: Livery, rows: number): void => on((l) => { for (let i = 0; i < rows; i++) { const v = 4 + i * 6, z = (rows - i) * 6; l.box(4, v, 92, v + 6, 0, z, { top: 0xcf9c68, left: i === rows - 1 ? c.cloth[2] : M.plank, right: M.timber }, { left: (a, k) => (k > z - 2 ? M.plank : Math.floor(a / 6) % 2 ? c.cloth[2] : 0xf6ecd6) }); } });

const SITES: Readonly<Record<Exclude<GroundSite, 'field'>, (lot: Lot, on: On) => void>> = {
  lists(lot, on) {
    lot.yard(1, 3, 95, 30, SAND, SAND_DARK);
    on((l) => l.box(6, 15, 90, 17, 0, 9, { top: 0xf6ecd6, left: lot.c.cloth[2], right: M.timber }, { left: (a) => (Math.floor(a / 7) % 2 ? 0xf6ecd6 : lot.c.cloth[2]) }));
    for (const u of [3, 93]) flagpole(lot, u, 16, 0, 26);
  },
  ring(lot, on) {
    lot.yard(3, 3, 61, 61, SAND, SAND_DARK);
    on((l) => fence(l, [[6, 6], [58, 6]], M.plank, 9)); on((l) => fence(l, [[6, 6], [6, 58]], M.plank, 9));
    place(lot, 'rack', 32, 26); on((l) => prop(l, ['.s.', 'sss', '.s.', '.w.'], { s: 0xc3cbd9, w: M.timber }, 40, 40));
    // The gate is the gap in the near side.
    on((l) => fence(l, [[6, 58], [24, 58]], M.plank, 9)); on((l) => fence(l, [[40, 58], [58, 58]], M.plank, 9)); on((l) => fence(l, [[58, 6], [58, 58]], M.plank, 9));
  },
  butts(_lot, on) {
    for (const u of [4, 18]) on((l) => { l.box(u, 6, u + 10, 11, 0, 17, { top: mix(M.straw, 0xffffff, 0.35), left: M.straw, right: shade(M.straw, 0.84) }); const q = l.p(u + 5, 11, 9); l.buf.sprite(TARGET, { w: 0xfaf3e2, r: 0xd2403a }, Math.round(q.x) - 3, Math.round(q.y) - 3); });
    on((l) => { l.line([16, 38, 0], [16, 38, 46], M.plank); l.line([17, 38, 0], [17, 38, 46], M.timber); prop(l, PARROT, { g: 0x3f9a4a, G: 0x8bd062, k: 0x1b1a28, r: 0xd8433f, y: 0xf4cf62 }, 16, 38, 45); });
    on((l) => l.line([4, 56, 1], [28, 56, 1], 0xf6ecd6));
  },
  castle(lot, on) {
    lot.yard(3, 3, 62, 62);
    const wood = 0xa8764a, wall = (l: LotPainter, u0: number, v0: number, u1: number, v1: number, h: number): void => { walls(l, { u0, v0, u1, v1, h }, wood, planks); l.top(u0, v0, u1, v1, h, 0xcf9c68); };
    const tower = (u: number, v: number): void => on((l) => { wall(l, u, v, u + 14, v + 14, 30); for (const [a, b] of [[0, 0], [9, 0], [0, 9], [9, 9]] as const) l.box(u + a, v + b, u + a + 5, v + b + 5, 30, 35, { top: 0xe6c794, left: wood, right: shade(wood, 0.74) }); });
    tower(8, 8); on((l) => wall(l, 22, 12, 44, 18, 20)); on((l) => wall(l, 12, 22, 18, 44, 20)); tower(44, 8); tower(8, 44); on((l) => wall(l, 48, 22, 54, 44, 20));
    on((l) => { wall(l, 22, 48, 44, 54, 20); l.wallV(54, 28, 38, 0, 14, 0x3b2a2a); for (const u of [30, 33, 36]) l.wallV(54, u, u + 1, 0, 14, M.iron); }); tower(44, 44);
    flagpole(lot, 51, 51, 35, 52);
  },
  stands: (lot, on) => benches(on, lot.c, 3),
  grandstand(lot, on) {
    on((l) => { for (const u of [5, 34, 62, 91]) l.line([u, 3, 0], [u, 3, 46], M.timber); });
    benches(on, lot.c, 4);
    on((l) => { for (const u of [5, 34, 62, 91]) l.line([u, 26, 0], [u, 26, 34], M.timber); });
    on((l) => { for (let u = 2; u < 94; u += 8) l.poly([[u, 1, 47], [u + 8, 1, 47], [u + 8, 28, 35], [u, 28, 35]], (u - 2) % 16 ? 0xf6ecd6 : lot.c.cloth[2]); for (let u = 2; u < 94; u += 8) l.poly([[u, 28, 35], [u + 8, 28, 35], [u + 4, 28, 30]], (u - 2) % 16 ? lot.c.cloth[2] : 0xf6ecd6); });
    flagpole(lot, 3, 2, 46, 62); flagpole(lot, 93, 2, 46, 62);
  },
  kitchens(lot, on) {
    const b = { u0: 4, v0: 3, u1: 22, v1: 34, h: 14 };
    lot.yard(3, 30, 30, 62); lot.shadow(b);
    on((l) => { walls(l, b, M.plank, planks); for (const v of [6, 16, 26]) l.wallU(b.u1, v, v + 7, 0, 10, 0x3b2a2a); gableU(l, b, 10, M.thatch, M.plank, thatch, 3); });
    on((l) => { for (const [u, v] of [[8, 46], [24, 46]] as const) l.line([u, v, 0], [u, v, 14], M.timber); l.line([8, 46, 14], [24, 46, 14], M.timber); prop(l, POT, { k: 0x3a3e50, K: 0x7d8398, f: 0xff9a2e }, 16, 46, 1); });
    place(lot, 'barrel', 7, 58); place(lot, 'crate', 26, 58); lot.mark('smoke', 16, 46, 12);
  },
  track(lot, on) {
    const { U, V } = lot, out = (u: number, v: number, m: number): boolean => { const a = Math.max(0, Math.abs(u - U / 2) - 24), b = Math.max(0, Math.abs(v - V / 2) - 24); return Math.hypot(a, b) < 50 - m; };
    lot.iso.top(4, 4, U - 4, V - 4, 0, 0, (u, v, x, y) => (out(u, v, 0) && !out(u, v, 24) ? (noise2(x, y, 481) < 0.12 || Math.abs(Math.hypot(u - U / 2, v - V / 2) % 9) < 1 ? SAND_DARK : SAND) : lot.look.grass.mid));
    on((l) => l.box(U / 2 - 26, V / 2 - 3, U / 2 + 26, V / 2 + 3, 0, 8, { top: 0xf6ecd6, left: lot.c.cloth[2], right: M.timber }, { left: planks(lot.c.cloth[2]) }));
    for (const u of [U / 2 - 26, U / 2 + 26]) flagpole(lot, u, V / 2, 8, 30);
    for (const [u, v] of [[14, 14], [U - 14, 14], [14, V - 14], [U - 14, V - 14]] as const) place(lot, 'hay', u, v);
  },
};

/** One of them. While it is going up it is string, planks, and somebody's hat. */
export function siteArt(id: Exclude<GroundSite, 'field'>, c: Livery, season: Season = 'summer', building = false): LotArt {
  const { w, h } = SITE_SPOTS[id], lot = new Lot(w, h, c, season), on: On = (paint) => lot.layer(paint);
  if (!building) { SITES[id](lot, on); return lot.finish(); }
  on((l) => fence(l, [[4, 4], [lot.U - 4, 4], [lot.U - 4, lot.V - 4], [4, lot.V - 4], [4, 4]], 0xf6ecd6, 5));
  on((l) => { for (const [v, z] of [[10, 0], [15, 0], [12.5, 4]] as const) l.box(8, v, 26, v + 4, z, z + 4, { top: 0xcf9c68, left: M.plank, right: 0xe6c794 }); });
  place(lot, 'crate', 22, 26);
  return lot.finish();
}
/** One tile with a tent on it. `n` is whose: 0 to 6, in the order of the houses. */
export function tentSiteArt(n: number, yours: Livery, season: Season = 'summer', building = false): LotArt {
  const lot = new Lot(1, 1, yours, season), whose = livery(HOUSE_IDS.filter((id) => livery(id).cloth[2] !== yours.cloth[2])[n % (HOUSE_IDS.length - 1)]!);
  if (building) lot.layer((l) => { l.line([16, 16, 0], [16, 16, 18], M.timber); prop(l, ['.cc.c..', 'cCcccc.', 'ccccccc'], { c: whose.cloth[2], C: whose.cloth[3] }, 16, 22); }); else lot.layer((l) => bell(l, 16, 15, whose));
  return lot.finish();
}

export interface SiteOnPlot { site: GroundSite; building: boolean }
export interface SitePart { key: string; x: number; y: number; w: number; h: number; paint(c: Livery, season: Season): LotArt }
/** Everything on a plot, as things to stand on tiles. */
export function siteParts(sites: readonly SiteOnPlot[]): SitePart[] {
  // The bigger stands go up round the first ones.
  const grand = sites.find((s) => s.site === 'grandstand'), shown = sites.filter((s) => !(s.site === 'stands' && grand && !grand.building) && !(s.site === 'grandstand' && s.building));
  return shown.flatMap(({ site, building }): SitePart[] => (site === 'field' ? TENT_SPOTS.map(([x, y], n) => ({ key: `tent${n}/${building}`, x, y, w: 1, h: 1, paint: (c: Livery, season: Season) => tentSiteArt(n, c, season, building) }))
    : [{ key: `${site}/${building}`, ...SITE_SPOTS[site], paint: (c: Livery, season: Season) => siteArt(site, c, season, building) }]));
}

/** The whole plot by itself, for the page about it. */
export function groundsArt(c: Livery, sites: readonly SiteOnPlot[], season: Season = 'summer'): PixelBuffer {
  const lawn = new Lot(5, 5, c, season), LIFT = 40;
  lawn.lawn(); lawn.layer((l) => fence(l, [[3, 157], [3, 3], [157, 3]]));
  const base = lawn.finish(), out = new PixelBuffer(320, 160 + LIFT), o = cornerOf({ gx: 0, gy: 0 });
  out.blit(base.buf, 160 - base.x, LIFT - base.y);
  const parts = siteParts(sites).map((p): Drawn & { art: LotArt } => { const art = p.paint(c, season), at = cornerOf({ gx: p.x, gy: p.y }), left = 160 + at.x - o.x - art.x, top = LIFT + at.y - o.y - art.y; return { gx: p.x, gy: p.y, w: p.w, h: p.h, left, top, right: left + art.buf.w, bottom: top + art.buf.h, art }; });
  const flag = flagArt(c, 0);
  for (const p of drawOrder(parts)) { out.blit(p.art.buf, p.left, p.top); for (const m of p.art.moving) if (m.kind === 'flag') out.blit(flag.buf, p.left + m.x - flag.x, p.top + m.y - flag.y); }
  return out;
}
