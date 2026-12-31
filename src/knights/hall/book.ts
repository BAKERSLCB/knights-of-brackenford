// A book of service to this house. The wall is just six hooks pointing into that book.
// No list of every pass, every opponent or every face a knight has worn.
import type { Figure, HouseId } from '../../art/knights';
import type { JoustRecord } from '../house';
import type { Entrant } from '../tourney';
import { HOOKS } from './tuning';

export interface SeasonRow extends JoustRecord {
  season: number;
  /** A start and a first are for the whole event, even when it took three jousts to win it. */
  starts: number;
  firsts: number;
  /** The knight came off. 'unhorsings' counts the people they knocked off. */
  falls: number;
  plume?: true;
  grand?: true;
  champions?: true;
  /** One public deed from the year. */
  tale?: string;
}

export type Parted = 'retired' | 'sold' | 'left' | 'lost';
export interface Likeness {
  name: string;
  title: string;
  byname?: string;
  colours: HouseId;
  /** An old grave may have only a name and a stone. */
  figure?: Figure;
  /** The lifetime jousting tally predates this book. Older graves have none. */
  record?: JoustRecord;
}
export interface Entry {
  years: readonly SeasonRow[];
  /** Only the latest three known opponents are needed to offer a farewell. */
  rivals?: readonly string[];
  departed?: Likeness & { turn: number; how: Parted; line?: string };
}
export interface HallState {
  /** The first turn with full records. Earlier totals may survive without their season breakdown. */
  since: number;
  book: Readonly<Record<string, Entry>>;
  wall: readonly string[];
  /** Just for the morning of a retirement. No simulation, calls or result goes in the save. */
  rides?: Readonly<Record<string, Pick<Entrant, 'order' | 'stats' | 'move'>>>;
}

export const emptyYear = (season: number): SeasonRow => ({ season, starts: 0, firsts: 0, ridden: 0, won: 0, unhorsings: 0, falls: 0 });

/** Joining again in the same year continues that row. Never fill in years spent riding elsewhere. */
export function inService(before: Entry | undefined, season: number, change?: (r: SeasonRow) => SeasonRow): Entry {
  const { years = [], rivals } = before ?? {}, last = years[years.length - 1], same = last?.season === season;
  if (same && before && !before.departed && !change) return before;
  const row = same ? last : emptyYear(season);
  return { ...(rivals && { rivals }), years: [...(same ? years.slice(0, -1) : years), change ? change(row) : row] };
}

/** The recorded totals for this part of the book. The missing seasons of an older save stay missing. */
export function total(years: readonly SeasonRow[]): SeasonRow {
  return years.reduce<SeasonRow>((t, y) => ({
    season: 0, starts: t.starts + y.starts, firsts: t.firsts + y.firsts, ridden: t.ridden + y.ridden,
    won: t.won + y.won, unhorsings: t.unhorsings + y.unhorsings, falls: t.falls + y.falls,
  }), emptyYear(0));
}

/** A mistaken second tap cannot move a second portrait. Once full, name who is coming down. */
export function hang(wall: readonly string[], id: string, replace?: string): readonly string[] {
  if (wall.includes(id)) return wall;
  if (replace !== undefined) return wall.includes(replace) ? wall.map((was) => was === replace ? id : was) : wall;
  return wall.length < HOOKS ? [...wall, id] : wall;
}
