// The joust as a game screen (src/knights/joust): who it takes, what it reports, and picking up part way.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TextSize } from '../../src/ui/textSize';
import { KNIGHT_IDS, KNIGHTS, type Figure, type HouseId } from '../../src/art/knights';
import { enterCompetition, finish, isOver, leaveThemToIt, newGame, nextWeek, onThisWeek, tentIn, toMine, whyNotEnter, type Desk, type Game } from '../../src/knights/game';
import { openJoust, tellsInWords, type FilmControls, type JoustAudio, type JoustScreen, type JoustScreenOptions } from '../../src/knights/joust';
import { lesson, sawIt, showing } from '../../src/knights/joust/tells';
import { joustEffects, makeRecruit, moveEffects } from '../../src/knights/people';
import { currentJoust, enter, makeCall, rivalHouses, type Competition, type Offer } from '../../src/knights/tourney';
import { open as openContest } from '../../src/knights/ui/screens/contest';
import { IsoView } from '../../src/knights/joust/isoView';
import { SideView } from '../../src/knights/joust/sideView';
import { soundtrackFor } from '../../src/knights/sound/joust';
import { riderAt } from '../../src/knights/joust/script';
import { filmTools } from '../../src/labs/knights/joust/film';
import { matchFor } from '../../src/labs/knights/joust/state';
import { callEdge, habitsOf, jouster, ridePass, startJoust, tellOf, withAsk, type Call, type JoustMatch } from '../../src/match/joust';
import { StubNode, stubDocument } from '../ui/stubDom';
import { letItPass, setOut } from './onTour';

vi.mock('../../src/knights/ui/faces', async (real) => ({ ...(await real<object>()), face: () => new StubNode('span') }));

const named = { left: KNIGHTS.torra, right: KNIGHTS.bram };
const bout = (seed = 2): JoustMatch => matchFor({ left: 'torra', right: 'bram', seed });
const ctx = new Proxy({}, { get: (_t, k) => (k === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => undefined), set: () => true });

let frames: ((now: number) => void)[] = [], now = 0, open: JoustScreen[] = [];
const keys: Record<string, ((e: unknown) => void)[]> = {};
beforeEach(() => {
  stubDocument(); frames = []; now = 0; open = [];
  for (const k of Object.keys(keys)) delete keys[k];
  vi.spyOn(StubNode.prototype, 'getContext').mockReturnValue(ctx as never);
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('Image', class {});
  vi.stubGlobal('window', {
    devicePixelRatio: 1, addEventListener: (k: string, f: (e: unknown) => void) => { (keys[k] ??= []).push(f); },
    removeEventListener: (k: string, f: (e: unknown) => void) => { keys[k] = (keys[k] ?? []).filter((x) => x !== f); },
  });
  vi.stubGlobal('requestAnimationFrame', (f: (n: number) => void) => frames.push(f));
  vi.stubGlobal('cancelAnimationFrame', () => { frames = []; });
});
afterEach(() => { for (const s of open) s.close(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const show = (o: Partial<JoustScreenOptions> = {}): JoustScreen => {
  const s = openJoust(document.body, { joust: bout(), figures: named, onCall: (left, m) => ridePass(m, { left }), endings: [{ label: 'Continue', act: () => {} }], ...o });
  open.push(s);
  return s;
};
const node = (s: JoustScreen): StubNode => s.root as unknown as StubNode;
const call = (s: JoustScreen, c: Call): void => node(s).querySelector(`[data-call="${c}"]`)!.click();
const press = (s: JoustScreen, label: string): void => node(s).all().find((n) => n.tagName === 'BUTTON' && n.textContent === label && !n.hidden)!.click();
/** Let the clock run for `ms`, a tenth of a second at a time. */
const run = (ms: number): void => { for (const end = now + ms; now < end;) { now += 100; frames.splice(0).forEach((f) => f(now)); } };
const said = (s: JoustScreen): string => node(s).querySelector('.jl-caller')!.textContent;
/** What a screen reader is told. */
const heard = (s: JoustScreen): string => node(s).querySelectorAll('.jl-spoken').find((n) => n.getAttribute('aria-live'))!.textContent;

describe('the house camera', () => {
  it('shows the tell from the village, then rides and replays from the stands without a second call', () => {
    const iso = vi.spyOn(IsoView.prototype, 'paint'), side = vi.spyOn(SideView.prototype, 'paint');
    const onCall = vi.fn((left: Call, m: JoustMatch) => ridePass(m, { left }));
    const s = show({ onCall });
    run(200);
    expect(iso).toHaveBeenCalled();
    expect(side).not.toHaveBeenCalled();
    call(s, 'spur'); run(7000);
    const result = s.joust();
    expect(result.passes[0]!.fallen).toBe('right');
    expect(side.mock.calls.some(([, moment]) => moment.riders.right.fall?.landed)).toBe(true);
    side.mockClear();
    press(s, 'Replay'); run(3400);
    expect(side).toHaveBeenCalled();
    expect(onCall).toHaveBeenCalledOnce();
    expect(s.joust()).toBe(result);
  });

  it.each([false, true])('keeps the song off the tell and the charge until its cue, including on replay (calm=%s)', (calm) => {
    vi.stubGlobal('matchMedia', () => ({ matches: calm }));
    const joust = bout(), { id, house } = joust.riders.left;
    const play = vi.fn<JoustAudio['play']>();
    const s = show({ joust, following: {
      house: house as HouseId, seats: 6, starter: id, greeting: 'Torra! The Brick is back!', trophy: 'brick',
      quiet: false, away: true, againstPlume: false, ladle: false, goose: false, missed: 0,
    }, audio: { play, ready() {}, tick() {}, leave() {} } });
    const song = node(s).querySelector('.jl-song')!;
    run(1800);
    expect(song.hidden).toBe(false);
    expect(heard(s)).toContain('The Brick is back!');
    call(s, 'spur'); run(2800);
    expect(song.hidden).toBe(true);
    expect(heard(s)).not.toContain('The crowd');
    run(4300);
    const words = song.textContent, verdict = s.joust().verdict;
    expect(heard(s)).toContain(words);
    expect(words).toContain('Torra!');
    expect(said(s)).toBe(verdict!.text);
    expect(play.mock.calls[0]![0].support).toBe('many');
    const { cues } = soundtrackFor(...play.mock.calls[0]!);
    const yip = cues.find((c) => c.sound === 'yip')!;
    const settle = cues.find((c) => c.sound === 'settle')!;
    expect(yip.at).toBeGreaterThan(settle.at);
    expect(cues.filter((c) => c.sound === 'chant')).toHaveLength(2);
    press(s, 'Replay'); run(500);
    expect(song.hidden).toBe(true);
    run(7000);
    expect(s.joust().verdict).toBe(verdict);
    expect(song.textContent).toBe(words);
    expect(soundtrackFor(...play.mock.calls[1]!).cues).toEqual(cues);
  });

  it.each([false, true])('plays only the sounds of gear that can come loose (fixed=%s)', fixed => {
    const right: Figure = fixed ? { ...named.right, look: { ...named.right.look, keepsHat: true } } : named.right;
    const play = vi.fn<JoustAudio['play']>();
    const s = show({ figures: { ...named, right }, audio: { play, ready() {}, tick() {}, leave() {} } });
    call(s, 'spur');
    const cues = soundtrackFor(...play.mock.calls[0]!).cues;
    expect(cues.filter(c => c.sound === 'helmet')).toHaveLength(fixed ? 0 : 2);
    expect(cues.filter(c => c.sound === 'quack')).toHaveLength(fixed ? 0 : 2);
    expect(cues.filter(c => c.sound === 'thud')).toHaveLength(1);
  });
});

describe('what traits show', () => {
  const setup = (left: string[], right: string[] = []) => (seed: number): JoustMatch =>
    startJoust({ seed, left: { ...jouster('torra'), effects: joustEffects(left) }, right: { ...jouster('bram'), effects: joustEffects(right) } });
  const pops = (s: JoustScreen): string[] => node(s).querySelectorAll('.jl-pop').map((n) => n.textContent);
  const first = (make: (seed: number) => JoustMatch, test: (m: JoustMatch) => boolean): JoustMatch => {
    for (let seed = 1; seed < 2000; seed++) if (test(make(seed))) return make(seed);
    throw new Error('No such joust');
  };

  it('names a trait under its owner once the hit has been seen, and clears it for the next pass', () => {
    const joust = first(setup(['lucky-socks']), (m) => { const p = ridePass(m, { left: 'high' }); return p.passes[0]!.fired.length === 1 && !p.verdict; });
    const s = show({ joust });
    run(100); call(s, 'high'); run(2700);
    expect(pops(s)).toEqual([]);
    run(700);
    const { name, text } = s.joust().passes[0]!.fired[0]!;
    expect(pops(s)).toEqual([name + text]);
    expect(node(s).querySelectorAll('.jl-bent')[0]!.childNodes).toHaveLength(1);
    run(4000);
    expect(pops(s)).toHaveLength(1);
    press(s, 'Next pass'); run(600);
    expect(s.phase()).toBe('call');
    expect(pops(s)).toEqual([]);
  });

  it('greys out a call the knight refuses and says why, by button and by key', () => {
    const behind = (seed: number): JoustMatch => ridePass(setup(['hothead'])(seed), { left: 'high' });
    const joust = first(behind, (m) => !m.verdict && m.score.left < m.score.right), s = show({ joust });
    run(100);
    const brace = node(s).querySelector('[data-call="brace"]')! as StubNode & { disabled: boolean };
    expect(brace.disabled).toBe(true);
    expect(brace.textContent).toContain('Not nowHothead');
    for (const f of keys.keydown!) f({ key: '2' });
    expect(s.phase()).toBe('call');
    call(s, 'spur');
    expect(s.phase()).toBe('ride');
  });
});

describe('a spy', () => {
  const spied = (seed: number): JoustMatch => startJoust({ seed, left: jouster('torra'), right: { ...jouster('bram'), effects: [{ id: 'tent-spy', name: 'Spied on', when: { pass: 'first' }, line: '', rules: [{ kind: 'tell', honest: 1 }] }] } });
  const WILL: Record<Call, string> = { high: 'will aim high', brace: 'will set the shield', spur: 'will spur on' };
  it('says the first call outright and is right, with tells in words or without, then says no more', () => {
    for (let seed = 1; seed <= 12; seed++) for (const words of [false, true]) {
      const s = show({ joust: spied(seed), scout: 'the cook', words }); run(1300);
      const told = said(s); call(s, 'high');
      expect(told).toBe(`The cook says Bram ${WILL[s.joust().passes[0]!.calls.right]}.`);
      if (s.joust().verdict) { s.close(); continue; }
      run(9000); press(s, 'Next pass'); run(1300);
      expect(said(s)).not.toContain('The cook'); expect(node(s).querySelector('.jl-prompt')!.textContent).not.toContain('The cook');
      s.close();
    }
  });
  it('is not mentioned when nobody went', () => { const s = show(); run(1300); expect(said(s)).toBe('Watch Bram: the lance, the seat, the horse.'); });
});

describe('a signature move', () => {
  const armed = (seed = 3): JoustMatch => startJoust({ seed, left: { ...jouster('torra'), effects: moveEffects('long-goodbye') }, right: jouster('bram') });
  const button = (s: JoustScreen) => node(s).querySelector('.jl-move')! as StubNode & { hidden: boolean };
  const host: JoustScreenOptions['onCall'] = (left, m, move) => ridePass(m, { left: withAsk(left, move) });

  it('goes with the next call when armed, limits which, and is gone once spent', () => {
    const onCall = vi.fn(host), s = show({ joust: armed(), onCall });
    run(100);
    expect(button(s).hidden).toBe(false);
    expect(button(s).textContent).toContain('any solid hit is a fall');
    button(s).click();
    expect(button(s).getAttribute('aria-pressed')).toBe('true');
    call(s, 'spur');
    expect(onCall).not.toHaveBeenCalled();
    call(s, 'high');
    expect(onCall).toHaveBeenCalledWith('high', expect.anything(), 'long-goodbye');
    expect(s.joust().passes[0]!.asked!.left).toBe('long-goodbye');
    run(1000);
    expect(node(s).words()).toContain('with The Long Goodbye');
  });

  it('can be put away again, and then nothing is asked for', () => {
    const onCall = vi.fn(host), s = show({ joust: armed(), onCall });
    run(100); button(s).click(); button(s).click(); call(s, 'spur');
    expect(onCall).toHaveBeenCalledWith('spur', expect.anything(), undefined);
  });

  it('is not offered to a knight without one, and a host that loses it is told', () => {
    const plain = show(); run(100);
    expect(button(plain).hidden).toBe(true);
    const s = show({ joust: armed(), onCall: (left, m) => ridePass(m, { left }) });
    run(100); button(s).click();
    expect(() => call(s, 'high')).toThrow(/onCall/);
  });

  it('is spent in the house game too', () => {
    const fresh = newGame({ seed: 7, name: 'House Test', colours: 'lastlight-teal' });
    const house = { ...fresh.house, knights: fresh.house.knights.map((k) => ({ ...k, move: 'long-goodbye' })) };
    const into = enterCompetition({ ...fresh, house }, onThisWeek(fresh)[0]!.id, ['torra']);
    if (!into.ok) throw new Error(into.message);
    let game: Game = into.game;
    const told = vi.fn(), desk = { game: () => game, set: (g) => { game = g; }, keep: (g) => { game = g; }, saveNow: () => true, tell: told, home: () => {} } as Partial<Desk<Game>> as Desk<Game>;
    const contest = openContest(desk), at = contest.node as unknown as StubNode;
    run(100);
    at.querySelector('.jl-move')!.click();
    expect(told).toHaveBeenLastCalledWith('tell');
    at.querySelector('[data-call="high"]')!.click();
    // The steward is out of the way before they meet.
    expect(told).toHaveBeenLastCalledWith(null);
    expect(currentJoust(game.competitions.running!)?.passes[0]!.asked?.left).toBe('long-goodbye');
    contest.close?.();
  });

  it('takes the tent away once they ride out, so no key can press its buttons under the joust', () => {
    let game: Game = newGame({ seed: 3, name: 'House Test', colours: 'lastlight-teal' });
    for (let weeks = 0; weeks < 12 && !tentIn(game); weeks++) {
      game = setOut(weeks ? nextWeek(game) : game);
      for (const offer of onThisWeek(game)) {
        const rider = game.house.knights.find((k) => whyNotEnter(game, offer, [k.id]) === null), into = rider && enterCompetition(game, offer.id, [rider.id]);
        if (!into?.ok) { game = letItPass(game, offer); continue; }
        for (game = toMine(into.game); !isOver(game.competitions.running!) && !tentIn(game);) game = toMine(leaveThemToIt(game));
        if (tentIn(game)) break;
        game = finish(game).game;
      }
    }
    const desk = { game: () => game, set: (g) => { game = g; }, keep: (g) => { game = g; }, saveNow: () => true, tell: () => {}, home: () => {} } as Partial<Desk<Game>> as Desk<Game>;
    const contest = openContest(desk), at = contest.node as unknown as StubNode, press = (words: string): void => at.all().find((n) => n.tagName === 'BUTTON' && n.textContent.startsWith(words))!.click();
    press('To the tent'); expect(at.textContent).toContain('Ride out');
    press('Ride out'); run(100);
    expect(at.querySelector('.jl')).not.toBeNull(); expect(at.textContent).not.toContain('Ride out');
    contest.close?.();
  });
});

describe('who can ride', () => {
  it('takes two strangers it has never heard of, in the colours they came in', () => {
    const a = makeRecruit(11), b = makeRecruit(12), as = (r: typeof a, house: string) => ({ ...jouster('torra'), id: r.id, name: r.name, house });
    const s = show({ joust: startJoust({ seed: 5, left: as(a, 'emerald'), right: as(b, 'dragon') }), figures: { left: a, right: b }, occasion: 'Semi-final' });
    run(100);
    expect(said(s)).toBe(`${a.name} of Emerald Order against ${b.name}.`);
    expect(node(s).words()).toContain('Semi-final');
    // Painted from their looks, so there is no borrowed portrait of one of the eight.
    expect(node(s).all().some((n) => n.tagName === 'IMG')).toBe(false);
  });

  it('refuses colours that do not exist, and a joust that is already over, and leaves nothing behind', () => {
    const odd = startJoust({ seed: 1, left: jouster('torra'), right: { ...jouster('bram'), house: 'beige' } });
    expect(() => show({ joust: odd })).toThrow(/beige/);
    let over = bout(); while (!over.verdict) over = ridePass(over);
    expect(() => show({ joust: over })).toThrow(/over/);
    expect((document.body as unknown as StubNode).childNodes).toHaveLength(0);
    expect((document.head as unknown as StubNode).childNodes).toHaveLength(0);
  });
});

describe('the riders’ gestures', () => {
  it('shows only our rider before the tell, yields on an early call and waits for a public verdict', () => {
    const s = show(), panel = node(s).querySelector('.jl-salutes')!;
    run(400);
    expect(panel.hidden).toBe(false);
    expect(panel.children.map((n) => n.hidden)).toEqual([false, true]);
    call(s, 'high');
    expect(s.phase()).toBe('ride');
    expect(s.joust().verdict?.winner).toBe('left');
    expect(panel.hidden).toBe(true);
    run(4000);
    expect(panel.hidden).toBe(true);
    run(3200);
    expect(s.phase()).toBe('after');
    expect(panel.hidden).toBe(false);
    expect(panel.children.map((n) => n.hidden)).toEqual([false, false]);
    s.pause(true); expect(panel.hidden).toBe(true);
    s.pause(false); press(s, 'Replay'); run(600);
    expect(panel.hidden).toBe(true);
  });

  it('leaves the tell to the rival and skips celebrations between passes', () => {
    const s = show({ joust: bout(1), words: true }), panel = node(s).querySelector('.jl-salutes')!;
    run(1300);
    expect(panel.hidden).toBe(true);
    expect(said(s)).toBe(tellOf(s.joust(), 'right')!.line);
    call(s, 'brace'); run(7500);
    expect(s.joust().verdict).toBeNull();
    expect(panel.hidden).toBe(true);
    press(s, 'Next pass'); run(600);
    expect(s.phase()).toBe('call');
    expect(panel.hidden).toBe(true);
  });
});

describe('reading the rival', () => {
  it('leaves the tell to be seen, and still says it to a screen reader', () => {
    const s = show(), { line } = tellOf(bout(), 'right')!;
    run(1300);
    expect(said(s)).toBe('Watch Bram: the lance, the seat, the horse.'); expect(heard(s)).toBe(line);
    expect(node(s).querySelector('.jl-caller')!.getAttribute('aria-hidden')).toBe('true');
    expect(node(s).querySelector('[role="img"]')!.getAttribute('aria-label')).toContain(line);
  });

  it('prints the tell when asked, part way through too, without disturbing the joust', () => {
    const s = show({ words: true }), { line } = tellOf(bout(), 'right')!;
    run(1300); expect(said(s)).toBe(line);
    s.words(false); expect(said(s)).not.toBe(line);
    s.words(true); expect(said(s)).toBe(line); expect(s.phase()).toBe('call');
  });

  it('prints for bigger text unless the player has said otherwise', () => {
    expect([undefined, 'normal', 'large', 'larger'].map((size) => tellsInWords(undefined, size as TextSize | undefined))).toEqual([false, false, true, true]);
    expect(tellsInWords(false, 'larger')).toBe(false); expect(tellsInWords(true, 'normal')).toBe(true);
  });

  it('gives each rider one habit, the same whether or not the tell is true', () => {
    for (const id of KNIGHT_IDS) {
      const right = jouster(id), habits = new Set<string | undefined>(), truths = new Set<boolean>();
      for (let seed = 0; seed < 60; seed++) {
        const m = startJoust({ seed, left: jouster('torra'), right });
        habits.add(showing(m, 'right').nerves); truths.add(ridePass(m, { left: 'high' }).passes[0]!.calls.right === tellOf(m, 'right')!.suggests);
      }
      expect([...habits], id).toEqual([{ open: 'sweats', fair: undefined, poker: 'whistles' }[habitsOf(right).face]]); expect(truths.size, id).toBe(2);
    }
  });

  it('says after the pass what they showed and whether to have believed it', () => {
    for (const right of ['bram', 'osric'] as const) for (let seed = 1; seed < 30; seed++) {
      const m = startJoust({ seed, left: jouster('torra'), right: jouster(right) });
      expect(lesson(m, 'right', false)).toMatch(/ was honest\./); expect(lesson(m, 'right', true)).toMatch(/ was a bluff\./);
    }
    const osric = startJoust({ seed: 1, left: jouster('torra'), right: jouster('osric') });
    expect(lesson(osric, 'right', true)).toMatch(/Never trust a whistler\.$/); expect(lesson(osric, 'right', false)).toMatch(/honest\.$/);
  });
});

describe('a good call', () => {
  const lines = (seed: number, left: Call): string[] => { const s = show({ joust: bout(seed) }), out: string[] = []; call(s, left); for (let i = 0; i < 70; i++) { run(100); if (out[out.length - 1] !== said(s)) out.push(said(s)); } return out; };
  it('is shouted about before the caller says what it did, and only when it won the pass', () => {
    let good = 0;
    for (const seed of [2, 5, 7, 13]) for (const left of ['high', 'brace', 'spur'] as const) {
      const m = ridePass(bout(seed), { left }), pass = m.passes[0]!, shout = sawIt(m), told = lines(seed, left), at = told.indexOf(pass.headline);
      expect(shout !== null).toBe(pass.edge === 'left' && callEdge(left, pass.calls.right) > 0);
      expect(told[at - 1]).toBe(shout ?? (pass.fallen ? 'Contact!' : 'Here they come!')); good += shout ? 1 : 0;
      open.pop()!.close();
    }
    expect(good).toBeGreaterThanOrEqual(4);
  });
  it('is said a different way each time', () => { expect(new Set(Array.from({ length: 200 }, (_, seed) => sawIt(ridePass(bout(seed), { left: 'brace' }))).filter(Boolean)).size).toBe(4); });
});

describe('reporting each call', () => {
  it('will not take a call the day has ruled out, and says why', () => {
    const paint = { id: 'twist-paint', name: 'Wet Paint', line: '{name} will not touch it.', rules: [{ kind: 'bar', call: 'brace' }] } as const;
    const { riders } = bout(), calls: Call[] = [];
    const s = show({ joust: startJoust({ seed: 2, left: { ...riders.left, effects: [paint] }, right: riders.right }), onCall: (c, m) => { calls.push(c); return ridePass(m, { left: c }); } });
    expect(node(s).querySelector('[data-call="brace"]')!.getAttribute('aria-label')).toBe('Set shield. Not now: Wet Paint.');
    call(s, 'brace'); expect(calls).toEqual([]); expect(s.phase()).toBe('call');
    call(s, 'spur'); expect(calls).toEqual(['spur']); expect(s.phase()).toBe('ride');
  });

  it('asks once per pass, before anything plays, with the joust as it stood', () => {
    const calls: [Call, number][] = [], order: string[] = [];
    const audio: JoustAudio = { play: () => order.push('play'), ready: () => order.push('ready'), tick: () => {}, leave: () => order.push('leave') };
    const s = show({ joust: bout(3), audio, onCall: (c, m) => { calls.push([c, m.passes.length]); order.push('call'); return ridePass(m, { left: c }); } });
    call(s, 'brace'); call(s, 'spur');
    expect(calls).toEqual([['brace', 0]]);
    expect(s.phase()).toBe('ride'); expect(s.joust().passes).toHaveLength(1);
    expect(order).toEqual(['ready', 'call', 'play']);
  });

  it('stays on the call when it could not be saved, and lets the player try again', () => {
    const full = vi.fn(() => { throw new Error('disk full'); }) as unknown as JoustScreenOptions['onCall'];
    const s = show({ onCall: full });
    expect(() => call(s, 'high')).toThrow('disk full');
    expect(s.phase()).toBe('call'); expect(s.joust().passes).toHaveLength(0);
    let ok = false;
    const again = show({ onCall: (left, m) => (ok ? ridePass(m, { left }) : null) });
    call(again, 'high'); expect(again.phase()).toBe('call');
    ok = true; call(again, 'high'); expect(again.phase()).toBe('ride');
  });

  it('will not show a pass other than the one called', () => {
    for (const wrong of [(m: JoustMatch) => m, (m: JoustMatch) => ridePass(m, { left: 'spur' }), () => ridePass(bout(9), { left: 'high' })]) {
      const s = show({ onCall: (_c, m) => wrong(m) });
      expect(() => call(s, 'high')).toThrow(/onCall/); expect(s.phase()).toBe('call');
    }
  });

  it('takes 1, 2 and 3 on a keyboard, and nothing while paused', () => {
    const onCall = vi.fn((c: Call, m: JoustMatch) => ridePass(m, { left: c })), s = show({ onCall });
    s.pause(true);
    for (const f of keys.keydown!) f({ key: '3' });
    expect(onCall).not.toHaveBeenCalled();
    s.pause(false);
    for (const f of keys.keydown!) f({ key: '3' });
    expect(onCall.mock.calls[0]![0]).toBe('spur');
  });
});

describe('a joust from start to finish', () => {
  it('rides a real competition\'s joust to the verdict, saving before each pass', () => {
    const { id, name, order, stats, ...figure } = makeRecruit(77), rivals = rivalHouses(4, 1, 'emerald');
    const offer: Offer = { id: 'test', competition: 'goose', season: 1, week: 1, seed: 6 };
    const entry = enter(offer, { house: 'emerald', crowns: 999, renown: 999 }, [{ id, name, order, stats, house: 'emerald' }], rivals);
    if (!entry.ok) throw new Error(entry.message);
    let saved: Competition = entry.competition;
    const looks = Object.fromEntries(rivals.flatMap((h) => h.riders).map((r) => [r.id, r as Figure]));
    const joust = currentJoust(saved)!, done = vi.fn();
    const s = show({
      joust, figures: { left: figure, right: looks[joust.riders.right.id] ?? KNIGHTS.bram },
      onCall: (c) => { const next = makeCall(saved, c); saved = next.competition; return next.joust; }, endings: [{ label: 'Continue', act: done }],
    });
    for (let i = 0; i < 12 && !s.joust().verdict; i++) {
      call(s, 'high'); run(6500);
      expect(s.phase()).toBe('after');
      if (!s.joust().verdict) { press(s, s.joust().passes.length >= 3 ? 'Sudden death' : 'Next pass'); run(700); expect(s.phase()).toBe('call'); expect(heard(s)).toBe(tellOf(s.joust(), 'right')!.line); }
    }
    expect(said(s)).toBe(s.joust().verdict!.text);
    expect(saved.bouts).toHaveLength(1); expect(saved.bouts[0]!.score).toEqual(s.joust().score);
    press(s, 'Continue');
    expect(done).toHaveBeenCalledWith(s.joust());
  });

  it('picks up part way: the right pass, the right score, the same tell', () => {
    let m = bout(4); m = ridePass(m, { left: 'brace' });
    expect(m.verdict).toBeNull();
    const s = show({ joust: m });
    run(100);
    expect(node(s).words()).toContain('Pass 2 of 3'); expect(heard(s)).toBe(tellOf(m, 'right')!.line);
    expect(node(s).querySelectorAll('.jl-score').map((n) => n.textContent)).toEqual([String(m.score.left), String(m.score.right)]);
  });

  it('keeps sound in step: the same film again on a replay, and silence while paused', () => {
    const play = vi.fn(), tick = vi.fn(), leave = vi.fn();
    const s = show({ joust: bout(3), speed: 2, audio: { play, tick, ready: () => {}, leave } });
    call(s, 'brace'); run(3400);
    expect(tick.mock.lastCall![1]).toBe(2);
    press(s, 'Replay'); run(400);
    expect(play).toHaveBeenCalledTimes(2); expect(play.mock.calls[1]).toEqual(play.mock.calls[0]);
    tick.mockClear(); s.pause(true); run(500); expect(tick).not.toHaveBeenCalled();
    s.close(); s.close(); expect(leave).toHaveBeenCalledTimes(1);
  });

  it('brings on the next joust behind the curtain, and clears up when it closes', () => {
    const s = show();
    expect(s.load(bout(8), named, 'Final')).toBe(true); expect(s.load(bout(9), named)).toBe(false);
    run(700);
    expect(s.joust().seed).toBe(8); expect(node(s).words()).toContain('Final');
    s.close();
    expect((document.body as unknown as StubNode).childNodes).toHaveLength(0); expect(keys.keydown).toHaveLength(0);
  });
});

describe('reviewing the last pass in the joust lab', () => {
  const shots = [
    ['quarterday', 'torra', 'bram', 2, 'spur', 'unhorse', 5, 0, 'right', 'left'],
    ['stranger', 'iri', 'aldous', 2, 'spur', 'unhorse', 5, 0, 'right', 'left'],
    ['bridge', 'iri', 'aldous', 15, 'brace', 'unhorse', 3, 5, 'left', 'right'],
    ['grand', 'torra', 'bram', 1, 'spur', 'shatter', 0, 2, null, null],
    ['pigfair', 'torra', 'bram', 67, 'high', 'miss', 0, 0, null, null],
  ] as const;

  it.each(shots)('holds the HUD and replays %s without another call or soundtrack', (field, left, right, seed, rival, outcome, a, b, fallen, winner) => {
    const audio = { ready: vi.fn(), play: vi.fn(), tick: vi.fn(), leave: vi.fn() };
    const onCall = vi.fn((c: Call, m: JoustMatch) => ridePass(m, { left: c }));
    const tools = filmTools(() => document.createElement('a'));
    const s = show({ joust: matchFor({ left, right, seed }), figures: { left: KNIGHTS[left], right: KNIGHTS[right] },
      field, audio, onCall, inspect: tools.update, tools: { start: tools.buttons } });
    s.root.append(tools.strip);
    const film = tools.controls, scores = () => node(s).querySelectorAll('.jl-score').map((n) => n.textContent);
    film.replay(); film.seek(2700);
    expect(s.phase()).toBe('call');
    call(s, 'high'); run(100);
    const saved = s.joust(), script = film.script!;
    expect(saved).toMatchObject({ seed, riders: { left: { id: left }, right: { id: right } }, score: { left: a, right: b } });
    expect(script.pass).toMatchObject({ calls: { left: 'high', right: rival }, fallen, outcome });
    expect(script.winner).toBe(winner);
    expect(film.landing).toBe(fallen ? 4560 : null);
    audio.tick.mockClear();
    press(s, 'Film'); press(s, 'Exchange'); run(200);
    expect(film.time).toBe(1050);
    expect(node(s).querySelector('.jl-ride')!.hidden).toBe(false);
    expect(said(s)).toContain(saved.riders.right.name);
    press(s, '+1'); expect(film.time).toBeCloseTo(1050 + 1000 / 60);
    press(s, '−1'); expect(film.time).toBeCloseTo(1050);
    press(s, 'Contact');
    expect(film.time).toBe(script.contact);
    // Nobody is told about a fall while both of them are still in the saddle.
    expect(scores()).toEqual(fallen ? ['0', '0'] : [String(a), String(b)]); if (fallen) expect(said(s)).toBe('Contact!');
    if (fallen) { film.seek(film.landing! - 20); expect(scores()).toEqual(['0', '0']); expect(said(s)).toBe('Contact!'); expect(node(s).querySelectorAll('.jl-pop')).toHaveLength(0); }
    press(s, 'Landing'); expect(film.time).toBe(film.landing ?? script.contact);
    expect(scores()).toEqual([String(a), String(b)]); expect(said(s)).not.toBe('Contact!');
    press(s, 'Horse'); expect(film.time).toBe(600);
    expect(scores()).toEqual(['0', '0']);
    s.pause(true); s.pause(false); run(200);
    expect(film.time).toBe(600);
    press(s, 'Resume'); run(7000);
    expect(s.phase()).toBe('after');
    press(s, 'Replay'); run(600);
    expect(film.time).toBe(600);
    expect(scores()).toEqual(['0', '0']);
    expect(film.match()).toBe(saved); expect(film.script).toBe(script);
    expect(onCall).toHaveBeenCalledOnce(); expect(audio.play).toHaveBeenCalledOnce();
    expect(audio.leave).toHaveBeenCalledOnce(); expect(audio.tick).not.toHaveBeenCalled();
  });

  it('lands at the real instant in reduced motion and restores sound on a fresh bout', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const audio = { ready: vi.fn(), play: vi.fn(), tick: vi.fn(), leave: vi.fn() };
    let film!: FilmControls;
    const s = show({ audio, inspect: (now) => { film = now; } });
    call(s, 'high');
    expect(film.landing).toBe(3340);
    film.seek(film.landing!);
    expect(riderAt(film.script!, 'right', film.time).fall?.landed).toBe(true);
    film.seek(-1); expect(film.time).toBe(0);
    film.seek(Number.NaN); expect(film.time).toBe(0);
    film.seek(99999); expect(s.phase()).toBe('after');
    s.load(bout(67), named);
    expect(film.script).toBeNull(); expect(film.held).toBe(false);
    call(s, 'high'); run(100);
    expect(audio.play).toHaveBeenCalledTimes(2); expect(audio.tick).toHaveBeenCalledWith(100, 1);
  });
});
