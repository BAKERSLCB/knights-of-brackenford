// One piece of chalk from the first morning to the last table.
import { describe, expect, it } from 'vitest';
import { capArt, chalkArt } from '../../src/art/knights/boast';
import { bareWat, boardNow, boastOptions, boastResult, CHECKS, eightHouses, forecastOf, gameFrom, leaveTable, mayBoast, newGame, nextToast, nextWeek, quotedAt, rivalsOf, saveOf, speakUp, sworn, tableScenes, tourOf, type Game, type Pledge } from '../../src/knights/game';
import { judgeBoast, onTheWall } from '../../src/knights/game/boast';
import { weeksIn } from '../../src/knights/house';
import { heirTo, houseName } from '../../src/knights/neighbours';
import { BOAST as T, BOAST_WORDS as W, judge, prediction, tableOf, targets } from '../../src/knights/stages';
import { BOAST_CSS } from '../../src/knights/ui/boastStyle';
import { comfortProblems } from '../../src/knights/ui/rules';

const start = (): Game => newGame({ seed: 7, name: 'Briarwood', colours: 'lastlight-teal' });
const grand = (game: Game): Game => ({ ...game, house: { ...game.house, week: weeksIn(game.house) } });
const spring = leaveTable(nextWeek(grand(start()))), mine = spring.house.colours;
const written = (s: Game): boolean => boardNow(s).rows.some((r) => r.screen === 'boast');
function saved(game: Game): Game {
  const sections = JSON.parse(JSON.stringify(saveOf(game).sections));
  for (const [id, value] of Object.entries(sections)) expect(CHECKS[id]!(value), id).toBeNull();
  return gameFrom(sections)!;
}
/** Hold the rest of the week constant. Let the real Grand settle the points, even on a skip. */
function ahead(g: Game): Game {
  const won = { week: 2, host: mine, id: 'early', done: true, events: [{ id: 'won', house: mine, competition: 'lists' as const, points: { [mine]: 200 } }] };
  return { ...g, stages: { ...g.stages, results: [won] } };
}

describe('the two on the wall', () => {
  it('leaves the opening alone and writes just once before anyone is bought or sold', () => {
    const opening = start();
    expect(forecastOf(onTheWall(opening))).toBeNull();
    expect(written(opening)).toBe(false);
    expect(speakUp(opening, 'safe')).toBe(opening);
    expect(forecastOf(spring, 1)).toBeNull();
    expect(forecastOf(spring)).toEqual(forecastOf(nextWeek(grand(start()))));
    expect(written(spring)).toBe(true);
    const newRiders = { ...spring, house: { ...spring.house, knights: [] } };
    expect(onTheWall(newRiders)).toBe(newRiders);
    expect(forecastOf(saved(spring))).toEqual(forecastOf(spring));
    expect(forecastOf(nextWeek(spring))).toEqual(forecastOf(spring));
  });

  it('gives an older save a forecast only on a new spring morning', () => {
    const { boast: _, ...old } = saveOf(spring).sections;
    expect(forecastOf(gameFrom(old)!)).toEqual(forecastOf(spring));
    expect(forecastOf(gameFrom({ ...old, house: { ...spring.house, week: 4 } })!)).toBeNull();
    expect(CHECKS.boast!({ years: [{ forecast: { season: 2, place: 0 } }] })).not.toBeNull();
    expect(CHECKS.boast!({ years: [{ ...spring.boast.years[0], said: { kind: 'safe', place: 9, renown: 200 } }] })).not.toBeNull();
  });

  it('uses the strongest four and the previous table, with achievable, distinct tests even for the favourite', () => {
    const field = eightHouses(spring).map((house, i) => ({ house, ratings: Array.from({ length: i ? 7 : 4 }, () => i ? 50 - i : 51) }));
    expect(prediction(field, mine)).toEqual({ place: 1, rival: field[1]!.house });
    const last = { season: 1, table: field.slice().reverse().map(({ house }) => ({ house, points: 1 })) };
    expect(prediction(field, mine, last).place).toBe(8);
    const named = { house: field[1]!.house, name: 'The other lot' };
    const first = targets(1, named);
    expect(first).toMatchObject([{ kind: 'safe', place: 2 }, { kind: 'bold', place: 1 }, { kind: 'rival', ...named }]);
    expect(targets(8, named)).toMatchObject([{ place: 7 }, { place: 5 }, { kind: 'rival' }]);
    expect(W.vow(first[1]!)).toBe('Win the season');
    expect(W.forecast(6)).toBe('Sixth. Nice hats. No spine.');
  });

  it('takes silence for an answer, whether deliberate or the week simply passed', () => {
    const quiet = saved(speakUp(spring, 'quiet'));
    expect(mayBoast(quiet)).toBe(false);
    expect(written(quiet)).toBe(false);
    expect(speakUp(quiet, 'bold')).toBe(quiet);
    const later = nextWeek(spring);
    expect(speakUp(later, 'safe')).toBe(later);
    for (const g of [spring, quiet]) {
      const result = nextWeek(grand(ahead(g)));
      expect(boastResult(result, 2)).toBeNull();
      expect(tableScenes(result).some((s) => s.kind === 'boast')).toBe(false);
      expect(result.house.lastWeek!.lines.some((l) => l.text === W.earns)).toBe(false);
      expect(forecastOf(result, 2)).toEqual(forecastOf(spring));
    }
  });
});

describe('whose hat it is', () => {
  it.each(['safe', 'bold', 'rival'] as const)('keeps and misses the %s boast, settling once on a skipped Grand', (kind) => {
    const picked = saved(speakUp(spring, kind));
    expect(speakUp(picked, 'quiet')).toBe(picked);
    expect(sworn(picked)).toEqual(boastOptions(spring).find((o) => o.kind === kind));
    expect(boastResult(picked, 2)).toBeNull();
    for (const kept of [false, true]) {
      const before = saved(grand(kept ? ahead(picked) : picked));
      const quiet = nextWeek({ ...before, boast: spring.boast }), done = saved(nextWeek(before));
      const answer = boastResult(done, 2)!;
      expect(answer).toMatchObject({ season: 2, kept, place: kept ? 1 : 8, pledge: sworn(before) });
      expect(done.house.crowns).toBe(quiet.house.crowns);
      expect(done.house.renown - quiet.house.renown).toBe(kept ? T[kind].renown : 0);
      expect(done.house.lastWeek!.lines.filter((l) => l.text === W.earns)).toHaveLength(kept ? 1 : 0);
      expect(done.hats).toEqual(quiet.hats);
      const resumed = saved(nextToast(nextToast(done)));
      expect(tableScenes(resumed)[2]).toEqual({ kind: 'boast', answer });
      const left = saved(leaveTable(resumed));
      expect(boastResult(left, 2)).toEqual(answer);
      expect(left.house.renown).toBe(done.house.renown);
      expect(left.hats).toEqual(done.hats);
      expect(bareWat(left)).toBe(kept);
      expect(bareWat(nextWeek(left))).toBe(false);
    }
  });

  it('uses the clerk’s order for equal points, including both his tie rules', () => {
    const houses = eightHouses(spring), them = houses[1]!;
    const named: Pledge = { kind: 'rival', house: them, name: houseName(spring, them), renown: T.rival.renown };
    for (const winner of [them, houses[2]!]) {
      const table = tableOf(houses, [{ week: 2, host: them, id: 'at', done: true, events: [{ id: 'won', house: winner, competition: 'lists', points: { [mine]: 8, [them]: 8 } }] }]);
      const result = judge({ season: 2, table }, mine, named, (h) => houseName(spring, h))!;
      expect(result.kept).toBe(winner !== them);
      expect(result.place).toBe(winner === them ? 2 : 1);
      expect(result.points).toBe(result.rival!.points);
    }
  });

  it('keeps the original words but follows a named rival’s colours if the house changes hands', () => {
    expect(speakUp(spring, 'rival', mine)).toBe(spring);
    const house = rivalsOf(spring)[2]!.house, said = speakUp(spring, 'rival', house), old = houseName(said, house);
    const neighbours = said.neighbours.neighbours.map((n) => n.house === house ? { ...n, who: heirTo(n.who)! } : n);
    const game = saved({ ...said, neighbours: { ...said.neighbours, neighbours } });
    const name = houseName(game, house), stops = tourOf(game);
    expect(name).not.toBe(old);
    const theirs = stops.find((s) => s.host === house)!;
    expect(quotedAt(game, theirs)?.line).toContain(old);
    expect(quotedAt(game, stops.find((s) => s.host && s.host !== house)!)).toBeNull();
    expect(quotedAt(game, stops.find((s) => !s.host)!)?.house).toBe(house);
    const table = eightHouses(game).map((h, i) => ({ house: h, points: 8 - i }));
    const ready = { ...game, stages: { ...game.stages, past: [...game.stages.past, { season: 2, table }] } };
    const paid = saved(judgeBoast(ready));
    expect(boastResult(paid, 2)).toMatchObject({ kept: true, pledge: { name: old }, rival: { name } });
    expect(judgeBoast(paid)).toBe(paid);
  });

  it('keeps the phone type sizes, loses the hat in the square and takes real bites out of the wool', () => {
    expect(comfortProblems(BOAST_CSS)).toEqual([]);
    expect(chalkArt(2, true, true, 0).data).not.toEqual(chalkArt(2, true, false, 0).data);
    const wool = (bites: number): number => capArt(mine, bites).data.filter((a, i) => i % 4 === 3 && a).length;
    expect(wool(0)).toBeGreaterThan(wool(1));
    expect(wool(1)).toBeGreaterThan(wool(3));
  });
});
