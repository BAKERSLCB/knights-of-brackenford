// src/knights/beasts/screen/scene.ts — puts a beast fight on one canvas: the pen, the knight, whatever came through the gate, and the
// words over their heads. It runs a film (film.ts) and decides nothing. The knight is drawn as in a pairs fight.
import { bareheaded, FALL_SIZE, fallFrame, HELMET_SIZE, helmetFrame, helmetTurn, livery, type Figure, type HouseId } from '../../../art/knights';
import { BEAST_SIZE, beastArt, bellPennant, type BeastPose } from '../../../art/knights/beasts';
import { Brush } from '../../../art/knights/brush';
import { combatAnchors, combatArt, COMBAT_SIZE } from '../../../art/knights/combatArt';
import { drawSidearm } from '../../../art/knights/injury';
import { CREAM } from '../../../art/knights/palette';
import { makeRng } from '../../../utils/rng';
import { Backdrop, css } from '../../joust/backdrop';
import { FrameCache } from '../../joust/canvas';
import { fieldOf } from '../../joust/fields';
import { Particles } from '../../joust/particles';
import { looseAt, type Loose } from '../../pairs/screen/film';
import { poseFor } from '../../pairs/screen/poses';
import type { KnightsAudio } from '../../sound';
import type { CompetitionId } from '../../tourney';
import { ANIMAL, beastAt, beastPace, knightAt, PEN, thrownAt, type BeastCue, type BeastFilm, type BeastNow, type KnightNow } from './film';
import { hearBeast } from './sounds';

type Ctx = CanvasRenderingContext2D;
const TONE = { good: '#a5e88a', bad: '#ff9c80', plain: '#e6ebf7' } as const, MINE = '#fffaf0', THEIRS = '#e8483a';
const ABOVE = 106, BELOW = 15, GEAR = 96, RED = ['#7d1029', '#b01a30', '#d92b36'], DARK = '#2a1a16';
const WIDE = { boar: 34, wolves: 30, bear: 42 } as const, TALL = { boar: 62, wolves: 62, bear: 84 } as const;
const round = (n: number, to: number): number => Math.round(n * to) / to;
/** Rounded, so that the same drawing is painted once. */
const settle = (p: BeastPose): BeastPose => ({
  gait: p.amp ? round(((p.gait % 1) + 1) % 1, 16) : 0, amp: round(p.amp, 4), pitch: Math.round(p.pitch / 2) * 2, y: Math.round(p.y), nod: Math.round(p.nod / 3) * 3, jaw: round(p.jaw, 4), reach: round(p.reach, 8),
  dead: round(p.dead, 8), tail: Math.round(p.tail), hurt: p.hurt, blink: p.blink, bloody: round(p.bloody, 5),
});

/** Trodden earth, and more of it where it is always trodden. */
function earth(): HTMLCanvasElement {
  const w = 1300, h = 420, c = document.createElement('canvas'), rng = makeRng(74), mid = -PEN.back + 12;
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 1500; i++) {
    const a = rng.next() * Math.PI * 2, r = Math.sqrt(rng.next());
    ctx.fillStyle = rng.pick(['#c9a96c', '#b8975e', '#a98752', '#dcbf86', '#c4a469']); ctx.fillRect(Math.round(w / 2 + Math.cos(a) * r * 205), Math.round(mid + Math.sin(a) * r * 38), rng.int(3, 13), rng.int(1, 3));
  }
  return c;
}

export class BeastScene {
  private readonly frames = new FrameCache(700);
  private readonly yard = new Backdrop();
  private readonly bits = new Particles();
  private readonly world = document.createElement('canvas');
  private ground: HTMLCanvasElement | null = null;
  private film: BeastFilm | null = null;
  private figure: Figure | null = null;
  private house: HouseId = 'lastlight-teal';
  private t = 0; private painted = 0; private cue = 0; private wall = 0; private party = 0; private puffs = 0; private look = 0;
  private shake = { at: -9999, force: 0 };
  private w = 1; private h = 1; private top = 0; private foot = 1;

  constructor(readonly canvas: HTMLCanvasElement, private readonly still: boolean, private readonly audio?: KnightsAudio) {}

  load(film: BeastFilm, figure: Figure, host: HouseId, field: CompetitionId): void {
    this.film = film; this.figure = figure; this.house = film.fight.who.house as HouseId;
    this.frames.clear(); this.yard.dress(this.house, host, fieldOf(field).side); this.ground = earth(); this.start();
  }
  /** Back to the beginning. */
  start(): void { this.t = 0; this.cue = 0; this.painted = 0; this.party = 0; this.shake.at = -9999; this.look = 0; this.bits.reset(this.film?.fight.seed ?? 1); }
  get time(): number { return this.t; }
  get done(): boolean { return this.film !== null && this.t >= this.film.length; }
  knight(t = this.t): KnightNow { return knightAt(this.film!, t, this.still); }
  beast(i: number, t = this.t): BeastNow { return beastAt(this.film!, i, t, this.still); }

  resize(w: number, h: number, top: number, foot: number, dpr: number): void {
    const density = Math.min(dpr, 2);
    this.w = w; this.h = h; this.top = top; this.foot = foot;
    this.canvas.width = Math.max(1, Math.round(w * density)); this.canvas.height = Math.max(1, Math.round(h * density));
  }

  /** `real` is how long it has been, and `speed` how many times faster to run than life. */
  tick(real: number, speed: number): void {
    const f = this.film;
    if (!f) return;
    this.wall += real;
    for (let left = real * speed; left > 0;) { const step = Math.min(left, 8); left -= step; this.t += step * (this.still ? 1 : beastPace(f, this.t)); }
    for (; this.cue < f.cues.length && f.cues[this.cue]!.at <= this.t; this.cue++) this.happen(f.cues[this.cue]!, speed);
    if (!this.still && real > 0) {
      this.puffs += real * speed;
      if (this.puffs > 80) {
        this.puffs = 0;
        const k = this.knight(); if (k.as.is === 'run') this.bits.dust(k.x - k.dir * 9, k.y + 1, k.dir, 0.65);
        f.pack.forEach((_, i) => { const b = this.beast(i); if (b.there && !b.down && b.pose.amp > 0.6) this.bits.dust(b.x - b.dir * 26, b.y + 1, b.dir, f.fight.beast.kind === 'wolves' ? 0.6 : 1.1); });
      }
      if (this.t > f.settled && f.fight.verdict!.won) {
        this.party += real; const c = livery(this.house);
        while (this.party > 45) { this.party -= 45; this.bits.confetti(0, -120, PEN.half * 2.6, [css(c.cloth[2]), css(c.cloth[3]), css(c.trim[3]), css(CREAM[3])], 40); }
      }
    }
    this.bits.tick(real * Math.min(speed, 3));
    this.ahead(f, speed);
  }
  /** Paint what is coming up, a little at a time, so a new pose never costs a frame. */
  private ahead(f: BeastFilm, speed: number): void {
    const until = performance.now() + 5, reach = Math.min(f.length, this.t + 1600 * Math.min(speed, 3));
    this.painted = Math.max(this.painted, this.t);
    while (this.painted < reach && performance.now() < until) { this.person(this.knight(this.painted)); f.pack.forEach((_, i) => { const b = this.beast(i, this.painted); if (b.there) this.animal(b); }); this.painted += this.still ? 120 : 20; }
  }

  private happen(c: BeastCue, speed: number): void {
    hearBeast(this.audio, c, this.film!, speed);
    if (this.still) return;
    const { x, y, up, dir } = c, at = y - up, hit = (force: number): void => { this.shake = { at: this.wall, force }; }, red = (n: number): void => this.bits.splinters(x - dir * 6, at, dir, RED, n, y + 3);
    switch (c.noise) {
      case 'gate': hit(2); for (let i = 0; i < 6; i++) this.bits.dust(x + i * 4 - 12, y + 4, -1, 1); break;
      case 'bite': case 'cut': this.bits.sparks(x - dir * 8, at, 5); red(5); hit(1.5); break;
      case 'maul': case 'deep': this.bits.sparks(x - dir * 8, at, 9); red(11); hit(4); break;
      case 'floor': case 'kill': this.bits.sparks(x - dir * 8, at, 16); red(18); hit(7); break;
      case 'bell': if (c.on !== 'knight') this.bits.sparks(x - dir * 10, at, 16); break;
      case 'turned': this.bits.sparks(x - dir * 12, at, 12); hit(1.5); break;
      case 'shield': this.bits.sparks(x - dir * 16, at + 6, 6); this.bits.splinters(x - dir * 14, at + 6, dir, ['#b07a46', '#d9a868', '#7b4e2c'], 6, y + 3); hit(2); break;
      case 'thud': hit(this.film!.fight.beast.kind === 'bear' && c.on !== 'knight' ? 7 : 4); for (let i = 0; i < 12; i++) this.bits.dust(x + (i - 6) * 7, y + 3, i % 2 ? 1 : -1, 1.25); break;
      default:
    }
  }

  private person(k: KnightNow): { art: HTMLCanvasElement; ax: number; ay: number } {
    const own = this.figure!, figure = k.bare ? bareheaded(own) : own, { as } = k;
    if (as.is === 'fallen') return { art: this.frames.get(`fallen-${as.frame}`, () => fallFrame(bareheaded(own), this.house, as.frame)), ax: FALL_SIZE.x, ay: FALL_SIZE.y };
    const how = as.is === 'clash' ? `${as.move}-${as.attacking}-${as.ms}` : Object.values(as).join('-');
    return { art: this.frames.get(`k${k.bare ? '-bare' : ''}-${how}`, () => combatArt(figure, this.house, poseFor(figure, as))), ax: COMBAT_SIZE.x, ay: COMBAT_SIZE.y };
  }
  private animal(b: BeastNow): HTMLCanvasElement {
    const { kind, mood, gerald } = this.film!.fight.beast, p = settle(b.pose);
    return this.frames.get(`b-${Object.values(p).join('_')}`, () => beastArt(ANIMAL[kind], p, gerald ? 'gerald' : mood));
  }

  draw(): void {
    const out = this.canvas.getContext('2d'), ctx = this.world.getContext('2d'), f = this.film;
    if (!out || !ctx || !f || !this.ground) return;
    const k = this.knight(), pack = f.pack.map((_, i) => this.beast(i)), { kind } = f.fight.beast;
    const tall = ABOVE + PEN.front - PEN.back + BELOW, room = Math.max(60, this.foot - this.top), zoom = Math.min(this.w / (PEN.half * 1.9), room / tall);
    const w = Math.ceil(this.w / zoom) + 2, h = Math.ceil(this.h / zoom) + 2;
    if (this.world.width < w || this.world.height < h) { this.world.width = Math.max(w, this.world.width); this.world.height = Math.max(h, this.world.height); }
    ctx.imageSmoothingEnabled = false;
    // Follow the fight a little, never so far that anything is out of the picture.
    const xs = [k.x, ...pack.filter((b) => b.there && !b.down).map((b) => b.x)], spare = Math.max(0, PEN.half + 4 - this.w / zoom / 2), want = this.still ? 0 : Math.max(-spare, Math.min(spare, (Math.min(...xs) + Math.max(...xs)) / 2));
    this.look += (want - this.look) * 0.06;
    const lift = Math.max(0, room / zoom - tall * 1.35) * 0.4, age = this.wall - this.shake.at, jolt = this.still || age > 260 ? 0 : this.shake.force * (1 - age / 260);
    const wantX = this.w / zoom / 2 - this.look + Math.sin(age / 17) * jolt, wantY = this.foot / zoom - PEN.front - BELOW + Math.cos(age / 13) * jolt * 0.7 - lift, ox = Math.ceil(wantX), oy = Math.ceil(wantY);
    this.yard.behind(ctx, w, h, ox, oy + PEN.back + 6, 0, !this.still && Math.floor(this.t / (this.t > f.settled ? 170 : 420)) % 2 ? 1 : 0);
    ctx.drawImage(this.ground, ox - this.ground.width / 2, oy + PEN.back - 12);
    this.pen(ctx, ox, oy);
    for (const s of f.stains) if (this.t >= s.at) stain(ctx, ox + s.x, oy + s.y, s.size);

    const flying = (l: Loose): boolean => !this.still && this.t < l.at + 570, loose = f.loose.filter((l) => this.t >= l.at);
    for (const l of loose) if (!flying(l)) this.thing(ctx, l, ox, oy);
    const all: { y: number; draw(): void }[] = [];
    all.push({ y: k.y + (k.down ? -8 : k.as.is === 'clash' && k.as.attacking ? 7 : 3), draw: () => this.stand(ctx, k, ox, oy) });
    pack.forEach((b, i) => { if (b.there) all.push({ y: b.y + (b.down ? -10 : 0), draw: () => this.prowl(ctx, b, i, ox, oy) }); });
    if (f.torch) { const { x, y } = f.torch; all.push({ y, draw: () => flame(ctx, ox + x, oy + y, this.still ? 0 : this.t) }); }
    const w0 = f.thrown;
    if (w0 && this.t >= w0.at && this.t < w0.until) {
      const at = thrownAt(w0, this.t, this.still), landed = this.t >= w0.land;
      if (w0.what === 'meat') all.push({ y: landed ? at.y - 5 : 400, draw: () => meat(ctx, ox + at.x, oy + at.y - at.up) });
      // Once it is on something it is drawn with whatever it is on.
      else if (!landed || !pack.some((b) => b.held === 'net')) all.push({ y: 400, draw: () => netting(ctx, ox + at.x, oy + at.y - at.up + (landed ? 20 : 0), landed ? 30 : 8 + 20 * at.over, landed ? 5 : 6 + 13 * at.over, this.still ? 0 : this.t / 90) });
    }
    for (const d of all.sort((a, b) => a.y - b.y)) d.draw();
    for (const l of loose) if (flying(l)) this.thing(ctx, l, ox, oy);
    this.bits.draw(ctx, ox, oy, ['dust', 'splinter', 'spark', 'confetti']);
    if (!this.still) this.flash(ctx, f, ox, oy);
    this.bar(ctx, ox + k.x, oy + k.y, 80, k.health / f.fight.full, MINE, k.down, k);
    pack.forEach((b, i) => { if (b.there) this.bar(ctx, ox + b.x, oy + b.y, TALL[kind] + (b.rearing ? 22 : 0), b.health / f.fight.pack[i]!.full, THEIRS, b.down); });

    out.imageSmoothingEnabled = false;
    out.drawImage(this.world, ox - wantX, oy - wantY, this.w / zoom, this.h / zoom, 0, 0, this.canvas.width, this.canvas.height);
    // Words go on at full resolution, so they stay sharp.
    const s = this.canvas.width / this.w, spot = (x: number, y: number): [number, number] => [(x + wantX) * zoom * s, (y + wantY) * zoom * s];
    const word = (text: string, x: number, y: number, size: number, color: string): void => {
      out.font = `400 ${Math.round(size * s)}px "Jersey 10", "Inter", sans-serif`; out.textAlign = 'center'; out.lineJoin = 'round';
      const half = out.measureText(text)?.width / 2 || 0, px = Math.max(half + 6 * s, Math.min(this.canvas.width - half - 6 * s, x));
      out.lineWidth = 5 * s; out.strokeStyle = '#141a2c'; out.strokeText(text, px, y); out.fillStyle = color; out.fillText(text, px, y);
    };
    if (this.t < 1900) { out.globalAlpha = Math.min(1, (1900 - this.t) / 250); const [x, y] = spot(k.x, k.y + 13); word(f.fight.who.name, x, y, 18, MINE); out.globalAlpha = 1; }
    const over = new Map<string, number>();
    // Newest at the bottom, nearest whoever it is about, and never more than two.
    for (const p of [...f.pops].reverse()) {
      const since = this.t - p.at, id = String(p.on), row = over.get(id) ?? 0;
      if (since < 0 || since > 1150 || row > 1) continue;
      over.set(id, row + 1);
      const at = p.on === 'knight' ? k : pack[p.on]!, up = at.down ? 46 : p.on === 'knight' ? 84 : TALL[kind] + 6, [x, y] = spot(at.x, at.y - up - (this.still ? 0 : Math.min(since, 500) / 60));
      out.globalAlpha = Math.min(1, (1150 - since) / 250); word(p.text, x, Math.max(y - row * 24 * s, (this.top + 54) * s), 27, TONE[p.tone]);
    }
    out.globalAlpha = 1;
  }

  /** The fence to stand against, and the gate it comes through. */
  private pen(ctx: Ctx, ox: number, oy: number): void {
    const box = (c: string, x: number, y: number, w: number, h: number): void => { ctx.fillStyle = c; ctx.fillRect(Math.round(ox + x), Math.round(oy + y), w, h); };
    const post = (x: number, y: number, h: number): void => { box(DARK, x - 1, y - h - 1, 8, h + 2); box('#8a5a34', x, y - h, 6, h); box('#b8804e', x, y - h, 2, h); box('#d9a868', x, y - h, 6, 2); };
    // Three rails running away from you, a little further in at the back.
    for (let i = 0; i < 4; i++) {
      const x = PEN.fence - 34 - i * 5, y = PEN.back - 2 + i * 22;
      if (i < 3) for (const up of [11, 24]) for (let j = 0; j < 22; j += 2) { box(DARK, x + 2 - j * 0.23, y - up + j - 1, 4, 7); box(up === 24 ? '#a9713f' : '#8a5a34', x + 2 - j * 0.23, y - up + j, 4, 4); }
      post(x, y, 32);
    }
    // The two founders put up one pennant each. A new pair of fans adds another.
    const fans = this.film!.fight.beast.gerald;
    if (fans) {
      const flag = this.frames.get('bell', bellPennant);
      for (let i = 0; i < Math.min(6, 2 + Math.floor(fans.wins / 2)); i++) {
        ctx.drawImage(flag, ox + 132 - i * 34, oy + PEN.back - 71);
      }
    }
    // The gate goes up and stays up.
    const open = this.still ? (this.t > 640 ? 1 : 0) : Math.max(0, Math.min(1, (this.t - 560) / 260)), { gate } = PEN, y = PEN.back + 2;
    box('#1d1416', gate + 4, y - 52, 44, 52);
    for (let i = 0; i < 5; i++) { const up = Math.round(open * 38); box('#55494a', gate + 7 + i * 8, y - 52, 3, 52 - up); box('#8c7d78', gate + 7 + i * 8, y - 52, 1, 52 - up); }
    box('#3b3134', gate + 4, y - 40 - (open ? 6 : 0), 44, 3); post(gate, y, 60); post(gate + 46, y, 60); box(DARK, gate - 3, y - 64, 58, 9); box('#8a5a34', gate - 2, y - 63, 56, 7); box('#b8804e', gate - 2, y - 63, 56, 2);
  }

  private stand(ctx: Ctx, k: KnightNow, ox: number, oy: number): void {
    const x = Math.round(ox + k.x), y = Math.round(oy + k.y), half = k.down ? 24 : 15, { art, ax, ay } = this.person(k);
    shadow(ctx, x, y, half);
    ctx.save(); ctx.translate(x, y - Math.round(k.lift)); ctx.scale(k.dir, 1); ctx.drawImage(art, -ax, -ay);
    if (k.as.is !== 'fallen' && (k.state.hurt || k.state.tired)) {
      // Where the bites have told, and the sweat.
      const [hx, hy] = combatAnchors(this.figure!, poseFor(this.figure!, k.as)).head, X = Math.round(hx), Y = Math.round(hy);
      const box = (c: string, bx: number, by: number, w: number, h: number): void => { ctx.fillStyle = c; ctx.fillRect(X + bx, Y + by, w, h); };
      if (k.state.hurt) { box(RED[1]!, -2, 17, 4, 2); box(RED[0]!, 0, 19, 2, 4); box(RED[1]!, 4, 26, 3, 5); }
      if (k.state.hurt === 2) { box(RED[1]!, 5, -5, 2, 5); box(RED[2]!, 5, -5, 1, 3); box(RED[1]!, -7, 13, 3, 6); box(RED[0]!, 3, 31, 3, 3); }
      if (k.state.tired) {
        const p = this.still ? 0.4 : (this.t % 620) / 620, far = Math.round(p * 9);
        ctx.globalAlpha = 1 - p * 0.8; box('rgba(255, 255, 255, .8)', 15 + far, 5 - Math.round(p * 3), 4, 3); box('#8fd4ff', -13 - far, -9 + Math.round(p * p * 12), 2, 3); ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }
  private prowl(ctx: Ctx, b: BeastNow, i: number, ox: number, oy: number): void {
    const { kind } = this.film!.fight.beast, x = Math.round(ox + b.x), y = Math.round(oy + b.y), art = this.animal(b), big = kind === 'bear';
    shadow(ctx, x, y, WIDE[kind]);
    if (b.roped) {
      // Taut, to somebody out of the picture.
      ctx.fillStyle = '#d9c08c'; const from = x + b.dir * 8, up = big ? 46 : 28;
      for (let j = 0; j < 190; j += 2) ctx.fillRect(from + j, y - up - Math.round(j * 0.05) + (this.still ? 0 : Math.round(Math.sin(this.t / 45 + j / 9))), 2, 2);
      ctx.fillStyle = DARK; ctx.fillRect(from - 3, y - up - 5, 4, 12);
    }
    ctx.save(); ctx.translate(x, y); ctx.scale(b.dir, 1); ctx.drawImage(art, -BEAST_SIZE.x, -BEAST_SIZE.y); ctx.restore();
    if (b.held === 'net') netting(ctx, x, y - (big ? 28 : 21), big ? 46 : 38, big ? 34 : 25, this.still ? 0 : this.t / 160 + i);
  }

  /** Whose side it is on underneath, and what it has left over its head. */
  private bar(ctx: Ctx, fx: number, fy: number, up: number, share: number, mark: string, down: boolean, k?: KnightNow): void {
    const x = Math.round(fx), foot = Math.round(fy), y = foot - up;
    if (k) { ctx.fillStyle = mark; ctx.fillRect(x - 13, foot + 5, 26, 2); ctx.fillRect(x - 16, foot + 2, 3, 3); ctx.fillRect(x + 13, foot + 2, 3, 3); }
    if (down) return;
    ctx.fillStyle = '#141a2c'; ctx.fillRect(x - 15, y, 30, k ? 9 : 6);
    ctx.fillStyle = !k ? mark : share > 0.55 ? '#8fdc6a' : share > 0.25 ? '#f4c653' : '#ff6a4c'; ctx.fillRect(x - 14, y + 1, Math.max(1, Math.round(28 * share)), 4);
    if (k) { ctx.fillStyle = k.state.tired ? '#ffffff' : '#7cc4f2'; ctx.fillRect(x - 14, y + 6, Math.max(1, Math.round((28 * k.wind) / 100)), 2); }
  }

  private flash(ctx: Ctx, f: BeastFilm, ox: number, oy: number): void {
    for (const c of f.cues) {
      const since = this.t - c.at, big = c.noise === 'floor' || c.noise === 'kill' ? 15 : c.noise === 'maul' || c.noise === 'deep' ? 11 : ['bite', 'cut', 'turned', 'shield'].includes(c.noise) ? 7 : 0;
      if (!big || since < 0 || since > 70) continue;
      const x = Math.round(ox + c.x - c.dir * (c.on === 'knight' ? 12 : 24)), y = Math.round(oy + c.y - c.up), r = Math.ceil(big * (1 - since / 90));
      ctx.fillStyle = c.noise === 'turned' || c.noise === 'shield' ? '#dfeaff' : '#ffd765'; ctx.fillRect(x - r, y - 1, 2 * r + 1, 3); ctx.fillRect(x - 1, y - r, 3, 2 * r + 1);
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) for (let i = 2; i < r * 0.6; i++) ctx.fillRect(x + a * i, y + b * i, 2, 2);
      ctx.fillStyle = '#fffdf2'; ctx.fillRect(x - 2, y - 2, 5, 5);
    }
  }
  private thing(ctx: Ctx, l: Loose, ox: number, oy: number): void {
    const at = looseAt(l, this.still ? l.at + 5000 : this.t), figure = this.figure!, x = Math.round(ox + at.x), y = Math.round(oy + at.y), up = Math.round(at.up);
    if (l.what === 'helm') {
      if (bareheaded(figure) === figure) return;
      const step = helmetTurn(at.degrees * -l.dir); shadow(ctx, x, y, 10);
      ctx.drawImage(this.frames.get(`helm-${step}-${l.dir}`, () => helmetFrame(figure, this.house, step, l.dir < 0)), x - HELMET_SIZE.x, y - up - HELMET_SIZE.y);
      return;
    }
    const turn = Math.round(at.degrees / 15) * 15;
    ctx.save(); ctx.translate(x, y - up); ctx.scale(l.dir, 1);
    ctx.drawImage(this.frames.get(`arm-${((turn % 360) + 360) % 360}`, () => { const b = new Brush(GEAR, GEAR, GEAR / 2, GEAR / 2); b.at(0, 0, turn, () => drawSidearm(b, figure, this.house)); return b.out; }), -GEAR / 2, -GEAR / 2);
    ctx.restore();
  }
}

// ── Small things ─────────────────────────────────────────────────────────────
export function shadow(ctx: Ctx, x: number, y: number, half: number): void { ctx.fillStyle = 'rgba(48, 34, 30, 0.32)'; ctx.fillRect(x - half, y - 1, half * 2, 4); ctx.fillRect(x - half + 3, y - 2, half * 2 - 6, 6); }
export function stain(ctx: Ctx, x: number, y: number, size: number): void {
  const X = Math.round(x), Y = Math.round(y); ctx.fillStyle = 'rgba(112, 18, 38, .62)';
  ctx.fillRect(X - size, Y, size * 2, 2); ctx.fillRect(X - Math.round(size * 0.6), Y - 1, size, 4); ctx.fillRect(X + size + 3, Y + 1, 2, 1); ctx.fillRect(X - size - 4, Y - 1, 2, 1);
}
export function netting(ctx: Ctx, x: number, y: number, rx: number, ry: number, t: number): void {
  ctx.fillStyle = '#e8d3a0';
  for (let i = -5; i <= 5; i++) for (let s = -1; s <= 1; s += 0.035) for (const a of [i / 5 + s * 0.55, i / 5 - s * 0.55]) if (a * a + s * s <= 1) ctx.fillRect(Math.round(x + a * rx + Math.sin(t + s * 3)), Math.round(y + s * ry), 1, 1);
  ctx.fillStyle = '#7a5a3a';
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.fillRect(Math.round(x + Math.cos(a) * rx) - 1, Math.round(y + Math.sin(a) * ry) - 1, 3, 3); }
}
/** A joint with the bone in. */
export function meat(ctx: Ctx, x: number, y: number): void {
  const box = (c: string, a: number, b: number, w: number, h: number): void => { ctx.fillStyle = c; ctx.fillRect(Math.round(x) + a, Math.round(y) + b, w, h); };
  for (const [c, edge] of [['#2a1218', 1], ['#a5353a', 0]] as const) for (let d = -5; d <= 5; d++) { const w = Math.round(9 * Math.sqrt(1 - (d / 5.6) ** 2)) + edge; box(c, -4 - w, -7 + d - (edge && d === -5 ? 1 : 0), 2 * w, edge ? 2 : 1); }
  box('#d3645f', -10, -11, 8, 2); box('#f3e0c8', -12, -8, 2, 4); box('#f3e0c8', -8, -4, 8, 1);
  box('#2a1218', 4, -10, 9, 5); box('#faf3dc', 5, -9, 6, 3); box('#2a1218', 10, -12, 5, 9); box('#faf3dc', 11, -11, 3, 3); box('#faf3dc', 11, -7, 3, 3);
}
export function flame(ctx: Ctx, fx: number, fy: number, t: number): void {
  const x = Math.round(fx), y = Math.round(fy), f = Math.floor(t / 90), box = (c: string, a: number, b: number, w: number, h: number): void => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
  const g = ctx.createRadialGradient(x, y - 30, 2, x, y - 30, 46); g?.addColorStop(0, '#ffd27a77'); g?.addColorStop(1, '#ff9a3a00'); ctx.fillStyle = g; ctx.fillRect(x - 46, y - 76, 92, 92);
  box(DARK, -2, -25, 5, 27); box('#8a5a34', -1, -24, 3, 25);
  [9, 9, 7, 7, 5, 3, 2].forEach((w, i) => { const o = [0, 1, -1, 1, 0, -1, 1][(f + i) % 7]!, left = o - Math.floor(w / 2); box('#d8481f', left - 1, -26 - i * 2, w + 2, 2); if (w > 2) box(i < 3 ? '#ffd45a' : '#ff9a2e', left + 1, -26 - i * 2, w - 2, 2); });
}
