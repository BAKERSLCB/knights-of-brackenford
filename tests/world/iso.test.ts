import { describe, it, expect } from 'vitest';
import { gridToScreen } from '../../src/world/iso';
import { TILE_W, TILE_H } from '../../src/config';

describe('iso.gridToScreen', () => {
  it('matches the 2:1 projection', () => {
    expect(gridToScreen(0, 0)).toEqual({ x: 0, y: 0 });
    expect(gridToScreen(1, 0)).toEqual({ x: TILE_W / 2, y: TILE_H / 2 });
    expect(gridToScreen(0, 1)).toEqual({ x: -TILE_W / 2, y: TILE_H / 2 });
    expect(gridToScreen(2, 3)).toEqual({
      x: (2 - 3) * (TILE_W / 2),
      y: (2 + 3) * (TILE_H / 2),
    });
  });
});
