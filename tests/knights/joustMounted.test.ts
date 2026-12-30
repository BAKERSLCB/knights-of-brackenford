// Side-on charge. The person on the horse can come straight from the hiring board.
import { describe, expect, it } from 'vitest';
import { KNIGHT_IDS, KNIGHTS, type Figure } from '../../src/art/knights/roster';
import { LANCE, lanceReach } from '../../src/art/knights/gear';
import { MOUNT, empty, mounted, mountedPose } from '../../src/knights/joust/mounted';
import { filmTime, riderAt, scriptFor } from '../../src/knights/joust/script';
import type { Cast } from '../../src/knights/joust/view';
import { makeRecruit } from '../../src/knights/people';
import { SIDES, jouster, ridePass, startJoust, type Outcome, type PassResult } from '../../src/match/joust';

const match = ridePass(startJoust({ seed: 10, left: jouster('bram'), right: jouster('torra') }), { left: 'high' });
const script = scriptFor(match, false);
const sample = (left: Outcome, right: Outcome): PassResult => {
  const pass = script.pass;
  return { ...pass, strikes: { left: { ...pass.strikes.left, outcome: left }, right: { ...pass.strikes.right, outcome: right } },
    fallen: left === 'unhorse' ? 'right' : right === 'unhorse' ? 'left' : null };
};
const costumed = (figure: Figure): Cast => ({
  figures: { left: figure, right: figure }, houses: { left: 'emerald', right: 'dragon' }, field: 'quarterday',
});
const at = (ms: number) => riderAt(script, 'left', filmTime(script, script.contact + ms));

describe('the charged lance', () => {
  it('measures both hands, guard and head exactly as drawn for every champion and hired riders in both lanes', () => {
    const figures: Figure[] = [...KNIGHT_IDS.map(id => KNIGHTS[id]), ...[1, 2, 3, 10, 101, 202].map(seed => makeRecruit(seed))];
    for (const figure of figures) for (const side of SIDES) {
      const cast = costumed(figure), pass = sample('crack', 'unhorse');
      for (const ms of [-2700, -1400, 0, 80]) {
        const r = riderAt(script, side, filmTime(script, script.contact + ms));
        const tip = ms === 0 ? [68, -62] as const : undefined;
        const draw = mounted(cast, side, r, ms, pass, tip);
        expect(draw.anchors).toEqual(mountedPose(cast, side, r, ms, pass, tip).anchors);
        if (tip) expect(draw.pose.tip).toEqual(tip);
        const { data, w, h } = draw.pixels;
        expect(w).toBe(MOUNT.w);
        expect(h).toBe(MOUNT.h);
        for (let i = 3; i < w * 4; i += 4) if (data[i]) throw new Error('raised point clipped');
      }
    }
  });

  it('keeps the equipped length while lowering, lets the elbow yield at contact and honours the actual house', () => {
    const r = at(0), pass = sample('glance', 'miss');
    for (const lance of ['oak', 'hollow', 'long'] as const) {
      const recruit = makeRecruit(98);
      const cast = costumed({ ...recruit, look: { ...recruit.look, lance, saddle: 'high', made: { horse: 2, shield: 1 } } });
      for (const ms of [-2400, -1450, -400, 0]) {
        const { anchors: { hand }, pose: { tip } } = mountedPose(cast, 'left', at(ms), ms, pass);
        expect(Math.hypot(tip![0] - hand[0], tip![1] - hand[1])).toBeCloseTo(lanceReach(LANCE.mounted, lance));
      }
      const { anchors: { hand }, pose: { tip } } = mountedPose(cast, 'left', r, 0, pass);
      const mark = [tip![0] + 4, tip![1]] as const;
      const pushed = mounted(cast, 'left', r, 0, pass, mark);
      expect(pushed.anchors.hand[0]).toBeGreaterThan(hand[0]);
      expect(Math.hypot(mark[0] - pushed.anchors.hand[0], mark[1] - pushed.anchors.hand[1])).toBeCloseTo(lanceReach(LANCE.mounted, lance));
      const redressed = mounted({ ...cast, houses: { ...cast.houses, left: 'dragon' } }, 'left', r, 0, pass, mark);
      expect(pushed.pixels.data.some((value, i) => value !== redressed.pixels.data[i])).toBe(true);
    }
  });

  it('unwinds a braced wrist from the actual tip, even after the shaft breaks', () => {
    const cast = costumed(KNIGHTS.pip), r = at(0);
    for (const own of ['glance', 'shatter'] as const) for (const offset of [-10, 10]) {
      const pass = sample(own, 'miss');
      const raw = mountedPose(cast, 'left', r, 0, pass);
      const { hand } = raw.anchors;
      const mark = [hand[0] + LANCE.mounted + offset, hand[1]] as const;
      const read = (ms: number) => mountedPose(cast, 'left', r, ms, pass, mark);
      expect(read(0).anchors.hand[0] - hand[0]).toBeCloseTo(offset);
      expect(read(1).anchors.hand[0]).toBeCloseTo(read(0).anchors.hand[0], 1);
      expect(read(1).pose.snapped).toBe(own === 'shatter');
      expect(read(80).pose).toEqual(mountedPose(cast, 'left', r, 80, pass).pose);
    }
  });

  it('separates outgoing breakage from incoming recoil and lifts only the fallen rider out of the seat', () => {
    const cast = costumed(KNIGHTS.iri);
    const pose = (own: Outcome, incoming: Outcome, ms: number) => mountedPose(cast, 'left', at(ms), ms, sample(own, incoming));
    expect(pose('miss', 'miss', 0).pose.aim).toBeLessThan(-50);
    expect(pose('glance', 'miss', 112).pose.aim).toBeLessThan(-50);
    expect(pose('crack', 'miss', 0).pose.tip).toBeDefined();
    expect(pose('shatter', 'miss', 1).pose.tip).toBeUndefined();
    expect(pose('glance', 'crack', 52).pose.cracked).toBe(true);
    expect(pose('glance', 'crack', 52).pose.snapped).toBe(false);
    const seated = pose('unhorse', 'miss', 80), thrown = pose('miss', 'unhorse', 80);
    expect(thrown.pose.lean).toBeLessThan(seated.pose.lean - 55);
    expect(thrown.seat.foot[1]).toBe(seated.seat.foot[1] - 10);
    const horse = empty(cast, 'left', at(80), 80);
    const { head } = thrown.anchors;
    const index = (MOUNT.y + Math.round(head[1])) * horse.w + MOUNT.x + Math.round(head[0]);
    expect(horse.data[4 * index + 3]).toBe(0);
    expect(horse.data.some(value => value > 0)).toBe(true);
  });
});
