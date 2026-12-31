// src/knights/game/longTable.ts — one night at the end of the tour. Everything but the player's vote
// has already happened. Showing it, or going straight to the paper, never settles a competition.
import { isHouseId, type Figure, type HouseId } from '../../art/knights';
import { isCall, isSplit, other, SIDES, type JoustMatch, type Side } from '../../match/joust';
import { aboveGround, knightIn, startOf, turnOf, type HouseKnight } from '../house';
import { houseName, LORD_IDS, neighbourAt, type LordId } from '../neighbours';
import { TABLE_WORDS as W, type Plume } from '../stages';
import { betterFall, COMPETITION_IDS, isFinal, textOf, underfoot, type Competition, type CompetitionId, type Underfoot } from '../tourney';
import { boastResult, type BoastResult } from './boast';
import { riderIn } from './competitions';
import { asSeen } from './hats';
import { rivalsOf } from './houses';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

export interface FallOfYear {
  week: number;
  title: string;
  field: CompetitionId;
  under?: Underfoot;
  match: JoustMatch;
  figures: Readonly<Record<Side, Figure>>;
}
export interface Nominee { knight: HouseKnight; reason: string }
export interface TableNight {
  season: number;
  /** The toast to resume. No ticking clock in the save. */
  at: number;
  /** In the clerk's settled order, with the names and faces before any change of lord. */
  houses: readonly { house: HouseId; name: string; lord?: LordId; points: number }[];
  nominees: readonly Nominee[];
  plume?: Plume & { figure?: Figure };
  fall?: FallOfYear;
}
interface Honour { season: number; id: string; name: string }
export interface LongTableState {
  /** Hold the new film apart until we hear whether every horse survived this event. */
  pending?: FallOfYear;
  fall?: FallOfYear;
  night?: TableNight;
  honours: readonly Honour[];
}

/** Called before the hats change hands, even when a week finishes an unattended bout. */
export function offerFall(game: Game, c: Competition, { at, match }: NonNullable<Competition['fall']>): Game {
  const { longTable } = game;
  if (!betterFall(match, longTable.pending?.match ?? longTable.fall?.match)) return game;
  const figure = (side: Side): Figure => {
    const { look, mount } = riderIn(game, c, match.riders[side].id, at);
    // A shield broken before the final pass is already gone when the two set off.
    const { shield, ...bare } = look, last = match.passes[match.passes.length - 1]!;
    const cracks = match.condition[side].cracks - Number(last.strikes[other(side)].outcome === 'crack');
    return { look: shield && match.riders[side].kit && isSplit({ cracks, spurs: 0 }) ? bare : look, mount };
  };
  const { offer } = c, under = underfoot(offer, isFinal({ offer, bouts: c.bouts.slice(0, at) }));
  const pending: FallOfYear = { week: offer.week, title: textOf(offer).title, field: offer.competition, ...(under ? { under } : {}), match, figures: { left: figure('left'), right: figure('right') } };
  return { ...game, longTable: { ...longTable, pending } };
}

export function settleFall(game: Game, mourns: boolean): Game {
  if (!game.longTable.pending) return game;
  const { pending, ...rest } = game.longTable;
  return { ...game, longTable: mourns ? rest : { ...rest, fall: pending } };
}

/** Still one of yours at the Grand, even if this is their last night. The favourite is first. */
function ballot(game: Game): Nominee[] {
  const { house, stages, competitions } = game;
  const hopes = aboveGround(house).map((k) => {
    const starts = competitions.finished.flatMap((r) => r.finishes.filter((f) => f.knightId === k.id)), won = starts.filter((f) => f.place === 1).length;
    const weeks = turnOf(house) - Math.max(k.joined, startOf(house, house.season)) + 1;
    const plume = stages.plume?.id === k.id && stages.plume.season === house.season;
    const reason = plume ? W.best : won ? W.wins(won, starts.length) : starts.length ? W.starts(starts.length) : k.captain ? W.captain : W.service(weeks);
    return { knight: asSeen(game, k), reason, plume, won, starts: starts.length, weeks };
  });
  return hopes.sort((a, b) => Number(b.plume) - Number(a.plume) || b.won - a.won || b.starts - a.starts || b.weeks - a.weeks)
    .map(({ knight, reason }) => ({ knight, reason }));
}

/** After the Grand, including skipped stages, before birthdays and changes of house. */
function layTable(game: Game): Game {
  const { house, stages, longTable: { honours, fall } } = game, { season } = house;
  const result = stages.past.find((p) => p.season === season);
  if (!result?.table.length) return { ...game, longTable: { honours } };
  const houses = result.table.map(({ house: id, points }) => {
    const lord = neighbourAt(game.neighbours, id)?.who;
    return { house: id, name: houseName(game, id), points, ...(lord ? { lord } : {}) };
  });
  const plume = stages.plume?.season === season ? stages.plume : null;
  const best = plume && (knightIn(house, plume.id) ?? rivalsOf(game).flatMap((r) => r.riders).find((r) => r.id === plume.id));
  const seated = best && asSeen(game, best), figure = seated ? { look: seated.look, mount: seated.mount } : null;
  const seen = fall && !game.delve.graves?.some((g) => SIDES.some((s) => g.id === fall.match.riders[s].id));
  const night: TableNight = { season, at: 0, houses, nominees: ballot(game), ...(plume ? { plume: { ...plume, ...(figure ? { figure } : {}) } } : {}), ...(seen ? { fall } : {}) };
  return { ...game, longTable: { honours, night } };
}

/** Finishing the week another way (including bots) is always a skip. A bereavement has the morning to itself. */
export const atLongTable = ({ house, longTable: { night } }: Pick<Game, 'house' | 'longTable'>): TableNight | null =>
  night && house.week === 1 && night.season + 1 === house.season && !house.lastWeek?.lines.some((l) => l.what === 'lostBelow') ? night : null;

export const knightOfSeason = ({ longTable }: Pick<Game, 'longTable'>, season: number): Honour | null => longTable.honours.find((h) => h.season === season) ?? null;
export type TableScene = { kind: 'houses' | 'cup' | 'vote' | 'map' } | { kind: 'plume'; winner: NonNullable<TableNight['plume']> }
  | { kind: 'boast'; answer: BoastResult }
  | { kind: 'fall'; fall: FallOfYear } | { kind: 'honour'; winner: Nominee; disappointed?: HouseKnight } | { kind: 'farewell'; knight: HouseKnight };

/** New toasts join here. Retirements go by who actually left, never by who gave notice. */
export function tableScenes(game: Game): TableScene[] {
  const night = atLongTable(game);
  if (!night) return [];
  const { nominees, plume, fall } = night, scenes: TableScene[] = [{ kind: 'houses' }, { kind: 'cup' }];
  const answer = boastResult(game, night.season);
  if (answer) scenes.push({ kind: 'boast', answer });
  if (fall) scenes.push({ kind: 'fall', fall });
  if (plume) scenes.push({ kind: 'plume', winner: plume });
  if (nominees.length) scenes.push({ kind: 'vote' });
  const honour = knightOfSeason(game, night.season), winner = honour && nominees.find((n) => n.knight.id === honour.id);
  if (winner) {
    const disappointed = nominees.find((n) => n !== winner)?.knight;
    scenes.push({ kind: 'honour', winner, ...(disappointed ? { disappointed } : {}) });
  }
  for (const { knight } of nominees) {
    if (game.house.lastWeek?.lines.some((l) => l.what === 'retired' && l.knightId === knight.id)) scenes.push({ kind: 'farewell', knight });
  }
  return [...scenes, { kind: 'map' }];
}

/** Clear only the picture and seating plan. The vote belongs to the house. */
export function leaveTable(game: Game): Game {
  const { night, ...rest } = game.longTable;
  return night ? { ...game, longTable: rest } : game;
}

export function nextToast(game: Game): Game {
  const night = atLongTable(game);
  if (!night) return game;
  const at = night.at + 1;
  return at >= tableScenes(game).length ? leaveTable(game) : { ...game, longTable: { ...game.longTable, night: { ...night, at } } };
}

/** A deliberate vote only. Never choose for the player, even with one candidate. */
export function voteFor(game: Game, id: string): Game {
  const night = atLongTable(game), who = night?.nominees.find((n) => n.knight.id === id);
  if (!night || !who || tableScenes(game)[night.at]?.kind !== 'vote' || knightOfSeason(game, night.season)) return game;
  const honours = [...game.longTable.honours, { id, name: who.knight.name, season: night.season }];
  return nextToast({ ...game, longTable: { ...game.longTable, honours } });
}

const isCount = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 0;
const figure = (v: unknown): boolean => isRecord(v) && isRecord(v.look) && isRecord(v.mount);
const named = (v: unknown): boolean => isRecord(v) && typeof v.id === 'string' && typeof v.name === 'string';
const house = (v: unknown): boolean => typeof v === 'string' && isHouseId(v);
function soundFilm(v: unknown): boolean {
  if (v === undefined) return true;
  if (!isRecord(v) || !isCount(v.week) || !COMPETITION_IDS.some((id) => id === v.field) || typeof v.title !== 'string' || !isRecord(v.match) || !isRecord(v.figures)) return false;
  const { riders, passes, verdict, score } = v.match, { figures } = v;
  if (!isRecord(riders) || !isRecord(score) || !isRecord(verdict) || !Array.isArray(passes) || !passes.length) return false;
  const last = passes[passes.length - 1];
  return isRecord(last) && SIDES.some((s) => last.fallen === s && verdict.winner === other(s)) && SIDES.every((s) => {
    const r = riders[s];
    return figure(figures[s]) && isRecord(r) && named(r) && house(r.house) && isRecord(r.stats) && Number.isFinite(r.stats.speed)
      && isCount(score[s]) && isRecord(last.calls) && isCall(last.calls[s]) && isRecord(last.strikes) && isRecord(last.strikes[s]);
  });
}
function soundNight(n: unknown): boolean {
  return n === undefined || (isRecord(n) && isCount(n.season) && isCount(n.at) && soundFilm(n.fall)
    && Array.isArray(n.houses) && n.houses.length === 8 && n.houses.every((h) => isRecord(h) && house(h.house) && typeof h.name === 'string' && isCount(h.points) && (h.lord === undefined || LORD_IDS.some((id) => h.lord === id)))
    && Array.isArray(n.nominees) && n.nominees.every((p) => isRecord(p) && named(p.knight) && figure(p.knight) && isRecord(p.knight) && isRecord(p.knight.record) && typeof p.reason === 'string')
    && (n.plume === undefined || (isRecord(n.plume) && named(n.plume) && house(n.plume.house) && isCount(n.plume.points) && (n.plume.figure === undefined || figure(n.plume.figure)))));
}

export const longTable: System<Game, 'longTable'> = {
  id: 'longTable',
  fresh: () => ({ honours: [] }),
  check: (v) => isRecord(v) ? firstProblem(
    [Array.isArray(v.honours) && v.honours.every((h) => isRecord(h) && named(h) && isCount(h.season)), 'the roll of honour is torn'],
    [soundFilm(v.fall) && soundFilm(v.pending) && soundNight(v.night), 'the herald has lost their place'],
  ) : 'not a table',
  steps: [{ id: 'longTable', when: 'season', run: (game, at) => at.lastOfSeason ? layTable(game) : leaveTable(game) }],
  screens: [{ id: 'longTable', label: W.title, load: () => import('../ui/screens/longTable') }],
};
