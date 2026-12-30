// A day at a stage that doesn't get in its own way: who is picked for you, going straight in, the village's notice, and how it is all put.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  boardNow, CHECKS, enterCompetition, finish, homeStory, isOver, leaveThemToIt, newGame, nextUp, nextWeek, ridesIn, seeEnd, sitOut, stageNow, type Desk, type Game,
} from '../../src/knights/game';
import { turnOf } from '../../src/knights/house';
import { settle, type Competition } from '../../src/knights/tourney';
import { open as contestPage } from '../../src/knights/ui/screens/contest';
import { firstPick, open as entryPage } from '../../src/knights/ui/screens/entry';
import { open as knightsPage } from '../../src/knights/ui/screens/knights';
import { oddsText } from '../../src/knights/ui/words';
import { StubNode, stubDocument } from '../ui/stubDom';
import { goThere, readyFor } from './onTour';

vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), statIcon: () => new StubNode('span'), coin: () => new StubNode('i'), crowns: (n: number) => new StubNode('span', String(n)), dressed: (n: unknown) => n }));
vi.mock('../../src/knights/joust/canvas', async (real) => ({ ...(await real<object>()), toCanvas: () => new StubNode('canvas') }));
beforeEach(() => stubDocument());
afterEach(() => { vi.unstubAllGlobals(); });

const YOURS = 'lastlight-teal';
const start = (seed = 7): Game => { const g = newGame({ seed, name: 'House Test', colours: YOURS }); return { ...g, house: { ...g.house, crowns: 5000 } }; };
const weeksOn = (g: Game, n: number): Game => (n > 0 ? weeksOn(nextWeek(g), n - 1) : g);
/** Everybody well, rested and at home, `n` weeks in. */
const fresh = (n: number): Game => { const g = weeksOn(start(), n); return { ...g, house: { ...g.house, hurt: {}, busy: {}, owed: 0 }, legs: { tiredness: {} } }; };
const promised = (g: Game, id: string): Game => ({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === id ? { ...k, promise: { id: 'grand' as const, since: 1, until: turnOf(g.house) } } : k)) } });
const enter = (g: Game, ids = firstPick(g, nextUp(g)!)): Game => { const done = enterCompetition(g, nextUp(g)!.id, ids); if (!done.ok) throw new Error(done.message); return done.game; };
const over = (g: Game): Game => { while (!isOver(g.competitions.running!)) g = leaveThemToIt(g); return finish(g).game; };
const deskFor = (start: Game): { now: Game; went: string[]; desk: Desk<Game> } => { const at = { now: start, went: [] as string[], desk: {} as Desk<Game> }; at.desk = { game: () => at.now, set: (n: Game) => { at.now = n; }, keep: (n: Game) => { at.now = n; }, saveNow: () => true, say: () => {}, tell: () => {}, go: (s: string) => { at.went.push(s); }, home: () => { at.went.push('village'); } } as unknown as Desk<Game>; return at; };
const words = (page: { node: unknown }): string => (page.node as StubNode).textContent;

describe('who is picked for you', () => {
  // Week 8 of the first season is the melee and then the joust, and week 12 the Grand Tourney: the melee, the castle and the joust.
  it('is a full team where a house fights as one, and one knight for a joust', () => {
    const g = readyFor(fresh(7), 'melee');
    expect(g.house.knights.length).toBe(4); expect(firstPick(g, nextUp(g)!)).toHaveLength(4);
    expect(firstPick(sitOut(g), nextUp(sitOut(g))!)).toHaveLength(1);
  });
  it('leaves out the spent, and whoever it would break your word to, unless it takes them to make up the number', () => {
    const g = readyFor(promised(fresh(11), 'pip'), 'melee'), offer = nextUp(g)!, worn = (...ids: string[]): Game => ({ ...g, legs: { tiredness: { ...g.legs.tiredness, ...Object.fromEntries(ids.map((id) => [id, 100])) } } });
    expect(firstPick(g, offer).sort()).toEqual(['aldous', 'cael', 'torra']);
    expect(firstPick(worn('torra'), offer).sort()).toEqual(['aldous', 'cael']);
    // Two are needed. Somebody spent goes before your word does.
    const two = firstPick(worn('torra', 'cael'), offer);
    expect(two).toHaveLength(2); expect(two).toContain('aldous'); expect(two).not.toContain('pip');
  });
  it('puts whoever you promised the Grand Tourney in the Grand Tourney, however they feel', () => {
    const g = readyFor(promised(fresh(11), 'pip'), 'grand');
    expect(firstPick({ ...g, legs: { tiredness: { pip: 100 } } }, nextUp(g)!)).toEqual(['pip']);
  });
  it('keeps somebody back for the last of the day', () => {
    let g = over(enter(readyFor(fresh(11), 'melee')));
    expect(nextUp(g)!.competition).toBe('castle');
    g = { ...g, house: { ...g.house, hurt: {} }, legs: { tiredness: {} } };
    expect(firstPick(g, nextUp(g)!)).toHaveLength(3);
    g = over(enter(g));
    expect(firstPick({ ...g, house: { ...g.house, hurt: {} } }, nextUp(g)!)).toHaveLength(1);
  });
});

describe('going in', () => {
  it('is straight to the contest, with nobody shown leaving home for where they are already', () => {
    const at = deskFor(readyFor(fresh(7), 'melee')), page = entryPage(at.desk, nextUp(at.now)!.id);
    (page.node as unknown as StubNode).all().find((n) => n.tagName === 'BUTTON' && n.className.includes('kn-main'))!.click();
    // The first event of the day used to go home first.
    if (!at.now.competitions.running) (page.node as unknown as StubNode).all().filter((n) => n.tagName === 'BUTTON' && n.className.includes('kn-main')).pop()!.click();
    page.close?.();
    expect(at.now.competitions.running?.offer.stage).toBeTruthy(); expect(at.went).toEqual(['contest']);
    expect(ridesIn(at.now).filter((r) => r.next)).toEqual([]);
  });
});

describe('the village’s notice', () => {
  it('has this week’s stage first, in its own card, then whatever you are halfway through instead', () => {
    const g = fresh(7), stop = stageNow(g)!, b = boardNow(g);
    expect(b.fixture).toMatchObject({ screen: 'stage', host: stop.host, on: false }); expect(b.rows.some((r) => r.screen === 'stage' || r.screen === 'road')).toBe(false);
    const on = boardNow(enter(readyFor(g, 'melee')));
    expect(on.fixture).toMatchObject({ screen: 'contest', host: stop.host, on: true }); expect(on.offers).toEqual([]);
  });
  it('puts what would keep behind one row, and never more than four before it unless they all end this week', () => {
    let folded = 0;
    for (let g = start(); turnOf(g.house) < 40; g = nextWeek(g)) {
      const { fixture, offers, rows, later } = boardNow(g), ends = rows.length + offers.length + (fixture ? 1 : 0);
      if (later.length) { folded++; expect(later.length).toBeGreaterThan(1); expect(ends, `turn ${turnOf(g.house)}`).toBeLessThanOrEqual(4); }
      expect(new Set([...rows, ...later].map((r) => r.screen)).size).toBe(rows.length + later.length);
    }
    expect(folded).toBeGreaterThan(5);
    // Something new has a row of its own for the week it is new, and is one of many after that.
    const at = (turn: number): ReturnType<typeof boardNow> => boardNow(weeksOn(start(), turn - 1));
    expect(at(15).rows.map((r) => r.screen)).toContain('keep'); expect(at(17).later.map((r) => r.screen)).toContain('keep');
  });
  it('leads to how the day ended until somebody has been to look, in an old save as well', () => {
    let g = goThere(fresh(7));
    while (nextUp(g)) g = sitOut(g);
    expect(boardNow(g).fixture).toMatchObject({ screen: 'stage', note: 'How it ended' });
    const seen = seeEnd(g);
    expect(boardNow(seen).fixture).toBeNull(); expect(seeEnd(seen)).toBe(seen); expect(CHECKS.stages(seen.stages)).toBeNull();
    expect(nextWeek(seen).stages.trip?.seen).toBeUndefined();
  });
});

describe('how it is put', () => {
  it('says how the first of a knockout looks when winning it all is a long way off, and keeps the number', () => {
    const o = { win: 0.02, crowns: 0, renown: 0, hurt: 0, points: 1.2, first: { name: 'Fenella', win: 0.5 } };
    expect(oddsText(o, true)).toEqual({ says: 'About even against Fenella, about 1 point', all: 0.02 });
    expect(oddsText({ ...o, win: 0.3 }, false)).toEqual({ says: '30% chance of winning', all: null });
  });
  it('gives nobody a place on a bridge, or for losing to the only other person there', () => {
    // A phone that asks for less motion has its prize told at once, not counted out.
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const lose = (competition: 'bridge' | 'goose'): string => {
      for (let seed = 1; seed < 60; seed++) {
        const base = start(seed), on = base.competitions.calendar[0]!, g: Game = { ...base, competitions: { ...base.competitions, calendar: [{ ...on, competition, seed }] } }, into = enterCompetition(g, on.id, ['pip']);
        if (!into.ok) throw new Error(into.message);
        let end = into.game;
        while (!isOver(end.competitions.running!)) end = leaveThemToIt(end);
        const c: Competition = end.competitions.running!;
        if (settle(c).record.pip!.won) continue;
        return words(contestPage(deskFor(end).desk));
      }
      throw new Error('Nobody ever lost');
    };
    expect(lose('bridge')).toContain('Held off nobody'); expect(lose('bridge')).not.toMatch(/\d(st|nd|rd|th) place/); expect(lose('goose')).not.toMatch(/\d(st|nd|rd|th) place/);
  });
  it('gives a family its capital at the start of any sentence', () => {
    expect(homeStory(start(), 'hedge', { good: true, who: 'torra', family: 'fennimore' })).toContain('. The Fennimores are');
  });
  it('has everybody’s rating in the list of knights', () => {
    const list = (knightsPage(deskFor(fresh(7)).desk).node as unknown as StubNode).all().filter((n) => n.className.includes('kh-rated'));
    expect(list).toHaveLength(4); for (const n of list) expect(n.textContent).toMatch(/^Rated \d+$/);
  });
});
