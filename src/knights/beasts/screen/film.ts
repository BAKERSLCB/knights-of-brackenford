// src/knights/beasts/screen/film.ts — a whole beast fight as one film: where everything is at any moment.
//
// The rules have already decided it (src/knights/beasts/beasts.ts). This stages it, once, up front: who runs at whom, what gets
// thrown, what comes off. Everything after that is a plain function of time, so a replay is the same film run again. World units are
// art pixels: x runs right from the middle of the pen, y is how near the front something stands, and heights are up from there.
import { FALL_FRAMES } from '../../../art/knights';
import { BEAST_STILL, type BeastArtKind, type BeastPose } from '../../../art/knights/beasts';
import { combatAnchors } from '../../../art/knights/combatArt';
import { combatPose, type Exchange as Move } from '../../../art/knights/combatPose';
import { hop, lerp } from '../../../art/knights/looseKit';
import type { Figure } from '../../../art/knights/roster';
import { makeRng } from '../../../utils/rng';
import type { Dir, Loose, Stain } from '../../pairs/screen/film';
import type { Bearing, State } from '../../pairs/screen/poses';
import { BEASTS_TUNING } from '../tuning';
import type { BeastAct, BeastFight, BeastKind, Help } from '../types';
import { actAtWork } from '../words';
import { CALLS, GERALD_CALLS } from './calls';

export type Tone = 'good' | 'bad' | 'plain';
/** The knight, or one of the pack by its number. */
export type Who = 'knight' | number;
export interface BeastPop { at: number; on: Who; text: string; tone: Tone }
export interface BeastLine { at: number; text: string; tone: Tone }
export type BeastNoise = 'gate' | 'bell' | 'horn' | 'charge' | 'miss' | 'shield' | 'turned' | 'bite' | 'maul' | 'floor' | 'thud' | 'helm' | 'drop' | 'swing' | 'cut' | 'deep' | 'kill' | 'net' | 'meat' | 'flee' | 'cheer' | 'groan';
/** Something to hear, and to see fly. `dir` is the way it was going. */
export interface BeastCue { at: number; noise: BeastNoise; x: number; y: number; up: number; dir: Dir; on: Who }

type Key = readonly [at: number, to: number];
interface Path { x: Key[]; y: Key[]; faces: { at: number; dir: Dir }[]; health: Key[] }
type KnightAct =
  | { is: 'clash'; at: number; move: Move; attacking: boolean }
  | { is: 'fall'; at: number; land: number }
  | { is: 'cheer' | 'slump'; at: number };
interface KnightTrack extends Path { acts: KnightAct[]; wind: Key[]; /** From when there is nothing on their head, and nothing in their hands. */ bare: number; empty: number }
interface BeastTrack extends Path {
  /** When each rush gets to the knight. */
  lunges: number[];
  /** When it was hit, and when that finished it. */
  hits: number[]; dead: number;
  held: { by: Exclude<Help, 'torch'>; from: number; to: number }[];
  /** From when there is a rope on it, and when it is over the fence. */
  roped: number; gone: number;
}
/** The net or the meat, in the air and then on the ground. */
export interface Thrown { what: Exclude<Help, 'torch'>; at: number; land: number; from: readonly [x: number, y: number, up: number]; to: readonly [x: number, y: number, up: number]; until: number }

export interface BeastFilm {
  fight: BeastFight;
  knight: KnightTrack; pack: readonly BeastTrack[];
  pops: readonly BeastPop[]; lines: readonly BeastLine[]; cues: readonly BeastCue[]; loose: readonly Loose[]; stains: readonly Stain[];
  thrown: Thrown | null; torch: { x: number; y: number } | null;
  /** Times worth slowing down for, and how long for in film time. */
  slow: readonly { at: number; for: number; rate: number }[];
  /** When it was settled, and when the last thing has happened. */
  settled: number; length: number;
}

export const PEN = { half: 196, back: -30, front: 30, /** Where they stand with their back to it. */ fence: -128, gate: 176 } as const;
export const ANIMAL: Readonly<Record<BeastKind, BeastArtKind>> = { boar: 'boar', wolves: 'wolf', bear: 'bear' };
/** How far its nose is from its middle, how close it has to come, and how far a stride takes it. */
const FRONT: Readonly<Record<BeastKind, number>> = { boar: 45, wolves: 42, bear: 50 }, CLOSE: Readonly<Record<BeastKind, number>> = { boar: 54, wolves: 44, bear: 40 }, STRIDE: Readonly<Record<BeastKind, number>> = { boar: 46, wolves: 62, bear: 54 };
const INTRO = 1650, IN = { from: -112, to: 104 } as const, FAR = { from: -118, to: 158 } as const;
const clamp = (n: number, a = 0, b = 1): number => Math.min(b, Math.max(a, n));
const smooth = (p: number): number => { const t = clamp(p); return t * t * (3 - 2 * t); };

/** Where a path has got to. */
function along(keys: readonly Key[], t: number): number {
  let a = keys[0]!;
  for (const k of keys) { if (t < k[0]) return a[1] + (k[1] - a[1]) * smooth((t - a[0]) / (k[0] - a[0] || 1)); a = k; }
  return a[1];
}
/** Where it is on its way to. */
const bound = (keys: readonly Key[], t: number): number => (keys.find((k) => k[0] > t) ?? keys[keys.length - 1]!)[1];
const stepAt = (keys: readonly Key[], t: number): number => { let v = keys[0]![1]; for (const k of keys) { if (k[0] > t) break; v = k[1]; } return v; };
const dirAt = ({ faces }: Path, t: number): Dir => { let d = faces[0]!.dir; for (const f of faces) { if (f.at > t) break; d = f.dir; } return d; };

export function filmBeast(f: BeastFight, figure: Figure): BeastFilm {
  if (!f.verdict) throw new Error('A beast fight is filmed once it is over');
  const { kind } = f.beast, { stance, help } = f.plan, says = f.beast.gerald ? GERALD_CALLS : CALLS[kind], name = f.who.name, sword = f.who.weapon.kind === 'sword', rng = makeRng((f.seed ^ 0x51be) >>> 0);
  const pops: BeastPop[] = [], lines: BeastLine[] = [], cues: BeastCue[] = [], loose: Loose[] = [], stains: Stain[] = [], slow: BeastFilm['slow'][number][] = [];
  const home = { stand: -64, move: -30, at: -40 }[stance], start = f.pack[0]!.full;
  const knight: KnightTrack = {
    x: [[0, -250], [1000, home]], y: [[0, 2]], faces: [{ at: 0, dir: 1 }], health: [[0, clamp(BEASTS_TUNING.health - (f.who.hurt ?? 0), 1, f.full)]],
    acts: [], wind: [[0, BEASTS_TUNING.wind.full]], bare: Infinity, empty: Infinity,
  };
  const pack: BeastTrack[] = f.pack.map((_, i) => {
    const y = [0, -9, 9][i]!, to = kind === 'wolves' ? [38, 72, 100][i]! : kind === 'boar' ? 62 : 48;
    return { x: [[0, 262 + i * 30], [620 + i * 90, 252 + i * 24], [INTRO - 60, to]], y: [[0, y]], faces: [{ at: 0, dir: -1 }], health: [[0, start]], lunges: [], hits: [], dead: Infinity, held: [], roped: Infinity, gone: Infinity };
  });
  let thrown: Thrown | null = null;
  /** The last round each of them is held for. */
  const busy = pack.map(() => 0);

  // ── Small moves ────────────────────────────────────────────────────────────
  const endOf = (p: Path): number => p.x[p.x.length - 1]![1];
  /** Wait where it is until `from`, then be at `x` by `to`. */
  const go = (p: Path, from: number, to: number, x: number, y?: number): void => {
    for (const [keys, want] of [[p.x, x], [p.y, y]] as const) {
      if (want === undefined) continue;
      const last = keys[keys.length - 1]!, at = Math.max(from, last[0] + 1);
      keys.push([at, last[1]], [Math.max(at + 1, to), want]);
    }
  };
  const face = (p: Path, at: number, dir: Dir): void => { if (p.faces[p.faces.length - 1]!.dir !== dir) p.faces.push({ at, dir }); };
  const pathOf = (on: Who): Path => (on === 'knight' ? knight : pack[on]!);
  const cue = (at: number, noise: BeastNoise, on: Who, up = 30, dir: Dir = 1): void => { const p = pathOf(on); cues.push({ at, noise, x: along(p.x, at), y: along(p.y, at), up, dir, on }); };
  /** Nothing is said twice in one fight. */
  const said = new Set<string>(), say = (at: number, text: string, tone: Tone = 'plain'): void => { if (said.has(text)) return; said.add(text); lines.push({ at, text, tone }); };
  /** What a choice did, over whoever it happened to. Otherwise the ordinary line, if there is one. */
  const tell = (at: number, a: BeastAct, on: Who, otherwise?: string, tone: Tone = 'plain'): void => {
    const told = actAtWork(f, a);
    if (told) { pops.push({ at: at + 30, on, text: told.short, tone: told.good ? 'good' : 'bad' }); if (!said.has(told.long)) { say(at + 30, told.long, told.good ? 'good' : 'bad'); return; } }
    if (otherwise) say(at + 30, otherwise, tone);
  };
  const act = (a: KnightAct): void => { knight.acts.push(a); };
  const side = (i: number): Dir => (endOf(pack[i]!) < endOf(knight) ? -1 : 1);
  const back = (d: Dir): Dir => (d === 1 ? -1 : 1);
  const live = (i: number): boolean => pack[i]!.dead === Infinity && pack[i]!.gone === Infinity;
  /** How far in front of them the end of whatever they are swinging gets. */
  const reach = combatAnchors(figure, combatPose(figure, 'block', true, 0)).edge[0];

  cues.push({ at: 60, noise: f.beast.gerald ? 'bell' : 'horn', x: 0, y: 0, up: 60, dir: 1, on: 'knight' }, { at: 640, noise: 'gate', x: PEN.gate, y: 0, up: 30, dir: 1, on: 0 });
  say(700, says.gate);

  let t = INTRO;
  for (const r of f.rounds) {
    let clock = t;
    for (const a of r.acts) {
      if (a.is === 'help' && help !== 'torch') {
        const b = pack[a.on]!, s = side(a.on), land = clock + 500, kx = endOf(knight), bx = endOf(b), by = b.y[b.y.length - 1]![1], meat = kx + 62 * s;
        face(knight, clock, s); act({ is: 'clash', at: clock + 200, move: 'bash', attacking: true });
        thrown = { what: help, at: clock + 160, land, from: [kx + 14 * s, 2, 46], to: help === 'net' ? [bx, by, 24] : [meat, 6, 4], until: help === 'net' && !a.holds ? land + 700 : Infinity };
        cue(land, help, a.on, 10); tell(land, a, a.on);
        if (help === 'meat' && a.holds) { face(b, land + 60, back(s)); go(b, land + 40, land + 260, meat + s * (FRONT[kind] - 6), 4); }
        if (a.holds) { b.held.push({ by: help, from: help === 'net' ? land : land + 260, to: Infinity }); busy[a.on] = r.number + a.holds - 1; }
        clock = land + (help === 'meat' ? 280 : 200);
      } else if (a.is === 'flee') {
        const b = pack[a.by]!, from = clock + 260;
        face(b, from, 1); go(b, from, from + 1100, 290); b.gone = from + 1100; cue(from, 'flee', a.by); say(from, says.flee ?? '', 'good');
        clock = from + 700;
      } else if (a.is === 'lunge' || (a.is === 'strike' && a.set)) {
        // ── It comes ───────────────────────────────────────────────────────
        const i = a.is === 'lunge' ? a.by : a.on, b = pack[i]!, s = side(i), hits = clock + (kind === 'bear' ? 840 : 700), kx = endOf(knight), bx = endOf(b), near = CLOSE[kind] + (a.is === 'strike' ? 14 : 0), to = kx + s * near;
        if (kind === 'boar') { go(b, clock + 60, hits - 500, clamp(bx + s * 14, FAR.from, FAR.to), 1); go(b, hits - 490, hits - 10, to); } else { go(b, clock + 40, hits - 360, kx + s * (near + (kind === 'wolves' ? 38 : 24)), 1); go(b, hits - 350, hits, to); }
        face(b, hits - 480, back(s)); face(knight, hits - 480, s); b.lunges.push(hits); cue(hits - 460, 'charge', i, 30, back(s));
        if (r.number === 1 && a.is === 'lunge') say(hits - 480, says.comes);
        if (a.is === 'strike') { act({ is: 'clash', at: hits, move: 'block', attacking: true }); wound(i, a, hits, s); go(b, hits + 10, hits + 220, to + s * 16); clock = hits + 120; continue; }
        const ducks = !a.hurt && !sword;
        act({ is: 'clash', at: hits, move: a.hurt ? 'strike' : sword ? 'block' : 'duck', attacking: false });
        cue(hits, a.hurt ? (a.floored ? 'floor' : a.turned ? 'turned' : a.hard ? 'maul' : 'bite') : sword ? 'shield' : 'miss', 'knight', 36, back(s));
        tell(hits, a, 'knight', a.floored ? says.down(name) : a.hard ? says.hard(name) : undefined, 'bad');
        if (a.hurt) {
          knight.health.push([hits, a.left]);
          slow.push({ at: hits, for: a.floored ? 40 : 20, rate: a.floored ? 0.16 : a.hard ? 0.2 : 0.4 });
          if (a.hard) stains.push({ at: hits + 330, x: kx - s * (8 + rng.next() * 16), y: 5, size: 3 + Math.min(4, a.hurt - 3) });
          if (a.floored) { fell(hits, back(s), i); clock = hits + 700; continue; }
          go(knight, hits + 20, hits + 200, clamp(kx - s * (kind === 'wolves' ? 7 : a.hard ? 20 : 11), IN.from, IN.to));
          go(b, hits + 60, hits + 430, clamp(kx + s * (near + 26), FAR.from, FAR.to));
          clock = hits + 230;
        } else if (kind === 'boar' && ducks) {
          // They step aside and it goes straight past.
          go(knight, hits - 260, hits - 20, kx, 14); 
          const far = clamp(kx - s * 80, FAR.from, FAR.to); go(knight, hits + 330, hits + 520, far + s * 80, 2); go(b, hits, hits + 440, far, -4); face(b, hits + 450, s); face(knight, hits + 440, back(s));
          clock = hits + 340;
        } else { go(b, hits + 40, hits + 420, clamp(kx + s * (near + 26), FAR.from, FAR.to)); if (!ducks) slow.push({ at: hits, for: 14, rate: 0.4 }); clock = hits + 230; }
      } else if (a.is === 'strike') {
        // ── And they swing ─────────────────────────────────────────────────
        const b = pack[a.on]!, s = side(a.on), tied = busy[a.on]! >= r.number, hits = Math.max(clock + 620, knight.x[knight.x.length - 1]![0] + 340), want = endOf(b) - s * (reach + FRONT[kind] - (tied ? 16 : 11)), to = clamp(want, IN.from, IN.to);
        go(knight, clock + 60, hits - 50, to); face(knight, clock + 80, s);
        // If they can't get that far, it comes to them.
        if (Math.abs(to - want) > 4) go(b, clock + 80, hits - 60, to + s * (reach + FRONT[kind] - 11));
        face(b, hits - 420, back(s)); act({ is: 'clash', at: hits, move: 'block', attacking: true });
        wound(a.on, a, hits, s);
        if (!tied && !a.killed) go(b, hits + 20, hits + 210, clamp(endOf(b) + s * (a.hurt ? (a.hard ? 15 : 8) : 12), FAR.from, FAR.to));
        clock = hits + 230;
      }
    }
    // ── Everybody gets their breath, and their distance ──────────────────────
    const over = r === f.rounds[f.rounds.length - 1], end = clock + (over ? 300 : 480);
    if (!over) {
      const order = pack.map((_, i) => i).filter(live), alone = kind !== 'wolves' && pack[0]!, gap = kind === 'bear' ? 94 : 106;
      let x = clamp(endOf(knight) + (home - endOf(knight)) * 0.45, IN.from + 8, IN.to - 20);
      // On its own it stays on whichever side it is, and they make room.
      if (alone && !(busy[0]! > r.number)) x = endOf(alone) < endOf(knight) ? Math.max(x, FAR.from + gap) : Math.min(x, FAR.to - gap);
      go(knight, clock + 60, end, x, 2);
      for (const i of order) {
        const b = pack[i]!, n = order.indexOf(i);
        if (busy[i]! > r.number) continue;
        const [dx, dy] = kind === 'wolves' ? (stance === 'move' ? ([[82, 2], [-82, -5], [104, -9]] as const) : ([[80, 3], [112, -9], [138, 9]] as const))[n]! : ([side(i) * gap, 0] as const), to = clamp(x + dx, FAR.from, FAR.to);
        go(b, clock + 100, end, to, dy); face(b, end - 40, to > x ? -1 : 1);
      }
    }
    pack.forEach((b, i) => { if (busy[i] === r.number) for (const h of b.held) h.to = end; });
    knight.wind.push([end, r.wind]); t = end;
  }
  for (const b of pack) for (const h of b.held) h.to = Math.min(h.to, b.dead);

  // ── Afterwards ─────────────────────────────────────────────────────────────
  const { won, by } = f.verdict;
  if (!won) {
    // The handlers get a rope on whatever is left, and it doesn't want to go.
    say(t + (by === 'time' ? 60 : 520), by === 'time' ? says.time : says.handlers);
    if (by === 'time') cues.push({ at: t + 40, noise: 'horn', x: 0, y: 0, up: 60, dir: 1, on: 'knight' });
    pack.forEach((b, i) => {
      if (!live(i)) return;
      const at = t + 560 + i * 90; for (const h of b.held) h.to = Math.min(h.to, at);
      b.roped = at; face(b, at, -1); go(b, at + 120, at + 1500, 150 + i * 16, -16 + i * 6);
    });
  }
  const settled = t + (won ? 350 : by === 'time' ? 900 : 1500);
  if (won) act({ is: 'cheer', at: settled }); else if (by === 'time') act({ is: 'slump', at: settled });
  cues.push({ at: settled, noise: won ? 'cheer' : 'groan', x: 0, y: 0, up: 0, dir: 1, on: 'knight' });
  if (thrown && pack.some((b) => b.held.length)) thrown.until = Math.max(...pack.flatMap((b) => b.held.map((h) => h.to)));

  /** Something lands on one of them. */
  function wound(i: number, a: Extract<BeastAct, { is: 'strike' }>, at: number, s: Dir): void {
    const b = pack[i]!;
    if (f.beast.gerald && a.hurt) {
      // Mark the padded coat. The last tap rings his bell and he bows to the knight.
      cue(at, a.left ? 'turned' : 'bell', i, 40, s);
      b.hits.push(at); b.health.push([at, a.left]);
      if (!a.left) { say(at + 30, GERALD_CALLS.bow(name), 'good'); pops.push({ at: at + 90, on: i, text: 'Ding!', tone: 'good' }); }
      else tell(at, a, i, a.hard ? says.deep : undefined, 'good');
      return;
    }
    cue(at, !a.hurt ? 'swing' : a.killed ? 'kill' : a.hard ? 'deep' : 'cut', i, kind === 'bear' ? 40 : 26, s);
    tell(at, a, i, a.killed ? says.kill(name) : a.hard ? says.deep : undefined, 'good');
    if (!a.hurt) return;
    b.hits.push(at); b.health.push([at, a.left]); slow.push({ at, for: a.killed ? 38 : 18, rate: a.killed ? 0.16 : a.hard ? 0.2 : 0.4 });
    if (a.hard || a.killed) stains.push({ at: at + 340, x: endOf(b) + s * 6, y: 4, size: a.killed ? 11 : 5 });
    if (!a.killed) return;
    b.dead = at; pops.push({ at: at + 90, on: i, text: 'Down!', tone: 'good' }); cue(at + 400, 'thud', i, 2, s); slow.push({ at: at + 50, for: 130, rate: 0.35 });
  }
  /** The knight goes over. The beast stands off, because the handlers are coming. */
  function fell(at: number, s: Dir, i: number): void {
    const kx = endOf(knight), land = at + 440, x = clamp(kx + s * 44, -140, 140), y = -3;
    go(knight, at + 30, land, x, y); go(knight, land + 1, land + 200, x + s * 6, y); act({ is: 'fall', at: at + 30, land });
    knight.bare = Math.min(knight.bare, at + 30); knight.empty = at + 30; pops.push({ at: at + 100, on: 'knight', text: 'Down!', tone: 'bad' });
    loose.push(
      { what: 'helm', id: f.who.id, at: at + 30, until: Infinity, x: kx, y: y + 6, up: 48, vx: s * (54 + rng.next() * 30), high: 34, spin: -s * 540, rest: 0, dir: back(s) },
      { what: 'weapon', id: f.who.id, at: at + 30, until: Infinity, x: kx - s * 14, y: y + 10, up: 30, vx: -s * (18 + rng.next() * 18), high: 24, spin: s * 540, rest: 0, dir: back(s) },
    );
    cue(land, 'thud', 'knight', 2, s); cue(at + 600, 'helm', 'knight', 2, s); cue(at + 640, 'drop', 'knight', 2, s);
    stains.push({ at: land + 120, x: x + s * 18, y: y + 2, size: 9 }); slow.push({ at: at + 50, for: 280, rate: 0.32 });
    go(pack[i]!, at + 200, at + 700, clamp(kx - s * 52, FAR.from, FAR.to));
  }

  const order = <T extends { at: number }>(all: T[]): T[] => all.sort((a, b) => a.at - b.at);
  return {
    fight: f, knight, pack, pops: order(pops), lines: order(lines.filter((l) => l.text)), cues: order(cues), loose, stains, thrown,
    torch: help === 'torch' ? { x: home + 26, y: 10 } : null, slow: order(slow), settled, length: settled + 1700,
  };
}

// ── Any moment of it ─────────────────────────────────────────────────────────
export interface KnightNow {
  x: number; y: number; dir: Dir; lift: number; as: Bearing | { is: 'fallen'; frame: number };
  health: number; wind: number; down: boolean; bare: boolean; empty: boolean; state: State;
}
/** `held` is what is holding it, and `there` is false once it is over the fence. */
export interface BeastNow { x: number; y: number; dir: Dir; pose: BeastPose; health: number; down: boolean; there: boolean; held: Exclude<Help, 'torch'> | null; roped: boolean; rearing: boolean }

const stateOf = (health: number, full: number, wind: number): State => ({ tired: wind < BEASTS_TUNING.wind.low, hurt: health <= full * 0.25 ? 2 : health <= full * 0.55 ? 1 : 0 });

/** `calm` is the same moment with nothing moving: everybody cuts from one stance to the next as things happen. */
export function knightAt(f: BeastFilm, t: number, calm = false): KnightNow {
  const k = f.knight, x = calm ? bound(k.x, t) : along(k.x, t), y = calm ? bound(k.y, t) : along(k.y, t), health = stepAt(k.health, t), wind = calm ? stepAt(k.wind, t) : along(k.wind, t), state = stateOf(health, f.fight.full, wind);
  const base = { x, y, dir: dirAt(k, t), lift: 0, health, wind, down: false, bare: t >= k.bare, empty: t >= k.empty, state }, beat = calm ? 3 : Math.floor(t / (state.tired ? 105 : 190)) % 8;
  let clash: Extract<KnightAct, { is: 'clash' }> | undefined, last: KnightAct | undefined;
  for (const a of k.acts) {
    if (a.is === 'clash') { if (t >= a.at - 300 && t < a.at + 375 && (!clash || Math.abs(t - a.at) < Math.abs(t - clash.at))) clash = a; } else if (a.at <= t) last = a;
  }
  if (last?.is === 'fall') {
    const fly = last.land - last.at, ms = t - last.at, since = ms - fly;
    if (calm) return { ...base, down: true, lift: 12, as: { is: 'fallen', frame: 6 } };
    if (since < 0) return { ...base, down: true, lift: lerp(26, 12, ms / fly) + hop(ms / fly, 26), as: { is: 'fallen', frame: Math.min(3, Math.floor((ms / fly) * 4)) } };
    return { ...base, down: true, lift: 12 + (since < 210 ? hop(since / 210, 5) : 0), as: { is: 'fallen', frame: since < 90 ? 4 : since < 210 ? 5 : 6 + (Math.floor(since / 200) % (FALL_FRAMES - 6)) } };
  }
  if (last?.is === 'cheer') return { ...base, as: { is: 'cheer', frame: calm ? 3 : Math.floor((t - last.at) / 95) % 8 } };
  if (last?.is === 'slump') return { ...base, as: { is: 'slump', beat, ...state } };
  if (clash) return { ...base, as: { is: 'clash', move: clash.move, attacking: clash.attacking, ms: calm ? 0 : Math.round((t - clash.at) / 25) * 25 || 0 } };
  const speed = calm ? 0 : along(k.x, t + 20) - along(k.x, t - 20);
  if (speed * base.dir > 2.2) return { ...base, as: { is: 'run', frame: ((Math.floor((x * base.dir) / 6.5) % 8) + 8) % 8 } };
  return { ...base, as: { is: 'guard', beat, ...state } };
}

export function beastAt(f: BeastFilm, i: number, t: number, calm = false): BeastNow {
  const b = f.pack[i]!, { kind } = f.fight.beast, x = calm ? bound(b.x, t) : along(b.x, t), y = calm ? bound(b.y, t) : along(b.y, t), dir = dirAt(b, t), health = stepAt(b.health, t), down = t >= b.dead;
  const held = b.held.find((h) => t >= h.from && t < h.to)?.by ?? null, roped = t >= b.roped, bloody = f.fight.beast.gerald ? 0 : 1 - health / f.fight.pack[i]!.full;
  const rush = b.lunges.reduce<number | null>((n, at) => (t >= at - 480 && t < at + 420 && (n === null || Math.abs(t - at) < Math.abs(n)) ? t - at : n), null), since = b.hits.reduce((n, at) => (at <= t ? t - at : n), Infinity);
  const v = calm ? 0 : along(b.x, t + 20) - along(b.x, t - 20), amp = clamp(Math.abs(v) / 2.4), step = STRIDE[kind], idle = calm ? 0 : Math.sin(t / 380 + i * 2);
  const p: BeastPose = {
    ...BEAST_STILL, gait: (x * dir) / step, amp, y: amp ? -Math.abs(Math.sin((x / step) * Math.PI * 2)) * 2.4 * amp : idle * 0.6, pitch: amp ? 3 * Math.sin((x / 40) * Math.PI) * amp : 0,
    nod: idle * 2, jaw: 0.25 + 0.15 * idle, tail: calm ? 0 : Math.sin(t / 230 + i) * 2, hurt: since < 260, blink: !calm && Math.floor(t / 170 + i * 7) % 19 === 0, bloody,
  };
  const out = { x, y, dir, health, down, there: t < b.gone, held, roped, rearing: false };
  if (!health && f.fight.beast.gerald) {
    const u = calm ? 1 : smooth(since / 460);
    return { ...out, held: null, pose: { ...BEAST_STILL, nod: u * 38, y: u * 3, blink: u > 0.75 } };
  }
  if (down) { const u = calm ? 1 : clamp((t - b.dead) / 420); return { ...out, pose: { ...BEAST_STILL, dead: smooth(u), pitch: -16 * Math.sin(Math.PI * u), bloody: 1, jaw: 0.4 } }; }
  if (rush !== null) {
    const d = calm ? 0 : rush, up = d < 0 ? smooth((d + 480) / 330) : 1 - smooth((d - 60) / 340), snap = d < -110 ? 0 : d < 0 ? smooth((d + 110) / 110) : 1 - smooth((d - 90) / 260);
    if (kind === 'boar') { p.nod = 16 * up - 34 * snap; p.pitch = 5 * up - 17 * snap; p.jaw = 0.5 + 0.5 * snap; }
    if (kind === 'wolves') { p.pitch = 9 * up * (1 - snap) - 26 * snap; p.y = -15 * Math.sin(Math.PI * clamp((d + 190) / 330)); p.reach = snap; p.jaw = Math.max(0.4, snap); p.nod = 6 * snap; }
    if (kind === 'bear') { p.pitch = -46 * up + 12 * snap; p.reach = 0.25 * up + 0.75 * snap; p.jaw = up; p.nod = -6 * up + 14 * snap; }
  }
  if (since < 300) { const u = calm ? 1 : 1 - since / 300; p.pitch -= 9 * u; p.nod -= 14 * u; p.jaw = 1; }
  if (held === 'net') { p.y += 3; p.nod = 12 + (calm ? 0 : Math.sin(t / 60) * 7); p.pitch = calm ? 0 : Math.sin(t / 83) * 3; p.jaw = 0.8; }
  if (held === 'meat') { p.nod = 34 + (calm ? 0 : Math.sin(t / 90) * 5); p.jaw = 0.5 + (calm ? 0 : 0.5 * Math.sin(t / 70)); }
  if (roped) { p.pitch = -8 + (calm ? 0 : Math.sin(t / 95) * 4); p.nod = -8; p.jaw = 0.8; }
  return { ...out, pose: p, rearing: kind === 'bear' && p.pitch < -24 };
}

/** Where the net or the meat has got to. `over` runs from 0 in the hand to 1 on whatever it was thrown at. */
export function thrownAt({ at, land, from, to }: Thrown, t: number, calm = false): { x: number; y: number; up: number; over: number } {
  const p = calm ? 1 : clamp((t - at) / (land - at));
  return { x: lerp(from[0], to[0], p), y: lerp(from[1], to[1], p), up: lerp(from[2], to[2], p) + 26 * Math.sin(Math.PI * p), over: p };
}
/** How fast the film should run at `t`. Slower where it hurts. */
export const beastPace = (f: BeastFilm, t: number): number => f.slow.reduce((r, s) => (t >= s.at && t < s.at + s.for ? Math.min(r, s.rate) : r), 1);
