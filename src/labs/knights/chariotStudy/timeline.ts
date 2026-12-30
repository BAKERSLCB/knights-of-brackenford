// src/labs/knights/chariotStudy/timeline.ts — Bram goes for Pip, misses, and meets a milestone. Every position in it, from the time alone.
//
// Nothing here is a race: no rules, no dice and no save. `x` runs along the road, `v` toward the viewer, and `z` up, all in art pixels.
// `film` is the clock on the wall. `a` is the action's own, which slows down for the miss and for the flight. Speeds are joined
// up into distances exactly, so any moment can be asked for on its own and comes out the same.
import { STUCK_FRAMES, THROWN_RADIUS, THROWN_TURNS, TUMBLE_STEPS } from '../../../art/knights/chariots';
import type { Beat } from '../study/clock';

type Keys = readonly (readonly [at: number, value: number])[];
const clamp = (p: number): number => Math.max(0, Math.min(1, p));
export const smooth = (a: number, from: number, to: number): number => { const p = clamp((a - from) / (to - from)); return p * p * (3 - 2 * p); };
const mix = (a: number, b: number, p: number): number => a + (b - a) * p;
/** Slow in and out of each key. */
function eased(keys: Keys, a: number): number {
  let i = 0; while (i + 1 < keys.length && keys[i + 1]![0] <= a) i++;
  const from = keys[i]!, to = keys[i + 1]; return to ? mix(from[1], to[1], smooth(a, from[0], to[0])) : from[1];
}
/** How far something has gone, from its speed at each key. */
function gone(keys: Keys, a: number): number {
  let sum = 0;
  for (let i = 0; i < keys.length; i++) {
    const [t0, v0] = keys[i]!, next = keys[i + 1]; if (a <= t0) break;
    if (!next || a < next[0]) { const d = a - t0, v = next ? mix(v0, next[1], d / (next[0] - t0)) : v0; return sum + (d * (v0 + v)) / 2; }
    sum += ((next[0] - t0) * (v0 + next[1])) / 2;
  }
  return sum;
}
export function speedAt(keys: Keys, a: number): number { for (let i = 0; i + 1 < keys.length; i++) if (a < keys[i + 1]![0]) return mix(keys[i]![1], keys[i + 1]![1], clamp((a - keys[i]![0]) / (keys[i + 1]![0] - keys[i]![0]))); return keys[keys.length - 1]![1]; }

// ── When things happen, on the action's clock ───────────────────────────────
export const AT = {
  /** Bram leans away first, which is how anybody watching knows what is next. */
  windUp: 1.85, swing: 2.3, brake: 2.28, across: 3.0, hit: 3.5, land: 4.45, wheelTips: 6.0, wheelFlat: 7.05, sinks: 6.5, pops: 6.8, end: 8.5,
} as const;

const PIP_GO: Keys = [[0, 176], [AT.brake, 176], [2.53, 44], [2.86, 50], [3.2, 165], [3.5, 165], [4.15, 132], [4.9, 186]];
const BRAM_GO: Keys = [[0, 285], [1.3, 268], [2.05, 190]];
const PIP_LANE: Keys = [[0, -13], [AT.across, -13], [3.75, 16]];
const BRAM_LANE: Keys = [[0, 15], [AT.windUp, 15], [AT.swing, 23], [3.52, -28]];
/** Bram is this far in front when the swing starts. */
const LEAD = 34;
const BRAM_FROM = gone(PIP_GO, AT.swing) - gone(BRAM_GO, AT.swing) + LEAD;
export const pipX = (a: number): number => gone(PIP_GO, a);
export const bramX = (a: number): number => BRAM_FROM + gone(BRAM_GO, a);

/** Where the cart was when it hit the stone. Everything after that is measured from here. */
export const X0 = bramX(AT.hit);
export const VERGE = eased(BRAM_LANE, AT.hit);
export const STONE = { x: X0 + 11, v: VERGE + 9 } as const;
export const HAY = { x: X0 + 190, v: VERGE - 9 } as const;
export const WRECK_X = X0 + 78;

// ── The two clocks ──────────────────────────────────────────────────────────
/** How fast the action goes, at each moment of it. Almost nothing at the two hits, which is what makes them hits. */
const PACE: Keys = [[0, 1], [AT.swing, 1], [2.6, 0.6], [3.2, 0.62], [3.4, 0.9], [AT.hit - 0.002, 0.9], [AT.hit, 0.03], [AT.hit + 0.004, 0.03], [AT.hit + 0.02, 0.45], [4.1, 0.5], [AT.land - 0.01, 0.75], [AT.land, 0.05], [AT.land + 0.004, 0.05], [AT.land + 0.05, 0.95], [5, 1]];
const GRAIN = 2000;
/** Film time at every half-thousandth of the action, added up once. */
const CLOCK: readonly number[] = (() => { const out = [0], n = Math.round(AT.end * GRAIN); for (let i = 0; i < n; i++) out.push(out[i]! + 1 / GRAIN / speedAt(PACE, (i + 0.5) / GRAIN)); return out; })();
export const LENGTH = CLOCK[CLOCK.length - 1]!;
export function filmAt(a: number): number { const at = clamp(a / AT.end) * (CLOCK.length - 1), i = Math.min(CLOCK.length - 2, Math.floor(at)); return mix(CLOCK[i]!, CLOCK[i + 1]!, at - i); }
export function actionAt(film: number): number {
  if (film <= 0) return 0; if (film >= LENGTH) return AT.end;
  let lo = 0, hi = CLOCK.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (CLOCK[m]! <= film) lo = m; else hi = m; }
  return (lo + (film - CLOCK[lo]!) / (CLOCK[hi]! - CLOCK[lo]!)) / GRAIN;
}

const beat = (name: string, a: number): Beat => ({ at: filmAt(a), name });
/** The key moments, in order. */
export const BEATS: readonly Beat[] = [
  beat('Bram gives chase', 0), beat('Bram lines it up', 2.0), beat('Pip hits the brakes', 2.56), beat('A clean miss', 3.08), beat('The milestone', AT.hit), beat('Cartwheels', 3.78),
  beat('Into the hay', AT.land + 0.03), beat('Pip rides past', 5.15), beat('The wheel gives up', 6.35), beat('Bram comes up for air', 7.15),
];

// ── What each thing is doing ────────────────────────────────────────────────
export interface Chariot {
  x: number; v: number;
  /** How far it is turned off the road, in degrees. Up the screen is positive. */
  yaw: number;
  /** Pixels a second, and how far it has come, for the hooves and the wheels. */
  speed: number; run: number;
  /** Horses with their feet dug in. */
  skid: boolean;
  driver: { act: 'drive' | 'crack' | 'haul' | 'cheer'; frame: number };
  /** They have just seen something. 0 to 1 as the mark over their head comes and goes. */
  alarm: number;
}
export interface Scene {
  a: number;
  cam: { x: number; y: number };
  pip: Chariot;
  /** Bram's, until it is in pieces. */
  bram: Chariot | null;
  /** Bram's cart going end over end, in degrees, and then what is left. */
  over: { x: number; v: number; z: number; turn: number; wreck: boolean } | null;
  /** Bram's horses, with nobody to stop them. */
  team: { x: number; v: number; run: number } | null;
  /** Bram. (x, z) is the belt in the air and in the hay, and their feet once they are up. */
  rider: { how: 'flying' | 'stuck' | 'up'; x: number; v: number; z: number; step: number } | null;
  wheel: { x: number; v: number; z: number; ground: boolean; turn: number; flat: number; lean: number } | null;
  hay: { burst: boolean; shake: number };
  stone: boolean;
}

const slope = (keys: Keys, a: number, speed: number): number => { const d = 0.02; return -(eased(keys, a + d) - eased(keys, a - d)) / (2 * d) / Math.max(90, speed); };
const yawOf = (keys: Keys, a: number, speed: number): number => Math.max(-20, Math.min(22, slope(keys, a, speed) * 82));
const rise = (a: number, from: number, long: number): number => (a < from || a > from + long ? 0 : Math.min(1, (a - from) / 0.07, (from + long - a) / 0.1));

function pipAt(a: number): Chariot {
  const speed = speedAt(PIP_GO, a), past = a > 4.75, haul = a > AT.brake - 0.04 && a < 3.12;
  return {
    x: pipX(a), v: eased(PIP_LANE, a), yaw: yawOf(PIP_LANE, a, speed), speed, run: pipX(a), skid: a > AT.brake + 0.03 && a < 3.08,
    driver: past ? { act: 'cheer', frame: Math.floor(a / 0.12) % 4 } : haul ? { act: 'haul', frame: Math.floor(a / 0.09) % 2 } : a >= 3.12 && a < 3.6 ? { act: 'crack', frame: Math.floor((a - 3.12) / 0.12) % 4 } : { act: 'drive', frame: Math.floor(a / 0.09) % 4 },
    alarm: rise(a, 2.08, 0.62),
  };
}
function bramAt(a: number): Chariot {
  const speed = speedAt(BRAM_GO, a), keen = (a > 0.25 && a < 1.7) || (a > AT.swing - 0.04 && a < 3.1);
  return {
    x: bramX(a), v: eased(BRAM_LANE, a), yaw: yawOf(BRAM_LANE, a, speed), speed, run: bramX(a) - BRAM_FROM, skid: false,
    driver: a > 3.2 ? { act: 'haul', frame: Math.floor(a / 0.09) % 2 } : keen ? { act: 'crack', frame: Math.floor((a - 0.25) / 0.12) % 4 } : { act: 'drive', frame: Math.floor(a / 0.09) % 4 },
    alarm: rise(a, 3.2, 0.4),
  };
}

/** Up, over and down, from one height to another in `long`. */
const arc = (s: number, long: number, z0: number, z1: number, up: number): number => { const p = clamp(s / long); return mix(z0, z1, p) + 4 * up * p * (1 - p); };

function overAt(s: number): NonNullable<Scene['over']> {
  // Two hops: the big one goes right over, and the second is what is left of the first.
  const p = clamp(s / 0.86), z = s < 0.54 ? arc(s, 0.54, 0, 0, 33) : arc(s - 0.54, 0.32, 0, 0, 11);
  return { x: X0 + (WRECK_X - X0) * (1 - (1 - p) ** 1.7), v: VERGE + 2, z, turn: 338 * (0.55 * p + 0.45 * smooth(p, 0, 1)), wreck: s >= 0.86 };
}

// The wheel is heavy, so it loses half of itself at each bounce and then has to be waited for.
const BOUNCE = (() => {
  const g = 420, out: { from: number; long: number; x: number; go: number; up: number }[] = []; let from = 0, x = X0 + 9, up = 156, go = 152;
  for (let i = 0; i < 4; i++) { const long = (2 * up) / g; out.push({ from, long, x, go, up }); from += long; x += go * long; up *= 0.5; go *= 0.84; }
  return { g, hops: out, from, x, go };
})();
/** When the wheel touches the ground, on the action's clock. */
export const BOUNCES: readonly number[] = BOUNCE.hops.map((h) => AT.hit + h.from + h.long);
const ROLLING = AT.hit + BOUNCE.from;
function wheelAt(a: number): NonNullable<Scene['wheel']> {
  const s = a - AT.hit, r = THROWN_RADIUS, v = mix(STONE.v, 0, smooth(a, AT.hit - 0.15, 4.3)), hop = BOUNCE.hops.find((h) => s < h.from + h.long);
  if (hop) { const d = s - hop.from, x = hop.x + hop.go * d; return { x, v, z: r + hop.up * d - (BOUNCE.g * d * d) / 2, ground: false, turn: (x - X0) / r + 5 * Math.min(s, 1), flat: 0, lean: 0 }; }
  // Rolling, slower and slower, then round and round on its rim like a dropped plate.
  const roll: Keys = [[ROLLING, BOUNCE.go], [5.6, 14], [AT.wheelFlat - 0.4, 0]], x = BOUNCE.x + gone(roll, a), p = clamp((a - AT.wheelTips) / (AT.wheelFlat - AT.wheelTips)), flat = p ** 0.7;
  const fade = 1 - p, lean = p <= 0 || p >= 1 ? 0 : 24 * fade * Math.sin(15 * p + 26 * p * p);
  return { x, v, z: mix(r, 2, flat), ground: true, turn: (x - X0) / r + 5, flat, lean };
}

function riderAt(a: number): NonNullable<Scene['rider']> {
  const s = a - AT.hit, long = AT.land - AT.hit;
  if (a < AT.land) {
    // Two and a half times round, so that the landing is head first.
    const p = s / long, turns = 2.5 * (0.8 * p + 0.2 * smooth(p, 0, 1));
    return { how: 'flying', x: mix(X0 - 1, HAY.x, p), v: mix(VERGE, HAY.v, p), z: arc(s, long, 32, 34, 27), step: Math.round(turns * TUMBLE_STEPS) % TUMBLE_STEPS };
  }
  if (a < AT.pops) {
    const d = a - AT.land, sunk = 5 * Math.exp(-7 * d) * Math.cos(24 * d), tired = a > 5.9;
    return { how: 'stuck', x: HAY.x, v: HAY.v, z: 24 - sunk - 46 * smooth(a, AT.sinks, AT.pops - 0.05), step: d < 0.2 ? 0 : tired ? (a < 6.25 ? 0 : Math.floor(a / 0.09) % STUCK_FRAMES) : Math.floor(d / 0.11) % STUCK_FRAMES };
  }
  const d = a - AT.pops, up = 1 - Math.exp(-9 * d) * Math.cos(13 * d);
  return { how: 'up', x: HAY.x, v: HAY.v, z: mix(-50, -3, up), step: Math.floor(d / 0.16) % 4 };
}

/** The camera keeps Pip in the middle, goes with Bram for the miss, and then stops where it all ends up. */
function camAt(a: number): { x: number; y: number } {
  const chase = pipX(a) + 38, swing = X0 + (a - AT.hit) * 190 + 28, after = X0 + 106;
  return { x: mix(mix(chase, swing, smooth(a, 2.2, 3.3)), after, smooth(a, AT.hit, 4.35)), y: 16 * (smooth(a, AT.hit, 3.85) - smooth(a, 4.6, 5.5)) };
}

export function sceneAt(film: number): Scene {
  const a = actionAt(film), s = a - AT.hit, crashed = s >= 0, jolt = a - AT.land;
  return {
    a, cam: camAt(a), pip: pipAt(a), bram: crashed ? null : bramAt(a),
    over: crashed ? overAt(s) : null,
    team: crashed ? { x: X0 + gone([[0, 196], [1, 262]], s), v: mix(VERGE, -7, smooth(s, 0.05, 0.75)), run: bramX(AT.hit) - BRAM_FROM + gone([[0, 196], [1, 262]], s) } : null,
    rider: crashed ? riderAt(a) : null, wheel: crashed ? wheelAt(a) : null,
    hay: { burst: jolt >= 0, shake: jolt < 0 ? 0 : 3 * Math.exp(-6 * jolt) * Math.sin(38 * jolt) + (a > AT.sinks && a < AT.pops + 0.25 ? 1.2 * Math.sin(a * 60) : 0) },
    stone: crashed,
  };
}
/** Which picture of the thrown wheel's spokes goes with how far round it is, in radians. */
export const spokeOf = (turn: number): number => ((Math.floor((turn / (Math.PI / 3)) * THROWN_TURNS) % THROWN_TURNS) + THROWN_TURNS) % THROWN_TURNS;
