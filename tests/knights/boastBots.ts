// The same sensible houses as the tour. Forecast in spring, then try every boast against the very same finished season.
// Run with npx vite-node tests/knights/boastBots.ts. The main comparison leaves the play and rewards alone.
import { houseName } from '../../src/knights/neighbours';
import { boastOptions, boastResult, forecastOf, speakUp, type Game } from '../../src/knights/game';
import { judge } from '../../src/knights/stages';
import { play, PLANS } from './gameBots';

/** Replay the same house with every choice, including no input. Set BOAST_PAID to a seed to run only this comparison. */
function paid(seed: number): void {
  for (const kind of [undefined, 'quiet', 'safe', 'bold', 'rival'] as const) {
    const { game } = play(seed, 2, PLANS.sensible, undefined, undefined, { after() {}, week(g) {
      return kind && g.house.season === 2 && g.house.week === 1 ? speakUp(g, kind) : g;
    } });
    console.log(kind ?? 'silent', game.house.crowns, game.house.renown, boastResult(game, 2));
  }
}

const gains = [
  { safe: 1, bold: 4, rival: 2 },
  { safe: 3, bold: 7, rival: 4 },
  { safe: 5, bold: 12, rival: 8 },
];
if (process.env.BOAST_PAID) paid(Number(process.env.BOAST_PAID));
else estimate();

function estimate(): void {
  const results: { forecast: number; actual: number; gain: number; safe: boolean; bold: boolean; rival: boolean }[] = [];
  const count = Number(process.env.BOAST_HOUSES ?? 12), years = Number(process.env.BOAST_YEARS ?? 4);
  for (let i = 0; i < count; i++) {
    const springs: Game[] = [], seed = 7000 + 7919 * i;
    const { game, seasons } = play(seed, years, PLANS.sensible, undefined, undefined, { after() {}, week(g) {
      if (g.house.week === 1 && g.house.season >= 2) springs.push(g);
      return g;
    } });
    for (const spring of springs) {
      const { house: { season, colours } } = spring;
      const { place } = forecastOf(spring)!;
      const table = game.stages.past.find((p) => p.season === season)!;
      const [safe, bold, named] = boastOptions(spring).map((t) => judge(table, colours, t, (id) => houseName(game, id))!.kept);
      results.push({ forecast: place, actual: seasons[season - 1]!.place, gain: seasons[season - 1]!.renown - seasons[season - 2]!.renown, safe: safe!, bold: bold!, rival: named! });
    }
    console.log(`House ${seed}`, JSON.stringify(results.slice(1 - years)));
  }
  const mean = (f: (r: typeof results[number]) => number): number => results.map(f).reduce((a, b) => a + b, 0) / results.length;
  console.log(`${results.length} seasons. Renown per year ${mean((r) => r.gain).toFixed(1)}. Mean absolute forecast error ${mean((r) => Math.abs(r.forecast - r.actual)).toFixed(2)} places.`);
  for (const kind of ['safe', 'bold', 'rival'] as const) {
    const rate = mean((r) => Number(r[kind]));
    console.log(`${kind} ${(rate * 100).toFixed(1)}% kept.`, gains.map((g) => `+${g[kind]} gives ${(rate * g[kind]).toFixed(2)}`).join(', '));
  }
}
