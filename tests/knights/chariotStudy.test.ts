// #chariotstudylab: the timeline it is drawn from, the clock that plays it, and the page around both. How it looks was judged by eye.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cartOver, cartwheelFrame, CREW_ACTS, dazedFrame, hayArt, milestoneArt, STUCK_FRAMES, stuckFrame, thrownWheel, TUMBLE_STEPS } from '../../src/art/knights/chariots';
import { bootChariotStudy } from '../../src/labs/knights/chariotStudy/boot';
import { actionAt, AT, BEATS, BOUNCES, filmAt, HAY, LENGTH, sceneAt, STONE, WRECK_X, X0 } from '../../src/labs/knights/chariotStudy/timeline';
import { CHARIOT_STUDY_HASH, chariotLabRequested, chariotStudyRequested } from '../../src/labs/knights/route';
import { beatOn, finished, frameOf, hashOf, lastFrame, replayed, skipped, sought, stateFrom, STEP_RATE, stepped, ticked, toggled, type StudyState } from '../../src/labs/knights/study/clock';
import { StubNode, stubDocument } from '../ui/stubDom';

const cut = { length: LENGTH, beats: BEATS }, start: StudyState = { t: 0, speed: 1, playing: true };
const frames = Array.from({ length: lastFrame(cut) + 1 }, (_, i) => i / STEP_RATE), scenes = frames.map(sceneAt), during = (a: number) => sceneAt(filmAt(a));

describe('the address', () => {
  it('opens the study and nothing else, and not in a release', () => {
    expect(chariotStudyRequested('#chariotstudylab')).toBe(true); expect(chariotStudyRequested('#chariotstudylab?t=4')).toBe(true);
    expect(chariotStudyRequested('#chariotlab')).toBe(false); expect(chariotLabRequested('#chariotstudylab')).toBe(false);
    vi.stubEnv('VITE_RELEASE', '1'); expect(chariotStudyRequested('#chariotstudylab')).toBe(false); vi.unstubAllEnvs();
  });
  it('carries a moment and a speed', () => {
    const s = stateFrom(cut, '#chariotstudylab?t=4.05&speed=0.25', false); expect(s).toEqual({ t: 4.05, speed: 0.25, playing: false }); expect(stateFrom(cut, hashOf(CHARIOT_STUDY_HASH, s), false)).toEqual(s);
    expect(hashOf(CHARIOT_STUDY_HASH, start)).toBe('#chariotstudylab');
  });
  it('plays by itself, unless a moment or less motion was asked for', () => { expect(stateFrom(cut, '#chariotstudylab', false).playing).toBe(true); expect(stateFrom(cut, '#chariotstudylab', true)).toEqual({ t: 0, speed: 1, playing: false }); });
  it('ignores bad values', () => { for (const q of ['t=soon', 't=', 'speed=9', 't=NaN&speed=x']) expect(stateFrom(cut, `#chariotstudylab?${q}`, false)).toEqual(start); expect(stateFrom(cut, '#x?t=900', false).t).toBe(LENGTH); expect(stateFrom(cut, '#x?t=-3', false).t).toBe(0); });
});

describe('the clock', () => {
  it('plays at full, half and quarter speed, and stops on the last frame', () => {
    expect(ticked(cut, start, 0.05).t).toBeCloseTo(0.05); expect(ticked(cut, { ...start, speed: 0.5 }, 0.05).t).toBeCloseTo(0.025); expect(ticked(cut, { ...start, speed: 0.25 }, 0.05).t).toBeCloseTo(0.0125);
    let s = start, n = 0; while (s.playing && n++ < 5000) s = ticked(cut, s, 1 / 60); expect(s.t).toBe(LENGTH); expect(finished(cut, s)).toBe(true); expect(n / 60).toBeCloseTo(LENGTH, 0);
  });
  it('carries on from where it was after the phone has been asleep', () => { expect(ticked(cut, start, 60).t).toBeLessThan(0.2); });
  it('steps a frame each way, and comes back to the same one', () => {
    for (let i = 1; i < lastFrame(cut); i++) { const s = sought(cut, start, i / STEP_RATE), on = stepped(cut, s, 1); expect(frameOf(cut, on.t)).toBe(i + 1); expect(stepped(cut, on, -1).t).toBe(s.t); expect(on.playing).toBe(false); }
    expect(stepped(cut, sought(cut, start, 0), -1).t).toBe(0); expect(frameOf(cut, stepped(cut, sought(cut, start, LENGTH), 5).t)).toBe(lastFrame(cut));
  });
  it('steps to whole frames from between two', () => { const s = sought(cut, start, 1.01); expect(stepped(cut, s, -1).t).toBeCloseTo(1); expect(stepped(cut, s, 1).t).toBeCloseTo(31 / 30); });
  it('replays from the start at the same speed, and from the end when play is pressed', () => {
    const end = { t: LENGTH, speed: 0.25, playing: false } as const; expect(replayed(end)).toEqual({ t: 0, speed: 0.25, playing: true }); expect(toggled(cut, end)).toEqual(replayed(end)); expect(toggled(cut, { ...end, t: 2 })).toEqual({ ...end, t: 2, playing: true });
  });
  it('goes from moment to moment both ways', () => {
    let s = sought(cut, start, 0); for (const [i, b] of BEATS.entries()) { expect(s.t).toBe(b.at); expect(beatOn(cut, s.t)).toBe(i); s = skipped(cut, s, 1); } expect(s.t).toBe(LENGTH);
    for (const b of [...BEATS].reverse()) { s = skipped(cut, s, -1); expect(s.t).toBe(b.at); } expect(skipped(cut, s, -1).t).toBe(0);
  });
});

describe('the timeline', () => {
  it('gives the same picture for the same moment, in any order', () => { const back = [...frames].reverse().map(sceneAt).reverse(); expect(back).toEqual(scenes); });
  it('never rolls a die', () => { const dice = vi.spyOn(Math, 'random'); frames.forEach(sceneAt); expect(dice).not.toHaveBeenCalled(); dice.mockRestore(); });
  it('is about ten seconds long, and slowest where it matters', () => {
    expect(LENGTH).toBeGreaterThan(8); expect(LENGTH).toBeLessThan(12); for (const f of frames) expect(filmAt(actionAt(f))).toBeCloseTo(f, 5);
    const pace = (a: number): number => 0.05 / (filmAt(a + 0.05) - filmAt(a)); expect(pace(1)).toBeCloseTo(1); expect(pace(2.9)).toBeLessThan(0.7); expect(pace(AT.hit)).toBeLessThan(0.3); expect(pace(3.8)).toBeLessThan(0.6); expect(pace(6)).toBeCloseTo(1);
  });
  it('has its moments in order', () => { BEATS.reduce((t, b) => { expect(b.at).toBeGreaterThan(t); return b.at; }, -1); expect(BEATS[BEATS.length - 1]!.at).toBeLessThan(LENGTH); });
  it('moves everything smoothly from frame to frame', () => {
    scenes.slice(1).forEach((s, i) => { const was = scenes[i]!; for (const [now, then, most] of [[s.pip, was.pip, 12], [s.bram, was.bram, 12], [s.team, was.team, 12], [s.wheel, was.wheel, 12], [s.over, was.over, 12]] as const) if (now && then) { expect(now.x - then.x).toBeGreaterThanOrEqual(-0.01); expect(now.x - then.x).toBeLessThan(most); expect(Math.abs(now.v - then.v)).toBeLessThan(6); } expect(Math.abs(s.cam.x - was.cam.x)).toBeLessThan(14); });
  });
});

describe('the story', () => {
  /** From the back of a cart to its horses' noses. */
  const TAIL = 25, NOSE = 92;
  it('Bram catches up, and pulls level', () => { const first = scenes[0]!; expect(first.bram!.x).toBeLessThan(first.pip.x - 100); const level = during(AT.swing); expect(Math.abs(level.bram!.x - level.pip.x)).toBeLessThan(50); expect(level.bram!.v).toBeGreaterThan(level.pip.v); });
  it('Bram leans away before swinging in', () => { expect(during(AT.swing).bram!.v).toBeGreaterThan(during(AT.windUp).bram!.v); expect(during(3).bram!.v).toBeLessThan(during(AT.swing).bram!.v - 20); });
  it('Pip sees it coming, brakes, and is not hit', () => {
    expect(during(AT.swing).pip.alarm).toBe(1); expect(during(2.7).pip.skid).toBe(true); expect(during(2.7).pip.driver.act).toBe('haul'); expect(during(2.7).pip.speed).toBeLessThan(60);
    // Whenever Bram's cart is in Pip's way, Pip is still behind it.
    for (const { bram, pip } of scenes) if (bram && Math.abs(bram.v - pip.v) < 9) expect(pip.x + NOSE - 8).toBeLessThanOrEqual(bram.x - TAIL + 8);
  });
  it('Bram sees the stone too late', () => { const s = during(AT.hit - 0.1); expect(s.bram!.alarm).toBeGreaterThan(0.9); expect(Math.abs(during(AT.hit).wheel!.x - STONE.x)).toBeLessThan(6); });
  it('takes the wheel off, and lets the horses run clear', () => {
    const before = during(AT.hit - 0.01), after = during(AT.hit); expect([before.wheel, before.team, before.over, before.rider]).toEqual([null, null, null, null]); expect(after.bram).toBeNull(); expect(after.team && after.wheel && after.over && after.rider).toBeTruthy();
    for (const s of scenes) if (s.team && s.a > AT.hit) { expect(s.team.x).toBeGreaterThanOrEqual(s.over!.x); expect(s.team.x + 20).toBeGreaterThan(s.rider!.how === 'flying' ? s.rider!.x : 0); } expect(during(5.6).team!.x).toBeGreaterThan(X0 + 400);
  });
  it('turns Bram two and a half times, up and then down, head first into the hay', () => {
    const air = scenes.filter((s) => s.rider?.how === 'flying').map((s) => s.rider!); let turned = 0; air.slice(1).forEach((r, i) => { const d = (r.step - air[i]!.step + TUMBLE_STEPS) % TUMBLE_STEPS; expect(d).toBeLessThan(5); turned += d; }); expect(turned / TUMBLE_STEPS).toBeGreaterThan(2.3); expect(turned / TUMBLE_STEPS).toBeLessThan(2.55);
    expect(Math.max(...air.map((r) => r.z))).toBeGreaterThan(50); expect(Math.abs(during(AT.land - 0.002).rider!.step - TUMBLE_STEPS / 2)).toBeLessThanOrEqual(1); expect(during(AT.land).rider).toMatchObject({ how: 'stuck', x: HAY.x }); expect(during(AT.land).hay.burst).toBe(true);
  });
  it('gives the wheel its own weight: lower at every bounce, then a roll, a wobble and a stop', () => {
    const tops = BOUNCES.map((b, i) => { const from = i ? BOUNCES[i - 1]! : AT.hit; return during((from + b) / 2).wheel!.z; }); tops.slice(1).forEach((z, i) => expect(z).toBeLessThan(tops[i]!)); expect(tops[0]).toBeGreaterThan(30);
    const wheels = scenes.flatMap((s) => (s.wheel ? [{ a: s.a, ...s.wheel }] : [])), wobble = wheels.filter((w) => w.a > AT.wheelTips && w.a < AT.wheelFlat); expect(wobble.some((w) => w.lean > 5)).toBe(true); expect(wobble.some((w) => w.lean < -5)).toBe(true);
    const rest = wheels.filter((w) => w.a > AT.wheelFlat); expect(rest.length).toBeGreaterThan(10); for (const w of rest) expect(w).toMatchObject({ flat: 1, lean: 0, x: rest[0]!.x }); expect(rest[0]!.x).toBeGreaterThan(WRECK_X + 100);
  });
  it('sends Pip past, cheering, on the near side of it all', () => { const s = during(5.2); expect(s.pip.driver.act).toBe('cheer'); expect(s.pip.v).toBeGreaterThan(s.wheel!.v + 9); expect(during(6.6).pip.x).toBeGreaterThan(HAY.x + 100); });
  it('ends with Bram the right way up, and everything still in shot on the smallest phone', () => { const s = sceneAt(LENGTH); expect(s.rider!.how).toBe('up'); for (const x of [STONE.x - 10, WRECK_X, HAY.x + 42, s.wheel!.x + 13]) expect(Math.abs(x - s.cam.x)).toBeLessThan(160); });
});

describe('the pictures', () => {
  it('paints something inside its frame every time', () => {
    const cart = { house: 'dragon', badge: 'claw', cart: { kind: 'war' }, part: null } as const;
    const all = [...Array.from({ length: TUMBLE_STEPS }, (_, i) => cartwheelFrame('bram', 'dragon', i)), ...Array.from({ length: STUCK_FRAMES }, (_, i) => stuckFrame('bram', 'dragon', i)), dazedFrame('bram', 'dragon', 1), cartOver(cart, 28, 5), cartOver(cart, 28, 17), ...[0, 0.5, 1].map((f) => thrownWheel(2, f, 12)), hayArt('whole'), hayArt('back'), hayArt('front'), milestoneArt(), milestoneArt(true)];
    for (const b of all) { expect(b.opaqueCount()).toBeGreaterThan(80); for (let x = 0; x < b.w; x++) expect(b.get(x, 0).alpha + b.get(x, b.h - 1).alpha).toBe(0); for (let y = 0; y < b.h; y++) expect(b.get(0, y).alpha + b.get(b.w - 1, y).alpha).toBe(0); }
    expect(CREW_ACTS.haul).toBe(2);
  });
});

describe('the page', () => {
  const touched: string[] = [], held = new Map([['brackenford-house', 'a house somebody has spent weeks on']]);
  const store = new Proxy({}, { get: (_, k) => (...args: string[]) => { touched.push(String(k)); if (k === 'getItem') return held.get(args[0]!) ?? null; if (k === 'setItem') held.set(args[0]!, args[1]!); if (k === 'removeItem') held.delete(args[0]!); if (k === 'clear') held.clear(); return null; } });
  beforeEach(() => {
    vi.useFakeTimers(); stubDocument(); (document as unknown as { createElementNS: unknown }).createElementNS = (_: string, tag: string) => new StubNode(tag); touched.length = 0;
    const page = { hash: '#chariotstudylab', pathname: '/', search: '' };
    vi.stubGlobal('location', page); vi.stubGlobal('history', { replaceState: (_a: unknown, _b: string, to: string) => { page.hash = to.slice(to.indexOf('#')); } }); vi.stubGlobal('localStorage', store); vi.stubGlobal('sessionStorage', store);
    vi.stubGlobal('window', { addEventListener: () => {}, removeEventListener: () => {}, devicePixelRatio: 2 }); vi.stubGlobal('requestAnimationFrame', () => 1); vi.stubGlobal('cancelAnimationFrame', () => {}); vi.stubGlobal('matchMedia', () => ({ matches: false })); vi.stubGlobal('Image', class { onerror = (): void => {}; set src(_: string) { queueMicrotask(() => this.onerror()); } });
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  it('has a button for everything, puts the moment in the address, and never goes near a save', async () => {
    const lab = bootChariotStudy(), root = lab.root as unknown as StubNode, tap = (label: string): void => { const b = root.all().find((n) => n.tagName === 'BUTTON' && n.getAttribute('aria-label') === label); expect(b, label).toBeDefined(); b!.click(); };
    expect(lab.state()).toEqual(start); tap('Pause'); expect(lab.state().playing).toBe(false); tap('Next moment'); expect(lab.state().t).toBe(BEATS[1]!.at); tap('On one frame'); tap('On one frame'); tap('Back one frame'); expect(frameOf(cut, lab.state().t)).toBe(frameOf(cut, BEATS[1]!.at) + 1);
    tap('Quarter speed'); await vi.advanceTimersByTimeAsync(400); expect(stateFrom(cut, location.hash, false)).toMatchObject({ speed: 0.25, playing: false }); expect(location.hash).toMatch(/^#chariotstudylab\?t=[\d.]+&speed=0.25$/);
    tap('Previous moment'); tap('Half speed'); tap('Replay from the start'); expect(lab.state()).toEqual({ t: 0, speed: 0.5, playing: true }); lab.stop();
    expect(touched).toEqual([]); expect([...held]).toEqual([['brackenford-house', 'a house somebody has spent weeks on']]);
  });
});
