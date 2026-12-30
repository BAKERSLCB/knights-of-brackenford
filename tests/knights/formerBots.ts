// Riding against somebody who used to be yours. Used by former.test.ts; for the table, run:
//   FORMER_SURVEY=3000 npx vite-node tests/knights/formerBots.ts
import { CALLS, jouster, simulateJoust, tellOf, counterTo, type Call, type CallPlan } from '../../src/match/joust';
import { KNIGHT_IDS } from '../../src/art/knights/roster';
import { formerEffects, habitIn, withCall } from '../../src/knights/rivals';
import { makeRng } from '../../src/utils/rng';

/** The ways to ride: one call every time, any call at all, or whatever beats the tell. */
export type Way = Call | 'mixed' | 'reads';
const WAYS: readonly Way[] = [...CALLS, 'mixed', 'reads'];

/** The share of jousts won against a rider just as good, who used to be yours or never was. What they know builds up joust by joust, as it does in the game. */
export function wins(way: Way, former: boolean, each: number): number {
  const rng = makeRng(77);
  let won = 0, calls: readonly Call[] = [];
  KNIGHT_IDS.forEach((k, i) => {
    const me = jouster(k);
    for (let s = 1; s <= each; s++) {
      const knows = habitIn(calls), them = former ? { ...me, effects: formerEffects({ how: 'walked', ...(knows ? { knows } : {}) }) } : me, made: Call[] = [];
      const plan: CallPlan = (m) => { const call = way === 'mixed' ? rng.pick(CALLS) : way === 'reads' ? counterTo(tellOf(m, 'right')!.suggests) : way; made.push(call); return call; };
      if (simulateJoust({ seed: s * 7919 + i * 1000003, left: me, right: them }, { left: plan }).verdict!.winner === 'left') won++;
      for (const c of made) calls = withCall(calls, c);
    }
  });
  return won / (KNIGHT_IDS.length * each);
}

const asked = Number(process.env['FORMER_SURVEY'] ?? 0);
if (asked) {
  const show = (n: number): string => `${(n * 100).toFixed(1)}%`.padStart(9);
  console.log('way       stranger   former');
  for (const w of WAYS) console.log(`${w.padEnd(8)}${show(wins(w, false, asked))}${show(wins(w, true, asked))}`);
}
