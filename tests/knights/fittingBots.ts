// The wall, passed by every time, and the same two seasons ridden with and without each fitting.
//   WALL_HOUSES=1000 FITTED_KNIGHTS=2500 npx vite-node tests/knights/fittingBots.ts
import { FITTINGS, type Fitting } from '../../src/art/knights/roster';
import { plainKit } from '../../src/knights/armoury';
import { DELVE_HOUSE_TUNING, startTrip, type Trip } from '../../src/knights/delve';
import { loreOf, newGame, seedOf, step, wallIn } from '../../src/knights/game';
import { learn } from '../../src/knights/house/knight';
import { diceFor } from '../../src/knights/quests/dice';
import { anyFoot } from '../../src/knights/pairs';
import { asFitted, birthday, fittedStats, learns, makeRecruit, type Recruit } from '../../src/knights/people';
import { branch } from '../../src/knights/people/roll';
import { SPORTS, type Entrant } from '../../src/knights/tourney';
import { bagFor, party, playOut, THINKS, USUAL } from './delvePlay';

/** One trip a season for the nine seasons after the first. Hold the party steady to isolate changes to the wall.
 *  Each house starts with an empty notebook and learns as it goes. Nobody presses Reach in. */
export function walls(houses: number, trips = houses * 9): { offered: number; lost: number; histogram: number[] } {
  let offered = 0, lost = 0, played = 0;
  const histogram = Array<number>(10).fill(0), base = newGame({ seed: 7, name: 'Soup', colours: 'lastlight-teal' });
  const knights = base.house.knights.slice(0, 3).map((k) => ({ ...k, age: 21 }));
  const people = party(USUAL).map((p, i) => ({ ...p, id: knights[i]!.id, name: knights[i]!.name, house: base.house.colours }));
  for (let i = 0; i < houses; i++) {
    let count = 0, g = base;
    for (let season = 2; season <= 10 && played < trips; season++, played++) {
      const house = { ...base.house, knights, seed: 7000 + 7919 * i, season, week: 5 }, seed = seedOf({ house }), t = startTrip({ seed, party: people, bag: bagFor(seed) });
      g = { ...base, house, delve: { ...g.delve, season, trip: { before: t, now: t } } };
      const record = (n: Trip, doors: Trip): void => {
        if (g.delve.trip!.now.floor !== n.floor) g = step(g, doors);
        g = step(g, n);
        if (wallIn(g)) count++;
      };
      const { trip } = playOut(t, THINKS, record, loreOf(g.delve));
      if (g.delve.trip) g = step(g, trip);
      if (g.delve.hand?.taken.length || g.house.knights.some((k) => k.look.fitted || k.look.bandaged)) lost++;
    }
    offered += count;
    histogram[count]!++;
  }
  return { offered, lost, histogram };
}

const asEntrant = (r: Recruit, house: Entrant['house']): Entrant => ({
  id: r.id, name: r.name, house, stats: r.stats, order: r.order, traits: r.traits, kit: plainKit(r.seed, r.id, r.mount.coat), foot: anyFoot(branch(r.seed, 'foot')),
});

const win = (sport: 'foot' | 'joust', seed: number, left: Entrant, right: Entrant): number => {
  if (sport === 'foot') return Number(SPORTS.foot.result(SPORTS.foot.play(SPORTS.foot.start(seed, [left, right])))!.winner === 'left');
  let j = SPORTS.joust.start(seed, [left, right]);
  while (!j.verdict) j = SPORTS.joust.play(j);
  return Number(j.verdict.winner === 'left');
};

/** Paired trials, eight different opponents per season for two seasons. Repeat each contest with and without each fitting.
 *  The same age, gear, dice and opponents. Also run without the one-off XP, to measure the fittings on their own. */
export function results(n: number, from = 1, xp = true): Record<'foot' | 'joust', Record<Fitting | 'plain', number>> {
  const zero = { plain: 0, hook: 0, iron: 0, ladle: 0 }, counts = { foot: { ...zero }, joust: { ...zero } };
  for (let i = from; i < from + n; i++) {
    const seed = 7919 * i;
    let knight = makeRecruit(seed, { tier: 'solid' });
    const changed = { ...knight, xp: 0, stats: fittedStats(knight.stats), ceilings: fittedStats(knight.ceilings) };
    let fittedKnight = xp && learns(knight.age) ? learn(changed, DELVE_HOUSE_TUNING.wall.xp, diceFor(seed, 17, `xp:fitting:${knight.id}`)).knight : changed;
    for (let season = 0; season < 2; season++) {
      const left = asEntrant(knight, 'lastlight-teal');
      for (let day = 0; day < 8; day++) {
        const at = seed + season * 8 + day + 1, right = asEntrant(makeRecruit(at, { tier: 'solid' }), 'dragon');
        for (const sport of ['joust', 'foot'] as const) {
          counts[sport].plain += win(sport, at, left, right);
          for (const fitted of FITTINGS) {
            const stats = asFitted(sport, fittedKnight.stats, { fitted });
            counts[sport][fitted] += win(sport, at, { ...left, fitted, stats }, right);
          }
        }
      }
      knight = birthday(knight, branch(seed, 'birthday')).who;
      fittedKnight = birthday(fittedKnight, branch(seed, 'birthday')).who;
    }
  }
  return counts;
}

const houses = Number(process.env['WALL_HOUSES'] ?? 0), knights = Number(process.env['FITTED_KNIGHTS'] ?? 0);
if (houses) console.log('Walls in ten seasons', houses, walls(houses));
if (knights) console.log('Wins out of', knights * 16, results(knights, Number(process.env['FITTED_FROM'] ?? 1), process.env['FITTED_XP'] !== '0'));
