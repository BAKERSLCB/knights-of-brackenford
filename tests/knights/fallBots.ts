// How often rival houses fall over ten seasons, when, why, and what it does to who wins. For docs/knights/balance.md, about a minute
// and a half for each way on four cores:
//   FALL_WAYS=content,sensible,grabs FALL_HOUSES=48 npx vite-node tests/knights/fallBots.ts
import { fork } from 'node:child_process';
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { HOUSE_IDS } from '../../src/art/knights/palette';
import { WOE_IDS, type StepId, type WoeId } from '../../src/knights/falls';
import * as G from '../../src/knights/game';
import { plotsOf } from '../../src/knights/land';
import { mean, PLANS, play } from './gameBots';

type Way = keyof typeof PLANS;
export interface Fell { fell: { season: number; pushed: boolean; steps: StepId[] }[]; /** House-seasons spent on each step, and what went wrong in them. */ on: Record<StepId, number>; why: Record<WoeId, number>; plots: number; firsts: number; entries: number; title: number }

export function career(seed: number, seasons: number, way: Way): Fell {
  const on = { steady: 0, stretched: 0, shaky: 0 }, why = Object.fromEntries(WOE_IDS.map((w) => [w, 0])) as Record<WoeId, number>, steps: Record<string, StepId[]> = {}, fell: Fell['fell'] = [];
  const c = play(seed, seasons, PLANS[way], undefined, undefined, {
    week: (g) => {
      if (g.house.week !== 1 || g.house.season === 1) return g;
      for (const house of HOUSE_IDS) {
        const s = G.standingOf(g, house), f = G.fallOf(g, house);
        if (f && fell.length < g.falls.fell.length && g.falls.fell[fell.length]!.house === house) fell.push({ season: g.house.season - 1, pushed: f.pushed, steps: [...(steps[house] ?? [])] });
        if (g.stages.past.length && G.rivalsOf(g).some((h) => h.house === house)) { on[s.step]++; for (const w of s.why) why[w]++; (steps[house] ??= []).push(s.step); }
      }
      return g;
    },
    after: () => undefined,
  });
  const end = c.rode.filter((r) => r.season === seasons);
  return { fell, on, why, plots: plotsOf(c.game.house.land, 'you').length, firsts: end.filter((r) => r.place === 1).length, entries: end.length, title: Number(c.seasons[seasons - 1]!.place === 1) };
}

if (!process.env['VITEST']) {
  const ways = (process.env['FALL_WAYS'] ?? 'content,sensible,grabs').split(',') as Way[], houses = Number(process.env['FALL_HOUSES'] ?? 48), seasons = Number(process.env['FALL_SEASONS'] ?? 10), share = process.env['FALL_SHARE'];
  if (share !== undefined) {
    const [at, of] = share.split('/').map(Number) as [number, number];
    for (const way of ways) for (let i = at; i < houses; i += of) process.send!({ way, told: career(i * 7919 + 1, seasons, way) });
    process.disconnect?.();
  } else {
    const all: Record<string, Fell[]> = {}, n = availableParallelism(), cli = createRequire(import.meta.url).resolve('vite-node/cli');
    await Promise.all(Array.from({ length: n }, (_, i) => new Promise<void>((done, fail) => {
      const p = fork(cli, [fileURLToPath(import.meta.url)], { env: { ...process.env, FALL_SHARE: `${i}/${n}` }, execArgv: [] });
      p.on('message', (m) => { const { way, told } = m as { way: Way; told: Fell }; all[way] = [...(all[way] ?? []), told]; }); p.on('exit', (code) => (code ? fail(new Error(`${code}`)) : done()));
    })));
    for (const way of ways) {
      const t = all[way]!, m = (of: (o: Fell) => number): string => mean(t.map(of)).toFixed(1), falls = t.flatMap((o) => o.fell), count = (k: number): number => t.filter((o) => o.fell.length === k).length;
      console.log(`${way}, ${houses} houses, ${seasons} seasons: ${m((o) => o.fell.length)} fell (none in ${count(0)}, one in ${count(1)}, two in ${count(2)}, more in ${houses - count(0) - count(1) - count(2)}), ${falls.filter((f) => f.pushed).length} pushed`);
      console.log(`  by season: ${Array.from({ length: seasons }, (_, i) => falls.filter((f) => f.season === i + 1).length).join(' ')} | steps not shown first: ${falls.filter((f) => f.steps[f.steps.length - 1] !== 'shaky' || !f.steps.includes('stretched')).length}`);
      console.log(`  house-seasons ${(['steady', 'stretched', 'shaky'] as const).map((s) => `${s} ${m((o) => o.on[s])}`).join(', ')} | ${WOE_IDS.map((w) => `${w} ${m((o) => o.why[w])}`).join(', ')}`);
      console.log(`  plots ${m((o) => o.plots)}, first places ${Math.round((100 * t.reduce((a, o) => a + o.firsts, 0)) / t.reduce((a, o) => a + o.entries, 0))}%, seasons won ${Math.round(100 * mean(t.map((o) => o.title)))}%`);
    }
  }
}
