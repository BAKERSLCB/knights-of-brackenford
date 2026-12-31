// Compare plans without looking at any hidden roll. RACE_SURVEY=5000 npx vite-node tests/knights/fairRaceBots.ts
import { place, play, start, tactics, type Race } from '../../src/labs/knights/fair/race/rules';
import { FORM, MOUNTS } from '../../src/labs/knights/fair/race/tuning';

export const plans = {
  read: (s: Race) => {
    const r = s.riders[0], leg = s.course[s.leg];
    if (leg.kind === 'sprint') return r.breath >= 2 || place(s) > 1 ? 1 : 0;
    const [,, fast] = tactics(r, leg), left = s.course.length - s.leg - 1;
    if (r.breath >= 2 && fast.chance >= 80 && r.breath >= 4 - left) return 2;
    return r.breath === FORM[r.mount].breath || r.breath > left + 1 || r.breath >= 3 && left === 2 ? 1 : 0;
  },
  push: (s: Race) => s.leg === s.course.length - 1 ? 1 : 2,
  canter: (s: Race) => s.leg === s.course.length - 1 ? 0 : 1,
  save: (s: Race) => s.leg === s.course.length - 1 ? 1 : 0,
};

export function ride(seed: number, mount: number, plan: (s: Race) => number): Race {
  let state = play(start(seed), mount);
  for (let i = 0; i < state.course.length; i++) state = play(state, plan(state));
  return state;
}

export function share(n: number, mount: number, plan: (s: Race) => number): number {
  let first = 0;
  for (let seed = 1; seed <= n; seed++) if (place(ride(seed, mount, plan)) === 1) first++;
  return first / n;
}

const n = Number(process.env.RACE_SURVEY);
if (n) {
  for (const [name, plan] of Object.entries(plans)) {
    console.log(name, MOUNTS.map((mount, i) => mount + ' ' + (100 * share(n, i, plan)).toFixed(1)).join(' · '));
  }
}
