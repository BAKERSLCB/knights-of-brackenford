// src/knights/stages/stages.ts — what the house remembers about the tour: how it travelled this week, how each stage went, and the
// table. Pure. The events themselves are ordinary competitions (src/knights/tourney/stage.ts), and src/knights/game/stages.ts joins the two.
import { isHouseId, type HouseId } from '../../art/knights/palette';
import { CARGO_IDS, type CargoId, type Competition, type CompetitionId, type HousePoints } from '../tourney';
import { isEvening } from '../camp/camp';
import type { Evening, Hint } from '../camp/types';
import { checkPlume, type Jousters, type Plume } from './plume';
import type { FamilyId } from '../families';
import { isConcern, isFight, isTrouble, type ConcernId, type MeetId } from '../road/content';
import { STAGES as T } from './tuning';

/** With the wagon, one jouster on their own horse, not at all, or not needing to, because it is at your place. */
export const WAYS_THERE = ['wagon', 'alone', 'home', 'host'] as const;
export type WayThere = (typeof WAYS_THERE)[number];
export interface Trip {
  /** The stage's id. */
  stage: string; how: WayThere; cargo: readonly CargoId[];
  /** Whoever went. Missing at your own place, and in a week from before anybody chose. */
  party?: readonly string[];
  /** What is on the road, with the wagon, and how it went once you have dealt with it. */
  road?: { what: MeetId; /** Whose wagon it is, or whose mother. */ house?: HouseId; done?: RoadDone };
  /** What you did with the evening before it, once you have chosen. */
  evening?: Evening;
  /** Whoever is going straight on to the next stage once this one is over. Missing if everybody is going home. */
  on?: readonly string[];
  /** They came the week before, and slept in tents by the host's wall. */
  camped?: true;
  /** What everybody in tents is doing with the week, but for training: who is on which of the host's quests, and who is watching for which event. */
  week?: { quests: Readonly<Record<string, readonly string[]>>; scout?: { who: string; event: string } };
  /** What came of the watching, by the day of the stage. */
  scouted?: Hint;
  /** You have been to look at how it ended. Missing until then, and in a week from before anybody kept count. */
  seen?: true;
  /** What needs watching at home, and how that went once you are back. */
  home?: { concern: ConcernId; done?: { good: boolean; who: string | null; family?: FamilyId } };
}
export interface RoadDone { /** Which way out it was: `ride` and `leave`, for a joust. */ way: string; good: boolean; /** Whoever did it, or fell ill. */ who?: string; lost?: CargoId }

export interface EventResult {
  /** The offer's id. */
  id: string;
  competition: CompetitionId;
  points: HousePoints;
  /** The house that won it, and who, if it was won by one rider. */
  house: HouseId;
  name?: string;
}
export interface StageResult { id: string; week: number; host: HouseId | null; events: readonly EventResult[]; /** Everything has been held. */ done: boolean; /** You stayed at home. */ skipped?: true }
export interface SeasonResult { season: number; /** Best first. */ table: readonly { house: HouseId; points: number }[] }

export interface StagesState {
  season: number;
  /** This week's, once you have set off or decided not to. */
  trip: Trip | null;
  /** This week's events that nobody of yours was in. */
  missed: readonly Competition[];
  results: readonly StageResult[];
  /** Every season with a table, oldest first. */
  past: readonly SeasonResult[];
  /** Whoever is training hard this week. */
  drill: readonly string[];
  /** How the season's champions have jousted, by rider. Missing until somebody has, and in a season from before anybody counted. */
  jousters?: Jousters;
  /** Weeks in a row with nobody at home. Missing when there is somebody. */
  empty?: number;
  /** Whoever was the best jouster last time a season ended. They wear it until the next one is given out. */
  plume?: Plume;
  /** Morning cups won this season, by rider. Missing until somebody has. */
  cups?: Readonly<Record<string, number>>;
}
/** Whether somebody has won enough morning cups this season for everybody to have heard of them. */
export const cupTaken = ({ cups }: Pick<StagesState, 'cups'>, id: string): boolean => (cups?.[id] ?? 0) >= T.cup.known;
export const newStages = (season: number): StagesState => ({ season, trip: null, missed: [], results: [], past: [], drill: [] });

export const spaceFor = (cargo: readonly CargoId[]): number => cargo.reduce((n, c) => n + T.spaces[c], 0);

/** What most people would take to a stage with these on: the kits, and then whoever is useful, while there is room. */
export function packFor(kits: ReadonlySet<CargoId>): CargoId[] {
  const out: CargoId[] = [];
  for (const c of [...CARGO_IDS.filter((id) => kits.has(id)), ...T.next]) if (!out.includes(c) && spaceFor([...out, c]) <= T.wagon) out.push(c);
  return out;
}

/** Points at one stage, by house. */
export function totals({ events }: Pick<StageResult, 'events'>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const e of events) for (const [house, n] of Object.entries(e.points)) out[house] = (out[house] ?? 0) + n;
  return out;
}
/** What each house has so far, in the order given. */
export function banked(houses: readonly HouseId[], results: readonly StageResult[]): { house: HouseId; points: number; won: number }[] {
  const events = results.flatMap((r) => r.events);
  return houses.map((house) => ({ house, points: events.reduce((n, e) => n + (e.points[house] ?? 0), 0), won: events.filter((e) => e.house === house).length }));
}
/** Houses in order, best first. More events won settles a tie, and after that it goes to whoever is first in the list. */
const ranked = (houses: readonly HouseId[], results: readonly StageResult[]): { house: HouseId; points: number; won: number }[] => banked(houses, results).sort((a, b) => b.points - a.points || b.won - a.won);
/** How a stage went, best house first. */
export const stageTable = (houses: readonly HouseId[], result: StageResult): { house: HouseId; points: number }[] => ranked(houses, [result]);

export interface TableRow { house: HouseId; place: number; points: number; /** Stages where nobody did better. */ stages: number; /** Points at the last stage there was. */ last: number }
/** The season so far. Yours should be first in `houses`: the clerk drinks at your tavern. */
export function tableOf(houses: readonly HouseId[], results: readonly StageResult[]): TableRow[] {
  const best = results.filter((r) => r.done).map((r) => stageTable(houses, r)[0]!.house), last = results[results.length - 1];
  return ranked(houses, results).map(({ house, points }, i) => ({ house, place: i + 1, points, stages: best.filter((h) => h === house).length, last: last ? totals(last)[house] ?? 0 : 0 }));
}

/** How many places each house has gone up since the last stage, or down if it is less than nothing. Halfway through one, since the one before it. Nobody has moved until there have been two. */
export function movedSince(houses: readonly HouseId[], results: readonly StageResult[]): Partial<Record<HouseId, number>> {
  if (results.length < 2) return {};
  const was = ranked(houses, results.slice(0, -1)).map((r) => r.house);
  return Object.fromEntries(ranked(houses, results).map(({ house }, i) => [house, was.indexOf(house) - i]));
}

/** Write down an event. The same one twice changes nothing. */
export function withEvent(s: StagesState, stage: Pick<StageResult, 'id' | 'week' | 'host'> & { of: number }, e: EventResult): StagesState {
  const { of, ...about } = stage, was = s.results.find((r) => r.id === stage.id) ?? { ...about, events: [], done: false };
  if (was.events.some((o) => o.id === e.id)) return s;
  const events = [...was.events, e], now: StageResult = { ...was, events, done: events.length >= of, ...(s.trip?.stage === stage.id && s.trip.how !== 'home' ? {} : { skipped: true as const }) };
  return { ...s, results: [...s.results.filter((r) => r.id !== stage.id), now] };
}

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const names = (v: unknown): boolean => Array.isArray(v) && v.every((id) => typeof id === 'string');
const isRoad = (v: unknown): boolean => v === undefined || (isRecord(v) && (v.what === 'quiet' || isTrouble(v.what) || isFight(v.what)) && (v.house === undefined || (typeof v.house === 'string' && isHouseId(v.house))) && (v.done === undefined || (isRecord(v.done) && typeof v.done.way === 'string')));
const isWeek = (v: unknown): boolean => v === undefined || (isRecord(v) && isRecord(v.quests) && Object.values(v.quests).every(names) && (v.scout === undefined || (isRecord(v.scout) && typeof v.scout.who === 'string' && typeof v.scout.event === 'string')));
const isHome = (v: unknown): boolean => v === undefined || (isRecord(v) && isConcern(v.concern) && (v.done === undefined || (isRecord(v.done) && typeof v.done.good === 'boolean')));
const isPoints = (v: unknown): boolean => isRecord(v) && Object.entries(v).every(([h, n]) => isHouseId(h) && Number.isInteger(n) && (n as number) >= 0);
/** What is wrong with a saved one, or null. */
export function checkStages(v: unknown): string | null {
  if (!isRecord(v) || !Number.isInteger(v.season)) return 'no season';
  const { trip } = v;
  if (trip !== null && !(isRecord(trip) && typeof trip.stage === 'string' && WAYS_THERE.some((w) => w === trip.how) && Array.isArray(trip.cargo) && trip.cargo.every((c) => CARGO_IDS.some((id) => id === c)))) return 'the wagon is on the wrong road';
  if (isRecord(trip) && !((trip.party === undefined || names(trip.party)) && isRoad(trip.road) && isHome(trip.home) && (trip.evening === undefined || isEvening(trip.evening)) && (trip.on === undefined || names(trip.on)) && (trip.camped === undefined || trip.camped === true) && (trip.seen === undefined || trip.seen === true) && isWeek(trip.week) && (trip.scouted === undefined || (isRecord(trip.scouted) && typeof trip.scouted.what === 'string')))) return 'nobody knows what happened on the road';
  if (!Array.isArray(v.missed) || !v.missed.every((c) => isRecord(c) && isRecord(c.offer) && Array.isArray(c.entrants))) return 'nobody knows what was held without you';
  if (!Array.isArray(v.results) || !v.results.every((r) => isRecord(r) && typeof r.id === 'string' && Array.isArray(r.events) && r.events.every((e) => isRecord(e) && typeof e.id === 'string' && isPoints(e.points)))) return 'the points make no sense';
  if (!Array.isArray(v.past) || !v.past.every((p) => isRecord(p) && Array.isArray(p.table))) return 'the old tables make no sense';
  if (!(Array.isArray(v.drill) && v.drill.every((id) => typeof id === 'string'))) return 'nobody knows who is training';
  if (v.cups !== undefined && !(isRecord(v.cups) && Object.values(v.cups).every((n) => Number.isInteger(n)))) return 'nobody knows who won the boots';
  if (v.empty !== undefined && !Number.isInteger(v.empty)) return 'nobody knows how long the house has been empty';
  return checkPlume(v.jousters, v.plume);
}
