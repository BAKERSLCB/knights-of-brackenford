// What each tilt is worth to the host: the same knight at the same stage with the same dice, all fair and tilted.
// Used by tilts.test.ts; for the table, about a minute: TILT_DAYS=300 npx vite-node tests/knights/tiltBots.ts
import { chances, newGame, type Game } from '../../src/knights/game';
import { hostedTerms, type Plan } from '../../src/knights/hosting';
import { rating, stageOffers, TILT_IDS, type GroundId, type TiltId } from '../../src/knights/tourney';

const PLAN: Plan = { event: 'lists', events: ['popinjay', 'melee'], purse: 'proper', gate: 'fair', extra: 'none' };
/** How often your best jouster wins the joust at your own stage, in a hundred, over this many days with this many goes at each. `better` is added to every stat. */
export function winsWith(tilts: readonly TiltId[], days: number, { tries = 20, better = 8, ground = 'firm', from = 0 }: { tries?: number; better?: number; ground?: GroundId; from?: number } = {}): number {
  let sum = 0;
  for (let seed = from + 1; seed <= from + days; seed++) {
    const base = newGame({ seed, name: 'Bot', colours: 'lastlight-teal' }), knights = base.house.knights.map((k) => ({ ...k, stats: Object.fromEntries(Object.entries(k.stats).map(([s, n]) => [s, Math.min(99, n + better)])) as typeof k.stats }));
    const game: Game = { ...base, house: { ...base.house, season: 2, week: 6, knights } }, joust = stageOffers(seed, 2, 6, base.house.colours, ['lists'], -1, { ground })[0]!;
    const best = [...knights].sort((a, b) => rating(b) - rating(a))[0]!;
    sum += chances(game, { ...joust, hosted: { ...hostedTerms(PLAN, 'Bot'), ...(tilts.length ? { tilts } : {}) } }, [best.id], tries)!.win;
  }
  return (100 * sum) / days;
}

const days = Number(process.env['TILT_DAYS'] ?? 0), from = Number(process.env['TILT_FROM'] ?? 0);
if (days) for (const better of [0, 8, 16]) {
  const fair = winsWith([], days, { better, from });
  console.log(`+${better}`, 'all fair', fair.toFixed(1), ...(process.env['TILT_ONLY'] ? [[process.env['TILT_ONLY'] as TiltId]] : [...TILT_IDS.map((t) => [t]), [...TILT_IDS]]).map((t) => `${t.join('+')} +${(winsWith(t, days, { better, from }) - fair).toFixed(1)}`));
}
