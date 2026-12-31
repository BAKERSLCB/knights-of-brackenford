// How often would simply adding one hand the player a draw that no change of plan can turn?
// FAIR_DRAWS=100 npx vite-node tests/knights/fairDraws.ts
import { SEARCH_LIMIT } from '../../src/labs/knights/fair/draw';
import { trials } from '../../src/labs/knights/fair/events';

const n = Number(process.env.FAIR_DRAWS);
if (n) console.table(trials.map((trial) => {
  let fixed = 0, longestSkip = 0, fallbacks = 0;
  for (let seed = 1; seed <= n; seed++) {
    const chosen = trial.fresh(seed - 1);
    if (chosen === seed) continue;
    fixed++;
    if (chosen < seed || chosen >= seed + SEARCH_LIMIT) fallbacks++;
    else longestSkip = Math.max(longestSkip, chosen - seed);
    if (trial.fresh(chosen - 1) !== chosen) throw new Error(trial.id + ' cannot turn draw ' + chosen);
  }
  return { event: trial.id, sampled: n, fixed, longestSkip, fallbacks };
}));
