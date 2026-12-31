import { describe, expect, it } from 'vitest';
import { trial } from '../../src/labs/knights/fair/archery';
import { chance, gap, play, score, start } from '../../src/labs/knights/fair/archery/rules';
import { SHOOT, TARGETS } from '../../src/labs/knights/fair/archery/tuning';
import { plans, survey } from './fairArcheryBots';

const course = (...calls: number[]) => calls.reduce(play, start(11));

describe('mounted archery at the trial grounds', () => {
  it('shows the rule before the bell and the price of rushing the shutters', () => {
    expect(trial.card(course()).beat).toContain('4 per hit');
    expect(gap(course(1))).toBe(-1);
    const tied = course(1, 2);
    expect(gap(tied)).toBe(0);
    expect(trial.card(tied).prompt).toContain('Shutters opening');
    expect(trial.card(tied).calls[0].hint).toContain('100%');
    expect(gap(play(tied, 0))).toBe(3);
    const win = course(1, 2, 0, 2), rush = course(2, 2, 2, 2);
    expect(trial.card(win).result).toEqual({ title: 'You win by 3 lengths!', detail: 'You 5 + 4×4 = 21   ·   Iri 6 + 3×4 = 18', won: true });
    expect(trial.card(rush).result?.won).toBe(false);
    expect(rush.you).toMatchObject({ hits: 2, pace: 8 });
    expect(score(rush.you)).toBe(16);
    expect(rush.iri).toEqual(win.iri);
    expect(trial.card(course(2, 2, 0, 2)).result?.title).toBe('Dead heat!');
    expect(trial.card(win).calls).toHaveLength(0);
    expect(play(win, 1)).toBe(win);
    expect(play(tied, .5)).toBe(tied);
    expect(play(tied, -1)).toBe(tied);
  });

  it('uses the displayed odds, even in a gust, and the same roll if I try a different pace', () => {
    for (let seed = 1; seed <= 32; seed++) {
      let s = start(seed);
      expect(s.course.map(m => m.target).sort()).toEqual([...TARGETS].sort());
      for (const m of s.course) {
        const calls = trial.card(s).calls, runs = SHOOT.pace.map(pace => play(s, pace));
        SHOOT.pace.forEach((pace, i) => {
          const { you, iri } = runs[i];
          expect(calls[i].hint).toBe('+' + pace + ' pace · ' + chance(m, pace) + '% hit');
          expect(score(you) - score(s.you)).toBe(pace + Number(you.hit) * SHOOT.hit);
          expect(iri).toEqual(runs[0].iri);
          expect(score(iri) - score(s.iri)).toBe(m.rival + Number(iri.hit) * SHOOT.hit);
          if (chance(m, pace) === 100) expect(you.hit).toBe(true);
          if (you.hit) for (const n of SHOOT.pace) if (chance(m, n) >= chance(m, pace)) expect(runs[n].you.hit).toBe(true);
          const cues = trial.sounds!(s, runs[i], i);
          expect(cues.filter(([, name]) => name === 'bowstring')).toHaveLength(2);
          expect(cues.every(([t], j) => t >= 0 && t <= 1 && (!j || t >= cues[j - 1][0]))).toBe(true);
        });
        s = runs[plans.read(m)];
      }
    }
  });

  it('rewards a change of tempo across many draws', () => {
    const read = survey(500, plans.read);
    for (const plan of [plans.hold, plans.canter, plans.gallop]) expect(read.wins).toBeGreaterThan(survey(500, plan).wins + 10);
  });
});
