// Compare calls using only the displayed chances and pace. BOW_SURVEY=5000 npx vite-node tests/knights/fairArcheryBots.ts
import { chance, gap, play, start, type Mark } from '../../src/labs/knights/fair/archery/rules';
import { SHOOT } from '../../src/labs/knights/fair/archery/tuning';

export const plans = {
  read(m: Mark) {
    const worth = (n: number) => chance(m, n) * SHOOT.hit + 100 * n;
    return [...SHOOT.pace].sort((a, b) => worth(b) - worth(a))[0];
  },
  hold: () => 0, canter: () => 1, gallop: () => 2,
};

export function survey(n: number, choose: (m: Mark) => number) {
  let wins = 0, draws = 0;
  for (let seed = 1; seed <= n; seed++) {
    let s = start(seed);
    for (const m of s.course) s = play(s, choose(m));
    if (gap(s) > 0) wins++;
    if (gap(s) === 0) draws++;
  }
  return { wins: 100 * wins / n, draws: 100 * draws / n };
}

const n = Number(process.env.BOW_SURVEY);
if (n) for (const [name, choose] of Object.entries(plans)) console.log(name, survey(n, choose));
