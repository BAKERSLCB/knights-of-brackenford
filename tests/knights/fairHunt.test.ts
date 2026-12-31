import { describe, expect, it } from 'vitest';
import { play, start, turn } from '../../src/labs/knights/fair/hunt/rules';
import { card } from '../../src/labs/knights/fair/hunt/words';
import { huntSurvey } from './fairHuntBots';

const run = (seed: number, ...calls: number[]) => calls.reduce(play, start(seed));
describe('The Great Hunt', () => {
  it('lets preparation, the path and the final call change the winner on one trail', () => {
    const tree = run(9, 1, 2, 0);
    expect(turn(tree).tell).toEqual('charge');
    expect(card(tree).prompt).toContain('charging');
    expect(play(tree, 2).finish?.winner).toBe('pip');
    expect(play(tree, 1).finish?.winner).toBe('torra');
    expect(run(9, 0, 2, 0, 2).finish?.winner).toBe('torra');
    expect(run(9, 0, 3, 0, 1).finish?.winner).toBe('boar');
    expect(run(11, 0, 0, 0, 0).finish?.winner).toBe('boar');
    expect(run(11, 0, 0, 0, 1).finish?.winner).toBe('pip');
    expect(run(9, 1, 2, 0)).toEqual(tree);
  });
  it('gives a desperate chance if the ribbon is beyond normal reach, and no free net', () => {
    const tied = run(9, 0, 2, 0);
    expect(turn(tied).outOfReach).toBe(true);
    expect(card(tied).calls[3]!.label).toBe('Wild dive');
    expect(play(tied, 3).finish).toBeDefined();
    const noNet = run(11, 0, 0, 0);
    expect(play(noNet, 2)).toBe(noNet);
    expect(play(noNet, 3)).toBe(noNet);
    const ready = run(11, 2);
    expect(play(ready, 2)).toBe(ready);
    const over = play(noNet, 1);
    expect(play(over, 0)).toBe(over);
    expect(card(over).calls).toEqual([]);
  });
  it('shows actual reach against a charge even without the net', () => {
    const s = run(3, 0, 0, 1);
    expect(card(s).calls[1]?.hint).toBe('+2 reach');
    expect(play(s, 1).finish).toMatchObject({ winner: 'pip', effort: 2 });
  });
  it('every legal path finishes in four calls, without changing earlier states', () => {
    for (let seed = 1; seed <= 30; seed++) {
      let draw = [start(seed)];
      for (let i = 0; i < 4; i++) draw = draw.flatMap((s) => {
        Object.freeze(s);
        return card(s).calls.flatMap((call, index) => call.blocked ? [] : [play(s, index)]);
      });
      expect(draw.length).toBeGreaterThan(50);
      expect(draw.every((s) => s.finish && card(s).result?.won === (s.finish.winner === 'pip'))).toBe(true);
    }
  });
  it('reading the tracks beats always grabbing, but does not always work', () => {
    const survey = huntSurvey(1000);
    const reading = survey.find((row) => row.plan === 'read tracks')!;
    expect(reading.pip).toBeGreaterThan(survey.find((row) => row.plan === 'grab')!.pip);
    expect(reading.pip).toBeLessThan(1000);
    expect(survey.every(({ pip, torra, boar }) => pip + torra + boar === 1000)).toBe(true);
  });
});
