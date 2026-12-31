// The house game's screens: comfortable on a phone, every one of them found, and the picks they make for you.
import { describe, expect, it } from 'vitest';
import { COMPETITION_IDS, COMPETITIONS } from '../../src/knights/tourney';
import { canEnter, enterCompetition, finish, leaveThemToIt, isOver, LINES, newGame, nextWeek, onThisWeek, OPENS, SCREENS, playable, sportFor, whyNotEnter, type Game } from '../../src/knights/game';
import { ARMOURY_TUNING } from '../../src/knights/armoury';
import { FAVOUR } from '../../src/knights/liege';
import { LODGERS } from '../../src/knights/lodgers';
import { GAME_CSS } from '../../src/knights/ui/gameStyle';
import { comfortProblems } from '../../src/knights/ui/rules';
import { ARMOURY_CSS } from '../../src/knights/ui/screens/armoury';
import { OPENERS } from '../../src/knights/ui/screens/contest';
import { firstPick } from '../../src/knights/ui/screens/entry';
import { howItWent, howMany, list, shapeOf, whoFor } from '../../src/knights/ui/words';
import { letItPass, setOut } from './onTour';

const PLAIN = { id: 'x', season: 1, week: 1, seed: 1 };

const start = (seed = 7): Game => newGame({ seed, name: 'House Test', colours: 'lastlight-teal' });

describe('the look', () => {
  it('keeps the phone comfort rules', () => expect(comfortProblems(GAME_CSS + ARMOURY_CSS)).toEqual([]));
  // WebKit 26.0 crashed when a page opened and moved the steward's strip while its transform was still sliding.
  it('only ever slides the steward up and down, so moving the strip starts no slide', () => {
    const slides = [...GAME_CSS.matchAll(/([^{}]*\.kh-(?:steward|say)[^{}]*)\{([^{}]*)\}/g)].flatMap(([, , rule]) => [...rule!.matchAll(/(?:^|[;\s])transform:\s*([^;]+)/g)].map((m) => m[1]!.trim()));
    expect(slides.length).toBeGreaterThan(1);
    expect(slides.filter((t) => !t.startsWith('translateY('))).toEqual([]);
  });
  it('moves a page down for the steward, so the strip covers nothing on it', () => {
    expect(GAME_CSS).toMatch(/\.kh-steward\.is-on\) > \.kh-over \.kn-screen > \.kn-head \{ margin-bottom: var\(--kh-said/);
    expect(GAME_CSS).toMatch(/:has\(\.kh-over \.kn-screen\) \.kh-steward \{ top: var\(--kh-head/);
  });
  it('keeps every line of the steward short enough for the strip', () => {
    for (const line of Object.values(LINES)) expect(line.length, line).toBeLessThanOrEqual(90);
  });
});

describe('the list of screens', () => {
  it('has one of each, and a file behind every one', async () => {
    expect(new Set(SCREENS.map((s) => s.id)).size).toBe(SCREENS.length);
    for (const s of SCREENS) expect(typeof (await s.load()).open, s.id).toBe('function');
  }, 30_000);
  it('brings in one new thing at a time, and says hello for each', () => {
    const weeks = [...Object.values(OPENS), FAVOUR.firstWeek, LODGERS.first + 1];
    expect(new Set(weeks).size).toBe(weeks.length);
    for (const big of [4, 12]) expect(weeks).not.toContain(big);
    // The armoury is the one thing that opens on a big day: the first Quarter-Day is when anybody first asks what to wear.
    expect(ARMOURY_TUNING.opens).toBe(4);
    // Only what unlocks for good. Whoever turns up at court comes and goes. The showground is where a tourney of your own is held, and arrives with it.
    const there = (g: Game): string[] => SCREENS.filter((s) => s.hello && s.id !== 'court' && s.id !== 'grounds' && s.when && s.when(g)).map((s) => s.id);
    let game = start(), was = there(game);
    expect(was).toEqual([]);
    while (game.house.season === 1) {
      game = nextWeek(game); const now = there(game);
      expect(now.length - was.length, `week ${game.house.week}`).toBeLessThanOrEqual(1); was = now;
    }
    expect(was.sort()).toEqual(['armoury', 'calendar', 'feast', 'hiring', 'hosting', 'knights', 'land', 'letters', 'quests']);
  });
});

describe('a competition on the calendar', () => {
  it('can fetch each sport on demand without a house or a call', async () => {
    for (const [sport, load] of Object.entries(OPENERS)) expect(typeof await load(), sport).toBe('function');
  });
  it('has a screen to play it on, and nothing else has', () => {
    for (const id of COMPETITION_IDS) expect(playable(id), id).toBe(sportFor(id) === 'joust' || OPENERS[sportFor(id)] !== undefined);
  });
});

describe('who is picked already', () => {
  it('is Torra for the goose', () => { const g = start(); expect(firstPick(g, onThisWeek(g)[0]!)).toEqual(['torra']); });
  it('can always be entered as they stand, for two seasons', () => {
    let game = start(12), entered = 0;
    while (game.house.season <= 2) {
      game = setOut(game);
      for (const offer of onThisWeek(game)) {
        if (!canEnter(game, offer)) { game = letItPass(game, offer); continue; }
        const ids = firstPick(game, offer);
        expect(whyNotEnter(game, offer, ids), COMPETITIONS[offer.competition].title).toBeNull();
        const into = enterCompetition(game, offer.id, ids);
        if (!into.ok) throw new Error(into.message);
        game = into.game; entered++;
        while (!isOver(game.competitions.running!)) game = leaveThemToIt(game);
        game = finish(game).game;
        const { finished } = game.competitions, done = finished[finished.length - 1]!;
        expect(howItWent(game, done)).toContain(done.finishes[0]!.for);
      }
      game = nextWeek(game);
    }
    expect(entered).toBeGreaterThan(12);
  });
});

describe('the words', () => {
  it('say what a competition is and who it is for', () => {
    expect(shapeOf({ ...PLAIN, competition: 'goose' })).toBe('Single joust');
    expect(shapeOf({ ...PLAIN, competition: 'bridge' })).toBe('Hold the bridge, 5 challengers');
    expect(shapeOf({ ...PLAIN, competition: 'pies' })).toBe('Odd contest, 5 knights');
    expect(whoFor({ ...PLAIN, competition: 'goose' })).toBeNull();
    expect(whoFor({ ...PLAIN, competition: 'garden' })).toBe('Paladins, Clerics and Commanders only. Houses with 20 renown.');
    expect(howMany({ ...PLAIN, competition: 'neighbours' })).toBe('Send 3 knights');
    expect(list(['a', 'b', 'c'])).toBe('a, b and c');
  });
});
