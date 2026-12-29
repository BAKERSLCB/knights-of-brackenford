// What a good show and a bad one lead to: your choice of week, better strangers, warmer or cooler houses, and losing your stage for a season.
import { describe, expect, it } from 'vitest';
import {
  CHECKS, chooseWeek, gameFrom, goesElsewhere, holdTourney, mayChoose, newGame, nextUp, nextWeek, rivalsOf, saveOf, sendInvitations, setOffWith, sitOut, stageNow, standsIn, stillNeeds, titles, tourOf, undone, wentWell, whyNoTourney, yourEvents, yourStage, type Game,
} from '../../src/knights/game';
import { comesForWork } from '../../src/knights/game/families';
import { turnOf } from '../../src/knights/house';
import { countUp, forecast, gradeOf, HOSTING, lostStage, type Booked, type Champion, type Held, type Plan } from '../../src/knights/hosting';
import { better, openBoard, TIERS } from '../../src/knights/people';
import { TOUR, tourCalendar, yourWeeks } from '../../src/knights/tourney';
import { withSites } from './onTour';

const YOURS = 'lastlight-teal', PLAN: Plan = { event: 'lists', events: ['pies', 'poetry'], purse: 'handshake', gate: 'fair', extra: 'none' }, them = { mine: false } as Champion;
const must = (done: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
const toWeek = (g: Game, season: number, week = 1): Game => { while (g.house.season < season || g.house.week < week) g = nextWeek(g); return g; };
function saved(game: Game): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}
/** The first morning of the second season, with money and somewhere to hold it. */
const base = ((): Game => { const g = toWeek(newGame({ seed: 5, name: 'Brackenford', colours: YOURS }), 2); return withSites({ ...g, house: { ...g.house, crowns: 9000 } }); })();
/** Hold this season's stage as planned, and go on to the next season's first morning. */
function holdOne(start: Game, plan: Plan): { game: Game; held: Held } {
  let g = must(sendInvitations(start, plan)); g = must(setOffWith(toWeek(g, g.house.season, yourStage(g)!.week), 'host'));
  while (nextUp(g)) g = sitOut(g);
  const done = holdTourney(g)!; return { held: done.held, game: done.game };
}
/** A show with this many stars in the season before, without holding it. */
const after = (g: Game, stars: number, season = g.house.season - 1): Game => ({ ...g, hosting: { ...g.hosting, held: [...g.hosting.held, { ...PLAN, seats: 200, stars, season, week: 6, title: 'x', crowd: 1, gateMoney: 0, stall: 0, damage: 0, won: 0, cost: 0, mishap: false, renown: 0, fame: [0, 1], champion: { name: 'x', house: YOURS, mine: false, look: {}, mount: {} } } as unknown as Held] } });
const feelings = (g: Game): number[] => g.neighbours.neighbours.map((n) => n.feeling);

describe('a good show and a bad one', () => {
  it('are four stars or more, and one, and only where somebody counted heads', () => {
    expect([1, 2, 3, 4, 5].map((stars) => gradeOf({ stars, seats: 200 }))).toEqual(['bad', 'ordinary', 'ordinary', 'good', 'good']); expect(gradeOf({ stars: 1 })).toBe('ordinary');
  });
  it('costs a bad one renown and part of the gate, and the page knew', () => {
    const plan = { ...PLAN, seats: 200 }, at = (p: Plan): Held => countUp({ ...p, offerId: 'x', season: 2, week: 6 } as Booked, { seed: 3 }, 100, 0, them, 0), { seats: _, ...older } = plan;
    const bad = at(plan), was = at(older); expect(bad.stars).toBe(1); expect(bad.gateMoney).toBe(Math.round(was.gateMoney * (1 - HOSTING.after.refund))); expect(bad.renown).toBe(was.renown - HOSTING.after.renown);
    const f = forecast(plan, 100, 0), w = forecast(older, 100, 0); expect(w.renown - f.renown).toBe(HOSTING.after.renown); expect(f.takings).toBe(Math.round(w.takings * (1 - HOSTING.after.refund)));
  });
  it('is felt by all seven houses if it was good, and by the two who like you least if it was bad', () => {
    const start = { ...base, neighbours: { ...base.neighbours, neighbours: base.neighbours.neighbours.map((n, i) => ({ ...n, feeling: i - 3 })) } };
    const at = (g: Game): Game => { let d = must(setOffWith(toWeek(g, 2, yourStage(g)!.week), 'host')); while (nextUp(d)) d = sitOut(d); return d; };
    const bad = at(must(sendInvitations(start, PLAN))), low = [...bad.neighbours.neighbours].sort((a, b) => a.feeling - b.feeling).slice(0, 2).map((n) => n.house), b = holdTourney(bad)!;
    expect(b.held.cooler).toEqual(low); expect(feelings(b.game).map((f, i) => f - feelings(bad)[i]!)).toEqual(bad.neighbours.neighbours.map((n) => (low.includes(n.house) ? (n.feeling === -6 ? 0 : -1) : 0))); expect(saved(b.game)).toEqual(b.game);
    const good = at(must(sendInvitations(withSites(start, 'kitchens'), { ...PLAN, purse: 'proper', gate: 'free' }))), g = holdTourney(good)!;
    expect(g.held.stars).toBe(4); expect(g.held.cooler).toBeUndefined(); expect(feelings(g.game)).toEqual(feelings(good).map((f) => Math.min(6, f + 1)));
  });
});

describe('the season after a good one', () => {
  const first = toWeek(base, 3), good = after(first, 5);
  it('lets you choose any stage week but the first, once, and only on the first morning', () => {
    expect(mayChoose(first)).toEqual([]); expect(mayChoose(after(first, 3))).toEqual([]); expect(mayChoose(good)).toEqual(TOUR.weeks.slice(1)); expect(mayChoose(nextWeek(good))).toEqual([]);
    for (const week of yourWeeks) {
      const g = chooseWeek(good, week), others = (o: Game): unknown[] => tourOf(o).filter((s) => s.host !== YOURS).map((s) => s.host);
      expect(yourStage(g)!.week).toBe(week); expect(tourOf(g).map((s) => s.week)).toEqual([...TOUR.weeks, TOUR.grand]); expect(others(g)).toEqual(others(good)); expect(mayChoose(g)).toEqual([]); expect(yourEvents(g)).toEqual(yourEvents(good)); expect(saved(g)).toEqual(g);
    }
    expect(chooseWeek(good, 2)).toBe(good); const any = chooseWeek(good, null); expect(any.competitions).toBe(good.competitions); expect(mayChoose(any)).toEqual([]);
  });
  it('draws the same season for everybody who doesn’t choose', () => {
    const tour = { yours: YOURS, rivals: rivalsOf(first).map(({ house, style }) => ({ house, style })) } as const;
    for (let seed = 1; seed < 20; seed++) { const was = tourCalendar(seed, 4, tour), week = was.find((o) => o.stage!.host === YOURS)!.week; expect(tourCalendar(seed, 4, { ...tour, week })).toEqual(was); expect(tourCalendar(seed, 4, { ...tour, week: 2 })).toEqual(was); }
  });
  it('has better strangers at the gate, never with a second star, and maybe one more family', () => {
    const worth = (g: { candidates: readonly { recruit: { tier: (typeof TIERS)[number] } }[] }): number => g.candidates.reduce((n, c) => n + TIERS.indexOf(c.recruit.tier), 0);
    for (let seed = 1; seed < 40; seed++) { const was = openBoard(seed), now = better(was, 2); expect(worth(now)).toBeGreaterThan(worth(was)); expect(now.candidates.filter((c) => c.recruit.tier === 'star').length).toBeLessThanOrEqual(1); expect(new Set(now.candidates.map((c) => c.recruit.name)).size).toBe(now.candidates.length); }
    // The last week of season two, with a good show behind it.
    let g = toWeek(base, 2, 18); const plain = nextWeek(g).hiring; g = nextWeek(after(g, 5, 2)); expect(wentWell(g)).toBe(true); expect(worth(g.hiring)).toBeGreaterThan(worth(plain));
    // Two have asked already, which is everybody in an ordinary season.
    const since = turnOf(good.house), here = [...good.families.here.slice(0, 1), ...(['tull', 'vane'] as const).map((id) => ({ id, since, plot: null }))], comes = (o: Game): number => Array.from({ length: 16 }, (_, i) => comesForWork({ ...o, families: { here, gone: [] }, house: { ...o.house, week: i + 2 } })).filter(Boolean).length;
    expect(comes(first)).toBe(0); expect(comes(good)).toBeGreaterThan(0);
  });
  it('fills the last stage before the Grand Tourney a quarter fuller', () => {
    const show = (week: number): number => must(sendInvitations(chooseWeek(good, week), PLAN)).hosting.booked!.late ? 1 : 0; expect(yourWeeks.map(show)).toEqual([0, 0, 0, 0, 0, 0, 1]);
    const f = (late: boolean): number => forecast({ ...PLAN, ...(late ? { late: true as const } : {}) }, 100, 0).crowd; expect(f(true) / f(false)).toBeCloseTo(1.25, 1);
  });
});

describe('losing your stage', () => {
  it('takes two bad ones running, gives it to last season’s winner for a season, and gives it back the year after', () => {
    const one = holdOne(base, PLAN); expect(one.held.stars).toBe(1); const second = withSites(toWeek(one.game, 3)); expect(yourStage(second)).not.toBeNull();
    const two = holdOne({ ...second, house: { ...second.house, crowns: 9000 } }, { ...PLAN, gate: 'cheeky' }); expect(two.held.stars).toBe(1); expect(lostStage(two.game.hosting.held, 4)).toBe(true);
    let g = toWeek(two.game, 4); expect(yourStage(g)).toBeNull(); expect(tourOf(g)).toHaveLength(9); expect(tourOf(g).filter((s) => s.host === standsIn(g))).toHaveLength(2);
    const past = g.stages.past.find((p) => p.season === 3)!; expect(standsIn(g)).toBe(past.table.find((r) => r.house !== YOURS)!.house);
    expect(whyNoTourney(g)).toMatch(/Two bad shows/); expect(saved(g)).toEqual(g);
    // Nothing minds, all season long.
    while (g.house.season === 4) { undone(g); if (stageNow(g)) { const off = setOffWith(g, 'home'); g = must(off); } g = nextWeek(g); }
    expect(g.stages.past.some((p) => p.season === 4)).toBe(true); expect(titles(g)).toBeGreaterThanOrEqual(0); expect(yourStage(g)).not.toBeNull();
    // Whoever copies you copies what you last held, though that was the year before last.
    expect(g.competitions.last?.copied).toEqual(['pies', 'poetry']);
  });
  it('goes there and then with no field or no lists, gives back whatever was paid, and never without two warnings', () => {
    const bare = { ...base, grounds: { built: {}, at: {} } }, week = yourStage(bare)!.week, told: number[] = []; let g = bare;
    while (g.house.week < week && yourStage(g)) { if (undone(g).some((u) => u.screen === 'grounds')) told.push(g.house.week); g = nextWeek(g); }
    expect(g.house.week).toBe(week); expect(yourStage(g)).toBeNull(); expect(told).toEqual([week - 2, week - 1]); expect(stageNow(g)!.host).toBe(standsIn(g)); expect(stageNow(g)!.events).toHaveLength(3); expect(tourOf(g)).toHaveLength(9);
    expect(whyNoTourney(g)).toMatch(/nowhere to hold it/); expect(saved(g)).toEqual(g); expect(must(setOffWith(g, 'alone')).stages.trip?.how).toBe('alone');
    // Paid for, and then the field went.
    const paid = toWeek(must(sendInvitations(base, PLAN)), 2, week - 1), lost = goesElsewhere({ ...paid, grounds: { ...paid.grounds, built: { lists: 1 }, at: {} } }); expect(lost.hosting.booked).toBeNull(); expect(lost.house.crowns).toBe(paid.house.crowns + 100);
    // Or the whole keep did. There is nothing to be done about it, so nothing is said beforehand.
    const out = { ...paid, house: { ...paid.house, turnedOut: true as const } }, moved = goesElsewhere(out); expect(undone(out).some((u) => u.screen === 'grounds')).toBe(false); expect(moved.hosting.booked).toBeNull(); expect(yourStage(moved)).toBeNull();
    expect(goesElsewhere(paid)).toBe(paid); expect(stillNeeds(paid, turnOf(paid.house) + 1)).toEqual([]);
  });
});
