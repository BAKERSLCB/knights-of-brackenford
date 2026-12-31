// Reproduce #389 in two fresh processes. Set GEAR_FIRST=1 on the second run only.
// npx vite-node tests/knights/gearReplay.ts
import { createHash } from 'node:crypto';
import { bestAgainst, OLD_SET } from '../../src/knights/armoury';
import type { Game } from '../../src/knights/game';
import { GEAR } from '../../src/match/joust';
import { play, PLANS } from './gameBots';

if (process.env['GEAR_FIRST'] === '1') {
  bestAgainst({
    horse: [OLD_SET.horse], armour: [OLD_SET.armour], shield: [OLD_SET.shield, { kind: 'curved' }],
    lance: GEAR.lance.map((kind) => ({ kind })), saddle: [OLD_SET.saddle],
  }, [OLD_SET], OLD_SET);
}

const weeks = createHash('sha256');
const week = (g: Game): Game => {
  weeks.update(JSON.stringify(g));
  if (g.house.season === 1 && g.house.week === 7) console.log('Aldous in week six', g.armoury.wearing.aldous?.lance);
  return g;
};
const { game, seasons } = play(34, 2, PLANS.sensible, (g) => ({
  ...g, house: { ...g.house, name: 'Briarwood' }, ageing: { ...g.ageing, notices: { torra: 30 } },
}), undefined, { week, after: () => {} });
week(game);
for (const { place, points, crowns, renown } of seasons) console.log({ place, points, crowns, renown });
console.log('Every Monday and the final house', weeks.digest('hex'));
