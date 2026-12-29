// How a house that looks after its land deals with raiders and with unhappy families, and how often either happens. For the table, run
// (about four seconds for each house, and TROUBLE_PLANS=heavy picks some):
//   TROUBLE_HOUSES=8 npx vite-node tests/knights/troubleBots.ts
import * as G from '../../src/knights/game';
import { turnOf, wageBill } from '../../src/knights/house';

type Done = { ok: true; game: G.Game } | { ok: false };
const did = (game: G.Game, done: Done): G.Game => (done.ok ? done.game : game);
/** What this week needs, before anybody sets off. `minds` is a house that cares how its families feel. */
export function guard(game: G.Game, minds: boolean): G.Game {
  if (G.atTheGate(game)) { const [best] = G.couldTalk(game); return minds ? did(game, G.faceThem(game, 'giveIn')) : best ? did(game, G.faceThem(game, 'talk', best)) : game; }
  if (!minds) return game;
  const spare = (cost: number): boolean => game.house.crowns - cost > 2 * wageBill(game.house);
  if (G.unrestNow(game).step && !G.whyNoBarrel(game) && spare(G.barrelCosts(game))) game = did(game, G.standBarrel(game));
  for (const plot of G.toRebuild(game)) if (!G.whyNotRebuild(game, plot) && spare(24)) game = did(game, G.rebuildPlot(game, plot));
  const stop = G.stageNow(game);
  if (!G.raidToday(game) || !stop) return game;
  // Two stay at home, as they would for anything else, and then it is a matter of counting.
  const chance = (g: G.Game): number => G.sidesFor(g, G.raidToday(g)!, G.bestParty(g, stop, 'wagon', ['joust', 'armour', 'bows'])).chance;
  if (chance(game) < 0.8 && spare(G.watchCosts(game))) game = did(game, G.hireWatch(game));
  return chance(game) < 0.35 ? did(game, G.planFor(game, 'hide')) : game;
}

/** What happened to one house: everything counted once, on the morning after. */
export interface Seen { raids: number; won: number; lost: number; hid: number; chances: number[]; steps: number[]; told: number; marched: number; /** Marches nobody was told about in time. There must never be one. */ surprises: number }
export async function survey(seed: number, seasons: number, name: string): Promise<Seen> {
  const { play, PLANS } = await import('./gameBots');
  const s: Seen = { raids: 0, won: 0, lost: 0, hid: 0, chances: [], steps: [0, 0, 0, 0], told: 0, marched: 0, surprises: 0 };
  let day = 0;
  play(seed, seasons, PLANS[name as keyof typeof PLANS], undefined, undefined, { after: () => {}, week: (g) => {
    const turn = turnOf(g.house), { raid, uprising } = g.trouble;
    if (raid?.done && raid.turn === turn - 1) { s.raids++; s[raid.done.how === 'hide' ? 'hid' : raid.done.good ? 'won' : 'lost']++; if (raid.done.how === 'stand') s.chances.push(raid.done.ours - raid.size); }
    s.steps[G.unrestNow(g).step]!++;
    if (uprising && uprising.on !== day) { day = uprising.on; s.told++; if (uprising.on - uprising.told < 4 || uprising.told > turn) s.surprises++; }
    if (G.atTheGate(g)) s.marched++;
    return g;
  } });
  return s;
}

if (process.env['TROUBLE_HOUSES']) {
  const n = Number(process.env['TROUBLE_HOUSES']), seasons = Number(process.env['TROUBLE_SEASONS'] ?? 10), sum = (all: number[]): number => all.reduce((a, b) => a + b, 0);
  console.log(`${n} houses, ${seasons} seasons, for each house\n\n| Plays | Raids | Seen off | Lost | Hidden | Hands to spare | Weeks quiet / muttering / meetings / pitchforks | Told | Marched | Surprises |\n|---|---|---|---|---|---|---|---|---|---|`);
  for (const plan of process.env['TROUBLE_PLANS']?.split(',') ?? ['sensible', 'heavy', 'neglects', 'cruel', 'light', 'ignores']) {
    const all: Seen[] = [];
    for (let i = 0; i < n; i++) all.push(await survey(i * 7919 + 1, seasons, plan));
    const mean = (of: (s: Seen) => number): string => (sum(all.map(of)) / n).toFixed(1), hands = all.flatMap((s) => s.chances);
    console.log(`| ${[plan, mean((s) => s.raids), mean((s) => s.won), mean((s) => s.lost), mean((s) => s.hid), (sum(hands) / Math.max(1, hands.length)).toFixed(1), [0, 1, 2, 3].map((k) => mean((s) => s.steps[k]!)).join(' / '), mean((s) => s.told), mean((s) => s.marched), sum(all.map((s) => s.surprises))].join(' | ')} |`);
  }
}
