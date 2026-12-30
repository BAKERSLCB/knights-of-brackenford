// src/labs/knights/chariotStudy/scene.ts — paints one moment of the study. It keeps nothing between frames but finished pictures, so the
// dust, the straw and the ruts are all worked out from the time as well, and stepping back takes them with it.
import { assetUrl, KNIGHTS, livery, type State } from '../../../art/knights';
import {
  CART_SIZE, cartArt, cartOver, cartwheelFrame, CREW_SIZE, crewFrame, dazedFrame, facing, HAY_SIZE, hayArt, horseSize, horseView, MILESTONE_SIZE, milestoneArt, OVER_SIZE, OVER_STEPS, pullingFrame,
  railOf, SPINS, STRAW_COLOURS, stuckFrame, THROWN_SIZE, thrownWheel, TUMBLE_SIZE, WOOD_COLOURS, WRECK_SIZE, wheelArt, wreckArt, type CartLook, type HorseLook,
} from '../../../art/knights/chariots';
import { noise2 } from '../../../art/pixel';
import { shakeAt } from '../../../knights/ui/motion';
import { FrameCache, loadImage } from '../canvas';
import { AT, BOUNCES, filmAt, HAY, sceneAt, spokeOf, STONE, VERGE, WRECK_X, X0, type Chariot, type Scene } from './timeline';

type Ctx = CanvasRenderingContext2D;
type Item = readonly [v: number, draw: () => void];
type Who = 'bram' | 'pip';

/** Who is in what. Only for looking at. */
const RIGS: Readonly<Record<Who, { look: CartLook; horses: readonly [HorseLook, HorseLook]; offset: number }>> = {
  bram: { look: { house: 'dragon', badge: 'claw', cart: { kind: 'war' }, part: null }, horses: [{ coat: 'black', house: 'dragon', badge: 'claw' }, { coat: 'bay', house: 'dragon', badge: 'claw' }], offset: 40 },
  pip: { look: { house: 'lastlight-azure', badge: 'star', cart: { kind: 'light' }, part: null }, horses: [{ coat: 'white', house: 'lastlight-azure', badge: 'star' }, { coat: 'palomino', house: 'lastlight-azure', badge: 'star' }], offset: 0 },
};
/** The room it needs, in art pixels. Anything wider or taller just shows more of the field. */
export const ROOM = { w: 320, h: 152 } as const;
/** The middle of the road is this far up from the bottom. */
const LOW = 40;
/** With less motion asked for the camera stays put, this far down, which is still enough room for Bram at the top of his flight. */
const STILL_DROP = 14;
const ROAD = { far: -24, near: 31 } as const, HORIZON = -45;
/** How far a horse goes in each picture of its gallop, and how finely its legs move in between. */
const STRIDE = 9, FINE = 3;
const TILES = ['cloud', 'trees', 'stands', 'grass', 'lane', 'tent-red', 'tent-blue'] as const;
type Tile = (typeof TILES)[number];
const css = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
const mod = (n: number, by: number): number => ((n % by) + by) % by;
/** On the ground beside a chariot: `f` in front, `n` out to the viewer's side, turned `yaw` degrees up the screen. As cart.ts has it. */
const beside = (yaw: number, f: number, n: number): [x: number, v: number] => { const th = -((45 + yaw) * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th), u = f * c - n * s, w = f * s + n * c; return [(u - w) * 0.8, (u + w) * 0.4]; };

const MARK = ['.www.', '.www.', '.www.', '.www.', '.www.', '..w..', '.....', '.www.', '.www.'];

export class ChariotStudyScene {
  private readonly frames = new FrameCache(700);
  private readonly tiles = new Map<Tile, HTMLCanvasElement>();
  private g!: Ctx; private w = 0; private h = 0; private ox = 0; private oy = 0;

  /** Fetch the scenery. A tile that won't load is left out. */
  async load(): Promise<void> {
    await Promise.all(TILES.map(async (t) => {
      const img = await loadImage(assetUrl('scenery', t)); if (!img) return;
      // Saved at double size by the prototype.
      const c = document.createElement('canvas'); c.width = img.width / 2; c.height = img.height / 2; const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, c.width, c.height); this.tiles.set(t, c);
    }));
  }

  paint(g: Ctx, w: number, h: number, film: number, calm: boolean): void {
    const s = sceneAt(film), items: Item[] = []; this.g = g; this.w = w; this.h = h;
    const jolt = [[AT.hit, 'crash'], [AT.land, 'knock'], [BOUNCES[0]!, 'nudge']] as const, by = jolt.map(([a, size]) => shakeAt(size, (film - filmAt(a)) * 1000, calm)).reduce((p, j) => ({ x: p.x + j.x, y: p.y + j.y }), { x: 0, y: 0 });
    this.ox = Math.round(w / 2 - s.cam.x + by.x * 0.6); this.oy = Math.round(h - LOW + (calm ? STILL_DROP : s.cam.y) + by.y * 0.6);
    g.imageSmoothingEnabled = false; g.globalAlpha = 1;
    this.field(s); this.ruts(s);
    const add = (v: number, draw: () => void): void => { items.push([v, draw]); };
    add(STONE.v, () => this.put(this.frames.get(`stone${s.stone}`, () => milestoneArt(s.stone)), STONE.x, STONE.v, 0, MILESTONE_SIZE));
    this.hay(s, add); this.chariot('pip', s.pip, s.a, add);
    if (s.bram) this.chariot('bram', s.bram, s.a, add);
    if (s.team) this.loose(s.team, s.a, add);
    if (s.over) this.cart(s.over, add);
    if (s.wheel) { const k = s.wheel; add(k.v, () => this.wheel(k)); }
    this.dust(s, add); this.bits(s, add);
    for (const [, draw] of items.map((it, i) => [it, i] as const).sort((a, b) => a[0][0] - b[0][0] || a[1] - b[1]).map(([it]) => it)) draw();
    if (s.pip.alarm) this.alarm(s.pip, 'pip'); if (s.bram?.alarm) this.alarm(s.bram, 'bram');
  }

  // ── Where things go ──────────────────────────────────────────────────────
  private put(c: HTMLCanvasElement, x: number, v: number, z: number, at: { x: number; y: number }): void { this.g.drawImage(c, Math.round(x) + this.ox - at.x, Math.round(v - z) + this.oy - at.y); }
  private shadow(x: number, v: number, rx: number, solid = 0.26): void { const { g } = this; g.fillStyle = `rgba(48,30,24,${solid})`; const X = Math.round(x) + this.ox, Y = Math.round(v) + this.oy, r = Math.max(1, Math.round(rx)); for (let i = -2; i <= 2; i++) { const half = Math.round(r * Math.sqrt(1 - (i / 2.7) ** 2)); g.fillRect(X - half, Y + i, half * 2, 1); } }

  private field(s: Scene): void {
    const { g, w, h } = this, horizon = this.oy + HORIZON, far = this.oy + ROAD.far, near = this.oy + ROAD.near;
    g.fillStyle = '#7cc4ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#a3d8f0'; g.fillRect(0, horizon - 74, w, 34); g.fillStyle = '#c9eaf5'; g.fillRect(0, horizon - 40, w, 40);
    this.row(s, 'cloud', horizon - 86, 0.06, 92); this.row(s, 'cloud', horizon - 66, 0.04, 128, 50);
    this.row(s, 'trees', horizon - 28, 0.25); this.row(s, 'tent-red', horizon - 34, 0.5, 340, 40); this.row(s, 'tent-blue', horizon - 34, 0.5, 340, 210);
    this.row(s, 'stands', horizon - 26, 0.7, 0);
    g.fillStyle = '#6bbd45'; g.fillRect(0, horizon + 5, w, h - horizon); const grass = this.tiles.get('grass'); if (grass) for (let y = horizon + 5; y < h; y += grass.height) this.row(s, 'grass', y, 1);
    g.fillStyle = '#dcbf86'; g.fillRect(0, far, w, near - far); g.fillStyle = '#cfae74'; g.fillRect(0, far + 1, w, 3); g.fillStyle = '#b8975e'; g.fillRect(0, far, w, 1); g.fillRect(0, near, w, 1); g.fillStyle = '#4f9436'; g.fillRect(0, far - 1, w, 1); g.fillRect(0, near + 1, w, 1);
    // Pebbles and scuffs, so that the road can be seen going by.
    const first = Math.floor(-this.ox / 7) - 1; for (let i = first; i < first + w / 7 + 3; i++) { const v = ROAD.far + 4 + noise2(i, 3, 9) * (ROAD.near - ROAD.far - 6), n = noise2(i, 5, 9); g.fillStyle = n < 0.4 ? '#c19f68' : n < 0.8 ? '#ecd6a4' : '#a98a58'; g.fillRect(Math.round(i * 7 + noise2(i, 4, 9) * 6) + this.ox, Math.round(v) + this.oy, n < 0.5 ? 5 : 2, 1); }
  }
  private row(s: Scene, name: Tile, y: number, depth: number, gap = 0, shift = 0): void {
    const t = this.tiles.get(name); if (!t) return; const every = gap || t.width, slid = depth === 1 ? -this.ox : Math.round(s.cam.x * depth);
    for (let x = -mod(slid - shift, every); x < this.w; x += every) this.g.drawImage(t, x, y);
  }

  /** What the wheels leave: two lines each, dark where Pip's horses dug in, and a groove once Bram has one wheel. */
  private ruts(s: Scene): void {
    const { g } = this, dot = (x: number, v: number, wide: number, tint: string): void => { const X = Math.round(x) + this.ox; if (X < -8 || X > this.w) return; g.fillStyle = tint; g.fillRect(X, Math.round(v) + this.oy, wide, 1); };
    for (let a = Math.max(AT.windUp, s.a - 4); a < Math.min(s.a, AT.hit); a += 0.012) { const { bram, pip } = MEMO.at(a); if (bram) for (const n of [-13, 13]) dot(bram.x, bram.v + n * 0.566, 3, 'rgba(112,78,42,.34)'); for (const n of [-11, 11]) dot(pip.x, pip.v + n * 0.566, 2, pip.skid ? 'rgba(80,52,28,.6)' : 'rgba(112,78,42,.24)'); if (pip.skid) for (const n of [-10, 10]) for (const f of [44, 72]) dot(pip.x + f, pip.v + n * 0.566, 2, 'rgba(80,52,28,.5)'); }
    if (s.over) for (let x = X0; x < Math.min(s.over.x, WRECK_X); x += 3) dot(x, VERGE + 9 + noise2(Math.round(x), 1, 3) * 2, 3, 'rgba(80,52,28,.6)');
  }

  // ── The chariots ─────────────────────────────────────────────────────────
  private horse(l: HorseLook, state: State, frame: number, stride: number): HTMLCanvasElement { return this.frames.get(`h${l.house}${l.coat}${state}${frame}.${stride}`, () => pullingFrame(l, 'side', state, frame, stride)); }
  private pair(who: Who, x: number, v: number, yaw: number, run: number, skid: boolean, a: number, add: (v: number, draw: () => void) => void): void {
    const { horses, offset } = RIGS[who], size = horseSize(horseView(-Math.PI / 4).view);
    horses.forEach((l, n) => {
      const [dx, dv] = beside(yaw, 50, n ? 10 : -10), gone = Math.max(0, run) + offset + n * 27, k = Math.floor(gone / STRIDE), bob = skid ? Math.round(Math.sin(a * 60 + n * 2)) : 0;
      add(v + dv - 0.5, () => this.shadow(x + dx, v + dv, 26));
      add(v + dv, () => this.put(skid ? this.horse(l, 'slash', 2, 0) : this.horse(l, 'lanceCharge', 2 + mod(k, 8), Math.floor((gone - k * STRIDE) / FINE) * FINE), x + dx, v + dv, bob, size));
    });
  }
  private chariot(who: Who, c: Chariot, a: number, add: (v: number, draw: () => void) => void): void {
    const { look } = RIGS[who], q = facing(-((45 + c.yaw) * Math.PI) / 180), spin = mod(Math.floor(c.run / 5), SPINS), j = c.skid ? 0 : Math.sin(c.run / 9) * 0.9, { house } = look, kind = look.cart.kind;
    this.pair(who, c.x, c.v, c.yaw, c.run, c.skid, a, add);
    add(c.v - 9, () => { this.shadow(c.x, c.v, 24); if (who === 'bram' && c.driver.act === 'crack') this.streaks(c, a); });
    add(c.v, () => {
      const art = (part: 'back' | 'front'): HTMLCanvasElement => this.frames.get(`c${who}${q}${part}`, () => cartArt(look, q)[part]);
      this.put(this.frames.get(`w${who}${q}0${spin}`, () => wheelArt(look, q, 0, spin)), c.x, c.v, 0, CART_SIZE); this.put(art('back'), c.x, c.v, j, CART_SIZE);
      const [dx, dv] = beside(c.yaw, -1, 0); this.put(this.frames.get(`p${who}${c.driver.act}${c.driver.frame}`, () => crewFrame(KNIGHTS[who], house, { ...c.driver, holds: null })), c.x + dx, c.v + dv, 7 + j, CREW_SIZE);
      this.put(art('front'), c.x, c.v, j, CART_SIZE); this.put(this.frames.get(`w${who}${q}1${spin}`, () => wheelArt(look, q, 1, spin)), c.x, c.v, 0, CART_SIZE);
    });
    if (c.driver.act === 'cheer') return;
    // The reins: tight when somebody is standing on them, and slack when they are being cracked.
    add(c.v + 1, () => {
      const g = this.g, back = c.driver.act === 'haul', sag = back ? 0 : c.driver.act === 'crack' ? 9 : 5; g.strokeStyle = '#3a2219'; g.lineWidth = 1;
      for (const n of [-10, 10]) { const [hx, hv] = beside(c.yaw, back ? 7 : 14, n * 0.3), [zx, zv] = beside(c.yaw, 67, n), y0 = c.v + hv - railOf(kind) - (back ? 12 : 9), y1 = c.v + zv - 38, X = (x: number): number => Math.round(c.x + x) + this.ox + 0.5, Y = (y: number): number => Math.round(y) + this.oy + 0.5; g.beginPath(); g.moveTo(X(hx), Y(y0)); g.quadraticCurveTo(X((hx + zx) / 2), Y((y0 + y1) / 2 + sag), X(zx), Y(y1)); g.stroke(); }
    });
  }
  private streaks(c: Chariot, a: number): void { const { g } = this, k = Math.floor(a / 0.06); for (let i = 0; i < 6; i++) { const y = Math.round(c.v - 10 - mod(i * 3 + k, 7) * 8) + this.oy, long = 16 + mod(i * 5 + k * 3, 4) * 8, x = Math.round(c.x - 30 - mod(i * 7 + k * 5, 9)) + this.ox; g.fillStyle = i % 2 ? '#d2e8f8' : '#f2fbff'; g.fillRect(x - long, y, long, 1); } }

  /** Bram's horses, off. What is left of the pole goes with them. */
  private loose(t: NonNullable<Scene['team']>, a: number, add: (v: number, draw: () => void) => void): void {
    this.pair('bram', t.x, t.v, 0, t.run, false, a, add);
    add(t.v, () => { const { g } = this, X = (x: number): number => Math.round(t.x + x) + this.ox, Y = (z: number): number => Math.round(t.v - z) + this.oy, flap = Math.sin(a * 22) * 5; for (const [dy, tint] of [[0, css(WOOD_COLOURS[1]!)], [1, css(WOOD_COLOURS[0]!)], [2, '#3a2219']] as const) { g.strokeStyle = tint; g.lineWidth = 1; g.beginPath(); g.moveTo(X(48), Y(19) + dy); g.lineTo(X(8), Y(3 + Math.abs(flap) * 0.6) + dy); g.stroke(); } g.strokeStyle = '#3a2219'; for (const n of [-1, 1]) { g.beginPath(); g.moveTo(X(62), Y(36 + n * 2)); g.quadraticCurveTo(X(30), Y(40 + flap * n), X(4), Y(26 - flap * n * 2)); g.stroke(); } });
  }

  private cart(o: NonNullable<Scene['over']>, add: (v: number, draw: () => void) => void): void {
    const { look } = RIGS.bram; add(o.v - 9, () => this.shadow(o.x, o.v, 30 - o.z * 0.3));
    add(o.v, () => { if (o.wreck) { this.put(this.frames.get('wreck', () => wreckArt(look, 0)), o.x, o.v - 6, 0, WRECK_SIZE); return; } const step = Math.round((o.turn / 360) * OVER_STEPS) % OVER_STEPS; this.put(this.frames.get(`o${step}`, () => cartOver(look, 28, step)), o.x, o.v, 17 + o.z, OVER_SIZE); });
  }
  private wheel(k: NonNullable<Scene['wheel']>): void {
    this.shadow(k.x, k.v + 1, Math.max(6, 13 - Math.max(0, k.z - 12) * 0.12), 0.32); const spoke = spokeOf(k.turn), flat = Math.round(k.flat * 6) / 6, lean = Math.round(k.lean / 4) * 4;
    this.put(this.frames.get(`t${spoke}.${flat}.${lean}`, () => thrownWheel(spoke, flat, lean)), k.x, k.v, k.z, THROWN_SIZE);
  }

  // ── Bram, and where Bram ends up ──────────────────────────────────────────
  private hay(s: Scene, add: (v: number, draw: () => void) => void): void {
    const { burst, shake } = s.hay, half = (part: 'whole' | 'back' | 'front'): void => this.put(this.frames.get(`y${part}`, () => hayArt(part)), HAY.x + (part === 'front' ? shake : -shake), HAY.v, 0, HAY_SIZE), r = s.rider, bram = KNIGHTS.bram, { house } = RIGS.bram.look;
    add(HAY.v - 2, () => { this.shadow(HAY.x, HAY.v + 1, 46); half(burst ? 'back' : 'whole'); });
    // Nothing of Bram's comes out of the bottom of it.
    const inside = (draw: () => void): void => { const { g } = this; g.save(); g.beginPath(); g.rect(0, 0, this.w, HAY.v + this.oy - 4); g.clip(); draw(); g.restore(); };
    if (r?.how === 'stuck') add(HAY.v - 1, () => inside(() => this.put(this.frames.get(`s${r.step}`, () => stuckFrame(bram, house, r.step)), r.x + shake, r.v, r.z, TUMBLE_SIZE)));
    if (r?.how === 'up') add(HAY.v - 1, () => inside(() => this.put(this.frames.get(`u${r.step}`, () => dazedFrame(bram, house, r.step)), r.x, r.v, r.z, { x: TUMBLE_SIZE.x, y: 112 })));
    if (burst) add(HAY.v, () => half('front'));
    // In the air they are nearer than the horses and the cart, whatever the ground says.
    if (r?.how === 'flying') { add(r.v - 1, () => this.shadow(r.x, r.v + 2, 15, 0.2)); add(ROAD.near + 20, () => this.put(this.frames.get(`f${r.step}`, () => cartwheelFrame(bram, house, r.step)), r.x, r.v, r.z, TUMBLE_SIZE)); }
  }
  private alarm(c: Chariot, who: Who): void {
    const { g } = this, x = Math.round(c.x) + this.ox + (who === 'bram' ? 2 : 1), top = Math.max(13, Math.round(c.v - (who === 'bram' ? 80 : 72) + 6 * (1 - c.alarm)) + this.oy);
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]] as const) this.glyph(g, x + dx, top + dy, '#201828'); this.glyph(g, x, top, who === 'bram' ? '#ff5a3c' : '#ffd84a');
  }
  private glyph(g: Ctx, x: number, y: number, tint: string): void { g.fillStyle = tint; MARK.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === 'w') g.fillRect(x + (i - 2) * 2, y + j * 2 - 9, 2, 2); }); }

  // ── Dust, splinters and straw ────────────────────────────────────────────
  private puff(x: number, v: number, z: number, r: number, solid: number): void { const { g } = this, X = Math.round(x) + this.ox, Y = Math.round(v - z) + this.oy; g.globalAlpha = Math.max(0, Math.min(1, solid)); for (const [k, tint] of [[1, '#d3bd98'], [0.62, '#f1e4c6']] as const) { const rr = r * k, lift = Math.round((1 - k) * r * 0.5); g.fillStyle = tint; for (let i = -Math.floor(rr); i <= rr; i++) { const half = Math.round(Math.sqrt(Math.max(0, rr * rr - i * i))); if (half) g.fillRect(X - half - lift, Y + i - lift, half * 2, 1); } } g.globalAlpha = 1; }
  private dust(s: Scene, add: (v: number, draw: () => void) => void): void {
    // One puff every so often from each cart and team, each with its own birthday.
    const every = 0.055, life = 0.5, last = Math.floor(s.a / every);
    for (let k = last; k >= 0 && s.a - k * every < life; k--) {
      const born = k * every, age = (s.a - born) / life, then = MEMO.at(born), r = 2 + 6 * age, n = (i: number): number => noise2(k, i, 51);
      for (const c of [then.pip, then.bram]) if (c) { const hard = c.skid ? 1.7 : 1, [dx, dv] = beside(c.yaw, c.skid ? 74 - n(1) * 40 : -16, (n(2) - 0.5) * 26); add(c.v + dv + (c.skid ? 8 : -2), () => this.puff(c.x + dx + age * (c.skid ? 26 : -10), c.v + dv, 2 + 9 * age, r * hard, 0.75 * (1 - age))); }
      if (then.team) { const t = then.team; add(t.v - 8, () => this.puff(t.x + 26 + n(1) * 20, t.v + (n(2) - 0.5) * 12, 2 + 8 * age, r, 0.7 * (1 - age))); }
      if (then.over && !then.over.wreck && then.over.z < 9) { const o = then.over; add(o.v + 6, () => this.puff(o.x + (n(1) - 0.3) * 44, o.v + 4, 3 + 12 * age, r * 1.7, 0.85 * (1 - age))); }
    }
    for (const [i, at] of BOUNCES.entries()) this.cloud(at, () => { const w = MEMO.at(at).wheel!; return [w.x, w.v]; }, [6, 4, 2, 0][i]!, 10 - i * 2.5, s.a, i, add);
    this.cloud(AT.wheelFlat - 0.05, () => { const w = MEMO.at(AT.wheelFlat).wheel!; return [w.x, w.v]; }, 6, 9, s.a, 9, add);
    this.cloud(AT.hit, () => [STONE.x, STONE.v + 1], 11, 24, s.a, 11, add); this.cloud(AT.hit + 0.54, () => [X0 + 62, VERGE + 6], 12, 30, s.a, 12, add); this.cloud(AT.hit + 0.84, () => [WRECK_X, VERGE + 6], 12, 34, s.a, 13, add);
  }
  /** A ring of dust from one bang. */
  private cloud(at: number, where: () => [x: number, v: number], many: number, wide: number, a: number, seed: number, add: (v: number, draw: () => void) => void): void {
    const p = (a - at) / 0.62; if (p < 0 || p >= 1 || !many) return; const [x, v] = where(), out = 1 - (1 - p) ** 2;
    for (let i = 0; i < many; i++) { const ang = (i / many) * Math.PI * 2, r = (2.5 + 5 * noise2(i, seed, 61)) * (0.7 + 0.8 * out); add(v + 1 + Math.sin(ang), () => this.puff(x + Math.cos(ang) * wide * out, v + Math.sin(ang) * wide * 0.3 * out, 2 + 10 * p * noise2(i, seed, 62), r, 0.85 * (1 - p))); }
  }
  /** Splinters from the wheel's hub, and straw. Each one goes up, comes down, and stays where it fell. */
  private bits(s: Scene, add: (v: number, draw: () => void) => void): void {
    const wood = [...WOOD_COLOURS, livery('dragon').cloth[2]], spray = (at: number, x: number, v: number, z: number, many: number, seed: number, go: readonly [x: number, up: number], g: number, tints: readonly number[], long: number, stays: boolean): void => {
      const d = s.a - at; if (d < 0) return;
      for (let i = 0; i < many; i++) {
        const n = (k: number): number => noise2(i, k, seed), up = go[1] * (0.35 + 0.65 * n(1)), vx = go[0] * (n(2) - 0.36) * 2, falls = (up + Math.sqrt(up * up + 2 * g * z)) / g, t = Math.min(d, falls), down = d >= falls; if (down && !stays && d - falls > 0.7) continue;
        const px = x + vx * t, pv = v + (n(3) - 0.35) * 26 * Math.min(1, t / falls), pz = Math.max(0, z + up * t - (g * t * t) / 2), turned = !down && Math.floor(t * 14 + i) % 2 === 0, l = Math.max(2, Math.round(long * (0.5 + n(4)))), tint = css(tints[i % tints.length]!), thick = i % 3 ? 1 : 2;
        add(down ? pv - 3 : pv + 12, () => { this.g.fillStyle = tint; const X = Math.round(px) + this.ox, Y = Math.round(pv - pz) + this.oy; this.g.fillRect(X, Y, turned ? thick : l, turned ? l : thick); });
      }
    };
    spray(AT.hit, STONE.x - 4, STONE.v, 12, 34, 81, [120, 190], 460, wood, 5, true); spray(AT.hit + 0.54, X0 + 66, VERGE + 4, 6, 22, 82, [90, 130], 460, wood, 6, true);
    spray(AT.land, HAY.x, HAY.v + 3, 28, 130, 83, [80, 150], 230, STRAW_COLOURS, 5, true); spray(AT.pops, HAY.x, HAY.v + 3, 34, 40, 84, [60, 105], 230, STRAW_COLOURS, 4, true);
  }

}

/** The trails ask where everything was a moment ago, many times over, so remember the answers. All of them come from the time alone. */
const MEMO = (() => { const kept = new Map<number, Scene>(); return { at(a: number): Scene { const k = Math.round(a * 1e4); let s = kept.get(k); if (!s) { if (kept.size > 4000) kept.clear(); kept.set(k, s = sceneAt(filmAt(a))); } return s; } }; })();
