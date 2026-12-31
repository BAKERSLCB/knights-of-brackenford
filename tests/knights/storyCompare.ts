// Compare the paired storyBots files, and exercise actual old save envelopes on the new build.
// STORY_BEFORE=old.jsonl STORY_AFTER=new.jsonl STORY_READ=old npx vite-node tests/knights/storyCompare.ts
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { atLongTable, careers, CHECKS, gameFrom, mayBoast, nextWeek, type Game } from '../../src/knights/game';
import { turnOf } from '../../src/knights/house';
import { decodeSave } from '../../src/knights/save/envelope';
import { storySave } from './storyBots';

function opened(text: string): Game {
  const slot = decodeSave(text, CHECKS);
  if (slot.status !== 'ok') throw new Error(slot.status === 'damaged' ? String(slot.problem) : slot.status);
  const game = gameFrom(slot.saved.sections);
  if (!game) throw new Error('No house');
  return game;
}

function migration(dir: string): void {
  const names = readdirSync(dir).filter((n) => /^s\d+-w\d+\.json$/.test(n));
  assert.ok(names.length, 'No checkpoints');
  let spring = 0;
  for (const name of names) {
    const g = opened(readFileSync(join(dir, name), 'utf8')), { season, week } = g.house;
    assert.equal(name, `s${season}-w${week}.json`);
    assert.equal(g.hall.since, turnOf(g.house));
    assert.ok(careers(g).every((p) => p.years.every((y) => y.season === season && !y.starts)));
    assert.equal(g.delve.hand, undefined);
    assert.equal(atLongTable(g), null);
    assert.equal(mayBoast(g), season > 1 && week === 1);
    if (mayBoast(g)) spring++;
    const reopened = opened(storySave(g));
    assert.deepEqual(reopened, g, name);
    const next = opened(storySave(nextWeek(reopened)));
    assert.equal(turnOf(next.house), turnOf(g.house) + 1);
  }
  console.log(`${names.length} older checkpoints reopened and advanced. ${spring} spring offers.`);
}

interface Report {
  seed: number;
  seasons: { place: number; points: number; crowns: number; knights: number; renown: number; starts: number; events: number }[];
  weeks: number; owing: number; hurtKnightWeeks: number; knightWeeks: number; bytes: number[]; hall?: number[];
}
const sum = (xs: number[]) => xs.reduce((a, x) => a + x, 0);
const mean = (xs: number[]) => Math.round(sum(xs) / xs.length);

function survey(path: string) {
  const runs: Report[] = readFileSync(path, 'utf8').trim().split('\n').map((s) => JSON.parse(s));
  assert.equal(new Set(runs.map((r) => r.seed)).size, runs.length);
  for (const run of runs) { assert.equal(run.seasons.length, 10); assert.equal(run.bytes.length, 10); }
  const years = runs.flatMap((r) => r.seasons), last = runs.map((r) => r.seasons[9]!);
  const bytes = runs.map((r) => r.bytes[9]!), hall = runs.map((r) => r.hall?.[9] ?? 0);
  console.log(path, {
    houses: runs.length, finishes: Array.from({ length: 8 }, (_, i) => years.filter((s) => s.place === i + 1).length),
    points: sum(years.map((s) => s.points)), starts: sum(years.map((s) => s.starts)), events: sum(years.map((s) => s.events)),
    crowns: mean(last.map((s) => s.crowns)), renown: mean(last.map((s) => s.renown)),
    owing: sum(runs.map((r) => r.owing)), weeks: sum(runs.map((r) => r.weeks)),
    hurt: sum(runs.map((r) => r.hurtKnightWeeks)), knightWeeks: sum(runs.map((r) => r.knightWeeks)),
    bytes: mean(bytes), largest: Math.max(...bytes), hall: mean(hall), largestBook: Math.max(...hall),
  });
  return runs.map(({ bytes: _, hall: __, ...play }) => play);
}

const { STORY_READ, STORY_BEFORE, STORY_AFTER } = process.env;
if (STORY_READ) migration(STORY_READ);
if (STORY_BEFORE && STORY_AFTER) {
  const before = survey(STORY_BEFORE), after = survey(STORY_AFTER);
  assert.equal(before.length, after.length);
  for (const [i, old] of before.entries()) assert.deepEqual(after[i], old, `Difference in house ${i + 1}, seed ${old.seed}`);
  console.log('All recorded play measures match.');
}
