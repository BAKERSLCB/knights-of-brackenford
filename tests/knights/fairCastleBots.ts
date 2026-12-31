import { gain, play, raid, start, type Castle } from '../../src/labs/knights/fair/castle/rules';
import { CASTLE as T } from '../../src/labs/knights/fair/castle/tuning';

export const orders = ['adapt', 'rush', 'ram', 'ladder', 'early guard'] as const;
export function choose(s: Castle, order: typeof orders[number]): number {
  if (order === 'ram') return 0;
  if (order === 'ladder') return 1;
  if (order === 'early guard' && s.recalls > 0) return 2;
  const a = gain(s, 'ram'), b = gain(s, 'ladder');
  if (order === 'adapt' && s.recalls) {
    const push = raid(s).push, best = Math.max(a, b);
    if ((s.us + best < T.flag || s.them + push >= s.us + best) && (s.them + push >= T.flag || push > best)) return 2;
  }
  return a >= b ? 0 : 1;
}
export function assault(seed: number, captain: number, order: typeof orders[number]) {
  let s = play(start(seed), captain);
  const calls = [captain];
  while (!s.end) {
    const call = choose(s, order);
    s = play(s, call); calls.push(call);
  }
  return { ...s.end, calls, us: s.us, them: s.them };
}
export function castleSurvey(n: number) {
  return orders.flatMap((order) => [0, 1, 2].map((captain) => {
    const stats = { order, captain, us: 0, them: 0, level: 0, both: 0, neither: 0 };
    for (let seed = 1; seed <= n; seed++) {
      const { won, took } = assault(seed, captain, order);
      stats[won]++;
      if (took === 'both' || took === 'neither') stats[took]++;
    }
    return stats;
  }));
}
if (Number(process.env.FAIR_DRAWS)) {
  console.table(castleSurvey(Number(process.env.FAIR_DRAWS)));
  console.log(orders.map((order) => assault(11, 0, order)));
}
