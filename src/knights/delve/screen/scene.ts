// src/knights/delve/screen/scene.ts — the hole on one canvas: the passage with its two doors, whichever room is behind them, everybody in
// it, the skeletons who have come to watch, and the dark. It runs a film (film.ts) and decides nothing.
import { bareheaded, FALL_SIZE, fallFrame, HELMET_SIZE, helmetFrame, helmetTurn, type Figure, type HouseId } from '../../../art/knights';
import { Brush } from '../../../art/knights/brush';
import { combatAnchors, combatArt, COMBAT_SIZE } from '../../../art/knights/combatArt';
import { CROWD, crowdArt, DOOR, doorArt, DOORS, FOE_SHAPE, FOE_SIZE, foeArt, LOOT, lootArt, PART, partArt, passageArt, PILE, pileArt, ROOM, roomArt, scarf, type FoePose } from '../../../art/knights/delve';
import { drawSidearm } from '../../../art/knights/injury';
import { skeleton } from '../../../art/knights/quests/beasts';
import { flame, meat, netting, shadow, stain } from '../../beasts/screen/scene';
import { FrameCache, toCanvas } from '../../joust/canvas';
import { Particles } from '../../joust/particles';
import { looseAt, type Loose } from '../../pairs/screen/film';
import { poseFor, type Bearing } from '../../pairs/screen/poses';
import type { KnightsAudio } from '../../sound';
import type { Doors, Foe, Thing, Which } from '../types';
import { bitAt, delvePace, FOE_ART, foeAt, HALL, lootAt, manAt, stateOf, thrownAt, type Bit, type DelveCue, type DelveFilm, type FoeNow, type ManNow } from './film';
import { hearClap, hearDelve, hearDoor } from './sounds';

type Ctx = CanvasRenderingContext2D;
const TONE = { good: '#a5e88a', bad: '#ff9c80', plain: '#e6ebf7' } as const, MINE = '#fffaf0', THEIRS = '#e8483a', GOLDEN = '#ffd765';
const RED = ['#7d1029', '#b01a30', '#d92b36'], BONES = ['#fbf6e6', '#e8dfcf', '#b3a9ae'], FEATHERS = ['#ffffff', '#f4f2f0', '#d3cfd8'], GREEN = ['#7fae3a', '#a9cf5a', '#e0453a'], COLD = ['#dff4ff', '#a9d4f0', '#7fb0d8'], GEAR = 96;
/** What comes out of each of them. */
const BITS: Readonly<Record<Foe, readonly string[]>> = { boar: RED, wolves: RED, bear: RED, skeletons: BONES, troll: ['#5f7f6a', '#8cae92', '#b01a30'], dragon: ['#ff9a2e', '#ffd45a', '#d8481f'], basilisk: GREEN, ghost: COLD, goose: FEATHERS };
/** What each of them has behind it, once something has been through it. */
const JUNK: Readonly<Record<Foe, readonly string[]>> = { boar: ['#a8692c', '#d9ac54', '#6b3d1c'], wolves: ['#fbf6e6', '#d2ccc8', '#8a5a34'], bear: ['#e09a28', '#f8c850', '#6b3d1c'], skeletons: ['#8a5a34', '#6b3d1c', '#e8dfcf'], troll: ['#7a4fa0', '#cfa8ee', '#8a5a34'], dragon: ['#ffd765', '#f4c653', '#b8892a'], basilisk: ['#b3a9ae', '#8a8494', '#d3cfd8'], ghost: ['#ffffff', '#f4f2f0', '#e07a70'], goose: ['#c04a92', '#ffb8dc', '#d3cfd8'] };
/** From the top of the stand to the front of the floor, and how much floor there is in front of that. */
const TALL = 156, BELOW = 14, STAND = [-206, -150, -94] as const, WALK = 760, SWING = 420, /** How far to the right of its door the loot is. */ LOOT_AT = 40;
const round = (n: number, to: number): number => Math.round(n * to) / to;
const settle = (p: FoePose): FoePose => ({ up: round(p.up, 6), snap: round(p.snap, 6), gait: p.amp ? round(((p.gait % 1) + 1) % 1, 12) : 0, amp: round(p.amp, 3), idle: round(p.idle, 3), hurt: p.hurt, blink: p.blink, bloody: round(p.bloody, 5), dead: round(p.dead, 8), held: p.held, lost: p.lost });

export interface Standing { id: string; health: number; wind: number }
interface Passage { men: readonly Standing[]; doors: Doors; floor: number; black: boolean; chosen: Which | null; going: { id: string; at: number; then(): void } | null }
interface Light { x: number; y: number; r: number; of: number }

export class DelveScene {
  private readonly frames = new FrameCache(900);
  private readonly bits = new Particles();
  private readonly world = document.createElement('canvas');
  private readonly dark = document.createElement('canvas');
  private back: HTMLCanvasElement | null = null;
  private film: DelveFilm | null = null;
  private hall: Passage | null = null;
  private figures: ReadonlyMap<string, Figure> = new Map();
  private house: HouseId = 'lastlight-teal';
  private t = 0; private painted = 0; private cue = 0; private wall = 0; private claps = 0; private puffs = 0; private look = 0; private alone = false;
  /** How long it has been stopped at the question. */
  private waited = 0;
  /** Since this place came out of the dark. */
  private since = 0;
  private pile = { crowns: 0, chests: 0, bump: -9999 };
  /** On their way up the stairs with all of it, and from when. */
  private off: { at: number; then(): void } | null = null;
  /** Whoever is being left, from when, and what comes after. Nobody claps, and nobody moves. */
  private stays: { id: string; at: number; then: (() => void) | null } | null = null;
  private shake = { at: -9999, force: 0 };
  private w = 1; private h = 1; private top = 0; private foot = 1; private view = { zoom: 1, x: 0, y: 0 };
  /** How far the picture is lifted, to make room for whatever is along the bottom, and how far it should be. */
  private raised = { now: 0, want: 0 };

  constructor(readonly canvas: HTMLCanvasElement, private readonly still: boolean, private readonly audio?: KnightsAudio) {}

  /** Who has come down. */
  dress(figures: ReadonlyMap<string, Figure>, house: HouseId): void { this.figures = figures; this.house = house; this.frames.clear(); this.pile = { crowns: 0, chests: 0, bump: -9999 }; }
  /** The passage, and two doors. */
  passage(men: readonly Standing[], doors: Doors, floor: number, black: boolean): void {
    this.hall = { men, doors, floor, black, chosen: null, going: null }; this.film = null; this.back = toCanvas(passageArt(black)); this.alone = black; this.fresh(floor); this.t = 0;
  }
  choose(which: Which | null): void { if (this.hall) this.hall.chosen = which; }
  /** Somebody goes up to the door they chose, and through it. */
  enter(id: string, then: () => void): void { if (this.hall && this.hall.chosen !== null && !this.hall.going) this.hall.going = { id, at: this.t, then }; }
  /** What is behind it. */
  room(film: DelveFilm, black: boolean): void {
    this.hall = null; this.film = film; this.back = toCanvas(roomArt(FOE_ART[film.foe])); this.alone = black; this.fresh(film.seed); this.t = 0; this.cue = 0; this.painted = 0;
  }
  /** The rest of the same fight, from where it stopped. */
  more(film: DelveFilm): void { this.film = film; this.painted = this.t; this.cue = film.cues.filter((c) => c.at <= this.t).length; }
  /** Home. They take it with them. */
  leave(then: () => void): void { this.off = { at: this.wall, then }; }
  /** Somebody stays where they are, with a torch beside them, and the picture holds on it. Without `then` it was done before this was opened. */
  rest(id: string, then: (() => void) | null = null): void { this.stays = { id, at: then ? this.wall : -9999, then }; this.claps = 9999; }
  private fresh(seed: number): void { this.since = 0; this.off = this.stays = null; this.bits.reset(seed); this.shake.at = -9999; this.look = 0; this.puffs = 0; this.claps = 0; }

  get time(): number { return this.t; }
  /** Whether the film has got to where it stops, for a question or for good. */
  get done(): boolean { return this.film !== null && this.t >= (this.film.asks ?? this.film.length); }
  man(id: string): ManNow | null { return this.film ? manAt(this.film, id, this.t, this.still, this.waited) : null; }
  foe(i: number, t = this.t): FoeNow { return foeAt(this.film!, i, t, this.still, t === this.t ? this.waited : 0); }
  /** Straight to the end of what there is. */
  skip(): void { const f = this.film; if (f) { this.t = f.asks ?? f.length; this.cue = f.cues.length; if (f.won) this.gain(f, false); } }
  setPile(crowns: number, chests: number): void { this.pile = { ...this.pile, crowns, chests }; }
  get crowns(): number { return this.pile.crowns; }

  resize(w: number, h: number, top: number, foot: number, dpr: number): void {
    const density = Math.min(dpr, 2);
    this.w = w; this.h = h; this.top = top; this.foot = foot;
    this.canvas.width = Math.max(1, Math.round(w * density)); this.canvas.height = Math.max(1, Math.round(h * density)); this.frame();
  }
  /** Make this much room at the foot, in the page's pixels, without anybody getting smaller. */
  raise(by: number): void { this.raised.want = Math.max(0, by); if (this.still || this.hall) this.raised.now = this.raised.want; }
  /** Where the world is on the screen: worked out afresh whenever anything has moved. */
  private frame(): void {
    const tall = TALL + HALL.front + BELOW, room = Math.max(60, this.foot - this.top), wide = this.hall ? 466 : 400, zoom = Math.min(this.w / wide, room / tall), lift = Math.max(0, room / zoom - tall) * 0.45, middle = this.hall ? -9 : this.look;
    this.view = { zoom, x: this.w / zoom / 2 - middle, y: (this.foot - this.raised.now) / zoom - HALL.front - BELOW - lift };
  }
  /** A place in the world, in the page's own pixels. */
  spot(x: number, y: number): { x: number; y: number; zoom: number } { const { zoom, x: ox, y: oy } = this.view; return { x: (x + ox) * zoom, y: (y + oy) * zoom, zoom }; }

  tick(real: number, speed: number): void {
    this.wall += real; this.since += real; this.raised.now += (this.raised.want - this.raised.now) * Math.min(1, real / 130);
    const f = this.film, p = this.hall, going = this.off, stays = this.stays;
    if (stays?.then && this.wall - stays.at > HOLD) { const { then } = stays; stays.then = null; then(); }
    if (going && this.wall - going.at > (this.still ? 0 : 1250)) { this.off = { at: going.at, then: () => undefined }; going.then(); }
    if (p) {
      this.t += real;
      if (p.going) {
        const ms = this.t - p.going.at, long = this.still ? 200 : WALK + SWING;
        if (!this.still && ms >= WALK - 60 && ms - real < WALK - 60) hearDoor(this.audio, p.black);
        if (ms >= long + 260) { const { then } = p.going; p.going = { ...p.going, then: () => undefined }; then(); }
      }
    }
    if (f) {
      const end = f.asks ?? f.length; this.waited = this.t >= end ? this.waited + real : 0;
      for (let left = real * speed; left > 0 && this.t < end;) { const step = Math.min(left, 8); left -= step; this.t = Math.min(end, this.t + step * (this.still ? 1 : delvePace(f, this.t))); }
      for (; this.cue < f.cues.length && f.cues[this.cue]!.at <= this.t; this.cue++) this.happen(f.cues[this.cue]!, f, speed);
      if (!this.still && real > 0 && this.t < end) {
        this.puffs += real * speed;
        if (this.puffs > 80) {
          this.puffs = 0;
          for (const m of f.men) { const k = manAt(f, m.id, this.t); if (k.as.is === 'run') this.bits.dust(k.x - k.dir * 9, k.y + 1, k.dir, 0.55, ['#8a86a0', '#6c6884']); }
          f.pack.forEach((_, i) => { const b = this.foe(i); if (b.there && !b.down && b.pose.amp > 0.6 && f.foe !== 'ghost') this.bits.dust(b.x - b.dir * 22, b.y + 1, b.dir, f.foe === 'goose' ? 0.35 : f.pack.length > 1 ? 0.6 : 1, ['#8a86a0', '#6c6884']); });
        }
      }
      if (this.t > f.settled && f.asks === null) { const was = clapAt(this.claps, f.got); this.claps += real; const now = clapAt(this.claps, f.got); if (now !== was && this.claps < (f.got ? ALL + 2400 : 2600)) hearClap(this.audio, now, f.got ? false : this.alone); }
      this.ahead(f, speed);
    }
    this.bits.tick(real * Math.min(speed, 3));
  }
  private ahead(f: DelveFilm, speed: number): void {
    const until = performance.now() + 5, reach = Math.min(f.length, this.t + 1600 * Math.min(speed, 3));
    this.painted = Math.max(this.painted, this.t);
    while (this.painted < reach && performance.now() < until) { for (const m of f.men) this.person(manAt(f, m.id, this.painted, this.still)); f.pack.forEach((_, i) => { const b = this.foe(i, this.painted); if (b.there) this.beast(f.foe, b); }); this.painted += this.still ? 120 : 20; }
  }
  private gain(f: DelveFilm, seen = true): void {
    const text = f.pops.find((p) => p.on === 'pile')?.text ?? '+0'; if (this.pile.bump >= 0) return;
    this.pile = { crowns: this.pile.crowns + Number(text.slice(1)), chests: this.pile.chests + (f.loot === 'chest' ? 1 : 0), bump: seen ? this.wall : 0 };
  }

  private happen(c: DelveCue, f: DelveFilm, speed: number): void {
    hearDelve(this.audio, c, f.foe, speed);
    if (c.noise === 'loot') { this.pile.bump = -9999; this.gain(f); }
    if (this.still) return;
    const { x, y, up, dir } = c, at = y - up, hit = (force: number): void => { this.shake = { at: this.wall, force }; }, mine = typeof c.on === 'string', out = mine ? RED : BITS[f.foe], fly = (n: number): void => this.bits.splinters(x - dir * 6, at, dir, out, n, y + 3), dust = (n: number, force: number): void => { for (let i = 0; i < n; i++) this.bits.dust(x + (i - n / 2) * 8, y + 3, i % 2 ? 1 : -1, force, ['#8a86a0', '#6c6884', '#a9a4bd']); };
    switch (c.noise) {
      case 'clang': this.bits.sparks(x - dir * 12, at, 14); hit(3); break;
      case 'glance': case 'scrape': this.bits.sparks(x - dir * 10, at, 6); hit(1); break;
      case 'shoved': this.bits.sparks(x - dir * 8, at, 4); dust(5, 0.8); hit(2.5); break;
      case 'face': hit(3.5); dust(9, 1); break;
      case 'crash': hit(9); dust(12, 1.4); for (let i = 0; i < 34; i++) this.bits.splinters(x + 6 + (i % 6) * 6, y - 8 - (i % 7) * 7, i % 3 ? 1 : -1, JUNK[f.foe], 1, y + 6 + (i % 5) * 4); break;
      case 'rush': this.bits.sparks(x, at, 30); fly(26); hit(12); dust(14, 1.4); break;
      case 'bite': case 'cut': this.bits.sparks(x - dir * 8, at, 5); fly(5); hit(1.5); break;
      case 'maul': case 'deep': this.bits.sparks(x - dir * 8, at, 9); fly(12); hit(4.5); break;
      case 'floor': case 'kill': this.bits.sparks(x - dir * 8, at, 16); fly(20); hit(8); break;
      case 'shield': this.bits.sparks(x - dir * 16, at + 6, 7); this.bits.splinters(x - dir * 14, at + 6, dir, ['#b07a46', '#d9a868', '#7b4e2c'], 6, y + 3); hit(2); break;
      case 'thud': hit(4); dust(12, 1.2); break;
      // The ceiling has something to say about it as well.
      case 'topple': hit(13); dust(22, 1.8); for (let i = 0; i < 26; i++) this.bits.splinters(-190 + i * 15, -120 - (i % 5) * 8, i % 2 ? 1 : -1, ['#8a86a0', '#6c6884', '#a9a4bd'], 1, (i % 7) * 6 - 14); break;
      case 'torch': this.bits.sparks(x, at - 8, 14); break;
      case 'loot': hit(1.5); this.bits.sparks(x, y - 14, 14); for (let i = 0; i < 8; i++) this.bits.splinters(x, y - 12, i % 2 ? 1 : -1, ['#ffd765', '#f4c653', '#b8892a'], 1, y + 4); break;
      default:
    }
  }

  // ── Pictures ───────────────────────────────────────────────────────────────
  private person(k: ManNow): { art: HTMLCanvasElement; ax: number; ay: number } {
    const own = this.figures.get(k.id)!, figure = k.bare ? bareheaded(own) : own, { as } = k;
    if (as.is === 'fallen') return { art: this.frames.get(`${k.id}-fallen-${as.frame}`, () => fallFrame(bareheaded(own), this.house, as.frame)), ax: FALL_SIZE.x, ay: FALL_SIZE.y };
    const how = as.is === 'clash' ? `${as.move}-${as.attacking}-${as.ms}` : Object.values(as).join('-');
    return { art: this.frames.get(`${k.id}${k.bare ? '-bare' : ''}-${how}`, () => combatArt(figure, this.house, poseFor(figure, as))), ax: COMBAT_SIZE.x, ay: COMBAT_SIZE.y };
  }
  private beast(foe: Foe, b: FoeNow): HTMLCanvasElement { const p = settle(b.pose); return this.frames.get(`${foe}-${Object.values(p).join('_')}`, () => foeArt(FOE_ART[foe], p)); }
  /** Two of the crowd, down on the floor in their scarves. */
  private bearer(step: number, lifting: boolean, side: 0 | 1): HTMLCanvasElement {
    return this.frames.get(`bearer-${step}-${lifting}-${side}`, () => {
      const b = new Brush(80, 90, 40, 80), s = [0, 1, 0, -1][step]!, hands = lifting ? ([[[-9, -32], [-6, -42]], [[11, -32], [9, -42]]] as const) : ([[[-10, -25], [-8 + s * 3, -16]], [[12, -25], [12 - s * 3, -16]]] as const);
      b.at(0, Math.abs(s) * -1.5, s * 4, () => { skeleton(b, hands); scarf(b, side, 1, -35, s * 8); }); return b.out;
    });
  }

  draw(): void {
    const out = this.canvas.getContext('2d'), ctx = this.world.getContext('2d'), f = this.film, p = this.hall;
    if (!out || !ctx || !this.back || (!f && !p)) return;
    const men: ManNow[] = f ? f.men.map((m) => manAt(f, m.id, this.t, this.still, this.waited)) : this.waiting(p!), foes = f ? f.pack.map((_, i) => this.foe(i)) : [];
    // Whoever is walking takes the rest of them, and the pile, off to the left.
    const away = this.off ? (this.still ? 999 : Math.max(0, this.wall - this.off.at) ** 1.25 * 0.047) : 0;
    const borne: ManNow[] = [];
    const stays = this.stays, them = stays && men.find((m) => m.id === stays.id);
    if (them) {
      const by = men.find((m) => m.id === them.by), u = this.still ? 1 : Math.min(1, (this.wall - stays!.at) / 520);
      if (by) { by.carrying = null; them.by = null; them.x = by.x + 60; them.y = by.y - 4; }
      them.lift = 12; them.as = { is: 'fallen', frame: 5 };
      // The others stand back from them, one side or the other, and look.
      for (const m of men) if (!m.down) { const left = m === by || (!by && m.x < them.x), to = left ? Math.min(m.x, them.x - 62) : Math.max(m.x, them.x + 70), far = to - m.x; m.x += far * u; m.dir = u < 1 && Math.abs(far) > 4 ? (far < 0 ? -1 : 1) : left ? 1 : -1; m.as = u < 1 && Math.abs(far) > 4 ? { is: 'run', frame: ((Math.floor((m.x * m.dir) / 6.5) % 8) + 8) % 8 } : { is: 'look' }; }
    }
    if (away) {
      // Somebody with their hands free picks up whoever is on the floor. When nobody has, the skeletons do it.
      const free = men.filter((m) => !m.down && !m.carrying);
      for (const m of men) if (m.down && !m.by && m !== them) { const c = free.shift(); if (c) { m.by = c.id; c.carrying = m.id; m.x = c.x; m.y = c.y; m.dir = 1; m.lift = 50; } else { m.lift = 40; borne.push(m); } }
      men.forEach((m, i) => { if (m === them) return; m.x -= away; if (!m.down) { m.dir = -1; m.as = { is: 'run', frame: ((Math.floor((-m.x + i * 20) / 6.5) % 8) + 8) % 8 }; } });
    }
    if (f && !this.still) {
      const xs = [...men.filter((m) => !m.by && m.x > -125 && !(m.down && f.men.some((o) => o.id === m.id && o.waits === Infinity))).map((m) => m.x), ...foes.filter((b) => b.there && !b.down && b.x < 190).map((b) => b.x)], room = Math.max(0, HALL.half - 12 - this.w / this.view.zoom / 2), over = this.t > f.settled && f.won, want = them ? Math.max(-room, Math.min(room, them.x)) : over && !f.got ? -room : xs.length ? Math.max(-room, Math.min(room, (Math.min(...xs) + Math.max(...xs)) / 2)) : 0;
      this.look += (want - this.look) * 0.05;
    }
    this.frame();
    const { zoom } = this.view, w = Math.ceil(this.w / zoom) + 2, h = Math.ceil(this.h / zoom) + 2;
    if (this.world.width < w || this.world.height < h) { this.world.width = Math.max(w, this.world.width); this.world.height = Math.max(h, this.world.height); }
    if (this.dark.width !== this.world.width || this.dark.height !== this.world.height) { this.dark.width = this.world.width; this.dark.height = this.world.height; }
    const age = this.wall - this.shake.at, jolt = this.still || age > 320 ? 0 : this.shake.force * (1 - age / 320), wantX = this.view.x + Math.sin(age / 17) * jolt, wantY = this.view.y + Math.cos(age / 13) * jolt * 0.7, ox = Math.ceil(wantX), oy = Math.ceil(wantY);
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#0b0714'; ctx.fillRect(0, 0, w, h);
    const lights: Light[] = [];
    if (!p) this.crowd(ctx, ox, oy, lights, true);
    ctx.drawImage(this.back, ox - ROOM.x, oy - ROOM.y);
    if (!p) this.crowd(ctx, ox, oy, lights, false);
    const flick = (n: number): number => (this.still ? 1 : 1 + Math.sin(this.wall / 71 + n * 2.1) * 0.025 + Math.sin(this.wall / 29 + n) * 0.02), torch = (x: number, y: number, r: number, n: number): void => { flame(ctx, ox + x, oy + y, this.still ? 0 : this.wall + n * 130); lights.push({ x, y: y - 30, r: r * flick(n), of: 1 }); };
    if (p) { this.doorway(ctx, p, ox, oy, lights); torch(-60, ROOM.back - 30, 120, 0); torch(77, ROOM.back - 40, 96, 1); lights.push({ x: -150, y: -30, r: 100, of: 0.8 }); }
    else { torch(-96, ROOM.back - 14, 128, 0); torch(118, ROOM.back - 14, 104, 1); }

    for (const s of f?.stains ?? []) if (this.t >= s.at) stain(ctx, ox + s.x, oy + s.y, s.size);
    for (const j of f?.wrecks ?? []) if (this.t >= j.at) JUNK[f!.foe].forEach((c, n) => { ctx.fillStyle = c; for (let i = n; i < 21; i += 3) { const px = ((i * 37) % 70) - 35, py = ((i * 23) % 26) - 6; ctx.fillRect(Math.round(ox + j.x + px), Math.round(oy + j.y + py), 3 + (i % 3) * 2, 2 + (i % 2)); } });
    const flying = (l: Pick<Loose, 'at'>): boolean => !this.still && this.t < l.at + 570, loose = (f?.loose ?? []).filter((l) => this.t >= l.at);
    for (const l of loose) if (!flying(l)) this.thing(ctx, l, ox, oy);
    const bits = (f?.bits ?? []).filter((b) => this.t >= b.at);
    for (const b of bits) if (!flying(b)) this.bit(ctx, f!.foe, b, ox, oy);

    const all: { y: number; draw(): void }[] = [], [px, py] = HALL.pile;
    const gone = f?.bearers.length ? this.t - f.settled - 600 : 0, slide = away ? -away * 1.15 : gone > 0 ? (this.still ? 999 : (gone / 2600) ** 1.4 * 460) : 0;
    if (this.pile.crowns > 0 && slide < 600 && slide > -260) all.push({ y: py, draw: () => { this.heap(ctx, ox + (p ? -34 : px + slide), oy + py + (p ? 4 : 0)); if (slide > 0) this.carrier(ctx, ox + px + slide - 34, oy + py - 2, 1, false); } });
    lights.push({ x: p ? -34 : px + slide, y: py - 8, r: 34, of: this.pile.crowns ? 0.75 : 0 });
    for (const m of men) if (!m.by) all.push({ y: m.y + (m.down ? -8 : m.as.is === 'clash' && m.as.attacking ? 7 : 3), draw: () => { this.stand(ctx, m, ox, oy); const load = m.carrying && men.find((o) => o.id === m.carrying); if (load) this.stand(ctx, load, ox, oy); } });
    if (f) {
      foes.forEach((b, i) => { if (b.there) all.push({ y: b.y + (b.down ? -10 : 0), draw: () => this.prowl(ctx, f, b, i, ox, oy) }); if (b.there && f.foe === 'ghost') lights.push({ x: b.x, y: -44, r: 62, of: 0.7 * b.fade }); if (f.foe === 'dragon' && b.pose.snap > 0.2) lights.push({ x: b.x + b.dir * 80, y: -30, r: 120, of: b.pose.snap }); });
      const l = lootAt(f, this.t, this.still);
      if (l.there && !f.bare) { all.push({ y: l.up > 20 ? 300 : l.y, draw: () => { if (l.up < 2) shadow(ctx, Math.round(ox + l.x), Math.round(oy + l.y), 22); ctx.drawImage(this.frames.get(`loot-${f.loot}`, () => lootArt(f.loot)), Math.round(ox + l.x) - LOOT.x, Math.round(oy + l.y - l.up) - LOOT.y); } }); lights.push({ x: l.x, y: l.y - l.up - 8, r: 40, of: 0.7 }); }
      // A lantern, for as long as they have been here. It moves for nobody.
      if (f.men.some((m) => m.waits !== undefined)) { const [x, y] = HALL.lies; all.push({ y: y - 9, draw: () => lantern(ctx, Math.round(ox + x) + 34, Math.round(oy + y) - 1) }); lights.push({ x: x + 30, y: y - 8, r: 60 * flick(4), of: 1 }); }
      if (them && this.wall - stays!.at > (this.still ? 0 : 380)) { const x = them.x + 42 * (them.x > 120 ? -1 : 1), y = them.y + 7; all.push({ y: y - 6, draw: () => flame(ctx, ox + x, oy + y, this.still ? 0 : this.wall) }); lights.push({ x, y: y - 20, r: 92 * flick(5), of: 1 }); }
      if (f.torch && this.t >= f.torch.at) { const { x, y } = f.torch; all.push({ y, draw: () => flame(ctx, ox + x, oy + y, this.still ? 0 : this.wall) }); lights.push({ x, y: y - 26, r: 96 * flick(5), of: 1 }); }
      const w0 = f.thrown;
      if (w0 && this.t >= w0.at && this.t < w0.until) {
        const at = thrownAt(w0, this.t, this.still), landed = this.t >= w0.land;
        if (w0.what === 'meat') all.push({ y: landed ? at.y - 5 : 400, draw: () => meat(ctx, ox + at.x, oy + at.y - at.up) });
        else if (w0.what === 'bread') all.push({ y: landed ? at.y - 5 : 400, draw: () => bread(ctx, ox + at.x, oy + at.y - at.up) });
        else if (!landed || !foes.some((b) => b.pose.held === 'net')) all.push({ y: 400, draw: () => netting(ctx, ox + at.x, oy + at.y - at.up + (landed ? 20 : 0), landed ? 30 : 8 + 20 * at.over, landed ? 5 : 6 + 13 * at.over, this.still ? 0 : this.t / 90) });
      }
      for (const b of f.bearers) this.lift(all, ctx, b, men.find((m) => m.id === b.id)!, ox, oy);
    }
    for (const m of borne) [-22, 22].forEach((dx, i) => all.push({ y: m.y + (i ? 4 : -12), draw: () => this.carrier(ctx, ox + m.x + dx, oy + m.y + (i ? 5 : -3), -1, true, i ? 1 : 0) }));
    // Whoever is in front has the light with them, and the question puts out most of the rest.
    const asking = them && !away ? (this.still ? 1 : Math.min(1, (this.wall - stays!.at) / 500)) : f?.asks != null && this.t >= f.asks ? Math.min(1, this.still ? 1 : this.waited / 350) : 0;
    if (f) { for (const l of lights) l.of *= 1 - 0.45 * asking; for (const m of men) if (!m.by && (m.x > -122 || m.down)) lights.push({ x: m.x, y: m.y - (m.down ? 10 : 34), r: 74 * flick(3), of: m.down ? 0.6 : 0.9 }); for (const b of foes) if (b.there) lights.push({ x: b.x, y: -34, r: 80, of: (b.down ? 0.4 : 0.6) * (1 - 0.3 * asking) }); }
    for (const d of all.sort((a, b) => a.y - b.y)) d.draw();
    for (const l of loose) if (flying(l)) this.thing(ctx, l, ox, oy);
    for (const b of bits) if (flying(b)) this.bit(ctx, f!.foe, b, ox, oy);
    this.night(ctx, w, h, ox, oy, lights, f?.foe === 'goose' ? 0.34 : this.alone ? 0.86 : 0.7 + 0.14 * asking);
    this.bits.draw(ctx, ox, oy, ['dust', 'splinter', 'spark', 'confetti']);
    if (f) {
      if (!this.still) this.flash(ctx, f, ox, oy);
      for (const m of men) if (!m.by && !m.down && !m.carrying && this.t < f.settled + 200) this.bar(ctx, ox + m.x, oy + m.y, 82, m.health / 14, MINE, m);
      foes.forEach((b) => { if (b.there && !b.down && b.health > 0) this.bar(ctx, ox + b.x, oy + b.y, FOE_SHAPE[FOE_ART[f.foe]].tall + 4 + (f.foe === 'bear' && b.pose.up > 0.4 ? 20 : 0), b.health / f.full, THEIRS); });
    }
    out.imageSmoothingEnabled = false;
    out.drawImage(this.world, ox - wantX, oy - wantY, this.w / zoom, this.h / zoom, 0, 0, this.canvas.width, this.canvas.height);
    this.words(out, f, men, foes, wantX, wantY);
    // In and out of the dark.
    const lost = p?.going ? Math.max(0, Math.min(1, (this.t - p.going.at - (this.still ? 0 : WALK + SWING * 0.5)) / 300)) : 0, black = Math.max(lost, this.still ? 0 : 1 - this.since / 420);
    if (black > 0) { out.fillStyle = `rgba(7, 5, 14, ${black.toFixed(3)})`; out.fillRect(0, 0, this.canvas.width, this.canvas.height); }
  }

  /** Words go on at full resolution, so they stay sharp. */
  private words(out: Ctx, f: DelveFilm | null, men: readonly ManNow[], foes: readonly FoeNow[], wantX: number, wantY: number): void {
    if (!f || this.off || this.stays) return;
    const { zoom } = this.view, s = this.canvas.width / this.w, spot = (x: number, y: number): [number, number] => [(x + wantX) * zoom * s, (y + wantY) * zoom * s];
    const taken: { x: number; y: number; half: number }[] = [], word = (text: string, x: number, wanted: number, size: number, color: string): void => {
      out.font = `400 ${Math.round(size * s)}px "Jersey 10", "Inter", sans-serif`; out.textAlign = 'center'; out.lineJoin = 'round';
      const half = out.measureText(text)?.width / 2 || 0, px = Math.max(half + 6 * s, Math.min(this.canvas.width - half - 6 * s, x)); let y = wanted;
      // Over the top of anything already there.
      for (const o of taken) if (Math.abs(o.y - y) < 24 * s && Math.abs(o.x - px) < o.half + half) y = o.y - 24 * s;
      taken.push({ x: px, y, half });
      out.lineWidth = 5 * s; out.strokeStyle = '#120c1e'; out.strokeText(text, px, y); out.fillStyle = color; out.fillText(text, px, y);
    };
    const over = new Map<string, number>(), low = new Map<string, number>();
    // Newest at the bottom, nearest whoever it is about, and never more than two.
    for (const p of [...f.pops].reverse()) {
      const since = this.t - p.at, id = String(p.on), row = over.get(id) ?? 0;
      if (since < 0 || since > 1150 || row > 1 || (row && low.get(id)! - 24 * s < (this.top + 54) * s)) continue;
      over.set(id, row + 1);
      const m = typeof p.on === 'string' ? men.find((o) => o.id === p.on) : null, b = typeof p.on === 'number' ? foes[p.on] : null, at = p.on === 'pile' ? { x: HALL.pile[0] + 34, y: HALL.pile[1] } : (m ?? b)!, up = p.on === 'pile' ? 16 : m ? (m.down ? 46 : 86) : FOE_SHAPE[FOE_ART[f.foe]].tall + 8, [x, y] = spot(at.x, at.y - up - (this.still ? 0 : Math.min(since, 500) / 60));
      out.globalAlpha = Math.min(1, (1150 - since) / 250); const line = Math.max(y - row * 24 * s, (this.top + 54) * s); low.set(id, line); word(p.text, x, line, p.on === 'pile' ? 34 : 26, p.on === 'pile' ? GOLDEN : TONE[p.tone]);
    }
    out.globalAlpha = 1;
  }

  /** Everybody standing about in the passage, or on their way to the door. */
  private waiting(p: Passage): ManNow[] {
    const up = p.men.filter((m) => m.health > 0), down = p.men.filter((m) => m.health <= 0), first = p.going?.id;
    // Whoever isn't going first does the carrying.
    const free = up.filter((m) => m.id !== first), hands = (first ? free : [...up].reverse()).slice(0, down.length);
    return p.men.map((m, i): ManNow => {
      const by = m.health > 0 ? null : hands[down.indexOf(m)]?.id ?? null, me = by ? p.men.findIndex((o) => o.id === by) : i, state = stateOf(m.health, m.wind), beat = this.still ? 3 : Math.floor(this.t / 190 + i * 3) % 8;
      let x: number = STAND[me]!, y = [8, 0, 10][me]!, as: Bearing | { is: 'fallen'; frame: number } = hands[down.indexOf(m)] ? { is: 'fallen', frame: 6 } : hands.includes(m) ? { is: 'rise', up: 0.92 } : { is: 'guard', beat, ...state };
      if (m.health <= 0 && !by) as = { is: 'fallen', frame: 6 };
      if (p.going?.id === m.id && !this.still) { const u = Math.min(1, (this.t - p.going.at) / WALK), to = DOORS.at[p.chosen!]!; x += (to - x) * u; y += (ROOM.back + 10 - y) * u; if (u < 1) as = { is: 'run', frame: Math.floor(x / 6.5 + 800) % 8 }; }
      return { id: m.id, x, y, dir: 1, lift: by ? 50 : m.health <= 0 ? 12 : 0, as, health: m.health, wind: m.wind, down: m.health <= 0, bare: m.health <= 0, state, by, carrying: hands.includes(m) ? down[hands.indexOf(m)]?.id ?? null : null };
    });
  }
  private doorway(ctx: Ctx, p: Passage, ox: number, oy: number, lights: Light[]): void {
    const y = ROOM.back + 2;
    p.doors.forEach((d, i) => {
      const art = this.frames.get(`door-${p.black}-${!!d.bell}`, () => doorArt(p.black, !!d.bell));
      const x = DOORS.at[i]!, mine = p.chosen === i, open = p.going && mine && !this.still ? Math.max(0, Math.min(1, (this.t - p.going.at - WALK + 60) / SWING)) : 0, nudge = mine && !p.going && !this.still ? Math.max(0, Math.sin(this.wall / 240)) * 0.05 : 0, wide = 1 - 0.86 * open - nudge, loot = this.frames.get(`loot-${d.loot}`, () => lootArt(d.loot));
      // Hung on the left.
      const left = Math.round(ox + x) - 37; ctx.drawImage(art, left - Math.round((DOOR.x - 37) * wide), Math.round(oy + y) - DOOR.y, Math.round(DOOR.w * wide), DOOR.h);
      if (p.chosen === null || mine) lights.push({ x, y: y - 52, r: mine ? 92 : 66, of: mine ? 1 : 0.55 });
      const lx = Math.round(ox + x + LOOT_AT), ly = Math.round(oy + y + 20); if (!d.crowns && d.loot !== 'supper') return; shadow(ctx, lx, ly, 20); ctx.drawImage(loot, lx - LOOT.x, ly - LOOT.y); lights.push({ x: x + LOOT_AT, y: y + 10, r: 36, of: 0.8 });
    });
  }

  private crowd(ctx: Ctx, ox: number, oy: number, lights: Light[], behind: boolean): void {
    // They are painted over the room, inside the stand: the posts go over them again, so nobody is in front of one.
    if (behind) return;
    const f = this.film!, clapping = this.t > f.settled && f.asks === null && !this.stays, alone = this.alone && !(f.got && this.claps > ALL), tense = f.rushes.some((r) => this.t >= r.from && this.t < r.at), hits = f.cues.some((c) => (c.noise === 'floor' || c.noise === 'kill' || c.noise === 'crash' || c.noise === 'rush') && this.t >= c.at && this.t < c.at + 900);
    const beat = this.still ? 3 : tense ? Math.floor(this.wall / 120) % 4 : clapping ? (clapAt(this.claps, f.got) + 4) % 4 : hits ? 1 : Math.floor(this.wall / 2600) % 5 === 0 ? 2 : 3, art = this.frames.get(`crowd-${beat}-${alone}`, () => crowdArt(beat, alone)), x = ox - CROWD.w / 2, y = oy + ROOM.rail - CROWD.h + (clapping && !this.still && !alone && beat % 2 ? -1 : 0);
    ctx.drawImage(art, 0, 0, CROWD.w, CROWD.h - 4, x, y + 4, CROWD.w, CROWD.h - 4);
    // They are put away the moment anybody is hurt, and nobody has one up for a rush.
    const shown = f.cards.find((c) => this.t >= c.at && this.t < c.at + CARD && !f.cues.some((x) => ['maul', 'floor', 'roar', 'rush'].includes(x.noise) && x.at > c.at && x.at <= this.t)), up = shown ? (this.still ? 1 : Math.min(1, (this.t - shown.at) / 140, (shown.at + CARD - this.t) / 140)) : 0;
    if (shown) (alone ? [62] : [-88, -36, 62]).forEach((cx, i) => card(ctx, ox + cx, Math.round(oy + ROOM.rail + 2 - 30 * up), shown.marks[i]!));
    ctx.drawImage(this.back!, ROOM.x - 254, ROOM.y + ROOM.rail - 1, 508, 11, ox - 254, oy + ROOM.rail - 1, 508, 11);
    for (let i = -2; i <= 2; i++) ctx.drawImage(this.back!, ROOM.x + i * 125 - 7, ROOM.y + ROOM.roof, 14, ROOM.rail - ROOM.roof, ox + i * 125 - 7, oy + ROOM.roof, 14, ROOM.rail - ROOM.roof);
    if (alone) lights.push({ x: 62, y: ROOM.rail - 22, r: 30, of: 0.8 }); else for (let i = -3; i <= 3; i++) lights.push({ x: i * 72, y: ROOM.rail - 22, r: 58, of: clapping ? 0.62 : 0.42 });
  }

  private heap(ctx: Ctx, x: number, y: number): void {
    const { crowns, chests, bump } = this.pile, since = this.wall - bump, squash = this.still || since > 260 || bump < 0 ? 1 : 1 + Math.sin((since / 260) * Math.PI) * 0.16, art = this.frames.get(`pile-${crowns}-${chests}`, () => pileArt(crowns, chests));
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(1, squash); ctx.drawImage(art, -PILE.x, -PILE.y); ctx.restore();
  }
  private carrier(ctx: Ctx, x: number, y: number, dir: 1 | -1, lifting: boolean, side: 0 | 1 = 0): void {
    const step = this.still ? 0 : Math.floor(this.t / 130) % 4, art = this.bearer(step, lifting, side); shadow(ctx, Math.round(x), Math.round(y), 11);
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(dir * 1.3, 1.3); ctx.drawImage(art, -40, -80); ctx.restore();
  }
  /** One at each end. */
  private lift(all: { y: number; draw(): void }[], ctx: Ctx, b: DelveFilm['bearers'][number], m: ManNow, ox: number, oy: number): void {
    if (this.t < b.at || this.t > b.off + 300) return;
    const u = this.still ? 1 : Math.min(1, (this.t - b.at) / (b.there - b.at)), held = this.t >= b.there, from = 300;
    [-22, 22].forEach((dx, i) => { const x = held ? m.x + dx : from + dx + (b.x - from) * u; all.push({ y: m.y + (i ? 4 : -12), draw: () => this.carrier(ctx, ox + x, oy + b.y + (i ? 5 : -3), -1, held && this.t > b.there + 120, i ? 1 : 0) }); });
  }

  /** How dark it is, and where it isn't. */
  private night(ctx: Ctx, w: number, h: number, ox: number, oy: number, lights: readonly Light[], how: number): void {
    const d = this.dark.getContext('2d');
    if (!d) return;
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, w, h); d.fillStyle = `rgba(9, 5, 24, ${how})`; d.fillRect(0, 0, w, h); d.globalCompositeOperation = 'destination-out';
    for (const { x, y, r, of } of lights) {
      if (of <= 0) continue;
      const X = ox + x, Y = oy + y, g = d.createRadialGradient(X, Y, r * 0.18, X, Y, r); g?.addColorStop(0, `rgba(0, 0, 0, ${Math.min(1, of)})`); g?.addColorStop(0.55, `rgba(0, 0, 0, ${(of * 0.62).toFixed(3)})`); g?.addColorStop(1, 'rgba(0, 0, 0, 0)');
      d.fillStyle = g; d.fillRect(X - r, Y - r, r * 2, r * 2);
    }
    d.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.dark, 0, 0);
  }

  private stand(ctx: Ctx, k: ManNow, ox: number, oy: number): void {
    const x = Math.round(ox + k.x), y = Math.round(oy + k.y), { art, ax, ay } = this.person(k);
    if (!k.by) shadow(ctx, x, y, k.down ? 24 : 15);
    ctx.save(); ctx.translate(x, y - Math.round(k.lift)); ctx.scale(k.dir, 1); ctx.drawImage(art, -ax, -ay);
    if (k.as.is !== 'fallen' && !k.carrying && (k.state.hurt || k.state.tired)) {
      const figure = this.figures.get(k.id)!, [hx, hy] = combatAnchors(figure, poseFor(figure, k.as)).head, X = Math.round(hx), Y = Math.round(hy), box = (c: string, bx: number, by: number, w: number, h: number): void => { ctx.fillStyle = c; ctx.fillRect(X + bx, Y + by, w, h); };
      if (k.state.hurt) { box(RED[1]!, -2, 17, 4, 2); box(RED[0]!, 0, 19, 2, 4); box(RED[1]!, 4, 26, 3, 5); }
      if (k.state.hurt === 2) { box(RED[1]!, 5, -5, 2, 5); box(RED[2]!, 5, -5, 1, 3); box(RED[1]!, -7, 13, 3, 6); box(RED[0]!, 3, 31, 3, 3); }
      if (k.state.tired) { const u = this.still ? 0.4 : (this.wall % 620) / 620, far = Math.round(u * 9); ctx.globalAlpha = 1 - u * 0.8; box('rgba(255, 255, 255, .8)', 15 + far, 5 - Math.round(u * 3), 4, 3); box('#8fd4ff', -13 - far, -9 + Math.round(u * u * 12), 2, 3); ctx.globalAlpha = 1; }
    }
    ctx.restore();
  }
  private prowl(ctx: Ctx, f: DelveFilm, b: FoeNow, i: number, ox: number, oy: number): void {
    const x = Math.round(ox + b.x), y = Math.round(oy + b.y), shape = FOE_SHAPE[FOE_ART[f.foe]];
    if (b.fade >= 1) shadow(ctx, x, y, shape.wide);
    ctx.save(); ctx.globalAlpha = f.foe === 'ghost' ? 0.86 * b.fade : 1; ctx.translate(x, y - Math.round((1 - b.fade) * 46)); ctx.scale(b.dir, 1); ctx.drawImage(this.beast(f.foe, b), -FOE_SIZE.x, -FOE_SIZE.y); ctx.restore();
    if (b.pose.held === 'net') netting(ctx, x, y - Math.round(shape.tall * 0.36), shape.wide + 8, Math.round(shape.tall * 0.42), this.still ? 0 : this.t / 160 + i);
  }

  /** Whose side it is on underneath, and what it has left over its head. */
  private bar(ctx: Ctx, fx: number, fy: number, up: number, share: number, mark: string, k?: ManNow): void {
    const x = Math.round(fx), foot = Math.round(fy), y = foot - up;
    ctx.fillStyle = '#120c1e'; ctx.fillRect(x - 15, y, 30, k ? 9 : 6);
    ctx.fillStyle = !k ? mark : share > 0.55 ? '#8fdc6a' : share > 0.25 ? '#f4c653' : '#ff6a4c'; ctx.fillRect(x - 14, y + 1, Math.max(1, Math.round(28 * share)), 4);
    if (k) { ctx.fillStyle = k.state.tired ? '#ffffff' : '#7cc4f2'; ctx.fillRect(x - 14, y + 6, Math.max(1, Math.round((28 * k.wind) / 100)), 2); }
  }
  private flash(ctx: Ctx, f: DelveFilm, ox: number, oy: number): void {
    for (const c of f.cues) {
      const since = this.t - c.at, big = c.noise === 'rush' ? 26 : c.noise === 'floor' || c.noise === 'kill' ? 16 : c.noise === 'maul' || c.noise === 'deep' || c.noise === 'clang' ? 11 : ['bite', 'cut', 'shield', 'scrape', 'glance', 'shoved'].includes(c.noise) ? 7 : 0;
      if (!big || since < 0 || since > 70) continue;
      const x = Math.round(ox + c.x - c.dir * (typeof c.on === 'string' ? 12 : 20)), y = Math.round(oy + c.y - c.up), r = Math.ceil(big * (1 - since / 90));
      ctx.fillStyle = ['shield', 'clang', 'glance', 'scrape'].includes(c.noise) ? '#dfeaff' : GOLDEN; ctx.fillRect(x - r, y - 1, 2 * r + 1, 3); ctx.fillRect(x - 1, y - r, 3, 2 * r + 1);
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) for (let i = 2; i < r * 0.6; i++) ctx.fillRect(x + a * i, y + b * i, 2, 2);
      ctx.fillStyle = '#fffdf2'; ctx.fillRect(x - 2, y - 2, 5, 5);
    }
  }
  /** A tooth, or whatever came off it. */
  private bit(ctx: Ctx, foe: Foe, b: Bit, ox: number, oy: number): void {
    const at = bitAt(b, this.still ? b.at + 5000 : this.t), x = Math.round(ox + at.x), y = Math.round(oy + at.y), up = Math.round(at.up);
    if (b.what === 'tooth') { ctx.fillStyle = '#120c1e'; ctx.fillRect(x - 2, y - up - 2, 5, 5); ctx.fillStyle = '#fffaf0'; ctx.fillRect(x - 1, y - up - 1, 3, 3); return; }
    const turn = ((Math.round(at.degrees / 15) * 15) % 360 + 360) % 360; shadow(ctx, x, y, 8);
    ctx.save(); ctx.translate(x, y - up); ctx.rotate((turn * Math.PI) / 180); ctx.drawImage(this.frames.get(`${foe}-part`, () => partArt(FOE_ART[foe])), -PART.x, -PART.y); ctx.restore();
  }
  private thing(ctx: Ctx, l: Loose, ox: number, oy: number): void {
    const at = looseAt(l, this.still ? l.at + 5000 : this.t), figure = this.figures.get(l.id)!, x = Math.round(ox + at.x), y = Math.round(oy + at.y), up = Math.round(at.up);
    if (l.what === 'helm') {
      if (bareheaded(figure) === figure) return;
      const step = helmetTurn(at.degrees * -l.dir); shadow(ctx, x, y, 10);
      ctx.drawImage(this.frames.get(`${l.id}-helm-${step}-${l.dir}`, () => helmetFrame(figure, this.house, step, l.dir < 0)), x - HELMET_SIZE.x, y - up - HELMET_SIZE.y);
      return;
    }
    const turn = Math.round(at.degrees / 15) * 15;
    ctx.save(); ctx.translate(x, y - up); ctx.scale(l.dir, 1);
    ctx.drawImage(this.frames.get(`${l.id}-arm-${((turn % 360) + 360) % 360}`, () => { const b = new Brush(GEAR, GEAR, GEAR / 2, GEAR / 2); b.at(0, 0, turn, () => drawSidearm(b, figure, this.house)); return b.out; }), -GEAR / 2, -GEAR / 2);
    ctx.restore();
  }
}

/** How long the picture holds on somebody being left. */
const HOLD = 2000;
/** The slow one: who starts it takes their time, and then it is all of them. */
const ALL = 2100, clapAt = (ms: number, slow: boolean): number => (!slow ? Math.floor(ms / 170) : ms < ALL ? Math.floor(4 * (ms / ALL) ** 1.6) - 4 : Math.floor((ms - ALL) / 170));
/** How long a mark is held up for. */
const CARD = 1500;
const DIGITS = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71122', '75757', '75717'];
/** What one of the judges made of that, on a stick. */
function card(ctx: Ctx, x: number, y: number, mark: number): void {
  const box = (c: string, a: number, b: number, w: number, h: number): void => { ctx.fillStyle = c; ctx.fillRect(Math.round(x) + a, y + b, w, h); }, text = String(mark), wide = text.length * 8 + 6;
  box('#120c1e', -2, 16, 5, 16); box('#8a5a34', -1, 16, 3, 15); box('#120c1e', -wide / 2 - 1, -1, wide + 2, 19); box('#fbf6e6', -wide / 2, 0, wide, 17); box('#d2ccc8', -wide / 2, 15, wide, 2);
  [...text].forEach((d, i) => { const rows = DIGITS[Number(d)]!; [...rows].forEach((row, r) => { for (let c = 0; c < 3; c++) if (Number(row) & (4 >> c)) box('#8c1b2a', -wide / 2 + 4 + i * 8 + c * 2, 3 + r * 2, 2, 2); }); });
}

/** Half a loaf. Not a recent one. */
function bread(ctx: Ctx, x: number, y: number): void {
  const box = (c: string, a: number, b: number, w: number, h: number): void => { ctx.fillStyle = c; ctx.fillRect(Math.round(x) + a, Math.round(y) + b, w, h); };
  box('#3a2216', -9, -9, 18, 9); box('#a8692c', -8, -8, 16, 7); box('#d99a48', -7, -8, 13, 3); box('#ffecb8', 5, -7, 3, 5); box('#6b3d1c', -4, -7, 1, 3); box('#6b3d1c', 0, -7, 1, 3);
}

/** A small one, stood on the floor, that has been burning for some time. */
function lantern(ctx: Ctx, x: number, y: number): void {
  const box = (c: string, a: number, b: number, w: number, h: number): void => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
  box('#120c1e', -6, -14, 12, 15); box('#4c4a57', -5, 0, 10, 1); box('#4c4a57', -5, -13, 10, 2); box('#f39a35', -4, -11, 8, 11); box('#ffc45a', -3, -9, 6, 8); box('#fffbe0', -1, -7, 2, 5); box('#4c4a57', -3, -16, 6, 2); box('#918f9a', -5, -13, 10, 1);
}
/** The same one, by itself. */
export function lanternArt(): HTMLCanvasElement { const c = document.createElement('canvas'), ctx = c.getContext('2d'); c.width = 14; c.height = 20; if (ctx) lantern(ctx, 7, 18); return c; }

/** Something from the shed, small. */
export function thingArt(thing: Thing): HTMLCanvasElement {
  const c = document.createElement('canvas'), ctx = c.getContext('2d'); c.width = c.height = 34;
  if (!ctx) return c;
  const box = (color: string, a: number, b: number, w: number, h: number): void => { ctx.fillStyle = color; ctx.fillRect(a, b, w, h); };
  if (thing === 'net') netting(ctx, 17, 17, 14, 12, 0);
  else if (thing === 'meat') { ctx.translate(4, 2); meat(ctx, 13, 22); }
  else if (thing === 'bread') bread(ctx, 17, 22);
  else if (thing === 'torch') { box('#2a1a16', 14, 15, 6, 17); box('#8a5a34', 15, 16, 4, 15); box('#d8481f', 12, 4, 10, 12); box('#ff9a2e', 13, 6, 8, 9); box('#ffd45a', 15, 8, 4, 7); box('#d8481f', 15, 1, 3, 4); }
  else { box('#3a2a30', 6, 9, 22, 17); box('#fbf6e6', 7, 10, 20, 15); box('#e8dfcf', 7, 21, 20, 4); box('#c93a3a', 15, 12, 4, 10); box('#c93a3a', 12, 15, 10, 4); box('#fbf6e6', 24, 24, 7, 4); }
  return c;
}
