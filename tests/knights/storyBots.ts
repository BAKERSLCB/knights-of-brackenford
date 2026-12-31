// A matched career check for the season stories. Use the same gameBots plan and seeds on both revisions.
// STORY_HOUSES=24 npx vite-node tests/knights/storyBots.ts > results.jsonl
// STORY_SAVES=e2e-output/old also writes checkpoints from the first house to try on the newer game.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CHECKS, gameFrom, saveOf, type Game } from '../../src/knights/game';
import { whereabouts } from '../../src/knights/house';
import { decodeSave, encodeSave } from '../../src/knights/save/envelope';
import { play, PLANS } from './gameBots';

/** A real slot, using a fixed date and revision so only the contents can change its size. */
export function storySave(g: Game, omit: string[] = [], savedAt = 1): string {
  const { summary, sections } = saveOf(g);
  for (const key of omit) delete sections[key];
  const text = encodeSave({ summary, revision: 1, savedAt }, new Map(Object.entries(sections).map(([id, section]) => [id, JSON.stringify(section)])));
  const decoded = decodeSave(text, CHECKS);
  if (decoded.status !== 'ok' || !gameFrom(decoded.saved.sections)) throw new Error(`Bad save for ${g.house.seed} in season ${summary.season} week ${summary.week}: ${decoded.status === 'damaged' ? decoded.problem : decoded.status}`);
  return text;
}

function report(seed: number, checkpoints?: string): void {
  let hurt = 0, career = 0;
  const bytes: number[] = [], hall: number[] = [];
  const observe = (g: Game): Game => {
    const { season, week, knights } = g.house;
    if (week === 1 || (checkpoints && (season === 1 || season === 2))) {
      const text = storySave(g);
      if (week === 1 && season > 1) {
        bytes.push(Buffer.byteLength(text));
        const sections = JSON.parse(text).sections;
        hall.push(sections.hall ? Buffer.byteLength(JSON.stringify(sections.hall)) : 0);
      }
      if (checkpoints) writeFileSync(join(checkpoints, `s${season}-w${week}.json`), text);
    }
    if (season <= 10) {
      career += knights.length;
      hurt += knights.filter((k) => whereabouts(g.house, k.id).at === 'hurt').length;
    }
    return g;
  };
  const c = play(seed, 10, PLANS.sensible, undefined, undefined, { week: observe, after: () => {} });
  observe(c.game);
  const seasons = c.seasons.map(({ place, points, crowns, knights, renown }, i) => {
    const entries = c.rode.filter((e) => e.season === i + 1);
    return { place, points, crowns, knights, renown, starts: entries.length, events: new Set(entries.map((e) => e.event)).size };
  });
  console.log(JSON.stringify({ seed, seasons, weeks: c.weeks, owing: c.owing, hurtKnightWeeks: hurt, knightWeeks: career, bytes, hall }));
}

if (process.env['STORY_HOUSES']) {
  const saves = process.env['STORY_SAVES'], from = Number(process.env['STORY_FROM'] ?? 0);
  if (saves) mkdirSync(saves, { recursive: true });
  for (let i = 0; i < Number(process.env['STORY_HOUSES']); i++) report(7000 + (from + i) * 7919, i === 0 ? saves : undefined);
}
