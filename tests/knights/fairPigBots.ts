// PIG_SURVEY=5000 npx vite-node tests/knights/fairPigBots.ts
import { makeRng } from '../../src/utils/rng';
import { play, start, type Pen } from '../../src/labs/knights/fair/pig/rules';
import { PEN } from '../../src/labs/knights/fair/pig/tuning';

type Strategy = (s: Pen, guess: number) => number;
export const plans = {
  ears(s) {
    const d = s.dashes[s.turn];
    if (d.straw) return PEN.block;
    return (d.nose === 1) !== d.flick ? PEN.right : PEN.left;
  },
  nose: s => s.dashes[s.turn].nose === 1 ? PEN.right : PEN.left,
  guess: (_, n) => n,
} satisfies Record<string, Strategy>;

export function survey(n: number, choose: Strategy) {
  const tally = { pip: 0, bram: 0, pig: 0 };
  const rng = makeRng(0x4d3f68);
  for (let i = 1; i <= n; i++) {
    let s = start(i);
    for (let turn = 0; turn < PEN.runs && !s.winner; turn++) s = play(s, choose(s, rng.int(0, 1)));
    if (!s.winner) throw new Error('Nobody won the pig');
    tally[s.winner]++;
  }
  return tally;
}

const n = Number(process.env.PIG_SURVEY);
if (n) for (const [name, choose] of Object.entries(plans)) console.log(name, survey(n, choose));
