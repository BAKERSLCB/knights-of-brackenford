// Beasts fought over and over: whether any weapon, coat, stance or trick is simply better, how much looking at the beast first is
// worth, and what a better knight brings. Used by beasts.test.ts. For the tables in docs/knights/beasts.md, about a minute:
//   BEASTS_SURVEY=400 npx vite-node tests/knights/beastsBots.ts
import { STAT_IDS, type StatId } from '../../src/art/knights/roster';
import { BEAST_KINDS, BEAST_MOODS, faceBeast, HELPS, STANCES, type Beast, type BeastFight, type BeastKind, type Help, type Hunter, type Stance } from '../../src/knights/beasts';
import { PAIR_ARMOURS, PAIR_WEAPONS, type PairArmour, type PairWeapon } from '../../src/knights/pairs';
import type { Step } from '../../src/match/joust';

export type HuntBuild = readonly [PairWeapon, PairArmour, Stance, Help];
export interface HuntWho { level?: number; more?: Partial<Record<StatId, number>>; step?: Step; hurt?: number }
/** Everything that can be chosen, once each. */
export const HUNTS: readonly HuntBuild[] = PAIR_WEAPONS.flatMap((w) => PAIR_ARMOURS.flatMap((a) => STANCES.flatMap((s) => HELPS.map((h): HuntBuild => [w, a, s, h]))));
/** Every kind in every mood, as good as an ordinary knight. */
export const ALL_BEASTS: readonly Beast[] = BEAST_KINDS.flatMap((kind) => BEAST_MOODS.map((mood): Beast => ({ kind, mood, fierce: 55 })));

export const hunter = ([weapon, armour]: HuntBuild, { level = 55, more = {}, step = 0, hurt }: HuntWho = {}): Hunter => ({
  id: 'h', name: 'Hob', house: 'dragon', stats: { ...(Object.fromEntries(STAT_IDS.map((s) => [s, level])) as Record<StatId, number>), ...more },
  weapon: { kind: weapon, step }, armour: { kind: armour, step }, ...(hurt ? { hurt } : {}),
});
export const hunt = (seed: number, beast: Beast, b: HuntBuild, who?: HuntWho): BeastFight => faceBeast({ seed, beast, who: hunter(b, who), plan: { stance: b[2], help: b[3] } });
export const huntRate = (beast: Beast, b: HuntBuild, n: number, who?: HuntWho, from = 1): number => { let w = 0; for (let i = 0; i < n; i++) if (hunt(i * 7919 + from, beast, b, who).verdict!.won) w++; return w / n; };

export interface HuntTable { beast: Beast; rates: readonly number[]; mean: number; /** Average rounds, and the share that nobody won. */ rounds: number; time: number }
/** Every build against one beast. */
export function table(beast: Beast, n: number, who?: HuntWho): HuntTable {
  let rounds = 0, time = 0;
  const rates = HUNTS.map((b, j) => { let w = 0; for (let i = 0; i < n; i++) { const f = hunt(i * 7919 + j * 13 + 1, beast, b, who); rounds += f.rounds.length; if (f.verdict!.by === 'time') time++; if (f.verdict!.won) w++; } return w / n; });
  const all = n * HUNTS.length;
  return { beast, rates, mean: rates.reduce((a, b) => a + b, 0) / rates.length, rounds: rounds / all, time: time / all };
}
/** How often everything with this choice in it wins, over some of the tables. */
export const share = (tables: readonly HuntTable[], what: string): number => {
  let n = 0, sum = 0;
  for (const t of tables) HUNTS.forEach((b, i) => { if ((b as readonly string[]).includes(what)) { n++; sum += t.rates[i]!; } });
  return sum / n;
};
export const CHOICES: readonly string[] = [...PAIR_WEAPONS, ...PAIR_ARMOURS, ...STANCES, ...HELPS];
export const ofKind = (tables: readonly HuntTable[], kind: BeastKind): HuntTable[] => tables.filter((t) => t.beast.kind === kind);
/** The build that does best against all of them, and the average of the best one for each. */
export function bestOf(tables: readonly HuntTable[]): { one: number; build: HuntBuild; answers: number } {
  const over = HUNTS.map((_, i) => tables.reduce((n, t) => n + t.rates[i]!, 0) / tables.length), at = over.indexOf(Math.max(...over));
  return { one: over[at]!, build: HUNTS[at]!, answers: tables.reduce((n, t) => n + Math.max(...t.rates), 0) / tables.length };
}

const asked = Number(process.env['BEASTS_SURVEY'] ?? 0);
if (asked) {
  const pc = (v: number): string => `${(v * 100).toFixed(0)}%`, all = ALL_BEASTS.map((b) => table(b, asked));
  for (const kind of BEAST_KINDS) console.log(kind, CHOICES.map((c) => `${c} ${pc(share(ofKind(all, kind), c))}`).join(' '));
  console.log('all', CHOICES.map((c) => `${c} ${pc(share(all, c))}`).join(' '));
  for (const t of all) { const top = Math.max(...t.rates); console.log(t.beast.kind, t.beast.mood, 'mean', pc(t.mean), 'best', pc(top), HUNTS[t.rates.indexOf(top)]!.join(' '), 'worst', pc(Math.min(...t.rates)), 'rounds', t.rounds.toFixed(1), 'time', pc(t.time)); }
  const { one, build, answers } = bestOf(all);
  console.log('best against everything', pc(one), build.join(' '), '| the right answer', pc(answers));
  const mean = (who: HuntWho): string => pc(ALL_BEASTS.reduce((n, b) => n + table(b, Math.ceil(asked / 10), who).mean, 0) / ALL_BEASTS.length);
  console.log('better by 5/10/20/30:', [5, 10, 20, 30].map((up) => mean({ level: 55 + up })).join(' '));
  console.log('+20 in one stat:', STAT_IDS.map((s) => `${s} ${mean({ more: { [s]: 75 } })}`).join(' '), '| Fine, Master:', mean({ step: 1 }), mean({ step: 2 }), '| 3 hurt', mean({ hurt: 3 }));
}
