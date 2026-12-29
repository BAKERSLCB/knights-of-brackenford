// How often a house loses its own keep, how close the rest come, and how long it takes to get it back. A sensible house should never
// lose it. For docs/knights/balance.md, about a minute and a half for each way on four cores:
//   SEAT_WAYS=sensible,cruel,idle SEAT_HOUSES=48 npx vite-node tests/knights/seatBots.ts
import { fork } from 'node:child_process';
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import * as G from '../../src/knights/game';
import type { Game } from '../../src/knights/game';
import { atHome } from '../../src/knights/house';
import { SLIP_IDS, type SlipId } from '../../src/knights/seat';
import { mean, PLANS, play } from './gameBots';

type Way = keyof typeof PLANS;
export interface Stood { /** Seasons begun on each step. */ on: Record<'steady' | 'stretched' | 'shaky' | 'out', number>; why: Record<SlipId, number>; lost: number[]; won: number; given: number; rode: number; crowns: number; knights: number; /** What went wrong each season, up to losing it. */ trail: string[] }

/** Ride for the keep with whoever is best at it, and don't watch. */
export function rideForIt(g: Game): Game {
  const offer = G.seatOffer(g);
  if (!offer || g.competitions.running || !G.canEnter(g, offer)) return g;
  for (const k of [...atHome(g.house)].sort((a, b) => G.ratedFor(g, offer, b) - G.ratedFor(g, offer, a))) {
    const done = G.enterCompetition(g, offer.id, [k.id]);
    if (done.ok) return G.finish(G.isOver(done.game.competitions.running!) ? done.game : G.leaveThemToIt(done.game)).game;
  }
  return g;
}
/** What the warning asks of a house that owes wages: let the dearest knight go, down to four. `SEAT_HEEDS=1` plays it. */
export function heed(g: Game): Game {
  if (g.seat.step === 'steady' || !g.seat.owing || g.house.owed <= 0 || g.house.turnedOut) return g;
  const home = atHome(g.house); if (g.house.knights.length <= 4 || !home.length) return g;
  const done = G.sendAway(g, [...home].sort((a, b) => b.wage - a.wage)[0]!.id);
  return done.ok ? done.game : g;
}
export function career(seed: number, seasons: number, way: Way): Stood {
  const out: Stood = { on: { steady: 0, stretched: 0, shaky: 0, out: 0 }, why: Object.fromEntries(SLIP_IDS.map((s) => [s, 0])) as Record<SlipId, number>, lost: [], won: 0, given: 0, rode: 0, crowns: 0, knights: 0, trail: [`seed ${seed}:`] };
  let last: Game | null = null;
  const c = play(seed, seasons, PLANS[way], undefined, undefined, {
    week: (g) => {
      if (last && last.house.season !== g.house.season) { const slips = G.slipsNow(last); if (!last.house.turnedOut) { for (const s of slips) out.why[s]++; if (!out.lost.length) out.trail.push(slips.map((x) => (x === 'owed' ? `owed${last!.seat.owing}` : x)).join('+') || '-'); } }
      if (last && !last.house.turnedOut && g.house.turnedOut) out.lost.push(last.house.season);
      if (g.house.week === 1) out.on[g.house.turnedOut ? 'out' : g.seat.step]++;
      const next = rideForIt(process.env['SEAT_HEEDS'] ? heed(g) : g);
      if (g.house.turnedOut && next !== g) { out.rode++; if (!next.house.turnedOut) out.won++; }
      if (last?.house.turnedOut && !g.house.turnedOut) out.given++;
      last = next;
      return next;
    },
    after: () => undefined,
  });
  return { ...out, crowns: c.game.house.crowns, knights: c.game.house.knights.length };
}

if (!process.env['VITEST']) {
  const ways = (process.env['SEAT_WAYS'] ?? 'sensible,cruel,idle').split(',') as Way[], houses = Number(process.env['SEAT_HOUSES'] ?? 48), seasons = Number(process.env['SEAT_SEASONS'] ?? 10), share = process.env['SEAT_SHARE'];
  if (share !== undefined) {
    const [at, of] = share.split('/').map(Number) as [number, number];
    for (const way of ways) for (let i = at; i < houses; i += of) process.send!({ way, told: career(i * 7919 + 1, seasons, way) });
    process.disconnect?.();
  } else {
    const all: Record<string, Stood[]> = {}, n = availableParallelism(), cli = createRequire(import.meta.url).resolve('vite-node/cli');
    await Promise.all(Array.from({ length: n }, (_, i) => new Promise<void>((done, fail) => {
      const p = fork(cli, [fileURLToPath(import.meta.url)], { env: { ...process.env, SEAT_SHARE: `${i}/${n}` }, execArgv: [] });
      p.on('message', (m) => { const { way, told } = m as { way: Way; told: Stood }; all[way] = [...(all[way] ?? []), told]; }); p.on('exit', (code) => (code ? fail(new Error(`${code}`)) : done()));
    })));
    for (const way of ways) {
      const t = all[way]!, m = (of: (o: Stood) => number): string => mean(t.map(of)).toFixed(2), sum = (of: (o: Stood) => number): number => t.reduce((a, o) => a + of(o), 0);
      console.log(`${way}, ${houses} houses, ${seasons} seasons: ${t.filter((o) => o.lost.length).length} lost the keep (${t.flatMap((o) => o.lost).sort((a, b) => a - b).join(' ')}), rode ${sum((o) => o.rode)}, won ${sum((o) => o.won)}, given ${sum((o) => o.given)}`);
      console.log(`  seasons begun: ${(['steady', 'stretched', 'shaky', 'out'] as const).map((s) => `${s} ${sum((o) => o.on[s])}`).join(', ')} | seasons with: ${SLIP_IDS.map((s) => `${s} ${sum((o) => o.why[s])}`).join(', ')} | crowns ${m((o) => o.crowns)}, knights ${m((o) => o.knights)}`);
      for (const o of t) if (o.lost.length) console.log(`    lost in ${o.lost[0]}: ${o.trail.join(' ')}`);
    }
  }
}
