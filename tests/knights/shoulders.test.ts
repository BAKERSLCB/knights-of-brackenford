import { describe, expect, it } from 'vitest';
import { FRAMES, kit } from '../../src/art/knights/body';
import { gesturePose } from '../../src/art/knights/gesture';
import { livery } from '../../src/art/knights/palette';
import { solveArm } from '../../src/art/knights/shoulders';
import { KNIGHTS, KNIGHT_IDS } from '../../src/art/knights/roster';
import { measuredFigure, spriteKey } from '../../src/art/knights/sprite';
import { makeRecruit } from '../../src/knights/people';

describe('moving shoulders', () => {
  it('lifts the pauldron with the glove and carries the blow forward', () => {
    const frame = FRAMES.heavy;
    const high = solveArm('bram', 'victory', 0.24, frame, [0, 0], [-13, -9], false);
    const low = solveArm('bram', 'idle', 0, frame, [0, 0], [-7, 10], false);
    expect(high.pivot[1]).toBeLessThan(low.pivot[1] - 3);
    expect(high.roll).not.toBe(low.roll);
    expect(solveArm('bram', 'attack', 0.5, frame, [0, 0], [16, 3], false).pivot[0]).toBeGreaterThan(4);
  });
  it('fits each arm between the shoulder and the authored grip, including recruits', () => {
    for (const who of [...KNIGHT_IDS.map((id) => KNIGHTS[id]), ...Array.from({ length: 16 }, (_, i) => makeRecruit(i + 1))]) {
      const frame = kit(who, livery(who.house)).f;
      for (const moment of ['victory', 'prepare', 'defeat'] as const)
        for (let i = 0; i < 8; i++) {
          const pose = gesturePose(who.id, who, moment, i, false);
          for (const far of [false, true]) {
            const hand = far ? pose.far : pose.near;
            const { pivot, elbow } = solveArm(pose.motion?.style ?? 'standard', moment, i / 8, frame, [0, 0], hand, far);
            for (const end of [pivot, hand]) expect(Math.hypot(end[0] - elbow[0], end[1] - elbow[1])).toBeLessThanOrEqual(frame.arm + 0.0001);
          }
        }
    }
  });
  it('keeps running, walking and the melee sidearm distinct in the frame cache', () => {
    const s = { knight: 'cael', house: 'emerald', mode: 'foot', state: 'walk', frame: 2 } as const;
    const specs = [s, { ...s, running: true }, { ...s, sidearm: true }];
    expect(new Set(specs.map(spriteKey)).size).toBe(3);
    expect(new Set(specs.map((x) => measuredFigure(KNIGHTS.cael, x).pixels.data.join())).size).toBe(3);
  });
});
