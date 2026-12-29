// The race on screen: the whole track in the village's own 2:1 view. Rules are in rules.ts.
import { bareheaded, FALL_SIZE, fallFrame, figureFrame, horseFrame, HOUSES as LIVERIES, KNIGHTS, livery, SIZES, type Figure, type HouseId, type State } from '../../../../src/art/knights';
import { cow, ISO_SIZE, isoHorseFrame, pig, standard, supporter, oak, shrub } from '../../../../src/art/knights/iso';
import { Brush, type Vec } from '../../../../src/art/knights/brush';
import { CREAM, GOLD, IRON, WOOD, STEEL, type Ramp } from '../../../../src/art/knights/palette';
import { PixelBuffer } from '../../../../src/art/pixel';
import { CLIPS, nextFrame } from '../../../../src/art/knights/clips';
import { makeRecruit } from '../../../../src/knights/people';
import { FrameCache, toCanvas } from '../../../../src/knights/joust/canvas';
import { Particles } from '../../../../src/knights/joust/particles';
import { bars, BARS, cart, corner, pace, dice, HOUSES, order, over, SLOTS, start, straight, T as RULES, turnout, TURNS, type Build, type C, type Cart, type Ev, type Race, type S, type Slot } from './rules';
import { SQUAD, squad, bondOf, between } from '../squad';
import { note, type Note, type Prep, type Scene, type Tag } from '../stage';

type Ctx = CanvasRenderingContext2D; type Key = readonly [number, number];
export const W = 868, H = 466, CX = 456, CY = 264;
const A = 215, R = 118, P = 4 * A + 2 * Math.PI * R, GX = 0.8, GY = 0.4, OUT = 60, IN = 52, TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
const ease = (keys: readonly Key[], t: number): number => { let a = keys[0]!; for (const k of keys) { if (t < k[0]) { const p = clamp((t - a[0]) / (k[0] - a[0] || 1)); return a[1] + (k[1] - a[1]) * p * p * (3 - 2 * p); } a = k; } return a[1]; };
const flatXY = (u: number, v: number): [number, number] => [CX + (u - v) * GX, CY + (u + v) * GY];
interface Spot { u: number; v: number; th: number }
/** Where on the track: `s` along its middle line, `lane` out from it. Angles are on the ground. */
export function spot(s: number, lane: number): Spot {
  const q = ((s % P) + P) % P, c = Math.PI * R, r = R + lane;
  if (q < 2 * A) return { u: -A + q, v: r, th: 0 };
  if (q < 2 * A + c) { const f = (q - 2 * A) / R; return { u: A + r * Math.sin(f), v: r * Math.cos(f), th: -f }; }
  if (q < 4 * A + c) return { u: A - (q - 2 * A - c), v: -r, th: -Math.PI };
  const f = (q - 4 * A - c) / R; return { u: -A - r * Math.sin(f), v: -r * Math.cos(f), th: -Math.PI - f };
}
const frames = new FrameCache(2400), bits = new Particles();
const css = (h: HouseId): string => `#${LIVERIES[h].cloth.toString(16).padStart(6, '0')}`;
const at = (o: Spot, f: number, n: number, z: number): Vec => { const c = Math.cos(o.th), s = Math.sin(o.th), [x, y] = flatXY(o.u + f * c - n * s, o.v + f * s + n * c); return [x, y - z]; };

// ── Who is racing ───────────────────────────────────────────────────────────
interface Look { lord: string; short: string; colour: HouseId; heavy?: boolean; light?: boolean; fit?: Build['fit'] }
export const RIVALS: Record<string, Look> = {
  soup: { lord: 'Lady Marrowfat', short: 'Marrowfat', colour: 'lionheart' }, hedge: { lord: 'Lord Grubb', short: 'Grubb', colour: 'rusty-hedge' }, cows: { lord: 'Lady Catchpole', short: 'Catchpole', colour: 'emerald' }, noon: { lord: 'Lord Lull', short: 'Lull', colour: 'silverwind' },
  bills: { lord: 'Lady Strake', short: 'Strake', colour: 'royal-guard' }, moon: { lord: 'Lord Oddwick', short: 'Oddwick', colour: 'shadow' }, blunt: { lord: 'Lady Blunt', short: 'Blunt', colour: 'dragon' },
};
const YOU: Look = { lord: 'You', short: 'You', colour: 'lastlight-teal' };
interface Rig { id: string; look: Look; crew: [Figure, Figure]; horse: Figure; gap: Key[]; lane: Key[]; home: number; dead?: { t: number; at: Spot; laneIn: boolean }; jolt: number; pips: number; of: number; gone: boolean; swing: number }
const recruit = (seed: number): Figure => { const { look, mount } = makeRecruit(seed); return { look, mount }; }, made = new Map<string, Figure>();
const COAT = { sprint: 'white', stay: 'bay', heavy: 'black' } as const, HOLDS = { pole: 'spear', axe: 'axe', net: 'net', shield: 'mace' } as const;
/** The same person, with what they were given in their hands. */
const armed = (who: Figure, key: string, w: Build['weapon'] | null): Figure => { let f = made.get(key + w); if (!f) { const { shield, ...look } = who.look; void shield; made.set(key + w, f = { ...who, look: { ...look, weapon: w ? HOLDS[w] : 'dagger', ...(w === 'shield' ? { shield: 'tower' as const } : {}) } }); } return f; };
const dressed = (look: Look, b: Build): Look => ({ ...look, heavy: b.cart === 'war', light: b.cart === 'light', fit: b.fit }), pip = (h: number): number => Math.ceil(h / 3);
const beast = (b: Build): Figure => { const k = `horse${b.horses}`; let f = made.get(k); if (!f) made.set(k, f = { ...KNIGHTS.torra, mount: { coat: COAT[b.horses] } }); return f; };

// ── What you choose, in words ───────────────────────────────────────────────
export const NAMES: Record<Slot, Record<string, [string, string]>> = {
  cart: { light: ['Light', 'Fast, and turns on a coin. Comes apart early.'], racer: ['Racer', 'Good at nothing, bad at nothing.'], war: ['War cart', 'Slow and heavy. Very hard to break.'] },
  horses: { sprint: ['Sprinters', 'Quickest off the line. Spent by lap three if you push them.'], stay: ['Stayers', 'The same on lap three as on lap one.'], heavy: ['Heavies', 'Slow. Win every shove.'] },
  fit: { beak: ['Iron ram', 'Your rams do nearly twice the damage.'], spikes: ['Spiked hubs', 'Anyone who touches you gets chewed up.'], sides: ['High sides', 'Nearly half the pole hits miss your crew.'], axle: ['Wide axle', 'Half as many wrecked corners. Easier to ram.'] },
  weapon: { pole: ['Long pole', 'Knocks people out of their carts.'], axe: ['Axe', 'Breaks the cart, not the crew.'], net: ['Net', 'One throw. Tangles somebody’s wheels.'], shield: ['Tower shield', 'Stops half of what comes at you. Never hits back.'] },
  order: { inside: ['Take the inside', 'Shortest way round, and the wall is right there.'], hunt: ['Hunt them', 'Go for whoever is nearest.'], save: ['Save the horses', 'Wide until halfway, then everything.'] },
};
const ORDER = { inside: 'takes the inside', hunt: 'hunts', save: 'starts slow' };

// ── Art ─────────────────────────────────────────────────────────────────────
const STEPS = 24, quant = (th: number): number => ((Math.round((th / TAU) * STEPS) % STEPS) + STEPS) % STEPS;
interface Two { back: HTMLCanvasElement; front: HTMLCanvasElement }
function chariot(look: Look, q: number, step: number, wheels: number): Two {
  const key = `c${look.colour}${look.fit}${look.heavy ? 'h' : look.light ? 'l' : ''}${q}-${step}-${wheels}`, th = (q / STEPS) * TAU, c = Math.cos(th), s = Math.sin(th), { cloth, trim } = livery(look.colour), lay = [new Brush(110, 96, 55, 66), new Brush(110, 96, 55, 66)] as const;
  const pr = (f: number, n: number, z: number): Vec => { const u = f * c - n * s, v = f * s + n * c; return [(u - v) * GX, (u + v) * GY - z]; }, deep = (f: number, n: number): number => f * c - n * s + f * s + n * c;
  const get = (side: 0 | 1): HTMLCanvasElement => frames.get(key + side, () => {
    const b = lay[side], face = (f: number, n: number, draw: (b: Brush) => void): void => { if ((deep(f, n) > 0 ? 1 : 0) === side) draw(b); }, quad = (r: Ramp, t: 0 | 1 | 2 | 3, ...p: Vec[]): void => { b.poly(r, t, ...p.flat()); };
    const wheel = (n: number): void => face(-2, n * 3, () => { if (wheels === 1 && n < 0) { b.limb(WOOD, pr(-2, n, 9), pr(-6, n * 1.3, 0), 1.4); b.stamp(); return; } const p = (a: number, r: number): Vec => pr(-2 + Math.cos(a) * r, n, 11 + Math.sin(a) * r); for (let i = 0; i < 16; i++) b.limb(WOOD, p((i / 16) * TAU, 9.6), p(((i + 1) / 16) * TAU, 9.6), 1.5); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI + step * 0.26; b.limb(WOOD, p(a, 9), p(a + Math.PI, 9), 0.8); } b.stamp(); b.ball(GOLD, ...pr(-2, n * 1.12, 11), 2.4); b.stamp(); if (look.fit === 'spikes') for (const a of [0, 1, 2]) { b.limb(STEEL, pr(-2 + Math.cos(a * 2.1 + step) * 3, n * 1.1, 11 + Math.sin(a * 2.1 + step) * 3), pr(-2 + Math.cos(a * 2.1 + step) * 5, n * 2.05, 11 + Math.sin(a * 2.1 + step) * 4), 1.6, 0.4); b.stamp(); } });
    const tall = (look.heavy ? 32 : look.light ? 21 : 27) + (look.fit === 'sides' ? 9 : 0), wall = (f0: number, n0: number, h0: number, f1: number, n1: number, h1: number, tone: 0 | 1 | 2 | 3): void => face((f0 + f1) / 2, (n0 + n1) / 2, () => { quad(look.heavy ? IRON : cloth, tone, pr(f0, n0, 7), pr(f1, n1, 7), pr(f1, n1, h1), pr(f0, n0, h0)); b.stamp(); const a = pr(f0, n0, h0), z = pr(f1, n1, h1), a2 = pr(f0, n0, h0 - 1), z2 = pr(f1, n1, h1 - 1); b.line(trim[3], ...a, ...z); b.line(trim[2], ...a2, ...z2); const m = pr((f0 + f1) / 2, (n0 + n1) / 2, (h0 + h1) / 4 + 6); if (h0 > 20 && h1 > 20) { b.ball(look.heavy ? cloth : trim, m[0], m[1], 3.4, 4); } b.stamp(null); });
    if (side === 0) { quad(WOOD, 1, pr(-15, -12, 7), pr(13, -12, 7), pr(13, 12, 7), pr(-15, 12, 7)); b.stamp(); }
    const nearFirst = (look.fit === 'axle' ? [-20, 20] : [-14, 14]).sort((x, y) => deep(-2, x) - deep(-2, y));
    if (side === 0) wheel(nearFirst[0]!);
    const lit = (f: number, n: number): 1 | 2 | 3 => { const x = (f * c - n * s - (f * s + n * c)); return x < -4 ? 3 : x > 6 ? 1 : 2; };
    const walls: [number, number, number, number, number, number, 0 | 1 | 2 | 3][] = [[-14, -12, 13, 9, -12, tall - 4, lit(0, -9)], [-14, 12, 13, 9, 12, tall - 4, lit(0, 9)], [9, -12, tall - 4, 16, -5, tall, lit(9, -7)], [9, 12, tall - 4, 16, 5, tall, lit(9, 7)], [16, -5, tall, 16, 5, tall, lit(9, 0)]];
    for (const w of walls.sort((x, y) => deep((x[0] + x[3]) / 2, (x[1] + x[4]) / 2) - deep((y[0] + y[3]) / 2, (y[1] + y[4]) / 2))) wall(...w);
    face(24, 0, () => { b.limb(WOOD, pr(16, 0, 10), pr(44, 0, 17), 1.4); b.stamp(); if (look.fit === 'beak') { b.limb(IRON, pr(15, 0, 20), pr(36, 0, 14), 4.4, 1.2); b.stamp(); b.ball(STEEL, ...pr(17, 0, 20), 3.4); b.stamp(); } });
    if (side === 1) wheel(nearFirst[1]!);
    return b.out;
  });
  return { back: get(0), front: get(1) };
}
const clipFrame = (state: State, t: number): number => { const h = CLIPS[state].hold; let f = 0, left = t; for (let i = 0; i < 600; i++) { if (left < h[f]!) return f; left -= h[f]!; f = nextFrame(state, f); } return f; };
const cycle = (state: State, t: number): number => { const all = CLIPS[state].hold.reduce((a, b) => a + b, 0); return clipFrame(state, ((t % all) + all) % all); };
const id = new WeakMap<Figure, number>(); let ids = 0; const idOf = (f: Figure): number => { let n = id.get(f); if (n === undefined) id.set(f, n = ids++); return n; };
const foot = (who: Figure, house: HouseId, state: State, f: number): HTMLCanvasElement => frames.get(`p${idOf(who)}${house}${state}${f}`, () => figureFrame(who, { house, state, frame: f, mode: 'foot' }));
const fallen = (who: Figure, house: HouseId, f: number): HTMLCanvasElement => frames.get(`f${idOf(who)}${house}${f}`, () => fallFrame(bareheaded(who), house, f));
/** Six ways to see a horse: four diagonals, and side on for the moments between. */
function horseAt(ctx: Ctx, who: Figure, house: HouseId, o: Spot, f: number, x: number, y: number): void {
  const deg = ((-o.th * 180) / Math.PI + 3600) % 360, side = Math.abs(deg - 45) < 17 || Math.abs(deg - 225) < 17, flip = side ? deg > 135 : (deg > 45 && deg < 135) || (deg >= 225 && deg < 315), head = deg > 45 && deg < 225 ? 'away' : 'toward', e = who.look.emblem;
  const c = side ? frames.get(`hs${idOf(who)}${house}${f}`, () => horseFrame(who.mount.coat, 'lanceCharge', f, house, e)) : frames.get(`h${idOf(who)}${house}${head}${f}`, () => isoHorseFrame(who.mount.coat, head, 'lanceCharge', f, house, e)), size = side ? SIZES.mounted : ISO_SIZE;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (flip) ctx.scale(-1, 1); ctx.drawImage(c, -size.x, -size.y); ctx.restore();
}
const person = (ctx: Ctx, c: HTMLCanvasElement, size: { x: number; y: number }, x: number, y: number, left: boolean): void => { ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (left) ctx.scale(-1, 1); ctx.drawImage(c, -size.x, -size.y); ctx.restore(); };
const wreckArt = (house: HouseId, seed: number): HTMLCanvasElement => frames.get(`w${house}${seed}`, () => { const b = new Brush(110, 70, 55, 44), { cloth, trim } = livery(house); 
  b.ball(WOOD, 24, 8, 13, 6); b.stamp(); b.ball(LEATHERISH, 24, 7, 9.5, 4); b.stamp(null); b.limb(WOOD, [15, 8], [33, 7], 1); b.limb(WOOD, [24, 2], [24, 13], 1); b.stamp();
  b.limb(WOOD, [-34, 10], [2, -2], 2); b.stamp(); b.at(-8, 0, -24, () => { b.poly(cloth, (x) => (x < 0 ? 3 : 2), -20, 4, 14, 6, 10, -18, -4, -22, -18, -14); b.stamp(); b.line(trim[3], -18, -14, -4, -22, 10, -18); b.stamp(null); });
  b.limb(WOOD, [-12, 14], [20, -20], 1.5); b.stamp(); b.limb(WOOD, [-2, 4], [-18, -24], 1.3, 0.7); b.stamp(); for (let i = 0; i < 5; i++) { b.limb(WOOD, [-30 + i * 13, 16 - (i % 2) * 5], [-22 + i * 13, 18 - (i % 3) * 5], 1); b.stamp(); } return b.out; });
const LEATHERISH: Ramp = [0x6a4a2a, 0x8d6a40, 0xb28b56, 0xc9a26a, 0xd8b880];

function ground(houses: readonly HouseId[]): { base: HTMLCanvasElement; ruts: HTMLCanvasElement; spine: HTMLCanvasElement; front: HTMLCanvasElement; crowd: [HTMLCanvasElement, HTMLCanvasElement] } {
  const sheet = (draw: (g: Ctx) => void): HTMLCanvasElement => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; draw(g); return c; };
  const rnd = dice(77), oval = (g: Ctx, r: number, fill: string, dy = 0): void => { g.fillStyle = fill; g.beginPath(); for (let i = 0; i <= 160; i++) { const o = spot((i / 160) * P, r - R), [x, y] = flatXY(o.u, o.v); if (i) g.lineTo(x, y + dy); else g.moveTo(x, y + dy); } g.closePath(); g.fill(); };
  const base = sheet((g) => {
    g.fillStyle = '#6f9f45'; g.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { g.fillStyle = ['#638f3d', '#7cae4e', '#5a8537'][Math.floor(rnd() * 3)]!; g.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * H), 2 + Math.floor(rnd() * 3), 1); }
    oval(g, R + OUT + 9, '#4f7432', 3); oval(g, R + OUT + 6, '#7a5a3a'); oval(g, R + OUT, '#c39a62'); oval(g, R + 8, '#bb9059'); oval(g, R - 20, '#b18650'); oval(g, R - IN, '#8a6a44'); oval(g, R - IN - 4, '#79a94b');
    for (let i = 0; i < 5200; i++) { const o = spot(rnd() * P, -IN + 4 + rnd() * (IN + OUT - 8)), [x, y] = flatXY(o.u, o.v); g.fillStyle = ['#d3ad76', '#a97f4a', '#cda56c', '#9a7242'][Math.floor(rnd() * 4)]!; g.fillRect(Math.round(x), Math.round(y), 1 + Math.floor(rnd() * 4), 1); }
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const [x, y] = flatXY(j * 7 + 40, R - IN + 4 + i * 12.4), b = (i + j) % 2; g.fillStyle = b ? '#f4ead2' : '#33293a'; g.beginPath(); const c = [[0, 0], [7, 0], [7, 12.4], [0, 12.4]].map(([a, d]) => [x + (a! - d!) * GX, y + (a! + d!) * GY]); c.forEach(([a, d], n) => (n ? g.lineTo(a!, d!) : g.moveTo(a!, d!))); g.fill(); }
  });
  const spine = sheet((g) => { const w = 15, h = 11, pts = (z: number, grow = 0): [number, number][] => [[-A - 26 - grow, -w - grow], [A + 26 + grow, -w - grow], [A + 26 + grow, w + grow], [-A - 26 - grow, w + grow]].map(([u, v]) => { const [x, y] = flatXY(u!, v!); return [x, y - z]; }), poly = (p: [number, number][], fill: string): void => { g.fillStyle = fill; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
    const lo = pts(0), hi = pts(h); poly([lo[3]!, lo[2]!, hi[2]!, hi[3]!], '#8d8296'); poly([lo[1]!, lo[2]!, hi[2]!, hi[1]!], '#6b6177'); poly(hi, '#cfc6c4'); poly(pts(h, -4), '#b7adb0');
    for (let u = -A - 14; u < A + 26; u += 18) { const [x, y] = flatXY(u, w); g.fillStyle = '#6f657c'; g.fillRect(Math.round(x), Math.round(y - h), 1, h); }
    const put = (p: { buf: PixelBuffer; x: number; y: number }, u: number, v = 0, z = h): void => { const [x, y] = flatXY(u, v); g.drawImage(toCanvas(p.buf), Math.round(x) - p.x, Math.round(y - z) - p.y); };
    houses.forEach((hh, i) => put(standard(livery(hh), i % 2 ? 'cross' as never : 'star' as never, 3), -120 + i * 80));
    for (const u of [-A - 16, A + 16]) { const b = new Brush(40, 90, 20, 82); for (const x of [-9, 0, 9]) { b.poly(CREAM, (px) => (px < x - 1 ? 3 : px < x + 2 ? 2 : 1), x - 5, x === 0 ? 3 : 0, x - 3, -44 - (x === 0 ? 8 : 0), x + 3, -44 - (x === 0 ? 8 : 0), x + 5, x === 0 ? 3 : 0); b.stamp(); b.ball(GOLD, x, -47 - (x === 0 ? 8 : 0), 3.6); b.stamp(); b.poly(livery('lionheart').cloth, 2, x - 4.6, -8, x + 4.6, -8, x + 4.2, -14, x - 4.2, -14); b.stamp(null); } put({ buf: b.out, x: 20, y: 82 }, u); }
  });
  const crowd = ([0, 1] as const).map((beat) => sheet((g) => { const buf = new PixelBuffer(W, H), pick = dice(5); const plank = (pts: [number, number][], fill: string): void => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
    const rows = 3, V = -(R + OUT + 12), U = -(A + R + OUT + 12), up = (u: number, v: number, z: number): [number, number] => { const [x, y] = flatXY(u, v); return [x, y - z]; };
    for (let r = rows; r >= 0; r--) { const d = r * 11, z = r * 11; plank([up(-A - 60, V - d, z), up(A + 40, V - d, z), up(A + 40, V - d, z - 14), up(-A - 60, V - d, z - 14)], r % 2 ? '#5d3c2a' : '#6e4932'); plank([up(U - d, -100, z), up(U - d, 118, z), up(U - d, 118, z - 14), up(U - d, -100, z - 14)], r % 2 ? '#7a5238' : '#8a6044');
      if (r === rows) continue; const line = (n: number, f: (i: number) => [number, number]): void => { for (let i = 0; i < n; i++) { const p: [number, number, number] = [pick(), pick(), pick()], loyal = pick() < 0.6, hs = houses[Math.floor(pick() * 4)]!, jump = pick() < 0.55; if (pick() < 0.07) continue; const [x, y] = f(i); supporter(buf, x, y + 6 + pick() * 2, loyal ? livery(hs) : null, p, beat === 1 && jump); } };
      const c = toCanvas(buf); void c; line(37, (i) => up(-A - 52 + i * 13.4, V - d - 5, z + 1)); line(16, (i) => up(U - d - 5, -96 + i * 13.4, z + 1)); g.drawImage(toCanvas(buf), 0, 0); buf.data.fill(0); }
  })) as [HTMLCanvasElement, HTMLCanvasElement];
  const front = sheet((g) => { const b = (R + OUT + 10); g.strokeStyle = '#5a3a28'; for (let i = 0; i <= 62; i++) { const s = -40 + (i / 62) * (2 * A + Math.PI * R * 0.72 + 40), o = spot(s, b - R), [x, y] = flatXY(o.u, o.v), n = spot(s + 11, b - R), [x2, y2] = flatXY(n.u, n.v); g.fillStyle = '#4a2f22'; g.fillRect(Math.round(x) - 1, Math.round(y) - 12, 4, 14); g.fillStyle = '#a5744a'; g.fillRect(Math.round(x) - 1, Math.round(y) - 12, 2, 13); if (i < 62) { for (const [dz, col] of [[9, '#c08d5c'], [8, '#7d5236'], [4, '#c08d5c'], [3, '#7d5236']] as const) { g.strokeStyle = col; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y - dz); g.lineTo(x2, y2 - dz); g.stroke(); } } }
    const put = (p: { buf: PixelBuffer; x: number; y: number }, x: number, y: number): void => { g.drawImage(toCanvas(p.buf), x - p.x, y - p.y); }; put(oak(1), 70, 410); put(shrub(0), 140, 452); put(shrub(1), 800, 440); put(oak(2), 810, 120); });
  return { base, ruts: sheet(() => {}), spine, front, crowd };
}

// ── The film of it ──────────────────────────────────────────────────────────
const GAP = 44, V = 0.2, STRAIGHT = 2 * A * 0.66, LANES = [-30, -4, 22, 46];
interface Body { who: Figure; house: HouseId; from: Vec; to: Vec; t0: number; left: boolean }
interface Pop { x: number; y: number; text: string; good: boolean; t0: number }
export class RaceScene implements Scene {
  title = 'The chariot race'; race!: Race; private rigs: Rig[] = []; private art!: ReturnType<typeof ground>; private t = 0; private d = 0; private phase: 'prep' | 'straight' | 'turn' | 'done' = 'prep';
  private pt = 0; private acts: { at: number; do: () => void }[] = []; private long = 0; private from = 0; private to = 0; private stop = 0; shake = 0; line = ''; private bodies: Body[] = []; private wrecks: { x: number; y: number; house: HouseId; seed: number; o: Spot }[] = []; private loud = -9999; private flecks: Vec[] = []; private pops: Pop[] = []; private nets: { i: number; j: number; t0: number }[] = []; notes: Note[] = []; private known = false; private field: [string, Build][] = [];
  build: Build = { cart: 'racer', horses: 'stay', fit: 'beak', weapon: 'pole', order: 'inside' }; crew: [string, string] = ['cael', 'torra'];
  constructor(private seed: number) { this.reset(seed); }
  reset(seed: number): void { this.seed = seed; this.notes = []; this.line = 'Your chariot. Get it right before the flag, because you can’t shout from the stands.'; this.setUp(); }
  private setUp(): void {
    const seed = this.seed, D = dice(seed * 31 + 5), hs = HOUSES.map((h) => [D(), h] as const).sort((a, b) => a[0] - b[0]).slice(0, 3).map((x) => x[1]), st = (n: number): S => ({ strength: n + D() * 10 - 5, speed: n + D() * 10 - 5, melee: n + D() * 10 - 5, piety: n + D() * 10 - 5, defense: n + D() * 10 - 5 });
    const [a, b] = this.crew.map((k) => squad(k)) as [ReturnType<typeof squad>, ReturnType<typeof squad>], was = this.race && this.phase === 'prep' ? this.d : 0; this.field = hs.map((h) => [h, turnout(D, h, this.build)]);
    this.race = start(seed, [cart(a.stats, b.stats, this.build, undefined, bondOf(a.id, b.id)), ...this.field.map(([h, x]) => cart(st(54), st(54), x, h))]);
    this.rigs = this.race.all.map((c, i) => { const crew: [Figure, Figure] = i ? [recruit(seed * 7 + i * 13), recruit(seed * 11 + i * 17 + 3)] : [a.knight, b.knight], n = i ? `${seed}-${i}` : ''; return { id: c.house ?? 'you', look: dressed(c.house ? RIVALS[c.house]! : YOU, c.b), crew: [armed(crew[0], `d${n || a.id}`, null), armed(crew[1], `s${n || b.id}`, c.b.weapon)], horse: beast(c.b), gap: [[0, [30, -38, 0, -68][i]!]], lane: [[0, LANES[i]!]], home: LANES[i]!, jolt: -9999, pips: pip(c.hull), of: pip(c.full), gone: false, swing: -9999 }; });
    this.art ??= ground(this.rigs.map((r) => r.look.colour)); if (this.known !== true || this.dressedFor !== seed) { this.art = ground(this.rigs.map((r) => r.look.colour)); this.known = true; this.dressedFor = seed; } void was;
    Object.assign(this, { d: 2 * A * 0.02, phase: 'prep', pt: 0, acts: [], bodies: [], wrecks: [], stop: 0, shake: 0, flecks: [], focus: null, pops: [], nets: [] });
  }
  private dressedFor = -1; private focus: { x: number; y: number; t: number } | null = null;
  prep(): Prep | null {
    if (this.phase !== 'prep') return null; const all = this.race.all, mine = bars(all[0]!), theirs = all.slice(1).map((c) => (c.house === 'moon' ? null : bars(c))), b = this.build, bond = between(this.crew[0], this.crew[1]);
    return { go: 'Start the race', bars: BARS.map((name, i) => ({ name, mine: mine[i]!, others: theirs.flatMap((t, n) => (t ? [{ at: t[i]!, colour: css(this.rigs[n + 1]!.look.colour) }] : [])) })), heading: 'Who you’re up against',
      rivals: all.slice(1).map((c, n) => { const r = this.rigs[n + 1]!, w = (s: Slot): string => NAMES[s][c.b[s]]![0].toLowerCase(); return { name: r.look.lord, colour: css(r.look.colour), text: c.house === 'moon' ? 'Kept his shed locked. Nobody knows.' : c.house === 'hedge' ? 'Has built yours. Exactly yours.' : `${w('cart').replace(/^(light)$/, 'light cart')}, ${w('horses')}, ${w('fit')}, ${w('weapon')}. Usually ${ORDER[c.b.order]}.` }; }),
      groups: [...(['Driver', 'Behind them'] as const).map((label, n) => ({ id: `crew${n}`, label, value: this.crew[n]!, options: SQUAD.map((k) => ({ id: k.id, name: k.name, small: n ? `Hits ${Math.round((k.stats['strength']! + k.stats['melee']!) / 2)}` : `Drives ${Math.round((k.stats['speed']! + k.stats['piety']!) / 2)}` })), note: n ? bond : 'Speed and Piety. Behind them, Strength and Melee.' })),
        ...(Object.keys(SLOTS) as Slot[]).map((s) => ({ id: s, label: { cart: 'Cart', horses: 'Horses', fit: 'Bolted on', weapon: 'Weapon', order: 'Orders' }[s], value: b[s], options: SLOTS[s].map((v) => ({ id: v, name: NAMES[s][v]![0] })), note: NAMES[s][b[s]]![1] }))] };
  }
  set(group: string, id: string): void { if (this.phase !== 'prep') return; if (group.startsWith('crew')) { const n = Number(group[4]), o = 1 - n; if (this.crew[o] === id) this.crew[o] = this.crew[n]!; this.crew[n] = id; } else this.build = { ...this.build, [group]: id }; const t = this.t; this.setUp(); this.t = t; }
  go(): void { if (this.phase !== 'prep') return; this.say('They’re off.'); this.phase = 'turn'; this.toStraight(); }
  again(same: boolean): void { this.notes = []; if (!same) this.seed++; this.setUp(); this.line = same ? 'Same rivals. Change what you like.' : 'New rivals.'; }
  over(): boolean { return this.phase === 'done'; }
  private say(s: string): void { this.line = s; }
  /** Pixels ahead of the pack's middle, with room for everybody to be seen. */
  private gaps(): number[] { const up = this.race.all.flatMap((c, i) => (c.out === undefined ? [i] : [])).sort((a, b) => this.race.all[b]!.pos - this.race.all[a]!.pos), g = this.race.all.map((_, i) => ease(this.rigs[i]!.gap, this.pt)); let at = 0; up.forEach((i, n) => { if (n) at -= clamp((this.race.all[up[n - 1]!]!.pos - this.race.all[i]!.pos) * GAP, 66, 118); g[i] = at; this.rigs[i]!.home = n % 2 ? 36 : -30; }); const mid = at / 2; up.forEach((i) => { g[i]! -= mid; }); return g; }
  private hold(i: number): void { const r = this.rigs[i]!; r.gap = [[0, ease(r.gap, this.pt)]]; r.lane = [[0, ease(r.lane, this.pt)]]; }
  /** Say it in the world and keep it for the end. Only choices of yours, or done to you, are kept. */
  private mark(i: number, slot: Slot, text: string, good: boolean, long: string): void { const [x, y] = at(this.at(i), 0, 0, 58); this.pops.push({ x, y, text, good, t0: this.t }); note(this.notes, slot, long, good); }
  private credit(e: Ev): void {
    const me = this.race.all[0]!.b, w = e.who, j = e.on ?? 0, them = (n: number): string => this.rigs[n]!.look.short, second = squad(this.crew[1]).name, tag = (s: Slot): string => NAMES[s][me[s]]![0], hit = w === 0;
    if (!hit && e.on !== 0 && e.of !== 0) return;
    switch (e.what) {
      case 'chop': return hit ? this.mark(j, 'weapon', 'Axe', true, `${second}’s axe opened up ${them(j)}’s cart.`) : this.mark(0, 'cart', 'Chopped', false, `${them(w)}’s axe bit into your ${me.cart === 'light' ? 'thin ' : ''}cart.`);
      case 'strike': return hit ? this.mark(j, 'weapon', 'Pole', true, `${second}’s pole landed on ${them(j)}’s crew.`) : this.mark(0, 'weapon', 'Hit', false, `${them(w)}’s pole caught your crew.`);
      case 'thrown': return hit ? this.mark(j, 'weapon', 'Knocked out', true, `${second} knocked ${them(j)}’s second clean out of the cart.`) : this.mark(0, 'crew' as Slot, 'Man down', false, `${second} was knocked off the back. You raced on with nobody to fight.`);
      case 'net': return hit ? this.mark(j, 'weapon', 'Net', true, `The net tangled ${them(j)}’s wheels.`) : this.mark(0, 'weapon', 'Netted', false, `${them(w)}’s net got into your wheels.`);
      case 'blocked': if (j === 0 && e.why === 'weapon') this.mark(0, 'weapon', 'Shield', true, `The shield turned ${them(w)} away.`); else if (j === 0 && e.why === 'fit') this.mark(0, 'fit', 'High sides', true, `The high sides took a hit meant for ${second}.`); return;
      case 'ram': return hit ? this.mark(j, e.why === 'fit' ? 'fit' : e.why === 'cart' ? 'cart' : 'order', e.why === 'fit' ? 'Iron ram' : e.why === 'cart' ? tag('cart') : 'Rammed', true, e.why === 'fit' ? `The iron ram went through ${them(j)}’s side.` : e.why === 'cart' ? `Your weight flattened ${them(j)}.` : `You hunted ${them(j)} down.`) : this.mark(0, me.fit === 'axle' ? 'fit' : me.cart === 'light' ? 'cart' : 'order', me.fit === 'axle' ? 'Axle caught' : 'Rammed', false, me.fit === 'axle' ? `The wide axle gave ${them(w)} something to hit.` : me.cart === 'light' ? `${them(w)} threw your light cart around.` : `${them(w)} rammed you.`);
      case 'spiked': return e.of === 0 ? this.mark(w, 'fit', 'Spikes', true, `Your spikes chewed up ${them(w)}.`) : hit ? this.mark(0, 'order', 'Spiked', false, `You got too close to ${them(j)}’s spikes.`) : undefined;
      case 'bounced': return hit ? this.mark(0, e.why === 'cart' ? 'cart' : 'order', e.why === 'cart' ? 'Too light' : 'Bounced', false, e.why === 'cart' ? `Your cart was too light to move ${them(j)}.` : `You bounced off ${them(j)}.`) : j === 0 && RULES.mass[me.cart]! + RULES.mass[me.horses]! > 20 ? this.mark(0, me.cart === 'war' ? 'cart' : 'horses', me.cart === 'war' ? 'War cart' : 'Heavies', true, `${them(w)} bounced off you.`) : undefined;
      case 'clip': case 'wreck': return hit ? this.mark(0, e.why === 'cart' ? 'cart' : 'order', e.why === 'cart' ? 'Won’t turn' : 'Hit the wall', false, e.why === 'cart' ? 'The war cart wouldn’t turn in time.' : e.what === 'wreck' ? 'You hit what was lying in the lane.' : 'You cut it too fine and hit the wall.') : undefined;
      case 'clean': if (hit && e.saved) this.mark(0, 'fit', 'Wide axle', true, 'The wide axle held on a corner that should have broken you.'); return;
      case 'missed': return hit ? this.mark(0, 'order', 'Missed', false, `${them(j)} swung wide and you rammed air.`) : undefined;
      case 'up': if (!this.quicker(2)) return; return this.mark(0, e.why!, tag(e.why!), true, e.why === 'horses' ? `The ${tag('horses').toLowerCase()} pulled you past somebody.` : `The ${me.cart === 'racer' ? 'racer' : me.cart === 'light' ? 'light cart' : 'war cart'} got you past somebody.`);
      case 'down': if (e.why !== 'horses' && this.quicker(-2)) return; return this.mark(0, e.why!, e.why === 'horses' ? 'Horses spent' : 'Too slow', false, e.why === 'horses' ? `The ${tag('horses').toLowerCase()} had nothing left and you were passed.` : `You were passed on the straight. ${me.cart === 'war' ? 'The war cart is slow.' : 'They were quicker.'}`);
      case 'crash': return hit ? this.mark(0, 'cart', 'Wrecked', false, `The ${me.cart === 'war' ? 'war cart' : me.cart === 'light' ? 'light cart' : 'racer'} came apart on lap ${Math.floor(this.race.all[0]!.out! / 2) + 1}.`) : j === 0 && e.on !== undefined ? note(this.notes, 'order', `You wrecked ${them(w)}.`, true) : undefined;
    }
  }
  status(): string { if (this.phase === 'prep') return ''; if (this.held) return this.held; return this.place(); }
  private quicker(by: number): boolean { const up = this.race.all.filter((c, i) => i && c.out === undefined); return pace(this.race.all[0]!) > up.reduce((n, c) => n + pace(c), 0) / (up.length || 1) + by; }
  private held = ''; private place(): string { const o = order(this.race), me = this.race.all[0]!; return `Lap ${Math.min(3, Math.floor(this.race.k / 2) + 1)} of 3 · ${me.out !== undefined ? 'Out' : ['1st', '2nd', '3rd', '4th'][o.indexOf(0)]} · Horses ${Math.round(me.horse)}%`; }
  ending(): string { const c = this.race.all[0]!, gone = Math.round(c.full - c.hull), bill = c.out !== undefined ? 'The bill: a new cart, 90 crowns.' : gone > 0 ? `The bill: mending the cart${c.nets ? '' : ', a new net'}. ${gone * 5 + (c.nets ? 0 : 4)} crowns.` : c.nets ? '' : 'The bill: a new net, 4 crowns.'; return `${this.result()} ${bill}`.trim(); }
  private result(): string { const o = order(this.race), me = o.indexOf(0), out = this.race.all[0]!.out !== undefined, first = this.rigs[o[0]!]!.look.lord, wk = 2 + (this.seed % 3), [a, b] = this.crew.map((k) => squad(k).name); return out ? `Wrecked. ${b} has broken ribs: ${wk} weeks. ${a} walked away.` : `${me === 0 ? 'You won it.' : `${['', 'Second', 'Third', 'Last'][me]}. ${first} won it.`}${this.race.all[0]!.alone ? ` ${b} landed on their head: ${wk - 1} ${wk === 2 ? 'week' : 'weeks'}.` : ''}`; }
  private toStraight(): void { this.film(straight(this.race), false); }
  private film(events: Ev[], bend: boolean): void {
    const r = this.race, k = bend ? r.k - 1 : r.k, was = this.rigs.map((x) => ease(x.gap, this.pt)), laneNow = this.rigs.map((x) => ease(x.lane, this.pt)), did: C[] = bend ? r.calls : r.all.map(() => 'wide'), blocked = (l: 'in' | 'wide'): boolean => this.wrecks.length > 0 && !!r.blocked[k % 2]![l];
    const next = this.gaps(), ins = did.flatMap((c, i) => (c === 'in' && !this.rigs[i]!.dead ? [i] : [])), best = events.find((e) => e.what === 'squeezed')?.on ?? ins[0], lanes = did.map((c, i) => (!bend ? this.rigs[i]!.home : c === 'in' ? (i === best ? (blocked('in') ? -20 : -40) : -12 + ins.indexOf(i) * 3) : c === 'wide' ? (blocked('wide') ? 24 : 44) : this.rigs[i]!.home * 0.5));
    let clock = bend ? 1050 : k ? 900 : 1500; this.acts = []; const act = (t: number, f: () => void): void => { this.acts.push({ at: t, do: f }); }, gaps: Key[][] = was.map((g) => [[0, g]]), ln: Key[][] = laneNow.map((g, i) => [[0, g], [700, lanes[i]!]]), hit = new Map<number, number>();
    if (!bend) gaps.forEach((g, i) => { if (!this.rigs[i]!.dead) g.push([clock - 250, next[i]!]); });
    const name = (i: number): string => (i ? this.rigs[i]!.look.short : 'You'), own = (i: number): string => (i ? `${this.rigs[i]!.look.short}’s` : 'your'), second = squad(this.crew[1]).name;
    const close = (w: number, j: number, t: number, off: number, len = 260): number => { const side = lanes[j]! > 0 ? -1 : 1, last = gaps[j]!.at(-1)!, meet = bend ? was[j]! * 0.6 + next[j]! * 0.4 : last[1]; if (bend) gaps[j]!.push([Math.max(t, last[0]), meet]); gaps[w]!.push([Math.max(t, gaps[w]!.at(-1)![0]), meet - 8]); ln[w]!.push([t - 260, lanes[j]! + side * (off + 24)], [t, lanes[j]! + side * off], [t + len, lanes[j]! + side * (off + 22)]); return side; };
    for (const e of events) { const w = e.who, j = e.on ?? 0; let when = clock;
      if (e.what === 'strike' || e.what === 'thrown' || e.what === 'chop' || (e.what === 'blocked' && r.all[w]!.b.weapon !== 'net')) { const t = when = clock + 260; clock += e.what === 'blocked' ? 760 : 980; close(w, j, t, 27); act(t - 380, () => { this.rigs[w]!.swing = this.t; }); gaps[w]!.push([t + 420, next[w]!]); ln[w]!.push([t + 600, lanes[w]!]);
        act(t, () => { if (e.what === 'chop') { this.chip(j); this.bang(j, 1); } else if (e.what === 'blocked') { this.stop = 40; this.shake = 3; const [x, y] = at(this.at(j), 0, 0, 34); bits.sparks(x, y, 9); this.rigs[j]!.jolt = this.t; } else { this.bang(j, e.what === 'thrown' ? 1.2 : 0.6); this.blood(j, e.what === 'thrown' ? 14 : 6); if (e.what === 'thrown') this.throwOut(j); }
          this.say(e.what === 'chop' ? (w ? `${name(w)}’s axe goes into ${own(j)} wheel.` : `${second} buries the axe in ${own(j)} wheel.`) : e.what === 'thrown' ? (j ? `${w ? name(w) : second} catches ${own(j)} second in the teeth. Out they go.` : `${name(w)} catches ${second} under the chin. Out they go.`) : e.what === 'strike' ? `${w ? `${name(w)}’s pole` : second} cracks somebody in ${own(j)} cart.` : `${j ? name(j) : second} takes it on the ${e.why === 'fit' ? 'boards' : e.why === 'weapon' ? 'shield' : 'arm'}.`); }); }
      else if (e.what === 'net' || e.what === 'blocked') { const t = when = clock + 420; clock += 1150; act(t - 420, () => { this.rigs[w]!.swing = this.t; this.nets.push({ i: w, j: e.what === 'net' ? j : -1, t0: this.t }); }); act(t, () => { if (e.what === 'net') { this.bang(j, 0.7); this.say(`${name(w) === 'You' ? second : name(w)} throws the net, and ${own(j)} wheels eat it.`); } else this.say(`${w ? name(w) : second} throws the net at nothing.`); }); }
      else if (e.what === 'clip' || e.what === 'wreck') { const t = when = clock; clock += 420; hit.set(w, t); act(t, () => { this.chip(w); this.bang(w, 1); this.say(e.what === 'wreck' ? `${w ? `${name(w)} goes` : 'You go'} straight into what’s lying there.` : w ? `${name(w)} takes the corner too tight. Wood goes everywhere.` : 'You hit the wall. Something in the wheel splits.'); }); ln[w]!.push([t, e.what === 'wreck' && did[w] === 'wide' ? 50 : -50], [t + 350, lanes[w]!]); }
      else if (e.what === 'squeezed') { const t = when = Math.max(900, clock - 200); act(t, () => { this.bang(w, 0.4); if (w === 0 || j === 0) this.say(w ? `No room for both. ${name(w)} gives way.` : `No room. ${name(j)} forces you off the line.`); }); }
      else if (e.what === 'ram' || e.what === 'bounced') { const t = when = clock + 150; clock += 800; const side = close(w, j, t, 21); hit.set(e.what === 'ram' ? j : w, t); if (e.what === 'ram') ln[j]!.push([t, lanes[j]!], [t + 260, clamp(lanes[j]! - side * 20, -50, 54)]);
        act(t, () => { if (e.what === 'ram') this.chip(j); this.bang(e.what === 'ram' ? j : w, e.what === 'ram' ? 1.5 : 0.8); if (e.what === 'ram') this.blood(j, 5); this.say(e.what === 'ram' ? (w === 0 ? `Your cart goes straight through ${own(j)} side.` : j === 0 ? `${name(w)} hits you side on. You feel that in your teeth.` : `${name(w)} drives ${name(j)} into the boards.`) : w === 0 ? `You hit ${name(j)} and come off worse.` : j === 0 ? `${name(w)} comes at you. You hold.` : `${name(w)} bounces off ${name(j)}.`); }); }
      else if (e.what === 'spiked') { const t = when = (hit.get(w) ?? clock - 300) + 330; clock = Math.max(clock, t + 260); hit.set(w, t); act(t, () => { this.chip(w); this.bang(w, 0.7); if (w === 0 || j === 0) this.say(`${j ? `${name(j)}’s` : 'Your'} spikes go through ${own(w)} spokes.`); }); }
      else if (e.what === 'missed') { const t = when = clock; clock += 300; const lane = lanes[w]!; ln[w]!.push([t, lane - 26], [t + 400, lane]); if (w === 0) act(t, () => this.say(`${name(j)} swings wide. You ram thin air.`)); else if (j === 0) act(t, () => this.say(`${name(w)} lunges. You’re already out of reach.`)); }
      else if (e.what === 'crash') { const t = when = (hit.get(w) ?? clock - 500) + 240; clock = Math.max(clock, t + 700); act(t, () => this.wreck(w, did[w] === 'in')); }
      else if (e.what === 'up' || e.what === 'down') when = 700; else if (e.what === 'clean') when = 1100;
      act(when + 5, () => this.credit(e)); }
    if (!bend && this.race.odd?.turn === k) act(Math.max(200, clock - 200), () => this.say(this.race.odd!.lane === 'in' ? 'There is a cow on the inside. Nobody knows whose.' : 'There is a cow standing out wide. Nobody knows whose.'));
    const last = bend && over(r) && r.k >= TURNS; this.from = this.d; this.to = !bend ? k * (P / 2) + STRAIGHT : last ? 3 * P + 40 + A : r.k * (P / 2) + 2 * A * 0.1; this.long = Math.max(clock + (bend ? 700 : 250), (this.to - this.from) / V);
    this.rigs.forEach((x, i) => { if (x.dead) return; const up = r.all[i]!.out === undefined, tidy = (l: Key[]): Key[] => l.sort((p, q) => p[0] - q[0]); gaps[i]!.push([this.long, up ? next[i]! : gaps[i]!.at(-1)![1]]); ln[i]!.push([this.long, x.home]); x.gap = tidy(gaps[i]!); x.lane = tidy(ln[i]!); }); this.acts.sort((a, b) => a.at - b.at); this.phase = bend ? 'turn' : 'straight'; this.pt = 0;
  }
  private blood(i: number, n: number): void { const [x, y] = at(this.at(i), 0, 0, 0), g = this.art.ruts.getContext('2d')!; for (let k = 0; k < n; k++) { g.fillStyle = k % 3 ? '#8e2a26' : '#a92b27'; g.fillRect(Math.round(x + (Math.random() - 0.5) * 44), Math.round(y + 4 + (Math.random() - 0.5) * 20), 1 + Math.floor(Math.random() * 3), 1 + Math.floor(Math.random() * 2)); } }
  private throwOut(i: number): void { const r = this.rigs[i]!, o = this.at(i), [x, y] = at(o, -10, 0, 0), side = ease(r.lane, this.pt) > 0 ? 1 : -1, [tx, ty] = at(o, -46, side * 30, 0); r.gone = true; this.bodies.push({ who: r.crew[1], house: r.look.colour, from: [x, y - 26], to: [tx, ty], t0: this.t, left: tx < x }); this.stop = 170; this.shake = 9; const [fx, fy] = at(o, 0, 0, 0); this.focus = { x: fx, y: fy, t: 500 }; }
  private at(i: number): Spot { const r = this.rigs[i]!; return spot(this.d + ease(r.gap, this.pt), ease(r.lane, this.pt)); }
  private bang(i: number, force: number): void { const [x, y] = at(this.at(i), 0, 0, 12), wood = ['#93613a', '#bb8850', '#68402a', `#${LIVERIES[this.rigs[i]!.look.colour].cloth.toString(16).padStart(6, '0')}`]; this.rigs[i]!.jolt = this.t; this.stop = 70 + 60 * force; this.shake = 4 + 5 * force; this.loud = this.t; bits.splinters(x, y, Math.random() < 0.5 ? 1 : -1, wood, Math.round(16 * force), y + 12); bits.sparks(x, y, Math.round(12 * force)); for (let n = 0; n < 7 * force; n++) bits.dust(x, y + 12, n % 2 ? 1 : -1, 1.6);
    const g = this.art.ruts.getContext('2d')!; for (let n = 0; n < 10 * force; n++) { g.fillStyle = wood[n % 3]!; g.fillRect(Math.round(x + (Math.random() - 0.5) * 60), Math.round(y + 12 + (Math.random() - 0.5) * 24), 2 + Math.floor(Math.random() * 4), 1); } if (force >= 1) for (let n = 0; n < 7; n++) { g.fillStyle = '#8e2a26'; g.fillRect(Math.round(x + (Math.random() - 0.5) * 34), Math.round(y + 14 + (Math.random() - 0.5) * 14), 1 + Math.floor(Math.random() * 3), 1); } }
  private chip(i: number): void { const r = this.rigs[i]!; r.pips = Math.max(this.race.all[i]!.out !== undefined ? 1 : pip(this.race.all[i]!.hull), r.pips - 1); }
  private wreck(i: number, laneIn: boolean): void { const r = this.rigs[i]!, o = this.at(i), g = Math.PI / 2; void g; r.dead = { t: this.t, at: o, laneIn }; this.bang(i, 2.4); this.stop = 260; this.shake = 13; const [x, y] = at(o, 0, 0, 0); this.focus = { x, y, t: 0 }; const c = Math.cos(o.th), s = Math.sin(o.th);
    this.wrecks.push({ x, y, house: r.look.colour, seed: i, o }); const dir: Vec = [(c - s) * GX, (c + s) * GY]; r.crew.forEach((who, n) => { if (n && r.gone) return; this.bodies.push({ who, house: r.look.colour, from: [x, y - 12], to: [x + dir[0] * (54 + n * 34) + (n ? 22 : -16), y + dir[1] * (54 + n * 34) + (n ? 8 : -8)], t0: this.t + n * 60, left: dir[0] < 0 }); }); this.blood(i, 16);
    this.say(i === 0 ? `Your wheel goes. Then the axle. Then ${squad(this.crew[0]).name}.` : `${r.look.lord}’s cart comes apart. ${r.gone ? 'The driver goes' : 'Both of them go'} under it.`); }
  tick(dt: number): void {
    this.shake = Math.max(0, this.shake - dt / 28); if (this.stop > 0) { this.stop -= dt; return; } if (this.focus) { this.focus.t += dt; if (this.focus.t > 1500) this.focus = null; else dt *= this.focus.t < 1000 ? 0.4 : 0.8; } this.t += dt; bits.tick(dt); this.pops = this.pops.filter((p) => this.t - p.t0 < 1500); this.nets = this.nets.filter((n) => this.t - n.t0 < 1500);
    if (this.phase === 'prep') return; this.pt += dt; if (this.phase === 'done') { this.d += dt * V * 0.3 * Math.max(0, 1 - this.pt / 2600); return; }
    this.d = this.from + (this.to - this.from) * (this.pt < this.long ? this.pt / this.long : 1); while (this.acts.length && this.acts[0]!.at <= this.pt) this.acts.shift()!.do();
    this.rigs.forEach((r, i) => { if (r.dead) return; const o = this.at(i); if (Math.random() < dt / 70) { const [x, y] = at(o, -18, (Math.random() - 0.5) * 20, 0); bits.dust(x, y, Math.cos(o.th) - Math.sin(o.th) > 0 ? 1 : -1, 1.1); } const g = this.art.ruts.getContext('2d')!; g.fillStyle = 'rgba(112,78,42,.34)'; for (const n of [-14, 14]) { const [x, y] = at(o, -4, n, 0); g.fillRect(Math.round(x), Math.round(y), 2, 1); } });
    if (this.pt < this.long) return; this.rigs.forEach((r, i) => { r.pips = pip(this.race.all[i]!.hull); r.gone = this.race.all[i]!.alone; }); this.held = this.place();
    if (over(this.race)) { this.rigs.forEach((_, i) => this.hold(i)); this.phase = 'done'; this.pt = 0; this.say(this.race.all[0]!.out !== undefined ? `${this.rigs[order(this.race)[0]!]!.look.lord} takes it. You are in pieces.` : order(this.race)[0] === 0 ? 'First across the line!' : `${this.rigs[order(this.race)[0]!]!.look.lord} takes it.`); return; }
    if (this.phase === 'straight') this.film(corner(this.race), true); else this.toStraight();
  }
  tags(): Tag[] {
    if (this.phase === 'prep') return []; const pops = this.pops.map((p) => ({ x: p.x, y: p.y - (this.t - p.t0) / 60, text: p.text, mine: false, colour: p.good ? '#7bd15e' : '#ff7a5c', pop: p.good ? 1 : -1 })); if (this.phase === 'done' || this.focus) return pops;
    return [...pops, ...this.rigs.flatMap((r, i) => { if (r.dead) return []; const [x, y] = at(this.at(i), 0, 0, 84); return [{ x, y, text: r.look.short, pips: r.pips, of: r.of, mine: i === 0, colour: css(r.look.colour) }]; })];
  }
  private rig(ctx: Ctx, i: number): void {
    const r = this.rigs[i]!, o = this.at(i), q = quant(o.th), still = this.phase === 'prep', run = still ? 0 : this.t, step = Math.floor(run / 40) % 4, j = this.t - r.jolt < 420 ? Math.sin((this.t - r.jolt) / 26) * 3 * (1 - (this.t - r.jolt) / 420) : 0, c = this.race.all[i]!, art = chariot(r.look, q, step, r.pips > 1 ? 2 : 1), [x, y0] = at(o, 0, 0, 0), y = y0 + j + (still ? 0 : Math.round(Math.sin(run / 60 + i) * 0.7)), left = Math.cos(o.th) - Math.sin(o.th) < 0, dep = (f: number, n: number): number => f * Math.cos(o.th) - n * Math.sin(o.th) + f * Math.sin(o.th) + n * Math.cos(o.th);
    ctx.fillStyle = 'rgba(48,30,24,.26)'; for (const [f, n, rx] of [[-2, 0, 22], [48, 0, 24]] as const) { const [sx, sy] = at(o, f, n, 0); ctx.beginPath(); ctx.ellipse(Math.round(sx), Math.round(sy), rx, rx * 0.45, 0, 0, TAU); ctx.fill(); }
    const sw = this.t - r.swing, hitting = sw < 900; void c; const items: [number, () => void][] = [[-6, () => ctx.drawImage(art.back, Math.round(x) - 55, Math.round(y) - 66)], [9, () => ctx.drawImage(art.front, Math.round(x) - 55, Math.round(y) - 66)]];
    ([[4, -5, 0], [-8, 6, 1]] as const).forEach(([f, n, w]) => { if (w && r.gone) return; const [px, py] = at(o, f, n, 7); items.push([clamp(dep(f, n), -5, 8), () => person(ctx, foot(r.crew[w]!, r.look.colour, w && hitting ? 'slash' : 'idle', w && hitting ? clipFrame('slash', sw) : cycle('idle', this.t + w * 300)), SIZES.foot, px, py + j, left)]); });
    for (const n of [-10, 10]) { const [hx, hy] = at(o, 50, n, 0); items.push([dep(50, n), () => horseAt(ctx, r.horse, r.look.colour, o, still ? 0 : 2 + (Math.floor(run / 62 + (n > 0 ? 3 : 0) + i * 2) % 8), hx, hy + j * 0.5)]); }
    items.push([dep(26, 0) > 0 ? 9.5 : -7, () => { ctx.strokeStyle = '#3a2219'; ctx.lineWidth = 1; for (const n of [-10, 10]) { const a = at(o, 12, n * 0.4, 34), z = at(o, 64, n, 40); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + z[0]) / 2, (a[1] + z[1]) / 2 + 5, z[0], z[1]); ctx.stroke(); } }]);
    for (const [, d] of items.sort((a, b) => a[0] - b[0])) d();
  }
  draw(ctx: Ctx): void {
    const a = this.art, busy = this.t - this.loud < 1500, fo = this.focus; ctx.save(); if (this.phase === 'prep') { const [x, y] = at(this.at(0), 20, 0, 26), z = 3.1; ctx.translate(W / 2, H * 0.54); ctx.scale(z, z); ctx.translate(-x, -y); } else if (fo) { const z = 1 + 0.75 * ease([[0, 0], [160, 1], [1050, 1], [1500, 0]], fo.t); ctx.translate(fo.x, fo.y); ctx.scale(z, z); ctx.translate(-fo.x, -fo.y); } ctx.drawImage(a.base, 0, 0); ctx.drawImage(a.crowd[Math.floor(this.t / (busy ? 150 : 480)) % 2]!, 0, 0); ctx.drawImage(a.ruts, 0, 0);
    const behind: [number, () => void][] = [], front: [number, () => void][] = [], add = (u: number, v: number, d: () => void, bias = 0): void => { ((v < 0 && u < A) || u < -A ? behind : front).push([u + v + bias, d]); };
    this.rigs.forEach((r, i) => { if (this.phase === 'prep' && i) return; if (!r.dead) { const o = this.at(i); add(o.u, o.v, () => this.rig(ctx, i)); } else { const run = this.t - r.dead.t; if (run < 3600) { const s = this.dOf(r.dead.at) + run * 0.24, o = spot(s, 52); add(o.u, o.v, () => { ctx.globalAlpha = clamp((3600 - run) / 700); for (const n of [-10, 10]) { const [hx, hy] = at(o, 30, n, 0); horseAt(ctx, r.horse, r.look.colour, o, 2 + (Math.floor(run / 58 + n) & 7), hx, hy); } ctx.globalAlpha = 1; }); } } });
    for (const w of this.wrecks) add(w.o.u, w.o.v, () => ctx.drawImage(wreckArt(w.house, w.seed), Math.round(w.x) - 55, Math.round(w.y) - 44), -20);
    const cowT = this.race.odd; if (cowT && (this.race.k === cowT.turn || (this.race.k === cowT.turn + 1 && this.phase === 'turn'))) { const o = spot((cowT.turn % 2 ? 4 * A + Math.PI * R : 2 * A) + (Math.PI * R) / 2, cowT.lane === 'in' ? -38 : 40), [x, y] = flatXY(o.u, o.v), p = cow(Math.floor(this.t / 700) % 2 ? 1 : 0); add(o.u, o.v, () => ctx.drawImage(frames.get(`cow${Math.floor(this.t / 700) % 2}`, () => p.buf), Math.round(x) - p.x, Math.round(y) - p.y)); }
    for (const b of this.bodies) { const u = this.t - b.t0, p = clamp(u / 620), walk = u > 5200, off = walk ? (u - 5200) / 1000 : 0; if (u < 0 || off > 5) continue; const x = b.from[0] + (b.to[0] - b.from[0]) * p, y = b.from[1] + (b.to[1] - b.from[1]) * p + 12 * p, up = Math.sin(p * Math.PI) * 34, [uu, vv] = [((x - CX) / GX + (y - CY) / GY) / 2, ((y - CY) / GY - (x - CX) / GX) / 2]; add(uu, vv, () => { if (!walk) { const f = u < 480 ? Math.floor(u / 120) : u < 620 ? 4 : u < 760 ? 5 : 6 + (Math.floor(u / 190) % 4); person(ctx, fallen(b.who, b.house, f), FALL_SIZE, x, y - up, b.left); } else { ctx.globalAlpha = clamp(5 - off); const out = x > CX ? 1 : -1; person(ctx, foot(bareheaded(b.who) as Figure, b.house, 'walk', cycle('walk', u * 0.45)), SIZES.foot, x + out * off * 16, y + (Math.floor(u / 340) % 2), out < 0); ctx.globalAlpha = 1; } }, 6); }
    const run = (l: [number, () => void][]): void => { for (const [, d] of l.sort((p, q) => p[0] - q[0])) d(); }; run(behind); ctx.drawImage(a.spine, 0, 0); run(front); this.mesh(ctx); bits.draw(ctx, 0, 0, ['dust', 'splinter', 'spark']); ctx.drawImage(a.front, 0, 0);
    if (this.race.k < TURNS) for (let i = 0; i < 3 - Math.floor(this.race.k / 2); i++) { const [x, y] = flatXY(130 + i * 22, 0); ctx.fillStyle = '#6b3d1c'; ctx.beginPath(); ctx.arc(x, y - 20, 6.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#f9d765'; ctx.beginPath(); ctx.arc(x, y - 21, 5, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  private mesh(ctx: Ctx): void { for (const n of this.nets) { const u = (this.t - n.t0) / 420, [ax, ay] = at(this.at(n.i), 0, 0, 40), [bx, by] = n.j < 0 ? at(this.at(n.i), 90, 40, 0) : at(this.at(n.j), 0, 0, 14), p = clamp(u), x = ax + (bx - ax) * p, y = ay + (by - ay) * p - Math.sin(p * Math.PI) * 26, w = 8 + 20 * p; ctx.save(); ctx.globalAlpha = clamp((3.5 - u) * 2); ctx.translate(Math.round(x), Math.round(y)); ctx.strokeStyle = '#efe2c0'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = -3; i <= 3; i++) { const q = (i / 3.4) * w, h = Math.sqrt(Math.max(0, w * w - q * q)) * 0.62; ctx.moveTo(q, -h); ctx.lineTo(q + 3, h); ctx.moveTo(-Math.sqrt(Math.max(0, w * w - q * q)), q * 0.62); ctx.lineTo(Math.sqrt(Math.max(0, w * w - q * q)), q * 0.62 + 2); } ctx.stroke(); ctx.restore(); } }
  private dOf(o: Spot): number { let best = 0, far = 1e9; for (let s = 0; s < P; s += 8) { const q = spot(s, 0), e = (q.u - o.u) ** 2 + (q.v - o.v) ** 2; if (e < far) { far = e; best = s; } } return best; }
  size = { w: W, h: H };
}
void pig;
