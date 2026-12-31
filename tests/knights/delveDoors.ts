// Compare door habits on exactly the same holes. Copy this file alone to the older checkout to measure it too.
// DELVE_DOORS=1500 npx vite-node tests/knights/delveDoors.ts
import { DELVE_TUNING as T, startTrip, type Trip } from '../../src/knights/delve';
import { goDown, loreOf, newGame, nextWeek, packFor, remembered, step } from '../../src/knights/game';
import { turnOf } from '../../src/knights/house';
import { party, playOut, THINKS, USUAL, type Habit, type Took } from './delvePlay';
import { signedForGood } from './forGood';

type HabitName = Habit['door'];
type Run = (door: HabitName, care: number, record?: boolean) => Took & { offer?: boolean; deaths?: number };
const seeds = (n: number) => Array.from({ length: n }, (_, i) => 1 + 7 * i);
const mean = (all: number[]): number => all.reduce((n, x) => n + x, 0) / all.length;
const percent = (n: number): string => (100 * n).toFixed(1) + '%';

function compare(label: string, starts: Run[], house = false): void {
  console.log(label, starts.length);
  let reference: Took[] = [];
  const habits: HabitName[] = ['think', 'left', 'rich', 'poor', 'supper', 'any'];
  if ('bell' in T) habits.push('right', 'quiet', 'bell');
  for (const door of habits) {
    // Same stopping choices as best() in delvePlay.ts. Pick one per habit for the whole survey.
    const runs = [-10, -6, -3, 0, 3, 6, 10, 15, 21].map((care) => ({ care, trips: [] as Took[] }));
    for (const play of starts) for (const run of runs) run.trips.push(play(door, run.care));
    const { care, trips, crowns } = runs.map((run) => ({ ...run, crowns: mean(run.trips.map((t) => t.crowns)) }))
      .reduce((a, b) => b.crowns > a.crowns ? b : a);
    if (door === 'think') reference = trips;
    const share = (ok: (t: Took, i: number) => boolean) => percent(trips.filter(ok).length / trips.length);
    const ordered = trips.map((t) => t.crowns).sort((a, b) => a - b), mid = ordered.length >> 1;
    const median = (ordered[mid]! + ordered[(ordered.length - 1) >> 1]!) / 2;
    // Replay the chosen habit through the house, visiting the wall but never opting in.
    const details = house ? starts.map((play, i) => {
      const t = play(door, care, true);
      if (t.crowns !== trips[i]!.crowns || t.floors !== trips[i]!.floors) throw new Error('A visit changed the trip');
      return t;
    }) : [];
    console.log(door.padEnd(7), 'care', care, '| crowns', crowns.toFixed(2),
      '| lost all', share((t) => !t.home), '| floor', mean(trips.map((t) => t.floors)).toFixed(2),
      '| below', share((t) => t.floors > T.black), '| beat reading', share((t, i) => t.crowns > reference[i]!.crowns),
      '| tied', share((t, i) => t.crowns === reference[i]!.crowns), '| median', median,
      '| floors 5/6', trips.filter((t) => t.floors >= T.black + 1).length, trips.filter((t) => t.floors === T.floors).length,
      ...(house ? ['| offers', details.filter((t) => t.offer).length, '| deaths', details.reduce((n, t) => n + t.deaths!, 0)] : []));
  }
}

const n = Number(process.env.DELVE_DOORS ?? 0);
if (n) {
  compare('Lab, three of 55 with a full notebook', seeds(n).map((seed): Run => {
    const t = startTrip({ seed, party: party(USUAL), bag: ['net', 'bandages'] });
    return (door, care) => playOut(t, { ...THINKS, door, care }).took;
  }));
  // Keep the same house, equipment, first notebook and morning. Vary only the seed that digs the hole.
  let game = signedForGood(newGame({ seed: 7000, name: 'Briarwood', colours: 'lastlight-teal' }));
  while (turnOf(game.house) < 17) game = nextWeek(game);
  compare('House, first trip on turn 17', seeds(n).map((seed): Run => {
    const down = goDown({ ...game, house: { ...game.house, seed } }, { ...packFor(game), bag: ['net', 'bandages'] });
    if (!down.ok) throw new Error(down.message);
    const g = down.game, t = g.delve.trip!.now;
    return (door, care, record) => {
      let under = g;
      const visit = (stairs: Trip, doors: Trip): Trip => {
        if (under.delve.trip!.now.floor !== doors.floor) under = step(under, doors);
        under = step(under, stairs);
        return stairs;
      };
      const { took, trip } = playOut(t, { ...THINKS, door, care }, undefined, loreOf(g.delve), undefined, record ? visit : undefined);
      if (!record) return took;
      const end = step(under, trip);
      if (end.house.crowns - g.house.crowns !== took.crowns || end.delve.last?.floor !== took.floors || end.delve.hand?.taken.length) throw new Error('Wrong settlement');
      return { ...took, offer: !!end.delve.hand, deaths: remembered(end).length };
    };
  }), true);
}
