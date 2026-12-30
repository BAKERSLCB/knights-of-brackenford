// What the other houses are better or worse at for one day of the tour, so that no event is won much more often than another. The page says it
// before you choose, the odds have it in them, and a day begun under other numbers is finished under those.
import { describe, expect, it, vi } from 'vitest';
import { HOUSE_IDS } from '../../src/art/knights/palette';
import { chances, CHECKS, enterCompetition, finish, gameFrom, isOver, leaveThemToIt, newGame, nextUp, nextWeek, saveOf, stageNow, type Desk, type Game } from '../../src/knights/game';
import { HORSE_NOTES } from '../../src/knights/armoury';
import { PAIRS_DAY } from '../../src/knights/pairs';
import { currentPairs, dayNote, enter, HOLDING, numbersOf, outlook, PRACTISING, rideOut, rideWithout, rivalHouses, SHOOTING, skipToMine, stageDraw, stageOffers, TOUR, UNPRACTISED, type Competition, type CompetitionId, type Entrant, type Offer } from '../../src/knights/tourney';
import { pairToPair } from '../../src/knights/ui/foot';
import { open as entryPage } from '../../src/knights/ui/screens/entry';
import { StubNode, stubDocument } from '../ui/stubDom';
import { signedForGood } from './forGood';
import { readyFor } from './onTour';

vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), statIcon: () => new StubNode('span'), coin: () => new StubNode('i'), dressed: (n: unknown) => n, crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/joust/canvas', () => ({ toCanvas: () => new StubNode('canvas') }));

const YOU = HOUSE_IDS[0]!, seeds = Array.from({ length: 20 }, (_, i) => i + 1), saved = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const offerFor = (seed: number, what: CompetitionId): Offer => stageOffers(seed, 2, 4, HOUSE_IDS[1]!, [what, 'lists'])[0]!;
const mine = (id = 'a'): Entrant => ({ id, name: `Knight ${id}`, house: YOU, order: 'Squire', stats: { strength: 60, speed: 60, defense: 60, melee: 60, piety: 60, archery: 60 } });
/** Somebody some points better at everything, or worse. */
const by = (e: Pick<Entrant, 'stats'>, points: number): Entrant['stats'] => Object.fromEntries(Object.entries(e.stats).map(([s, n]) => [s, Math.max(1, Math.min(99, n + points))])) as unknown as Entrant['stats'];
const POINTS = { hats: TOUR.shoots, pies: -TOUR.worse.pies, poetry: -TOUR.worse.poetry, dragons: -TOUR.worse.dragons, chariots: -TOUR.worse.chariots, castle: TOUR.holds, foot: TOUR.practised } as const;
const NOTHING = ['popinjay', 'melee', 'beasts', 'lists'] as const;

describe('a day the other houses are better or worse at', () => {
  it.each([...Object.entries(POINTS), ...NOTHING.map((s) => [s, 0] as const)] as [CompetitionId, number][])('is the same for everybody they send to %s, and leaves yours alone', (what, points) => {
    let seen = 0;
    for (const seed of seeds) {
      const houses = rivalHouses(seed, 2, YOU), all = houses.flatMap((h) => h.riders), ours = Array.from({ length: numbersOf(offerFor(seed, what)).enter[1] }, (_, i) => mine(`a${i}`));
      for (const e of stageDraw(offerFor(seed, what), ours, houses, YOU)) {
        const born = all.find((r) => r.id === e.id); if (born) { seen++; expect(e.stats).toEqual(by(born, points)); }
        if (ours.some((o) => o.id === e.id)) expect(e.stats).toEqual(mine().stats);
      }
    }
    expect(seen).toBeGreaterThan(100);
  });
  it('is said in words made from the same numbers, and nothing is said where there is nothing to say', () => {
    const says = (what: CompetitionId): string | null => dayNote(offerFor(1, what));
    expect(says('hats')).toBe(SHOOTING(TOUR.shoots)); expect(says('hats')).toContain(`${TOUR.shoots} points better`); expect(says('castle')).toBe(HOLDING(TOUR.holds)); expect(says('foot')).toBe(PRACTISING(TOUR.practised));
    for (const what of ['pies', 'poetry', 'dragons', 'chariots'] as const) { expect(says(what)).toBe(UNPRACTISED(TOUR.worse[what])); expect(says(what)).toContain(`${TOUR.worse[what]} points worse`); }
    expect(says('pairs')).toContain(`${PAIRS_DAY.drilled} points better`);
    for (const what of NOTHING) expect(says(what)).toBeNull();
    // Away from the tour the field is whoever turned up.
    const { stage: _, ...fair } = offerFor(1, 'hats'); expect(dayNote(fair)).toBeNull();
  });
  it('is never in a first season, but for one against one', () => {
    for (const events of Object.values(TOUR.first.weeks)) for (const e of events ?? []) if (e !== 'foot') expect(dayNote(offerFor(1, e))).toBeNull();
  });
});

/** The first event of a stage in the second season, turned into this one, with the bows on the wagon. */
const there = ((): ((what: CompetitionId) => { g: Game; offer: Offer }) => {
  let kept: Game | undefined;
  return (what) => {
    if (!kept) for (let g = signedForGood(newGame({ seed: 5, name: 'Brackenford', colours: 'lastlight-teal' })); !kept; g = nextWeek({ ...g, house: { ...g.house, crowns: 3000 } })) if (g.house.season > 1 && stageNow(g)?.events.some((o) => o.competition === 'foot')) kept = readyFor(g, 'foot');
    const was = nextUp(kept)!, g: Game = { ...kept, stages: { ...kept.stages, trip: { ...kept.stages.trip!, cargo: [...kept.stages.trip!.cargo, 'bows'] } }, competitions: { ...kept.competitions, calendar: kept.competitions.calendar.map((o) => (o.id === was.id ? { ...o, competition: what } : o)) } };
    return { g, offer: nextUp(g)! };
  };
})();
const reopened = (g: Game): Game => { const { sections } = saved(saveOf(g)); expect(CHECKS.competitions!(sections.competitions)).toBeNull(); return gameFrom(sections)!; };
const running = (g: Game): Competition => g.competitions.running!;

describe('before you choose', () => {
  it.each(['hats', 'pies', 'poetry', 'dragons', 'pairs'] as const)('the page for %s says so', (what) => {
    stubDocument(); const { g, offer } = there(what), desk = { game: () => g, set: () => {}, keep: () => {}, go: () => {}, say: () => {}, tell: () => {} } as unknown as Desk<Game>, page = entryPage(desk, offer.id);
    expect((page.node as unknown as StubNode).textContent).toContain(dayNote(offer)!); page.close?.();
  });
  it.each(['hats', 'pies'] as const)('and the odds on %s have it in them', (what) => {
    const { g, offer } = there(what), shown = chances(g, offer, ['torra'], 400)!, entered = enterCompetition(g, offer.id, ['torra']); if (!entered.ok) throw new Error(entered.message);
    const day = running(entered.game), even = outlook({ ...day, entrants: day.entrants.map((e) => (day.mine.includes(e.id) ? e : { ...e, stats: by(e, -POINTS[what]) })) }, 400).points;
    if (what === 'hats') expect(shown.points).toBeLessThan(even); else expect(shown.points).toBeGreaterThan(even);
  });
});

describe('a day already begun', () => {
  it.each(['hats', 'pies'] as const)('at %s is finished against the people it began with', (what) => {
    const { g, offer } = there(what), entered = enterCompetition(g, offer.id, ['torra']); if (!entered.ok) throw new Error(entered.message);
    // As it would have been put away before any of this.
    const day = running(entered.game), old = { ...day, entrants: day.entrants.map((e) => (day.mine.includes(e.id) ? e : { ...e, stats: by(e, -POINTS[what]) })) };
    let back = reopened({ ...entered.game, competitions: { ...entered.game.competitions, running: old } }); expect(running(back)).toEqual(saved(old));
    while (!isOver(running(back))) { back = reopened(leaveThemToIt(back)); expect(running(back).entrants).toEqual(saved(old).entrants); }
    expect(finish(back).game.competitions.running).toBeNull();
  });
  const pairsDay = (seed: number): Competition => { const e = enter(offerFor(seed, 'pairs'), { house: YOU, crowns: 0, renown: 0 }, [mine('a'), mine('b')], rivalHouses(seed, 2, YOU)); if (!e.ok) throw new Error(e.message); return e.competition; };
  it('for pairs keeps the practice it began with, and one from before any was written down keeps the old 3 points', () => {
    expect(PAIRS_DAY.before).toBe(3); let other = 0;
    for (const seed of seeds) {
      const { terms = {}, ...old } = pairsDay(seed); expect(terms).toEqual({ drilled: PAIRS_DAY.drilled }); expect(rideWithout(old.offer, rivalHouses(seed, 2, YOU), YOU)!.terms).toEqual(terms);
      expect(currentPairs(skipToMine({ ...old, terms }))!.drilled).toBe(PAIRS_DAY.drilled); expect(currentPairs(skipToMine(saved(old)))!.drilled).toBe(PAIRS_DAY.before);
      const now = rideOut({ ...old, terms }).ties, then = rideOut(saved(old)).ties; expect(then).toEqual(rideOut({ ...old, terms: { drilled: PAIRS_DAY.before } }).ties); if (JSON.stringify(now) !== JSON.stringify(then)) other++;
    }
    expect(other).toBeGreaterThan(5);
  });
  it('for pairs says between fights what that day goes by', () => {
    stubDocument(); const { g, offer } = there('pairs'), entered = enterCompetition(g, offer.id, ['torra', 'cael']); if (!entered.ok) throw new Error(entered.message);
    const says = (c: Competition): string => (pairToPair(entered.game, skipToMine(c), { way: 'both', down: 'fetch' }, () => {}) as unknown as StubNode).textContent, { terms: _, ...old } = running(entered.game);
    expect(says(running(entered.game))).toContain(`${PAIRS_DAY.drilled} points better`); expect(says(old)).toContain(`${PAIRS_DAY.before} points better`);
  });
});

describe('a save with the terms of a day in it', () => {
  it('is turned away if they make no sense, and is fine without any', () => {
    const { g, offer } = there('pairs'), entered = enterCompetition(g, offer.id, ['torra', 'cael']); if (!entered.ok) throw new Error(entered.message);
    const sections = saved(saveOf(entered.game)).sections, all = sections.competitions as Record<string, unknown>, run = all.running as Record<string, unknown>, check = (terms: unknown): string | null => CHECKS.competitions!({ ...all, running: { ...run, terms } });
    expect(check(run.terms)).toBeNull(); expect(check(undefined)).toBeNull(); expect(check({})).toBeNull(); expect(check({ wreck: 1 / 14 })).toBeNull();
    for (const bad of ['lots', 7, null, { drilled: 'five' }, { drilled: -1 }, { drilled: 500 }, { wreck: 2 }, { wreck: Number.NaN }, { wreck: -0.1 }]) expect(check(bad), JSON.stringify(bad)).not.toBeNull();
  });
  it('says what a wreck comes to in words that still make sense when it is nearly certain', () => {
    expect(HORSE_NOTES.wreck(7)).toBe('If the cart is wrecked, there’s a 1 in 7 chance that a horse dies.'); expect(HORSE_NOTES.wreck(2)).toContain('1 in 2'); expect(HORSE_NOTES.wreck(1)).not.toContain('1 in 1');
  });
});
