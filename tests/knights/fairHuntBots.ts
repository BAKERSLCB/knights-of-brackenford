// Compare what the player can see before each call, never the hidden shortcut roll.
import { fork, play, start, turn, type Hunt } from '../../src/labs/knights/fair/hunt/rules';

export const approaches = ['safe', 'shortcuts', 'always net', 'read tracks', 'grab'] as const;
export type Plan = (typeof approaches)[number];
export function chase(seed: number, plan: Plan): Hunt {
  let s = start(seed);
  for (let i = 0; i < 3; i++) {
    const net = plan === 'always net' && !i || plan === 'read tracks' && i === 1 && turn(s).tell === 'charge';
    const cut = plan === 'shortcuts' || (plan === 'read tracks' && i > 0 && fork(s).chance === 75);
    s = play(s, net ? 2 : cut ? 1 : 0);
  }
  const { tell, outOfReach } = turn(s);
  return play(s, plan === 'grab' ? 0 : outOfReach ? 3 : tell === 'bolt' ? 0 : tell === 'charge' && s.net ? 2 : 1);
}
export function huntSurvey(n: number) {
  return approaches.map((plan) => {
    const tally = { plan, pip: 0, torra: 0, boar: 0 };
    for (let seed = 1; seed <= n; seed++) tally[chase(seed, plan).finish!.winner]++;
    return tally;
  });
}
if (Number(process.env.FAIR_DRAWS)) console.table(huntSurvey(Number(process.env.FAIR_DRAWS)));
