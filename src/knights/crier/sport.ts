// src/knights/crier/sport.ts — one small corner of the paper, when there is a finished stage to talk about.
// Only the public result, the people who rode and the chalk on the wall come through this door.
import type { HouseId } from '../../art/knights/palette';
import { banked, tableOf, type Forecast, type StageResult } from '../stages';
import { CRIER } from './tuning';
import type { Column, Edition, Sitter } from './types';
import { SPORT as W } from './words';

export interface SportsDesk {
  season: number;
  week: number;
  /** Our house first, as on the clerk's official table. */
  houses: readonly { house: HouseId; name: string }[];
  results: readonly StageResult[];
  forecast: Forecast | null;
  /** Two named riders who actually rode the final, winner first. */
  final?: readonly [Sitter, Sitter];
  /** A named rival who faced one of ours. They get the last word. */
  meeting?: { rival: Sitter; ours: string; won: boolean; fall: 'early' | 'late' | null };
  /** People in the public register of moves this week. No speculating about them. */
  moved: readonly string[];
}

const { form: span } = CRIER.sport;

/** Count wins, not points. A tie stays a tie, including in the place a house has climbed from. */
function form(ids: HouseId[], results: StageResult[]) {
  const rows = banked(ids, results.slice(-span));
  return rows.map(({ house, won }) => ({ house, won, place: 1 + rows.filter((r) => r.won > won).length, tied: rows.some((r) => r.house !== house && r.won === won) }));
}

/** One of each kind at most in the usual run of back issues. The rarer chances get first refusal. */
export function sporting(desk: SportsDesk, back: readonly Edition[]): Column | null {
  const { season, week, houses, forecast, meeting, final, moved } = desk;
  const results = desk.results.filter((r) => r.done && r.week <= week), today = results[results.length - 1];
  if (!today?.events.length || today.week !== week || (season === 1 && week < CRIER.sport.from)) return null;
  const ids = houses.map((h) => h.house), ours = ids[0]!, table = tableOf(ids, results);
  const name = (id: HouseId): string => houses.find((h) => h.house === id)!.name;
  const called = (k: Sitter): string => `${k.name} of ${name(k.house)}`;
  const official = (id: HouseId): number => table.find((r) => r.house === id)!.place;
  const used = new Set(back.slice(-CRIER.memory).map((e) => e.sport?.kind));
  if (forecast?.season === season && results.length === 1 && !used.has('forecast')) {
    return { kind: 'forecast', ...W.forecast(name(ours), forecast.line, official(ours), forecast.place), faces: [] };
  }
  if (meeting && !used.has('barb')) {
    const { rival, won, fall } = meeting;
    return { kind: 'barb', ...W.barb(called(rival), meeting.ours, won, fall), faces: [rival] };
  }
  if (final && !used.has('rumour') && final.every((k) => k.house !== ours && !moved.includes(k.id))) {
    const [winner, beaten] = final;
    return { kind: 'rumour', ...W.rumour(name(beaten.house), winner.name, name(winner.house), beaten.name), faces: [winner] };
  }
  if (results.length > span && !used.has('form')) {
    const before = form(ids, results.slice(0, -1));
    const up = form(ids, results).map((now, i) => ({ now, was: before[i]! }))
      .filter(({ now, was }) => now.place < was.place && now.won > was.won)
      .sort((a, b) => (b.was.place - b.now.place) - (a.was.place - a.now.place))[0];
    if (up) {
      const { was, now } = up;
      return { kind: 'form', ...W.form(name(now.house), was.place, was.tied, now.place, now.tied, now.won, span, official(now.house)), faces: [] };
    }
  }
  if (final && !used.has('team')) {
    return { kind: 'team', ...W.team(called(final[0]), called(final[1])), faces: final };
  }
  return null;
}
