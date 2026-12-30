import { describe, expect, it, vi } from 'vitest';
import { dressed } from '../../src/art/knights/arms';
import { drawKnight, kit, torsoAt } from '../../src/art/knights/body';
import { Brush, type Vec } from '../../src/art/knights/brush';
import { bareheaded } from '../../src/art/knights/helmet';
import { seatAt } from '../../src/art/knights/horse';
import { withPlume } from '../../src/art/knights/plume';
import { poseAt } from '../../src/art/knights/pose';
import { KNIGHTS, type Figure } from '../../src/art/knights/roster';
import { unseat } from '../../src/art/knights/unseat';
import { FrameCache } from '../../src/knights/joust/canvas';
import { BOUNCE, CLANG, createSpill, LAND, LIFT, OFF } from '../../src/knights/joust/spill';
import type { Cast } from '../../src/knights/joust/view';
import { makeRecruit } from '../../src/knights/people';

const cast = (who: Figure): Cast => ({
  field: 'quarterday', figures: { left: who, right: who }, houses: { left: 'dragon', right: 'lastlight-teal' },
});

function lift(who: Figure, snapped = true) {
  const c = dressed('dragon', who.look.pattern), seat = seatAt('lanceCharge', 4);
  const pose = { ...poseAt('lanceCharge', 4, true), lean: -48, hip: [-6, -7] as Vec, snapped };
  const anchors = drawKnight(new Brush(224, 184, 84, 153), who, c, pose, seat);
  return { pose, seat, anchors };
}

const recruits = Array.from({ length: 16 }, (_, i) => makeRecruit(24 + i));
const riders = [...Object.values(KNIGHTS), ...recruits];

describe('the side-on unhorsing', () => {
  it('leaves the saddle at the drawn hips, hands and head of each rider', () => {
    for (const rider of riders) {
      const k = kit(rider, dressed('dragon', rider.look.pattern), true), release = lift(rider);
      const { hip } = torsoAt(k.f, release.pose, release.seat);
      const frame = unseat(k, LIFT, release);
      for (const part of ['head', 'hand', 'guard'] as const) {
        expect(frame[part][0] + hip[0]).toBeCloseTo(release.anchors[part][0]);
        expect(frame[part][1] + hip[1]).toBeCloseTo(release.anchors[part][1]);
      }
    }
  });

  it('lands away from the rail, mirrors the throw, and settles in the camera on either side', () => {
    for (const rider of riders) {
      const release = lift(rider), pair = cast(rider);
      const near = createSpill(pair, 'left', [-45, 2], release);
      const far = createSpill(pair, 'right', [45, -16], release);
      expect(near.landing).toEqual([-153, 10]);
      expect(far.landing).toEqual([153, -25]);
      expect(near.hasHelmet).toBe(bareheaded(rider) !== rider);
      for (const t of [LIFT, OFF, 360, LAND, BOUNCE, CLANG, 1500, 2200]) {
        const a = near.bounds(t), b = far.bounds(t);
        expect(a.left).toBeCloseTo(-b.right);
        expect(a.right).toBeCloseTo(-b.left);
        expect(a.bottom).toBeGreaterThan(a.top);
      }
      expect(near.bounds(360).top).toBeLessThan(near.bounds(LIFT).top - 40);
      expect(far.bounds(2200)).toEqual(far.bounds(3000));
    }
  });

  it('sends only loose headgear to the duck and keeps the actual lance and shield', () => {
    // Read the drawn buffers before the browser copies their pixels into a canvas.
    const get = vi.spyOn(FrameCache.prototype, 'get').mockImplementation((_key, paint) => paint() as unknown as HTMLCanvasElement);
    try {
      const stamps: number[] = [];
      const noop = () => {};
      const ctx = { save: noop, restore: noop, translate: noop, scale: noop, fillRect: noop,
        drawImage: ({ w }: { w: number }) => stamps.push(w) } as unknown as CanvasRenderingContext2D;
      const masked = { ...KNIGHTS.hesper, look: { ...KNIGHTS.hesper.look, keepsHat: true as const } };
      for (const rider of [...riders, masked]) {
        const snapped = !!rider.look.shield;
        const fall = createSpill(cast(rider), 'right', [0, 0], lift(rider, snapped));
        const loose = bareheaded(rider) !== rider;
        for (const ms of [LIFT - 1, LIFT, OFF, LAND, BOUNCE, CLANG, 2200, CLANG]) {
          stamps.length = 0;
          fall.draw(ctx, 0, 0, ms);
          const expected = [...(rider.look.shield ? [68] : []), snapped ? 68 : 112, 146];
          if (loose && ms >= 225) expected.push(24);
          if (loose && ms >= OFF) expected.push(76);
          expect(stamps).toEqual(ms < LIFT ? [] : expected);
        }
      }
    } finally {
      get.mockRestore();
    }
  });

  it('keeps the gold plume on until the hat goes, and all the way down on a hat that stays', () => {
    const gold = (rider: Figure, t: number) => {
      const k = kit(rider, dressed('dragon', rider.look.pattern), true);
      return unseat(k, t, lift(rider)).pixels.data;
    };
    const masked: Figure = { ...KNIGHTS.hesper, look: { ...KNIGHTS.hesper.look, keepsHat: true } };
    for (const rider of [KNIGHTS.bram, masked]) expect(gold(withPlume(rider), LIFT)).not.toEqual(gold(rider, LIFT));
    expect(gold(withPlume(KNIGHTS.bram), LAND)).toEqual(gold(KNIGHTS.bram, LAND));
    expect(gold(withPlume(masked), LAND)).not.toEqual(gold(masked, LAND));
  });
});
