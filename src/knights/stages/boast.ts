// src/knights/stages/boast.ts — the two on the wall predict one finish. The clerk settles it by the order already on the page.
import type { HouseId } from '../../art/knights/palette';
import type { SeasonResult } from './stages';
import { BOAST as T } from './tuning';

export interface Forecast { season: number; place: number; line: string }
export interface Prediction { place: number; /** The next house to beat. */ rival: HouseId }
type BoastTarget = { kind: 'safe' | 'bold'; place: number } | { kind: 'rival'; house: HouseId; name: string };
export type Pledge = BoastTarget & { renown: number };
export interface BoastResult {
  season: number;
  pledge: Pledge;
  kept: boolean;
  place: number;
  points: number;
  rival?: { name: string; place: number; points: number };
}

/** Wat likes last year's table. Geoffrey goes by the best few knights at each house this spring.
 * Wat gets the chalk twice for every go Geoffrey gets. The table also breaks their ties. */
export function prediction(field: readonly { house: HouseId; ratings: readonly number[] }[], mine: HouseId, last?: SeasonResult): Prediction {
  const strength = (ratings: readonly number[]): number => [...ratings].sort((a, b) => b - a).slice(0, T.riders).reduce((a, b) => a + b, 0);
  const rated = field.map(({ house, ratings }) => ({ house, score: strength(ratings) })).sort((a, b) => b.score - a.score);
  const order = rated.map(({ house }, rank) => {
    const old = last?.table.findIndex((r) => r.house === house) ?? -1;
    return { house, old, guess: old < 0 ? rank * (T.form + 1) : rank + old * T.form };
  }).sort((a, b) => a.guess - b.guess || a.old - b.old);
  const i = order.findIndex((h) => h.house === mine);
  return { place: i + 1, rival: order[i > 0 ? i - 1 : 1]!.house };
}

export function targets(place: number, rival: { house: HouseId; name: string }): Pledge[] {
  return [
    { kind: 'safe', place: Math.min(T.safe.last, place + T.safe.back), renown: T.safe.renown },
    { kind: 'bold', place: Math.min(T.bold.last, Math.max(1, place - T.bold.ahead)), renown: T.bold.renown },
    { kind: 'rival', ...rival, renown: T.rival.renown },
  ];
}

/** Points can tie. The clerk has already counted event wins, then given you the last tie. */
export function judge(result: SeasonResult, mine: HouseId, pledge: Pledge, named: (house: HouseId) => string): BoastResult | null {
  const { season, table } = result, place = table.findIndex((r) => r.house === mine) + 1;
  if (!place) return null;
  const points = table[place - 1]!.points;
  if (pledge.kind !== 'rival') return { season, pledge, place, points, kept: place <= pledge.place };
  const them = table.findIndex((r) => r.house === pledge.house) + 1;
  if (!them) return null;
  const rival = { place: them, points: table[them - 1]!.points, name: named(pledge.house) };
  return { season, pledge, place, points, rival, kept: place < them };
}
