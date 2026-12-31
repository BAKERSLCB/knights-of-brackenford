// src/knights/game/boast.ts — one forecast, one chance to contradict it, one hat for supper.
// The chalk is kept in the house save. Neither of the two hats belongs to the jousting rack.
import { isHouseId, type HouseId } from '../../art/knights/palette';
import { aboveGround, change, overallOf } from '../house';
import { houseName } from '../neighbours';
import { BOAST_WORDS as W, judge, prediction, targets, type BoastResult, type Forecast, type Pledge } from '../stages';
import type { Stop } from '../tourney';
import { rivalsOf } from './houses';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

export type { Forecast, BoastResult, Pledge };
interface Spring {
  forecast: Forecast;
  /** The rival the two of them expect you to be fighting over a place with. */
  rival: HouseId;
  said?: Pledge | 'quiet';
  settled?: BoastResult;
}
export interface BoastState { years: readonly Spring[] }
type Known = Pick<Game, 'boast' | 'house'>;
const page = (game: Known, season = game.house.season): Spring | undefined => game.boast.years.find((s) => s.forecast.season === season);
export const forecastOf = (game: Known, season = game.house.season): Forecast | null => page(game, season)?.forecast ?? null;
export const boastResult = (game: Known, season: number): BoastResult | null => page(game, season)?.settled ?? null;
export const sworn = (game: Known): Pledge | null => {
  const said = page(game)?.said;
  return said && said !== 'quiet' ? said : null;
};
export const mayBoast = (game: Known): boolean => {
  const year = page(game);
  return !!year && !year.said && game.house.week === 1 && !game.house.lastWeek?.lines.some((l) => l.what === 'lostBelow');
};
/** Still trying to find a new cap when he gives his next forecast. He has one by the first stage. */
export const bareWat = (game: Known): boolean => game.house.week === 1 && !!boastResult(game, game.house.season - 1)?.kept;

/** Monday before anybody can buy a knight. A save opened midseason never gets a forecast in hindsight. */
export function onTheWall(game: Game): Game {
  const { season, week, colours } = game.house;
  if (season < 2 || week !== 1 || page(game)) return game;
  const field = [{ house: colours, ratings: aboveGround(game.house).map(overallOf) }, ...rivalsOf(game).map(({ house, riders }) => ({ house, ratings: riders.map(overallOf) }))];
  const { place, rival } = prediction(field, colours, game.stages.past.find((p) => p.season === season - 1));
  const spring: Spring = { forecast: { season, place, line: W.forecast(place) }, rival };
  return { ...game, boast: { years: [...game.boast.years, spring] } };
}

export function boastOptions(game: Game, house = page(game)?.rival): Pledge[] {
  const forecast = forecastOf(game);
  return forecast && house && mayBoast(game) && rivalsOf(game).some((r) => r.house === house)
    ? targets(forecast.place, { house, name: houseName(game, house) }) : [];
}

const write = (game: Game, year: Spring): Game => ({ ...game, boast: { years: game.boast.years.map((y) => y.forecast.season === year.forecast.season ? year : y) } });

/** Accept only a choice the house is offering. Keep the actual name and stakes you read. */
export function speakUp(game: Game, kind: Pledge['kind'] | 'quiet', rival?: HouseId): Game {
  if (!mayBoast(game)) return game;
  const said = kind === 'quiet' ? kind : boastOptions(game, rival).find((o) => o.kind === kind);
  return said ? write(game, { ...page(game)!, said }) : game;
}

/** The host gets a word in at their own stage. One last opportunity before the Grand, whoever held it. */
export function quotedAt(game: Game, stop: Stop): { house: HouseId; line: string } | null {
  const pledge = sworn(game);
  if (!pledge || game.stages.results.some((s) => s.id === stop.id)) return null;
  const house = pledge.kind === 'rival' ? pledge.house : page(game)!.rival;
  if (stop.host && stop.host !== house) return null;
  return { house, line: W.wrote(pledge, pledge.kind === 'rival' && houseName(game, house) !== pledge.name) };
}

/** After the tour settles (including if you missed the Grand), before a change of lord. */
export function judgeBoast(game: Game): Game {
  const spring = page(game), pledge = sworn(game);
  if (!spring || spring.settled || !pledge) return game;
  const result = game.stages.past.find((p) => p.season === spring.forecast.season);
  const settled = result && judge(result, game.house.colours, pledge, (id) => houseName(game, id));
  if (!settled) return game;
  const house = settled.kept ? change(game.house, { renown: pledge.renown }, W.earns) : game.house;
  return write({ ...game, house }, { ...spring, settled });
}

const place = (n: unknown): boolean => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 8;
const count = (n: unknown): boolean => Number.isInteger(n) && (n as number) >= 0;
const pledge = (p: unknown): boolean => isRecord(p) && count(p.renown) && (p.kind === 'rival' ? isHouseId(p.house) && typeof p.name === 'string' : (p.kind === 'safe' || p.kind === 'bold') && place(p.place));
function soundYear(s: unknown): boolean {
  if (!isRecord(s) || !isRecord(s.forecast) || !isHouseId(s.rival) || !count(s.forecast.season) || !place(s.forecast.place) || typeof s.forecast.line !== 'string') return false;
  const r = s.settled;
  if (r === undefined) return s.said === undefined || s.said === 'quiet' || pledge(s.said);
  return pledge(s.said) && isRecord(r) && r.season === s.forecast.season && place(r.place) && count(r.points) && typeof r.kept === 'boolean' && pledge(r.pledge)
    && (r.rival === undefined || (isRecord(r.rival) && place(r.rival.place) && count(r.rival.points) && typeof r.rival.name === 'string'));
}

export const boast: System<Game, 'boast'> = {
  id: 'boast', fresh: () => ({ years: [] }),
  check: (v) => isRecord(v) ? firstProblem([Array.isArray(v.years) && v.years.every(soundYear), 'the writing on the wall is smudged']) : 'no chalk',
  steps: [{ id: 'boast', when: 'season', run: (game, at) => at.lastOfSeason ? judgeBoast(game) : game }],
  morning: onTheWall,
  screens: [{ id: 'boast', label: W.title, when: (game) => !!forecastOf(game),
    notice: (game) => mayBoast(game) ? W.first(forecastOf(game)!.place) : null, load: () => import('../ui/screens/boast') }],
};
