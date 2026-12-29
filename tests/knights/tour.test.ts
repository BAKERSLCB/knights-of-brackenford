// The tour: the calendar, who turns up, points, setting off, skipping, your own stage, and saves from before there was one.
import { describe, expect, it } from 'vitest';
import {
  canEnter, CHECKS, doneToday, drilling, drillThem, eightHouses, enterCompetition, finish, gameFrom, heldToday, isOver, leaveThemToIt, newGame, nextUp, nextWeek, onThisWeek, onTour, rivalsOf, saveOf, seasonTable, sendInvitations, setOff, setOffWith, sitOut, stageNow, tableAt, titles, tourOf,
  whyNoTourney, whyNot, whyNotDrill, whyNotGo, whyNotHold, yourEvents, yourStage, type Game,
} from '../../src/knights/game';
import { knightIn, overallOf, turnOf, weeksIn } from '../../src/knights/house';
import type { Plan } from '../../src/knights/hosting';
import { decodeSave } from '../../src/knights/save/envelope';
import { CARGO, checkStages, newStages, packFor, spaceFor, STAGES, tableOf, totals, withEvent, type StageResult } from '../../src/knights/stages';
import { CARGO_IDS, COMPETITION_NUMBERS, housePoints, HOST_EVENTS, numbersOf, placings, pointsAt, rideWithout, stopsOn, TOUR, tourCalendar, type Competition, type Offer } from '../../src/knights/tourney';
import { readFileSync } from 'node:fs';
import { aheadText, earnedText, lameText } from '../../src/knights/ui/tourTable';
import { goThere, oldSeason, readyFor, withSites } from './onTour';

const YOURS = 'lastlight-teal';
const start = (seed = 7): Game => newGame({ seed, name: 'Brackenford', colours: YOURS });
const skipTo = (game: Game, season: number, week: number): Game => { let g = game; while (g.house.season < season || g.house.week < week) g = nextWeek(g); return g; };
const must = (done: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
function saved(game: Game): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}
function ride(game: Game, offer: Offer, ids: string[]): Game {
  let g = must(enterCompetition(game, offer.id, ids));
  while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
  return finish(g).game;
}
const last = (g: Game): StageResult | undefined => g.stages.results[g.stages.results.length - 1];
const sum = (o: Readonly<Record<string, number>>): number => Object.values(o).reduce((a, b) => a + b, 0);
const PLAN: Plan = { event: 'lists', events: ['popinjay', 'castle'], twist: 'none', purse: 'handshake', gate: 'fair', extra: 'pies' };

describe('the calendar', () => {
  const g = start(), rivals = rivalsOf(g), year = (seed: number, season: number): Offer[] => tourCalendar(seed, season, { yours: YOURS, rivals });
  it('has a stage every other week, one at each of the eight houses, and the Grand Tourney at nobody’s', () => {
    for (let seed = 1; seed <= 40; seed++) for (const season of [2, 3, 7]) {
      const stops = stopsOn(year(seed, season)), hosts = stops.map((s) => s.host);
      expect(stops.map((s) => s.week)).toEqual([2, 4, 6, 8, 10, 12, 14, 16, 18]); expect(hosts[8]).toBeNull();
      expect(new Set(hosts.slice(0, 8))).toEqual(new Set([YOURS, ...rivals.map((r) => r.house)])); expect(hosts[0]).not.toBe(YOURS);
      for (const s of stops) { expect(s.events).toHaveLength(3); expect(new Set(s.events.map((o) => o.competition)).size).toBe(3); expect(s.events[2]!.competition).toBe(s.host ? 'lists' : 'grand'); }
    }
  });
  it('goes round in a new order each season, always the same for one house', () => {
    expect(year(3, 2)).toEqual(year(3, 2));
    const orders = [2, 3, 4, 5].map((s) => stopsOn(year(3, s)).map((o) => o.host).join()); expect(new Set(orders).size).toBe(4);
  });
  it('lets a host hold what they like: only Lord Oddwick has the odd ones, and one of his is a secret', () => {
    const odd = ['pies', 'dragons', 'poetry', 'hats'], moon = rivals.find((r) => r.style === 'moon')!.house;
    for (let seed = 1; seed <= 20; seed++) for (const s of stopsOn(year(seed, 2)).slice(0, 8)) {
      expect(s.events.some((o) => odd.includes(o.competition)), s.host!).toBe(s.host === moon);
      expect(s.events.filter((o) => o.stage!.secret).length).toBe(s.host === moon ? 1 : 0);
    }
  });
  it('has the copycat hold whatever you did last time', () => {
    const hedge = rivals.find((r) => r.style === 'hedge')!.house;
    const at = stopsOn(tourCalendar(5, 3, { yours: YOURS, rivals, copied: ['castle', 'pies'] })).find((s) => s.host === hedge)!;
    expect(at.events.map((o) => o.competition)).toEqual(['castle', 'pies', 'lists']);
  });
});

describe('a stage', () => {
  const g = goThere(skipTo(start(), 2, 2)), stop = stageNow(g)!;
  it('has eight in the joust and in anything for one, a team from every house, and nobody from yours if you stay out', () => {
    for (const offer of tourOf(skipTo(start(3), 2, 2)).flatMap((s) => s.events)) {
      const c = rideWithout(offer, rivalsOf(g), YOURS)!, by = new Map<string, number>(); for (const e of c.entrants) by.set(e.house, (by.get(e.house) ?? 0) + 1);
      expect(by.size).toBe(8); expect(new Set(by.values()).size).toBe(1); expect(by.has(YOURS)).toBe(false);
      expect(new Set(c.entrants.map((e) => e.id)).size).toBe(c.entrants.length);
      const points = housePoints(c, placings(c)); expect(sum(points as Record<string, number>)).toBe(29 * (offer.stage!.host ? 1 : 2));
    }
  });
  it('pays ten for a win anywhere, nothing for last in a ranked one, and double at the Grand Tourney', () => {
    const lists = stop.events[2]!, grand = tourOf(g)[8]!.events[2]!;
    expect([1, 2, 4, 8].map((p) => pointsAt(lists, p))).toEqual([10, 7, 4, 1]); expect(pointsAt(grand, 1)).toBe(20);
    expect(pointsAt({ ...lists, competition: 'popinjay' }, 8)).toBe(0); const { stage: _, ...plain } = lists; expect(pointsAt(plain, 1)).toBe(0);
  });
  it('is held in order, once each, and puts everybody’s points on the table', () => {
    let now = g; const [first, second, joust] = stop.events as [Offer, Offer, Offer];
    expect(nextUp(now)).toEqual(first); expect(enterCompetition(now, joust.id, ['torra']).ok).toBe(false);
    now = sitOut(now); expect(nextUp(now)).toEqual(second); expect(sitOut(now).stages.missed).toHaveLength(2);
    now = ride(sitOut(now), joust, ['torra']); expect(nextUp(now)).toBeNull(); expect(heldToday(now)).toHaveLength(3); expect(sitOut(now)).toBe(now);
    const result = last(now)!; expect(result).toMatchObject({ id: stop.id, done: true }); expect(result.skipped).toBeUndefined(); expect(result.events).toHaveLength(3);
    expect(tableAt(now, result)).toHaveLength(8); expect(seasonTable(now).map((r) => r.points)).toEqual([...seasonTable(now).map((r) => r.points)].sort((a, b) => b - a));
    expect(result.events[2]!.points[YOURS]).toBe(pointsAt(joust, now.competitions.finished.find((f) => f.id === joust.id)!.finishes[0]!.place));
    expect(saved(now)).toEqual(now); expect(nextWeek(now).stages).toMatchObject({ trip: null, missed: [], results: now.stages.results });
  });
  it('lets a knight do two things in a day and not three, the second of them Tired', () => {
    const g = [7, 8, 9, 10, 11, 12].map((seed) => skipTo(start(seed), 2, 2)).filter((x) => !stageNow(x)!.events.some((o) => o.competition === 'chariots')).map(goThere)[0]!, stop = stageNow(g)!;
    const [a, b, c] = stop.events as [Offer, Offer, Offer], many = (o: Offer): string[] => ['torra', ...g.house.knights.map((k) => k.id).filter((id) => id !== 'torra')].slice(0, numbersOf(o).enter[0]);
    const g1 = { ...g, house: { ...g.house, hurt: {}, busy: {} } }, once = ride(g1, a, many(a));
    expect(doneToday(once, 'torra')).toBe(1); if (whyNot(once, b, 'torra') !== null) return;
    const twice = must(enterCompetition(once, b.id, many(b)));
    expect(['tired', 'spent']).toContain(twice.competitions.running!.entrants.find((e) => e.id === 'torra')!.legs);
    let done = twice; while (!isOver(done.competitions.running!)) done = leaveThemToIt(done); done = finish(done).game;
    expect(whyNot(done, c, 'torra')).not.toBeNull();
  });
  it('goes ahead without you if the week ends first', () => {
    const away = nextWeek(skipTo(start(), 2, 2)), r = last(away)!;
    expect(r).toMatchObject({ done: true, skipped: true }); expect(totals(r)[YOURS]).toBeUndefined();
  });
});

describe('setting off', () => {
  const g = skipTo(start(), 2, 2), rich: Game = withSites({ ...g, house: { ...g.house, crowns: 500, renown: 50 } }), kits = (game: Game): string[] => stageNow(game)!.events.map((o) => o.competition);
  it('has room for eight and not for everything', () => {
    expect(spaceFor(CARGO_IDS)).toBeGreaterThan(STAGES.wagon); expect(whyNotGo(rich, 'wagon', CARGO_IDS)).toMatch(/\d/); expect(setOff(rich, 'wagon', CARGO_IDS).ok).toBe(false);
    for (const c of CARGO_IDS) expect(CARGO[c].name.length).toBeGreaterThan(2);
    for (const k of [[], ['joust'], ['joust', 'armour'], ['joust', 'armour', 'bows']] as const) { const p = packFor(new Set(k)); expect(spaceFor(p)).toBeLessThanOrEqual(STAGES.wagon); for (const id of k) expect(p).toContain(id); expect(new Set(p).size).toBe(p.length); }
  });
  it('goes once a week, not to a stage that isn’t there, and never home when it is at your place', () => {
    const off = must(setOff(rich, 'wagon', ['joust'])); expect(whyNotGo(off, 'home')).not.toBeNull(); expect(whyNotGo(nextWeek(rich), 'wagon')).not.toBeNull();
    const mine = skipTo(rich, 2, yourStage(rich)!.week); expect(whyNotGo(mine, 'home')).not.toBeNull(); expect(whyNotGo(mine, 'host')).toBeNull(); expect(whyNotGo(rich, 'host')).not.toBeNull();
  });
  it('can’t do without the kit, but can always turn up for the joust alone', () => {
    const joust = stageNow(rich)!.events[2]!, noKit = must(setOff(rich, 'wagon', ['goods'])), alone = must(setOffWith(rich, 'alone'));
    expect(canEnter({ ...noKit, stages: { ...noKit.stages, missed: alone.stages.missed } }, joust)).toBe(false); expect(canEnter(alone, joust)).toBe(true);
    expect(nextUp(alone)).toEqual(joust); expect(alone.stages.missed).toHaveLength(2); expect(kits(alone)).toHaveLength(3); expect(whyNot(alone, joust, 'torra')).toBeNull();
  });
  it('costs nothing to stay at home, and loses nothing but points', () => {
    const home = must(setOffWith(rich, 'home')); expect(nextUp(home)).toBeNull(); expect(home.house.crowns).toBe(rich.house.crowns); expect(home.house.renown).toBe(rich.house.renown);
    expect(last(home)).toMatchObject({ done: true, skipped: true }); expect(home.house.knights.map((k) => k.loyalty.now)).toEqual(rich.house.knights.map((k) => k.loyalty.now));
  });
  it('makes a little from a stall, and a supper costs crowns and brings renown', () => {
    const play = (...cargo: ('joust' | 'goods' | 'feast')[]): Game => { let n = must(setOff(rich, 'wagon', cargo)); while (nextUp(n)) n = sitOut(n); return n; };
    const plain = play('joust'), stall = play('joust', 'goods'), feast = play('joust', 'feast');
    expect(stall.house.crowns - plain.house.crowns).toBe(STAGES.goods); expect(plain.house.crowns - feast.house.crowns).toBe(STAGES.feast.crowns); expect(feast.house.renown - plain.house.renown).toBe(STAGES.feast.renown);
    expect(whyNotGo({ ...rich, house: { ...rich.house, crowns: 1 } }, 'wagon', ['joust', 'feast'])).not.toBeNull();
  });
});

describe('a week at home', () => {
  it('can be spent training hard, which teaches more and leaves them tired', () => {
    const g = skipTo(start(), 2, 3), id = g.house.knights.find((k) => k.id === 'pip')?.id ?? g.house.knights[0]!.id, fresh = { ...g, legs: { tiredness: {} }, house: { ...g.house, hurt: {}, busy: {}, crowns: 900 } };
    expect(whyNotDrill(fresh, id)).toBeNull(); const hard = drillThem(fresh, id, true); expect(drilling(hard)).toEqual([id]); expect(drilling(drillThem(hard, id, false))).toEqual([]);
    const after = nextWeek(hard), easy = nextWeek(fresh), total = (x: Game): number => overallOf(knightIn(x.house, id)!) * 1000 + sum(knightIn(x.house, id)!.stats as unknown as Record<string, number>);
    expect(total(after)).toBeGreaterThanOrEqual(total(easy)); expect(after.legs.tiredness[id] ?? 0).toBeGreaterThan(easy.legs.tiredness[id] ?? 0); expect(after.stages.drill).toEqual([]);
    expect(whyNotDrill(skipTo(g, 2, 4), id)).not.toBeNull();
  });
});

describe('the season', () => {
  const league = (points: Record<string, number>[], done = true): StageResult => ({ id: `x${JSON.stringify(points)}`, week: 2, host: 'dragon', done, events: points.map((p, i) => ({ id: `${i}`, competition: 'lists' as const, points: p, house: Object.keys(p).sort((a, b) => p[b]! - p[a]!)[0] as never })) });
  it('goes to whoever has the most points, then whoever won more, and gives you the last tie', () => {
    const t = (r: StageResult[]): string[] => tableOf([YOURS, 'dragon', 'shadow'], r).map((x) => x.house);
    expect(t([league([{ dragon: 10, shadow: 7 }])])).toEqual(['dragon', 'shadow', YOURS]);
    expect(t([league([{ shadow: 10, dragon: 5 }, { [YOURS]: 11, dragon: 5 }])])).toEqual([YOURS, 'shadow', 'dragon']);
    expect(t([league([{ shadow: 7, [YOURS]: 7, dragon: 7 }])])[0]).toBe('shadow'); expect(t([])[0]).toBe(YOURS);
  });
  it('writes an event down once', () => {
    const s = newStages(2), about = { id: 's2-w2', week: 2, host: 'dragon' as const, of: 1 }, e = { id: 'e', competition: 'lists' as const, points: { dragon: 10 }, house: 'dragon' as const };
    const once = withEvent(s, about, e); expect(withEvent(once, about, e)).toBe(once); expect(once.results[0]!.done).toBe(true); expect(checkStages(once)).toBeNull();
    for (const bad of [null, {}, { ...s, trip: { stage: 'x', how: 'flying', cargo: [] } }, { ...s, results: [{ id: 'x', events: [{ id: 'y', points: { nobody: 1 } }] }] }, { ...s, drill: [4] }]) expect(checkStages(bad)).not.toBeNull();
  });
  it('ends with the Grand Tourney: a table is kept, somebody is champion, and next year starts from nothing', () => {
    let g = skipTo(start(9), 2, 18); g = nextWeek(g);
    expect(g.house).toMatchObject({ season: 3, week: 1 }); expect(g.stages.past.map((p) => p.season)).toEqual([1, 2]); expect(g.stages.results).toEqual([]);
    const [top] = g.stages.past[1]!.table; expect(top!.points).toBeGreaterThan(60); expect(titles(g)).toBe(0); expect(g.house.lastWeek!.lines.some((l) => /season/i.test(l.text))).toBe(true);
    expect(g.stages.past[1]!.table.find((r) => r.house === YOURS)!.points).toBe(0); expect(saved(g)).toEqual(g);
  });
  it('has eight houses in it, and theirs have six knights each to send', () => {
    const g = start(); expect(new Set(eightHouses(g)).size).toBe(8); expect(eightHouses(g)[0]).toBe(YOURS); for (const h of rivalsOf(g)) expect(h.riders).toHaveLength(6);
  });
});

describe('your own stage', () => {
  const g0 = skipTo(start(), 2, 1), g = withSites({ ...g0, house: { ...g0.house, crowns: 3000, renown: 60 } }, 'ring', 'butts', 'castle');
  it('is held whether you plan it or not, and can be planned once', () => {
    expect(whyNoTourney(start())).not.toBeNull(); expect(whyNoTourney(g)).toBeNull(); expect(yourEvents(g)).toHaveLength(2);
    expect(whyNotHold(g, { ...PLAN, events: ['castle', 'castle'] })).not.toBeNull(); expect(whyNotHold(g, { ...PLAN, events: ['castle'] })).not.toBeNull(); expect(whyNotHold(g, { ...PLAN, event: 'quarterday' })).not.toBeNull();
    const booked = must(sendInvitations(g, PLAN)); expect(yourEvents(booked)).toEqual(PLAN.events); expect(whyNoTourney(booked)).not.toBeNull(); expect(tourOf(booked)).toHaveLength(9); expect(saved(booked)).toEqual(booked);
    expect(tourOf(booked).filter((s) => s.host !== YOURS)).toEqual(tourOf(g).filter((s) => s.host !== YOURS));
    for (const e of HOST_EVENTS) expect(COMPETITION_NUMBERS[e]).toBeDefined();
  });
  it('needs no wagon, counts for the table, and the gate is counted at the end of the day', () => {
    const booked = must(sendInvitations(g, PLAN)), day = skipTo(booked, 2, yourStage(booked)!.week), joust = stageNow(day)!.events[2]!;
    const there = readyFor(day, 'lists'); expect(there.stages.trip).toMatchObject({ how: 'host', cargo: [] });
    const rode = ride(there, joust, [there.house.knights.find((k) => whyNot(there, joust, k.id) === null)!.id]);
    expect(totals(last(rode)!)[YOURS]).toBeGreaterThan(0);
    const after = saved(nextWeek(rode)); expect(after.hosting.held).toHaveLength(1); expect(after.hosting.held[0]!.crowd).toBeGreaterThan(20); expect(after.hosting.booked).toBeNull();
  });
});

describe('how the points are told', () => {
  /** The first stage of all, which is only the joust, ridden to the end by somebody this good. */
  const first = (seed: number, up: number): { game: Game; c: Competition; wins: number } => {
    let g = skipTo(start(seed), 1, 4);
    g = { ...g, house: { ...g.house, knights: g.house.knights.map((k) => ({ ...k, stats: { ...k.stats, strength: up, speed: up, defense: up, melee: up } })) } };
    g = must(setOff(g, 'alone')); const joust = nextUp(g)!, id = g.house.knights.find((k) => whyNot(g, joust, k.id) === null)!.id;
    g = must(enterCompetition(g, joust.id, [id])); while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
    const c = g.competitions.running!;
    return { game: finish(g).game, c, wins: c.bouts.filter((b) => b.winner === id).length };
  };
  const all = Array.from({ length: 60 }, (_, i) => first(i + 1, i % 2 ? 75 : 50));

  it('pays 1, 4, 7 or 10 for none, one, two or three wins, and nobody scores from anything you were not offered', () => {
    expect(new Set(all.map((a) => a.wins))).toEqual(new Set([0, 1, 2, 3]));
    for (const { game, wins } of all) {
      const [result] = game.stages.results; expect(result!.events).toHaveLength(1);
      expect(totals(result!)[YOURS]).toBe([1, 4, 7, 10][wins]); expect(Object.values(totals(result!)).sort((a, b) => b! - a!)).toEqual([10, 7, 4, 4, 1, 1, 1, 1]);
    }
  });
  it('says what each joust is worth, what you got, and when it was the horse that ended it', () => {
    const { c } = all.find((a) => a.wins === 1)!, at = (n: number): Competition => ({ ...c, bouts: c.bouts.slice(0, n) });
    expect(aheadText(at(0))).toMatch(/^Win three .*10 points.*1 point\.$/); expect(earnedText(c)).toMatch(/^4 points .*10 points\.$/);
    expect(aheadText(at(c.bouts.findIndex((b) => c.mine.includes(b.winner)) + 1))).toMatch(/4 points.*10 points/);
    for (const { c: one } of all) expect(lameText(one) !== null).toBe(one.bouts.some((b) => b.lame));
    expect(all.some(({ c: one }) => lameText(one)?.includes('went lame'))).toBe(true);
  });
});

describe('a house from before the tour', () => {
  const file = readFileSync(new URL('./fixtures/save-v1.json', import.meta.url), 'utf8');
  it('opens, finishes the season it was in, and goes on tour the first week of the next', () => {
    const read = decodeSave(file, CHECKS); if (read.status !== 'ok') throw new Error(read.status);
    let g = gameFrom(read.saved.sections)!; const { season, week } = g.house, was = turnOf(g.house);
    expect(g.house.short).toBe(season); expect(weeksIn(g.house)).toBe(12); expect(was).toBe((season - 1) * 12 + week); expect(onTour(g)).toBe(false); expect(stageNow(g)).toBeNull();
    const people = g.house.knights.length, purse = g.house.crowns; expect(people).toBeGreaterThan(0); expect(purse).toBeGreaterThanOrEqual(0);
    while (g.house.season === season) { expect(onTour(g)).toBe(false); g = saved(nextWeek(g)); }
    expect(g.house).toMatchObject({ season: season + 1, week: 1 }); expect(weeksIn(g.house)).toBe(18); expect(onTour(g)).toBe(true); expect(tourOf(g)).toHaveLength(9); expect(yourStage(g)).not.toBeNull();
    for (const h of rivalsOf(g)) expect(h.riders.length).toBeGreaterThanOrEqual(3);
  });
  it('still has everything else on its calendar', () => {
    const g = oldSeason(skipTo(start(), 1, 4)); expect(onThisWeek(g).map((o) => o.competition)).toContain('quarterday'); expect(stageNow(g)).toBeNull(); expect(saved(nextWeek(g)).house.week).toBe(5);
    expect(TOUR.weeks).toHaveLength(8);
  });
});
