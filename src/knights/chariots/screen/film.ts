// src/knights/chariots/screen/film.ts — a finished race as something to watch: where every cart is at every moment, and what is seen when.
//
// Worked out in full before it plays, with no canvas and no clock, so that it can be tested and so that the sound and the picture agree.
// Times are milliseconds of motion. A held hit and a slow crash are added by whoever plays it: see `holdOf` and `slowOf`.
import { creditedTo, callOf, homeCall, type Cast, type Credited } from '../telling';
import type { Beat, Cart, Moment, Race } from '../types';
import { HALF, LAP, LINE, RADIUS } from './oval';

/** How long everybody waits on the line before the flag. */
export const LINED_UP = 900;
/** The path is kept as one place for every so many milliseconds. */
export const TICK = 40;
/** Pixels along the track for one length in the rules, and the least and most there is between two carts that are next to each other. */
const LENGTH = 46, NEAREST = 72, FURTHEST = 122;
/** Pixels a millisecond: a cart never goes slower or faster than this while it's racing. */
export const SLOWEST = 0.05, FASTEST = 0.36;
const CRUISE = 0.2;
/** How long before the line somebody shouts who is in front. */
const HOME_CALL = 1200;
/** Home lanes for whoever is first, second, third and last down a straight. */
const HOME = [-28, 34, -28, 34] as const;

export interface Seen {
  at: number;
  beat: number;
  /** Null for what isn't in the race's own record: the flag, a cow, the last corner, the run home, the line. */
  moment: Moment | null;
  kind: 'flag' | 'cow' | 'corner' | 'home' | 'line' | Moment['what'];
  /** What the caller says. */
  say: string | null;
  /** What it was to whoever is watching their own cart. */
  credit: Credited | null;
}
/** Somebody using what they hold. `on` is null for a net that catches nobody. */
export interface Swing { who: number; at: number; kind: 'pole' | 'axe' | 'net'; on: number | null; lands: boolean }
export interface Stretch { number: number; from: number; to: number; lap: number }
export interface Film {
  race: Race;
  cast: Cast;
  /** When the picture stops moving. */
  length: number;
  stretches: readonly Stretch[];
  seen: readonly Seen[];
  swings: readonly Swing[];
  /** How far round each cart is, and its lane, every TICK. They hold still from the moment they're wrecked. */
  paths: readonly { s: Float32Array; lane: Float32Array; out: number | null }[];
  /** Where the cow stands, when it comes and when it goes. */
  cow: { s: number; lane: number; from: number; to: number; hit: number | null } | null;
  /** When the winner crosses, or it was otherwise settled. */
  finish: number;
}

/** How long a hit holds everything still. Longer for worse. */
export const holdOf = (s: Seen): number => ({ wrecked: 240, thrown: 170, rammed: 130, chopped: 90, struck: 80, clipped: 90, wreckage: 120, cow: 150, bounced: 80, netted: 60, spiked: 60 } as Partial<Record<Seen['kind'], number>>)[s.kind] ?? 0;
/** The two worst things that can happen are watched slowly, close up. How much of the motion that covers, and how fast it goes. */
export const slowOf = (s: Seen): { motion: number; rate: number } | null => (s.kind === 'wrecked' ? { motion: 560, rate: 0.42 } : s.kind === 'thrown' ? { motion: 460, rate: 0.42 } : null);
/** How long it takes to watch at ordinary speed. */
export const runtime = (f: Film): number => f.length + f.seen.reduce((n, s) => { const slow = slowOf(s); return n + holdOf(s) + (slow ? slow.motion / slow.rate - slow.motion : 0); }, 0);

type Key = readonly [at: number, value: number];
const lastOf = <T>(l: ArrayLike<T>): T => l[l.length - 1]!;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
/** Between keys, easing in and out of each. */
function ease(keys: readonly Key[], t: number): number {
  let a = keys[0]!;
  for (const k of keys) { if (t < k[0]) { const p = clamp((t - a[0]) / (k[0] - a[0] || 1), 0, 1); return a[1] + (k[1] - a[1]) * p * p * (3 - 2 * p); } a = k; }
  return a[1];
}
/** Between keys without ever going backwards or stopping at one: the pack's own way round. */
function run(keys: readonly Key[], t: number): number {
  let i = keys.findIndex((k) => t < k[0]); if (i === 0) return keys[0]![1]; if (i < 0) return lastOf(keys)[1];
  const slope = (n: number): number => { const a = keys[n]!, z = keys[n + 1]!; return (z[1] - a[1]) / (z[0] - a[0] || 1); }, last = keys.length - 2;
  const at = (n: number): number => { if (n <= 0) return 0; if (n > last) return 0; const a = slope(n - 1), z = slope(n); return a + z ? (2 * a * z) / (a + z) : 0; };
  i--; const [t0, y0] = keys[i]!, [t1, y1] = keys[i + 1]!, h = t1 - t0, p = (t - t0) / h, q = p * p, c = q * p;
  return (2 * c - 3 * q + 1) * y0 + (c - 2 * q + p) * h * at(i) + (-2 * c + 3 * q) * y1 + (c - q) * h * at(i + 1);
}

/** How far each cart is from the middle of the pack, in pixels, from how far apart the rules have them. */
function gaps(carts: readonly Cart[], was: readonly number[]): number[] {
  const up = racing(carts), g = [...was]; let at = 0;
  up.forEach((i, n) => { if (n) at -= clamp((carts[up[n - 1]!]!.pos - carts[i]!.pos) * LENGTH, NEAREST, FURTHEST); g[i] = at; });
  for (const i of up) g[i]! -= at / 2;
  return g;
}
/** Whoever is still going, first one first. */
const racing = (carts: readonly Cart[]): number[] => carts.flatMap((c, i) => (c.out === null ? [i] : [])).sort((a, b) => carts[b]!.pos - carts[a]!.pos);
/** How long each thing gets to itself, in milliseconds of motion. */
const TAKES: Partial<Record<Moment['what'], number>> = { struck: 780, thrown: 940, chopped: 820, netted: 900, blocked: 620, clipped: 480, squeezed: 380, rammed: 800, bounced: 720, missed: 420, spiked: 240 };
/** Lanes that will do, best first, when the one somebody wants has somebody in it. */
const OTHERS = [-40, 44, 6, 26, -16];

export function filmOf(race: Race, cast: Cast): Film {
  const seen: Seen[] = [], swings: Swing[] = [], stretches: Stretch[] = [];
  // Where the pack is, and each cart from it. The middle of the pack starts far enough back for the first of them to be behind the line.
  const start = race.grid.map((_, i) => 96 - i * 64 + (i % 2 ? 0 : 6)), pack: Key[] = [[0, 0], [LINED_UP, 0]], gap: Key[][] = start.map((g) => [[0, g], [LINED_UP, g]]);
  const lane: Key[][] = race.grid.map((_, i) => [[0, [-32, 36, -32, 36][i]!], [LINED_UP, [-32, 36, -32, 36][i]!]]), out: (number | null)[] = race.grid.map(() => null);
  const lying: { s: number; lane: number; at: number }[] = [];
  let was = start, clock = LINED_UP, d = 0, cow: Film['cow'] = null;
  const say = (at: number, beat: number, m: Moment): void => { seen.push({ at, beat, moment: m, kind: m.what, say: callOf(race, beat, m, cast), credit: creditedTo(race, beat, m, cast) }); };
  const plain = (at: number, beat: number, kind: 'flag' | 'cow' | 'corner' | 'home' | 'line', words: string): void => { seen.push({ at, beat, moment: null, kind, say: words, credit: null }); };
  plain(LINED_UP, 1, 'flag', 'They’re off.');

  const stretch = (b: Beat, before: readonly Cart[]): void => {
    const bend = b.kind === 'turn', half = Math.floor((b.number - 1) / 2), up = racing(before), next = gaps(b.carts, was);
    // Whoever goes in this beat is where they would have been.
    const lead = bend ? 780 : b.number === 1 ? 1500 : 760, tail = bend ? 620 : 260, natural = b.moments.reduce((t, m) => t + (TAKES[m.what] ?? 0), 0);
    const end = bend ? (half + 1) * (LAP / 2) + 43 : half * (LAP / 2) + 2 * HALF - 60, room = clamp(lead + natural + tail, (end - d) / CRUISE, bend ? 3900 : 3500), squash = Math.min(1, (room - lead - tail) / (natural || 1));
    const from = clock, to = clock + room, packAt = (t: number): number => d + (end - d) * clamp((t - from) / room, 0, 1);
    stretches.push({ number: b.number, from, to, lap: Math.floor(half / 2) + 1 });

    // ── Lanes ──
    const lanes = lane.map((l) => lastOf(l)[1]), order = racing(b.carts.map((c, i) => (up.includes(i) ? { ...c, out: null } : c))), taken: { i: number; lane: number }[] = [];
    const litter = (which: 'in' | 'wide'): boolean => lying.some((w) => Math.abs(((w.s - end) % LAP + LAP) % LAP - (LAP - 230)) < 260 && (which === 'in') === (w.lane < 0));
    const first = b.moments.find((m) => m.what === 'squeezed')?.on ?? b.lines.findIndex((l) => l === 'in');
    order.forEach((i, rank) => {
      const line = b.lines[i], wish = !bend ? HOME[rank]! : line === 'in' ? (i === first ? (litter('in') ? -14 : -40) : -10) : line === 'wide' ? (litter('wide') ? 16 : 44) : lanes[i]! * 0.4;
      const free = (l: number): boolean => taken.every((o) => Math.abs(o.lane - l) >= 30 || Math.abs(next[o.i]! - next[i]!) >= 112);
      const l = free(wish) ? wish : [...OTHERS].sort((x, y) => Math.abs(x - wish) - Math.abs(y - wish)).find(free) ?? wish;
      taken.push({ i, lane: l }); lanes[i] = l; lane[i]!.push([from, lastOf(lane[i]!)[1]], [from + lead * 0.9, l]);
    });
    for (const i of up) gap[i]!.push([from, was[i]!]);
    const settle = (t: number): number => clamp((t - from - 200) / (room - 500), 0, 1), planned = (i: number, t: number): number => { const p = settle(t); return was[i]! + (next[i]! - was[i]!) * p * p * (3 - 2 * p); };

    // ── What happens, in turn ──
    let t = from + lead; const last = new Map<number, number>(), pushed: { i: number; at: number; gap?: number; lane?: number }[] = [];
    const move = (i: number, at: number, to2: { gap?: number; lane?: number }): void => { pushed.push({ i, at, ...to2 }); }, touch = (at: number, ...who: number[]): void => { for (const i of who) last.set(i, Math.max(last.get(i) ?? 0, at)); };
    /** Bring one cart up beside another, and let it go again. Which side it came from. */
    const beside = (w: number, j: number, at: number, off: number, after: number): number => {
      const side = lanes[j]! > 4 ? -1 : 1, meet = planned(j, at);
      move(w, at - 300, { gap: (planned(w, at - 300) + meet - 8) / 2, lane: lanes[j]! + side * (off + 22) }); move(w, at, { gap: meet - 8, lane: lanes[j]! + side * off });
      move(w, at + after, { gap: planned(w, at + after), lane: lanes[w]! }); return side;
    };
    /** When a cart gets to something lying in the road. */
    const reaches = (i: number, s: number): number => { for (let q = from + 300; q < to - 250; q += TICK) if (packAt(q) + planned(i, q) + 34 >= s) return q; return to - 300; };
    if (bend && race.cow?.turn === half) {
      const s = half * (LAP / 2) + 2 * HALF + (Math.PI * RADIUS) / 2, l = race.cow.lane === 'in' ? -38 : 42;
      cow = { s, lane: l, from: from - 1500, to, hit: null };
      plain(Math.max(LINED_UP + 400, from - 700), b.number - 1, 'cow', race.cow.lane === 'in' ? 'There is a cow on the inside. Nobody knows whose.' : 'There is a cow standing out wide. Nobody knows whose.');
    }
    for (const m of b.moments) {
      const w = m.who, j = m.on ?? w, takes = (TAKES[m.what] ?? 0) * squash, weapon = b.kind === 'straight' ? before[w]!.who.build.weapon?.kind : undefined;
      switch (m.what) {
        case 'up': case 'down': say(from + lead * 0.75, b.number, m); break;
        case 'clean': say(from + Math.min(room * 0.5, 1300), b.number, m); break;
        case 'rested': say(from + Math.min(room * 0.6, 1500), b.number, m); break;
        case 'struck': case 'thrown': case 'chopped': case 'netted': case 'blocked': {
          const net = weapon === 'net', at = t + (net ? 360 : 260) * squash; t += takes;
          swings.push({ who: w, at, kind: weapon === 'axe' ? 'axe' : net ? 'net' : 'pole', on: net && m.what === 'blocked' ? null : j, lands: m.what !== 'blocked' });
          if (!net) beside(w, j, at, 27, 420);
          touch(at, w, j); say(at, b.number, m); break;
        }
        case 'clipped': { const at = t; t += takes; move(w, at - 200, { lane: lanes[w]! }); move(w, at, { lane: -50 }); move(w, at + 340, { lane: lanes[w]! }); touch(at, w); say(at, b.number, m); break; }
        case 'cow': case 'wreckage': {
          const there = m.what === 'cow' && cow ? cow : lying.map((o) => ({ s: o.s + LAP * Math.round((packAt((from + to) / 2) - o.s) / LAP), lane: o.lane })).filter((o) => (b.lines[w] === 'in') === (o.lane < 0)).sort((x, y) => Math.abs(x.s - end + 230) - Math.abs(y.s - end + 230))[0];
          const at = there ? reaches(w, there.s) : t, l = there?.lane ?? (b.lines[w] === 'in' ? -44 : 48);
          move(w, at - 260, { lane: l * 0.9 }); move(w, at, { lane: l }); move(w, at + 380, { lane: lanes[w]! });
          if (m.what === 'cow' && cow) cow.hit = at;
          touch(at, w); t = Math.max(t, at + 260); say(at, b.number, m); break;
        }
        case 'squeezed': { const at = t - 120; t += takes; move(w, at - 240, { lane: lanes[j]! + 24 }); move(w, at, { lane: lanes[j]! + 26 }); move(w, at + 320, { lane: lanes[w]! + 6 }); touch(at, w); say(at, b.number, m); break; }
        case 'rammed': case 'bounced': {
          const at = t + 160 * squash; t += takes; const side = beside(w, j, at, 21, 460), hit = m.what === 'rammed' ? j : w;
          if (hit === j) { move(j, at, { lane: lanes[j]! }); move(j, at + 240, { lane: clamp(lanes[j]! - side * 20, -50, 56) }); move(j, at + 700, { lane: lanes[j]! }); }
          touch(at, w, j); say(at, b.number, m); break;
        }
        case 'missed': { const at = t; t += takes; move(w, at - 200, { lane: lanes[w]! }); move(w, at, { lane: clamp(lanes[w]! + (lanes[j]! > lanes[w]! ? 24 : -24), -48, 54) }); move(w, at + 420, { lane: lanes[w]! }); say(at, b.number, m); break; }
        case 'spiked': { const at = Math.max(last.get(w) ?? t, from + 500) + 280 * squash; t = Math.max(t, at + 200); touch(at, w); say(at, b.number, m); break; }
        case 'wrecked': {
          const at = (last.get(w) ?? t) + 230, place = packAt(at) + planned(w, at); t = Math.max(t, at + 500); out[w] = at;
          lying.push({ s: place, lane: lanes[w]!, at }); say(at, b.number, m); break;
        }
      }
    }
    // A cart can only be in one place, so what was asked of it is put in order and anything too close to the last is dropped.
    for (const i of up) {
      const mine = pushed.filter((p) => p.i === i).sort((a, z) => a.at - z.at), g = gap[i]!, l = lane[i]!;
      const g2 = mine.filter((p) => p.gap !== undefined), l2 = mine.filter((p) => p.lane !== undefined);
      if (!g2.length) g.push([from + 200, was[i]!], [to - 300, next[i]!]);
      else { for (const p of g2) if (p.at > lastOf(g)[0] + 60) g.push([p.at, p.gap!]); }
      if (to > lastOf(g)[0]) g.push([to, next[i]!]);
      for (const p of l2) { while (l.length > 1 && lastOf(l)[0] >= p.at - 40 && lastOf(l)[0] > from) l.pop(); if (p.at > lastOf(l)[0]) l.push([p.at, clamp(p.lane!, -52, 58)]); }
      l.push([Math.max(to - 60, lastOf(l)[0] + 1), lanes[i]!]);
    }
    clock = Math.max(to, t + (bend ? 160 : 0)); d = end; pack.push([clock, d]); stretches[stretches.length - 1] = { ...lastOf(stretches), to: clock }; was = next;
  };
  race.beats.forEach((b, k) => stretch(b, k ? race.beats[k - 1]!.carts : race.grid));

  // ── Home ──
  const left = racing(race.carts), whole = race.beats.length === 12, winner = race.places![0]!; let finish: number;
  if (whole && left.length) {
    // The last run to the line. Everybody still up crosses it, and then they pull up.
    const over = Math.floor(d / LAP) * LAP + LINE, back = Math.min(...left.map((i) => was[i]!)), far = over - back + 30 - d; clock += far / 0.24; pack.push([clock, d + far]);
    d += far; clock += 1700; d += 130; pack.push([clock, d]); finish = 0;
  } else { finish = clock + 200; if (left.length) { pack.push([clock + 900, d + 150]); d += 260; clock += 2300; pack.push([clock, d]); } else { clock += 2400; } }
  const length = clock + 500;

  // ── Every cart's path ──
  const count = Math.ceil(length / TICK) + 2, paths = race.grid.map((_, i) => {
    const s = new Float32Array(count), l = new Float32Array(count), stops = out[i]; let sat = 0;
    for (let k = 0; k < count; k++) {
      const t = k * TICK, want = run(pack, t) + ease(gap[i]!, t), was2 = k ? s[k - 1]! : want, going = t > LINED_UP + 300 && t < length - 2600;
      if (stops !== null && t > stops) { s[k] = sat; l[k] = l[k - 1]!; continue; }
      s[k] = k ? clamp(want, was2 + (going ? SLOWEST * TICK : 0), was2 + FASTEST * TICK) : want; sat = s[k]!; l[k] = ease(lane[i]!, t);
    }
    return { s: smooth(s, stops), lane: smooth(l, stops), out: stops! };
  });
  if (whole && left.length) {
    const over = Math.floor((lastOf(paths[winner]!.s) - LINE) / LAP) * LAP + LINE; finish = paths[winner]!.s.findIndex((s) => s >= over) * TICK;
  }
  plain(finish, race.beats.length, 'line', '');
  const film: Film = { race, cast, length, stretches, seen, swings: swings.sort((a, b) => a.at - b.at), paths, cow, finish };
  if (whole && left.length) {
    // The last corner, if there is nothing better to talk about, and then who is in front as they come out of it.
    const corner = lastOf(stretches).from + 300, home = finish - HOME_CALL, [first, second] = orderAt(film, home).filter((i) => out[i] === null);
    if (!seen.some((s) => s.say && s.kind !== 'line' && s.at > corner - 1500 && s.at < corner + 1200)) plain(corner, race.beats.length, 'corner', 'Last corner.');
    plain(home, race.beats.length, 'home', homeCall(cast, first!, second ?? null, second === undefined ? 0 : placeAt(film, first!, home).s - placeAt(film, second, home).s));
  }
  seen.sort((a, b) => a.at - b.at);
  return film;
}
/** Take the corners off a path. A cart that is wrecked stays exactly where it stopped. */
function smooth(a: Float32Array, stops: number | null | undefined): Float32Array {
  const out = new Float32Array(a.length), reach = 3, last = stops === null || stops === undefined ? a.length - 1 : Math.floor(stops / TICK);
  for (let k = 0; k < a.length; k++) { let sum = 0, n = 0; for (let q = -reach; q <= reach; q++) { sum += a[clamp(k + q, 0, k <= last ? last : a.length - 1)]!; n++; } out[k] = k > last ? a[k]! : sum / n; }
  return out;
}
const read = (a: Float32Array, t: number): number => { const p = clamp(t / TICK, 0, a.length - 1.001), k = Math.floor(p); return a[k]! + (a[k + 1]! - a[k]!) * (p - k); };
export const placeAt = (f: Film, i: number, t: number): { s: number; lane: number; /** Radians it is pointing out of its lane. */ yaw: number; speed: number } => {
  const { s, lane } = f.paths[i]!, ds = (read(s, t + 60) - read(s, t - 60)) / 120, dl = (read(lane, t + 60) - read(lane, t - 60)) / 120;
  return { s: read(s, t), lane: read(lane, t), yaw: ds > 0.02 ? clamp(Math.atan2(dl, ds), -0.5, 0.5) : 0, speed: ds };
};
/** Which stretch is being run at a moment, and who is where on it, as the crowd would see it. */
export function orderAt(f: Film, t: number): number[] {
  const at = f.paths.map((p, i) => (p.out !== null && t >= p.out ? -1e6 + p.out : placeAt(f, i, t).s));
  return at.map((_, i) => i).sort((a, b) => at[b]! - at[a]!);
}
