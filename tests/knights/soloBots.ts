// One against one, fought over and over: whether any weapon, coat or way of fighting is simply better, and how much looking first is
// worth. Used by solo.test.ts. For the table in docs/knights/pairs.md, under a minute:
//   SOLO_SURVEY=40000 npx vite-node tests/knights/soloBots.ts
import { fightPairs, PAIR_ARMOURS, PAIR_WEAPONS, STANCES, type PairArmour, type PairsFight, type PairWeapon, type Stance } from '../../src/knights/pairs';
import { STAT_IDS } from '../../src/art/knights/roster';
import { makeRng } from '../../src/utils/rng';
import { plain, type Who } from './pairsBots';

export interface Alone { weapon: PairWeapon; armour: PairArmour; stance: Stance; yields?: boolean }
export const ALONE: readonly Alone[] = PAIR_WEAPONS.flatMap((weapon) => PAIR_ARMOURS.flatMap((armour) => STANCES.map((stance) => ({ weapon, armour, stance }))));
const side = (id: string, { weapon, armour, stance, yields }: Alone, who?: Who) => ({ team: [plain(id, [weapon, armour], who)], orders: { way: 'each' as const, down: yields ? 'yield' as const : 'leave' as const, stance } });
export const alone = (seed: number, l: Alone, r: Alone, who?: Who): PairsFight => fightPairs({ seed, left: side('l', l, who), right: side('r', r) });
const won = (f: PairsFight): number => (f.verdict!.winner === 'left' ? 1 : 0);

export function soloSurvey(n: number, from = 77): { wins: Record<string, number>; exchanges: number; judges: number; left: number } {
  const rng = makeRng(from), had: Record<string, number> = {}, got: Record<string, number> = {}; let exchanges = 0, judges = 0, left = 0;
  for (let i = 0; i < n; i++) {
    const l = rng.pick(ALONE), r = rng.pick(ALONE), f = alone(i * 7919 + from, l, r), w = won(f);
    exchanges += f.exchanges.length; judges += f.verdict!.by === 'judges' ? 1 : 0; left += w;
    for (const [b, x] of [[l, w], [r, 1 - w]] as const) for (const k of [b.weapon, b.armour, b.stance]) { had[k] = (had[k] ?? 0) + 1; got[k] = (got[k] ?? 0) + x; }
  }
  return { wins: Object.fromEntries(Object.keys(had).map((k) => [k, got[k]! / had[k]!])), exchanges: exchanges / n, judges: judges / n, left: left / n };
}
export const soloRate = (b: Alone, foes: readonly Alone[], n: number, who?: Who): number => { let w = 0; for (let i = 0; i < n; i++) w += won(alone(i * 104_729 + 3, b, foes[i % foes.length]!, who)); return w / n; };
export const soloBetter = (n: number, who: Who): number => { const rng = makeRng(31); let w = 0; for (let i = 0; i < n; i++) w += won(alone(i * 6151 + 11, rng.pick(ALONE), rng.pick(ALONE), who)); return w / n; };
/** How often each way of fighting beats each other one, whatever is in anybody's hands. */
export const stanceTable = (n: number): Record<string, number> => Object.fromEntries(STANCES.flatMap((a) => STANCES.filter((b) => b !== a).map((b) => { const rng = makeRng(9), any = (stance: Stance): Alone => ({ ...rng.pick(ALONE), stance }); let w = 0; for (let i = 0; i < n; i++) w += won(alone(i * 31 + 5, any(a), any(b))); return [`${a} beats ${b}`, w / n]; })));

const asked = Number(process.env['SOLO_SURVEY'] ?? 0);
if (asked) {
  const pc = (v: number): string => `${(v * 100).toFixed(1)}%`, name = (b: Alone): string => `${b.weapon} ${b.armour} ${b.stance}`, s = soloSurvey(asked);
  console.log('wins:', Object.entries(s.wins).map(([k, v]) => `${k} ${pc(v)}`).join(', '));
  console.log(`exchanges ${s.exchanges.toFixed(1)}, judges ${pc(s.judges)}, left ${pc(s.left)}`);
  console.log(Object.entries(stanceTable(asked / 4)).map(([k, v]) => `${k} ${pc(v)}`).join(', '));
  const all = ALONE.map((b) => [soloRate(b, ALONE, 3600), b] as const).sort((x, y) => y[0] - x[0]);
  console.log('best:', all.slice(0, 3).map(([v, b]) => `${pc(v)} ${name(b)}`).join(' | '), 'worst:', all.slice(-2).map(([v, b]) => `${pc(v)} ${name(b)}`).join(' | '));
  const answer = (foe: readonly Alone[]): number => { const [b] = ALONE.map((x) => [soloRate(x, foe, 300), x] as const).sort((x, y) => y[0] - x[0])[0]!.slice(1) as [Alone]; return soloRate(b, foe, 2000); };
  console.log('right answer, knowing how they fight:', pc(ALONE.reduce((n, f) => n + answer([f]), 0) / ALONE.length));
  console.log('better by 5/10/20:', [5, 10, 20].map((up) => pc(soloBetter(asked / 4, { level: 55 + up }))).join(' '), '| Fine, Master:', ([1, 2] as const).map((step) => pc(soloBetter(asked / 4, { step }))).join(' '), '| hurt 2/4:', [2, 4].map((hurt) => pc(soloBetter(asked / 4, { hurt }))).join(' '));
  console.log('+20 in one stat:', STAT_IDS.map((x) => `${x} ${pc(soloBetter(asked / 4, { more: { [x]: 75 } }))}`).join(', '));
  console.log('told to yield:', pc(ALONE.reduce((n, b) => n + soloRate({ ...b, yields: true }, ALONE, 720), 0) / ALONE.length));
}
