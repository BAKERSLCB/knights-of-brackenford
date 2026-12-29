// Pairs fought over and over: whether any weapon, coat or order is simply better, how much looking at the other pair first is
// worth, and what a better pair brings. Used by pairs.test.ts. For the tables in docs/knights/pairs.md, under a minute:
//   PAIRS_SURVEY=40000 npx vite-node tests/knights/pairsBots.ts
import { STAT_IDS, type StatId } from '../../src/art/knights/roster';
import type { Step } from '../../src/match/joust';
import { fightPairs, PAIR_ARMOURS, PAIR_WEAPONS, WAYS_TO_FIGHT, type IfDown, type PairArmour, type PairFighter, type PairsFight, type PairsSide, type PairWeapon, type WayToFight } from '../../src/knights/pairs';
import type { Feeling } from '../../src/knights/bonds';
import { makeRng } from '../../src/utils/rng';

export type Arms = readonly [PairWeapon, PairArmour];
/** Everything that is chosen, but not who. */
export interface Build { a: Arms; b: Arms; way: WayToFight; down: IfDown }
/** What the two of them are like, when that's what is being measured. */
export interface Who { level?: number; more?: Partial<Record<StatId, number>>; step?: Step; feeling?: Feeling; hurt?: number }

const ARMS: readonly Arms[] = PAIR_WEAPONS.flatMap((w) => PAIR_ARMOURS.map((c): Arms => [w, c]));
/** Every pair there is, once each. Giving up isn't a way to win, so it is measured by itself. */
export const BUILDS: readonly Build[] = ARMS.flatMap((a, i) => ARMS.slice(i).flatMap((b) => WAYS_TO_FIGHT.flatMap((way) => (['fetch', 'leave'] as const).map((down): Build => ({ a, b, way, down })))));

export const plain = (id: string, [weapon, armour]: Arms, { level = 55, more = {}, step = 0, hurt }: Who = {}): PairFighter => ({
  id, name: id, house: 'dragon', stats: { ...(Object.fromEntries(STAT_IDS.map((s) => [s, level])) as Record<StatId, number>), ...more },
  weapon: { kind: weapon, step }, armour: { kind: armour, step }, ...(hurt ? { hurt } : {}),
});
const side = (tag: string, { a, b, way, down }: Build, who: Who = {}): PairsSide => ({ team: [plain(`${tag}0`, a, who), plain(`${tag}1`, b, who)], orders: { way, down }, feeling: who.feeling ?? null });
export const fight = (seed: number, l: Build, r: Build, who?: Who): PairsFight => fightPairs({ seed, left: side('l', l, who), right: side('r', r) });

export interface Survey { wins: Readonly<Record<string, number>>; exchanges: number; judges: number; left: number }
/** Random pairs against random pairs: how often a side with each thing wins. */
export function survey(n: number, from = 77): Survey {
  const rng = makeRng(from), had: Record<string, number> = {}, won: Record<string, number> = {}; let exchanges = 0, judges = 0, left = 0;
  for (let i = 0; i < n; i++) {
    const l = rng.pick(BUILDS), r = rng.pick(BUILDS), f = fight(i * 7919 + from, l, r), v = f.verdict!;
    exchanges += f.exchanges.length; judges += v.by === 'judges' ? 1 : 0; left += v.winner === 'left' ? 1 : 0;
    for (const [b, w] of [[l, v.winner === 'left'], [r, v.winner === 'right']] as const) for (const x of new Set([...b.a, ...b.b, b.way, b.down])) { had[x] = (had[x] ?? 0) + 1; won[x] = (won[x] ?? 0) + (w ? 1 : 0); }
  }
  return { wins: Object.fromEntries(Object.keys(had).map((k) => [k, won[k]! / had[k]!])), exchanges: exchanges / n, judges: judges / n, left: left / n };
}

/** A fixed crowd of opponents, so two builds can be compared. */
export const crowd = (n: number, seed = 8): Build[] => { const rng = makeRng(seed); return Array.from({ length: n }, () => rng.pick(BUILDS)); };
/** How often this pair beats these, over n fights. */
export const rate = (b: Build, against: readonly Build[], n: number, who?: Who): number => {
  let w = 0;
  for (let i = 0; i < n; i++) if (fight(i * 104_729 + 3, b, against[i % against.length]!, who).verdict!.winner === 'left') w++;
  return w / n;
};
/** The best of these against those, looking harder at the likely ones each time. */
export function best(of: readonly Build[], against: readonly Build[], looks: readonly (readonly [n: number, keep: number])[]): Build[] {
  return looks.reduce<readonly Build[]>((left, [n, keep]) => left.map((b) => [rate(b, against, n), b] as const).sort((x, y) => y[0] - x[0]).slice(0, keep).map(([, b]) => b), of) as Build[];
}
/** Random gear on the left too: what it is worth to be better, whatever you brought. */
export const better = (n: number, who: Who): number => { const rng = makeRng(31); let w = 0; for (let i = 0; i < n; i++) if (fight(i * 6151 + 11, rng.pick(BUILDS), rng.pick(BUILDS), who).verdict!.winner === 'left') w++; return w / n; };

const asked = Number(process.env['PAIRS_SURVEY'] ?? 0);
if (asked) {
  const pc = (v: number): string => `${(v * 100).toFixed(1)}%`, name = (b: Build): string => `${b.a.join(' ')} + ${b.b.join(' ')}, ${b.way}, ${b.down}`;
  const s = survey(asked);
  console.log('wins:', Object.entries(s.wins).map(([k, v]) => `${k} ${pc(v)}`).join(', '));
  console.log(`exchanges ${s.exchanges.toFixed(1)}, judges ${pc(s.judges)}, left ${pc(s.left)}`);
  const foes = crowd(400), top = best(BUILDS, foes, [[200, 20], [2500, 3]]);
  console.log('best all round:', top.map((b) => `${pc(rate(b, foes, 6000))} ${name(b)}`).join(' | '));
  const answers = foes.slice(0, 20).map((foe) => { const [b] = best(BUILDS, [foe], [[40, 25], [500, 1]]); return { b: b!, wins: rate(b!, [foe], 2000) }; });
  console.log('the right answer to the pair in front of you:', pc(answers.reduce((n, x) => n + x.wins, 0) / answers.length));
  console.log('better by 5/10/20/30:', [5, 10, 20, 30].map((up) => pc(better(asked / 4, { level: 55 + up }))).join(' '));
  console.log('+20 in one stat for both:', STAT_IDS.map((x) => `${x} ${pc(better(asked / 4, { more: { [x]: 75 } }))}`).join(', '));
  console.log('all Fine, all Master:', ([1, 2] as const).map((step) => pc(better(asked / 4, { step }))).join(' '));
  console.log('friends, rivals, not speaking:', (['friends', 'rivals', 'notSpeaking'] as const).map((feeling) => pc(better(asked / 4, { feeling }))).join(' '));
  console.log('starting with 1/3/6 hurt:', [1, 3, 6].map((hurt) => pc(better(asked / 4, { hurt }))).join(' '));
  const rng = makeRng(5), quits = Array.from({ length: 200 }, (): Build => ({ ...rng.pick(BUILDS), down: 'yield' }));
  console.log('told to throw it in:', pc(quits.reduce((n, b) => n + rate(b, foes, 40), 0) / quits.length));
}
