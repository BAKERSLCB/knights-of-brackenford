import { describe, expect, it } from 'vitest';
import { kit, sidearm, torsoAt } from '../../src/art/knights/body';
import { Brush } from '../../src/art/knights/brush';
import { measureExchange } from '../../src/art/knights/exchange';
import { COMBAT_SIZE, combatAnchors, combatArt, combatEdge } from '../../src/art/knights/combatArt';
import { combatPose, type Exchange } from '../../src/art/knights/combatPose';
import { livery } from '../../src/art/knights/palette';
import { KNIGHTS, type Figure } from '../../src/art/knights/roster';
import { makeRecruit } from '../../src/knights/people/recruit';

const cast = [...Object.values(KNIGHTS), ...Array.from({ length: 64 }, (_, i) => makeRecruit(i + 1))];
const moves: Exchange[] = ['strike', 'block', 'parry', 'bash', 'duck'];
const frame = (figure: Figure) => kit(figure, livery('dragon')).f;

function height(figure: Figure, move: Exchange, attacking: boolean, ms = 0) {
  const pose = combatPose(figure, move, attacking, ms);
  const { nearShoulder, farShoulder } = torsoAt(frame(figure), pose);
  if ((move === 'block' && !attacking) || (move === 'bash' && attacking)) return farShoulder[1] + pose.far[1];
  const [x, y] = combatEdge(figure), a = pose.aim * Math.PI / 180;
  const edge = attacking ? x * Math.sin(a) + y * Math.cos(a) : .7 * x * Math.sin(a);
  return nearShoulder[1] + pose.near[1] + edge;
}

describe('paired combat poses', () => {
  it('meets at the same height across builds, weapons, shields and plate', () => {
    for (const who of cast) for (const figure of [who, { ...who, look: { ...who.look, armour: 'plate' as const } }]) {
      expect(height(figure, 'strike', true)).toBeCloseTo(-39);
      expect(height(figure, 'block', true)).toBeCloseTo(-30);
      expect(height(figure, 'parry', true)).toBeCloseTo(-30);
      expect(height(figure, 'parry', false)).toBeCloseTo(-30);
      if (figure.look.shield) {
        expect(height(figure, 'block', false)).toBeCloseTo(-30);
        expect(height(figure, 'bash', true)).toBeCloseTo(-30);
      }
    }
  });

  it('plants both boots and holds even the collar on impact, then recoils and returns to guard', () => {
    for (const who of cast) for (const move of moves) for (const attacking of [true, false]) {
      const pose = (ms: number) => combatPose(who, move, attacking, ms);
      const hit = pose(0);
      expect(hit.nearFoot.y).toBe(0);
      expect(hit.farFoot.y).toBe(0);
      expect(hit.held).toBe('weapon');
      expect(pose(-300)).toEqual(pose(375));
      if (move === 'duck') continue;
      expect(pose(25)).toEqual(hit);
      expect(pose(50)).toEqual(hit);
      if (!attacking) expect(pose(125).lean).toBeLessThan(hit.lean);
    }
  });

  it('lets the missed swing pass high over a tucked chin and roll down on the viewer side', () => {
    for (const who of cast) {
      const sweep = (ms: number) => combatPose(who, 'duck', true, ms);
      const dodge = combatPose(who, 'duck', false, 0);
      const head = torsoAt(frame(who), dodge).head;
      expect(head[1]).toBeGreaterThan(-30);
      expect(height(who, 'duck', true)).toBeLessThan(-54);
      for (let t = -75; t <= 125; t += 25) {
        expect(sweep(t).aim).toBeGreaterThan(sweep(t - 25).aim);
        expect(sweep(t).behind).toBe(false);
      }
      expect(sweep(150).lean).toBeGreaterThan(sweep(0).lean);
    }
    expect(combatPose(KNIGHTS.bram, 'duck', true, 200).aim).toBeGreaterThan(120);
  });

  it('clears a tall helmet as a short attacker turns a mace down past the face', () => {
    const attacker = makeRecruit(7), target = makeRecruit(2);
    expect(attacker.look).toMatchObject({ build: 'compact', weapon: 'mace' });
    expect(target.look.build).toBe('heavy');
    const { reach } = measureExchange(attacker, target, 'duck');
    const { w, h, x, y } = COMBAT_SIZE;
    const body = kit(attacker, livery(attacker.house));
    for (let ms = -25; ms <= 100; ms += 5) {
      const pose = combatPose(attacker, 'duck', true, ms);
      const { hand } = combatAnchors(attacker, pose);
      const blade = new Brush(w, h, x, y);
      blade.at(...hand, pose.aim, () => sidearm(blade, body));
      const opponent = combatArt(target, target.house, combatPose(target, 'duck', false, ms));
      let overlap = 0;
      for (let i = 0; i < w * h; i++) if (blade.out.data[4 * i + 3]) {
        const mirrored = 2 * x + reach - 1 - i % w;
        if (mirrored < w && opponent.get(mirrored, Math.floor(i / w)).alpha) overlap++;
      }
      expect(overlap, `${ms} ms from contact`).toBe(0);
    }
  });
});
