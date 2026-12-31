// One season already settled, as seen from the Long Table. The pictures may change, the books may not.
import { describe, expect, it } from 'vitest';
import { atLongTable, CHECKS, enterCompetition, finish, gameFrom, isOver, knightOfSeason, latest, leaveTable, leaveThemToIt, newGame, nextToast, nextWeek, onThisWeek, rideCall, riderIn, saveOf, seasonEnd, tableScenes, toMine, tourOf, voteFor, type Game, type TableScene } from '../../src/knights/game';
import { hurt, knightIn, weeksIn } from '../../src/knights/house';
import { STAGES, STAGE_WORDS } from '../../src/knights/stages';
import { betterFall } from '../../src/knights/tourney';
import { comfortProblems } from '../../src/knights/ui/rules';
import { TABLE_CSS } from '../../src/knights/ui/tableStyle';
import { SIDES } from '../../src/match/joust';
import { oldSeason } from './onTour';

const start = (): Game => newGame({ seed: 7, name: 'Briarwood', colours: 'lastlight-teal' });
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
function saved(game: Game): Game {
  const sections = copy(saveOf(game).sections);
  for (const [id, value] of Object.entries(sections)) expect(CHECKS[id]!(value), id).toBeNull();
  return gameFrom(sections)!;
}
function newYear(game: Game): Game {
  const season = game.house.season;
  while (game.house.season === season) game = nextWeek(game);
  return game;
}
const current = (game: Game): TableScene | undefined => tableScenes(game)[atLongTable(game)?.at ?? -1];
function at(game: Game, kind: TableScene['kind']): Game {
  while (current(game) && current(game)!.kind !== kind) game = nextToast(game);
  expect(current(game)?.kind).toBe(kind);
  return game;
}
const { colours } = start().house;
/** A house too far ahead to be caught, on the eve of the Grand. Let the game settle the last stage and pay the actual prize. */
function leader(game: Game): Game {
  const week = weeksIn(game.house);
  return { ...game, house: { ...game.house, week }, stages: { ...game.stages, results: [{ week: 2, host: 'dragon', id: 'early', done: true, events: [{ id: 'won', house: colours, competition: 'lists', points: { [colours]: 200 } }] }] } };
}

/** The first real trial, on a tired Bramble. Change the trial's dice, not the pass or what happens to the horse. */
function trial(seed: number): Game {
  const g = start(), armoury = { ...g.armoury, things: g.armoury.things.map((t, i) => i ? t : { ...t, horse: { ...t.horse!, tired: 60 } }) };
  const game = { ...g, armoury, competitions: { ...g.competitions, calendar: g.competitions.calendar.map((o, i) => i ? o : { ...o, seed }) } };
  const entered = enterCompetition(game, onThisWeek(game)[0]!.id, ['torra'], { torra: g.armoury.wearing['torra']! });
  if (!entered.ok) throw new Error(entered.message);
  return toMine(entered.game);
}

describe('the Long Table', () => {
  it('keeps labels readable at the player’s text size', () => {
    expect(comfortProblems(TABLE_CSS)).toEqual([]);
  });

  it('takes the settled standings of a skipped Grand after 12 and 18 weeks, including last place with nothing', () => {
    let game = start();
    for (const [season, week] of [[1, 12], [2, 18]] as const) {
      game = saved(newYear(game));
      const night = atLongTable(game)!;
      expect(game.house.lastWeek).toMatchObject({ season, week });
      expect(night.season).toBe(season);
      expect(night.houses.map(({ house, points }) => ({ house, points }))).toEqual(game.stages.past[season - 1]!.table);
      expect(night.houses[7]).toMatchObject({ name: 'Briarwood', house: colours, points: 0 });
      expect(night.plume).toMatchObject(game.stages.plume!);
      expect(night.fall).toBeUndefined();
      expect(tableScenes(game).map((s) => s.kind)).toEqual(['houses', 'cup', 'plume', 'vote', 'map']);
      expect(tourOf(game).map((s) => s.week)).toEqual([2, 4, 6, 8, 10, 12, 14, 16, 18]);
      expect(latest(game)).toMatchObject({ season, week });
      const skipped = leaveTable(at(game, 'vote'));
      expect(atLongTable(skipped)).toBeNull();
      expect(knightOfSeason(skipped, season)).toBeNull();
      expect(nextWeek(game)).toEqual(nextWeek(skipped));
    }
  });

  it('reads the winning table and the same Gold Plume. No number of toasts pays for either again', () => {
    const game = nextWeek(leader(start()));
    expect(seasonEnd(game, 1)).toMatchObject({ champion: colours, place: 1 });
    expect(game.house.lastWeek!.lines.filter((l) => l.text === STAGE_WORDS.prize)).toMatchObject([STAGES.season[0]]);
    const plume = current(at(game, 'plume'));
    expect(plume).toMatchObject({ kind: 'plume', winner: game.stages.plume });
    const end = nextToast(at(saved(game), 'map'));
    expect(knightOfSeason(end, 1)).toBeNull();
    expect(nextToast(end)).toBe(end);
    expect(end).toEqual(leaveTable(game));
  });

  it('sets the vote aside until a deliberate choice and resumes on the winner, even on their last night', () => {
    const g = leader(start()), game = nextWeek({ ...g, ageing: { ...g.ageing, notices: { aldous: 12, torra: 30 } } });
    const knight = knightIn(g.house, 'aldous')!;
    expect(knightIn(game.house, knight.id)).toBeUndefined();
    expect(voteFor(game, knight.id)).toBe(game);
    const vote = saved(at(game, 'vote'));
    expect(voteFor(vote, 'nobody')).toBe(vote);
    expect(atLongTable(vote)!.nominees.every((n) => n.reason.length)).toBe(true);
    const won = saved(voteFor(vote, knight.id));
    expect(current(won)).toMatchObject({ kind: 'honour', winner: { knight: { id: knight.id } }, disappointed: { id: 'torra' } });
    expect(voteFor(won, 'torra')).toBe(won);
    expect(tableScenes(won).filter((s) => s.kind === 'farewell')).toMatchObject([{ knight: { id: knight.id, look: knight.look, record: knight.record, stats: knight.stats } }]);
    const left = saved(leaveTable(won));
    expect(knightOfSeason(left, 1)).toEqual({ id: knight.id, name: knight.name, season: 1 });
    expect(knightOfSeason(newYear(left), 1)).toEqual(knightOfSeason(left, 1));
    expect(left.house).toEqual(game.house);
    expect(left.crier).toEqual(game.crier);
    expect(left.stages).toEqual(game.stages);
    expect(left.longTable.night).toBeUndefined();
  });

  it('gives no premature farewell to someone kept in the infirmary', () => {
    const g = leader(start()), game = nextWeek({ ...g, house: hurt(g.house, 'aldous', 2, 'a goose'), ageing: { ...g.ageing, notices: { aldous: 12 } } });
    expect(knightIn(game.house, 'aldous')).toBeDefined();
    expect(tableScenes(game).some((s) => s.kind === 'farewell')).toBe(false);
  });

  it('leaves an old save or a season before the tour exactly where it was', () => {
    const { longTable: _, ...before } = copy(saveOf(start()).sections);
    expect(gameFrom(before)!.longTable).toEqual({ honours: [] });
    expect(atLongTable(newYear(oldSeason(start())))).toBeNull();
    expect(CHECKS.longTable!({ honours: [{ season: 1, name: 'Nobody' }] })).not.toBeNull();
  });
});

describe('Fall of the Year', () => {
  it('retains the actual kit, calls and fall. It persists after the competition goes out of the diary', () => {
    const opened = trial(13);
    let game = opened, pass;
    do {
      const took = rideCall(game, 'high');
      pass = took.joust; game = saved(took.game);
    } while (!pass.verdict);
    const { pending } = game.longTable;
    expect(pending!.match).toEqual(pass);
    expect(pass.passes[pass.passes.length - 1]!.fallen).toBe('left');
    for (const side of SIDES) {
      const { look, mount } = riderIn(opened, opened.competitions.running!, pass.riders[side].id);
      expect(pending!.figures[side]).toEqual({ look, mount });
    }
    while (!isOver(game.competitions.running!)) game = leaveThemToIt(game);
    const paid = finish(saved(game)).game, monday = saved(nextWeek(paid));
    expect(monday.competitions.ridden).toHaveLength(0);
    expect(monday.longTable).toEqual({ honours: [], fall: pending });
    const supper = saved(at(newYear(monday), 'fall'));
    expect(current(supper)).toEqual({ kind: 'fall', fall: pending });
    expect(saved(supper)).toEqual(supper);
    expect(leaveTable(supper).longTable).toEqual({ honours: [] });
    expect(CHECKS.longTable!({ honours: [], fall: { ...pending, match: { ...pass, passes: [] } } })).not.toBeNull();
  });

  it('can catch one after you walk out, and keeps only a better fall, never a second copy of the same fall', () => {
    const game = nextWeek(trial(45)), fall = game.longTable.fall!;
    expect(fall.match.riders.left.id).toBe('torra');
    expect(fall.match.passes[fall.match.passes.length - 1]!.fallen).toBe('left');
    expect(betterFall(fall.match, copy(fall.match))).toBe(false);
    const closer = { ...fall.match, score: { left: 1, right: 2 } };
    expect(betterFall(closer, fall.match)).toBe(false);
    expect(betterFall(fall.match, closer)).toBe(true);
    expect(nextWeek({ ...trial(45), longTable: { honours: [], fall } }).longTable.fall).toBe(fall);
  });

  it('does not replay a day a horse died, even if closed after the last pass and before the news', () => {
    let game = trial(3244);
    while (!isOver(game.competitions.running!)) game = rideCall(game, 'high').game;
    expect(game.longTable.pending).toBeDefined();
    const { game: after, horses } = finish(saved(game));
    expect(horses.some((n) => n.what === 'died')).toBe(true);
    expect(after.longTable).toEqual({ honours: [] });
    expect(atLongTable(newYear(after))!.fall).toBeUndefined();
  });
});
