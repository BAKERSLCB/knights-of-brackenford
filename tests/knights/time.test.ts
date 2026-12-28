// How long a season is (src/knights/house/time.ts): every turn has one place in the year, whatever mix of short and long seasons a house has had.
import { describe, expect, it } from 'vitest';
import { dayOf, endOf, fallsNow, seasonAt, seasonsAgo, seasonsSince, startOf, timeOfYear, turnOf, weekAt, weekFor, weeksIn, YEAR } from '../../src/knights/house/time';

const HOUSES = [1, 2, 5];

describe('the year', () => {
  it('goes from a turn to a date and back, with no gap and nothing twice', () => {
    for (const short of HOUSES) {
      let turn = 1;
      for (let season = 1; season <= 9; season++) for (let week = 1; week <= weeksIn({ short, season }); week++, turn++) {
        expect(turnOf({ short, season, week })).toBe(turn);
        expect([seasonAt({ turn, short }), weekAt({ turn, short })]).toEqual([season, week]);
      }
      expect(endOf({ short }, 3)).toBe(startOf({ short }, 4) - 1);
    }
  });
  it('is short once for a new house, and for every season a house had before the tour', () => {
    expect([1, 2, 3].map((season) => weeksIn({ short: 1, season }))).toEqual([YEAR.first, YEAR.weeks, YEAR.weeks]);
    expect([4, 5, 6].map((season) => weeksIn({ short: 5, season }))).toEqual([YEAR.first, YEAR.first, YEAR.weeks]);
  });
  it('keeps everything that comes round once a year to once a year, in order', () => {
    for (const season of [1, 2]) {
      const d = { short: 1, season }, falls = Array.from({ length: YEAR.first }, (_, i) => weekFor(d, i + 1));
      expect(falls).toEqual([...new Set(falls)].sort((a, b) => a - b)); expect(falls[0]).toBe(1); expect(falls[11]).toBeLessThanOrEqual(weeksIn(d));
      for (let n = 1; n <= YEAR.first; n++) expect(Array.from({ length: weeksIn(d) }, (_, i) => i + 1).filter((week) => fallsNow({ ...d, week }, n))).toHaveLength(1);
      const feels = Array.from({ length: weeksIn(d) }, (_, i) => timeOfYear({ ...d, week: i + 1 }));
      expect(feels).toEqual([...feels].sort((a, b) => a - b)); expect(new Set(feels).size).toBe(YEAR.first);
    }
  });
  it('counts whole seasons across the join', () => {
    const at = (season: number, week: number) => dayOf({ short: 1, season, week });
    expect(seasonsSince(at(1, 6).turn, at(2, 5))).toBe(0); expect(seasonsSince(at(1, 6).turn, at(2, 6))).toBe(1); expect(seasonsSince(at(2, 18).turn, at(3, 17))).toBe(0);
    expect(seasonsAgo(at(3, 10), 1)).toBe(at(2, 10).turn); expect(seasonsAgo(at(2, 18), 1)).toBe(at(1, 12).turn);
  });
});
