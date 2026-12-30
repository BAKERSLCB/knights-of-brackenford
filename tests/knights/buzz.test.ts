// What is felt in the hand (src/fx/buzz.ts), and that it always comes from the cue that is heard.
import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Buzz, BUZZ_GAP, motorHere, PATTERNS } from '../../src/fx/buzz';
import type { Strength } from '../../src/fx/mixer';
import { raceSoundtrack } from '../../src/knights/chariots/screen/sound';
import type { Film as RaceFilm, Seen } from '../../src/knights/chariots/screen/film';
import { hear } from '../../src/knights/pairs/screen/sounds';
import type { Film, Noise } from '../../src/knights/pairs/screen/film';
import { hearBeast } from '../../src/knights/beasts/screen/sounds';
import type { BeastFilm, BeastNoise } from '../../src/knights/beasts/screen/film';
import { KnightsAudio } from '../../src/knights/sound/engine';
import { LANDS, type JoustFilm } from '../../src/knights/sound/joust';
import { filmTime } from '../../src/knights/joust/script';
import { KNIGHT_SOUNDS } from '../../src/knights/sound/presets';
import { OUTCOMES, type Outcome } from '../../src/match/joust';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** A buzzer with its motor written down, on audio that can't play: what is felt never waits for what is heard. */
function hand(rules: { on?: boolean; calm?: boolean } = {}, muted = false) {
  const now = { on: true, calm: false, ...rules }, felt: { how: Strength; at: number }[] = [], start = performance.now();
  const buzz = new Buzz({ on: () => now.on, calm: () => now.calm }, (how) => felt.push({ how, at: performance.now() - start }));
  const audio = new KnightsAudio(() => ({ muted, volume: 1 }));
  audio.buzzer = buzz;
  return { now, felt, buzz, audio, hows: () => felt.map((f) => f.how) };
}
const pass = (outcome: Outcome, winner: JoustFilm['winner'] = null): JoustFilm =>
  ({ pass: { outcome, calls: { left: 'high', right: 'high' }, fallen: outcome === 'unhorse' ? (winner === 'left' ? 'right' : 'left') : null }, contact: 1000, stop: 100, slow: false, winner });
/** Watch a pass, a frame at a time. */
function watch({ audio, felt }: ReturnType<typeof hand>, f: JoustFilm, from = 0, until = 6000) {
  audio.play(f, 7);
  for (let t = from; t < until; t += 16) { audio.tick(t); vi.advanceTimersByTime(16); }
  return felt;
}

describe('which sounds are felt', () => {
  it('is these, and nothing else', () => {
    const all = Object.entries(KNIGHT_SOUNDS).flatMap(([name, p]) => ('buzz' in p ? [[name, p.buzz]] : []));
    expect(Object.fromEntries(all)).toEqual({ shatter: 'light', crack: 'medium', unhorse: 'medium', thud: 'heavy' });
  });

  it('leaves a preset played softly under another sound out of it, unless the cue says otherwise', () => {
    const h = hand();
    h.audio.playSfx('thud', { gain: 0.5 }); expect(h.hows()).toEqual([]);
    h.audio.playSfx('thud', { gain: 0.5, buzz: 'light' }); expect(h.hows()).toEqual(['light']);
    vi.advanceTimersByTime(500);
    h.audio.playSfx('thud', { buzz: null }); expect(h.hows()).toEqual(['light']);
  });

  it('has nothing for a miss or a glance, and more for worse', () => {
    const of = (o: Outcome): Strength[] => { const h = hand(); watch(h, pass(o)); return h.hows(); };
    expect(Object.fromEntries(OUTCOMES.map((o) => [o, of(o)]))).toEqual({ miss: [], glance: [], shatter: ['light'], crack: ['medium'], unhorse: ['medium', 'heavy'] });
  });

  it('lands with the body, on the frame it is seen to', () => {
    const f = pass('unhorse', 'right'), [hit, landed] = watch(hand(), f);
    expect(Math.abs(hit!.at - f.contact)).toBeLessThan(20);
    expect(Math.abs(landed!.at - filmTime(f, f.contact + LANDS))).toBeLessThan(20);
  });

  it('is pleased when you win a joust, and not when they do', () => {
    for (const o of ['crack', 'unhorse'] as const) {
      const mine = hand(), theirs = hand();
      watch(mine, pass(o, 'left')); watch(theirs, pass(o, 'right'));
      expect(mine.hows().pop()).toBe('win'); expect(theirs.hows()).not.toContain('win');
    }
  });

  it('follows a fight on foot and a fight with a beast', () => {
    const h = hand(), fight = (noise: Noise, winner = 'left'): void => { vi.advanceTimersByTime(500); hear(h.audio, { noise } as never, { fight: { verdict: { winner } } } as unknown as Film, 1); };
    for (const n of ['shield', 'hit', 'hard', 'floor', 'thud', 'kick'] as const) fight(n);
    fight('cheer', 'right'); fight('cheer');
    expect(h.hows()).toEqual(['medium', 'medium', 'heavy', 'win']);
    const b = hand(), beast = (noise: BeastNoise): void => { vi.advanceTimersByTime(500); hearBeast(b.audio, { noise } as never, { fight: { beast: { kind: 'boar' } } } as unknown as BeastFilm, 1); };
    for (const n of ['bite', 'maul', 'floor', 'thud', 'cheer', 'groan'] as const) beast(n);
    expect(b.hows()).toEqual(['medium', 'medium', 'heavy', 'win']);
  });

  it('feels every wreck in a race, but a knock only if you were in it', () => {
    const path = { s: new Float32Array(400), lane: new Float32Array(400), out: null };
    const race = (kind: Seen['kind'], who: number, on: number | undefined, me: number | null, won = 3): (Strength | null | undefined)[] => raceSoundtrack({
      race: { seed: 1, places: [won, 0, 1, 2] }, cast: { names: [], me }, length: 9000, stretches: [], swings: [], paths: [path, path, path, path], cow: null, finish: 8000,
      seen: [{ at: 3000, beat: 1, moment: { who, what: kind, ...(on === undefined ? {} : { on }), credits: [] }, kind, say: null, credit: null }],
    } as unknown as RaceFilm).cues.map((c) => c.buzz).filter(Boolean);
    expect(race('wrecked', 2, undefined, 0)).toEqual(['heavy']); expect(race('thrown', 1, 2, 0)).toEqual(['heavy']);
    expect(race('rammed', 1, 2, 0)).toEqual([]); expect(race('rammed', 1, 0, 0)).toEqual(['medium']); expect(race('rammed', 0, 1, 0)).toEqual(['medium']);
    // Nobody's race: a wall has no `on`, which is not the same as you.
    expect(race('clipped', 1, undefined, null)).toEqual([]);
    expect(race('flag', 1, undefined, 3)).toEqual(['win']);
  });
});

describe('when it buzzes', () => {
  it('has its own switch: muting the sound leaves it alone', () => {
    const h = hand({}, true);
    h.audio.playSfx('crack'); expect(h.hows()).toEqual(['medium']);
    h.now.on = false; vi.advanceTimersByTime(500); h.audio.playSfx('crack'); h.audio.feel('tick');
    expect(h.felt).toHaveLength(1);
  });

  it('stays still in the background, even for a hit booked before you left', () => {
    const h = hand(), page = { visibilityState: 'visible' }; vi.stubGlobal('document', page);
    h.audio.playSfx('thud', { delay: 0.1 }); page.visibilityState = 'hidden'; vi.advanceTimersByTime(200);
    h.audio.playSfx('thud'); expect(h.felt).toEqual([]);
    page.visibilityState = 'visible'; h.audio.playSfx('thud'); expect(h.hows()).toEqual(['heavy']);
  });

  it('keeps to ticks and medium for somebody who asked for less motion', () => {
    const h = hand({ calm: true });
    for (const s of ['tick', 'light', 'medium', 'heavy', 'win'] as const) { h.audio.feel(s); vi.advanceTimersByTime(500); }
    expect(h.hows()).toEqual(['tick', 'medium', 'medium']);
  });

  it('drops what a cut film had booked, and what a skip jumped over', () => {
    const h = hand(), f = pass('unhorse', 'left');
    h.audio.play(f, 7); h.audio.tick(f.contact - 50); h.audio.leave(); vi.advanceTimersByTime(500);
    expect(h.felt).toEqual([]);
    h.audio.play(f, 7); h.audio.tick(100); h.audio.tick(20_000); vi.advanceTimersByTime(500);
    expect(h.felt).toEqual([]);
  });

  it('lets only a stronger one through straight after another', () => {
    const h = hand();
    h.audio.feel('medium'); h.audio.feel('light'); h.audio.feel('medium'); h.audio.feel('heavy');
    expect(h.hows()).toEqual(['medium', 'heavy']);
    vi.advanceTimersByTime(BUZZ_GAP); h.audio.feel('tick'); expect(h.hows()).toEqual(['medium', 'heavy', 'tick']);
  });
});

describe('what can buzz', () => {
  it('is a browser that can vibrate, on something held in the hand, once it has been tapped', () => {
    const vibrate = vi.fn(() => true), phone = (more = {}) => motorHere({ vibrate, maxTouchPoints: 5, ...more });
    phone()!('heavy'); expect(vibrate).toHaveBeenCalledWith(PATTERNS.heavy);
    phone({ userActivation: { hasBeenActive: false } })!('heavy'); expect(vibrate).toHaveBeenCalledOnce();
    expect(motorHere({ maxTouchPoints: 5 })).toBeNull();
    expect(phone({ maxTouchPoints: 0 })).toBeNull();
    expect(motorHere(undefined)).toBeNull();
  });

  it('leaves the plugin to the apps', () => {
    const naming = (dir: string): string[] => readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && /@capacitor\/haptics|buzzNative'/.test(readFileSync(`${dir}/${f}`, 'utf8')));
    expect(naming('src').sort()).toEqual(['fx/buzz.ts', 'fx/buzzNative.ts']);
    expect(readFileSync('src/fx/buzz.ts', 'utf8')).toMatch(/if \(NATIVE\) \{[^}]*import\('\.\/buzzNative'\)/);
  });
});
