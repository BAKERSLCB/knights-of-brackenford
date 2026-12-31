import { describe, expect, it } from 'vitest';
import { trial } from '../../src/labs/knights/fair/pig';
import { play, start, way } from '../../src/labs/knights/fair/pig/rules';
import { PEN } from '../../src/labs/knights/fair/pig/tuning';
import { plans, survey } from './fairPigBots';

const { left, right, block } = PEN;
const pen = (...calls: number[]) => calls.reduce(play, start(11));

describe('the greased pig trial', () => {
  it('lets the better angle settle two correct dives', () => {
    expect(trial.card(pen()).prompt).toBe('Snout right. Ears flick!');
    expect(pen(left).first).toBe('pip');
    expect(pen(right).first).toBe('bram');
    const catchHer = pen(left, left), tooLate = pen(right, left);
    expect(catchHer).toMatchObject({ both: true, winner: 'pip' });
    expect(tooLate).toMatchObject({ both: true, winner: 'bram' });
    expect(trial.card(catchHer).result?.won).toBe(true);
    expect(trial.card(tooLate).result?.detail).toContain('Bram got there first');
    expect(tooLate.dashes).toEqual(catchHer.dashes);
  });

  it('can force one more run and still lose to the pig', () => {
    const behind = pen(right);
    expect(trial.card(behind).calls[block].label).toBe('Block Bram');
    const last = play(behind, block);
    expect(last.first).toBe('pip');
    expect(play(last, block)).toBe(last);
    expect(play(last, right).winner).toBe('pip');
    const miss = play(last, left);
    expect(miss.winner).toBe('pig');
    expect(trial.card(miss).result?.title).toBe('The pig wins!');
    expect(trial.card(miss).calls).toHaveLength(0);
    expect(play(miss, right)).toBe(miss);
    const good = pen(left);
    expect(play(good, block)).toBe(good);
    expect(play(good, 7)).toBe(good);
  });

  it('hides an unreadable feint in the words too', () => {
    const s = play(start(12), left);
    expect(s.first).toBe('pip');
    expect(trial.card(s).prompt).toBe('Snout right. Straw hides her ears.');
    expect(trial.card(s).calls[block].label).toBe('Block Bram');
    const last = play(s, block);
    expect(last.dashes[last.turn].straw).toBe(false);
    expect(way(last.dashes[last.turn])).toBe(1);
  });

  it('rewards a read and a block over following the snout or guessing', () => {
    const count = 500;
    expect(survey(count, plans.ears).pip).toBe(count);
    for (const plan of [plans.nose, plans.guess]) {
      const { pip, bram, pig } = survey(count, plan);
      expect(pip).toBeLessThan(count / 2);
      expect(bram).toBeGreaterThan(count / 4);
      expect(pig).toBeGreaterThan(count / 8);
    }
  });
});
