// Fights you can hear and follow: the sounds of the melee, the castle, the parrot and the odd contests, an arm coming off, a banner carried
// away, and captions that don't say the same thing twice. None of it may change who wins.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KNIGHTS, type Figure } from '../../src/art/knights';
import { CONTEST_IDS, CONTESTS, contestOver, MOVES, playRound, ranking, startContest, type Contest } from '../../src/knights/contest';
import { openContest } from '../../src/knights/contest/screen';
import { filmOf as contestFilm } from '../../src/knights/contest/screen/film';
import { contestSoundtrack } from '../../src/knights/contest/screen/sounds';
import { fightBeat, MELEE_TUNING, musterCall, placingCall, simulateMelee, type Melee } from '../../src/knights/melee';
import { openMelee, type MeleeScreen } from '../../src/knights/melee/screen';
import { looseAt, manAt, POLE, pullAt } from '../../src/knights/melee/screen/film';
import { meleeSoundtrack } from '../../src/knights/melee/screen/sounds';
import { advance, armWords, fightFilm, paceOf } from '../../src/knights/melee/screen/wound';
import { makeRecruit } from '../../src/knights/people';
import { openPopinjay } from '../../src/knights/popinjay';
import { filmOf as arrowFilm } from '../../src/knights/popinjay/film';
import { arrowSoundtrack } from '../../src/knights/popinjay/sounds';
import { shoot, skipTo } from '../../src/knights/archery';
import { openSiege } from '../../src/knights/siege/screen';
import { jobsCall, stormBeat, stormCall } from '../../src/knights/siege';
import { filmFor as siegeFilm } from '../../src/knights/siege/screen/film';
import { siegeSoundtrack } from '../../src/knights/siege/screen/sounds';
import { KNIGHT_SOUNDS, type Soundtrack } from '../../src/knights/sound';
import { open as openPopinjayLab } from '../../src/labs/knights/popinjay/state';
import { boutFromHash, musterFor } from '../../src/labs/knights/melee/state';
import { figuresFor, raidFromHash, stormFor } from '../../src/labs/knights/siege/state';
import { stubDocument, StubNode } from '../ui/stubDom';
import { mixed, usual } from './meleeBots';

const labMelee = (seed: number): Melee => { const b = boutFromHash('', seed); return musterCall(musterFor(b), placingCall(b.placing)).melee!; };
/** Every beat of a melee as the screen shows it. */
const shown = (seed: number, still = false) => {
  const out: { m: Melee; film: ReturnType<typeof fightFilm>['film']; wound: ReturnType<typeof fightFilm>['wound'] }[] = [];
  for (let m = labMelee(seed); !m.verdict;) { const next = fightBeat(m); out.push({ m: next, ...fightFilm(m, next, KNIGHTS, still) }); m = next; }
  return out;
};
const melees = Array.from({ length: 60 }, (_, i) => shown(i + 1));
/** The beat an arm comes off, in a melee where one does. */
const cut = melees.flat().find(({ wound }) => wound && wound.at >= 0)!;
const stolen = melees.flat().find(({ film }) => film.thief)!;

const people = Array.from({ length: 8 }, (_, i) => makeRecruit(i + 20));
const finish = (c: Contest, moves: Parameters<typeof playRound>[1] = {}): Contest => { let at = c; while (!contestOver(at)) at = playRound(at, moves); return at; };

describe('who wins', () => {
  // Written down before any of this was added. If you meant to change the rules of either, write down the new ones.
  it('is what it always was', () => {
    const fights = [1, 2, 3, 4, 5, 6].map((i) => simulateMelee({ seed: i * 7919, left: usual(mixed('l', i), i + 99), right: usual(mixed('r', i), i) }));
    expect(fights.map((m) => `${m.verdict!.winner} ${m.verdict!.by} ${m.beats.length}`)).toEqual(['right last standing 10', 'left judges 16', 'right last standing 12', 'left judges 16', 'right last standing 9', 'left judges 16']);
    expect(CONTEST_IDS.map((id) => ranking(finish(startContest(id, 7, people.slice(0, 5)))).map((r) => r.score))).toEqual([[40, 27, 25, 23, 11], [55, 50, 21, 21, 19], [68, 36, 29, 23, 21], [39, 14, 9, 5, 4]]);
  });
});

describe('what it sounds like', () => {
  const sound = (t: Soundtrack, length: number): void => {
    expect(t.cues.length).toBeGreaterThan(0);
    t.cues.reduce((was, c) => { expect(KNIGHT_SOUNDS[c.sound], c.sound).toBeDefined(); expect(c.at).toBeGreaterThanOrEqual(was); expect(c.at).toBeLessThanOrEqual(length); expect(Math.abs(c.pan ?? 0)).toBeLessThanOrEqual(1); return c.at; }, 0);
    t.crowd.reduce((was, c) => { expect(c.at).toBeGreaterThanOrEqual(was); expect(c.level).toBeLessThanOrEqual(1); return c.at; }, 0);
  };
  const has = (t: Soundtrack, name: string): boolean => t.cues.some((c) => c.sound === name);

  it('has a noise for everything in a melee, and starts with the horn', () => {
    for (const beats of melees.slice(0, 20)) beats.forEach(({ film, wound }, i) => {
      const t = meleeSoundtrack(film, wound);
      if (t.cues.length) sound(t, film.length);
      expect(has(t, 'horn')).toBe(i === 0);
      expect(t.cues.filter((c) => c.sound === 'drum')).toHaveLength(looseAt(film) === null ? 0 : 3);
      expect(meleeSoundtrack(film, wound)).toEqual(t);
    });
  });
  it('gets louder as a banner comes loose', () => {
    const { film, wound } = melees.flat().find(({ film: f }) => f.after.pull.left > f.before.pull.left + 0.2 && !f.after.verdict)!, { crowd } = meleeSoundtrack(film, wound);
    expect(crowd[1]!.level).toBeGreaterThan(crowd[0]!.level);
  });
  it('has one at the castle, at the parrot, and for every way a contest can go', () => {
    const raid = raidFromHash('', 12);
    let s = stormCall(stormFor(raid), jobsCall(raid.jobs)).siege; const heard = new Set<string>();
    for (; s && !s.verdict;) { const next = stormBeat(s), film = siegeFilm(s, next), t = siegeSoundtrack(film); if (t.cues.length) sound(t, film.length); for (const c of t.cues) heard.add(c.sound); s = next; }
    expect([...heard]).toEqual(expect.arrayContaining(['horn', 'ram', 'bowstring']));
    const { game } = openPopinjayLab({ knight: 'cael', seed: 12 });
    game.shots.concat(skipTo(shoot(skipTo(game, 'cael'), 'near'), 'cael').shots).forEach((shot, i) => { const film = arrowFilm(shot, i, false), t = arrowSoundtrack(film, null); sound(t, film.length); expect(has(t, 'bowstring')).toBe(true); });
    for (const id of CONTEST_IDS) for (const move of MOVES) for (let seed = 1; seed < 12; seed++) { const c = startContest(id, seed, people), film = contestFilm(c, playRound(c, { [people[0]!.id]: move })); sound(contestSoundtrack(id, film), film.length); }
  });
});

describe('an arm coming off', () => {
  it('is a story and not a habit: about one melee in six', () => {
    let arms = 0; const n = 600;
    for (let i = 1; i <= n; i++) {
      const figures: Record<string, Figure> = {};
      const team = (tag: string, from: number) => [0, 1, 2, 3].map((k) => { const id = tag + k, r = makeRecruit(i * 131 + k * 17 + from, { tier: 'solid' }); figures[id] = r; return { id, name: r.name, house: 'dragon', order: r.order, stats: r.stats }; });
      if (armWords(simulateMelee({ seed: i * 7919, left: usual(team('l', 0), i + 99), right: usual(team('r', 500_009), i) }), figures)) arms++;
    }
    expect(arms / n).toBeGreaterThan(0.1); expect(arms / n).toBeLessThan(0.24);
  });
  it('stops, creeps until the grip is found, and comes out at the same moment however it is cut into frames', () => {
    const { film, wound } = cut, pace = paceOf(film, wound), run = (step: number, ms: number): number => { let s = { t: 0, held: 0 }; for (let gone = 0; gone < ms; gone += step) s = advance(pace, s, step); return s.t; };
    expect(run(1, wound!.at + 100)).toBeCloseTo(wound!.at);
    expect(run(10, 8000)).toBeCloseTo(run(80, 8000), 3);
    const took = (wound!.grip - wound!.at) / 0.35 + 120; expect(run(5, wound!.at + took - 20)).toBeLessThan(wound!.grip);
    expect(wound!.near(wound!.at - 1)).toBe(0); expect(wound!.near(wound!.at + 100)).toBe(1); expect(wound!.near(film.length)).toBe(0);
  });
  it('is hushed, and then one person is not', () => {
    const { film, wound } = cut, { cues, crowd } = meleeSoundtrack(film, wound);
    expect(crowd.find((c) => c.at === wound!.at)!.level).toBeLessThan(0.15);
    expect(cues.filter((c) => c.sound === 'whoop')).toHaveLength(1); expect(cues.find((c) => c.sound === 'whoop')!.at).toBeGreaterThan(wound!.grip);
  });
  it('is told the same way from the beat it happens to the very end, moving or not', () => {
    const seed = melees.findIndex((beats) => beats.includes(cut)) + 1, beats = shown(seed, true), first = beats.find(({ m }) => armWords(m, KNIGHTS))!;
    expect(first.m.beats).toHaveLength(cut.m.beats.length); expect(first.wound!.near(first.wound!.at + 100)).toBe(0);
    for (const { m } of beats.slice(first.m.beats.length)) expect(armWords(m, KNIGHTS)).toEqual(armWords(first.m, KNIGHTS));
  });
});

describe('a banner', () => {
  it('leaves in the hands of somebody on the side that pulled it up', () => {
    const { film } = stolen, { i, at } = film.thief!, { winner } = film.after.verdict!, home = winner === 'left' ? -1 : 1;
    expect(film.after.men[i]!.side).toBe(winner); expect(film.after.men[i]!.wind).toBeGreaterThan(0);
    expect(manAt(film, i, at - 1).carrying).toBeFalsy();
    const from = manAt(film, i, at), to = manAt(film, i, film.length);
    expect(from.carrying && to.carrying).toBe(true); expect((to.x - from.x) * home).toBeGreaterThan(POLE.x);
  });
  it('gets a drum as it passes the mark, once', () => {
    const { film } = melees.flat().find(({ film: f }) => looseAt(f) !== null)!, at = looseAt(film)!, { drum } = MELEE_TUNING.show, most = (t: number) => Math.max(pullAt(film, 'left', t), pullAt(film, 'right', t));
    expect(most(at - 40)).toBeLessThan(drum); expect(most(at)).toBeGreaterThanOrEqual(drum);
  });
});

it('never tells a joke twice in one round of an odd contest, even with eight doing the same thing', () => {
  for (const id of CONTEST_IDS) for (const move of MOVES) for (let seed = 1; seed < 40; seed++) {
    const { rounds } = playRound(startContest(id, seed, people), Object.fromEntries(people.map((p) => [p.id, move]))), bare = rounds[0]!.turns.map((t) => t.line.replace(people.find((p) => p.id === t.id)!.name, '{name}'));
    expect(new Set(bare).size, bare.join('\n')).toBe(bare.length);
  }
  for (const id of CONTEST_IDS) for (const move of MOVES) for (const line of [...CONTESTS[id].moves[move].went, ...CONTESTS[id].moves[move].wrong]) expect(line.split('{name}').length).toBeLessThan(3);
});

describe('the four screens that used to be silent', () => {
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => undefined), set: () => true });
  let frames: ((now: number) => void)[] = [], now = 0;
  beforeEach(() => {
    stubDocument(); frames = []; now = 0;
    vi.spyOn(StubNode.prototype, 'getContext').mockReturnValue(ctx as never); vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.stubGlobal('Image', class {}); vi.stubGlobal('window', { devicePixelRatio: 1, addEventListener: () => {}, removeEventListener: () => {} });
    vi.stubGlobal('requestAnimationFrame', (f: (n: number) => void) => frames.push(f)); vi.stubGlobal('cancelAnimationFrame', () => { frames = []; });
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  const run = (ms: number): void => { for (const end = now + ms; now < end;) { now += 50; frames.splice(0).forEach((f) => f(now)); } };
  const ears = () => ({ ready: vi.fn(), follow: vi.fn<(t: Soundtrack, on?: boolean) => void>(), tick: vi.fn<(t: number, rate?: number) => void>(), leave: vi.fn() });
  const click = (root: HTMLElement, what: (n: StubNode) => boolean): void => (root as unknown as StubNode).all().find((n) => n.tagName === 'BUTTON' && !n.hidden && what(n))!.click();
  const horn = (n: StubNode): boolean => n.textContent === 'Sound the horn', endings = [{ label: 'Continue', act: () => {} }];

  it('blow the horn when you tap it, and stop when you leave', () => {
    const melee = ears(), siege = ears();
    for (const [audio, s] of [
      [melee, openMelee(document.body, { muster: musterFor(boutFromHash('', 12)), figures: KNIGHTS, onCall: (call, m) => musterCall(m, call), endings, audio: melee })],
      [siege, openSiege(document.body, { storm: stormFor(raidFromHash('', 12)), figures: figuresFor(raidFromHash('', 12)), onCall: (call, m) => stormCall(m, call), endings, audio: siege })],
    ] as const) {
      expect(audio.ready).toHaveBeenCalled(); expect(audio.follow).not.toHaveBeenCalled();
      click(s.root, horn); run(100);
      expect(audio.follow.mock.calls[0]![0].cues[0]).toMatchObject({ at: 0, sound: 'horn' });
      s.pause(true); audio.tick.mockClear(); run(300); for (const [, rate] of audio.tick.mock.calls) expect(rate).toBe(0);
      s.close(); expect(audio.leave).toHaveBeenCalledTimes(1);
    }
  });
  it('follow every turn at the parrot and the pies', () => {
    const pj = ears(), pies = ears(), c = startContest('pies', 3, people.slice(0, 5));
    const p = openPopinjay(document.body, { ...openPopinjayLab({ knight: 'cael', seed: 12 }), me: 'cael', onCall: (stand, g) => skipTo(shoot(g, stand), 'cael'), endings, audio: pj });
    run(200); expect(pj.follow).toHaveBeenCalled(); p.close(); expect(pj.leave).toHaveBeenCalledTimes(1);
    const s = openContest(document.body, { contest: c, figures: Object.fromEntries(people.map((x) => [x.id, { look: x.look, mount: x.mount, house: 'dragon' as const }])), onCall: (move, x) => playRound(x, { [people[0]!.id]: move }), endings, audio: pies });
    (s.root as unknown as StubNode).querySelector('[data-move="safe"]')!.click(); run(200);
    expect(pies.follow).toHaveBeenCalledTimes(1); s.close(); expect(pies.leave).toHaveBeenCalledTimes(1);
  });
  it('show how loose each banner is in place of a beat count', () => {
    const s: MeleeScreen = openMelee(document.body, { muster: musterFor(boutFromHash('', 12)), figures: KNIGHTS, onCall: (call, m) => musterCall(m, call), endings }), root = s.root as unknown as StubNode;
    click(s.root, horn); run(4000); expect(root.words()).not.toMatch(/Beat \d/); expect(root.querySelector('.ml-tug')!.getAttribute('aria-label')).toMatch(/^Your banner is \d+% loose, theirs \d+%\. Supper in \d+\.$/); s.close();
  });
});
