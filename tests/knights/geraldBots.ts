// GERALD_HOUSES=48 npx vite-node tests/knights/geraldBots.ts
// Run real careers, counting even the days the house stayed at home. Then pair each
// entered field with a debut and an ordinary scarred bear, same kit and dice. The
// eight choose their own plans against each. Neither rehearsal changes the career.
import { bellRecord, nextGerald } from '../../src/knights/beasts';
import { beastAt, currentPen, type PenDay } from '../../src/knights/tourney';
import { openGate } from '../../src/knights/tourney/beasts';
import { play, PLANS } from './gameBots';

const tally = () => ({ days: 0, unbeaten: 0, won: 0, mauled: 0, oursWon: 0, oursFirst: 0 });
function add(t: ReturnType<typeof tally>, { me, places }: PenDay): void {
  if (!me || !places) throw new Error('No result for the bot');
  t.days++;
  if (!places[0]!.won) t.unbeaten++;
  if (places[0]!.id === me) t.oursFirst++;
  for (const p of places) {
    if (p.won) t.won++;
    if (p.won && p.id === me) t.oursWon++;
    if (p.mauled) t.mauled++;
  }
}
const houses = Number(process.env.GERALD_HOUSES);
if (houses > 0) {
  const seasons = [2, 3, 4, 5].map((season) => ({
    season, appears: 0, retires: 0, entered: 0, debut: tally(), bear: tally(),
  }));
  let returns = 0, retired = 0, enteredTwice = 0;
  for (let i = 0; i < houses; i++) {
    const { game } = play(7000 + i * 7919, 5, PLANS.sensible, undefined, undefined, {
      week: (g) => g,
      after: (c) => {
        const { season, seed } = c.offer, pen = currentPen(c);
        if (!pen || season < 2) return;
        const row = seasons[season - 2]!;
        const bear = { kind: 'bear', mood: 'scarred' } as const;
        add(row.debut, openGate({ ...pen, beast: beastAt({ season, seed, beast: { ...bear, gerald: nextGerald()! } }) }));
        add(row.bear, openGate({ ...pen, beast: beastAt({ season, seed, beast: bear }) }));
      },
    });
    const days = game.competitions.gerald?.days ?? [];
    if (days.length > 1) returns++;
    if (bellRecord(days).losses) retired++;
    if (days.filter((d) => d.field.some((b) => b.ours)).length > 1) enteredTwice++;
    for (const day of days) {
      const row = seasons[day.season - 2]!;
      row.appears++;
      if (day.field.some((b) => b.result === 'bowed')) row.retires++;
      if (day.field.some((b) => b.ours)) row.entered++;
    }
    if ((i + 1) % 8 === 0 || i + 1 === houses) {
      console.log(JSON.stringify({ houses: i + 1, returns, retired, enteredTwice, seasons }));
    }
  }
}
