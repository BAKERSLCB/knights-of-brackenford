// src/knights/game/depths.ts — Barrow Hill's own table. Keep this season and the last, and the first
// house home from the deepest floor on file. The shovel belongs to last winter's winners until winter.
import { isHouseId, type HouseId } from '../../art/knights/palette';
import { DELVE_TUNING as T, expedition, hardFor, levelOf, SHOVEL, type Trip } from '../delve';
import { dayOf, note, turnOf, weeksIn, YEAR } from '../house';
import { footNow, kitsNow } from '../houses';
import { asFitted } from '../people';
import { branch, chance } from '../people/roll';
import { onTheirLegs, type RivalHouse } from '../tourney';
import { rivalsOf } from './houses';
import { legsIn } from './legs';
import { isRecord } from './system';
import type { Game } from './systems';

export interface DepthMark {
  house: HouseId;
  week: number;
  /** The last floor reached. Only 'home' counts. */
  floor: number;
  out: 'home' | 'carried' | 'back' | 'left';
}
export interface DepthYear { season: number; from: number; trips: readonly DepthMark[] }
export interface Depths {
  now: DepthYear;
  winter?: DepthYear;
  best?: { season: number; house: HouseId; floor: number };
}
type Known = Pick<Game, 'house' | 'delve'>;
export const depthsOpen = ({ house }: Pick<Game, 'house'>): boolean => house.season >= T.shovel.spring;
/** An older save starts where it is. Never turn a personal best or somebody's rescue into a score. */
export const depthsOf = ({ house, delve }: Known): Depths => delve.depths?.now.season === house.season
  ? delve.depths : { now: { season: house.season, from: house.week, trips: [] } };

export const depthScore = (trip?: DepthMark): number => trip?.out === 'home' ? trip.floor : 0;
/** No tiebreak. A blank year puts the shovel back in the shed. */
export function deepestOf(year?: DepthYear): DepthMark[] {
  const trips = year?.trips ?? [], best = Math.max(0, ...trips.map(depthScore));
  return best ? trips.filter((t) => depthScore(t) === best) : [];
}
/** Also asked on each frame in the village. */
export function holdsShovel({ house, delve }: Known): boolean {
  const winter = delve.depths?.winter;
  if (!winter || winter.season !== house.season - 1) return false;
  const { trips } = winter;
  const ours = depthScore(trips.find((t) => t.house === house.colours));
  return ours > 0 && !trips.some((t) => depthScore(t) > ours);
}

/** Write at settlement, never on the way down. A rescue neither replaces a mark nor earns one. */
function write(depths: Depths, house: HouseId, week: number, t: Trip): Depths {
  const { now, best } = depths;
  if (t.at !== 'over' || !t.out || t.fetch || now.trips.some((r) => r.house === house)) return depths;
  if (t.out === 'home' && !t.left && (t.party.length !== T.party || t.log.length !== t.floor || t.log.some((l) => l.end !== 'beaten'))) return depths;
  const mark: DepthMark = { house, week, floor: t.floor, out: t.left ? 'left' : t.out };
  const record = depthScore(mark) > (best?.floor ?? 0);
  return { ...depths, now: { ...now, trips: [...now.trips, mark] }, ...(record ? { best: { season: now.season, house, floor: mark.floor } } : {}) };
}

export function homeDepth(game: Game, t: Trip): Game {
  if (!depthsOpen(game)) return game;
  const old = depthsOf(game), depths = write(old, game.house.colours, game.house.week, t);
  if (depths === old) return game;
  const house = depths.best === old.best ? game.house : note(game.house, { what: 'delve', text: SHOVEL.chalk(game.house.name, t.floor) });
  return { ...game, house, delve: { ...game.delve, depths } };
}

function freeWeeks({ house, competitions }: Game): number[] {
  const taken = new Set(competitions.calendar.map((o) => o.week));
  return Array.from({ length: weeksIn(house) }, (_, i) => i + 1).filter((w) => !taken.has(w));
}

/** Each rival has its own date and hole. Read today's riders, tired legs, armour and weapons, without
 *  spending anything, marking gear as worn or making anybody miss a day of sport. */
export function theirDepth(game: Game, { house, riders, style }: RivalHouse, weeks = freeWeeks(game)): Trip | null {
  const { seed, season } = game.house, tag = `shovel ${season} ${house}`, date = branch(seed, tag);
  if (riders.length < T.party || chance(date, T.shovel.skip)) return null;
  if (!weeks.length || game.house.week !== date.pick(weeks)) return null;
  const chosen = riders.map((r) => onTheirLegs({ ...r, legs: legsIn(game, r.id), stats: asFitted('delve', r.stats, r.look) }))
    .sort((a, b) => levelOf([b]) - levelOf([a])).slice(0, T.party);
  const hole = branch(seed, `${tag} hole`).int(1, 2_000_000_000), gear = game.houses.books[house]!.gear;
  const kits = kitsNow(gear, riders, turnOf(game.house)), taken: string[] = [];
  const party = chosen.map(({ id, name, stats }) => {
    const kit = footNow(gear.armoury, style, kits[id], id, { ...dayOf(game.house), seed: hole }, taken);
    if (kit.weapon.id) taken.push(kit.weapon.id);
    return { id, name, stats, house, ...kit };
  });
  return expedition(hole, party, hardFor(levelOf(riders)));
}

/** After any unattended trip has come home. Award once, at the change of season, in the same save
 *  that opens next year's blank page. The shovel itself and a line in the books are the whole prize. */
export function depthWeek(game: Game): Game {
  const { house, delve } = game, { season, week } = house;
  if (!depthsOpen(game) || (delve.depths?.now.season ?? 0) > season) return game;
  const weeks = freeWeeks(game);
  let depths = depthsOf(game);
  if (weeks.includes(week)) {
    for (const rival of rivalsOf(game)) {
      if (depths.now.trips.some((t) => t.house === rival.house)) continue;
      const trip = theirDepth(game, rival, weeks);
      if (trip) depths = write(depths, rival.house, week, trip);
    }
  }
  if (week < weeksIn(house)) return depths === delve.depths ? game : { ...game, delve: { ...delve, depths } };
  const winter = depths.now, winners = deepestOf(winter), ours = winners.find((w) => w.house === house.colours);
  depths = { ...depths, winter, now: { season: season + 1, from: 1, trips: [] } };
  return { ...game, delve: { ...delve, depths }, house: ours ? note(house, { what: 'delve', text: SHOVEL.won(ours.floor, winners.length > 1) }) : house };
}

const between = (n: unknown, min: number, max: number): n is number => Number.isSafeInteger(n) && (n as number) >= min && (n as number) <= max;
function year(v: unknown): v is DepthYear {
  if (!isRecord(v) || !between(v.season, T.shovel.spring, Number.MAX_SAFE_INTEGER) || !Array.isArray(v.trips)) return false;
  const { from, trips } = v;
  return between(from, 1, YEAR.weeks) && trips.length <= 8 && trips.every((t) => isRecord(t) && isHouseId(t.house)
    && between(t.week, from, YEAR.weeks) && between(t.floor, 1, T.floors)
    && (t.out === 'home' || t.out === 'carried' || t.out === 'back' || (t.out === 'left' && t.floor > T.black)))
    && new Set(trips.map((t) => t.house)).size === trips.length;
}
export function validDepths(v: unknown): boolean {
  if (v === undefined) return true;
  if (!isRecord(v) || !year(v.now)) return false;
  const { now, winter, best } = v;
  if (winter !== undefined && (!year(winter) || winter.season !== now.season - 1)) return false;
  const previous = depthScore(deepestOf(winter)[0]), high = Math.max(depthScore(deepestOf(now)[0]), previous);
  if (!best) return best === undefined && !high;
  if (!isRecord(best) || !isHouseId(best.house) || !between(best.season, T.shovel.spring, now.season) || !between(best.floor, Math.max(1, high), T.floors)) return false;
  if (!winter && best.season !== now.season) return false;
  const page = best.season === now.season ? now : best.season === winter?.season ? winter : null;
  if (page === now && best.floor <= previous) return false;
  return !page || page.trips.find((t) => depthScore(t) === best.floor)?.house === best.house;
}
