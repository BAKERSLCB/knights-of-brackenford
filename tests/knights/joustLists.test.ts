import { describe, expect, it } from 'vitest';
import { fieldOf } from '../../src/knights/joust/fields';
import { LOOKS, sideIn } from '../../src/knights/joust/fields/underfoot';
import { applause } from '../../src/knights/joust/lists';

describe('the side-on gallery', () => {
  const blocks = [-216, -72, -24, 24, 72, 216];
  const pose = (elapsed: number) => blocks.map(x => applause(elapsed, x));

  it('waits for the sound cue, then rises outwards from the middle', () => {
    expect(pose(-1)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(pose(90)).toEqual([0, 0, 1, 1, 0, 0]);
    expect(pose(200)).toEqual([0, 1, 2, 2, 1, 0]);
    expect(pose(530)).toEqual([2, 2, 2, 2, 2, 2]);
    expect(pose(1800)).toEqual([0, 0, 0, 0, 0, 0]);
  });
});

describe('the ground from the stands', () => {
  it('lays the day\'s ground, and hands back the same picture so the stands are painted once', () => {
    const { side } = fieldOf('quarterday');
    expect(sideIn(side)).toBe(side);
    expect(sideIn(side, 'mud').lane).toEqual(LOOKS.mud.lane);
    expect(sideIn(side, 'mud')).toBe(sideIn(side, 'mud'));
    expect(sideIn(side, 'sun')).not.toBe(sideIn(side, 'mud'));
  });
});
