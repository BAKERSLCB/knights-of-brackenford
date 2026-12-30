// Whoever holds a castle at a stage is better at it than on any other day, and nobody else is.
import { describe, expect, it } from 'vitest';
import { newGame, rivalsOf } from '../../src/knights/game';
import { HOLDING, rating, stageDraw, TOUR, type CompetitionId, type Offer } from '../../src/knights/tourney';

const game = newGame({ seed: 5, name: 'House Test', colours: 'dragon' }), rivals = rivalsOf(game);
const offer = (competition: CompetitionId): Offer => ({ id: 'x', competition, season: 2, week: 8, seed: 3, stage: { id: 's2-w8', host: 'emerald', no: 1, of: 2 } });
const stats = (e: { stats: object }): number[] => Object.values(e.stats) as number[];

describe('a castle at a stage', () => {
  const field = stageDraw(offer('castle'), [], rivals, 'dragon'), melee = stageDraw(offer('melee'), [], rivals, 'dragon');
  it('is held by riders who are better for the day, and by locals who are not', () => {
    let seen = 0;
    for (const e of field) {
      const own = rivals.flatMap((h) => h.riders).find((r) => r.id === e.id), elsewhere = melee.find((o) => o.id === e.id);
      if (own && elsewhere) { seen++; expect(stats(e)).toEqual(stats(elsewhere).map((n) => Math.min(99, n + TOUR.holds))); }
    }
    expect(seen).toBeGreaterThan(10);
  });
  it('doesn’t leave a house’s best jouster at home, if it has six', () => {
    const six = rivals.filter((h) => h.riders.length === 6), brought = six.filter((h) => { const best = h.riders.reduce((a, b) => (rating(b) > rating(a) ? b : a)); return field.some((e) => e.id === best.id); });
    expect(six.length).toBeGreaterThan(3); expect(brought.length).toBeGreaterThan(six.length / 2);
  });
  it('says so on the page, with the number the day uses', () => expect(HOLDING(TOUR.holds)).toContain(`${TOUR.holds} points better`));
});
