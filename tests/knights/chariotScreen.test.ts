// The chariot race on screen: the film each race is played as, its sounds, the page around it, and the lab that opens it. The rules are
// in chariots.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { notesOf, type Moment } from '../../src/knights/chariots';
import { filmOf, openChariots, runtime, type ChariotScreen, type ChariotScreenOptions, type Film } from '../../src/knights/chariots/screen';
import { orderAt, placeAt } from '../../src/knights/chariots/screen/film';
import { beyond, IN, onGround, onScreen, OUT, spot } from '../../src/knights/chariots/screen/oval';
import { raceSoundtrack } from '../../src/knights/chariots/screen/sound';
import { KNIGHT_SOUNDS, type Soundtrack } from '../../src/knights/sound';
import { buildCode, buildOf, hashFor, meetFromHash, meetRace, USUAL_ME } from '../../src/labs/knights/chariots/state';
import { chariotLabRequested } from '../../src/labs/knights/route';
import { StubNode, stubDocument } from '../ui/stubDom';

const showing = (seed: number, hash = ''): ReturnType<typeof meetRace> => meetRace(meetFromHash(`#chariotlab?${hash}`, seed));
const filmFor = (seed: number): Film => { const { race, rigs } = showing(seed, seed % 2 ? 'me=war.heavy.hubs.axe.hunt' : ''); return filmOf(race, { names: rigs.map((r) => r.name), me: 0 }); };
const films = Array.from({ length: 60 }, (_, i) => filmFor(i + 1));

describe('the lab', () => {
  it('opens at its address and nothing else does', () => { expect(chariotLabRequested('#chariotlab')).toBe(true); expect(chariotLabRequested('#chariotlab?seed=4')).toBe(true); expect(chariotLabRequested('#chariotlabs')).toBe(false); });
  it('carries both chariots, the ground and the seed', () => {
    const m = meetFromHash('#chariotlab?me=light2.fast.axle1.net.save&them=war.heavy.hubs.axe.hunt&ground=mud&seed=77', 1);
    expect(m.ground).toBe('mud'); expect(m.seed).toBe(77); expect(m.me.cart).toEqual({ kind: 'light', step: 2 }); expect(meetFromHash(hashFor(m), 1)).toEqual(m);
  });
  it('ignores bad values', () => {
    for (const hash of ['', '#chariotlab?me=boat.fast.ram.pole.hunt&seed=-3&ground=ice', '#chariotlab?me=light9.fast.ram.pole.hunt&them=x']) expect(hashFor(meetFromHash(hash, 9))).toBe(hashFor({ me: USUAL_ME, them: null, ground: 'firm', seed: 9 }));
    expect(buildCode(buildOf(buildCode(USUAL_ME))!)).toBe(buildCode(USUAL_ME));
  });
  it('gives the first rival what was asked for', () => { const { rigs } = showing(3, 'them=war2.heavy.hubs.axe.hunt'); expect(buildCode(rigs[1]!.build)).toBe('war2.heavy.hubs.axe.hunt'); expect(new Set(rigs.map((r) => r.name)).size).toBe(4); });
});

describe('the film', () => {
  it('is over in well under a minute', () => { for (const f of films) { expect(runtime(f)).toBeGreaterThan(24e3); expect(runtime(f)).toBeLessThan(50e3); } });
  it('never drives backwards, jumps, or leaves the track', () => {
    for (const f of films) f.paths.forEach((p, i) => {
      let was = placeAt(f, i, 0);
      for (let t = 40; t < (p.out ?? f.length); t += 40) { const now = placeAt(f, i, t); expect(now.s).toBeGreaterThanOrEqual(was.s - 0.01); expect(now.s - was.s).toBeLessThan(40); expect(now.lane).toBeGreaterThan(-IN); expect(now.lane).toBeLessThan(OUT); was = now; }
    });
  });
  it('has the right chariot first over the line, if there is anybody left to cross it', () => { for (const f of films) if (f.paths[f.race.places![0]!]!.out === null) expect(orderAt(f, f.finish + 40)[0]).toBe(f.race.places![0]); });
  it('shows everything that happened, in order, and stops whoever is wrecked', () => {
    for (const f of films) {
      const all = f.race.beats.flatMap((b) => b.moments.map((m: Moment) => m)), shown = f.seen.filter((s) => s.moment && s.kind === 'wrecked');
      expect(shown).toHaveLength(all.filter((m) => m.what === 'wrecked').length);
      f.seen.reduce((t, s) => { expect(s.at).toBeGreaterThanOrEqual(t); return s.at; }, 0);
      f.paths.forEach(({ out }, i) => expect(out !== null).toBe(shown.some((s) => s.moment!.who === i)));
    }
  });
  it('says nothing about your choices that the list at the end leaves out', () => {
    for (const f of films) { const told = notesOf(f.race, f.cast).reduce((n, x) => n + x.times, 0); expect(f.seen.filter((s) => s.credit).length).toBe(told); expect(told).toBeGreaterThan(3); }
  });
  it('calls who is in front on the way to the line, and is right about it', () => {
    for (const f of films) {
      const home = f.seen.find((s) => s.kind === 'home'), left = f.race.places!.filter((i) => f.paths[i]!.out === null);
      expect(home !== undefined).toBe(f.race.beats.length === 12 && left.length > 0); if (!home) continue;
      expect(f.finish - home.at).toBe(1200); const first = orderAt(f, home.at)[0]!; expect(home.say).toContain(first === 0 ? 'You lead' : `${f.cast.names[first]} leads`);
      expect(f.seen.filter((s) => s.say && s.at > home.at && s.at < f.finish).length).toBeLessThan(3);
    }
  });
  it('plays the same race the same way', () => { expect(filmFor(12)).toEqual(filmFor(12)); });
  it('works when none of them is yours', () => { const { race, rigs } = showing(4), f = filmOf(race, { names: rigs.map((r, i) => (i ? r.name : 'Oddwick')), me: null }); expect(f.seen.some((s) => s.credit)).toBe(false); expect(f.seen.every((s) => !/\byou/i.test(s.say ?? ''))).toBe(true); });
});

describe('the track', () => {
  it('goes round once, and ends where it began', () => {
    const a = spot(0, 0), b = spot(1e-6, 0); expect(Math.hypot(a.u - b.u, a.v - b.v)).toBeLessThan(0.01); expect(beyond(0, 0)).toBeTypeOf('boolean');
  });
  it('finds the same place on the ground and on the page', () => { const [x, y] = onScreen(120, -40), [u, v] = onGround(x, y); expect(u).toBeCloseTo(120); expect(v).toBeCloseTo(-40); });
});

describe('what it sounds like', () => {
  const tracks = films.slice(0, 20).map((f) => [f, raceSoundtrack(f)] as const);
  it('uses sounds that exist, in order, and is never silent or a wall of noise', () => {
    for (const [f, { cues }] of tracks) {
      cues.reduce((t, c) => { expect(KNIGHT_SOUNDS[c.sound], c.sound).toBeDefined(); expect(c.at).toBeGreaterThanOrEqual(t); expect(Math.abs(c.pan ?? 0)).toBeLessThanOrEqual(1); return c.at; }, 0);
      const perSecond = cues.length / (f.length / 1000); expect(perSecond).toBeGreaterThan(5); expect(perSecond).toBeLessThan(50);
    }
  });
  it('goes quiet just before a chariot is wrecked, then roars', () => {
    const [f, { crowd }] = tracks.find(([x]) => x.seen.some((s) => s.kind === 'wrecked'))!, s = f.seen.find((x) => x.kind === 'wrecked')!;
    expect(crowd.some((c) => c.at > s.at && c.at < s.at + 500 && c.level === 1)).toBe(true); expect(crowd.some((c) => c.at < s.at && c.at > s.at - 2200 && c.level < 0.3)).toBe(true);
  });
  it('has a cow in it when there is a cow', () => { for (const [f, { cues }] of tracks) expect(cues.some((c) => c.sound === 'moo')).toBe(f.seen.some((s) => s.kind === 'cow')); });
});

describe('the page', () => {
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'createImageData' || k === 'getImageData' ? (a: number, b: number, w?: number, h?: number) => ({ data: new Uint8ClampedArray((w ?? a) * (h ?? b) * 4) }) : () => undefined), set: () => true });
  let frames: ((n: number) => void)[] = [], now = 0, open: ChariotScreen[] = [];
  beforeEach(() => {
    stubDocument(); frames = []; now = 0; open = []; vi.spyOn(StubNode.prototype, 'getContext').mockReturnValue(ctx as never); vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.stubGlobal('Image', class {}); vi.stubGlobal('window', { devicePixelRatio: 1, addEventListener: () => {}, removeEventListener: () => {} });
    vi.stubGlobal('requestAnimationFrame', (f: (n: number) => void) => frames.push(f)); vi.stubGlobal('cancelAnimationFrame', () => { frames = []; });
  });
  afterEach(() => { for (const s of open) s.close(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  const show = (seed = 12, o: Partial<ChariotScreenOptions> = {}): ChariotScreen => { const s = openChariots(document.body, { ...showing(seed), me: 0, endings: [{ label: 'Continue', act: () => {} }], ...o }); open.push(s); return s; };
  const node = (s: ChariotScreen): StubNode => s.root as unknown as StubNode, words = (s: ChariotScreen): string => node(s).words(), press = (s: ChariotScreen, label: string): void => node(s).all().find((n) => n.tagName === 'BUTTON' && n.textContent === label)!.click();
  const run = (ms: number): void => { for (const end = now + ms; now < end;) { now += 50; frames.splice(0).forEach((f) => f(now)); } };
  const toEnd = (s: ChariotScreen): void => { for (let i = 0; s.phase() === 'race' && i < 90; i++) run(1000); };

  it('waits on the line, showing what all four brought', () => { const s = show(); run(3000); expect(s.phase()).toBe('line'); expect(words(s)).toContain('Who brought what'); expect(node(s).querySelectorAll('.cr-entry')).toHaveLength(4); });
  it('plays through to a result, once, and lists each thing one time', () => {
    const onSeen = vi.fn(), s = show(12, { onSeen, aftermath: ['Bram will be sore.'] }); press(s, 'Drop the flag'); toEnd(s);
    expect(s.phase()).toBe('after'); expect(words(s)).toContain('Bram will be sore.'); for (const n of notesOf(s.film().race, s.film().cast)) expect(words(s)).toContain(n.text);
    // A held hit was once counted again on every frame it was held.
    expect(words(s)).not.toMatch(/\b(?:[2-9]\d|\d{3,}) times/);
    press(s, 'Watch again'); expect(s.phase()).toBe('race'); toEnd(s); expect(onSeen).toHaveBeenCalledTimes(1);
  });
  it('takes about as long as the film says, and less at six times', () => {
    const s = show(); press(s, 'Drop the flag'); let at = now; toEnd(s); expect(Math.abs(now - at - runtime(s.film()))).toBeLessThan(4000);
    press(s, 'Watch again'); press(s, '6×'); at = now; toEnd(s); expect(now - at).toBeLessThan(9000);
  });
  it('stops while something covers it, and carries on after', () => { const s = show(); press(s, 'Drop the flag'); run(4000); s.pause(true); run(90e3); expect(s.phase()).toBe('race'); s.pause(false); toEnd(s); expect(s.phase()).toBe('after'); });
  it('lets a shout go stale and takes it down', () => {
    const s = show(5, showing(5, 'me=war.heavy.hubs.axe.hunt')), caller = node(s).querySelector('.cr-caller')!; press(s, 'Drop the flag');
    let was = '', since = now, worst = 0; while (s.phase() === 'race') { run(50); const text = caller.textContent; if (text !== was) { was = text; since = now; } else if (text) worst = Math.max(worst, now - since); }
    expect(worst).toBeLessThan(3500);
  });
  it('follows the film with the sound, and stops it on the way out', () => {
    const audio = { follow: vi.fn<(t: Soundtrack) => void>(), tick: vi.fn(), ready: vi.fn(), leave: vi.fn() }, s = show(12, { audio }); expect(audio.follow).not.toHaveBeenCalled(); press(s, 'Drop the flag'); run(500); expect(audio.follow).toHaveBeenCalledTimes(1); expect(audio.tick).toHaveBeenCalled(); s.close(); expect(audio.leave).toHaveBeenCalled();
  });
  it('does the same when a race is loaded over it', () => { const s = show(); press(s, 'Drop the flag'); run(5000); s.load({ ...showing(5), me: 0 }); expect(s.phase()).toBe('line'); press(s, 'Drop the flag'); toEnd(s); expect(s.phase()).toBe('after'); });
});
