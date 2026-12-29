// src/knights/pairs/screen/scene.ts — puts a pairs fight on one canvas: the field, whoever is fighting,
// what has come off them, and the words over their heads. It runs a film (film.ts) and decides nothing.
import { FALL_SIZE, fallFrame, bareheaded, HELMET_SIZE, helmetFrame, helmetTurn, livery, type Figure, type HouseId } from '../../../art/knights';
import { Brush } from '../../../art/knights/brush';
import { combatAnchors, combatArt, COMBAT_SIZE } from '../../../art/knights/combatArt';
import { drawSidearm } from '../../../art/knights/injury';
import { CREAM } from '../../../art/knights/palette';
import { goose } from '../../../art/knights/quests/beasts';
import type { PixelBuffer } from '../../../art/pixel';
import { makeRng } from '../../../utils/rng';
import { Backdrop, css } from '../../joust/backdrop';
import { FrameCache } from '../../joust/canvas';
import { fieldOf } from '../../joust/fields';
import { Particles } from '../../joust/particles';
import type { KnightsAudio } from '../../sound';
import type { CompetitionId } from '../../tourney';
import type { PairsFight, Side } from '../types';
import { FIELD, heldAt, looseAt, manAt, paceAt, type Cue, type Film, type Loose, type ManAt } from './film';
import { poseFor } from './poses';
import { hear } from './sounds';

const MARK: Readonly<Record<Side, string>> = { left: '#fffaf0', right: '#e8483a' };
const TONE = { good: '#a5e88a', bad: '#ff9c80', plain: '#e6ebf7' } as const;
const ABOVE = 92, BELOW = 15, GEAR = 96, GOOSE = 28;
const RED = ['#7d1029', '#b01a30', '#d92b36'];
/** What sticks out from under the bar when they are breathing hard. */
const PUFF = 'rgba(255, 255, 255, .8)';

function turf(plain: boolean): HTMLCanvasElement {
  const w = 1300, h = 420, c = document.createElement('canvas'), rng = makeRng(73);
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!, box = (color: string, x: number, y: number, bw: number, bh: number): void => { ctx.fillStyle = color; ctx.fillRect(x, y, bw, bh); };
  if (plain) for (let x = 0; x < w; x += 50) box((x / 50) % 2 ? '#63b041' : '#6bbd45', x, 0, 50, h);
  // A ring worn into the grass, rope round it.
  const mid = -FIELD.back + 12;
  for (let i = 0; i < 1100; i++) {
    const a = rng.next() * Math.PI * 2, r = Math.sqrt(rng.next()), x = w / 2 + Math.cos(a) * r * 172, y = mid + Math.sin(a) * r * 37;
    box(rng.pick(['#c9a96c', '#b8975e', '#dcbf86', '#c4a469']), Math.round(x), Math.round(y), rng.int(3, 13), rng.int(1, 3));
  }
  if (plain) {
    for (let i = 0; i < 800; i++) box(rng.pick(['#57a038', '#7dcb55']), rng.int(0, w), rng.int(mid + 44, h), rng.int(1, 3), 1);
    for (let i = 0; i < 60; i++) box(rng.pick(['#ffffff', '#f4c653', '#e58fb0']), rng.int(0, w), rng.int(mid + 58, h), 2, 2);
  }
  return c;
}

export class PairsScene {
  private readonly frames = new FrameCache(620);
  private readonly yard = new Backdrop();
  private ground: HTMLCanvasElement | null = null;
  private readonly bits = new Particles();
  private readonly world = document.createElement('canvas');
  private figures: Readonly<Record<string, Figure>> = {};
  private houses: Readonly<Record<Side, HouseId>> = { left: 'lastlight-teal', right: 'dragon' };
  private film: Film | null = null;
  private t = 0;
  /** How far ahead the pictures have been painted. */
  private painted = 0;
  private cue = 0;
  private wall = 0;
  private party = 0;
  private puffs = 0;
  private shake = { at: -9999, force: 0 };
  private look = 0;
  private w = 1; private h = 1; private top = 0; private foot = 1;

  constructor(readonly canvas: HTMLCanvasElement, private readonly still: boolean, private readonly audio?: KnightsAudio) {}

  load(film: Film, figures: Readonly<Record<string, Figure>>, field: CompetitionId): void {
    const of = (side: Side): HouseId => film.fight.men.find((m) => m.side === side)!.who.house as HouseId, side = fieldOf(field).side;
    this.film = film; this.figures = figures; this.houses = { left: of('left'), right: of('right') };
    this.frames.clear(); this.yard.dress(this.houses.left, this.houses.right, side);
    this.ground = turf(field === 'melee');
    this.start();
  }
  /** Back to the beginning. */
  start(): void { this.t = 0; this.cue = 0; this.painted = 0; this.party = 0; this.shake.at = -9999; this.look = 0; this.bits.reset(this.film?.fight.seed ?? 1); }
  /** Straight to the end, with everybody where they finished. */
  finish(): void { if (this.film) { this.t = this.film.length; this.cue = this.film.cues.length; this.bits.clear(); } }

  get time(): number { return this.t; }
  get done(): boolean { return this.film !== null && this.t >= this.film.length; }

  resize(w: number, h: number, top: number, foot: number, dpr: number): void {
    const density = Math.min(dpr, 2);
    this.w = w; this.h = h; this.top = top; this.foot = foot;
    this.canvas.width = Math.max(1, Math.round(w * density)); this.canvas.height = Math.max(1, Math.round(h * density));
  }

  at(i: number, t = this.t): ManAt { return this.still ? heldAt(this.film!, i, t) : manAt(this.film!, i, t); }

  /** `real` is how long it has been, and `speed` how many times faster to run than life. */
  tick(real: number, speed: number): void {
    const f = this.film;
    if (!f) return;
    this.wall += real;
    // Slow where it hurts, by however much of this step falls inside one of those moments.
    for (let left = real * speed; left > 0;) {
      const step = Math.min(left, 8); left -= step;
      this.t += step * (this.still ? 1 : paceAt(f, this.t));
    }
    for (; this.cue < f.cues.length && f.cues[this.cue]!.at <= this.t; this.cue++) this.happen(f.cues[this.cue]!, speed);
    if (!this.still && real > 0) {
      this.puffs += real * speed;
      if (this.puffs > 90) {
        this.puffs = 0;
        f.fight.men.forEach((_, i) => { const k = this.at(i); if (k.as.is === 'run') this.bits.dust(k.x - k.dir * 9, k.y + 1, k.dir, 0.65); });
      }
      if (this.t > f.settled) {
        this.party += real;
        const c = livery(this.houses[f.fight.verdict!.winner]);
        while (this.party > 45) { this.party -= 45; this.bits.confetti(0, -120, FIELD.half * 2.6, [css(c.cloth[2]), css(c.cloth[3]), css(c.trim[3]), css(CREAM[3])], 40); }
      }
    }
    this.bits.tick(real * Math.min(speed, 3));
    this.ahead(f, speed);
  }

  /** Paint what is coming up, a little at a time, so a new pose never costs a frame. */
  private ahead(f: Film, speed: number): void {
    const until = performance.now() + 4, reach = Math.min(f.length, this.t + 1600 * Math.min(speed, 3));
    this.painted = Math.max(this.painted, this.t);
    while (this.painted < reach && performance.now() < until) { f.fight.men.forEach((_, i) => { this.picture(this.at(i, this.painted)); }); this.painted += this.still ? 120 : 25; }
  }

  private happen(c: Cue, speed: number): void {
    hear(this.audio, c, this.film!, speed);
    if (this.still) return;
    const { x, y, up, dir } = c, at = y - up, hit = (force: number): void => { this.shake = { at: this.wall, force }; };
    switch (c.noise) {
      case 'hit': this.bits.sparks(x - dir * 8, at, 7); hit(1.5); break;
      case 'hard': this.bits.sparks(x - dir * 8, at, 14); this.bits.splinters(x, at, dir, RED, 9, y + 3); hit(3.5); break;
      case 'floor': this.bits.sparks(x - dir * 8, at, 20); this.bits.splinters(x, at, dir, RED, 16, y + 3); hit(6); break;
      case 'turned': case 'parry': this.bits.sparks(x - dir * 16, at + 4, 10); break;
      case 'shield': this.bits.sparks(x - dir * 16, at + 6, 6); this.bits.splinters(x - dir * 14, at + 6, dir, ['#b07a46', '#d9a868', '#7b4e2c'], 5, y + 3); break;
      case 'thud': hit(4); for (let i = 0; i < 10; i++) this.bits.dust(x + (i - 5) * 7, y + 3, i % 2 ? 1 : -1, 1.25); break;
      case 'kick': hit(3); this.bits.splinters(x, at, dir, RED, 4, y + 3); for (let i = 0; i < 4; i++) this.bits.dust(x, y + 2, -dir, 0.9); break;
      default:
    }
  }

  private picture(k: ManAt): { art: HTMLCanvasElement; ax: number; ay: number } {
    const { id } = k.man.who, house = this.houses[k.man.side], own = this.figures[id]!, figure = k.bare ? bareheaded(own) : own;
    const paint = (key: string, make: () => PixelBuffer): HTMLCanvasElement => this.frames.get(`${id}${k.bare ? '-bare' : ''}${k.empty ? '-empty' : ''}-${key}`, make);
    if (k.as.is === 'fallen') { const { frame } = k.as; return { art: this.frames.get(`${id}-fallen-${frame}`, () => fallFrame(bareheaded(own), house, frame)), ax: FALL_SIZE.x, ay: FALL_SIZE.y }; }
    const { as } = k, how = as.is === 'clash' ? `${as.move}-${as.attacking}-${as.ms}` : Object.values(as).join('-');
    return { art: paint(how, () => { const pose = poseFor(figure, as); return combatArt(figure, house, k.empty ? { ...pose, held: 'none' } : pose); }), ax: COMBAT_SIZE.x, ay: COMBAT_SIZE.y };
  }

  draw(): void {
    const out = this.canvas.getContext('2d'), ctx = this.world.getContext('2d'), f = this.film;
    if (!out || !ctx || !f || !this.ground) return;
    const people = f.fight.men.map((_, i) => this.at(i));
    const tall = ABOVE + FIELD.front - FIELD.back + BELOW, room = Math.max(60, this.foot - this.top), zoom = Math.min(this.w / (Math.min(FIELD.half, Math.max(FIELD.half * 0.94, 150)) * 2), room / tall);
    const w = Math.ceil(this.w / zoom) + 2, h = Math.ceil(this.h / zoom) + 2;
    if (this.world.width < w || this.world.height < h) { this.world.width = Math.max(w, this.world.width); this.world.height = Math.max(h, this.world.height); }
    ctx.imageSmoothingEnabled = false;
    // Follow the fight a little, never so far that anybody is out of the picture.
    const xs = people.map((k) => k.x), spare = Math.max(0, FIELD.half + 6 - this.w / zoom / 2), want = this.still ? 0 : Math.max(-spare, Math.min(spare, (Math.min(...xs) + Math.max(...xs)) / 2));
    this.look += (want - this.look) * 0.06;
    // Held upright there is far more room than fight, so bring it up off the bottom.
    const lift = Math.max(0, room / zoom - tall * 1.35) * 0.4, age = this.wall - this.shake.at, jolt = this.still || age > 260 ? 0 : this.shake.force * (1 - age / 260);
    const wantX = this.w / zoom / 2 - this.look + Math.sin(age / 17) * jolt, wantY = this.foot / zoom - FIELD.front - BELOW + Math.cos(age / 13) * jolt * 0.7 - lift, ox = Math.ceil(wantX), oy = Math.ceil(wantY);
    this.yard.behind(ctx, w, h, ox, oy + FIELD.back + 6, 0, !this.still && Math.floor(this.t / (this.t > f.settled ? 170 : 420)) % 2 ? 1 : 0);
    ctx.drawImage(this.ground, ox - this.ground.width / 2, oy + FIELD.back - 12);

    for (const s of f.stains) if (this.t >= s.at) this.stain(ctx, ox + s.x, oy + s.y, s.size);
    this.gander(ctx, f, ox, oy);
    const lying = f.loose.filter((l) => this.t >= l.at && this.t < l.until), flying = (l: Loose): boolean => !this.still && this.t < l.at + 570 && l.what !== 'planted';
    for (const k of people) if (k.down && k.as.is === 'fallen' && k.lift <= 17) this.person(ctx, k, ox, oy);
    for (const l of lying) if (!flying(l) && l.what !== 'planted') this.thing(ctx, l, ox, oy);
    // Whoever is swinging is in front of whoever they are swinging at.
    const depth = (k: ManAt): number => k.y + (k.as.is === 'clash' ? (k.as.attacking ? 7 : 4) : k.as.is === 'fallen' ? 20 : 0);
    const standing = [...people.filter((k) => !(k.down && k.lift <= 17)).map((k) => ({ y: depth(k), draw: () => this.person(ctx, k, ox, oy) })), ...lying.filter((l) => l.what === 'planted').map((l) => ({ y: l.y, draw: () => this.thing(ctx, l, ox, oy) }))];
    for (const s of standing.sort((a, b) => a.y - b.y)) s.draw();
    for (const l of lying) if (flying(l)) this.thing(ctx, l, ox, oy);
    this.bits.draw(ctx, ox, oy, ['dust', 'splinter', 'spark', 'confetti']);
    if (!this.still) this.flash(ctx, f, ox, oy);
    for (const k of people) this.over(ctx, k, ox, oy);

    out.imageSmoothingEnabled = false;
    out.drawImage(this.world, ox - wantX, oy - wantY, this.w / zoom, this.h / zoom, 0, 0, this.canvas.width, this.canvas.height);
    // Words go on at full resolution, so they stay sharp.
    const s = this.canvas.width / this.w, spot = (x: number, y: number): [number, number] => [(x + wantX) * zoom * s, (y + wantY) * zoom * s];
    const word = (text: string, x: number, y: number, size: number, color: string): void => {
      out.font = `400 ${Math.round(size * s)}px "Jersey 10", "Inter", sans-serif`; out.textAlign = 'center'; out.lineJoin = 'round';
      const half = out.measureText(text)?.width / 2 || 0, px = Math.max(half + 6 * s, Math.min(this.canvas.width - half - 6 * s, x));
      out.lineWidth = 5 * s; out.strokeStyle = '#141a2c'; out.strokeText(text, px, y); out.fillStyle = color; out.fillText(text, px, y);
    };
    if (this.t < 1900) { out.globalAlpha = Math.min(1, (1900 - this.t) / 250); for (const k of people) { const [x, y] = spot(k.x, k.y + 13); word(k.man.who.name, x, y, 18, MARK[k.man.side]); } out.globalAlpha = 1; }
    const over = new Map<string, number>();
    // Newest at the bottom, nearest whoever it is about, and never more than two.
    for (const p of [...f.pops].reverse()) {
      const since = this.t - p.at, last = p.tone === 'plain' ? 650 : 1150;
      if (since < 0 || since > last) continue;
      const k = people.find((x) => x.man.who.id === p.id)!, row = over.get(p.id) ?? 0, big = p.tone === 'plain' ? 19 : 27;
      if (row > 1) continue;
      over.set(p.id, row + 1);
      const [x, y] = spot(k.x, k.y - (k.down ? 46 : 84) - (this.still ? 0 : Math.min(since, 500) / 60));
      out.globalAlpha = Math.min(1, (last - since) / 250);
      word(p.text, x, Math.max(y - row * 24 * s, (this.top + 54) * s), big, TONE[p.tone]);
    }
    out.globalAlpha = 1;
  }

  private person(ctx: CanvasRenderingContext2D, k: ManAt, ox: number, oy: number): void {
    const x = Math.round(ox + k.x), y = Math.round(oy + k.y), half = k.down ? 24 : 15, { art, ax, ay } = this.picture(k);
    ctx.fillStyle = 'rgba(48, 34, 30, 0.32)'; ctx.fillRect(x - half, y - 1, half * 2, 4); ctx.fillRect(x - half + 3, y - 2, half * 2 - 6, 6);
    ctx.save(); ctx.translate(x, y - Math.round(k.lift)); ctx.scale(k.dir, 1);
    ctx.drawImage(art, -ax, -ay);
    if (k.as.is !== 'fallen' && (k.state.hurt || k.state.tired)) {
      // Where the hits have told, and the sweat.
      const figure = this.figures[k.man.who.id]!, [hx, hy] = combatAnchors(figure, poseFor(figure, k.as)).head, X = Math.round(hx), Y = Math.round(hy);
      const box = (c: string, bx: number, by: number, w: number, h: number): void => { ctx.fillStyle = c; ctx.fillRect(X + bx, Y + by, w, h); };
      if (k.state.hurt) { box(RED[1]!, 5, -5, 2, 5); box(RED[2]!, 5, -5, 1, 3); box(RED[1]!, -2, 17, 4, 2); box(RED[0]!, 0, 19, 2, 3); }
      if (k.state.hurt === 2) { box(RED[1]!, 1, -8, 3, 4); box(RED[2]!, 2, -4, 1, 6); box(RED[1]!, -7, 13, 3, 5); box(RED[0]!, 3, 22, 3, 2); }
      if (k.state.tired) {
        const p = this.still ? 0.4 : (this.t % 620) / 620, out = Math.round(p * 9);
        ctx.fillStyle = PUFF; ctx.globalAlpha = 1 - p * 0.8; ctx.fillRect(X + 15 + out, Y + 5 - Math.round(p * 3), 4, 3); ctx.fillRect(X + 18 + out, Y + 3 - Math.round(p * 4), 3, 2);
        ctx.fillStyle = '#8fd4ff'; ctx.fillRect(X - 13 - out, Y - 9 + Math.round(p * p * 12), 2, 3); ctx.fillRect(X - 9 - Math.round(out / 2), Y - 14 + Math.round(p * p * 9), 2, 3); ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  /** Whose side they are on under their feet, and what they have left over their head. */
  private over(ctx: CanvasRenderingContext2D, k: ManAt, ox: number, oy: number): void {
    const x = Math.round(ox + k.x), foot = Math.round(oy + k.y);
    ctx.fillStyle = MARK[k.man.side];
    ctx.fillRect(x - 13, foot + 5, 26, 2); ctx.fillRect(x - 16, foot + 2, 3, 3); ctx.fillRect(x + 13, foot + 2, 3, 3);
    if (k.down) return;
    const y = foot - 80, share = k.health / k.man.full;
    ctx.fillStyle = '#141a2c'; ctx.fillRect(x - 15, y, 30, 9);
    ctx.fillStyle = share > 0.55 ? '#8fdc6a' : share > 0.25 ? '#f4c653' : '#ff6a4c'; ctx.fillRect(x - 14, y + 1, Math.max(1, Math.round(28 * share)), 4);
    ctx.fillStyle = k.state.tired ? '#ffffff' : '#7cc4f2'; ctx.fillRect(x - 14, y + 6, Math.max(1, Math.round((28 * k.wind) / 100)), 2);
  }

  private flash(ctx: CanvasRenderingContext2D, f: Film, ox: number, oy: number): void {
    for (const c of f.cues) {
      const since = this.t - c.at;
      if (since < 0 || since > 70 || !['hit', 'hard', 'floor', 'turned', 'parry', 'shield'].includes(c.noise)) continue;
      const met = c.noise === 'parry' || c.noise === 'shield' ? 18 : 9, x = Math.round(ox + c.x - c.dir * met), y = Math.round(oy + c.y - c.up), r = Math.ceil((c.noise === 'floor' ? 15 : c.noise === 'hard' ? 11 : 7) * (1 - since / 90));
      ctx.fillStyle = c.noise === 'hit' || c.noise === 'hard' || c.noise === 'floor' ? '#ffd765' : '#dfeaff';
      ctx.fillRect(x - r, y - 1, 2 * r + 1, 3); ctx.fillRect(x - 1, y - r, 3, 2 * r + 1);
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) for (let i = 2; i < r * 0.6; i++) ctx.fillRect(x + a * i, y + b * i, 2, 2);
      ctx.fillStyle = '#fffdf2'; ctx.fillRect(x - 2, y - 2, 5, 5);
    }
  }

  private stain(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
    ctx.fillStyle = 'rgba(112, 18, 38, .62)'; const X = Math.round(x), Y = Math.round(y);
    ctx.fillRect(X - size, Y, size * 2, 2); ctx.fillRect(X - Math.round(size * 0.6), Y - 1, size, 4); ctx.fillRect(X + size + 3, Y + 1, 2, 1); ctx.fillRect(X - size - 4, Y - 1, 2, 1);
  }

  private thing(ctx: CanvasRenderingContext2D, l: Loose, ox: number, oy: number): void {
    const at = looseAt(l, this.still ? l.at + 5000 : this.t), house = this.houses[this.film!.fight.men.find((m) => m.who.id === l.id)!.side], figure = this.figures[l.id]!, x = Math.round(ox + at.x), y = Math.round(oy + at.y), up = Math.round(at.up);
    if (l.what === 'helm') {
      if (bareheaded(figure) === figure) return;
      const step = helmetTurn(at.degrees * -l.dir);
      ctx.fillStyle = 'rgba(48, 34, 30, 0.3)'; ctx.fillRect(x - 10, y - 1, 20, 4);
      ctx.drawImage(this.frames.get(`${l.id}-helm-${step}-${l.dir}`, () => helmetFrame(figure, house, step, l.dir < 0)), x - HELMET_SIZE.x, y - up - HELMET_SIZE.y);
      return;
    }
    const turn = Math.round(at.degrees / 15) * 15;
    ctx.fillStyle = 'rgba(48, 34, 30, 0.28)'; if (l.what === 'planted') ctx.fillRect(x - 5, y - 1, 10, 3); else ctx.fillRect(x - 13, y, 30, 2);
    ctx.save(); ctx.translate(x, y - up); ctx.scale(l.dir, 1);
    // Stuck in the ground, the end of it is out of sight.
    if (l.what === 'planted') { ctx.beginPath(); ctx.rect(-48, -60, 96, 60 + up); ctx.clip(); }
    ctx.drawImage(this.frames.get(`${l.id}-arm-${((turn % 360) + 360) % 360}`, () => { const b = new Brush(GEAR, GEAR, GEAR / 2, GEAR / 2); b.at(0, 0, turn, () => drawSidearm(b, figure, house)); return b.out; }), -GEAR / 2, -GEAR / 2);
    ctx.restore();
  }

  private gander(ctx: CanvasRenderingContext2D, f: Film, ox: number, oy: number): void {
    const g = f.goose;
    if (!g || this.t < g.from || this.t > g.to) return;
    const scared = this.t >= g.startled, before = Math.min(this.t, g.startled) - g.from, after = Math.max(0, this.t - g.startled - 500), stood = scared && this.t < g.startled + 500, edge = FIELD.half + 60;
    const x = -g.dir * edge + g.dir * (before * 0.036 + after * 0.17);
    if (Math.abs(x) > edge + 40) return;
    const step = Math.floor(this.t / (scared ? 70 : 170)) % 2, bob = this.still || stood ? 0 : step;
    const art = this.frames.get(`goose-${scared}-${g.dir}`, () => { const b = new Brush(GOOSE, GOOSE, GOOSE / 2, GOOSE - 6); goose(b, 0, -7, scared, g.dir < 0); return b.out; });
    ctx.fillStyle = 'rgba(48, 34, 30, 0.3)'; ctx.fillRect(Math.round(ox + x) - 5, Math.round(oy + g.y) - 1, 10, 2);
    ctx.drawImage(art, Math.round(ox + x) - GOOSE / 2, Math.round(oy + g.y) - GOOSE + 6 - bob);
  }
}

/** Everybody needs a face, and colours that exist, before anything is on the page. */
export const housesOf = (f: PairsFight): Readonly<Record<Side, HouseId>> => ({ left: f.men.find((m) => m.side === 'left')!.who.house as HouseId, right: f.men.find((m) => m.side === 'right')!.who.house as HouseId });
