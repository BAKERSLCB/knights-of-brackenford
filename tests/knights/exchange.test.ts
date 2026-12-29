import { describe, expect, it } from 'vitest';
import type { PixelBuffer } from '../../src/art/pixel';
import { COMBAT_SIZE, combatAnchors, combatArt } from '../../src/art/knights/combatArt';
import { combatPose, type Exchange } from '../../src/art/knights/combatPose';
import { measureExchange } from '../../src/art/knights/exchange';
import { KNIGHTS, type Figure } from '../../src/art/knights/roster';
import { makeRecruit } from '../../src/knights/people/recruit';

const cast = [...Object.values(KNIGHTS), ...Array.from({ length: 32 }, (_, i) => makeRecruit(i))];
const moves: Exchange[] = ['strike', 'block', 'parry', 'bash', 'duck'];

function fighter(who: Figure, move: Exchange, attacking: boolean) {
  const pose = combatPose(who, move, attacking, 0);
  return { art: combatArt(who, 'dragon', pose), ...combatAnchors(who, pose), who };
}

// A point on the geometric tip can fall just outside the last opaque pixel.
function painted(art: PixelBuffer, x: number, y: number) {
  for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) {
    for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) {
      if (art.get(i + COMBAT_SIZE.x, j + COMBAT_SIZE.y).alpha) return true;
    }
  }
  return false;
}

describe('meeting distance in a melee', () => {
  it.each(moves)('aligns both painted figures at the %s cue across builds and kits', move => {
    const attackers = cast.filter(k => move !== 'bash' || k.look.shield).map(k => fighter(k, move, true));
    const defenders = cast.filter(k => move !== 'block' || k.look.shield).map(k => fighter(k, move, false));
    for (const a of attackers) for (const b of defenders) {
      const { reach, contact: [x, y] } = measureExchange(a.who, b.who, move);
      expect(Number.isInteger(reach)).toBe(true);
      expect(painted(a.art, x, y)).toBe(true);
      // Mirror only after moving the defender to their mark.
      expect(painted(b.art, reach - x, y)).toBe(move !== 'duck');
      if (move === 'duck') {
        expect(reach - a.head[0] - b.head[0]).toBeGreaterThan(35);
        expect(y).toBeLessThan(b.head[1] - 20);
      }
      if (move === 'bash') expect(x - a.guard[0]).toBeGreaterThanOrEqual(7);
      if (move === 'block') expect(reach - x - b.guard[0]).toBeGreaterThanOrEqual(6.5);
    }
  });
});
