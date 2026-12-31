// src/knights/people/fittings.ts — the permanent change, and what to count only on the day.
import type { Look } from '../../art/knights/roster';
import type { Effect } from '../../match/joust';
import type { SportId } from '../tourney/sports';
import type { Stats } from './recruit';
import { FITTING as T, STAT_LIMITS } from './tuning';

const within = (n: number, low = 1): number => Math.max(low, Math.min(STAT_LIMITS[1], n));
/** Once, on both stats and ceilings. */
export const fittedStats = (s: Stats): Stats => ({ ...s, defense: within(s.defense + T.defense, STAT_LIMITS[0]), piety: within(s.piety + T.piety, STAT_LIMITS[0]) });

/** Before tired legs, and only for this event. Calendar rows without a sport are jousts. */
export function asFitted(sport: SportId | 'delve' | undefined, stats: Stats, { fitted }: Pick<Look, 'fitted'>): Stats {
  if (fitted === 'hook') return { ...stats, archery: within(stats.archery + T.hook.archery),
    ...((sport ?? 'joust') === 'joust' && { speed: within(stats.speed + T.hook.speed) }) };
  if (fitted === 'ladle') return { ...stats, strength: within(stats.strength + T.ladle.strength) };
  if (fitted === 'iron' && (sport === 'foot' || sport === 'pairs' || sport === 'melee' || sport === 'castle' || sport === 'beasts' || sport === 'delve')) {
    return { ...stats, strength: within(stats.strength + T.iron.strength), speed: within(stats.speed + T.iron.speed) };
  }
  return stats;
}

export const HOOK: Effect = { id: 'fitting-hook', name: 'The hook', uses: 1, line: '{name} is still on. The hook is through the saddle.', rules: [{ kind: 'turn', lance: 'rival', from: 'unhorse', to: 'crack' }] };
