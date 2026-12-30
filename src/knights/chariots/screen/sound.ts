// src/knights/chariots/screen/sound.ts — a chariot race as a list of sounds, each at a moment in its film. Plain data: no audio, no DOM.
//
// Hooves come from where the carts are, so they swell as the pack comes down the near side and fade as it goes away. The crowd keeps
// up a din, stops dead just before something terrible, and then makes up for it.
import type { Strength } from '../../../fx/mixer';
import { placeAt, type Film, type Seen } from './film';
import { near, spot, W } from './oval';
import { makeRng } from '../../../utils/rng';
import { CROWD_HUSH, CROWD_WAITING, type CrowdCue, type Cue, type Soundtrack } from '../../sound/joust';
import type { KnightSound } from '../../sound/presets';

/** They stop breathing this long before. */
const HUSH = 520;
/** What each thing sounds like, and how loud. */
const HITS: Partial<Record<Seen['kind'], readonly (readonly [KnightSound, number, number])[]>> = {
  struck: [['thud', 0.8, 1.15], ['clankMid', 0.8, 1]], thrown: [['unhorse', 1, 1.1]], chopped: [['crack', 1, 1.1]], blocked: [['clankLow', 1, 1]], netted: [['miss', 0.9, 0.8], ['shatter', 0.4, 0.8]],
  clipped: [['shatter', 0.9, 0.8]], wreckage: [['crack', 1.1, 0.85]], squeezed: [['glance', 0.4, 0.8]], rammed: [['crack', 1.3, 0.8], ['thud', 0.8, 0.8]], bounced: [['thud', 1, 0.9]], spiked: [['shatter', 0.7, 1.3], ['clankHigh', 0.8, 1]],
  wrecked: [['crack', 1.4, 0.65], ['unhorse', 1.2, 0.8]], cow: [['thud', 1, 0.8], ['shatter', 0.7, 0.9]],
};

/** What is felt. The two worst things are, whoever they happen to. The rest only if you're in it. */
const FELT: Partial<Record<Seen['kind'], { how: Strength; anyone?: true }>> = {
  thrown: { how: 'heavy', anyone: true }, wrecked: { how: 'heavy', anyone: true },
  rammed: { how: 'medium' }, bounced: { how: 'medium' }, wreckage: { how: 'medium' }, cow: { how: 'medium' }, chopped: { how: 'medium' }, clipped: { how: 'light' }, struck: { how: 'light' },
};

export function raceSoundtrack(film: Film): Soundtrack {
  const rng = makeRng(film.race.seed), cues: Cue[] = [], crowd: CrowdCue[] = [{ at: 0, level: CROWD_WAITING, over: 400 }], start = film.stretches[0]?.from ?? 0;
  const add = (at: number, sound: KnightSound, gain = 1, pitch = 1, pan = 0, buzz: Strength | null = null): void => { cues.push({ at: Math.max(0, at), sound, gain, pitch, pan, buzz }); };
  const wobble = (by: number): number => 1 - by + rng.next() * by * 2, where = (i: number, t: number): { pan: number; by: number } => { const p = placeAt(film, i, t), [x, y] = near(spot(p.s, p.lane), 0, 0, 0); return { pan: (x / W) * 1.6 - 0.8, by: Math.min(1, Math.max(0, (y - 90) / 330)) }; };

  add(Math.max(0, start - 850), 'horn', 0.8);
  film.paths.forEach((path, i) => {
    // Three beats to a stride and a gap, whatever speed they're going.
    let next = 0;
    for (let t = start; t < (path.out ?? film.length); t += 20) {
      const { s, speed } = placeAt(film, i, t); if (speed < 0.02 || s < next) continue;
      const beat = Math.floor(s / 29) % 4, { pan, by } = where(i, t); next = s + 27; if (beat < 3) add(t, 'hoof', (0.12 + 0.24 * by) * [1, 0.75, 1.15][beat]! * wobble(0.15), wobble(0.1) * (1 - i * 0.03), pan);
    }
  });
  let quiet = -9e3; const din = (at: number, level: number, over: number): void => { crowd.push({ at, level, over }); };
  din(start, 0.75, 250); add(start + 60, 'cheer', 0.7, wobble(0.05));
  for (const s of film.seen) {
    const i = s.moment ? (s.moment.on ?? s.moment.who) : 0, { pan } = where(i, s.at);
    const felt = FELT[s.kind], { me } = film.cast, mine = me !== null && !!s.moment && (s.moment.who === me || s.moment.on === me);
    // Several sounds, one jolt.
    (HITS[s.kind] ?? []).forEach(([sound, gain, pitch], n) => add(s.at, sound, gain * wobble(0.06), pitch * wobble(0.04), pan, !n && felt && (felt.anyone || mine) ? felt.how : null));
    if (s.kind === 'cow' && !s.moment) { add(s.at + 250, 'moo', 0.9); din(s.at + 300, 0.3, 300); din(s.at + 1600, 0.6, 600); }
    if (s.kind === 'cow' && s.moment) add(s.at + 420, 'moo', 1.1, 0.95, pan);
    if (s.kind === 'wrecked' || s.kind === 'thrown') {
      if (s.at - quiet > 1500) din(s.at - HUSH, CROWD_HUSH, 200); quiet = s.at;
      add(s.at + 330, s.kind === 'wrecked' ? 'cheer' : 'ooh', 1, wobble(0.05)); din(s.at + 260, s.kind === 'wrecked' ? 1 : 0.85, 150); din(s.at + 1900, 0.6, 900);
      let t = s.at + 180; for (let n = 0; n < (s.kind === 'wrecked' ? 9 : 5); n++) { add(t, rng.pick(['clankLow', 'clankMid', 'clankHigh'] as const), (1.2 - n * 0.1) * wobble(0.15), wobble(0.15), pan); t += 60 + n * 22 * wobble(0.3); }
      if (s.kind === 'wrecked') { let gap = 150; for (let n = 0; gap > 40; n++, gap *= 0.9) { add(t, 'roll', 1.2, 0.7, pan); t += gap; } add(t, 'settle', 0.6, 0.8, pan); }
    } else if (s.kind === 'rammed' || s.kind === 'clipped' || s.kind === 'wreckage') add(s.at + 160, 'ooh', 0.55, wobble(0.06), pan);
  }
  for (const s of film.swings) add(s.at - 200, 'miss', 0.35, 1.2, where(s.who, s.at).pan);
  film.stretches.forEach((s, n) => { const i = n % film.paths.length, out = film.paths[i]!.out; if (out === null || s.from < out) { const { pan, by } = where(i, s.from + 700); add(s.from + 700, 'whip', 0.35 + 0.35 * by, wobble(0.08), pan); } if (s.number % 4 === 0) { add(s.to, 'honk', 0.6, 1, 0.15); add(s.to + 420, 'honk', 0.4, 1.1, 0.3); } });
  din(film.finish - 900, 0.95, 700); add(film.finish + 60, 'cheer', 1, wobble(0.04), 0, film.race.places?.[0] === film.cast.me ? 'win' : null); add(film.finish + 700, 'cheer', 0.8, wobble(0.08)); din(film.finish + 100, 1, 150); din(film.finish + 3200, CROWD_WAITING, 1500);
  return { cues: cues.sort((a, b) => a.at - b.at), crowd: crowd.sort((a, b) => a.at - b.at) };
}
