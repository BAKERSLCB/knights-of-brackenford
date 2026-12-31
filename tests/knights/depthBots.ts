// The golden shovel over full careers. Same first four, signed for good, otherwise leave the house
// to itself. DEPTH_HOUSES=24 npx vite-node tests/knights/depthBots.ts
import { deepestOf, goDown, loreOf, newGame, nextWeek, packFor, step, whyNotDown, type DepthYear, type Game } from '../../src/knights/game';
import { playOut, THINKS } from './delvePlay';
import { signedForGood } from './forGood';

export const briarwood = (seed: number): Game => signedForGood(newGame({ seed, name: 'Briarwood', colours: 'lastlight-teal' }));
export function takeTrip(game: Game): Game {
  const down = goDown(game, { ...packFor(game), bag: ['net', 'bandages'] });
  if (!down.ok) throw new Error(down.message);
  const trip = playOut(down.game.delve.trip!.now, THINKS, undefined, loreOf(down.game.delve)).trip;
  return step(down.game, trip);
}

export function seasons(seed: number, until: number): DepthYear[] {
  let game = briarwood(seed);
  const books: DepthYear[] = [];
  while (game.house.season <= until) {
    const season = game.house.season;
    if (whyNotDown(game) === null) game = takeTrip(game);
    game = nextWeek(game);
    if (season >= 2 && game.house.week === 1) books.push(game.delve.depths!.winter!);
  }
  return books;
}

const count = Number(process.env['DEPTH_HOUSES']);
if (count) {
  const you = briarwood(7000).house.colours, years = Array.from({ length: count }, (_, i) => seasons(7000 + 7919 * i, 10)).flat();
  const holders = years.map(deepestOf), claim = holders.filter((w) => w.some((t) => t.house === you));
  const floors = (list: number[]) => Array.from({ length: 7 }, (_, i) => list.filter((f) => f === i).length);
  console.log({ years: years.length, win: claim.filter((w) => w.length === 1).length, share: claim.filter((w) => w.length > 1).length,
    ties: holders.filter((w) => w.length > 1).length, winningFloors: floors(holders.map((w) => w[0]?.floor ?? 0)) });
  for (const us of [true, false]) {
    const trips = years.flatMap((y) => y.trips).filter((t) => us === (t.house === you));
    console.log({ us, trips: trips.length, stayedHome: years.length * (us ? 1 : 7) - trips.length, scores: floors(trips.map((t) => t.out === 'home' ? t.floor : 0)) });
  }
}
