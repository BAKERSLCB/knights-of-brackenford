// src/knights/estate/estate.ts — the sums behind the Land page. Pure: what a harvest comes to, what a winter eats, and what grain costs.
import { timeOfYear, weekFor, weeksIn, type Date } from '../house/time';
import type { MoodWord } from '../families';
import { DUES, HARVEST, WINTER, WORK } from './tuning';
import type { DuesId, Harvest, WeatherId } from './types';

/** A family, as far as a harvest is concerned. */
export interface Hands { mood: MoodWord; /** Grown pairs of hands. */ grown: number; /** Whether they farm good soil of their own. */ soil: boolean; /** Sacks on top, for whoever is better at it. */ extra?: number; /** What the bees do for them. */ bees?: number }

export const weatherOf = (roll: number): WeatherId => (roll < HARVEST.odds.wet ? 'wet' : roll >= 1 - HARVEST.odds.golden ? 'golden' : 'usual');
export function harvestOf(families: readonly Hands[], townFields: number, weather: WeatherId = 'usual'): Harvest {
  const by = (of: (f: Hands) => number): number => Math.round(families.reduce((n, f) => n + of(f) * WORK[f.mood].harvest * (f.bees ?? 1), 0));
  const plots = by((f) => (f.soil ? HARVEST.plot + (f.extra ?? 0) : 0)), hands = by((f) => f.grown * HARVEST.hand), town = townFields * HARVEST.town;
  return { plots, hands, town, weather, sacks: Math.round((plots + hands + town) * HARVEST.weather[weather]) };
}

export const isWinter = (d: Date): boolean => WINTER.weeks.includes(timeOfYear(d));
/** How much winter is still to be eaten through this season, this week included, in weeks of a short season. A longer winter is no hungrier: everybody eats a little less each week. */
export function winterLeft(d: Date): number {
  const last = weeksIn(d), first = weekFor(d, WINTER.weeks[0]!);
  return (WINTER.weeks.length * Math.max(0, last + 1 - Math.max(first, d.week))) / (last + 1 - first);
}
export const eatenBy = (mouths: number, weeks: number): number => Math.round(mouths * weeks * WINTER.mouth);
/** What everybody eats this week. */
export const eatenIn = (mouths: number, d: Date): number => eatenBy(mouths, winterLeft(d)) - eatenBy(mouths, winterLeft({ ...d, week: d.week + 1 }));
export const grainPrice = (d: Date): number => { const { early, late, snow } = WINTER.price; return d.week < weekFor(d, HARVEST.week) ? early : d.week <= weekFor(d, WINTER.weeks[0]!) ? late : snow; };

/** The weeks of dues still felt, a week later. Fair ones let everybody forget. */
export function feltAfter(felt: number, dues: DuesId): number {
  const { heavy, light } = DUES.remembers;
  if (dues === 'heavy') return Math.max(-heavy, Math.min(0, felt) - 1);
  if (dues === 'light') return Math.min(light, felt + 1);
  return felt - Math.sign(felt);
}
