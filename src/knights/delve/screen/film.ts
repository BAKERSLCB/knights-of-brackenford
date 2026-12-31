// src/knights/delve/screen/film.ts — one floor as a film: where all three of them, whatever lives there and what it was sitting on are at
// any moment.
//
// The rules have already decided it (delve.ts). This stages it up front, and everything after that is a plain function of time. A fight
// stops once to ask something, so it can be staged as far as the question, and again with the rest once there is an answer. Nothing before
// the question ever changes, so the second film picks up where the first one stopped. World units are art pixels: x runs right from the
// middle of the room, y is how near the front something is, and heights are up from there.
import { combatAnchors } from '../../../art/knights/combatArt';
import { combatPose, type Exchange as Move } from '../../../art/knights/combatPose';
import { FALL_FRAMES, type Figure } from '../../../art/knights';
import { FOE_SHAPE, FOE_STILL, type FoeArtKind, type FoePose } from '../../../art/knights/delve';
import { hop, lerp } from '../../../art/knights/looseKit';
import { makeRng } from '../../../utils/rng';
import { looseAt, type Dir, type Loose, type Stain } from '../../pairs/screen/film';
import type { Bearing, State } from '../../pairs/screen/poses';
import { DELVE_TUNING } from '../tuning';
import type { Foe, Loot, Trip } from '../types';
import { DOOR_WORDS, ENDS, FETCH, FOE_INFO, RUSH, sayBite, sayBlow, THING_INFO } from '../words';

export type Tone = 'good' | 'bad' | 'plain';
/** Somebody's id, or which of whatever it is. */
export type Who = string | number;
export interface DelvePop { at: number; on: Who; text: string; tone: Tone }
export interface DelveLine { at: number; text: string; tone: Tone }
export type DelveNoise = 'enter' | 'alarm' | 'comes' | 'miss' | 'shield' | 'clang' | 'scrape' | 'shoved' | 'bite' | 'maul' | 'floor' | 'face' | 'glance' | 'crash' | 'roar' | 'rush' | 'thud' | 'helm' | 'drop' | 'swing' | 'cut' | 'deep' | 'kill' | 'topple' | 'net' | 'meat' | 'bread' | 'torch' | 'swap' | 'flee' | 'clap' | 'loot' | 'lift';
/** Something to hear, and to see fly. `dir` is the way it was going. */
export interface DelveCue { at: number; noise: DelveNoise; x: number; y: number; up: number; dir: Dir; on: Who }

type Key = readonly [at: number, to: number];
interface Path { x: Key[]; y: Key[]; faces: { at: number; dir: Dir }[]; health: Key[] }
type ManAct = { is: 'clash'; at: number; move: Move; attacking: boolean } | { is: 'fall'; at: number; land: number } | { is: 'up'; at: number } | { is: 'cheer' | 'roar' | 'guard'; at: number };
interface ManTrack extends Path {
  id: string; acts: ManAct[]; wind: Key[];
  /** From when there is nothing on their head, and nothing in their hands. */
  bare: number; empty: number;
  /** Over somebody's shoulder, from the start. */
  by: string | null; carrying: string | null;
  /** When they are put down, because whoever had them is needed. */
  put: number;
  /** From when the skeletons have hold of them. */
  lifted: number;
  /** Who they all came down for: on the floor by whatever it is sitting on, until this. */
  waits?: number;
}
interface FoeTrack extends Path { lunges: number[]; hits: number[]; /** On its face. */ sprawls: number[]; /** From when it is short of something. */ lost: number; dead: number; held: { by: 'net' | 'meat'; from: number; to: number }[]; gone: number }
export interface Thrown { what: 'net' | 'meat' | 'bread'; at: number; land: number; from: readonly [x: number, y: number, up: number]; to: readonly [x: number, y: number, up: number]; until: number }
/** A tooth, or whatever it was that came off. It lands as a helmet does. */
export type Bit = Omit<Loose, 'what' | 'id' | 'until' | 'rest'> & { what: 'part' | 'tooth' };
export const bitAt = (b: Bit, t: number): ReturnType<typeof looseAt> => looseAt({ ...b, what: 'weapon', id: '', until: Infinity, rest: 0 }, t);
/** Two of the crowd, and who they have come down for. */
export interface Bearers { id: string; at: number; there: number; off: number; x: number; y: number }

export interface DelveFilm {
  foe: Foe; loot: Loot; seed: number;
  /** There is nothing back there: nobody is here for the crowns. */
  bare: boolean;
  /** They got who they came for, so the clapping starts with one of them. */
  got: boolean;
  men: readonly ManTrack[]; pack: readonly FoeTrack[]; full: number;
  pops: readonly DelvePop[]; lines: readonly DelveLine[]; cues: readonly DelveCue[]; loose: readonly Loose[]; stains: readonly Stain[];
  thrown: Thrown | null; torch: { at: number; x: number; y: number; minds: boolean } | null;
  slow: readonly { at: number; for: number; rate: number }[];
  bits: readonly Bit[];
  /** Where it went through the furniture. */
  wrecks: readonly { at: number; x: number; y: number }[];
  /** What the stand gave it, held up. */
  cards: readonly { at: number; marks: readonly number[] }[];
  /** Everything, once: from when they back off to when they meet. */
  rushes: readonly { from: number; at: number }[];
  /** When whatever was in there jumps on to the pile, and when it lands. Never, if they didn't get it. */
  won: { at: number; land: number } | null;
  bearers: readonly Bearers[];
  /** When it stops to ask, if it does. Otherwise when it was settled. */
  asks: number | null; settled: number; length: number;
}

export const HALL = { half: 230, back: -30, front: 34, /** What they've got so far. */ pile: [-176, 22], /** What it is sitting on. */ loot: [168, -16], /** Where somebody who was left here is lying. */ lies: [172, -20] } as const;
export const FOE_ART: Readonly<Record<Foe, FoeArtKind>> = { boar: 'boar', wolves: 'wolf', bear: 'bear', skeletons: 'skeleton', troll: 'troll', dragon: 'dragon', basilisk: 'basilisk', ghost: 'ghost', goose: 'goose' };
/** How close it comes, how far out it can be hit and how high up, and how it goes when it's done for. */
interface Ways { near: number; body: number; up: number; charges?: true; ends: 'dies' | 'bits' | 'topples' | 'leaves' | 'stone' | 'fades' }
const WAYS: Readonly<Record<Foe, Ways>> = {
  boar: { near: 54, body: 45, up: 26, charges: true, ends: 'dies' }, wolves: { near: 44, body: 42, up: 26, ends: 'dies' }, bear: { near: 40, body: 50, up: 40, ends: 'dies' },
  skeletons: { near: 42, body: 20, up: 40, ends: 'bits' }, troll: { near: 46, body: 38, up: 46, ends: 'topples' }, dragon: { near: 104, body: 38, up: 44, ends: 'leaves' },
  basilisk: { near: 52, body: 36, up: 52, ends: 'stone' }, ghost: { near: 34, body: 22, up: 46, ends: 'fades' }, goose: { near: 30, body: 18, up: 16, charges: true, ends: 'leaves' },
};
const INTRO = 1080, /** How long it takes to get up, for somebody who has been thinking about it. */ RISE = 420, HOME = -46, BACK = [[-134, -14], [-172, -4], [-200, 8]] as const, IN = { from: -118, to: 96 } as const, FAR = { from: -120, to: 150 } as const, OFF = 340;
const clamp = (n: number, a = 0, b = 1): number => Math.min(b, Math.max(a, n));
const smooth = (p: number): number => { const t = clamp(p); return t * t * (3 - 2 * t); };

function along(keys: readonly Key[], t: number): number {
  let a = keys[0]!;
  for (const k of keys) { if (t < k[0]) return a[1] + (k[1] - a[1]) * smooth((t - a[0]) / (k[0] - a[0] || 1)); a = k; }
  return a[1];
}
const bound = (keys: readonly Key[], t: number): number => (keys.find((k) => k[0] > t) ?? keys[keys.length - 1]!)[1];
const stepAt = (keys: readonly Key[], t: number): number => { let v = keys[0]![1]; for (const k of keys) { if (k[0] > t) break; v = k[1]; } return v; };
const dirAt = ({ faces }: Path, t: number): Dir => { let d = faces[0]!.dir; for (const f of faces) { if (f.at > t) break; d = f.dir; } return d; };

/** `before` is the trip as they stood at the doors, and `now` is that fight as far as it has got. */
export function filmFloor(before: Trip, now: Trip, figureOf: (id: string) => Figure): DelveFilm {
  const f = now.fight;
  if (before.at !== 'doors' || !f) throw new Error('There is nothing in there to film yet');
  const { foe, loot, crowns } = f.door, k = DELVE_TUNING.foes[foe], way = WAYS[foe], says = FOE_INFO[foe], many = k.pack > 1, rng = makeRng((before.seed * 31 + before.floor * 977) >>> 0);
  const bare = !crowns && loot !== 'supper', pops: DelvePop[] = [], lines: DelveLine[] = [], cues: DelveCue[] = [], loose: Loose[] = [], stains: Stain[] = [], slow: DelveFilm['slow'][number][] = [], bearers: Bearers[] = [], bits: Bit[] = [], wrecks: DelveFilm['wrecks'][number][] = [], cards: DelveFilm['cards'][number][] = [], rushes: DelveFilm['rushes'][number][] = [];
  const first = f.rounds.flatMap((r) => r.acts).find((a) => a.is === 'swap' || a.is === 'step'), opener = first && 'from' in first ? first.from : f.front;
  // On the last floor of going back for somebody there is one more in there than came in.
  const there = now.party.filter((d) => !before.party.some((o) => o.who.id === d.who.id)), everybody = [...before.party, ...there], nameOf = (id: string): string => everybody.find((d) => d.who.id === id)!.who.name;

  // Whoever is on the floor already comes in over somebody's shoulder.
  const lame = before.party.filter((d) => d.health <= 0).map((d) => d.who.id), rest = before.party.filter((d) => d.health > 0 && d.who.id !== opener).map((d) => d.who.id);
  const men: ManTrack[] = before.party.map(({ who: { id }, health, wind }) => {
    const slot = id === opener ? null : BACK[Math.max(0, rest.indexOf(id))]!, by = lame.includes(id) ? (rest[lame.indexOf(id)] ?? null) : null, late = slot ? 160 + rest.indexOf(id) * 120 : 0;
    return { id, x: [[0, -262 - late * 0.12], [720 + late, slot ? slot[0] : HOME]], y: [[0, slot ? slot[1] : 2]], faces: [{ at: 0, dir: 1 }], health: [[0, health]], acts: [], wind: [[0, wind]], bare: by ? 0 : Infinity, empty: by ? 0 : Infinity, by, carrying: lame[rest.indexOf(id)] ?? null, put: Infinity, lifted: Infinity };
  });
  for (const { who: { id }, wind } of there) men.push({ id, x: [[0, HALL.lies[0]]], y: [[0, HALL.lies[1]]], faces: [{ at: 0, dir: -1 }], health: [[0, DELVE_TUNING.fetch.health]], acts: [{ is: 'fall', at: -2000, land: -1500 }], wind: [[0, wind]], bare: 0, empty: Infinity, by: null, carrying: null, put: Infinity, lifted: Infinity, waits: Infinity });
  const man = (id: string): ManTrack => men.find((m) => m.id === id)!;
  const stood = many ? [44, 80, 112] : [foe === 'dragon' ? 84 : 66];
  const pack: FoeTrack[] = f.pack.map((_, i) => ({ x: [[0, stood[i]! + 44], [480 + i * 100, stood[i]! + 44], [INTRO - 80, stood[i]!]], y: [[0, many ? [0, -10, 9][i]! : 0]], faces: [{ at: 0, dir: -1 }], health: [[0, k.health]], lunges: [], hits: [], sprawls: [], lost: Infinity, dead: Infinity, held: [], gone: Infinity }));
  let thrown: Thrown | null = null, torch: DelveFilm['torch'] = null, front = man(opener), won: DelveFilm['won'] = null;
  const busy = pack.map(() => 0), reachOf = (id: string): number => { const fig = figureOf(id); return combatAnchors(fig, combatPose(fig, 'block', true, 0)).edge[0]; };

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
  const pathOf = (on: Who): Path => (typeof on === 'string' ? man(on) : pack[on]!);
  const cue = (at: number, noise: DelveNoise, on: Who, up = 30, dir: Dir = 1): void => { const p = pathOf(on); cues.push({ at, noise, x: along(p.x, at), y: along(p.y, at), up, dir, on }); };
  const heard = new Set<string>(), said = new Map<string, number>(), times = (key: string): number => { const n = said.get(key) ?? 0; said.set(key, n + 1); return n; }, toneOf = (good: boolean | null): Tone => (good === null ? 'plain' : good ? 'good' : 'bad');
  /** Nothing is funny twice in one fight. */
  const say = (at: number, text: string, tone: Tone = 'plain'): void => { if (text && !heard.has(text)) { heard.add(text); lines.push({ at, text, tone }); } };
  const side = (i: number): Dir => (endOf(pack[i]!) < endOf(front) ? -1 : 1), back = (d: Dir): Dir => (d === 1 ? -1 : 1), live = (i: number): boolean => pack[i]!.dead === Infinity && pack[i]!.gone === Infinity;
  /** Whoever they had over their shoulder goes on the floor, carefully. */
  const setDown = (m: ManTrack, at: number): void => { if (!m.carrying) return; const load = man(m.carrying); if (load.put < Infinity) return; load.put = at; const x = endOf(m) - 8; load.x.push([at, x], [at + 1, x]); load.y.push([at, -16], [at + 1, -16]); };
  const waiting = (m: ManTrack): boolean => m.waits === Infinity;
  const getUp = (m: ManTrack, at: number): number => { m.waits = at; m.acts.push({ is: 'up', at }, { is: 'guard', at: at + RISE }); return at + RISE; };
  /** Out through the far wall, or wherever it goes. */
  const leave = (i: number, at: number, long: number): void => { const b = pack[i]!; face(b, at, 1); go(b, at + 60, at + 60 + long, OFF); b.gone = at + 60 + long; for (const h of b.held) h.to = Math.min(h.to, at); };

  if (f.door.alert) cue(20, 'alarm', 0);
  cues.push({ at: 60, noise: 'enter', x: 60, y: 0, up: 30, dir: 1, on: 0 });
  if (f.door.alert) say(160, `${DOOR_WORDS.rang} ${says.shows}`, 'bad');
  else say(160, says.shows);

  let t = INTRO;
  for (const r of f.rounds) {
    let clock = t;
    for (const a of r.acts) {
      if (a.is === 'swap' || a.is === 'step') {
        // ── Somebody else ──────────────────────────────────────────────────
        const next = man(a.to);
        if (waiting(next)) {
          // They were behind it all along. Up, and round the front of it.
          const at = clock + (a.is === 'step' ? 260 : 20), up = getUp(next, at), [bx, by] = BACK.find(([x]) => !men.some((m) => m !== front && !m.by && !waiting(m) && endOf(m) === x)) ?? BACK[2];
          if (a.is === 'swap') { face(front, at, -1); go(front, at, at + 480, bx, by); face(front, at + 490, 1); front.acts.push({ is: 'guard', at }); }
          go(next, up, up + 260, 96, 26); go(next, up + 260, up + 620, HOME, 6); face(next, up + 640, 1);
          cue(up, 'swap', a.to); say(at + 40, FETCH.upLine(nameOf(a.to)), 'good');
          front = next; clock = up + 560; continue;
        }
        const slot = [endOf(next), next.y[next.y.length - 1]![1]] as const, at = clock + (a.is === 'step' ? 260 : 20);
        if (a.is === 'swap') { face(front, at, -1); go(front, at, at + 480, slot[0], slot[1]); face(front, at + 490, 1); front.acts.push({ is: 'guard', at }); }
        setDown(next, at); go(next, at + 40, at + 440, a.is === 'step' ? clamp(endOf(front) + 34, IN.from, HOME) : HOME, 3); face(next, at, 1); next.acts.push({ is: 'guard', at });
        cue(at + 40, 'swap', a.to); say(at + 40, a.is === 'swap' ? `${nameOf(a.to)} goes in.` : `${nameOf(a.to)} steps over them.`);
        next.wind.push([at, next.wind[next.wind.length - 1]![1]]);
        front = next; clock = at + (a.is === 'step' ? 460 : 120);
      } else if (a.is === 'use') {
        // ── Something from the shed ────────────────────────────────────────
        const { thing } = a, on = pack.findIndex((_, i) => live(i)), b = pack[on]!, s = side(on), kx = endOf(front), rounds = k.stops[thing] ?? DELVE_TUNING.puzzled;
        if (thing === 'torch') { const at = clock + 310, x = kx + 28 * s; front.acts.push({ is: 'clash', at, move: 'bash', attacking: true }); torch = { at, x, y: 12, minds: a.works }; cues.push({ at, noise: 'torch', x, y: 12, up: 24, dir: s, on }); for (const [i, p] of pack.entries()) if (live(i)) { if (a.works) go(p, at + 60, at + 340, clamp(endOf(p) + 24, FAR.from, FAR.to)); busy[i] = r.number + rounds - 1; } clock = at + 300; }
        else {
          const what = thing as Thrown['what'], land = clock + 540, by = b.y[b.y.length - 1]![1], mid = kx + 62 * s, eats = a.works && what !== 'net';
          face(front, clock, s); front.acts.push({ is: 'clash', at: clock + 310, move: 'bash', attacking: true });
          thrown = { what, at: clock + 270, land, from: [kx + 14 * s, 2, 46], to: what === 'net' ? [endOf(b), by, 24] : [mid, 8, 4], until: what === 'net' && !a.works ? land + 900 : Infinity };
          cue(land, what, on, 10);
          pack.forEach((p, i) => {
            if (!live(i)) return;
            if (eats) { face(p, land + 60, back(s)); go(p, land + 40 + i * 40, land + 280, mid + s * (FOE_SHAPE[FOE_ART[foe]].front - 6 + i * 26), 4 - i * 9); }
            if (a.works) p.held.push({ by: what === 'net' ? 'net' : 'meat', from: what === 'net' ? land : land + 280, to: Infinity });
            busy[i] = r.number + rounds - 1;
          });
          clock = land + (eats ? 340 : 220);
        }
        pops.push({ at: clock - 180, on, text: a.works ? (thing === 'net' ? 'Got it' : thing === 'torch' ? 'It minds' : 'Dinner') : 'Puzzled', tone: a.works ? 'good' : 'plain' });
        if (!a.works) say(clock - 180, THING_INFO[thing].fails);
      } else if (a.is === 'flee') {
        const from = clock + 200; cue(from, 'flee', a.by); say(from, foe === 'goose' ? 'That’s all it wanted.' : says.done(nameOf(front.id)), 'good'); leave(a.by, from + (foe === 'goose' ? 400 : 0), foe === 'goose' ? 1700 : 900); clock = from + 420; if (foe === 'goose') score(from + 700, true);
      } else if (a.is === 'rush') {
        // ── Everything, once ───────────────────────────────────────────────
        const all = pack.map((_, i) => i).filter(live), kx = endOf(front), set = clock + 430, off = set + (a.last ? 420 : 240), hits = off + 430, meet = clamp(kx + 24, -60, 10);
        say(clock + 60, a.last ? RUSH.last : RUSH.goes(nameOf(front.id))); rushes.push({ from: clock, at: hits });
        go(front, clock + 20, set, IN.from + 12, 4); front.acts.push({ is: 'guard', at: clock }, { is: 'roar', at: set }, { is: 'guard', at: off }); face(front, clock, 1); cue(set, 'roar', all[0]!, 40, -1);
        go(front, off, hits - 40, meet, 4); front.acts.push({ is: 'clash', at: hits, move: 'strike', attacking: true });
        all.forEach((i, n) => { const b = pack[i]!; face(b, clock, -1); for (const h of b.held) h.to = Math.min(h.to, clock); go(b, clock + 20, set, clamp(118 + n * 16, 0, FAR.to), many ? [3, -10, 9][n]! : 0); go(b, off, hits, meet + way.near + n * 24); b.lunges.push(hits); });
        slow.push({ at: hits - 150, for: 150, rate: 0.45 }, { at: hits, for: 40, rate: 0.08 }); cue(hits, 'rush', a.won ? all[0]! : front.id, 38, a.won ? 1 : -1);
        if (a.won) {
          say(hits + 30, says.done(nameOf(front.id)), 'good'); all.forEach((i, n) => { pack[i]!.health.push([hits + n * 90, 0]); pack[i]!.hits.push(hits + n * 90); if (!n && pack.every((b) => b.lost === Infinity)) losePart(i, hits, 1); die(i, hits + n * 90, 1); }); go(front, hits + 60, hits + 420, meet + 34, 4); score(hits + 420, true); clock = hits + 520;
        } else {
          say(hits + 30, says.down(nameOf(front.id)), 'bad'); front.health.push([hits, 0]); all.forEach((i) => { const b = pack[i]!; if (a.left[i]! < stepAt(b.health, hits)) { b.hits.push(hits); b.health.push([hits, a.left[i]!]); } }); fell(front, hits, -1, all[0]!); clock = hits + 560;
        }
      } else if (a.is === 'bite') {
        // ── It comes ───────────────────────────────────────────────────────
        const i = a.by, b = pack[i]!, s = side(i), again = r.acts.indexOf(a) > 0 && r.acts[r.acts.indexOf(a) - 1]!.is === 'bite';
        // A second wolf or skeleton can be right across the room. Allow its run-up before the snap.
        const kx = endOf(front), bx = endOf(b), near = way.near + (many ? 0 : 2), to = clamp(kx + s * near, FAR.from - 40, FAR.to + 40);
        const ready = Math.max(clock + 20, b.x[b.x.length - 1]![0] + 1), from = kx + s * (near + 26);
        const hits = Math.max(clock + (foe === 'bear' || foe === 'troll' ? 620 : again ? 400 : 540), front.x[front.x.length - 1]![0] + 40,
          ready + (way.charges ? 460 : 300 + Math.ceil(Math.abs(from - bx))));
        const sword = everybody.find((d) => d.who.id === front.id)!.who.weapon.kind === 'sword', { how } = a, out = (by: number): void => go(b, hits + 60, hits + 340, clamp(kx + s * (near + by), FAR.from, FAR.to));
        if (way.charges) { go(b, ready, hits - 420, clamp(bx + s * 14, FAR.from, FAR.to), 1); go(b, hits - 410, hits - 10, to); }
        else { go(b, ready, hits - 300, from, 1); go(b, hits - 290, hits, to); }
        face(b, hits - 460, back(s)); face(front, hits - 460, s); b.lunges.push(hits); cue(hits - 400, 'comes', i, 30, back(s));
        front.acts.push({ is: 'clash', at: hits, move: how === 'clang' ? 'block' : how === 'dodge' || how === 'miss' ? 'duck' : how === 'scrape' ? 'parry' : 'strike', attacking: false });
        cue(hits, a.floored ? 'floor' : ({ maul: 'maul', bite: 'bite', scrape: 'scrape', shove: 'shoved', clang: sword ? 'shield' : 'clang', dodge: 'miss', miss: 'miss' } as const)[how], front.id, 36, back(s));
        const word = sayBite(foe, a, times); pops.push({ at: hits + 30, on: how === 'miss' ? i : front.id, text: word.text, tone: toneOf(word.good) });
        if (a.floored) say(hits + 30, says.down(nameOf(front.id)), 'bad'); else if (how === 'maul') say(hits + 30, says.hard, 'bad');
        if (how === 'shove' || how === 'clang') front.wind.push([hits, front.wind[front.wind.length - 1]![1]], [hits + 120, Math.max(0, front.wind[front.wind.length - 1]![1] - DELVE_TUNING.bite[how])]);
        if (a.back) { b.health.push([hits + 40, stepAt(b.health, hits) - a.back]); b.hits.push(hits + 40); }
        if (a.hurt) front.health.push([hits, a.left]);
        if (a.floored) { slow.push({ at: hits, for: 44, rate: 0.12 }); splash(kx, back(s), hits, 5); fell(front, hits, back(s), i); clock = hits + 560; continue; }
        switch (how) {
          case 'maul':
            slow.push({ at: hits, for: 34, rate: 0.14 }); splash(kx, back(s), hits, 4); tooth(kx, hits, back(s));
            if (front.bare === Infinity) { front.bare = hits + 20; loose.push({ what: 'helm', id: front.id, at: hits + 20, until: Infinity, x: kx, y: 8, up: 50, vx: back(s) * (46 + rng.next() * 34), high: 38, spin: s * 540, rest: 0, dir: s }); cue(hits + 590, 'helm', front.id, 2, back(s)); }
            go(front, hits + 20, hits + 240, clamp(kx - s * 28, IN.from, IN.to)); out(20); clock = hits + 250; break;
          case 'bite': slow.push({ at: hits, for: 22, rate: 0.3 }); if (a.hurt > 3) splash(kx, back(s), hits, 1); go(front, hits + 20, hits + 200, clamp(kx - s * 11, IN.from, IN.to)); out(24); clock = hits + 180; break;
          case 'scrape': go(front, hits + 20, hits + 180, clamp(kx - s * 5, IN.from, IN.to)); out(24); clock = hits + 140; break;
          // Into whoever is behind them, who puts them back.
          case 'shove': { const far = clamp(kx - s * 62, -112, IN.to), pal = men.find((m) => m !== front && m.by === null && !m.carrying && m.empty === Infinity && Math.abs(endOf(m) - far) < 60); slow.push({ at: hits, for: 16, rate: 0.4 }); go(front, hits + 10, hits + 230, far); out(10); cue(hits + 230, 'thud', front.id, 2, back(s)); if (pal) say(hits + 230, `${nameOf(pal.id)} puts them back.`); clock = hits + 260; break; }
          case 'clang': slow.push({ at: hits, for: 26, rate: 0.25 }); if (a.back) tooth(kx + s * near * 0.6, hits, s); go(front, hits + 20, hits + 180, clamp(kx - s * 7, IN.from, IN.to)); out(34); clock = hits + 170; break;
          case 'dodge': b.sprawls.push(hits + 40); go(b, hits + 10, hits + 160, to - s * 8, 8); cue(hits + 190, 'face', i, 2, back(s)); clock = hits + 230; break;
          case 'miss': out(20); clock = hits + 130;
        }
      } else if (a.is === 'blow') {
        // ── And they swing ─────────────────────────────────────────────────
        const b = pack[a.on]!, s = side(a.on), { how } = a, tied = busy[a.on]! >= r.number, hits = Math.max(clock + 470, front.x[front.x.length - 1]![0] + 300, (b.sprawls[b.sprawls.length - 1] ?? 0) + 420), reach = how === 'shove' ? way.body + 22 : reachOf(front.id) + way.body, want = endOf(b) - s * (reach - (tied ? 16 : 11)), to = clamp(want, IN.from, IN.to);
        go(front, clock + 40, hits - 50, to); face(front, clock + 60, s);
        // If they can't get that far, it comes to them.
        if (Math.abs(to - want) > 4) go(b, clock + 60, hits - 60, to + s * (reach - 11));
        face(b, hits - 380, back(s)); front.acts.push({ is: 'clash', at: hits, move: how === 'shove' ? 'bash' : how === 'miss' ? 'duck' : how === 'glance' ? 'parry' : 'block', attacking: true });
        cue(hits, how === 'miss' ? 'swing' : how === 'glance' ? 'glance' : how === 'shove' ? 'shoved' : a.killed ? 'kill' : how, a.on, way.up, s);
        const over = a.killed && pack.every((_, j) => j === a.on || !live(j)), word = sayBlow(foe, a, times); pops.push({ at: hits + 30, on: how === 'miss' ? front.id : a.on, text: word.text, tone: toneOf(word.good) });
        clock = hits + 180;
        if (a.hurt) {
          b.hits.push(hits); b.health.push([hits, a.left]); slow.push({ at: hits, for: a.killed ? 40 : how === 'deep' ? 32 : 18, rate: a.killed || how === 'deep' ? 0.14 : 0.4 });
          if ((how === 'deep' || a.killed) && ['dies', 'topples'].includes(way.ends)) stains.push({ at: hits + 340, x: endOf(b) + s * 6, y: 4, size: a.killed ? 11 : 6 });
          if (a.off) { losePart(a.on, hits, s); say(hits + 40, over ? says.done(nameOf(front.id)) : says.off, 'good'); if (!over) { slow.push({ at: hits + 40, for: 240, rate: 0.5 }); score(hits + 480, false); clock += 120; } }
          else if (over) say(hits + 30, says.done(nameOf(front.id)), 'good'); else if (how === 'deep') say(hits + 30, says.deep, 'good');
          if (a.killed) die(a.on, hits, s);
          // Through whatever it has back there.
          else if (how === 'shove' && s > 0) { const wall = clamp(endOf(b) + 90, 120, FAR.to + 6); go(b, hits + 10, hits + 270, wall, -14); cue(hits + 270, 'crash', a.on, 20, 1); wrecks.push({ at: hits + 270, x: wall + 22, y: -20 }); if (!a.off) say(hits + 300, says.crash, 'good'); score(hits + 620, false); clock = hits + 420; }
          else if (!tied) go(b, hits + 20, hits + 200, clamp(endOf(b) + s * (how === 'deep' ? 22 : how === 'cut' ? 10 : 5), FAR.from, FAR.to));
        } else if (!tied) go(b, hits + 20, hits + 180, clamp(endOf(b) + s * 8, FAR.from, FAR.to));
      }
    }
    // ── Everybody gets their breath, and their distance ──────────────────────
    const over = f.end !== null && r === f.rounds[f.rounds.length - 1], end = clock + (over ? 220 : 230);
    if (!over) {
      const order = pack.map((_, i) => i).filter(live), x = clamp(endOf(front) + (HOME - endOf(front)) * 0.6, IN.from + 8, IN.to - 30);
      if (front.health[front.health.length - 1]![1] > 0) go(front, clock + 20, end, x, 2);
      for (const i of order) {
        if (busy[i]! > r.number) continue;
        const b = pack[i]!, n = order.indexOf(i), gap = foe === 'dragon' ? 118 : foe === 'goose' ? 66 : 94, to = clamp(x + (many ? [76, 106, 134][n]! : gap), FAR.from, FAR.to);
        go(b, clock + 40, end, to, many ? [3, -10, 9][n]! : 0); face(b, end - 40, -1);
      }
    }
    pack.forEach((b, i) => { if (busy[i] === r.number) for (const h of b.held) h.to = Math.min(h.to, end); });
    front.wind.push([end, r.wind]); t = end;
  }
  for (const b of pack) for (const h of b.held) h.to = Math.min(h.to, b.dead);
  const last = thrown as Thrown | null;
  if (last && last.until === Infinity) last.until = Math.max(last.land + 900, ...pack.flatMap((b) => b.held.map((h) => h.to)));

  // ── Afterwards ─────────────────────────────────────────────────────────────
  let settled = t, length = t;
  if (f.end === 'beaten') {
    settled = t + 260; const up = men.filter((m) => m.by === null && !waiting(m) && m.health[m.health.length - 1]![1] > 0);
    up.forEach((m, i) => { if (!m.carrying) m.acts.push({ is: 'cheer', at: settled + i * 120 }); });
    cues.push({ at: settled, noise: 'clap', x: 0, y: 0, up: 0, dir: 1, on: 0 });
    won = { at: settled + 260, land: settled + 860 }; if (!bare) cues.push({ at: won.land, noise: 'loot', x: HALL.pile[0], y: HALL.pile[1], up: 10, dir: -1, on: 0 });
    if (crowns) pops.push({ at: won.land, on: 'pile', text: `+${crowns}`, tone: 'good' }); length = settled + 1500;
    for (const m of men) if (waiting(m)) { const at = getUp(m, settled + 200); go(m, at, at + 760, 104, 8); }
  } else if (f.end === 'lost') {
    // Quite gently.
    settled = t + 900; say(settled + 200, now.fetch ? FETCH.down(now.fetch.who.name) : before.pile ? ENDS.carriedAbout : ENDS.carriedEmpty); cues.push({ at: settled, noise: 'clap', x: 0, y: 0, up: 0, dir: 1, on: 0 });
    pack.forEach((b, i) => { if (live(i)) go(b, t + 500, t + 1500, 120 + i * 30, -18 + i * 5); });
    men.forEach((m) => setDown(m, t));
    // Whoever was here already stays here.
    men.filter((m) => m.waits === undefined).forEach((m, i) => {
      const at = settled + 300 + i * 420, there = at + 1150, x = endOf(m), y = m.y[m.y.length - 1]![1]; m.lifted = there;
      go(m, there + 420, there + 2700, x - 330, y); bearers.push({ id: m.id, at, there, off: there + 2700, x, y }); cues.push({ at: there + 60, noise: 'lift', x, y, up: 12, dir: -1, on: m.id });
    });
    length = settled + 4700;
  }
  if (f.end) for (const l of loose) l.until = Infinity;

  /** That's the end of it. */
  function die(i: number, at: number, s: Dir): void {
    const b = pack[i]!;
    if (way.ends === 'leaves') { leave(i, at + 460, foe === 'goose' ? 1900 : 1000); cue(at + 480, 'flee', i); return; }
    b.dead = at; if (way.ends !== 'fades') cue(at + (way.ends === 'topples' ? 620 : 400), way.ends === 'topples' ? 'topple' : 'thud', i, 2, s); slow.push({ at: at + 50, for: 110, rate: 0.35 });
  }
  /** Something of its comes off, and stays on the floor. */
  function losePart(i: number, at: number, s: Dir): void { const b = pack[i]!; b.lost = at; bits.push({ what: 'part', at: at + 20, x: along(b.x, at) - s * 8, y: 12, up: way.up + 14, vx: -s * (26 + rng.next() * 26), high: 44, spin: -s * 720, dir: s }); cue(at + 590, 'drop', i, 2, s); }
  function tooth(x: number, at: number, s: Dir): void { bits.push({ what: 'tooth', at: at + 10, x, y: 10 + rng.next() * 8, up: 40, vx: s * (24 + rng.next() * 40), high: 30, spin: s * 720, dir: s }); }
  /** A bad one gets everywhere. */
  function splash(x: number, s: Dir, at: number, n: number): void { for (let j = 0; j < n; j++) stains.push({ at: at + 200 + j * 40, x: x + s * (6 + j * 9 + rng.next() * 8), y: -4 + rng.next() * 18, size: Math.max(2, 6 - j) }); }
  /** What the stand makes of it. There are three judges, and one of them gives everything a four. Nobody is marked for being hurt. */
  function score(at: number, big: boolean): void { const was = cards[cards.length - 1]; if (was && at - was.at < 2200) return; const m = (): number => Math.min(10, (big ? 8 : 6) + Math.floor(rng.next() * 3)); cards.push({ at, marks: foe === 'goose' && !big ? [10, 10, 10] : [m(), m(), 4] }); }
  function fell(m: ManTrack, at: number, s: Dir, i: number): void {
    const kx = endOf(m), land = at + 440, others = men.filter((o) => o.empty < Infinity).length, x = clamp(kx + s * (44 - 36 * others), -150, 140), y = -6 - 5 * others;
    go(m, at + 30, land, x, y); go(m, land + 1, land + 200, x + s * 6, y); m.acts.push({ is: 'fall', at: at + 30, land }); m.bare = Math.min(m.bare, at + 30); const had = m.bare === at + 30; m.empty = at + 30;
    if (had) loose.push(
      { what: 'helm', id: m.id, at: at + 30, until: Infinity, x: kx, y: y + 6, up: 48, vx: s * (54 + rng.next() * 30), high: 34, spin: -s * 540, rest: 0, dir: back(s) }); loose.push(
      { what: 'weapon', id: m.id, at: at + 30, until: Infinity, x: kx - s * 14, y: y + 10, up: 30, vx: -s * (18 + rng.next() * 18), high: 24, spin: s * 540, rest: 0, dir: back(s) },
    );
    cue(land, 'thud', m.id, 2, s); if (had) cue(at + 600, 'helm', m.id, 2, s); cue(at + 640, 'drop', m.id, 2, s);
    stains.push({ at: land + 120, x: x + s * 18, y: y + 2, size: 9 }); slow.push({ at: at + 50, for: 280, rate: 0.3 });
    go(pack[i]!, at + 200, at + 620, clamp(kx - s * (way.near + 12), FAR.from, FAR.to));
  }

  const order = <T extends { at: number }>(all: T[]): T[] => all.sort((a, b) => a.at - b.at);
  return { foe, loot, bare, got: there.length > 0 && f.end === 'beaten', seed: before.seed, men, pack, full: k.health, pops: order(pops), lines: order(lines), cues: order(cues), loose, stains, thrown, torch, slow: order(slow), bits, wrecks, cards, rushes, won, bearers, asks: f.asked === 'now' && !f.end ? t : null, settled, length };
}

// ── Any moment of it ─────────────────────────────────────────────────────────
export interface ManNow {
  id: string; x: number; y: number; dir: Dir; lift: number; as: Bearing | { is: 'fallen'; frame: number };
  health: number; wind: number; down: boolean; bare: boolean; state: State;
  /** Whose shoulder they are over, and who is over theirs. */
  by: string | null; carrying: string | null;
}
export interface FoeNow { x: number; y: number; dir: Dir; pose: FoePose; health: number; down: boolean; there: boolean; /** Going, for a ghost. 1 is all of it. */ fade: number }

export const stateOf = (health: number, wind: number): State => ({ tired: wind < DELVE_TUNING.wind.low, hurt: health <= DELVE_TUNING.health * 0.25 ? 2 : health <= DELVE_TUNING.health * 0.55 ? 1 : 0 });

/** `calm` is the same moment with nothing moving: everybody cuts from one stance to the next as things happen. `waited` is how long it has
 *  been stopped for, so that they still breathe. */
export function manAt(f: DelveFilm, id: string, t: number, calm = false, waited = 0): ManNow {
  const k = f.men.find((m) => m.id === id)!;
  if (k.by && t < k.put) { const c = manAt(f, k.by, t, calm); return { ...c, id, lift: 50, as: { is: 'fallen', frame: 6 }, health: 0, wind: 0, down: true, bare: true, by: k.by, carrying: null }; }
  const at = <K>(moves: (keys: readonly Key[], t: number) => K, keys: readonly Key[]): K => moves(keys, t), x = at(calm ? bound : along, k.x), y = at(calm ? bound : along, k.y), health = stepAt(k.health, t), wind = at(calm ? stepAt : along, k.wind), state = stateOf(health, wind);
  const base = { id, x, y, dir: dirAt(k, t), lift: 0, health, wind, down: false, bare: t >= k.bare, state, by: null, carrying: k.carrying && t < f.men.find((m) => m.id === k.carrying)!.put ? k.carrying : null }, beat = calm ? 3 : Math.floor((t + waited) / (state.tired ? 105 : 190) + id.length) % 8;
  let clash: Extract<ManAct, { is: 'clash' }> | undefined, last: ManAct | undefined;
  for (const a of k.acts) { if (a.is === 'clash') { if (t >= a.at - 300 && t < a.at + 375 && (!clash || Math.abs(t - a.at) < Math.abs(t - clash.at))) clash = a; } else if (a.at <= t) last = a; }
  if (last?.is === 'fall' || t >= k.put || t >= k.lifted) {
    if (t >= k.lifted) { const u = calm ? 1 : smooth((t - k.lifted - 60) / 360); return { ...base, down: true, lift: lerp(12, 40, u) + (calm || u < 1 ? 0 : Math.abs(Math.sin(t / 150)) * 2), as: { is: 'fallen', frame: 6 } }; }
    if (last?.is !== 'fall') return { ...base, down: true, lift: 12, as: { is: 'fallen', frame: 6 } };
    const fall = last as Extract<ManAct, { is: 'fall' }>, fly = fall.land - fall.at, ms = t - fall.at, since = ms - fly;
    if (calm) return { ...base, down: true, lift: 12, as: { is: 'fallen', frame: 6 } };
    if (since < 0) return { ...base, down: true, lift: lerp(26, 12, ms / fly) + hop(ms / fly, 26), as: { is: 'fallen', frame: Math.min(3, Math.floor((ms / fly) * 4)) } };
    return { ...base, down: true, lift: 12 + (since < 210 ? hop(since / 210, 5) : 0), as: { is: 'fallen', frame: since < 90 ? 4 : since < 210 ? 5 : 6 + (Math.floor(since / 200) % (FALL_FRAMES - 6)) } };
  }
  if (last?.is === 'up') return { ...base, as: { is: 'rise', up: calm ? 1 : Math.round(clamp((t - last.at) / RISE) * 6) / 6 } };
  if (last?.is === 'cheer') return { ...base, as: { is: 'cheer', frame: calm ? 3 : Math.floor((t - last.at) / 95) % 8 } };
  if (clash) return { ...base, as: { is: 'clash', move: clash.move, attacking: clash.attacking, ms: calm ? 0 : Math.round((t - clash.at) / 25) * 25 || 0 } };
  if (last?.is === 'roar') return { ...base, as: { is: 'roar', frame: calm ? 0 : Math.floor((t - last.at) / 90) % 4 } };
  const speed = calm ? 0 : along(k.x, t + 20) - along(k.x, t - 20);
  if (speed * base.dir > 2) return { ...base, as: { is: 'run', frame: ((Math.floor((x * base.dir) / 6.5) % 8) + 8) % 8 } };
  return { ...base, as: base.carrying ? { is: 'rise', up: 0.92 } : { is: 'guard', beat, ...state } };
}

export function foeAt(f: DelveFilm, i: number, t: number, calm = false, waited = 0): FoeNow {
  const b = f.pack[i]!, kind = FOE_ART[f.foe], ends = WAYS[f.foe].ends, x = calm ? bound(b.x, t) : along(b.x, t), y = calm ? bound(b.y, t) : along(b.y, t), dir = dirAt(b, t), health = stepAt(b.health, t), down = t >= b.dead;
  const rush = b.lunges.reduce<number | null>((n, at) => (t >= at - 460 && t < at + 400 && (n === null || Math.abs(t - at) < Math.abs(n)) ? t - at : n), null), since = b.hits.reduce((n, at) => (at <= t ? t - at : n), Infinity);
  const v = calm ? 0 : along(b.x, t + 20) - along(b.x, t - 20), idle = calm ? 0 : Math.sin((t + waited) / 380 + i * 2);
  const p: FoePose = { ...FOE_STILL, gait: (x * dir) / FOE_SHAPE[kind].stride, amp: clamp(Math.abs(v) / 2.4), idle, hurt: since < 260, blink: !calm && Math.floor(t / 170 + i * 7) % 19 === 0, bloody: 1 - health / f.full, held: b.held.find((h) => t >= h.from && t < h.to)?.by ?? null, lost: t >= b.lost };
  const out = { x, y, dir, health, down, there: t < b.gone, fade: 1 };
  if (down) {
    const long = ends === 'topples' ? 640 : ends === 'fades' ? 1300 : 420, u = calm ? 1 : clamp((t - b.dead) / long);
    if (ends === 'fades') return { ...out, y, there: u < 1, fade: 1 - u, pose: { ...p, hurt: true, up: u } };
    // It takes a moment to notice.
    return { ...out, pose: { ...FOE_STILL, lost: p.lost, dead: ends === 'topples' ? clamp((u - 0.25) / 0.75) ** 2 : ends === 'stone' ? (u > 0.45 ? 1 : 0) : smooth(u), hurt: ends === 'topples' && u < 0.25, bloody: 1 } };
  }
  if (rush !== null) { const d = calm ? 0 : rush; p.up = d < 0 ? smooth((d + 460) / 310) : 1 - smooth((d - 60) / 320); p.snap = d < -110 ? 0 : d < 0 ? smooth((d + 110) / 110) : 1 - smooth((d - (f.foe === 'dragon' ? 170 : 90)) / 240); }
  // On its face, and up again.
  const fell = b.sprawls.find((at) => t >= at && t < at + 620);
  if (fell !== undefined) { const u = t - fell; p.dead = 0.38 * (calm ? 1 : u < 130 ? smooth(u / 130) : 1 - smooth((u - 330) / 290)); p.up = p.snap = 0; p.hurt = true; }
  return { ...out, pose: p };
}

/** Where a thing has got to. `over` runs from 0 in the hand to 1 on whatever it was thrown at. */
export function thrownAt({ at, land, from, to }: Thrown, t: number, calm = false): { x: number; y: number; up: number; over: number } {
  const p = calm ? 1 : clamp((t - at) / (land - at));
  return { x: lerp(from[0], to[0], p), y: lerp(from[1], to[1], p), up: lerp(from[2], to[2], p) + 26 * Math.sin(Math.PI * p), over: p };
}
/** What it was sitting on: still there, on its way over, or gone. */
export function lootAt(f: DelveFilm, t: number, calm = false): { x: number; y: number; up: number; there: boolean } {
  const [x, y] = HALL.loot, [px, py] = HALL.pile;
  if (f.won && t >= f.won.at) { const u = calm ? 1 : clamp((t - f.won.at) / (f.won.land - f.won.at)); return { x: lerp(x, px, u), y: lerp(y, py, u), up: hop(u, 92), there: u < 1 }; }
  return { x, y, up: 0, there: true };
}
/** How fast the film should run at `t`: slower where it hurts. */
export const delvePace = (f: DelveFilm, t: number): number => f.slow.reduce((r, s) => (t >= s.at && t < s.at + s.for ? Math.min(r, s.rate) : r), 1);
