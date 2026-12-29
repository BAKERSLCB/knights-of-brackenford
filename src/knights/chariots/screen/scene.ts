// src/knights/chariots/screen/scene.ts — draws a race's film. It knows where to put things and nothing about who wins.
//
// The ground, the stands and the rail are whole pictures stacked in the page, so all that is painted each frame is what moves. The camera
// is that stack being moved about, which costs a phone almost nothing.
import { bareheaded, CLIPS, fallFrame, FALL_SIZE, figureFrame, livery, SIZES, type Coat, type Figure, type State } from '../../../art/knights';
import {
  CART_SIZE, cartArt, cartKey, CREW_ACTS, CREW_SIZE, crewFrame, facing, horseSize, horseView, LOOSE_SIZE, looseWheel, pullingFrame, railOf, SPINS, SWING_HOLD, WRECK_SIZE, wheelArt, wreckArt,
  type CartLook, type CrewSpec, type HorseLook,
} from '../../../art/knights/chariots';
import { cow as cowArt, goose } from '../../../art/knights/iso';
import { el } from '../../../ui/dom';
import { FrameCache } from '../../joust/canvas';
import { Particles } from '../../joust/particles';
import { flashAt, shakeAt, type Shake } from '../../ui/motion';
import type { Build, HorseKind } from '../types';
import { holdOf, LINED_UP, orderAt, placeAt, slowOf, type Film, type Seen } from './film';
import { PERCHES, paintGround, sheet, type Colours } from './ground';
import { beyond, depth, H, near, onGround, spot, W, type Spot } from './oval';

/** Everything about one chariot that is only for looking at. */
export interface Rig extends Colours { name: string; driver: Figure; behind: Figure; build: Build; /** Of the two horses, if anybody knows them. */ coats?: readonly [Coat | undefined, Coat | undefined] }
/** Which coats go with which kind of horse, for one that hasn't a name. */
const COATS: Readonly<Record<HorseKind, readonly Coat[]>> = { fast: ['white', 'grey', 'chestnut'], steady: ['dun', 'palomino', 'roan'], heavy: ['black', 'bay'] };

/** A chariot, as the pictures of one want it. */
export const lookOf = ({ house, pattern, badge, build: { cart, part } }: Rig): CartLook => ({ house, badge, ...(pattern ? { pattern } : {}), cart: { kind: cart.kind, step: cart.step ?? 0 }, part: part ? { kind: part.kind, step: part.step ?? 0 } : null });
/** And its two horses, the far one first. */
export function coatsOf({ house, pattern, badge, coats, build: { horses } }: Rig, i: number = 0): [HorseLook, HorseLook] {
  const one = (n: 0 | 1): HorseLook => { const h = horses[n], any = COATS[h.kind]; return { house, badge, ...(pattern ? { pattern } : {}), coat: coats?.[n] ?? any[(i + (h.kind === horses[0].kind ? 0 : n)) % any.length]!, step: h.step ?? 0 }; };
  return [one(0), one(1)];
}

type Ctx = CanvasRenderingContext2D;
type Item = readonly [at: number, draw: () => void];
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v)), soft = (p: number): number => { const q = clamp(p); return q * q * (3 - 2 * q); };
const SHAKE: Partial<Record<Seen['kind'], Shake>> = { wrecked: 'crash', thrown: 'knock', rammed: 'knock', chopped: 'nudge', struck: 'nudge', clipped: 'nudge', wreckage: 'knock', cow: 'knock', bounced: 'nudge' };
/** How hard each thing is on the cart it is done to. */
const FORCE: Partial<Record<Seen['kind'], number>> = { wrecked: 2.4, thrown: 1.1, rammed: 1.5, chopped: 1, struck: 0.6, clipped: 1, wreckage: 1.3, cow: 0.9, bounced: 0.8, netted: 0.6, spiked: 0.7, squeezed: 0.4, blocked: 0.3 };
const pip = (hull: number): number => Math.max(0, Math.ceil(hull / 3));
const DOWN = 5200;

interface Fallen { cart: number; who: 0 | 1; at: number; from: readonly [number, number]; to: Spot; left: boolean; inside: boolean }
interface Loose { at: number; cart: number; s: number; lane: number; out: number }
export interface Pop { key: string; x: number; y: number; text: string; good: boolean; age: number }
export interface Tag { x: number; y: number; cart: number; pips: number; of: number }

export class ChariotScene {
  readonly node: HTMLElement;
  private readonly world = el('div', { class: 'cr-world' }); private readonly moving = document.createElement('canvas'); private readonly ctx: Ctx; private readonly edge = el('i', { class: 'cr-edge' }); private readonly white = el('i', { class: 'cr-white' });
  private readonly frames = new FrameCache(2600); private readonly bits = new Particles(); private readonly ids = new WeakMap<Figure, number>(); private nextId = 0;
  private film!: Film; private rigs: readonly Rig[] = []; private looks: CartLook[] = []; private horses: [HorseLook, HorseLook][] = []; private ground!: ReturnType<typeof paintGround>; private marks: HTMLCanvasElement = document.createElement('canvas'); private painted = '';
  private fallen: Fallen[] = []; private wheels: Loose[] = [];
  /** Film time, and the clock on the wall. Only the wall's keeps going through a held hit. */
  t = 0; private wall = 0; private held = 0; private next = 0; private jolt: { at: number; size: Shake } | null = null; private flashed = -9e3; private won = 0; private loud = -9e3; private focus: { x: number; y: number; from: number; to: number } | null = null;
  private fit = { scale: 1, x: 0, y: 0, w: W, h: H }; private todo: (() => void)[] = []; private last = '';
  /** What has just been reached, for the page to say. */
  onSeen: (s: Seen) => void = () => {};

  constructor(private readonly calm: () => boolean) {
    this.moving.width = W; this.moving.height = H; this.ctx = this.moving.getContext('2d')!; this.ctx.imageSmoothingEnabled = false;
    this.node = el('div', { class: 'cr-view' }, this.world, this.edge, this.white);
  }

  /** A new race, or the same one from the top. */
  load(film: Film, rigs: readonly Rig[]): void {
    this.film = film; this.rigs = rigs;
    this.looks = rigs.map(lookOf);
    this.horses = rigs.map(coatsOf);
    const key = rigs.map((r) => `${r.house}.${r.pattern}.${r.badge}`).join() + film.race.ground;
    if (key !== this.painted) { this.painted = key; this.ground = paintGround(rigs, film.race.ground === 'mud' || film.race.ground === 'soft'); }
    this.marks = sheet(() => {}); const { base, crowd, rail } = this.ground; crowd[1].classList.add('is-off'); crowd[0].classList.remove('is-off');
    this.world.replaceChildren(base, ...crowd, this.marks, this.moving, rail);
    this.fallen = []; this.wheels = [];
    for (const s of film.seen) { if (s.kind === 'thrown') this.fall(s.moment!.on!, [1], s.at, 46); if (s.kind === 'wrecked') { const i = s.moment!.who, gone = this.fallen.some((f) => f.cart === i); this.fall(i, gone ? [0] : [0, 1], s.at, 92); this.roll(i, s.at, 1); if (!this.lame(i, s.at - 20)) this.roll(i, s.at + 50, -1); } }
    rigs.forEach((_, i) => { const at = this.lameFrom(i); if (at !== null) this.roll(i, at, -1); });
    this.t = 0; this.wall = 0; this.held = 0; this.next = 0; this.jolt = null; this.focus = null; this.loud = -9e3; this.flashed = -9e3; this.last = ''; this.bits.reset(film.race.seed); this.todo = this.warmth();
  }
  private fall(cart: number, who: readonly (0 | 1)[], at: number, far: number): void {
    const p = placeAt(this.film, cart, at), o = spot(p.s, p.lane), inside = p.lane < 4;
    who.forEach((w, n) => { const ahead = far * (far > 60 ? 0.6 + n * 0.45 : -0.8), to = spot(p.s + ahead, inside ? -70 - n * 9 : 66 - n * 3), from = near(o, w ? -8 : 4, 0, 20), [tx] = near(to, 0, 0, 0); this.fallen.push({ cart, who: w, at: at + n * 70, from, to, left: tx < from[0], inside }); });
  }
  private roll(cart: number, at: number, side: number): void { const p = placeAt(this.film, cart, at); this.wheels.push({ at, cart, s: p.s, lane: p.lane + side * 14, out: (p.lane < 4 ? -1 : 1) * (18 + cart * 5) * (side > 0 ? 1 : 1.5) }); }

  // ── What is so at a moment ───────────────────────────────────────────────
  private hull(i: number, t: number): number { let h = this.film.race.grid[i]!.hull; for (const s of this.film.seen) { if (s.at > t) break; const m = s.moment; if (m?.hurt && (m.on === i && (m.what === 'rammed' || m.what === 'chopped') || m.who === i && m.what !== 'rammed' && m.what !== 'chopped')) h -= m.hurt; } return h; }
  /** When it went down to its last wheel, if it did and it wasn't the end of it. */
  private lameFrom(i: number): number | null { const full = pip(this.film.race.grid[i]!.full), end = this.film.paths[i]!.out ?? Infinity; for (const s of this.film.seen) if (s.moment?.hurt && s.at < end - 300 && full > 1 && this.hull(i, s.at) > 0 && pip(this.hull(i, s.at)) <= 1 && (s.moment.on === i || s.moment.who === i)) return s.at; return null; }
  private lame(i: number, t: number): boolean { const at = this.lameFrom(i); return at !== null && t >= at; }
  private alone(i: number, t: number): boolean { return this.fallen.some((f) => f.cart === i && f.who === 1 && t >= f.at); }
  get done(): boolean { return this.t >= this.film.length; }
  order(): number[] { return orderAt(this.film, this.t); }

  /** Waiting on the line: they breathe, and nothing else happens. */
  idle(ms: number): void { this.wall += ms; }

  // ── Time ─────────────────────────────────────────────────────────────────
  /** `ms` of real time, at a speed. Holds and slow motion are only for watching properly, so they go at six times and when calm. */
  tick(ms: number, speed: number): void {
    const calm = this.calm(), brisk = calm || speed > 2; this.wall += ms; this.bits.tick(this.held > 0 ? 0 : ms * Math.min(speed, 2), ms);
    if (this.held > 0) { this.held -= ms * speed; return; }
    let go = ms * speed;
    if (this.focus && this.t < this.focus.to && !brisk) go *= 0.42;
    this.t = Math.min(this.film.length, this.t + go);
    while (this.next < this.film.seen.length && this.film.seen[this.next]!.at <= this.t) {
      const s = this.film.seen[this.next++]!; this.strike(s, calm); this.onSeen(s); if (s.kind === 'line') this.won = this.wall;
      if (!brisk) { this.held = holdOf(s); const slow = slowOf(s), i = s.kind === 'thrown' ? s.moment!.on! : s.moment?.who; if (slow && i !== undefined) { const p = placeAt(this.film, i, s.at), [x, y] = near(spot(p.s, p.lane), 0, 0, 24); this.focus = { x, y, from: s.at, to: s.at + slow.motion }; } }
      if (this.held > 0) break;
    }
    if (this.t > LINED_UP && this.t < this.film.length - 1500) this.kick(ms);
  }
  /** Dust off the wheels, and the ruts they leave. */
  private kick(ms: number): void {
    const g = this.marks.getContext('2d')!, wet = this.film.race.ground === 'mud';
    this.rigs.forEach((_, i) => {
      const { out } = this.film.paths[i]!; if (out !== null && this.t > out) return; const p = placeAt(this.film, i, this.t), o = spot(p.s, p.lane), dir = Math.cos(o.th) - Math.sin(o.th) > 0 ? 1 : -1;
      if ((this.wall * 0.013 + i * 0.37) % 1 < ms * 0.013) { const [x, y] = near(o, -18, ((this.wall * 7 + i * 5) % 20) - 10, 0); this.bits.dust(x, y, dir, wet ? 0.6 : 1.1); }
      g.fillStyle = wet ? 'rgba(52,38,28,.4)' : 'rgba(112,78,42,.34)'; for (const n of this.lame(i, this.t) ? [14] : [-14, 14]) { const [x, y] = near(o, -4, n, 0); g.fillRect(Math.round(x), Math.round(y), 2, 1); }
      if (this.lame(i, this.t)) { const [x, y] = near(o, -6, -16, 0); g.fillStyle = 'rgba(80,52,28,.5)'; g.fillRect(Math.round(x), Math.round(y), 3, 2); if ((this.wall * 0.02) % 1 < ms * 0.02) this.bits.sparks(x, y, 2); }
    });
  }
  private strike(s: Seen, calm: boolean): void {
    const m = s.moment; if (!m) { if (s.kind === 'line' || s.kind === 'flag') this.loud = this.wall; return; }
    const force = FORCE[m.what] ?? 0; if (!force) return;
    const at = m.what === 'rammed' || m.what === 'chopped' || m.what === 'struck' || m.what === 'thrown' || m.what === 'netted' || m.what === 'blocked' ? (m.on ?? m.who) : m.who, p = placeAt(this.film, at, s.at), o = spot(p.s, p.lane), [x, y] = near(o, 0, 0, 14), rig = this.rigs[at]!;
    const wood = ['#93613a', '#bb8850', '#68402a', `#${livery(rig.house).cloth[2].toString(16).padStart(6, '0')}`], g = this.marks.getContext('2d')!, blood = m.what === 'thrown' ? 14 : m.what === 'struck' ? 6 : m.what === 'rammed' ? 5 : m.what === 'wrecked' ? 18 : 0, r = (n: number): number => ((Math.sin(s.at * 0.01 + n * 12.9898) * 43758.5453) % 1 + 1) % 1;
    if (force > 0.5) this.loud = this.wall;
    if (m.what !== 'struck' && m.what !== 'thrown' && m.what !== 'blocked' && m.what !== 'squeezed') { this.bits.splinters(x, y, r(1) < 0.5 ? 1 : -1, wood, Math.round(16 * force), y + 14); for (let n = 0; n < 11 * force; n++) { g.fillStyle = wood[n % 3]!; g.fillRect(Math.round(x + (r(n) - 0.5) * 64), Math.round(y + 14 + (r(n + 40) - 0.5) * 26), 2 + Math.floor(r(n + 80) * 4), 1); } }
    this.bits.sparks(x, y - 12, Math.round(12 * force)); for (let n = 0; n < 7 * force; n++) this.bits.dust(x, y + 14, n % 2 ? 1 : -1, 1.6);
    for (let n = 0; n < blood * 2; n++) { g.fillStyle = n % 3 ? '#8e2a26' : '#a92b27'; g.fillRect(Math.round(x + (r(n + 7) - 0.5) * 46), Math.round(y + 16 + (r(n + 60) - 0.5) * 20), 1 + Math.floor(r(n + 21) * 3), 1 + Math.floor(r(n + 5) * 2)); }
    if (SHAKE[m.what]) this.jolt = { at: this.wall, size: SHAKE[m.what]! }; if (m.what === 'wrecked' && !calm && this.wall - this.flashed > 400) this.flashed = this.wall;
  }

  // ── Pictures ─────────────────────────────────────────────────────────────
  private idOf(f: Figure): number { let n = this.ids.get(f); if (n === undefined) this.ids.set(f, n = this.nextId++); return n; }
  private body(i: number, q: number): [HTMLCanvasElement, HTMLCanvasElement] {
    const l = this.looks[i]!, key = `c${cartKey(l)}/${q}`; let made: ReturnType<typeof cartArt> | null = null; const get = (): ReturnType<typeof cartArt> => (made ??= cartArt(l, q));
    return [this.frames.get(`${key}b`, () => get().back), this.frames.get(`${key}f`, () => get().front)];
  }
  private wheel(i: number, q: number, side: 0 | 1, spin: number, off: boolean): HTMLCanvasElement { const l = this.looks[i]!; return this.frames.get(`w${cartKey(l)}/${q}${side}${off ? 'x' : spin}`, () => wheelArt(l, q, side, spin, off)); }
  private crew(i: number, w: 0 | 1, s: CrewSpec): HTMLCanvasElement { const r = this.rigs[i]!, who = w ? r.behind : r.driver; return this.frames.get(`p${this.idOf(who)}.${r.house}.${s.act}${s.frame}${s.holds ? s.holds.kind + (s.holds.step ?? 0) : ''}${s.aim ?? 0}`, () => crewFrame(who, r.house, s)); }
  private horse(l: HorseLook, th: number, state: State, f: number): { c: HTMLCanvasElement; x: number; y: number; flip: boolean } { const { view, flip } = horseView(th), size = horseSize(view); return { c: this.frames.get(`h${l.coat}${l.step}${l.house}${l.pattern ?? ''}${view}${state}${f}`, () => pullingFrame(l, view, state, f)), x: size.x, y: size.y, flip }; }
  /** Everything that can be made ready before the flag, so that nothing has to be drawn for the first time while it matters. */
  private warmth(): (() => void)[] {
    const out: (() => void)[] = [];
    this.rigs.forEach((_, i) => {
      const { weapon } = this.rigs[i]!.build, holds = weapon ? { kind: weapon.kind, step: weapon.step ?? 0 } : null;
      for (const l of this.horses[i]!) for (let f = 2; f < 10; f++) for (const th of [0, -Math.PI / 4, -Math.PI]) out.push(() => this.horse(l, th, 'lanceCharge', f));
      for (let f = 0; f < 4; f++) out.push(() => this.crew(i, 0, { act: 'drive', frame: f, holds: null }), () => this.crew(i, 1, { act: 'ready', frame: f, holds }));
      for (let q = 0; q < 32; q++) { out.push(() => this.body(i, q)); for (let s = 0; s < SPINS; s++) out.push(() => { this.wheel(i, q, 0, s, false); this.wheel(i, q, 1, s, false); }); }
      for (let f = 0; f < CREW_ACTS.swing; f++) out.push(() => this.crew(i, 1, { act: 'swing', frame: f, holds, aim: 0 })); for (let f = 0; f < 3; f++) out.push(() => this.crew(i, 1, { act: 'struck', frame: f, holds }));
      out.push(() => this.frames.get(`x${cartKey(this.looks[i]!)}`, () => wreckArt(this.looks[i]!, i)));
    });
    return out;
  }
  /** Paint ahead for so many milliseconds. True once there is nothing left to do. */
  warm(ms: number): boolean { const until = performance.now() + ms; while (this.todo.length && performance.now() < until) this.todo.shift()!(); return !this.todo.length; }

  private stamp(c: HTMLCanvasElement, x: number, y: number, ox: number, oy: number, flip = false): void {
    const g = this.ctx; if (!flip) { g.drawImage(c, Math.round(x) - ox, Math.round(y) - oy); return; }
    g.setTransform(-1, 0, 0, 1, Math.round(x), Math.round(y)); g.drawImage(c, -ox, -oy); g.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ── The race ─────────────────────────────────────────────────────────────
  private act(i: number, w: 0 | 1): CrewSpec {
    const t = this.t, { weapon } = this.rigs[i]!.build, thrownNet = weapon?.kind === 'net' && this.film.swings.some((s) => s.who === i && t > s.at + 200), holds = w && weapon && !thrownNet ? { kind: weapon.kind, step: weapon.step ?? 0 } : null, jog = Math.floor(t / 90 + i * 1.7 + w) % 4;
    if (t > this.film.finish + 200 && this.film.race.places![0] === i) return { act: 'cheer', frame: Math.floor(this.wall / 130) % 4, holds: holds?.kind === 'shield' ? null : holds };
    for (const s of this.film.seen) { const age = t - s.at; if (age < 0) break; if (age < 330 && s.moment && (s.kind === 'struck' && s.moment.on === i && w || (s.kind === 'rammed' && s.moment.on === i || (s.kind === 'clipped' || s.kind === 'wreckage' || s.kind === 'cow') && s.moment.who === i))) return { act: 'struck', frame: Math.min(2, Math.floor(age / 110)), holds }; }
    if (w) for (const s of this.film.swings) {
      const mine = s.who === i, blocks = s.on === i && !s.lands && weapon?.kind === 'shield'; if (!mine && !blocks) continue;
      let age = t - s.at + SWING_HOLD[0] + SWING_HOLD[1], f = 0; if (age < 0) continue; while (f < SWING_HOLD.length && age >= SWING_HOLD[f]!) age -= SWING_HOLD[f++]!;
      if (f < SWING_HOLD.length) { let aim: -1 | 0 | 1 = 0; if (mine && s.on !== null) { const a = placeAt(this.film, i, t), z = placeAt(this.film, s.on, t), dy = near(spot(z.s, z.lane), 0, 0, 0)[1] - near(spot(a.s, a.lane), 0, 0, 0)[1]; aim = dy > 10 ? 1 : dy < -10 ? -1 : 0; } return { act: 'swing', frame: f, holds: weapon ? { kind: weapon.kind, step: weapon.step ?? 0 } : null, aim }; }
    }
    if (t < LINED_UP) return w ? { act: 'ready', frame: Math.floor(this.wall / 400) % 2, holds } : { act: 'drive', frame: Math.floor(this.wall / 400) % 2, holds: null };
    if (!w) { const beat = (t * 0.001 + i * 0.77) % 2.3; if (beat < 0.48 || (t > LINED_UP && t < LINED_UP + 480)) return { act: 'crack', frame: Math.floor((beat < 0.48 ? beat : (t - LINED_UP) / 1000) / 0.12) % 4, holds: null }; }
    return { act: w ? 'ready' : 'drive', frame: jog, holds };
  }
  private rig(i: number, add: (u: number, v: number, draw: () => void, bias?: number) => void): void {
    const p = placeAt(this.film, i, this.t), g0 = spot(p.s, p.lane), o: Spot = { ...g0, th: g0.th + p.yaw }, q = facing(o.th), moving = p.speed > 0.015, lame = this.lame(i, this.t), left = Math.cos(o.th) - Math.sin(o.th) < 0, hit = this.film.seen.filter((s) => s.at <= this.t && this.t - s.at < 420 && s.moment && (s.moment.who === i || s.moment.on === i) && FORCE[s.kind]).pop();
    const j = (hit ? Math.sin((this.t - hit.at) / 26) * 3 * (1 - (this.t - hit.at) / 420) : 0) + (moving ? Math.sin(this.t / 47 + i * 2) * 0.8 : 0) + (lame && moving ? Math.abs(Math.sin(this.t / 70)) * 2.4 : 0), [x, y0] = near(o, 0, 0, 0), y = y0 - j, spin = Math.floor((p.s / 5) % SPINS), g = this.ctx, kind = this.looks[i]!.cart.kind;
    add(o.u, o.v, () => { g.fillStyle = 'rgba(48,30,24,.26)'; for (const [f, rx] of [[-2, 22], [48, 24]] as const) { const [sx, sy] = near(o, f, 0, 0); g.beginPath(); g.ellipse(Math.round(sx), Math.round(sy), rx, rx * 0.45, 0, 0, 7); g.fill(); } }, -60);
    add(o.u, o.v, () => {
      const [back, front] = this.body(i, q), { x: ox, y: oy } = CART_SIZE, crew: Item[] = [];
      this.stamp(this.wheel(i, q, 0, spin, lame), x, y0, ox, oy); this.stamp(back, x, y, ox, oy);
      for (const w of [0, 1] as const) { if (w && this.alone(i, this.t)) continue; const f = w ? -7 : 5, n = w ? 5 : -4, [px, py] = near(o, f, n, 7); crew.push([depth(o, f, n), () => this.stamp(this.crew(i, w, this.act(i, w)), px, py - j, CREW_SIZE.x, CREW_SIZE.y, left)]); }
      for (const [, draw] of crew.sort((a, b) => a[0] - b[0])) draw();
      this.stamp(front, x, y, ox, oy); this.stamp(this.wheel(i, q, 1, spin, false), x, y0, ox, oy);
      this.netted(i, x, y);
    });
    this.horses[i]!.forEach((l, n) => {
      const side = n ? 10 : -10, [hx, hy] = near(o, 50, side, 0), c = Math.cos(o.th), s = Math.sin(o.th), stride = Math.floor(p.s / 11 + n * 3 + i * 2), h = this.horse(l, o.th, moving ? 'lanceCharge' : 'idle', moving ? 2 + (((stride % 8) + 8) % 8) : Math.floor(this.wall / 170 + n * 3 + i) % 8);
      add(o.u + 50 * c - side * s, o.v + 50 * s + side * c, () => this.stamp(h.c, hx, hy, h.x, h.y, h.flip));
    });
    // The reins, from the driver's hands to where the bits are.
    add(o.u + 26 * Math.cos(o.th), o.v + 26 * Math.sin(o.th), () => { g.strokeStyle = '#3a2219'; g.lineWidth = 1; for (const n of [-10, 10]) { const a = near(o, 15, n * 0.4, railOf(kind) + 8), z = near(o, 66, n, 40); g.beginPath(); g.moveTo(a[0], a[1] - j); g.quadraticCurveTo((a[0] + z[0]) / 2, (a[1] + z[1]) / 2 + 5, z[0], z[1]); g.stroke(); } }, 30);
  }
  /** A net that has landed stays where it is for a bit. */
  private netted(i: number, x: number, y: number): void { const n = this.film.swings.find((s) => s.kind === 'net' && s.on === i && s.lands && this.t >= s.at && this.t < s.at + 2600); if (n) this.mesh(x, y - 20, 30, clamp((n.at + 2600 - this.t) / 500)); }
  private mesh(x: number, y: number, w: number, solid: number): void {
    const g = this.ctx; g.save(); g.globalAlpha = solid; g.translate(Math.round(x), Math.round(y)); g.strokeStyle = '#efe2c0'; g.lineWidth = 1; g.beginPath();
    for (let i = -3; i <= 3; i++) { const q = (i / 3.4) * w, h = Math.sqrt(Math.max(0, w * w - q * q)); g.moveTo(q, -h * 0.62); g.lineTo(q + 3, h * 0.62); g.moveTo(-h, q * 0.62); g.lineTo(h, q * 0.62 + 2); } g.stroke(); g.restore();
  }
  private flying(): void {
    for (const s of this.film.swings) {
      if (s.kind !== 'net') continue; const u = (this.t - s.at + 330) / 330; if (u < 0 || u > (s.lands ? 1 : 5)) continue;
      const at = (i: number, up: number): [number, number] => { const p = placeAt(this.film, i, Math.min(this.t, s.at)); return near(spot(p.s, p.lane), 0, 0, up); }, a = at(s.who, 44), z = s.on === null ? (() => { const p = placeAt(this.film, s.who, s.at); return near(spot(p.s + 88, p.lane > 4 ? -44 : 52), 0, 0, 0); })() : at(s.on, 20), p = clamp(u);
      this.mesh(a[0] + (z[0] - a[0]) * p, a[1] + (z[1] - a[1]) * p - Math.sin(p * Math.PI) * 26, 8 + 22 * p, clamp(5 - u));
    }
  }
  private wreck(i: number, add: (u: number, v: number, draw: () => void, bias?: number) => void): void {
    const out = this.film.paths[i]!.out!, age = this.t - out, p = placeAt(this.film, i, out - 10), slide = 34 * (1 - (1 - clamp(age / 520)) ** 2), o = spot(p.s + slide, p.lane), [x, y] = near(o, 0, 0, 0), hop = Math.sin(clamp(age / 340) * Math.PI) * 13;
    add(o.u, o.v, () => this.stamp(this.frames.get(`x${cartKey(this.looks[i]!)}`, () => wreckArt(this.looks[i]!, i)), x, y - hop, WRECK_SIZE.x, WRECK_SIZE.y), -20);
    // The horses carry on without them, find the grass, and that is their day.
    const goes = clamp(age / 5200), far = 620 * (1 - (1 - goes) ** 2), lane = p.lane + (-76 - p.lane) * soft((age - 900) / 2600), still = goes >= 1;
    this.horses[i]!.forEach((l, n) => { const h = spot(p.s + 50 + far - (still ? n * 26 : n * 9 * goes), lane + (n ? 10 : -10) - (still ? n * 6 : 0)), [hx, hy] = near(h, 0, 0, 0), art = this.horse(l, h.th, still ? 'idle' : 'lanceCharge', still ? Math.floor(this.wall / 170 + n * 3) % 8 : 2 + (Math.floor((p.s + far) / 11 + n * 3) % 8)); add(h.u, h.v, () => this.stamp(art.c, hx, hy, art.x, art.y, art.flip)); });
  }
  private person(f: Fallen, add: (u: number, v: number, draw: () => void, bias?: number) => void): void {
    const age = this.t - f.at; if (age < 0) return; const rig = this.rigs[f.cart]!, who = f.who ? rig.behind : rig.driver, bare = bareheaded(who), p = clamp(age / 640), [tx, ty] = near(f.to, 0, 0, 0), x = f.from[0] + (tx - f.from[0]) * p, y = f.from[1] + (ty - f.from[1]) * p, up = Math.sin(p * Math.PI) * 38, [u, v] = p < 1 ? onGround(x, y + 14) : [f.to.u, f.to.v];
    if (age < DOWN) {
      const n = age < 500 ? Math.floor(age / 125) : age < 640 ? 4 : age < 780 ? 5 : 6 + (Math.floor(age / 190) % 4);
      add(u, v, () => this.stamp(this.frames.get(`f${this.idOf(who)}${rig.house}${n}`, () => fallFrame(bare, rig.house, n)), x, y - up, FALL_SIZE.x, FALL_SIZE.y, f.left), p < 1 ? 40 : 6); return;
    }
    // Up again. In the middle they stay and shake a fist at everybody who goes by. By the rail they walk off to be sick.
    const since = age - DOWN;
    if (f.inside) {
      const close = this.rigs.some((_, i) => { const { out } = this.film.paths[i]!; if (out !== null && this.t > out) return false; const c = placeAt(this.film, i, this.t), [cx, cy] = near(spot(c.s, c.lane), 0, 0, 0); return Math.hypot(cx - tx, (cy - ty) * 1.6) < 130; }), act: CrewSpec = close ? { act: 'cheer', frame: Math.floor(this.wall / 110) % 4, holds: null } : { act: 'ready', frame: 0, holds: null };
      add(u, v, () => this.stamp(this.frames.get(`b${this.idOf(who)}${rig.house}${act.act}${act.frame}`, () => crewFrame(bare, rig.house, act)), tx, ty, CREW_SIZE.x, CREW_SIZE.y, f.left)); return;
    }
    if (since > 5600) return; const dir = tx > W / 2 ? 1 : -1, all = CLIPS.walk.hold.length, n = Math.floor(this.t / 105) % all;
    add(u, v, () => { this.ctx.globalAlpha = clamp((5600 - since) / 900); this.stamp(this.frames.get(`k${this.idOf(who)}${rig.house}${n}`, () => figureFrame(bare, { house: rig.house, state: 'walk', frame: n, mode: 'foot' })), tx + dir * since * 0.017, ty + since * 0.004, SIZES.foot.x, SIZES.foot.y, dir < 0); this.ctx.globalAlpha = 1; }, 4);
  }
  private roller(w: Loose, add: (u: number, v: number, draw: () => void, bias?: number) => void): void {
    const age = this.t - w.at; if (age < 0) return; const p = clamp(age / 2600), far = 330 * (1 - (1 - p) ** 2), o = spot(w.s + far, clamp(w.lane + w.out * soft(p), -92, 70)), [x, y] = near(o, 0, 0, 0), hop = Math.abs(Math.sin(age / 130)) * 9 * (1 - p) ** 2, wide = Math.abs(Math.cos(o.th) - Math.sin(o.th)) / 1.42, view = Math.round(wide * 3) / 3, turn = p >= 1 ? 'down' : Math.floor(far / 5) % 4;
    add(o.u, o.v, () => this.stamp(this.frames.get(`l${turn}${view}`, () => looseWheel(turn, view)), x + (p > 0.75 && p < 1 ? Math.sin(age / 40) * 2 : 0), y - hop, LOOSE_SIZE.x, LOOSE_SIZE.y));
  }
  private cow(add: (u: number, v: number, draw: () => void, bias?: number) => void): void {
    const c = this.film.cow; if (!c || this.t < c.from) return;
    // It wanders on, has a look, and wanders off to the grass when it has seen enough. Being hit doesn't come into it.
    const home = -84, come = soft((this.t - c.from) / 1300), go = soft((this.t - c.to - 300) / 4200), lane = home + (c.lane - home) * come * (1 - go), o = spot(c.s, lane), [x, y] = near(o, 0, 0, 0), walks = (come > 0 && come < 1) || (go > 0 && go < 1), beat = Math.floor(this.t / (walks ? 190 : 700)) % 2 ? 1 : 0, hurt = c.hit !== null && this.t > c.hit && this.t < c.hit + 260 ? Math.sin((this.t - c.hit) / 22) * 3 : 0, flip = go > 0, p = cowArt(beat, flip);
    add(o.u, o.v, () => this.stamp(this.frames.get(`cow${beat}${flip}`, () => p.buf), x + hurt, y - (walks ? beat : 0), p.x, p.y));
  }
  private geese(): void {
    // One for each lap to go. They leave when they feel it has been long enough.
    const laps = this.film.stretches.filter((s) => s.number % 4 === 0).map((s) => s.to);
    PERCHES.forEach(([x, y], i) => { const at = laps[i] ?? Infinity, age = this.t - at, beat = Math.floor(this.wall / (age > 0 ? 90 : 620) + i) % 2 ? 1 : 0; if (age > 2600) return; const gone = clamp(age / 2600), p = goose(beat, age > -500); this.stamp(this.frames.get(`g${beat}${age > -500}`, () => p.buf), x + gone * 210, y - gone * gone * 260 - (age > 0 ? beat * 3 : 0), p.x, p.y); });
  }

  // ── The camera and the page over it ──────────────────────────────────────
  resize(w: number, h: number): void {
    // The track is what has to fit. Trees can go off the edge.
    const box = { x: 62, y: 28, w: 768, h: 424 }, scale = Math.min(w / box.w, h / box.h); this.fit = { scale, x: (w - box.w * scale) / 2 - box.x * scale, y: (h - box.h * scale) / 2 - box.y * scale, w, h }; this.last = '';
  }
  private camera(): { x: number; y: number; scale: number } {
    const { scale, x, y, w, h } = this.fit; if (this.calm()) return { x, y, scale };
    let to = 0, at: readonly [number, number] = [0, 0], by = 1;
    if (this.t < LINED_UP + 700) {
      // All four on the line, so there's a good look at what everybody brought.
      const all = this.rigs.map((_, i) => { const p = placeAt(this.film, i, this.t); return near(spot(p.s, p.lane), 14, 0, 26); }), mid = (k: 0 | 1): number => all.reduce((n, p) => n + p[k], 0) / all.length;
      to = 1 - soft((this.t - LINED_UP + 200) / 900); at = [mid(0), mid(1)]; by = 1.8;
    }
    else if (this.t > this.film.finish + 500) { const i = this.film.race.places![0]!, p = placeAt(this.film, i, this.t); at = near(spot(p.s, p.lane), 8, 0, 34); to = soft((this.t - this.film.finish - 500) / 900); by = 1.9; }
    else if (this.focus) { const f = this.focus; to = soft((this.t - f.from) / 90 + (this.held > 0 ? 1 : 0)) * (1 - soft((this.t - f.to) / 420)); at = [f.x, f.y]; by = 1.85; if (this.t > f.to + 420) this.focus = null; }
    if (to <= 0) return { x, y, scale };
    const s = scale * (1 + (by - 1) * to), cx = x + at[0] * scale, cy = y + at[1] * scale, tx = cx + (w / 2 - cx) * to, ty = cy + (h * 0.52 - cy) * to; return { scale: s, x: tx - at[0] * s, y: ty - at[1] * s };
  }
  /** Where a point on the track is over the view, in the page's own pixels. */
  private toPage(x: number, y: number, c: { x: number; y: number; scale: number }): [number, number] { return [c.x + x * c.scale, c.y + y * c.scale]; }

  /** Somebody in the crowd was saving these for a wedding. */
  private ribbons(): void {
    const age = this.wall - this.won; if (this.t <= this.film.finish || this.calm()) return; const i = this.film.race.places![0]!, p = placeAt(this.film, i, this.t), [x, y] = near(spot(p.s, p.lane), 8, 0, 0), { cloth, trim } = livery(this.rigs[i]!.house), colours = [cloth[1], cloth[3] ?? cloth[2], trim[2], 0xf4ecd8], r = (n: number): number => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
    for (let n = 0; n < 90; n++) {
      const t = age - r(n) * 1500; if (t < 0) continue; const life = 1700 + r(n + 200) * 1100, k = (t % (life + 900)) / life; if (t > life && age > 9000) continue; const lands = k >= 1, turn = Math.floor(this.wall / 90 + n) % 3;
      this.ctx.fillStyle = `#${colours[n % 4]!.toString(16).padStart(6, '0')}`; this.ctx.fillRect(Math.round(x + (r(n + 50) - 0.5) * 210 + (lands ? 0 : Math.sin(t / 260 + n) * 7)), Math.round(y + (r(n + 90) - 0.5) * 50 - (1 - Math.min(1, k)) * 150), lands || turn ? 3 : 1, lands ? 1 : turn === 1 ? 1 : 3);
    }
  }

  draw(): { tags: Tag[]; pops: Pop[]; close: boolean } {
    const g = this.ctx, calm = this.calm(), behind: Item[] = [], front: Item[] = [], add = (u: number, v: number, draw: () => void, bias = 0): void => { (beyond(u, v) ? behind : front).push([u + v + bias, draw]); };
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    this.rigs.forEach((_, i) => { const { out } = this.film.paths[i]!; if (out !== null && this.t >= out) this.wreck(i, add); else this.rig(i, add); });
    for (const f of this.fallen) this.person(f, add); for (const w of this.wheels) this.roller(w, add); this.cow(add);
    const run = (l: Item[]): void => { for (const [, d] of l.sort((a, b) => a[0] - b[0])) d(); };
    run(behind); g.drawImage(this.ground.wall, 0, 0); this.geese(); run(front); this.flying(); this.bits.draw(g, 0, 0, ['dust', 'splinter', 'spark']); this.ribbons();
    const busy = this.wall - this.loud < 1500, beat = Math.floor(this.wall / (busy ? 150 : 480)) % 2; this.ground.crowd.forEach((c, i) => c.classList.toggle('is-off', i !== beat));
    const cam = this.camera(), j = this.jolt ? shakeAt(this.jolt.size, this.wall - this.jolt.at, calm) : { x: 0, y: 0, edge: 0 }, look = `translate(${(cam.x + j.x).toFixed(1)}px, ${(cam.y + j.y).toFixed(1)}px) scale(${cam.scale.toFixed(4)})`;
    if (look !== this.last) { this.last = look; this.world.style.transform = look; this.world.classList.toggle('is-small', cam.scale * (window.devicePixelRatio || 1) < 1.5); }
    this.edge.style.opacity = j.edge.toFixed(2); this.white.style.opacity = calm ? '0' : (flashAt(this.wall - this.flashed, false) * 0.6).toFixed(2);
    const close = cam.scale > this.fit.scale * 1.2, tags = this.rigs.flatMap((_, i): Tag[] => { const { out } = this.film.paths[i]!; if (out !== null && this.t >= out) return []; const p = placeAt(this.film, i, this.t), [x, y] = this.toPage(...near(spot(p.s, p.lane), 0, 0, 86), cam); return [{ x, y, cart: i, pips: pip(this.hull(i, this.t)), of: pip(this.film.race.grid[i]!.full) }]; });
    const pops = this.film.seen.flatMap((s, n): Pop[] => { const age = this.t - s.at; if (!s.credit || age < 0 || age > 1300) return []; const p = placeAt(this.film, s.credit.over, s.at), [x, y] = this.toPage(...near(spot(p.s, p.lane), 0, 0, 62 + age / 55), cam); return [{ key: String(n), x, y, text: s.credit.pop, good: s.credit.good, age }]; });
    return { tags, pops, close };
  }
}
