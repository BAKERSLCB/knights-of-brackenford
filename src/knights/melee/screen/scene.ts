// src/knights/melee/screen/scene.ts — puts a melee on one canvas: the field, two banners, eight knights
// and the words over their heads. The whole field is always in shot, so nothing happens off screen.
import { combatAnchors, combatArt, COMBAT_SIZE } from '../../../art/knights/combatArt';
import { connects, poseFor } from './clashes';
import { advance, fightFilm, INJURED, paceOf, RECOVER, woundFor, type Pace } from './wound';
import { dressed } from '../../../art/knights/arms';
import { kit, torsoAt } from '../../../art/knights/body';
import { measuredFigure } from '../../../art/knights/sprite';
import { bareheaded, HELMET_SIZE, helmetFrame, helmetTurn, ARCHER_SIZE, archerFrame, FALL_SIZE, fallFrame, figureFrame, livery, SIZES, type Figure, type HouseId, type State } from '../../../art/knights';
import { ARROW_RADIUS, arrowArt, bowPose } from '../../../art/knights/archer';
import { CREAM, GOLD, WOOD } from '../../../art/knights/palette';
import { other } from '../../../match/joust';
import { TEAM, type Melee, type Side } from '..';
import { makeRng } from '../../../utils/rng';
import { fieldOf } from '../../joust/fields';
import { Backdrop, css } from '../../joust/backdrop';
import { FrameCache, toCanvas } from '../../joust/canvas';
import { Particles } from '../../joust/particles';
import { shakeAt, type Shake } from '../../ui/motion';
import { dislodges, looseHelm, type Launch, arrowAt, facing, FIELD, FLIGHT, manAt, POLE, pullAt, shoutoutsAt, spotFor, waitingAt, type Film, type Hit, type ManAt } from './film';

const SIDES: readonly Side[] = ['left', 'right'];
/** Room over the heads of whoever stands furthest back, and under the feet of the nearest. */
const ABOVE = 90, BELOW = 14;
const MARK: Readonly<Record<Side, string>> = { left: '#fffaf0', right: '#e8483a' };
/** The stands sit behind the furthest knight. */
const STANDS = FIELD.back + 22;
/** How much bigger an arm coming off is than everything else. */
const CLOSE_UP = 2;

function turf(): HTMLCanvasElement {
  const w = 1300, h = 400, c = document.createElement('canvas'), rng = makeRng(41);
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!, box = (color: string, x: number, y: number, bw: number, bh: number): void => { ctx.fillStyle = color; ctx.fillRect(x, y, bw, bh); };
  for (let x = 0; x < w; x += 50) box((x / 50) % 2 ? '#63b041' : '#6bbd45', x, 0, 50, h);
  // Trodden to mud where it is usually fought.
  for (let i = 0; i < 900; i++) {
    const a = rng.next() * Math.PI * 2, r = Math.sqrt(rng.next()), x = w / 2 + Math.cos(a) * r * 120, y = 74 + Math.sin(a) * r * 44;
    box(rng.pick(['#c9a96c', '#b8975e', '#dcbf86']), Math.round(x), Math.round(y), rng.int(3, 12), rng.int(1, 3));
  }
  for (let i = 0; i < 800; i++) box(rng.pick(['#57a038', '#7dcb55']), rng.int(0, w), rng.int(0, h), rng.int(1, 3), 1);
  for (let i = 0; i < 60; i++) box(rng.pick(['#ffffff', '#f4c653', '#e58fb0']), rng.int(0, w), rng.int(120, h), 2, 2);
  return c;
}

export class MeleeScene {
  private readonly frames = new FrameCache(420);
  private readonly yard = new Backdrop();
  private readonly turf = turf();
  private readonly bits = new Particles();
  private readonly world = document.createElement('canvas');
  private loose?: { owner: ReturnType<typeof woundFor>; frame: number; items: {x: number; y: number; art: HTMLCanvasElement}[] };
  private wound: ReturnType<typeof woundFor> = null;
  private readonly launches = new Map<string, Launch>();
  private queue: (() => void)[] = [];
  private figures: Readonly<Record<string, Figure>> = {};
  private houses: Readonly<Record<Side, HouseId>> = { left: 'lastlight-teal', right: 'dragon' };
  private melee: Melee | null = null;
  private film: Film | null = null;
  /** Rivals keep where they will stand to themselves until the horn. */
  private hiding = true;
  private t = 0;
  /** Time as whoever is watching has it: it goes on while the picture stops. */
  private wall = 0;
  private held = 0;
  private pace: Pace = { stops: [], slow: null };
  private jolt: { at: number; size: Shake } = { at: -Infinity, size: 'nudge' };
  private struck = 0;
  private steps = 0;
  private party = 0;
  private w = 1; private h = 1; private top = 0; private foot = 1;

  constructor(readonly canvas: HTMLCanvasElement, private readonly still: boolean) {}

  /** Who is fighting: a look for everybody by id, and both houses' colours. */
  dress(m: Melee, figures: Readonly<Record<string, Figure>>): void {
    const of = (side: Side): HouseId => m.men.find((k) => k.side === side)!.who.house as HouseId;
    this.figures = figures; this.houses = { left: of('left'), right: of('right') };
    if (m.verdict) this.wound = woundFor(m, figures, this.film, this.still);
    this.frames.clear(); this.yard.dress(this.houses.left, this.houses.right, fieldOf('melee').side);
  }

  /** Nothing has played since everybody was last put in their places. */
  get waiting(): boolean { return this.film === null; }
  get done(): boolean { return this.film !== null && this.t >= this.film.length; }

  /** How far into the beat on screen, for the sound. */
  get time(): number { return this.t; }
  get showing(): { film: Film; wound: ReturnType<typeof woundFor> } | null { return this.film && { film: this.film, wound: this.wound }; }

  /** Whether the beat on screen has got as far as its headline. */
  get told(): boolean { return this.film === null || this.t >= this.film.toldAt; }

  resize(w: number, h: number, top: number, foot: number, dpr: number): void {
    const density = Math.min(dpr, 2);
    this.w = w; this.h = h; this.top = top; this.foot = foot;
    this.canvas.width = Math.max(1, Math.round(w * density)); this.canvas.height = Math.max(1, Math.round(h * density));
  }

  /** Everyone waiting. While `hiding`, the rivals stand about by their own banner. */
  ready(m: Melee, hiding: boolean): void {
    this.melee = m; this.film = null; this.hiding = hiding; this.t = 0; this.bits.reset(m.seed);
    this.wound = woundFor(m, this.figures, null, this.still);
    this.launches.clear(); this.queue = [];
    // Paint what the fight will need a few frames at a time while the player is choosing.
    for (const state of ['idle', 'walk', 'slash', 'cheer'] as const) for (let f = 0; f < 8; f++) for (const k of m.men) this.queue.push(() => this.art(k.who.id, k.side, state, f));
    for (let f = 1; f < 10; f++) for (const k of m.men) this.queue.push(() => this.fallen(k.who.id, k.side, f));
  }
  play(before: Melee, after: Melee): void {
    this.melee = after; this.hiding = false; this.t = 0; this.struck = 0;
    const {film, wound} = fightFilm(before, after, this.figures, this.still);
    this.film = film; this.wound = wound; this.held = 0;
    this.pace = this.still ? { stops: [], slow: null } : paceOf(film, wound);
    this.launches.clear();
    if (this.still) return;
    for (const hit of this.film.hits.filter(dislodges)) {
      const id = hit.blow.on, figure = this.figures[id]!;
      if (bareheaded(figure) === figure) continue;
      // Sample the last standing pose just once, including a duck, recoil or drawn bow.
      const k = manAt(this.film, this.film.mid.findIndex(m => m.who.id === id), hit.at - 1);
      const house = this.houses[k.man.side];
      let head;
      if (this.wound?.id === id && this.wound.active(hit.at - 1)) {
        head = torsoAt(kit(figure, dressed(house, figure.look.pattern)).f, this.wound.stance(k, hit.at - 1).pose).head;
      } else if (k.clash) {
        head = combatAnchors(figure,poseFor(figure,k.clash)).head;
      } else if (k.bow) {
        const { pose } = bowPose(figure, { house, ...k.bow });
        head = torsoAt(kit(figure, dressed(house, figure.look.pattern)).f, pose).head;
      } else {
        head = measuredFigure(figure, { house, state: k.state, frame: k.frame, mode: 'foot', running: k.running, jolted: !!k.jolted, sidearm: true }).anchors.head;
      }
      this.launches.set(id, { at: hit.at, x: k.x + k.dir * head[0], y: k.y + head[1], floor: k.y });
    }
  }

  private contact(f: Film, hit: Hit) {
    const {clash,blow,at} = hit;
    const id = clash ? blow.by : blow.on;
    const k = manAt(f,f.mid.findIndex(m => m.who.id === id),at);
    const wound = this.wound?.at === at && this.wound.id === id ? this.wound : null;
    const [dx,dy] = clash?.contact ?? wound?.drop.cut ?? [10,-30];
    return {x:k.x+k.dir*dx, y:k.y+dy};
  }

  tick(ms: number): void {
    const until = performance.now() + 5;
    while (this.queue.length && performance.now() < until) this.queue.shift()!();
    const f = this.film, was = this.t, real = ms;
    ({ t: this.t, held: this.held } = f ? advance(this.pace, { t: was, held: this.held }, ms) : { t: was + ms, held: 0 });
    this.wall += ms; ms = this.t - was;
    if (this.still || !f) { this.bits.tick(ms); return; }
    for (; this.struck < f.hits.length && this.t >= f.hits[this.struck]!.at; this.struck++) {
      const x = f.hits[this.struck]!;
      if (!connects(x)) continue;
      const arm = x.at === this.wound?.at;
      if (arm || x.blow.floored) this.jolt = { at: this.wall, size: arm ? 'crash' : 'nudge' };
      const point = this.contact(f,x);
      this.bits.sparks(point.x, point.y, x.blow.floored ? 14 : 6);
      if (x.blow.floored) {
        const on = manAt(f, f.mid.findIndex((k) => k.who.id === x.blow.on), x.at);
        for (let i = 0; i < 7; i++) this.bits.dust(on.x - on.dir * 14, on.y + 3, i % 2 ? 1 : -1, 1.1);
      }
    }
    this.steps += ms;
    if (this.steps > 70) {
      this.steps = 0;
      f.after.men.forEach((_, i) => { const k = manAt(f, i, this.t); if (k.running) this.bits.dust(k.x - k.dir * 8, k.y + 1, k.dir, 0.6); });
    }
    if (f.after.verdict && this.t > f.length - 900 && this.t < f.length + 6000) {
      this.party += ms;
      const c = livery(this.houses[f.after.verdict.winner]);
      while (this.party > 40) { this.party -= 40; this.bits.confetti(0, -120, FIELD.half * 2, [css(c.cloth[2]), css(c.cloth[3]), css(c.trim[3]), css(CREAM[3])], 40); }
    }
    this.bits.tick(ms, real);
  }

  /** How far out of the ground a side has the other's banner. */
  pull(side: Side): number {
    const f = this.film;
    return f ? pullAt(f, side, this.still ? (this.t < f.swingFrom ? 0 : f.length) : this.t) : (this.melee?.pull[side] ?? 0);
  }

  /** The portrait strip follows the same blows and recoveries as the field. */
  wind(i: number): number {
    if (this.film) return manAt(this.film, i, this.t).wind;
    const man = this.melee!.men[i]!;
    return man.wind / man.full;
  }

  private art(id: string, side: Side, state: State, frame: number, jolted = false, running = false): HTMLCanvasElement {
    return this.frames.get(`${id}-${state}-${frame}-${jolted}-${running}`, () => figureFrame(this.figures[id]!, { house: this.houses[side], state, frame, mode: 'foot', jolted, running, sidearm: true }));
  }
  private archer(id: string, side: Side, bow: NonNullable<ManAt['bow']>): HTMLCanvasElement {
    const key = `${id}-bow-${bow.aim}-${bow.action}-${bow.draw}`;
    return this.frames.get(key, () => archerFrame(this.figures[id]!, { house: this.houses[side], ...bow }));
  }
  private fallen(id: string, side: Side, frame: number, missing = false): HTMLCanvasElement {
    return this.frames.get(`${id}-fall-${frame}-${missing}`, () => fallFrame(bareheaded(this.figures[id]!), this.houses[side], frame, missing));
  }

  private people(): ManAt[] {
    const m = this.melee, f = this.film;
    if (!m) return [];
    const ms = this.still && !f ? 0 : this.t;
    return m.men.map((k, i) => {
      if (!f) return waitingAt(m, i, ms, this.hiding && k.side === 'right' ? { x: 98 + (i - TEAM) * 39, y: (i % 2 ? 38 : -14) + (i - TEAM) * 6 } : undefined);
      const fighter = manAt(f, i, this.t);
      if (!this.still) return this.wound?.place(fighter, this.t) ?? fighter;
      // Calm mode cuts between still stances at the same hit and rise times.
      const resting = waitingAt(m, i, 0, spotFor(f.mid, f.mid[i]!));
      const there = fighter.carrying ? { ...manAt(f, i, Infinity), frame: 0 } : resting;
      return { ...there, frame: 0, wind: fighter.wind, down: fighter.down ? { height: 12, frame: 6 } : null };
    });
  }

  draw(): void {
    const out = this.canvas.getContext('2d'), ctx = this.world.getContext('2d'), m = this.melee, f = this.film;
    if (!out || !ctx || !m) return;
    const tall = ABOVE + FIELD.front - FIELD.back + BELOW, zoom = Math.min(this.w / (FIELD.half * 2), Math.max(60, this.foot - this.top) / tall);
    const w = Math.ceil(this.w / zoom) + 2, h = Math.ceil(this.h / zoom) + 2;
    if (this.world.width < w || this.world.height < h) { this.world.width = Math.max(w, this.world.width); this.world.height = Math.max(h, this.world.height); }
    ctx.imageSmoothingEnabled = false;
    const jolt = shakeAt(this.jolt.size, this.still ? Infinity : this.wall - this.jolt.at, false), near = this.wound?.near(this.t) ?? 0;
    const wantX = this.w / zoom / 2 + jolt.x, wantY = this.foot / zoom - FIELD.front - BELOW + jolt.y, ox = Math.ceil(wantX), oy = Math.ceil(wantY);
    const busy = f !== null && !this.still && this.t > f.swingFrom;
    this.yard.behind(ctx, w, h, ox, oy + STANDS, 0, !this.still && !near && Math.floor(this.t / (busy ? 190 : 620)) % 2 ? 1 : 0);
    ctx.drawImage(this.turf, ox - this.turf.width / 2, oy + FIELD.back - 12);

    const people = this.people();
    // Paint fallen figures first. Keep the fighters in contact above those waiting to swing.
    const depth = (k: ManAt): number => k.down ? -200 :
      this.wound?.id === k.man.who.id && this.t >= this.wound.at && this.t < this.wound.at + RECOVER ? 320 : k.clash ? k.y + (k.clash.attacking ? 155 : 150) : k.y + (k.jolted || (k.state === 'slash' && k.frame === 4) ? 150 : 0);
    const thief = people.find((k) => k.carrying);
    for (const side of SIDES) if (!thief || side === thief.man.side) this.banner(ctx, side, ox, oy);
    const helm = (k: ManAt, airborne: boolean): void => {
      const { id } = k.man.who, figure = this.figures[id]!;
      if (bareheaded(figure) === figure) return;
      const launch = this.launches.get(id);
      const rest = launch && this.t >= launch.at ? spotFor(m.men, k.man) : k;
      const h = looseHelm(k, rest, launch, this.t)!;
      if (h.airborne !== airborne) return;
      const x = Math.round(ox + h.x), step = helmetTurn(h.degrees);
      const hat = this.frames.get(`${id}-helm-${step}`, () => helmetFrame(figure, this.houses[k.man.side], step, k.dir < 0));
      ctx.fillStyle = 'rgba(48, 34, 30, 0.32)';
      ctx.fillRect(x - 10, Math.round(oy + h.floor) - 2, 20, 4);
      ctx.drawImage(hat, x - HELMET_SIZE.x, Math.round(oy + h.y) - HELMET_SIZE.y);
    };
    const wound = this.wound;
    if (wound && wound.active(this.t)) {
      const t = Math.min(2200, Math.floor(wound.clock(this.t) / 25) * 25);
      const x = Math.round(ox + wound.from.x), y = Math.round(oy + wound.from.y);
      ctx.save(); ctx.translate(x, y); ctx.scale(wound.dir, 1);
      if (t !== this.loose?.frame || this.loose.owner !== wound) {
        const { arm, weapon, shield } = wound.drop.parts(t);
        this.loose = { owner: wound, frame: t, items: [shield, arm, weapon].flatMap(p =>
          p ? [{ x: p.x, y: p.y, art: toCanvas(p.art) }] : []) };
      }
      for (const {x, y, art} of this.loose.items) {
        ctx.fillStyle = '#351a244d';
        ctx.fillRect(Math.round(x) - 9, 0, 18, 3);
        ctx.drawImage(art, Math.round(x) - art.width / 2, Math.round(y) - art.height / 2);
      }
      ctx.restore();
    }
    // A loose helmet can pass in front of someone. Once at rest it must not cover a face.
    for (const k of people) if (k.down) helm(k, false);
    if (f && !this.still) for (const k of people) this.trail(ctx,f,k,ox,oy);
    for (const k of people.sort((a, b) => depth(a) - depth(b))) { if (k === thief) this.banner(ctx, other(k.man.side), ox, oy, k); this.person(ctx, k, ox, oy); }
    for (const k of people) if (k.down) helm(k, true);
    if (wound && wound.active(this.t) && !this.still) {
      const p = Math.min(1, (this.t - wound.at) / 520);
      const [dx,dy] = wound.drop.cut;
      const base = wound.from;
      for (let i = 0; i < 24; i++) {
        const u = Math.min(1, p * (1 + (i % 4) / 6));
        const x = base.x + wound.dir * (dx - u * ((i * 31) % 71 - 11));
        const y = base.y + dy * (1 - u) + i % 7 * u - (14 + i % 6 * 4) * 4 * u * (1-u);
        ctx.fillStyle = u === 1 ? '#801132a0' : i % 2 ? '#e33237' : '#97142d';
        ctx.fillRect(Math.round(ox+x), Math.round(oy+y), 2 + i % 2, u === 1 ? 1 : 3);
      }
    }
    this.bits.draw(ctx, ox, oy, ['dust', 'spark', 'confetti']);
    if (f && !this.still) for (const hit of f.hits) {
      const since = this.t - hit.at;
      if (connects(hit) && since >= 0 && since < 100) {
        const point = this.contact(f,hit);
        const x = Math.round(ox+point.x), y = Math.round(oy+point.y);
        const r = Math.ceil((hit.blow.floored ? 10 : 7) * (1 - since / 100));
        ctx.fillStyle = css(GOLD[3]);
        ctx.fillRect(x - r, y - 1, 2 * r + 1, 3); ctx.fillRect(x - 1, y - r, 3, 2 * r + 1);
        ctx.fillStyle = '#fffaf0'; ctx.fillRect(x - 2, y - 2, 5, 5);
      }
      if (hit.blow.kind === 'arrow' && this.t >= hit.at - FLIGHT && this.t < hit.at) this.arrow(ctx, f, hit, ox, oy);
    }
    for (const k of people) if (!k.down) this.bar(ctx, k, ox, oy);

    out.imageSmoothingEnabled = false;
    // Pushing in brings one person to the middle of what the strips leave clear.
    const big = 1 + (CLOSE_UP - 1) * near, middle = (this.top + this.foot) / 2 + 10, hold = (p: number, to: number, all: number): number => Math.min(p * big, Math.max(p * big - all * (big - 1), p + (to - p) * near));
    const px = (wantX + (this.wound?.from.x ?? 0)) * zoom, py = (wantY + (this.wound?.from.y ?? 0) - 36) * zoom, left = px - hold(px, this.w / 2, this.w) / big, over = py - hold(py, middle, this.h) / big;
    out.drawImage(this.world, ox - wantX + left / zoom, oy - wantY + over / zoom, this.w / zoom / big, this.h / zoom / big, 0, 0, this.canvas.width, this.canvas.height);
    // Words go on at full resolution, so they stay sharp.
    const s = this.canvas.width / this.w, at = (x: number, y: number): [number, number] => [((x + wantX) * zoom - left) * big * s, ((y + wantY) * zoom - over) * big * s];
    const word = (text: string, x: number, y: number, size: number, color: string): void => {
      out.font = `400 ${Math.round(size * s)}px "Jersey 10", "Inter", sans-serif`; out.textAlign = 'center'; out.lineJoin = 'round';
      out.lineWidth = 4 * s; out.strokeStyle = '#141a2c'; out.strokeText(text, x, y); out.fillStyle = color; out.fillText(text, x, y);
    };
    if (!f) for (const k of people) { const [x, y] = at(k.x, k.y + 11); word(k.man.who.name, x, y, 16, '#fffaf0'); }
    if (f) for (const o of shoutoutsAt(f, this.t)) {
      const k = people.find((person) => person.man.who.id === o.id)!;
      // A label above the front line would cover the other pair's hands
      // and faces. Leave that space for the fight on the flank.
      const drift = this.still ? 0 : o.age * 8;
      const [x, y] = at(k.x,k.y + (k.y > 18 ? 24 + drift : -86 - drift));
      out.globalAlpha = Math.min(1, (1 - o.age) * 3);
      word(o.text, x, Math.min((this.foot - 5) * s, Math.max(y, (this.top + 48) * s)), o.loud ? 23 : 17, o.loud ? '#ffe28a' : '#e6ebf7');
    }
    out.globalAlpha = 1;
  }

  /** Sweep the painted edge through its last few positions, behind the grip. */
  private trail(ctx: CanvasRenderingContext2D, f: Film, k: ManAt, ox: number, oy: number) {
    const action = k.clash;
    if (!action?.attacking || action.move === 'bash') return;
    const end = action.move === 'duck' ? 175 : 0;
    if (action.ms <= -125 || action.ms >= end+100) return;
    const id = k.man.who.id, figure = this.figures[id]!;
    const hit = f.hits.find(h=>h.blow.by===id)!;
    const i = f.mid.findIndex(m=>m.who.id===id);
    const point = (ms: number) => {
      const at = manAt(f,i,hit.at+ms/hit.clash!.tempo);
      const [x,y] = combatAnchors(figure,poseFor(figure,{...action,ms})).edge;
      return {x:ox+at.x+at.dir*x, y:oy+at.y+y};
    };
    const start = Math.max(-125,action.ms-100);
    let prev = point(start);
    for (let ms=start+25; ms<=Math.min(end,action.ms); ms+=25) {
      const p = point(ms), dx = p.x-prev.x, dy = p.y-prev.y;
      const steps = Math.ceil(Math.hypot(dx,dy));
      ctx.fillStyle = ms <= action.ms-50 ? '#ffe09788' : '#fff1c6db';
      for (let j=0;j<steps;j++) ctx.fillRect(Math.round(prev.x+dx*j/steps),Math.round(prev.y+dy*j/steps),2,2);
      prev=p;
    }
  }

  private person(ctx: CanvasRenderingContext2D, k: ManAt, ox: number, oy: number): void {
    const x = Math.round(ox + k.x), y = Math.round(oy + k.y), { id } = k.man.who, side = k.man.side, half = k.down ? 24 : 15;
    ctx.fillStyle = 'rgba(48, 34, 30, 0.32)'; ctx.fillRect(x - half, y - 1, half * 2, 4); ctx.fillRect(x - half + 3, y - 2, half * 2 - 6, 6);
    const wound = this.wound?.id === id && this.wound.showing(this.t) ? this.wound : null;
    const stance = !k.down && wound?.stance(k, this.t);
    const action = k.clash;
    const art = k.down ? this.fallen(id, side, k.down.frame, !!wound) :
      stance && wound ? this.frames.get(`${id}-injured-${stance.key}`, () => wound.render(stance)) :
      k.bow ? this.archer(id, side, k.bow) :
      action ? this.frames.get(`${id}-combat-${action.move}-${action.attacking}-${action.ms}`, () => {
        const figure = this.figures[id]!;
        return combatArt(figure,this.houses[side],poseFor(figure,action));
      }) : this.art(id, side, k.state, k.frame, k.jolted, k.running);
    const at = k.down ? FALL_SIZE : stance ? INJURED : k.bow ? ARCHER_SIZE : action ? COMBAT_SIZE : SIZES.foot, foot = k.down ? y - Math.round(k.down.height) : y;
    ctx.save(); ctx.translate(x, foot); ctx.scale(k.dir, 1);
    ctx.drawImage(art, -at.x, -at.y);
    if (wound && k.bow?.action === 'draw' && !k.down) {
      const [tx,ty] = wound.dart(k,this.t);
      ctx.drawImage(this.frames.get(`arrow-${-k.bow.aim}`, () => arrowArt(-k.bow!.aim)), Math.round(tx)-ARROW_RADIUS, Math.round(ty)-ARROW_RADIUS);
    }
    ctx.restore();
  }

  /** How much fight is left, over their head. */
  private bar(ctx: CanvasRenderingContext2D, k: ManAt, ox: number, oy: number): void {
    const foot = Math.round(oy + k.y), x = Math.round(ox + k.x) - 13, y = foot - 76, full = 24, left = Math.max(1, Math.round(full * k.wind));
    // Draw markers last so even two green houses keep their cream and red.
    ctx.fillStyle = MARK[k.man.side]; ctx.fillRect(x + 1, foot + 4, 24, 2);
    ctx.fillRect(x - 2, foot + 1, 3, 3); ctx.fillRect(x + 25, foot + 1, 3, 3);
    ctx.fillStyle = '#141a2c'; ctx.fillRect(x, y, full + 2, 5);
    ctx.fillStyle = k.wind > 0.5 ? '#8fdc6a' : k.wind > 0.25 ? '#f4c653' : '#ff7d5c'; ctx.fillRect(x + 1, y + 1, left, 3);
  }

  /** Either in the ground, or going away in somebody's hands. */
  private banner(ctx: CanvasRenderingContext2D, side: Side, ox: number, oy: number, by?: ManAt): void {
    const f = this.film, puller = other(side), pull = this.pull(puller), run = by?.running ?? false;
    const c = livery(this.houses[side]), dir = by ? (run ? (by.dir === 1 ? -1 : 1) : by.dir) : facing(side), tug = !this.still && f && pull > 0.02 && pull < 0.999 && f.after.pull[puller] > f.before.pull[puller] ? Math.round(Math.sin(this.t / 55)) : 0;
    const x = Math.round(by ? ox + by.x + by.dir * 9 : ox - dir * POLE.x) + tug, y = Math.round(by ? oy + by.y - 20 - (run ? by.frame % 2 * 2 : 0) : oy + POLE.y - pull * 16), box = (color: number, bx: number, by: number, w: number, h: number): void => { ctx.fillStyle = css(color); ctx.fillRect(x + bx, y + by, w, h); };
    if (!by) { ctx.fillStyle = 'rgba(48, 34, 30, 0.35)'; ctx.fillRect(Math.round(ox - dir * POLE.x) - 9, Math.round(oy + POLE.y) - 1, 18, 4); }
    box(WOOD[0], -2, -88, 5, 90); box(WOOD[3], -1, -88, 2, 90); box(GOLD[3], -3, -93, 7, 6); box(GOLD[4], -1, -92, 2, 2);
    const wave = this.still ? 0 : Math.floor(this.t / 260) % 2, from = dir > 0 ? 3 : -31;
    box(c.cloth[1], from, -84 + wave, 28, 34); box(c.cloth[2], from + 1, -83 + wave, 26, 31); box(c.trim[3], from + 12, -80 + wave, 4, 25); box(c.trim[3], from + 4, -72 + wave, 20, 4); box(c.trim[2], from, -50 + wave, 28, 2);
  }

  private arrow(ctx: CanvasRenderingContext2D, film: Film, hit: Hit, ox: number, oy: number): void {
    const id = hit.blow.by, shooter = manAt(film, film.mid.findIndex((k) => k.who.id === id), hit.at - FLIGHT);
    const tip = this.wound?.id === id && this.wound.active(hit.at - FLIGHT)
      ? this.wound.dart(shooter,hit.at - FLIGHT)
      : bowPose(this.figures[id]!, { house: this.houses[shooter.man.side], ...shooter.bow! }).tip;
    const arrow = arrowAt(film, hit, this.t, tip)!;
    const angle = Math.round(arrow.angle * 180 / Math.PI);
    ctx.save(); ctx.translate(Math.round(ox + arrow.x), Math.round(oy + arrow.y));
    ctx.scale(arrow.dir, 1);
    ctx.drawImage(this.frames.get(`arrow-${angle}`, () => arrowArt(angle)), -ARROW_RADIUS, -ARROW_RADIUS);
    ctx.restore();
  }
}
