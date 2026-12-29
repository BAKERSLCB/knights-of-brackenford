// The morning cup: who may go in, that it counts for nothing on the tables, what it costs and teaches, and what is seen there.
import { describe, expect, it, vi } from 'vitest';
import { bestJousters, campOpen, canEnter, CHECKS, cupOffer, cupRiders, cupToday, doneToday, enterCompetition, finish, gameFrom, isKnown, isOver, leaveThemToIt, legsIn, newGame, nextUp, nextWeek, offerIn, othersAt, rivalsOf, saveOf, seasonTable, seenAt, setOff, sitOut, stageNow, tellCup, tourOf, undone, whyLoyal, whyNot, type Game } from '../../src/knights/game';
import { cupWon } from '../../src/knights/game/cup';
import { overallOf, turnOf } from '../../src/knights/house';
import { HOUSES_TUNING, worthOf } from '../../src/knights/houses';
import { neighboursStep, startNeighbours } from '../../src/knights/neighbours';
import { diceFor } from '../../src/knights/quests/dice';
import { recordOf } from '../../src/knights/rivals';
import { STAGE_WORDS, STAGES } from '../../src/knights/stages';
import { isPassing, numbersOf, placings, TOUR, TOURNEY_TUNING, type Competition } from '../../src/knights/tourney';
import { cupCard, cupStory } from '../../src/knights/ui/cup';
import { StubNode, stubDocument } from '../ui/stubDom';
import { goThere } from './onTour';

vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), crowns: (n: number) => new StubNode('span', String(n)) }));

const start = (seed = 5): Game => newGame({ seed, name: 'House Test', colours: 'dragon' });
const saved = (game: Game): Game => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};
/** The first stage of season two, with everybody there and nothing begun. Pip is made seventeen again, so there is somebody to enter. */
function second(seed = 5): Game {
  let g = start(seed);
  while (g.house.season < 2 || !stageNow(g)) g = nextWeek(g);
  return goThere({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === 'pip' ? { ...k, age: 17 } : k)) } });
}
const only = (g: Game): Competition => cupToday(g)!;

describe('when there is one', () => {
  it('opens every stage from the second season but the Grand Tourney', () => {
    const first = start(); expect(tourOf(first).length).toBeGreaterThan(0); expect(first.competitions.cups).toBeUndefined(); expect(cupOffer(first)).toBeNull();
    let g = second(), cups = 0;
    for (; g.house.season === 2; g = nextWeek(g)) { const stop = stageNow(g); if (!stop) { expect(cupOffer(g)).toBeNull(); continue; } expect(cupOffer(g) !== null).toBe(stop.host !== null); if (cupOffer(g)) cups++; }
    expect(cups).toBe(TOUR.weeks.length);
  });
  it('leaves a season already on the calendar as it was, and an old save opens', () => {
    const g = second(), { cups: _, ...competitions } = g.competitions, { cups: _c, ...stages } = g.stages, old: Game = { ...g, competitions, stages };
    expect(saved(old)).toEqual(old); expect(cupOffer(old)).toBeNull(); expect(cupRiders(old)).toEqual([]);
    expect(saved(g)).toEqual(g); expect(CHECKS['stages']!({ ...g.stages, cups: { pip: 'two' } })).toMatch(/boots/);
  });
});

describe('who goes in', () => {
  it('is one of yours under twenty who came, the youngest from other houses, and locals', () => {
    const g = second(), offer = cupOffer(g)!;
    expect(cupRiders(g).map((k) => k.id)).toContain('pip'); for (const k of cupRiders(g)) expect(k.age).toBeLessThan(TOUR.cup.under);
    expect(whyNot(g, offer, 'torra')).toBe(STAGE_WORDS.cup.old);
    const others = othersAt(g, offer, ['pip']), done = enterCompetition(g, offer.id, ['pip']); if (!done.ok) throw new Error(done.message);
    const c = done.game.competitions.running!;
    expect(c.entrants).toHaveLength(4); expect(c.entrants.filter((e) => e.id !== 'pip').map((e) => e.id).sort()).toEqual(others.map((o) => o.id).sort());
    for (const e of c.entrants) if (e.id !== 'pip' && !isPassing(e)) { const h = rivalsOf(g).find((x) => x.house === e.house)!, r = h.riders.find((x) => x.id === e.id)!; expect(r.age).toBe(Math.min(...h.riders.map((x) => x.age))); expect(r.age).toBeLessThan(TOUR.cup.under); }
    expect(saved(done.game)).toEqual(done.game);
  });
  it('says that going in uses up the evening in camp, while there is one', () => {
    const g = second(); if (!campOpen(g)) throw new Error('there should be an evening'); expect(campOpen(tellCup(g, 'pip'))).toBe(false);
    stubDocument(); const card = cupCard({ game: () => g } as never, () => {})[0] as unknown as { textContent: string }; expect(card.textContent).toContain(STAGE_WORDS.cup.evening);
  });
  it('is nobody once the first event has begun, or for a house that stayed at home or sent one jouster', () => {
    const g = second(); expect(canEnter(g, cupOffer(g)!)).toBe(true);
    const later = sitOut(g); expect(cupRiders(later)).toEqual([]); expect(whyNot(later, cupOffer(later)!, 'pip')).toBeNull(); expect(enterCompetition(later, cupOffer(later)!.id, ['pip']).ok).toBe(false);
    let home = start(); while (home.house.season < 2 || !stageNow(home)) home = nextWeek(home);
    const off = setOff(home, 'home'); expect(off.ok && cupRiders(off.game)).toEqual([]);
    const alone = setOff({ ...home, house: { ...home.house, knights: home.house.knights.map((k) => (k.id === 'pip' ? { ...k, age: 17 } : k)) } }, 'alone', [], ['pip']); expect(alone.ok && cupRiders(alone.game)).toEqual([]);
  });
  it('can be let go by without a tap', () => {
    const g = second(), next = nextUp(g)!; expect(next.stage!.no).toBe(1); expect(undone(g).some((u) => u.what.includes('Boots'))).toBe(false);
    expect(cupToday(sitOut(g))).toBeNull();
  });
});

describe('what it does', () => {
  it('pays no points and leaves every table and event as it was', () => {
    const g = second(), told = tellCup(g, 'pip');
    expect(seasonTable(told)).toEqual(seasonTable(g)); expect(told.stages.results).toEqual(g.stages.results); expect(bestJousters(told)).toEqual(bestJousters(g));
    expect(nextUp(told)).toEqual(nextUp(g)); expect(told.competitions.calendar).toEqual(g.competitions.calendar); expect(undone(told)).toEqual(undone(g));
    let a = g, b = told; while (nextUp(a)) { a = sitOut(a); b = sitOut(b); }
    const day = (x: Game): Game['stages']['results'][number]['events'] => x.stages.results.slice(-1)[0]!.events; expect(day(b)).toHaveLength(day(a).length); expect(b.stages.results.slice(-1)[0]!.done).toBe(true);
    for (const e of b.stages.results.slice(-1)[0]!.events) expect(Object.values(e.points).reduce<number>((n, p) => n + (p ?? 0), 0)).toBeGreaterThan(20);
  });
  it('tires a third as much as a joust, and is one of the two things they can do', () => {
    const g = second(), rested = { ...g, legs: { tiredness: {} } }, told = tellCup(rested, 'pip');
    expect(told.legs.tiredness['pip']).toBeCloseTo(TOURNEY_TUNING.legs.ride / 3); expect(legsIn(told, 'pip')).toBe('fresh'); expect(doneToday(told, 'pip')).toBe(1);
    for (const e of only(told).entrants) if (!isPassing(e)) expect(told.legs.tiredness[e.id]).toBeCloseTo(TOURNEY_TUNING.legs.ride / 3);
  });
  it('teaches as much as any joust, and pays three renown and no crowns for winning', () => {
    let won = 0, lost = 0;
    for (let seed = 1; seed <= 12 && !(won && lost); seed++) {
      const g = second(seed), done = enterCompetition(g, cupOffer(g)!.id, ['pip']); if (!done.ok) throw new Error(done.message);
      let now = done.game; while (!isOver(now.competitions.running!)) now = leaveThemToIt(now);
      const c = now.competitions.running!, { result, game } = finish(now), place = placings(c).find((p) => p.id === 'pip')!.place, rode = c.bouts.filter((b) => b.left === 'pip' || b.right === 'pip').length;
      expect(result.xp['pip']).toBeGreaterThanOrEqual(rode * TOURNEY_TUNING.xp.ridden); expect(result.crowns).toBe(0); expect(result.renown).toBe(place === 1 ? 3 : 0);
      expect(offerIn(game, c.offer.id)).toEqual(c.offer); expect(game.stages.cups?.['pip'] ?? 0).toBe(place === 1 ? 1 : 0);
      if (place === 1) won++; else lost++;
      expect(cupStory(game, c)[0]).toContain('Pip');
    }
    expect(won).toBeGreaterThan(0); expect(lost).toBeGreaterThan(0);
  });
  it('tires a horse a third as much too', () => {
    const g = second(), on = (x: Game): number[] => x.armoury.things.flatMap((t) => (t.horse ? [t.horse.tired ?? 0] : [])), told = tellCup(g, 'pip'), more = on(told).map((n, i) => n - on(g)[i]!).filter((n) => n > 0);
    expect(on(told)).toHaveLength(on(g).length); expect(more).toHaveLength(1); expect(more[0]).toBeCloseTo(TOURNEY_TUNING.legs.ride / 3);
  });
  it('hurts nobody and breaks nothing, however often they fall off', () => {
    let fell = 0;
    for (let seed = 1; seed <= 20; seed++) { const g = second(seed), told = tellCup(g, 'pip'); expect(told.house.crowns).toBe(g.house.crowns); expect(told.armoury.things.filter((t) => !t.horse)).toEqual(g.armoury.things.filter((t) => !t.horse)); fell += only(told).bouts.filter((b) => b.fallen === 'pip').length; expect(told.house.hurt['pip']).toBeUndefined(); }
    expect(fell).toBeGreaterThan(3);
  });
  it('shows you whoever they met, for good, and starts no bad blood', () => {
    let seen = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const g = second(seed), told = tellCup(g, 'pip'), saw = seenAt(told, only(told));
      for (const { rider, could } of saw) { seen++; expect(recordOf(told.rivals, rider.id)).toMatchObject({ scouted: true, heat: recordOf(g.rivals, rider.id).heat }); expect(could).toBeGreaterThanOrEqual(rider.overall); expect(cupStory(told, only(told))[1]).toContain(`could reach ${could}`); }
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('makes a name for whoever wins two in a season, once', () => {
    const g = second(), c = only(tellCup(g, 'pip')), final = c.bouts[c.bouts.length - 1]!, win: Competition = { ...c, bouts: [...c.bouts.slice(0, -1).map((b) => (b.left === 'pip' || b.right === 'pip' ? { ...b, winner: 'pip' } : b)), { ...final, left: 'pip', winner: 'pip' }] };
    expect(placings(win).find((p) => p.place === 1)!.id).toBe('pip');
    const before = g.house.knights.find((k) => k.id === 'pip')!.loyalty.now, one = cupWon(g, win), two = cupWon(one, win), three = cupWon(two, win), pip = (x: Game): Game['house']['knights'][number] => x.house.knights.find((k) => k.id === 'pip')!;
    expect(isKnown(one, 'pip')).toBe(false); expect(pip(one).loyalty.now).toBe(before);
    expect(isKnown(two, 'pip')).toBe(true); expect(pip(two).loyalty.now).toBe(before + 4); expect(whyLoyal(two, pip(two)).some((r) => r.text.includes('morning cups'))).toBe(true);
    expect(pip(three).loyalty.now).toBe(pip(two).loyalty.now); expect(STAGES.cup.known).toBe(2);
    const r = rivalsOf(g)[0]!.riders[0]!; expect(worthOf(r, 2, false, true)).toBeCloseTo(worthOf(r, 2) * HOUSES_TUNING.cups);
    let next = two; while (next.house.season === 2) next = nextWeek(next);
    expect(next.stages.cups).toEqual({});
  });
  it('puts up what a neighbour offers for them', () => {
    const g = second(), best = [...g.house.knights].sort((a, b) => overallOf(b) - overallOf(a))[0]!, home: Game = { ...g, house: { ...g.house, busy: {}, hurt: {} } };
    const offers = (dearer: number): number[] => Array.from({ length: 60 }, (_, i) => neighboursStep<Game>(() => [], () => dearer).run({ ...home, neighbours: { ...startNeighbours(home.house), post: [] } }, { turn: turnOf(home.house), dice: diceFor(i, 1, 'x') } as never).neighbours.post.flatMap((p) => (p.offer?.knightId === best.id ? [p.offer.crowns] : []))).flat();
    const plain = offers(1), dear = offers(2); expect(plain.length).toBeGreaterThan(0); expect(dear).toHaveLength(plain.length); expect(dear[0]!).toBeGreaterThan(plain[0]! * 1.9);
  });
  it('is run by its own row', () => { const n = numbersOf(cupOffer(second())!); expect(n).toMatchObject({ riders: 4, fee: 0, under: 20, enter: [1, 1] }); expect(n.noBetterThan).toBeUndefined(); });
});
