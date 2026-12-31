// The clerk's table at the two ends of a stage. Read it in the same order as the Calendar,
// including the clerk's last word on a tie. No replay of the events or of the week.
import type { HouseId } from '../../art/knights';
import { banked, tableOf, type StageResult, type TableRow } from '../stages';

export interface Placing {
  now: TableRow;
  /** No previous place on the first table of a season. */
  was: TableRow | null;
}
export interface TableNews {
  us: Placing;
  them: Placing;
  crossed: boolean;
  /** Why one of two equal totals comes first. */
  tie: 'wins' | 'clerk' | null;
  missed: number;
  events: number;
}

/** Prefer the house that passed us and went highest, then a house we overtook.
 * If we held our place on level points, let the other side of that tie speak. */
export function tableNews(houses: readonly HouseId[], results: readonly StageResult[], week: number): TableNews | null {
  const stage = results[results.length - 1];
  if (!stage?.host || stage.week !== week || houses.length < 2
    || results.some((s) => !s.done || !s.events.length || s.events.some((e) => !Object.keys(e.points).length))) return null;
  // The Calendar leaves every place blank until there is a point on the board.
  const current = tableOf(houses, results), previous = results.length > 1 ? tableOf(houses, results.slice(0, -1)) : [];
  if (!current[0]?.points) return null;
  const rows = current.map((now) => ({ now, was: previous[0]?.points ? previous.find((p) => p.house === now.house)! : null }));
  const us = rows.find((r) => r.now.house === houses[0])!, others = rows.filter((r) => r !== us);
  const crossed = (r: Placing): boolean => !!us.was && !!r.was && (r.now.place < us.now.place) !== (r.was.place < us.was.place);
  const level = others.find((r) => r.now.points === us.now.points);
  const them = (us.was?.place === us.now.place && level) || others.find(crossed) || level
    || rows[us.now.place - 2] || others[0]!;
  const wins = banked([us.now.house, them.now.house], results);
  const tie = them.now.points !== us.now.points ? null : wins[0]!.won === wins[1]!.won ? 'clerk' : 'wins';
  const missed = stage.events.filter((e) => e.points[us.now.house] === undefined).length;
  return { us, them, crossed: crossed(them), tie, missed, events: stage.events.length };
}
