// src/knights/chariots/race.ts — a chariot race from the flag to the finish. It runs itself: everything you decide, you decide before it.
//
// It is plain data and every beat returns a new race, so a screen can play it a beat at a time and a reload is the same race run again.
// Each beat has its own dice, made from the seed and the beat's number, and always throws the same number of them. A different build
// changes what the dice mean, never which dice come next.
//
// Whenever a choice decides something, the moment says which choice, and whose. Where that isn't obvious it is worked out by asking
// what the same dice would have done without it.
import { branch } from '../people/roll';
import { CHARIOT_TUNING as T } from './tuning';
import { GRID, TURNS, type Beat, type Cart, type Cause, type Cow, type Credit, type Entrant, type Ground, type Lane, type Line, type Moment, type Race } from './types';
import { arm, atLeast, drive, mass, pace, wallChance, worksOf, type Works } from './works';

export interface RaceSetup { seed: number; entrants: readonly Entrant[]; ground?: Ground; /** Nothing wanders about in a final. */ final?: boolean }

export function startRace({ seed, entrants, ground = 'firm', final = false }: RaceSetup): Race {
  if (!Number.isInteger(seed)) throw new Error('A race needs a whole-number seed');
  if (!entrants.length || entrants.length > GRID) throw new Error(`Between one and ${GRID} chariots race at once`);
  if (new Set(entrants.map((e) => e.id)).size < entrants.length) throw new Error('Nobody can race against themselves');
  const riders = entrants.flatMap((e) => [e.driver.id, e.behind.id]);
  if (new Set(riders).size < riders.length) throw new Error('Nobody can be on board twice');
  const at = branch(seed, 'grid'), odd = branch(seed, 'cow'), loose = odd.next() < T.cow, turn = odd.next() < 0.5 ? 2 : 3, lane: Lane = odd.next() < 0.5 ? 'in' : 'wide';
  const grid = entrants.map((who): Cart => {
    const { hull } = worksOf(who.build, ground), tired = who.build.horses.filter((h) => h.tired).length * T.tired;
    return { who, pos: at.next() * T.grid, horse: who.worn?.horse ?? 100 - tired, hull: Math.min(hull, who.worn?.hull ?? hull), full: hull, hurt: 0, alone: false, nets: 1, out: null };
  });
  const race: Race = { seed: seed >>> 0, ground, final, grid, carts: grid, beats: [], wrecks: [{}, {}], cow: !final && loose ? { turn, lane } : null, places: null };
  return done(grid, 0) ? { ...race, places: placesOf(grid) } : race;
}

/** The turn that comes next, from 0. */
const turnOf = (r: Race): number => Math.floor(r.beats.length / 2);
const running = (c: Cart): boolean => c.out === null;
const done = (carts: readonly Cart[], beats: number): boolean => beats >= TURNS * 2 || carts.filter(running).length <= 1;
/** Still racing first, then whoever lasted longest, then whoever got furthest. */
const placesOf = (carts: readonly Cart[]): number[] => carts.map((_, i) => i).sort((a, b) => { const x = carts[a]!, y = carts[b]!; return (y.out ?? 99) - (x.out ?? 99) || y.pos - x.pos || a - b; });

const blockedBy = (r: Race, lane: Lane): 'wreckage' | 'cow' | null => {
  const turn = turnOf(r);
  return r.cow && r.cow.turn === turn && r.cow.lane === lane ? 'cow' : r.wrecks[turn % 2]![lane] ? 'wreckage' : null;
};
/** Whoever is close enough to touch: the nearest one in front, or else the nearest behind. */
function near(i: number, carts: readonly Cart[]): number {
  const me = carts[i]!; let best = -1, gap = Infinity, ahead = false;
  carts.forEach((o, j) => {
    if (j === i || !running(o)) return;
    const far = Math.abs(o.pos - me.pos), front = o.pos >= me.pos;
    if (far <= T.arms.reach && (front && !ahead || front === ahead && far < gap)) { best = j; gap = far; ahead = front; }
  });
  return best;
}
/** Relative odds of each line at the coming turn. */
export function lineOdds(r: Race, i: number): Record<Line, number> {
  const c = r.carts[i]!, turn = turnOf(r), S = T.sense, { orders } = c.who.build, w = { ...T.orders[orders === 'save' && turn >= TURNS / 2 ? 'late' : orders] } as Record<Line, number>;
  if (c.horse < S.spent) { w.in *= S.spentIn; w.wide = w.wide * S.spentWide + S.wider; }
  if (c.horse > S.fresh) w.wide *= S.freshWide;
  if (turn === TURNS - 1) w.wide *= S.last;
  if (c.hull <= S.frail) w.in *= S.frailIn;
  if (blockedBy(r, 'in')) w.in *= S.wreckIn;
  if (blockedBy(r, 'wide')) w.wide *= S.wreckWide;
  if (near(i, r.carts) < 0) w.ram = 0;
  return w;
}

const credit = (cause: Cause, of: number, good: boolean): Credit => ({ cause, of, good });
/** A beat while it is being worked out. */
class Working {
  readonly moments: Moment[] = [];
  private readonly broken = new Set<number>();
  constructor(readonly carts: Cart[]) {}
  say(who: number, what: Moment['what'], credits: readonly (Credit | null)[] = [], more: Pick<Moment, 'on' | 'hurt'> = {}): void { this.moments.push({ who, what, ...more, credits: credits.filter((c) => !!c) }); }
  harm(i: number, by: number): number { const c = this.carts[i]!, took = Math.min(c.hull, Math.max(0, by)); c.hull -= took; if (c.hull <= 0) this.broken.add(i); return took; }
  /** Whatever has nothing left falls to bits. Returns who. */
  breakUp(beat: number): number[] {
    const gone = [...this.broken].filter((i) => running(this.carts[i]!));
    for (const i of gone) {
      const c = this.carts[i]!, light = c.who.build.cart.kind === 'light'; c.out = beat;
      // The last thing to take a piece out of it, and who that was.
      const last = [...this.moments].reverse().find((m) => m.hurt !== undefined && (m.on === i ? m.what === 'rammed' || m.what === 'chopped' : m.who === i));
      const by = last && (last.on === i ? last.who : last.what === 'spiked' ? last.on : undefined);
      this.say(i, 'wrecked', [credit(light || beat % 2 ? 'cart' : 'orders', i, false)], by === undefined ? {} : { on: by });
    }
    return gone;
  }
}

/** Down the straight: the horses run, and then whoever stands behind uses what they were given. */
function straight(r: Race, works: readonly Works[]): Beat {
  const number = r.beats.length + 1, rng = branch(r.seed, `beat ${number}`), A = T.arms;
  const dice = r.carts.map(() => ({ run: rng.next(), first: rng.next(), tries: rng.next(), hit: rng.next(), hurl: rng.next() }));
  const now = new Working(r.carts.map((c) => ({ ...c }))), { carts } = now, before = rankOf(carts);
  const legs = (c: Cart): number => (c.horse - 60) * T.pace.horse;
  carts.forEach((c, i) => { if (running(c)) c.pos += (pace(c, works[i]!) - T.even) * T.pace.lead + legs(c) + (dice[i]!.run - 0.5) * 2 * T.pace.luck; });
  const after = rankOf(carts);
  if (number > 1) carts.forEach((c, i) => {
    if (!running(c) || after[i] === before[i]) return;
    const good = after[i]! < before[i]!, cause = paceCause(c, r.ground, good);
    now.say(i, good ? 'up' : 'down', [cause ? credit(cause, i, good) : null]);
  });
  const turnToSwing = carts.map((_, i) => i).sort((a, b) => dice[a]!.first - dice[b]!.first);
  for (const i of turnToSwing) {
    const c = carts[i]!, w = works[i]!, d = dice[i]!, kind = c.who.build.weapon?.kind;
    if (!running(c) || c.alone || c.hull <= 0 || !kind || kind === 'shield') continue;
    const j = near(i, carts); if (j < 0) continue;
    const o = carts[j]!, theirs = works[j]!, skill = arm(c) - T.even, mine = credit('weapon', i, true);
    if (kind === 'net') {
      // Nobody throws their only net at somebody behind them until it's nearly over.
      if (!c.nets || (o.pos < c.pos && number < TURNS + 1) || d.tries >= A.throws) continue;
      c.nets--;
      if (d.hit < w.hit + skill * A.throwSkill) { o.pos -= w.tangle; now.say(i, 'netted', [mine], { on: j }); } else now.say(i, 'blocked', [credit('weapon', i, false)], { on: j });
      continue;
    }
    if (d.tries >= (c.who.build.orders === 'hunt' ? A.hunts : A.tries)) continue;
    const manned = !o.alone, lands = w.hit + skill * A.skill - (manned ? (o.who.behind.stats.defense - T.even) * A.defense : 0), guard = manned ? theirs.guard : 1;
    if (kind === 'axe') {
      if (d.hit < lands * (1 - (1 - guard) * A.axeGuard)) { const hurt = now.harm(j, w.bite); now.say(i, 'chopped', [mine], { on: j, hurt }); }
      else now.say(i, 'blocked', [d.hit < lands ? credit('weapon', j, true) : null], { on: j });
    } else if (d.hit < lands * guard * theirs.high) {
      o.hurt++; o.pos -= A.knock;
      if (manned && (o.hurt >= 2 || d.hurl < A.hurl)) { o.alone = true; o.hurt = 0; now.say(i, 'thrown', [mine], { on: j }); } else now.say(i, 'struck', [mine], { on: j });
    } else now.say(i, 'blocked', [d.hit < lands ? credit(d.hit >= lands * guard ? 'weapon' : 'part', j, true) : null], { on: j });
  }
  now.breakUp(number);
  return { number, kind: 'straight', lines: carts.map(() => null), moments: now.moments, carts };
}
const rankOf = (carts: readonly Cart[]): number[] => carts.map((c) => carts.filter((o) => running(o) && o.pos > c.pos).length);

/** What about a chariot most explains it being quick or slow just now, or null if it was luck. */
function paceCause(c: Cart, ground: Ground, good: boolean): Cause | null {
  const { cart, horses } = c.who.build, share = (h: (typeof horses)[number]): number => ((T.horse[h.kind].pace ?? 0) + (h.step ?? 0) * (T.better.horse[h.kind].pace ?? 0)) * T.pace.lead / 2;
  const land = horses.reduce((n, h) => n + (T.ground[ground].horse[h.kind]?.pace ?? 0) * T.pace.lead / 2, 0);
  const parts: [Cause, number][] = [
    ['driver', (drive(c) - T.even) * T.pace.driver * T.pace.lead], ['cart', ((T.cart[cart.kind].pace ?? 0) + (cart.step ?? 0) * (T.better.cart[cart.kind].pace ?? 0)) * T.pace.lead],
    ['horses', horses.reduce((n, h) => n + share(h), 0) + (c.horse - 60) * T.pace.horse], ['ground', land],
  ];
  const [cause, by] = parts.reduce((a, b) => ((good ? b[1] > a[1] : b[1] < a[1]) ? b : a));
  return (good ? by : -by) > 0.04 ? cause : null;
}

/** Round the end: everybody cuts inside, goes wide or rams somebody, all at once. */
function turn(r: Race, works: readonly Works[]): Beat {
  const number = r.beats.length + 1, rng = branch(r.seed, `beat ${number}`), I = T.inside, M = T.ram;
  const dice = r.carts.map(() => ({ line: rng.next(), cut: rng.next(), clip: rng.next(), wide: rng.next(), dodge: rng.next(), shove: rng.next() }));
  const now = new Working(r.carts.map((c) => ({ ...c }))), { carts } = now, was = r.carts, moved = carts.map(() => 0);
  const lines = was.map((c, i): Line | null => {
    if (!running(c)) return null;
    const odds = lineOdds(r, i); let at = dice[i]!.line * (odds.in + odds.wide + odds.ram);
    for (const line of ['in', 'wide', 'ram'] as const) if ((at -= odds[line]) < 0) return line;
    return 'in';
  });
  const weight = was.map((c, i) => mass(c, works[i]!)), claim = (i: number): number => drive(was[i]!) + works[i]!.bend + weight[i]!;
  const inside = lines.flatMap((l, i) => (l === 'in' ? [i] : [])).sort((a, b) => claim(b) + dice[b]!.cut * I.luck - claim(a) - dice[a]!.cut * I.luck), first = inside[0];
  const litter = { in: blockedBy(r, 'in'), wide: blockedBy(r, 'wide') };
  const tire = (i: number, by: number): void => { carts[i]!.horse = Math.max(0, carts[i]!.horse - by * works[i]!.drain); };

  was.forEach((c, i) => {
    const line = lines[i], w = works[i]!, d = dice[i]!, { build } = c.who;
    if (line === 'in') {
      moved[i]! += I.gain; tire(i, I.tires);
      const raw = wallChance(c, w, r.ground, !!litter.in), p = atLeast(raw) * w.clip;
      if (d.clip < p) {
        moved[i]! -= I.costs;
        // Whichever of these it would have been all right without.
        const spared = (without: number): boolean => d.clip >= atLeast(raw - without) * w.clip, sore = drive(c) - T.even;
        const why: Cause = w.bend < 0 && spared(-w.bend * I.bend) ? 'cart' : c.horse < 50 && spared((100 - c.horse) * I.tired) ? 'horses' : sore < 0 && spared(-sore * I.driver) ? 'driver' : spared(T.ground[r.ground].clip) ? 'ground' : 'orders';
        const hurt = now.harm(i, I.hurt * w.wall); now.say(i, litter.in ?? 'clipped', [credit(why, i, false)], { hurt });
      } else if (i !== first) {
        moved[i]! -= I.squeezed; const f = first!, held = weight[f]! - weight[i]!, bent = works[f]!.bend - works[i]!.bend, drove = drive(was[f]!) - drive(c), most = Math.max(held, bent, drove);
        const why: Cause = most <= 0 ? 'orders' : most === drove ? 'driver' : 'cart';
        now.say(i, 'squeezed', [credit(why, f, true), credit(why, i, false)], { on: f });
        if (works[f]!.hubs) { const hurt = now.harm(i, works[f]!.hubs * M.squeezeHubs); now.say(i, 'spiked', [credit('part', f, true)], { on: f, hurt }); }
      } else {
        const saved = d.clip < atLeast(raw), better = drive(c) - T.even;
        const why: Cause = saved ? 'part' : better > 0 && d.clip < atLeast(raw + better * I.driver) * w.clip ? 'driver' : w.bend > 0 && d.clip < atLeast(raw + w.bend * I.bend) * w.clip ? 'cart' : 'orders';
        now.say(i, 'clean', [credit(why, i, true)]);
      }
    } else if (line === 'wide') {
      moved[i]! -= T.wide.costs; const c2 = carts[i]!; c2.horse = Math.min(100, c2.horse + T.wide.rests);
      if (litter.wide && d.wide < T.wide.blocked) { const hurt = now.harm(i, I.hurt * w.wall); now.say(i, litter.wide, [credit('orders', i, false)], { hurt }); } else now.say(i, 'rested', [credit('orders', i, true)]);
    } else if (line === 'ram') {
      tire(i, M.tires); const j = near(i, was), o = was[j]!, theirs = works[j]!, manned = !o.alone, their = lines[j];
      if (their === 'wide' && d.dodge < (o.who.build.part?.kind === 'axle' ? M.dodgeWide : M.dodge)) { moved[i]! -= M.miss; now.say(i, 'missed', [credit('orders', i, false)], { on: j }); return; }
      const push = weight[i]! - weight[j]!, nose = build.part?.kind === 'ram' ? M.nose : 0, side = their === 'in' ? M.inside : M.other, wins = (by: number): boolean => d.shove < 1 / (1 + Math.exp(-by / M.luck));
      if (wins(push + side + nose + theirs.catch)) {
        const hurt = now.harm(j, Math.max(1, M.hurt + push * M.weight + w.ram) * (manned ? 1 - theirs.brace : 1));
        moved[j]! -= M.shoves; moved[i]! += M.gains;
        const heavy = w.mass > 20, light = theirs.mass < 6;
        now.say(i, 'rammed', [credit(w.ram ? 'part' : heavy ? 'cart' : 'orders', i, true), credit(theirs.catch && !wins(push + side + nose) ? 'part' : light ? 'cart' : 'orders', j, false)], { on: j, hurt });
        if (w.hubs) { const h = now.harm(j, w.hubs * M.ramHubs); now.say(j, 'spiked', [credit('part', i, true)], { on: i, hurt: h }); }
      } else {
        moved[i]! -= M.bounce; const lighter = w.mass < theirs.mass;
        now.say(i, 'bounced', [credit(lighter ? 'cart' : 'orders', i, false), theirs.mass > 20 ? credit('cart', j, true) : null], { on: j });
      }
      if (theirs.hubs) { const hurt = now.harm(i, theirs.hubs); now.say(i, 'spiked', [credit('part', j, true), credit('orders', i, false)], { on: j, hurt }); }
    }
  });
  carts.forEach((c, i) => { if (running(c)) c.pos += moved[i]!; });
  now.breakUp(number);
  return { number, kind: 'turn', lines, moments: now.moments, carts };
}

/** Run one beat. Throws if the race is over. */
export function raceBeat(r: Race): Race {
  if (r.places) throw new Error('This race is over');
  const works = r.carts.map((c) => worksOf(c.who.build, r.ground)), beat = r.beats.length % 2 ? turn(r, works) : straight(r, works), wrecks = [{ ...r.wrecks[0] }, { ...r.wrecks[1] }] as [Partial<Record<Lane, true>>, Partial<Record<Lane, true>>];
  if (beat.kind === 'turn') beat.carts.forEach((c, i) => { if (c.out === beat.number) wrecks[turnOf(r) % 2]![beat.lines[i] === 'in' ? 'in' : 'wide'] = true; });
  return { ...r, carts: beat.carts, beats: [...r.beats, beat], wrecks, places: done(beat.carts, beat.number) ? placesOf(beat.carts) : null };
}
export function runRace(setup: RaceSetup): Race { let r = startRace(setup); while (!r.places) r = raceBeat(r); return r; }

/** Everything one crew's own choices did, for them or to them, in order. */
export const creditsOf = (r: Race, i: number): (Credit & { beat: number; moment: Moment })[] =>
  r.beats.flatMap((b) => b.moments.flatMap((moment) => moment.credits.flatMap((c) => (c.of === i ? [{ ...c, beat: b.number, moment }] : []))));
export type { Cow };
