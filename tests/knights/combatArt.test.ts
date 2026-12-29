import { describe, expect, it } from 'vitest';
import { dressed } from '../../src/art/knights/arms';
import { drawKnight, gloveMaterial, kit, sidearm } from '../../src/art/knights/body';
import { Brush } from '../../src/art/knights/brush';
import { COMBAT_SIZE, combatAnchors, combatArt, combatEdge } from '../../src/art/knights/combatArt';
import { poseAt, type Pose } from '../../src/art/knights/pose';
import { KNIGHTS, type Figure } from '../../src/art/knights/roster';
import { makeRecruit } from '../../src/knights/people/recruit';

const { w, h, x, y } = COMBAT_SIZE;
const recruits = Array.from({ length: 32 }, (_, i) => makeRecruit(i));
const plate: Figure = {
  ...recruits[1],
  look: { ...recruits[1].look, pattern: 'checks', armour: 'plate', made: { shield: 2, armour: 1 } },
};
const cast: Figure[] = [
  ...Object.values(KNIGHTS), ...recruits, plate,
  { ...plate, look: { ...plate.look, weapon: 'spear' } },
  { ...plate, look: { ...plate.look, weapon: 'net' } },
];

describe('close combat art', () => {
  it('keeps the whole weapon in front of the cuff with just a closed fist covering the grip', () => {
    // Swing across the body, then extend. Include the heavy axe turning back across the elbow.
    const sweep: Pose[] = [
      { ...poseAt('slash', 3, false), near: [-10, -10], aim: 44, lean: 28 },
      { ...poseAt('slash', 4, false), aim: -12 },
    ];
    for (const figure of cast) for (const pose of sweep) {
      const colours = dressed('emerald', figure.look.pattern), k = kit(figure, colours);
      const base = new Brush(w, h, x, y);
      const { hand, head, guard, far } = drawKnight(base, figure, colours, { ...pose, held: 'none' });
      if (figure.look.shield) expect(guard).toEqual([far[0] + 2, far[1]]);
      const at = combatAnchors(figure, pose);
      expect(at).toMatchObject({ hand, head, guard });
      // Compare the entire picture against a fully exposed weapon on the same
      // unarmed knight. Even when the blade crosses a face or badge, only the
      // small disc of the fist and its one-pixel outline can differ.
      base.at(...hand, pose.aim, () => sidearm(base, k));
      const art = combatArt(figure, 'emerald', pose);
      const cx = x + hand[0], cy = y + hand[1];
      const shell = gloveMaterial(k);
      let changed = 0, stray = 0, exposed = 0;
      for (let i = 0; i < w * h; i++) {
        const px = i % w, py = Math.floor(i / w);
        const pixel = art.get(px, py);
        const d = Math.hypot(px + .5 - cx, py + .5 - cy);
        if (d < k.f.armR * .9 && (!pixel.alpha || !shell.includes(pixel.color))) exposed++;
        const under = base.out.get(px, py);
        if (pixel.color === under.color && pixel.alpha === under.alpha) continue;
        changed++;
        if (d > k.f.armR + 1) stray++;
      }
      expect({ stray, exposed }).toEqual({ stray: 0, exposed: 0 });
      expect(changed).toBeGreaterThan(8);
    }
  });

  it('places sparks at the painted edge of the actual sidearm through the turn', () => {
    expect(combatEdge(KNIGHTS.bram)).toEqual([30, 12]);
    expect(combatEdge(KNIGHTS.cael)).toEqual([20, 0]);
    expect(combatEdge(KNIGHTS.pip)).toEqual([20, 0]);
    for (const figure of cast) {
      const pose = { ...poseAt('slash', 4, false), aim: -73 };
      const { hand, edge } = combatAnchors(figure, pose);
      const blade = new Brush(w, h, x, y);
      blade.at(...hand, pose.aim, () => sidearm(blade, kit(figure, dressed('dragon'))));
      let nearest = Infinity;
      for (let i = 0; i < w * h; i++) if (blade.out.data[4 * i + 3]) {
        const d = Math.hypot(i % w + .5 - x - edge[0], Math.floor(i / w) + .5 - y - edge[1]);
        nearest = Math.min(nearest, d);
      }
      expect(nearest, figure.look.weapon).toBeLessThan(2);
    }
  });

  it('retains the field layering for deliberate windups', () => {
    const pose = poseAt('slash', 2, false);
    expect(pose.behind).toBe(true);
    for (const figure of [KNIGHTS.bram, KNIGHTS.torra, plate]) {
      const expected = new Brush(w, h, x, y);
      drawKnight(expected, figure, dressed('shadow', figure.look.pattern), pose);
      const art = combatArt(figure, 'shadow', pose);
      expect(art.data.every((v, i) => v === expected.out.data[i])).toBe(true);
    }
  });
});
