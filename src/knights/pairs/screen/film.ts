// src/knights/pairs/screen/film.ts — a whole fight as one film: where everybody is at any moment.
//
// The rules have already decided it (src/knights/pairs/pairs.ts). This stages it, once, up front: who runs
// round whom, who is stood over, what flies off. Everything after that is a plain function of time, so a
// replay is the same film run again. World units are art pixels: x runs right from the middle of the
// field, y is how near the front somebody stands, and heights are up from there.
import { FALL_FRAMES } from '../../../art/knights';
import { type Exchange as Move } from '../../../art/knights/combatPose';
import { measureExchange } from '../../../art/knights/exchange';
import { ease, hop, lerp } from '../../../art/knights/looseKit';
import type { Figure } from '../../../art/knights/roster';
import { makeRng } from '../../../utils/rng';
import { blowAtWork, bootAtWork, fetchAtWork } from '../words';
import { PAIRS_TUNING } from '../tuning';
import type { Doing, PairBlow, PairMan, PairsFight, Side } from '../types';
import type { Bearing, State } from './poses';

export type Dir = 1 | -1;
export interface Spot { x: number; y: number }
export const facing = (side: Side): Dir => (side === 'left' ? 1 : -1);

/** Something said over somebody's head. Good and bad are for the left, whose screen it is. */
export interface Pop { at: number; id: string; text: string; tone: 'good' | 'bad' | 'plain'; /** Under the first one. */ under?: true }
/** Something for the strip along the top. */
export interface Line { at: number; text: string; tone: 'good' | 'bad' | 'plain' }
export type Noise = 'miss' | 'shield' | 'parry' | 'turned' | 'hit' | 'hard' | 'floor' | 'thud' | 'kick' | 'drop' | 'helm' | 'roar' | 'heave' | 'horn' | 'goose' | 'cheer' | 'groan';
/** Something to hear, and to see fly. `dir` is the way it was going. */
export interface Cue { at: number; noise: Noise; x: number; y: number; up: number; dir: Dir; id: string }
/** Something that came off somebody. It lands at `floor`, then bounces, and it stays there until `until`. */
export interface Loose { what: 'helm' | 'weapon' | 'planted'; id: string; at: number; until: number; x: number; y: number; up: number; vx: number; high: number; spin: number; rest: number; dir: Dir }
export interface Stain { at: number; x: number; y: number; size: number }

type Act =
  | { is: 'clash'; at: number; from: number; to: number; move: Move; attacking: boolean }
  | { is: 'fall'; from: number; to: number; high: number }
  | { is: 'heave' | 'look' | 'roar' | 'kick' | 'yield' | 'cheer' | 'slump' | 'rise' | 'halfway'; from: number; to: number };
interface Move2 { from: number; to: number; ax: number; ay: number; bx: number; by: number; /** How far they swing towards the front to get round somebody. */ arc?: number; /** Thrown or shoved, so their legs have no say in it. */ pushed: boolean }
interface Track {
  moves: Move2[]; faces: { at: number; dir: Dir }[]; acts: Act[]; health: { at: number; left: number }[]; wind: { at: number; left: number }[];
  /** When they had nothing in their hands, and from when they had nothing on their head. */
  empty: { from: number; to: number }[]; bare: number;
}
export interface Film {
  fight: PairsFight;
  tracks: readonly Track[];
  pops: readonly Pop[]; lines: readonly Line[]; cues: readonly Cue[]; loose: readonly Loose[]; stains: readonly Stain[];
  /** What each side is doing, from when, and whether that is what they were told. */
  doing: readonly { at: number; did: Readonly<Record<Side, Doing>>; told: Readonly<Record<Side, boolean>> }[];
  /** Times worth slowing down for, and how long for in film time. */
  slow: readonly { at: number; for: number; rate: number }[];
  /** When it was settled, and when the last thing has happened. */
  settled: number; length: number;
  /** A goose, now and then. Nobody mentions it. */
  goose: { from: number; to: number; dir: Dir; y: number; startled: number } | null;
}

/** Everybody is this far apart, waiting to swing. */
const APART = 78, LANE = 21, /** Nobody comes to rest so near the side that there is no getting round them. */ EDGE = 116, /** And nobody goes further out than this. */ IN = 172, INTRO = 1500, RUN = 0.25;
export const FIELD = { half: 204, back: -34, front: 34 } as const;
const clamp = (n: number, a: number, b: number): number => Math.min(b, Math.max(a, n));
const smooth = (p: number): number => { const t = clamp(p, 0, 1); return t * t * (3 - 2 * t); };

function posAt({ moves }: Track, t: number): Spot {
  let m = moves[0]!;
  for (const k of moves) { if (k.from > t) break; m = k; }
  const p = m.to <= m.from ? 1 : (t - m.from) / (m.to - m.from), q = m.pushed ? 1 - (1 - clamp(p, 0, 1)) ** 2 : smooth(p);
  return { x: lerp(m.ax, m.bx, q), y: lerp(m.ay, m.by, q) + (m.arc ?? 0) * Math.sin(Math.PI * q) };
}
function dirAt({ faces }: Track, t: number): Dir { let d = faces[0]!.dir; for (const f of faces) { if (f.at > t) break; d = f.dir; } return d; }
const stepAt = (all: readonly { at: number; left: number }[], t: number): number => { let v = all[0]!.left; for (const k of all) { if (k.at > t) break; v = k.left; } return v; };

/** How a blow looks. The rules say whether it landed; this only picks between ways of showing that. */
function moveFor(b: PairBlow, on: PairMan, by: PairMan, n: number): Move {
  if (b.hurt > 0) return by.who.weapon.kind === 'sword' && !b.hard && !b.floored && n % 4 === 1 ? 'bash' : 'strike';
  if (b.because?.why === 'shield') return 'block';
  if (b.because?.why === 'armour' || on.who.armour.kind === 'light') return 'duck';
  if (on.who.weapon.kind === 'sword') return n % 2 ? 'block' : 'parry';
  return n % 3 ? 'parry' : 'duck';
}

export interface FilmOptions { /** Nothing odd wanders in. For a final, or two people with a score to settle. */ straight?: boolean }

export function filmPairs(f: PairsFight, figures: Readonly<Record<string, Figure>>, o: FilmOptions = {}): Film {
  if (!f.verdict) throw new Error('A pairs fight is filmed once it is over');
  const { men } = f, index = new Map(men.map((m, i) => [m.who.id, i])), I = (id: string): number => index.get(id)!;
  const rng = makeRng((f.seed ^ 0x9a17) >>> 0), sizes = { left: men.filter((m) => m.side === 'left').length, right: men.filter((m) => m.side === 'right').length };
  const pops: Pop[] = [], lines: Line[] = [], cues: Cue[] = [], loose: Loose[] = [], stains: Stain[] = [], doing: Film['doing'][number][] = [], slow: Film['slow'][number][] = [];
  const rank = men.map((m, i) => men.slice(0, i).filter((k) => k.side === m.side).length);

  const tracks: Track[] = men.map((m, i) => {
    const dir = facing(m.side), alone = sizes[m.side] === 1, x = -dir * (70 + rank[i]! * 46), y = alone ? 0 : rank[i] ? 13 : -8, left = clamp(m.full - (m.who.hurt ?? 0), 1, m.full);
    return {
      moves: [{ from: 0, to: 1000 + rank[i]! * 120, ax: -dir * (250 + rank[i]! * 40), ay: y, bx: x, by: y, pushed: false }], faces: [{ at: 0, dir }], acts: [],
      health: [{ at: 0, left }], wind: [{ at: 0, left: PAIRS_TUNING.wind.full }], empty: [], bare: Infinity,
    };
  });
  const up = men.map(() => true), free = men.map(() => INTRO);
  const at = (i: number, t: number): Spot => posAt(tracks[i]!, t);
  const go = (i: number, from: number, to: number, x: number, y: number, pushed = false): void => {
    const { moves } = tracks[i]!, start = Math.max(from, moves[moves.length - 1]!.from + 1), p = at(i, start);
    // Whoever was still moving stops there.
    const was = moves[moves.length - 1]!;
    if (was.to > start) { was.to = start; was.bx = p.x; was.by = p.y; }
    const bx = clamp(x, -IN, IN), by = clamp(y, FIELD.back, FIELD.front), end = Math.max(start + 1, to);
    // Round anybody in the way, on whichever side they aren't.
    const way = pushed || Math.abs(bx - p.x) < 34 ? undefined : men.map((_, j) => ({ j, q: at(j, end) })).find(({ j, q }) => j !== i && up[j]! && q.x > Math.min(p.x, bx) - 12 && q.x < Math.max(p.x, bx) + 12 && Math.abs(q.x - bx) > 18 && Math.abs(q.y - (p.y + by) / 2) < 24);
    const arc = way ? (way.q.y > (p.y + by) / 2 ? -1 : 1) * 25 : 0;
    moves.push({ from: start, to: end, ax: p.x, ay: p.y, bx, by, pushed, ...(arc ? { arc } : {}) });
  };
  const face = (i: number, t: number, dir: Dir): void => {
    const { faces } = tracks[i]!;
    while (faces.length > 1 && faces[faces.length - 1]!.at >= t) faces.pop();
    if (faces[faces.length - 1]!.dir !== dir) faces.push({ at: t, dir });
  };
  const act = (i: number, a: Act): void => { const { acts } = tracks[i]!, was = acts[acts.length - 1]; if (was && was.to > a.from) was.to = a.from; acts.push(a); free[i] = Math.max(free[i]!, a.to); };
  const runTime = (i: number, t: number, x: number, y: number): number => { const p = at(i, t); return clamp(Math.hypot(x - p.x, (y - p.y) * 1.5) / RUN, 160, 900); };
  const walk = (i: number, from: number, x: number, y: number): number => {
    const start = Math.max(from, free[i]!), p = at(i, start), d = Math.hypot(x - p.x, y - p.y);
    if (d < 3) return start;
    const end = start + runTime(i, start, x, y);
    go(i, start, end, x, y); free[i] = end;
    return end;
  };
  const cue = (t: number, noise: Noise, i: number, high = 30, dir: Dir = 1): void => { const p = at(i, t); cues.push({ at: t, noise, x: p.x, y: p.y, up: high, dir, id: men[i]!.who.id }); };
  const pop = (t: number, id: string, text: string, tone: Pop['tone'], under = false): void => { pops.push({ at: t, id, text, tone, ...(under ? { under } : {}) }); };
  const say = (t: number, text: string, tone: Line['tone'] = 'plain'): void => { lines.push({ at: t, text, tone }); };
  const bodies = (): number[] => men.flatMap((_, i) => (up[i] ? [] : [i]));

  /** Where whoever is up should stand so that you can see what they are trying to do. */
  function places(did: Readonly<Record<Side, Doing>>, blows: readonly PairBlow[], t: number): Map<number, Spot & { dir: Dir }> {
    const out = new Map<number, Spot & { dir: Dir }>(), sorted = (side: Side): number[] => men.flatMap((m, i) => (m.side === side && up[i] ? [i] : [])).sort((a, b) => at(a, t).x - at(b, t).x);
    const L = sorted('left'), R = sorted('right'), all = [...L, ...R], put = (i: number, x: number, y: number, dir: Dir): void => { out.set(i, { x, y, dir }); };
    if (!L.length || !R.length) return out;
    let cx = clamp((all.reduce((n, i) => n + at(i, t).x, 0) / all.length) * 0.7, -46, 46), cy = 2;
    // Fight beside whoever is lying there, not on top of them.
    for (const b of bodies()) { const p = at(b, t); if (Math.abs(p.x - cx) < 66) cx = p.x + (p.x > 0 ? -72 : 72); if (p.y > 0) cy = -5; else cy = 9; }
    const near = APART / 2, on = (i: number): number | undefined => { const b = blows.find((k) => I(k.by) === i); return b && I(b.on); };
    const gangs = (us: readonly number[], them: readonly number[]): void => {
      const mark = on(us[0]!) ?? on(us[1]!) ?? them[0]!, target = them.includes(mark) ? mark : them[0]!, spare = them.find((i) => i !== target), [a, b] = us as [number, number];
      put(target, cx, cy, men[target]!.side === 'left' ? 1 : -1); put(a, cx - APART, cy - 3, 1); put(b, cx + APART, cy + 3, -1);
      if (spare === undefined) return;
      const swings = on(spare), behind = swings === undefined ? (at(spare, t).x < cx ? a : b) : us.includes(swings) ? swings : b;
      put(spare, behind === a ? cx - APART * 2 : cx + APART * 2, cy + (behind === a ? -8 : 10), behind === a ? 1 : -1);
    };
    const together = (us: readonly number[], x: number, dir: Dir): void => {
      const [a, b] = us as [number, number];
      put(a, x - 18, cy, -1); put(b, x + 18, cy + 4, 1);
      void dir;
    };
    if (L.length === 1 && R.length === 1) { put(L[0]!, cx - near, cy, 1); put(R[0]!, cx + near, cy, -1); return out; }
    if (L.length === 1) { gangs(R, L); return out; }
    if (R.length === 1) { gangs(L, R); return out; }
    const l = did.left, r = did.right;
    if (l === 'both' && r === 'both') {
      const mine = on(L[0]!) ?? on(L[1]!) ?? R[0]!, theirs = on(R[0]!) ?? on(R[1]!) ?? L[1]!, m = R.includes(mine) ? mine : R[0]!, h = L.includes(theirs) ? theirs : L[1]!;
      // One of each in the middle, and somebody behind each of them.
      put(h, cx - near, cy, 1); put(m, cx + near, cy, -1);
      put(L.find((i) => i !== h)!, cx + near + APART - 6, cy + 9, -1); put(R.find((i) => i !== m)!, cx - near - APART + 6, cy - 7, 1);
    } else if (l === 'backs' && r === 'backs') {
      together(L, cx - 62, -1); together(R, cx + 62, 1);
    } else if (l === 'backs' || r === 'backs') {
      const tight = l === 'backs' ? L : R, round = l === 'backs' ? R : L;
      together(tight, cx, 1); put(round[0]!, cx - 18 - APART, cy, 1); put(round[1]!, cx + 18 + APART, cy + 4, -1);
    } else if (l === 'both') gangs(L, R);
    else if (r === 'both') gangs(R, L);
    else {
      // One each: two fights, one behind the other.
      const pairs = L.map((i, n) => { const swing = on(i), back = R.find((k) => on(k) === i); return [i, swing !== undefined && R.includes(swing) ? swing : back ?? R[n]!] as [number, number]; });
      if (pairs[0]![1] === pairs[1]![1]) pairs[1]![1] = R.find((k) => k !== pairs[0]![1])!;
      pairs.forEach(([a, b], n) => { const x = cx + (n ? 34 : -34), y = n ? LANE + 3 : -LANE; put(a, x - near, y, 1); put(b, x + near, y, -1); });
    }
    return out;
  }

  /** Knock somebody flat: where they land, what comes off them, and who sees it. */
  function fell(i: number, t: number, s: Dir, hurt: number, last: boolean): void {
    const k = tracks[i]!, p = at(i, t), far = clamp(p.x + s * (38 + Math.min(12, hurt)), -EDGE, EDGE), high = last ? 34 : 24, land = t + (last ? 460 : 380);
    go(i, t + 40, land, far, p.y + (p.y < 4 ? -4 : 6), true); go(i, land + 1, land + 210, far + s * 7, p.y + (p.y < 4 ? -4 : 6), true);
    act(i, { is: 'fall', from: t + 40, to: Infinity, high }); free[i] = land + 250; up[i] = false;
    const y = at(i, land).y, spin = 1 + (rng.next() < 0.5 ? 0.5 : 0);
    if (k.bare === Infinity) { k.bare = t + 40; loose.push({ what: 'helm', id: men[i]!.who.id, at: t + 40, until: Infinity, x: p.x, y: y + 5, up: 48, vx: s * (52 + rng.next() * 34), high: 30 + rng.next() * 16, spin: -s * 360 * spin, rest: 0, dir: -s as Dir }); cue(t + 610, 'helm', i, 2, s); }
    const flat = rng.next() < 0.5 ? 0 : 180;
    k.empty.push({ from: t + 40, to: Infinity });
    loose.push({ what: 'weapon', id: men[i]!.who.id, at: t + 40, until: Infinity, x: p.x - s * 14, y: y + 9, up: 30, vx: -s * (16 + rng.next() * 20), high: 24, spin: s * (360 + flat), rest: 0, dir: -s as Dir });
    cue(land, 'thud', i, 2, s); cue(t + 640, 'drop', i, 2, s);
    stains.push({ at: land + 120, x: far + s * 20, y: y + 1, size: 9 });
    slow.push(last ? { at: t + 60, for: 300, rate: 0.3 } : { at: t + 60, for: 130, rate: 0.35 });
  }

  let t = INTRO;
  cues.push({ at: 1150, noise: 'horn', x: 0, y: 0, up: 60, dir: 1, id: men[0]!.who.id });
  const lonely = new Set<number>();
  let n = 0;
  for (const x of f.exchanges) {
    const begin = t, last = x === f.exchanges[f.exchanges.length - 1], ups = (side: Side): number[] => men.flatMap((m, i) => (m.side === side && up[i] ? [i] : []));
    const lost = (side: Side): number | undefined => men.findIndex((m, i) => m.side === side && !up[i]) < 0 ? undefined : men.findIndex((m, i) => m.side === side && !up[i]);
    const chose = (side: Side): boolean => ups('left').length === 2 && ups('right').length === 2 && ups(side).length === 2;
    doing.push({ at: begin, did: x.did, told: { left: !chose('left') || x.did.left === f.orders.left.way, right: !chose('right') || x.did.right === f.orders.right.way } });
    let ready = begin;

    // ── Somebody has a friend on the floor ──────────────────────────────────
    for (const side of ['left', 'right'] as const) {
      const body = lost(side), [who] = ups(side);
      // Nobody to look at but whoever is winning. They step back, drop what they're holding, and go down on one knee.
      if (body === undefined && who !== undefined && x.did[side] === 'yield') {
        const from = Math.max(begin, free[who]!), foe = ups(side === 'left' ? 'right' : 'left')[0]!, q = at(who, from), s = (Math.sign(at(foe, from).x - q.x) || 1) as Dir, k = tracks[who]!, drop = from + 560, back = clamp(q.x - s * 26, -EDGE, EDGE);
        go(who, from, from + 460, back, q.y, true); face(who, from, s); k.empty.push({ from: drop, to: Infinity });
        loose.push({ what: 'weapon', id: men[who]!.who.id, at: drop, until: Infinity, x: back + s * 12, y: q.y + 7, up: 26, vx: s * 9, high: 5, spin: s * 180, rest: 0, dir: s }); cue(drop + 430, 'drop', who, 2);
        act(who, { is: 'yield', from: drop, to: Infinity }); free[who] = drop + 1100; ready = Math.max(ready, drop + 1100);
      }
      if (body === undefined || who === undefined) continue;
      const p = at(body, begin), s = (Math.sign(p.x - at(who, begin).x) || 1) as Dir;
      if (x.did[side] === 'leave' && !lonely.has(body)) {
        // They look. Then they stop looking.
        lonely.add(body);
        const from = Math.max(begin, free[who]!), foe = ups(side === 'left' ? 'right' : 'left')[0]!;
        face(who, from, s); act(who, { is: 'look', from, to: from + 620 });
        const back = (Math.sign(at(foe, from).x - at(who, from).x) || 1) as Dir;
        face(who, from + 620, back); act(who, { is: 'roar', from: from + 620, to: from + 1120 }); cue(from + 660, 'roar', who, 50);
        ready = Math.max(ready, from + 1120);
      }
      if (x.did[side] === 'yield') {
        const from = Math.max(begin, free[who]!), k = tracks[who]!, by = p.x - s * 25;
        face(who, from, s); act(who, { is: 'look', from, to: from + 700 });
        const q = at(who, from), drop = from + 700;
        k.empty.push({ from: drop, to: Infinity });
        loose.push({ what: 'weapon', id: men[who]!.who.id, at: drop, until: Infinity, x: q.x + s * 8, y: q.y + 7, up: 26, vx: -s * 9, high: 5, spin: s * 180, rest: 0, dir: s }); cue(drop + 430, 'drop', who, 2);
        const there = drop + 900;
        act(who, { is: 'yield', from: drop, to: Infinity }); free[who] = there;
        go(who, there, there + Math.max(300, Math.abs(by - q.x) / 0.14), by, p.y + 3);
        // The other side give them some room.
        ups(side === 'left' ? 'right' : 'left').forEach((e, j) => { const here = at(e, there).x, to = p.x + (here < by ? -1 : 1) * (74 + j * 40); walk(e, drop + 250 + j * 150, Math.abs(to) > FIELD.half - 34 ? by + s * -1 * (92 + j * 34) : to, p.y + (j ? 14 : -6)); face(e, free[e]!, (Math.sign(by - at(e, free[e]!).x) || 1) as Dir); });
        ready = Math.max(ready, there + 300);
      }
    }
    for (const g of x.fetches) {
      const who = I(g.by), body = I(g.on), k = tracks[body]!, h = tracks[who]!, p = at(body, begin), s = (Math.sign(p.x - at(who, begin).x) || 1) as Dir;
      const from = Math.max(begin, free[who]!); face(who, from, s);
      const there = walk(who, from + 80, p.x - s * 27, p.y + 3), q = at(who, there), end = there + 1050, w = men[who]!;
      // Whatever they were holding is stuck in the grass until they need it.
      h.empty.push({ from: there, to: end + 40 });
      loose.push({ what: 'planted', id: w.who.id, at: there, until: end + 40, x: q.x - s * 17, y: q.y - 3, up: 0, vx: 0, high: 0, spin: 0, rest: 0, dir: s });
      act(who, { is: 'heave', from: there, to: end }); cue(there + 120, 'heave', who, 30, s); cue(there + 560, 'heave', who, 30, s);
      const told = fetchAtWork(f, g, 'left');
      if (g.up) {
        act(body, { is: 'rise', from: there + 460, to: end - 30 }); up[body] = true; face(body, there + 460, -s as Dir); free[body] = end;
        go(body, there + 460, end - 60, p.x + s * 13, p.y);
        for (const e of k.empty) if (e.to === Infinity) e.to = end - 60;
        for (const l of loose) if (l.id === g.on && l.what === 'weapon' && l.until === Infinity) l.until = end - 60;
        k.health.push({ at: there + 560, left: PAIRS_TUNING.fetch.health }); k.wind.push({ at: there + 560, left: PAIRS_TUNING.fetch.wind });
        pop(end - 250, g.on, told.short, told.good ? 'good' : 'bad');
      } else {
        act(body, { is: 'halfway', from: there + 460, to: end - 60 }); act(body, { is: 'fall', from: end - 60, to: Infinity, high: 0 }); free[body] = end;
        cue(end - 40, 'thud', body, 2, s); act(who, { is: 'look', from: end, to: end + 330 }); pop(end, g.on, told.short, told.good ? 'good' : 'bad');
      }
      say(end - 250, told.long, told.good ? 'good' : 'bad');
      ready = Math.max(ready, end + 60);
    }
    if (x.did.left === 'yield' || x.did.right === 'yield') { const side: Side = f.verdict.winner === 'left' ? 'right' : 'left'; say(begin + 700, `${men[ups(side)[0]!]!.who.name} ${men.length > 2 ? 'throws it in' : 'yields'}.`, side === 'left' ? 'bad' : 'good'); t = ready + 100; continue; }

    // ── Everybody finds their place ─────────────────────────────────────────
    const spots = places(x.did, x.blows, Math.max(begin, ...men.map((_, i) => (up[i] ? free[i]! : 0)))), busy = new Set(x.fetches.flatMap((g) => [I(g.by), I(g.on)]));
    let set = ready;
    for (const [i, s] of spots) {
      if (busy.has(i)) continue;
      // With somebody hauling, the other two close in on them, not on where the fight was.
      const g = x.fetches[0], q = g ? at(I(g.on), begin) : null, first = x.blows[0], others = [...spots.keys()].filter((k) => !busy.has(k)).sort((a, b) => at(a, begin).x - at(b, begin).x);
      // Whoever swings first is on the side of the one doing the hauling, not the one being hauled.
      if (g && first && others.length > 1 && others.indexOf(I(first.by)) !== (at(I(g.by), ready).x < at(I(g.on), begin).x ? 0 : 1)) others.reverse();
      const slot = others.indexOf(i);
      const to = q ? { x: q.x + (others.length > 1 ? (slot ? 104 : -112) : at(i, begin).x < q.x ? -112 : 104), y: q.y + (slot ? 6 : -3), dir: 1 as Dir } : s;
      if (q) to.dir = to.x < q.x ? 1 : -1;
      const reach = q ? Math.max(begin, ready - 900) : begin;
      const end = walk(i, reach + (i % 2) * 50, to.x, to.y);
      face(i, end - 90, to.dir); if (!q) set = Math.max(set, end);
    }

    // ── The blows ───────────────────────────────────────────────────────────
    let before = Math.max(ready, set) - 180;
    const over = last && f.verdict!.by === 'floored';
    // ── The boot ────────────────────────────────────────────────────────────
    // The rules put it last. If the fight ends here it goes first, because after that nobody would.
    const boots = (): void => x.boots.forEach((k) => {
      const a = I(k.by), d = I(k.on), p = at(d, before), from = Math.max(free[a]!, before + 350), s = (Math.sign(p.x - at(a, from).x) || 1) as Dir;
      face(a, from, s);
      const there = walk(a, from, p.x - s * 33, p.y + 4), told = bootAtWork(f, k, 'left');
      act(a, { is: 'kick', from: there, to: there + 520 }); go(d, there + 230, there + 400, p.x + s * 7, p.y, true);
      cue(there + 230, 'kick', d, 8, s); pop(there + 240, k.on, told.short, told.good ? 'good' : 'bad'); say(there + 240, told.long, told.good ? 'good' : 'bad');
      before = there + 230;
    });
    if (over) boots();
    x.blows.forEach((b, j) => {
      const a = I(b.by), d = I(b.on), by = men[a]!, on = men[d]!, final = last && j === x.blows.length - 1 && b.floored, move = moveFor(b, on, by, n++), hit = b.hurt > 0;
      const bareD = tracks[d]!.bare < Infinity, { reach } = measureExchange(figures[b.by]!, figures[b.on]!, move);
      const soon = Math.max(before + 430, free[a]! + 60, free[d]! + 60), pa = at(a, soon), pd = at(d, soon);
      let s = (Math.sign(pd.x - pa.x) || 1) as Dir;
      const partner = men.findIndex((m, i) => i !== d && m.side === on.side && up[i]!), tight = x.did[on.side] === 'backs' && partner >= 0;
      if (tight) {
        // Whoever is being swung at comes round to meet it, and the other one goes where they were.
        const pp = at(partner, soon), between = s > 0 ? pp.x < pd.x && pp.x > pa.x : pp.x > pd.x && pp.x < pa.x;
        if (between) { const from = Math.max(soon - 330, free[partner]!, free[d]!); go(d, from, from + 270, pp.x, pp.y); go(partner, from, from + 270, pd.x, pd.y); face(partner, from + 120, s); free[partner] = from + 270; }
      }
      const home = at(d, soon + 300);
      const taken = (side: Dir): boolean => men.some((_, i) => i !== a && i !== d && up[i]! && !(tight && i === partner) && Math.abs(at(i, soon + 300).x - (home.x - side * reach)) < 30 && Math.abs(at(i, soon + 300).y - home.y) < 15);
      const outside = (side: Dir): boolean => Math.abs(home.x - side * reach) > IN;
      if (outside(s) || (taken(s) && !taken(-s as Dir) && !tight && !outside(-s as Dir))) s = -s as Dir;
      const y = clamp(home.y + 3 + (taken(s) ? 16 : 0), FIELD.back, FIELD.front), to = home.x - s * reach, travel = Math.max(230, Math.hypot(to - pa.x, y - pa.y) / RUN);
      const hits = Math.max(soon, Math.max(before, free[a]!) + travel + 60), from = Math.max(free[a]!, hits - travel - 30);
      go(a, from, hits - 40, to, y); face(a, hits - 200, s); face(d, hits - 210, -s as Dir);
      act(a, { is: 'clash', at: hits, from: Math.max(from, hits - 300), to: hits + 375, move, attacking: true });
      act(d, { is: 'clash', at: hits, from: Math.max(free[d]!, hits - 220), to: hits + 340, move, attacking: false });
      free[a] = hits + 330; free[d] = hits + 270;
      const told = blowAtWork(f, x, b, 'left');
      if (told) { pop(hits + 30, b.on, told.short, told.good ? 'good' : 'bad'); say(hits + 30, told.long, told.good ? 'good' : 'bad'); }
      else if (!hit) pop(hits + 30, b.on, move === 'block' ? 'Blocked' : move === 'duck' ? 'Missed' : 'Parried', 'plain');
      cue(hits, !hit ? (move === 'duck' ? 'miss' : move === 'block' ? 'shield' : 'parry') : b.floored ? 'floor' : b.turned ? 'turned' : b.hard ? 'hard' : 'hit', d, 38, s);
      if (hit) {
        tracks[d]!.health.push({ at: hits, left: b.left });
        if (b.hard) stains.push({ at: hits + 330, x: home.x + s * (12 + rng.next() * 16), y: home.y + 3, size: 3 + Math.min(4, b.hurt - 3) });
        slow.push({ at: hits, for: b.floored ? 40 : 20, rate: b.floored ? 0.16 : b.hard ? 0.18 : 0.35 });
      } else if (move !== 'duck') slow.push({ at: hits, for: 14, rate: 0.35 });
      if (b.floored) {
        void bareD;
        fell(d, hits, s, b.hurt, final); pop(hits + 80, b.on, 'Down!', on.side === 'left' ? 'bad' : 'good', told !== null);
        // Their friend sees it.
        if (partner >= 0 && free[partner]! < hits + 200) { const p = at(partner, hits + 200); face(partner, hits + 200, (Math.sign(home.x - p.x) || 1) as Dir); act(partner, { is: 'look', from: hits + 200, to: hits + 620 }); }
      } else if (hit) go(d, hits + 50, hits + 280, home.x + s * (tight ? 3 : Math.min(24, 4 + b.hurt * 3)), home.y, true);
      else if (move === 'duck') go(d, hits - 60, hits + 180, home.x + s * (tight ? 0 : 5), home.y, true);
      if (!final) go(a, hits + 190, hits + 400, to - s * 9, y, true);
      before = hits;
    });

    if (!over) boots();
    t = Math.max(before + 330, ...x.blows.length ? [] : [ready + 300]);
    men.forEach((m, i) => tracks[i]!.wind.push({ at: t, left: x.wind[m.who.id]! }));
  }

  // ── Afterwards ─────────────────────────────────────────────────────────────
  const { winner, by } = f.verdict, end = Math.max(t, ...men.map((_, i) => (up[i] ? free[i]! : 0)));
  // Time is called: each side goes back to its own, and waits to hear.
  if (by === 'judges') men.forEach((m, i) => { if (up[i]) { const dir = facing(m.side), n = men.filter((k, j) => j < i && k.side === m.side && up[j]!).length; walk(i, end + 500, -dir * (58 + n * 46), n ? 12 : -4); face(i, free[i]!, dir); } });
  let settled = end + (by === 'judges' ? 2300 : by === 'yield' ? 500 : 700);
  men.forEach((m, i) => {
    if (!up[i]) return;
    if (m.side === winner) {
      const mate = men.findIndex((k, j) => j !== i && k.side === winner && up[j]!), feeling = f.feeling[winner], p = at(i, settled);
      // Friends turn to each other. Two who aren't speaking find something to look at.
      if (mate >= 0 && feeling) face(i, settled - 60, ((Math.sign(at(mate, settled).x - p.x) || 1) * (feeling === 'friends' ? 1 : -1)) as Dir);
      act(i, { is: 'cheer', from: settled + (rank[i]! * 130), to: Infinity });
    } else if (by === 'judges') act(i, { is: 'slump', from: settled, to: Infinity });
  });
  if (by === 'judges') { say(end + 150, 'Time! It goes to the judges.'); cues.push({ at: end + 100, noise: 'horn', x: 0, y: 0, up: 60, dir: 1, id: men[0]!.who.id }); }
  cues.push({ at: settled, noise: 'cheer', x: 0, y: 0, up: 0, dir: 1, id: men[0]!.who.id });
  if (by !== 'floored') settled += 200;
  const length = settled + 1700;

  // About one fight in eight. It isn't lost.
  const wanders = !o.straight && rng.next() < 0.13, from = 2500 + rng.next() * 3000, dir: Dir = rng.next() < 0.5 ? 1 : -1;
  const goose = wanders ? { from, to: from + 11000, dir, y: FIELD.back - 4, startled: cues.find((c) => (c.noise === 'floor' || c.noise === 'roar') && c.at > from + 1500)?.at ?? Infinity } : null;
  if (goose && goose.startled < goose.to) cues.push({ at: goose.startled + 120, noise: 'goose', x: 0, y: goose.y, up: 8, dir, id: men[0]!.who.id });

  const order = <T extends { at: number }>(all: T[]): T[] => all.sort((a, b) => a.at - b.at);
  return { fight: f, tracks, pops: order(pops), lines: order(lines), cues: order(cues), loose, stains, doing, slow: order(slow), settled, length, goose };
}

// ── Any moment of it ─────────────────────────────────────────────────────────
export interface ManAt extends Spot {
  man: PairMan; dir: Dir;
  /** Off the ground. */
  lift: number;
  as: Bearing | { is: 'fallen'; frame: number };
  health: number; wind: number; down: boolean; bare: boolean; empty: boolean;
  state: State;
}

/** What shows on somebody with this much left. */
export const stateOf = (health: number, full: number, wind: number): State => ({ tired: wind < PAIRS_TUNING.wind.low, hurt: health <= full * 0.25 ? 2 : health <= full * 0.55 ? 1 : 0 });

export function manAt(f: Film, i: number, t: number): ManAt {
  const k = f.tracks[i]!, man = f.fight.men[i]!, p = posAt(k, t), health = stepAt(k.health, t);
  let wind = k.wind[0]!.left;
  for (let j = 1; j < k.wind.length; j++) { const a = k.wind[j - 1]!, b = k.wind[j]!; if (t >= b.at) wind = b.left; else { wind = lerp(a.left, b.left, clamp((t - a.at) / (b.at - a.at), 0, 1)); break; } }
  const state = stateOf(health, man.full, wind), beat = Math.floor(t / (state.tired ? 105 : 190) + i * 3) % 8;
  let act: Act | undefined;
  for (const a of k.acts) if (a.from <= t && t < a.to) act = a;
  const base = { man, x: p.x, y: p.y, dir: dirAt(k, t), lift: 0, health, wind, down: false, bare: t >= k.bare, empty: k.empty.some((e) => e.from <= t && t < e.to), state };
  const guard = (): ManAt => ({ ...base, as: { is: 'guard', beat, ...state } });
  if (act) {
    const ms = t - act.from;
    switch (act.is) {
      case 'clash': return { ...base, as: { is: 'clash', move: act.move, attacking: act.attacking, ms: Math.round((t - act.at) / 25) * 25 || 0 } };
      case 'fall': {
        const air = act.high ? k.moves.find((m) => m.from >= act.from - 1)! : null, fly = air ? air.to - air.from : 0;
        if (ms < fly) return { ...base, down: true, lift: lerp(26, 12, ms / fly) + hop(ms / fly, act.high), as: { is: 'fallen', frame: Math.min(3, Math.floor((ms / fly) * 4)) } };
        const since = ms - fly, frame = since < 90 ? 4 : since < 210 ? 5 : 6 + (Math.floor(since / 200) % (FALL_FRAMES - 6));
        return { ...base, down: true, lift: 12 + (since < 210 ? hop(since / 210, 5) : 0), as: { is: 'fallen', frame } };
      }
      case 'heave': { const u = (ms % 470) / 470; return { ...base, as: { is: 'heave', pull: Math.round((ease(u, 0.15, 0.75) - ease(u, 0.85, 1)) * 5) / 5 } }; }
      case 'rise': return { ...base, as: { is: 'rise', up: Math.round(smooth(ms / (act.to - act.from)) * 6) / 6 } };
      case 'halfway': return { ...base, as: { is: 'rise', up: Math.round(0.45 * Math.sin(Math.PI * 0.62 * clamp(ms / (act.to - act.from), 0, 1)) * 6) / 6 } };
      case 'look': return { ...base, as: { is: 'look' } };
      case 'roar': return { ...base, as: { is: 'roar', frame: Math.floor(ms / 70) % 2 } };
      case 'kick': return { ...base, as: { is: 'kick', out: Math.round((ease(ms, 90, 230) - ease(ms, 300, 500)) * 5) / 5 } };
      case 'yield': return { ...base, as: { is: 'yield', down: ms < 900 ? 0 : Math.round(ease(ms, 1200, 1700) * 5) / 5 } };
      case 'slump': return { ...base, as: { is: 'slump', beat, ...state } };
      case 'cheer': return { ...base, as: { is: 'cheer', frame: Math.floor(ms / 95) % 8 } };
    }
  }
  const m = [...k.moves].reverse().find((x) => x.from <= t), far = m ? Math.hypot(m.bx - m.ax, m.by - m.ay) : 0;
  if (m && t < m.to && !m.pushed && far > 26) {
    const way = (Math.sign(m.bx - m.ax) || base.dir) as Dir, gone = Math.hypot(p.x - m.ax, p.y - m.ay);
    // A few steps back keeps the guard up. Any further and they turn and run.
    if (way !== base.dir && far < 46) return guard();
    return { ...base, dir: way, as: { is: 'run', frame: Math.floor(gone / 6.5) % 8 } };
  }
  return guard();
}

/** Where something loose has got to. */
export function looseAt(l: Loose, t: number): { x: number; y: number; up: number; degrees: number } {
  if (l.what === 'planted') return { x: l.x, y: l.y, up: 24, degrees: 90 };
  const ms = Math.max(0, t - l.at), AIR = 570, a = clamp(ms / AIR, 0, 1), after = ms - AIR, low = l.what === 'helm' ? 11 : 3;
  const bounce = after <= 0 ? 0 : after < 230 ? hop(after / 230, 11) : after < 380 ? hop((after - 230) / 150, 4) : 0;
  const roll = clamp(ms / (AIR + 420), 0, 1), q = 1 - (1 - roll) ** 1.6;
  return { x: l.x + l.vx * q, y: l.y, up: a < 1 ? lerp(l.up, low, a) + hop(a, l.high) : low + bounce, degrees: l.spin * q };
}

/** The same moment with nothing moving: everybody cuts from one stance to the next as things happen. */
export function heldAt(f: Film, i: number, t: number): ManAt {
  const k = f.tracks[i]!, m = manAt(f, i, t), move = [...k.moves].reverse().find((x) => x.from <= t), spot = move ? { x: move.bx, y: move.by } : { x: m.x, y: m.y };
  const as = ((): ManAt['as'] => {
    const b = m.as;
    switch (b.is) {
      case 'clash': return { ...b, ms: 0 };
      case 'fallen': return { is: 'fallen', frame: 6 };
      case 'heave': return { is: 'heave', pull: 0.4 };
      case 'rise': return { is: 'rise', up: 0.5 };
      case 'roar': return { is: 'roar', frame: 0 };
      case 'kick': return { is: 'kick', out: 1 };
      case 'yield': return { is: 'yield', down: b.down > 0.5 ? 1 : 0 };
      case 'cheer': return { is: 'cheer', frame: 3 };
      case 'run': return { is: 'guard', beat: 0, ...m.state };
      case 'guard': case 'slump': return { ...b, beat: 3 };
      default: return b;
    }
  })();
  return { ...m, ...spot, lift: m.down ? 12 : 0, as };
}

/** How fast the film should run at `t`. Slower where it hurts. */
export const paceAt = (f: Film, t: number): number => f.slow.reduce((r, s) => (t >= s.at && t < s.at + s.for ? Math.min(r, s.rate) : r), 1);
