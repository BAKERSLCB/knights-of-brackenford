// What claiming land does over ten seasons: how many claims are made, won and lost, how much land that comes to, and whether it wins
// everything. `always` is the worst case there is: every claim it could make is won, without a joust, whoever they send. For the
// tables in docs/knights/balance.md, about a minute and a half for each way on four cores:
//   CLAIM_WAYS=content,sensible,grabs,always CLAIM_HOUSES=48 npx vite-node tests/knights/claimBots.ts
import { fork } from 'node:child_process';
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import * as G from '../../src/knights/game';
import { claimRidden } from '../../src/knights/game/claims';
import { plotsOf } from '../../src/knights/land';
import type { Competition } from '../../src/knights/tourney';
import { mean, PLANS, play } from './gameBots';

export interface Told { made: number; won: number; against: number; lost: number; plots: number; firsts: number; entries: number; title: number; place: number }
type Way = keyof typeof PLANS | 'always';

/** Win the first claim there is, by saying so. */
export function winOne(g: G.Game): G.Game {
  const [offer] = G.claimOffers(g).filter((o) => o.claim!.by === 'you'), who = g.house.knights[0];
  return offer && who ? claimRidden(g, { offer, mine: [who.id], bouts: [{ winner: who.id }] } as unknown as Competition) : g;
}
export function career(seed: number, seasons: number, way: Way): Told {
  const out = { made: 0, won: 0, against: 0, lost: 0 };
  let last: G.Game | null = null;
  const c = play(seed, seasons, way === 'always' ? { ...PLANS.sensible, claims: 'never' } : PLANS[way], undefined, undefined, {
    week: (g) => {
      const next = way === 'always' ? winOne(g) : g;
      if (last && g.house.week === 1) { const { mine, theirs } = last.claims; if (mine?.season === last.house.season) { out.made++; out.won += Number(mine.won); } if (theirs) { out.against++; out.lost += Number(theirs.ended === 'lost'); } }
      last = next;
      return next;
    },
    after: () => undefined,
  });
  const end = c.rode.filter((r) => r.season === seasons), { place } = c.seasons[seasons - 1]!;
  return { ...out, plots: plotsOf(c.game.house.land, 'you').length, firsts: end.filter((r) => r.place === 1).length, entries: end.length, title: Number(place === 1), place };
}

if (!process.env['VITEST']) {
  const ways = (process.env['CLAIM_WAYS'] ?? 'content,sensible,grabs,always').split(',') as Way[], houses = Number(process.env['CLAIM_HOUSES'] ?? 48), seasons = Number(process.env['CLAIM_SEASONS'] ?? 10), share = process.env['CLAIM_SHARE'];
  if (share !== undefined) {
    const [at, of] = share.split('/').map(Number) as [number, number];
    for (const way of ways) for (let i = at; i < houses; i += of) process.send!({ way, told: career(i * 7919 + 1, seasons, way) });
    process.disconnect?.();
  } else {
    const all: Record<string, Told[]> = {}, n = availableParallelism(), cli = createRequire(import.meta.url).resolve('vite-node/cli');
    await Promise.all(Array.from({ length: n }, (_, i) => new Promise<void>((done, fail) => {
      const p = fork(cli, [fileURLToPath(import.meta.url)], { env: { ...process.env, CLAIM_SHARE: `${i}/${n}` }, execArgv: [] });
      p.on('message', (m) => { const { way, told } = m as { way: Way; told: Told }; all[way] = [...(all[way] ?? []), told]; }); p.on('exit', (code) => (code ? fail(new Error(`${code}`)) : done()));
    })));
    console.log(`${houses} houses, season ${seasons}\nway | claims made, won | claimed from, lost | plots | first places | seasons won | place`);
    for (const way of ways) { const t = all[way]!, m = (of: (o: Told) => number): string => mean(t.map(of)).toFixed(1); console.log(`${way} | ${m((o) => o.made)}, ${m((o) => o.won)} | ${m((o) => o.against)}, ${m((o) => o.lost)} | ${m((o) => o.plots)} | ${(100 * mean(t.map((o) => o.firsts)) / mean(t.map((o) => o.entries))).toFixed(0)}% | ${(100 * mean(t.map((o) => o.title))).toFixed(0)}% | ${m((o) => o.place)}`); }
  }
}
