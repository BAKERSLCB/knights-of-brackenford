// The house game with no screens: starting, entering, the week turning, and a save that comes back the same.
import { describe, expect, it } from 'vitest';
import {
  callIn, canEnter, chances, CHECKS, checkCompetitions, checkHouse, enterCompetition, finish, finishedIn, gameFrom, hear, isOver, latest, leaveThemToIt, LINES, newGame, nextWeek,
  onThisWeek, playable, rideCall, riderIn, rivalsOf, saveOf, sportFor, SCREENS, SYSTEMS, toMine, whyNot, whyNotEnter, type Game,
} from '../../src/knights/game';
import { turnOf, whereabouts } from '../../src/knights/house';
import { COMPETITION_NUMBERS, SPORTS, tourCalendar } from '../../src/knights/tourney';
import { SEASON } from './days';
import { letItPass, setOut } from './onTour';

const start = (seed = 7): Game => newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
/** Out to text and back, as a save does it, through every check. */
function saved(game: Game): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}
const must = (done: ReturnType<typeof enterCompetition>): Game => { if (!done.ok) throw new Error(done.message); return done.game; };

/** Enter everything that will have anybody, make every call, and be paid. */
function playWeek(game: Game, each: (g: Game) => Game = (g) => g): Game {
  let g = setOut(game);
  for (const offer of onThisWeek(g)) {
    const { enter: [fewest] } = COMPETITION_NUMBERS[offer.competition];
    const free = g.house.knights.filter((k) => whyNot(g, offer, k.id) === null).slice(0, fewest).map((k) => k.id);
    if (!canEnter(g, offer) || whyNotEnter(g, offer, free) !== null) { g = letItPass(g, offer); continue; }
    g = must(enterCompetition(g, offer.id, free));
    for (let i = 0; !isOver(g.competitions.running!); i++) {
      g = toMine(g);
      if (isOver(g.competitions.running!)) break;
      const sport = sportFor(offer.competition);
      // Orders for a team are given once, and what can be shouted after that is another matter.
      g = each(sport === 'melee' || sport === 'castle' ? leaveThemToIt(g) : callIn(g, SPORTS[sport].calls[i % 3]!).game);
    }
    g = finish(g).game;
    expect(finishedIn(g, offer.id)).toBeDefined();
  }
  return g;
}

describe('the opening of a new house', () => {
  it('is a goose, then a pig fair, then a stage of the tour every fortnight and the Grand Tourney, each with something new', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const { calendar } = newGame({ seed, name: 'B', colours: 'dragon' }).competitions, on = (week: number): string[] => calendar.filter((o) => o.week === week).map((o) => o.competition);
      expect([1, 2, 3, 5, 7, 9, 11].map(on)).toEqual([['goose'], ['pigfair'], [], [], [], [], []]);
      expect(on(4)).toEqual(['lists']);
      for (const week of [6, 8, 10]) expect(on(week)[on(week).length - 1]).toBe('lists');
      expect(on(12)[on(12).length - 1]).toBe('grand');
      const seen = [4, 6, 8, 10, 12].map((week) => new Set([4, 6, 8, 10, 12].filter((w) => w <= week).flatMap(on)).size);
      expect(seen).toEqual([...seen].sort((x, y) => x - y)); expect(calendar.some((o) => o.stage?.host === 'dragon')).toBe(false);
    }
  });

  it('only offers what there is a screen for', () => {
    for (let seed = 1; seed <= 20; seed++) for (const season of [1, 2, 3]) {
      const g = newGame({ seed, name: 'B', colours: 'dragon' }), calendar = tourCalendar(seed, season, { yours: 'dragon', rivals: rivalsOf(g) });
      expect(calendar.every((o) => playable(o.competition))).toBe(true);
    }
  });

  it('gives odds without changing anything', () => {
    const g = start(), offer = onThisWeek(g)[0]!, odds = chances(g, offer, ['torra'])!;
    expect(odds.win).toBeGreaterThan(0.35); expect(odds.win).toBeLessThan(0.9);
    expect(g).toEqual(start());
  });
});

describe('competing', () => {
  it('takes the fee and the knight, one at a time, and pays once', () => {
    let g = start(); g = nextWeek(g);
    const [fair] = onThisWeek(g), purse = g.house.crowns;
    g = must(enterCompetition(g, fair!.id, ['torra']));
    expect(g.house.crowns).toBe(purse - 5);
    expect(whereabouts(g.house, 'torra').at).toBe('busy');
    expect(enterCompetition(g, fair!.id, ['aldous'])).toMatchObject({ ok: false });
    while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
    const { game, result } = finish(g);
    expect(game.house.crowns).toBe(purse - 5 + result.crowns);
    expect(enterCompetition(game, fair!.id, ['aldous'])).toMatchObject({ ok: false });
    expect(whyNot(game, onThisWeek(game)[0]!, 'torra')).toMatch(/^Busy/);
  });

  it('takes your knights in with their own traits, and keeps them in the save', () => {
    const traits = ['iron-seat', 'geese'], fresh = nextWeek(start()), { house } = fresh;
    let g: Game = { ...fresh, house: { ...house, knights: house.knights.map((k) => (k.id === 'torra' ? { ...k, traits } : k)) } };
    g = must(enterCompetition(g, onThisWeek(g)[0]!.id, ['torra']));
    for (const game of [g, saved(g)]) expect(game.competitions.running!.entrants.find((e) => e.id === 'torra')!.traits).toEqual(traits);
  });

  it('can be left at any pass and picked up at the same one', () => {
    let g = start(); g = must(enterCompetition(g, onThisWeek(g)[0]!.id, ['torra']));
    const a = rideCall(g, 'high'), b = rideCall(saved(a.game), 'spur'), c = rideCall(a.game, 'spur');
    expect(b.joust).toEqual(c.joust);
  });

  it('is finished for you if the week ends first', () => {
    let g = start(); const [goose] = onThisWeek(g);
    g = nextWeek(must(enterCompetition(g, goose!.id, ['torra'])));
    expect(g.competitions.running).toBeNull();
    expect(finishedIn(g, goose!.id)!.crowns).toBeGreaterThanOrEqual(15);
    expect(JSON.stringify(latest(g))).toMatch(/Torra/);
  });

  it('can draw everybody who turns up, the same way every time', () => {
    let g = start(); g = must(enterCompetition(nextWeek(g), onThisWeek(nextWeek(g))[0]!.id, ['pip']));
    const c = g.competitions.running!;
    for (const e of c.entrants) { const r = riderIn(g, c, e.id); expect(r.look).toBeTruthy(); expect(r.traits).toEqual(e.traits); expect(riderIn(saved(g), c, e.id)).toEqual(r); }
  });
});

describe('a season', () => {
  it('plays twelve weeks and starts another, saving before every pass', { timeout: 30_000 }, () => {
    for (const seed of [1, 2, 3]) {
      let g = start(seed);
      for (let week = 1; week <= SEASON.weeks; week++) {
        expect(g.house.week).toBe(week);
        g = saved(nextWeek(playWeek(g, saved)));
        expect(latest(g)).toMatchObject({ season: 1, week });
      }
      expect(turnOf(g.house)).toBe(13);
      expect(g.house).toMatchObject({ season: 2, week: 1 });
      expect(g.competitions).toMatchObject({ season: 2, running: null, finished: [] });
      expect(g.house.seasons[0]!.ridden).toBeGreaterThan(8);
      expect(g.crier.back.length).toBeLessThan(12);
    }
  });
});

describe('the list of systems', () => {
  it('has no two screens or sections with one name', () => {
    for (const ids of [SCREENS.map((s) => s.id), SYSTEMS.map((s) => s.id)]) expect(new Set(ids).size).toBe(ids.length);
  });
  it('opens a house saved before quests paid in full, and turns its season', () => {
    const { sections } = saveOf(start()), { land: _, patrons: __, waiting: ___, ...old } = sections.house as Game['house'];
    expect(checkHouse(old)).toBeNull();
    let g = gameFrom({ ...sections, house: old })!;
    expect(g).toEqual(start());
    for (let i = 0; i < SEASON.weeks; i++) g = nextWeek(g);
    expect(g.house.season).toBe(2);
    for (const bad of [{ land: -1 }, { land: 3 }, { land: { plots: {}, away: {} } }, { waiting: 2 }, { patrons: { 'the uncle': 'lots' } }]) expect(checkHouse({ ...start().house, ...bad })).not.toBeNull();
  });
  it('starts a system fresh when an older save has never heard of it, and refuses rubbish', () => {
    const { sections } = saveOf(start()), { crier: _, ...older } = sections;
    expect(gameFrom(older)).toEqual(start());
    expect(gameFrom({})).toBeNull();
    for (const s of SYSTEMS) for (const bad of [null, 3, {}, []]) expect(s.check(bad), s.id).not.toBeNull();
    expect(checkHouse({ ...start().house, week: 19 })).not.toBeNull();
    expect(checkCompetitions({ ...start().competitions, running: {} })).not.toBeNull();
  });
});

describe('the steward', () => {
  it('says each line once, and briefly', () => {
    const first = hear(start(), 'week')!;
    expect(hear(first.game, 'week')).toBeNull();
    for (const line of Object.values(LINES)) expect(line.length, line).toBeLessThanOrEqual(90);
  });
});
