// How a sensible house does at each event of the tour, for the balance of the whole season (docs/knights/balance.md, "The whole tour").
//   TOUR_HOUSES=96 npx vite-node tests/knights/tourBots.ts     every core at once, about ten minutes
//   TOUR_PLAN=away picks another of gameBots.ts's plans, TOUR_FROM=1000 other houses
//   TOUR_PLAN=trades takes the wall's treasures. The usual sensible house walks on.
import { fork } from 'node:child_process';
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { remembered } from '../../src/knights/game';
import { COMPETITION_NUMBERS, type CompetitionId } from '../../src/knights/tourney';
import { PLANS, play, type Career, type Plan } from './gameBots';

/** One house: its seasons, and for each event of the tour the days it went, won, and won as the seasons end (eight to ten). */
interface Told { titles: number[]; places: number[]; sports: Record<string, [went: number, won: number, late: number, lateWon: number]>; owing: number; rooms: number; horses: number; crowns: number; tired: number; bolted: number; carts: number; /** Left down the hole, and how many of those nobody went back for. */ left: number; below: number; offered: number; trades: number }
const sportOf = (id: CompetitionId): string => { const n = COMPETITION_NUMBERS[id]; return ('sport' in n && n.sport) || 'joust'; };

export function told(c: Career): Told {
  const days = new Map<string, { sport: string; season: number; won: boolean }>(), sports: Told['sports'] = {}, last = c.seasons[c.seasons.length - 1]!;
  for (const r of c.rode) { const d = days.get(r.event); days.set(r.event, { sport: sportOf(r.competition as CompetitionId), season: r.season, won: r.place === 1 || !!d?.won }); }
  for (const { sport, season, won } of days.values()) { const s = (sports[sport] ??= [0, 0, 0, 0]), late = season > c.seasons.length - 3; s[0]++; s[1] += Number(won); if (late) { s[2]++; s[3] += Number(won); } }
  const end = c.rode.filter((r) => r.season === c.seasons.length), things = c.game.armoury.things;
  return { titles: c.seasons.map((s) => Number(s.place === 1)), places: c.seasons.map((s) => s.place), sports, owing: c.owing / c.weeks, rooms: last.rooms, horses: c.game.armoury.field?.filter((h) => h.died).length ?? 0, crowns: last.crowns,
    tired: end.filter((r) => r.legs === 'tired' || r.legs === 'spent').length / Math.max(1, end.length), bolted: Number(things.some((t) => t.slot === 'part')), carts: Number(things.some((t) => t.slot === 'cart')), left: c.left, below: remembered(c.game).length, offered: c.delves.filter((d) => d.offered).length, trades: c.game.delve.hand?.taken.length ?? 0 };
}

const mean = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0) / Math.max(1, all.length), pc = (v: number): string => `${(100 * v).toFixed(1)}%`;
async function report(houses: number, from: number, plan: string): Promise<void> {
  const cli = createRequire(import.meta.url).resolve('vite-node/cli'), all: Told[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: availableParallelism() }, async () => {
    while (next < houses) {
      const at = next; next += 6;
      all.push(...await new Promise<Told[]>((done, fail) => {
        const child = fork(cli, [fileURLToPath(import.meta.url)], { env: { ...process.env, TOUR_SHARE: JSON.stringify([from + at, from + Math.min(houses, at + 6), plan]) }, execArgv: [] });
        let got: Told[] | undefined;
        child.on('message', (m) => { got = m as Told[]; }); child.once('error', fail); child.once('close', (code) => (got ? done(got) : fail(new Error(`stopped with ${code}`))));
      }));
    }
  }));
  const end = (of: 'titles' | 'places'): number => mean(all.map((t) => t[of][t[of].length - 1]!)), late = (of: 'titles' | 'places'): number => mean(all.flatMap((t) => t[of].slice(-3)));
  const won = (i: 2 | 3): number => all.reduce((a, t) => a + Object.values(t.sports).reduce((b, s) => b + s[i], 0), 0);
  console.log(`${plan}, ${all.length} houses. First places, last three seasons ${pc(won(3) / Math.max(1, won(2)))}. Titles: last season ${pc(end('titles'))}, last three ${pc(late('titles'))}, career ${mean(all.map((t) => t.titles.reduce((a, b) => a + b, 0))).toFixed(2)}. Place: ${end('places').toFixed(1)}, ${late('places').toFixed(1)}`);
  console.log(`owing ${pc(mean(all.map((t) => t.owing)))}, rooms ${mean(all.map((t) => t.rooms)).toFixed(1)}, horses died ${mean(all.map((t) => t.horses)).toFixed(2)}, crowns ${mean(all.map((t) => t.crowns)).toFixed(0)}, tired ${pc(mean(all.map((t) => t.tired)))}, own a cart ${pc(mean(all.map((t) => t.carts)))}, something bolted on ${pc(mean(all.map((t) => t.bolted)))}, left down the hole ${all.reduce((n, t) => n + t.left, 0)}, did not come back up ${all.reduce((n, t) => n + t.below, 0)}`);
  console.log(`Walls offered ${all.reduce((n, t) => n + t.offered, 0)}, treasures taken ${all.reduce((n, t) => n + t.trades, 0)}`);
  for (const sport of [...new Set(all.flatMap((t) => Object.keys(t.sports)))].sort()) { const s = [0, 1, 2, 3].map((i) => all.reduce((a, t) => a + (t.sports[sport]?.[i] ?? 0), 0)); console.log(`  ${sport.padEnd(12)} went ${(s[0]! / all.length).toFixed(1)} a career, won ${pc(s[1]! / Math.max(1, s[0]!))}, last three seasons ${pc(s[3]! / Math.max(1, s[2]!))} of ${s[2]}`); }
}

const share = process.env['TOUR_SHARE'];
if (share) { const [a, b, plan] = JSON.parse(share) as [number, number, keyof typeof PLANS]; process.send!(Array.from({ length: b - a }, (_, i) => told(play(7000 + (a + i) * 7919, 10, PLANS[plan] as Plan)))); }
else if (!process.env['VITEST']) await report(Number(process.env['TOUR_HOUSES'] ?? 48), Number(process.env['TOUR_FROM'] ?? 0), process.env['TOUR_PLAN'] ?? 'sensible');
