// These capacities and prices belong to the wheelwright's samples only. No house buys one.
import type { Coach } from '../../../art/knights/road/carriage';
import { priceOf } from '../../../knights/armoury';
import { kitFor, newGame, nextWeek, stageNow, tourOf, type Game } from '../../../knights/game';
import { packFor, spaceFor, STAGES } from '../../../knights/stages';
import { CARGO_IDS, type CargoId, type Stop } from '../../../knights/tourney';

export const ROW = ['borrowed', 'household', 'tournament', 'noble', 'royal'] as const;
export const SAMPLES = {
  borrowed: { name: 'Borrowed cart', short: 'Cart', capacity: 4, value: 0 },
  household: { name: 'Household wagon', short: 'House', capacity: STAGES.wagon, value: 0 },
  tournament: { name: 'Tournament wagon', short: 'Tourney', capacity: 10, value: 110 },
  noble: { name: 'Noble carriage', short: 'Noble', capacity: 12, value: 210 },
  royal: { name: 'Royal entourage', short: 'Royal', capacity: 16, value: 280 },
} as const satisfies Record<Coach, { name: string; short: string; capacity: number; value: number }>;

export const RACER = priceOf('cart', 'racer');
export const inventory = spaceFor(CARGO_IDS);
export type Day = 'bows' | 'race';
export interface SampleDays { game: Game; stops: Record<Day, Stop> }

/** Real announced programmes for the two loads. The comparison assumes all nine items are available. */
export function sampleDays(): SampleDays {
  let game = newGame({ seed: 19, name: 'Briarwood', colours: 'lastlight-teal' });
  for (let i = 0; i < 5; i++) game = nextWeek(game);
  // Keep the picture clear, even when this is the first visit to the stage page.
  game = { ...game, steward: { said: ['stage'] } };
  let later = game;
  while (later.house.season === 1) later = nextWeek(later);
  const race = tourOf(later).find((s) => announced(s).has('chariot'))!;
  return { game, stops: { bows: stageNow(game)!, race } };
}

export const announced = (stop: Stop): Set<CargoId> =>
  new Set(stop.events.flatMap((o) => o.stage?.secret ? [] : kitFor(o) ?? []));

/** The live suggestion first. With more room, take the rest of the usual supplies, supper, then spare equipment. */
export function loadFor(stop: Stop, style: Coach, keep: readonly CargoId[] = []): CargoId[] {
  const result: CargoId[] = [], ordinary = packFor(announced(stop));
  for (const id of new Set<CargoId>([...keep, ...ordinary, ...STAGES.next, 'feast', ...CARGO_IDS])) {
    if (spaceFor([...result, id]) <= SAMPLES[style].capacity) result.push(id);
  }
  return result;
}

/** A larger sample inherits the nearest smaller edit. Never silently unload its armour to fit supper. */
export function sampleLoad(stop: Stop, style: Coach, edits: ReadonlyMap<Coach, readonly CargoId[]>): readonly CargoId[] {
  const exact = edits.get(style);
  if (exact) return exact;
  for (let i = ROW.indexOf(style) - 1; i >= 0; i--) {
    const base = edits.get(ROW[i]!);
    if (base) return loadFor(stop, style, base);
  }
  return loadFor(stop, style);
}

export interface Purse { own: Exclude<Coach, 'borrowed'>; crowns: number; reserve: boolean }
export const start = (game: Game): Purse => ({ own: 'household', crowns: game.house.crowns, reserve: false });

/** A trade-in credits what was already paid. An older sample can be tried but never bought back. */
export function quote(purse: Purse, sample: Coach) {
  if (SAMPLES[sample].capacity <= SAMPLES[purse.own].capacity) return null;
  const price = SAMPLES[sample].value - SAMPLES[purse.own].value, left = purse.crowns - price;
  return { price, left, short: Math.max(0, (purse.reserve ? RACER : 0) - left) };
}

export function buy(purse: Purse, sample: Coach): Purse {
  const offer = quote(purse, sample);
  if (!offer || offer.short || sample === 'borrowed') return purse;
  return { ...purse, own: sample, crowns: offer.left };
}
