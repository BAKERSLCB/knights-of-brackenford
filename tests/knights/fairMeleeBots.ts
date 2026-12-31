import { makeRng } from '../../src/utils/rng';
import { line, pip, play, start, type Ring } from '../../src/labs/knights/fair/melee/rules';

export const styles = ['read', 'strike', 'charge', 'brace', 'random'] as const;
export function answer(r: Ring): number {
  const { foe, prey, plan } = line(r);
  if (foe.guard === 1) return 0;
  if (prey === foe && r.wind >= 2) return 2;
  if (plan === 'rush') return r.wind ? 1 : 3;
  if (plan === 'rest') return r.wind <= 1 && pip(r).guard > 1 ? 3 : 0;
  if (r.wind === 0) return 3;
  return 0;
}
export function meleeRun(seed: number, style: typeof styles[number]) {
  let r = start(seed);
  const rng = makeRng(seed * 121), calls = [];
  while (!r.end) {
    const c = style === 'read' ? answer(r) : style === 'strike' ? 0 : style === 'brace' ? r.wind ? 1 : 3
      : style === 'charge' ? r.wind >= 2 ? 2 : 3 : rng.pick([0, ...r.wind ? [1] : [], ...r.wind >= 2 ? [2] : [], ...r.wind < 3 ? [3] : []]);
    calls.push(c);
    r = play(r, c);
  }
  return { ...r.end, calls };
}
export function meleeSurvey(n: number) {
  return styles.map((style) => {
    const tally = { style, won: 0, bell: 0, fallen: 0, beats: 0 };
    for (let seed = 1; seed <= n; seed++) {
      const t = meleeRun(seed, style);
      tally.won += Number(t.place === 1);
      tally.bell += Number(t.bell);
      tally.fallen += Number(t.fallen);
      tally.beats += t.calls.length / n;
    }
    return tally;
  });
}
if (Number(process.env.FAIR_DRAWS)) {
  console.table(meleeSurvey(Number(process.env.FAIR_DRAWS)));
  for (const style of styles) console.log(style, meleeRun(11, style));
}
