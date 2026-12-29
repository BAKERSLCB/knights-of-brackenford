import { describe, expect, it } from 'vitest';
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
