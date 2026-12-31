// A phone can be put down for a night or a season. Its clock has no seat at the table.
import { describe, expect, it } from 'vitest';
import { CHECKS, gameFrom, newGame, nextWeek, saveOf, seasonTable, type Game } from '../../src/knights/game';
import { HouseSaves } from '../../src/knights/save';
import { readHouseFile } from '../../src/knights/ui/houseFile';
import { reminderFor } from '../../src/knights/ui/reminder';
import { installLocks } from '../helpers/writerLocks';
import { oldSeason } from './onTour';
import { storySave } from './storyBots';
import { careerSaves, gooseSave, graveSave, rescueSave } from './storySaves';

const hour = 60 * 60 * 1000, yesterday = Date.UTC(2026, 11, 30, 23, 59), today = yesterday + 24 * hour;
const back = (g: Game) => reminderFor(g, yesterday, today);
const fresh = (seed: number) => newGame({ seed, name: 'Briarwood', colours: 'lastlight-teal' });

describe('a reminder beside the village notice', () => {
  it('stays quiet for the opening four weeks and until a real break, even at midnight', () => {
    let g = fresh(3);
    for (let turn = 1; turn <= 4; turn++, g = nextWeek(g)) expect(back(g)).toBeNull();
    expect(g.house.week).toBe(5);
    for (const then of [undefined, NaN, Infinity, -1, 0, today + hour, today, today - 8 * hour + 1]) expect(reminderFor(g, then, today)).toBeNull();
    expect(reminderFor(g, yesterday, yesterday + 2 * 60 * 1000)).toBeNull();
    expect(reminderFor(g, yesterday, NaN)).toBeNull();
    const us = seasonTable(g).find((r) => r.house === g.house.colours)!;
    expect(us).toMatchObject({ place: 8, points: 0 });
    expect(reminderFor(g, today - 8 * hour, today)).toMatchObject({ result: 'Briarwood is 8th with 0 points.', care: '', next: { screen: 'stage' } });
  });

  it('uses the actual party, return date and named next host, even on an older house', () => {
    const g = gooseSave(false);
    expect(back(g)).toEqual({
      result: 'Pip came back without the goose.', care: 'Pip is hurt. Fit in week 10.',
      next: { screen: 'stage', text: 'Plan for week 8' }, when: 'Lord Grubb’s stage',
    });
    const plain = JSON.parse(storySave(g, ['hall', 'boast', 'longTable'])).sections;
    expect(back(gameFrom(plain)!)).toEqual(back(g));
    expect(back(gooseSave())).toMatchObject({ result: 'Cael, Pip and Torra brought the goose home.', care: '' });
    const later = nextWeek(g);
    expect(back(later)).toMatchObject({ next: { screen: 'stage', text: 'Plan this week' }, when: 'Lord Grubb’s stage' });
    expect(back(nextWeek(nextWeek(later)))?.care).toBe('');
  });

  it('reports only current people and real placings, even when there was no tour', () => {
    const start = oldSeason(fresh(7));
    let g = start;
    while (g.house.week < 5) g = nextWeek(g);
    expect(back(g)).toMatchObject({ result: '', care: '' });
    const hurt = { torra: 14, pip: 5, somebodyElse: 12 };
    expect(back({ ...g, house: { ...g.house, hurt } })?.care).toBe('Torra is hurt. Fit in week 2 next season.');
  });

  it('gives the saved choice the whole screen and remembers only settled results', () => {
    const story = careerSaves();
    for (const g of [story.wall, story.taken, story.home, story.lists, story.supper, story.vote, story.honour, story.farewell, rescueSave(), graveSave()]) {
      const before = JSON.stringify(g);
      expect(back(g)).toBeNull();
      expect(JSON.stringify(g)).toBe(before);
    }
    expect(back(story.press)?.result).toBe("Torra won the Champions' Joust.");
    expect(back(story.hall)?.result).toBe('Last season · 8th with 10 points.');
  });

  it('uses the selected save, never a different slot or the old date in an imported file', async () => {
    installLocks();
    const kept = new Map([['brackenford-save-1-a', storySave(gooseSave(false), [], yesterday)]]);
    const storage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); }, removeItem: (k: string) => { kept.delete(k); } };
    const saves = new HouseSaves({ checks: CHECKS, storage: () => storage, now: () => today });
    const file = await readHouseFile(new Blob([storySave(gooseSave(), [], yesterday)]));
    if (!file.ok) throw new Error(file.message);
    const made = await saves.start(2, file.change);
    if (!made.ok) throw new Error(made.message);
    made.house.close();
    const before = new Map(kept);
    const read = async (slot: 1 | 2, now: number) => {
      const r = await saves.open(slot);
      if (!r.ok) throw new Error(r.message);
      const note = reminderFor(gameFrom(r.sections)!, r.lastPlayed, now);
      r.house.close();
      return note;
    };
    expect(await read(2, today)).toBeNull();
    expect((await read(1, today))?.care).toContain('Pip');
    expect((await read(2, today + 24 * hour))?.care).toBe('');
    expect(kept).toEqual(before);
  });

  it('leaves the entire seeded house and its next week identical after repeated returns', () => {
    for (const seed of [3, 7000]) {
      let g = fresh(seed);
      for (let i = 0; i < 12; i++) {
        const before = JSON.stringify(saveOf(g)), next = nextWeek(g);
        expect(back(g)).toEqual(back(g));
        expect(JSON.stringify(saveOf(g))).toBe(before);
        expect(nextWeek(g)).toEqual(next);
        g = next;
      }
    }
  });
});
