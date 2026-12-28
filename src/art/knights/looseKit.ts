// Measure the release and pickup from the same shoulders as the body renderer.
// Coordinates are relative to the fighter's feet at impact, facing right.
import { dressed } from './arms';
import { kit, torsoAt } from './body';
import { Brush, type Vec } from './brush';
import { fighterPose } from './fightOn';
import { drawDroppedShield, drawSeveredArm, drawSidearm } from './injury';
import type { HouseId } from './palette';
import type { Figure } from './roster';

export const CUT = 850, GRIP = 2150;
export const clamp = (p: number) => Math.max(0, Math.min(1, p));
export function ease(t: number, start: number, end: number) {
  const p = clamp((t - start) / (end - start));
  return p * p * (3 - 2 * p);
}
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const hop = (p: number, height: number) => 4 * height * p * (1 - p);
export function bounce(ms: number, first: number, second: number, h: number) {
  if (ms <= 0) return 0;
  return ms < first ? hop(ms / first, h) : hop(clamp((ms - first) / second), h * .3);
}
export const stagger = (t: number) => -18 * ease(t, 935, 1190);
const turn = (v: Vec, degrees: number): Vec => {
  const a = degrees * Math.PI / 180;
  return [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[1] * Math.cos(a) + v[0] * Math.sin(a)];
};

export function release(figure: Figure, house: HouseId) {
  const f = kit(figure, dressed(house, figure.look.pattern)).f;
  const impact = fighterPose(figure, CUT), pickup = fighterPose(figure, GRIP);
  const { nearShoulder: near, farShoulder: far } = torsoAt(f, impact);
  const lift = torsoAt(f, pickup).farShoulder;
  const cut: Vec = [near[0], near[1] + 4];
  const grip: Vec = [lift[0] + pickup.far[0] + stagger(GRIP), lift[1] + pickup.far[1]];
  function weaponAt(t: number) {
    const ms = t - 935, p = clamp(ms / 350);
    const kick = bounce(ms - 350, 160, 90, 6);
    const angle = lerp(impact.aim, pickup.aim, p * p) + kick * 2;
    const x = lerp(near[0] + impact.near[0], grip[0], p) + hop(p, 5);
    const y = lerp(near[1] + impact.near[1], grip[1], p) - hop(p, 9) - kick;
    return { x, y, angle };
  }
  function armAt(t: number) {
    const ms = t - 935, p = clamp(ms / 515);
    const mid: Vec = [impact.near[0] * .57, impact.near[1] * .57];
    const angle = -382 * (1 - (1 - clamp(ms / 765)) ** 1.7);
    const x = lerp(near[0] + mid[0], -76, 1 - (1 - clamp(ms / 765)) ** 3.45);
    const y = lerp(near[1] + mid[1], -1, p) - hop(p, 48) - bounce(ms - 515, 160, 90, 6);
    const [dx, dy] = turn(mid, angle);
    return { x, y, angle, ox: x - dx, oy: y - dy };
  }
  function shieldAt(t: number) {
    const ms = t - 935, p = clamp(ms / 450), q = 1 - (1 - clamp(ms / 690)) ** 2;
    const x = lerp(far[0] + impact.far[0] + 2, -48, q);
    const y = lerp(far[1] + impact.far[1], figure.look.shield === 'buckler' ? -5 : -8, p) - bounce(ms - 450, 150, 90, 5);
    return { x, y, angle: lerp(impact.lean * .5, -97, q) };
  }
  function parts(t: number) {
    const arm = armAt(t), weapon = weaponAt(t), shield = shieldAt(t);
    const limb = new Brush(80, 80, 40, 40);
    limb.at(arm.ox - arm.x, arm.oy - arm.y, arm.angle, () => drawSeveredArm(limb, figure, house, impact));
    const tool = t < GRIP ? new Brush(96, 96, 48, 48) : undefined;
    tool?.at(0, 0, weapon.angle, () => drawSidearm(tool, figure, house));
    const guard = figure.look.shield ? new Brush(64, 64, 32, 32) : undefined;
    guard?.at(0, 0, shield.angle, () => drawDroppedShield(guard, figure, house));
    return {
      arm: { ...arm, art: limb.out },
      weapon: tool && { ...weapon, art: tool.out },
      shield: guard && { ...shield, art: guard.out },
    };
  }
  return { cut, grip, armAt, weaponAt, parts };
}
