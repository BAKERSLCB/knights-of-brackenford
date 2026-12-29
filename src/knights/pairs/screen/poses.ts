// src/knights/pairs/screen/poses.ts — how everybody holds themselves in a pairs fight, when they aren't
// swinging (src/art/knights/combatPose.ts does that). Numbers only, facing right. Hands are measured
// from the shoulder in the biggest build's proportions, and scaled for everyone else.
import { FRAMES } from '../../../art/knights/body';
import { combatPose, type Exchange as Move } from '../../../art/knights/combatPose';
import { lerp } from '../../../art/knights/looseKit';
import { fieldMotion } from '../../../art/knights/movement';
import { poseAt, type Pose } from '../../../art/knights/pose';
import type { Figure } from '../../../art/knights/roster';

/** What shows on somebody: out of breath, and how much they have taken. */
export interface State { tired: boolean; hurt: 0 | 1 | 2 }
export type Bearing =
  | ({ is: 'guard'; beat: number } & State)
  | { is: 'run'; frame: number }
  | { is: 'clash'; move: Move; attacking: boolean; ms: number }
  /** Over a friend on the floor, hauling. `pull` runs from bent right down to heaving back. */
  | { is: 'heave'; pull: number }
  /** Coming up off the floor. */
  | { is: 'rise'; up: number }
  | { is: 'look' }
  | { is: 'roar'; frame: number }
  | { is: 'kick'; out: number }
  /** Hands in the air, then down on one knee. */
  | { is: 'yield'; down: number }
  /** It's over, and it wasn't them. */
  | ({ is: 'slump'; beat: number } & State)
  | { is: 'cheer'; frame: number };

const BREATH = [0, 1, 2, 3, 3, 2, 1, 0] as const, STILL: readonly number[] = [0, 0, 0, 1, 1, 1, 0, 0];

export function poseFor(figure: Figure, b: Bearing): Pose {
  const f = FRAMES[figure.look.build], s = f.arm / FRAMES.heavy.arm, short = -f.hip / 17;
  const base = (): Pose => combatPose(figure, 'strike', true, -300);
  const hands = (p: Pose, near: readonly [number, number], far: readonly [number, number]): void => { p.near = [near[0] * s, near[1] * s]; p.far = [far[0] * s, far[1] * s]; };
  /** One knee on the ground. */
  const kneel = (p: Pose, how: number): void => {
    p.hip = [p.hip[0], p.hip[1] + 8 * short * how];
    p.nearFoot = { x: lerp(-7, -15 * s, how), y: 0, toe: 52 * how }; p.farFoot = { x: lerp(7, 10 * s, how), y: 0, toe: 0 };
  };
  switch (b.is) {
    case 'clash': return combatPose(figure, b.move, b.attacking, b.ms);
    case 'run': {
      const p = poseAt('walk', b.frame, false);
      fieldMotion(figure.look, 'walk', b.frame, p, true);
      // Archers run with a bow. Not here.
      if (p.held === 'bow') { p.held = 'weapon'; p.aim = -128; p.behind = true; }
      return p;
    }
    case 'guard': case 'slump': {
      const p = base(), out = b.is === 'slump', breath = (b.tired ? BREATH : STILL)[b.beat % 8]!;
      p.sink = breath; p.sway = Math.sin((b.beat / 4) * Math.PI) * (b.tired ? 1 : 0.6);
      delete p.motion;
      if (b.tired || out) {
        // Folded over, the weapon point down in the grass, breathing with the whole back.
        p.lean = 25 + breath; p.hip = [-3, 3]; p.head = [-1, 1]; p.nod = 9 - breath * 2; p.shout = breath > 1;
        hands(p, [3, 11 - breath], [2, 12 - breath]); p.aim = figure.look.weapon === 'spear' ? -62 : 34; p.behind = false;
      } else if (b.hurt) { p.lean = 8 + b.hurt * 5; p.nod = 4 * b.hurt; p.sink = breath + b.hurt; p.hip = [-1, b.hurt]; }
      if (b.hurt === 2) p.far = [-2 * s, 9 * s];
      return p;
    }
    case 'heave': {
      const p = base(), pull = b.pull; p.held = 'none'; p.shout = pull > 0.5;
      p.lean = lerp(46, 4, pull); p.hip = [lerp(2, -8, pull), lerp(7, 4, pull) * short]; p.nod = lerp(4, -10, pull);
      p.nearFoot = { x: -10 * s, y: 0, toe: 14 * pull }; p.farFoot = { x: 9 * s, y: 0, toe: -16 * pull };
      hands(p, [lerp(9, 16, pull), lerp(12, 5, pull)], [lerp(12, 15, pull), lerp(10, 1, pull)]);
      return p;
    }
    case 'rise': {
      const p = base(); p.held = 'none'; kneel(p, 1 - b.up);
      p.lean = lerp(38, 6, b.up); p.nod = lerp(16, 0, b.up); p.blink = b.up < 0.5;
      hands(p, [lerp(10, 5, b.up), lerp(13, 9, b.up)], [lerp(13, 6, b.up), lerp(2, 7, b.up)]);
      return p;
    }
    case 'look': {
      const p = base(); p.lean = 13; p.nod = 17; p.head = [2, 1]; p.aim = figure.look.weapon === 'spear' ? -70 : 52;
      hands(p, [-2, 11], [3, 11]);
      return p;
    }
    case 'roar': {
      const p = base(), shake = b.frame % 2; p.lean = -11 + shake * 2; p.nod = -17; p.shout = true; p.hip = [0, 2];
      p.nearFoot = { x: -11 * s, y: 0, toe: 0 }; p.farFoot = { x: 11 * s, y: 0, toe: 0 };
      hands(p, [-8, -10 - shake], [12, -4 + shake]); p.aim = -112; p.behind = true;
      return p;
    }
    case 'kick': {
      const p = base(), k = b.out; p.lean = lerp(6, -13, k); p.hip = [lerp(-1, 3, k), 0]; p.shout = k > 0.5;
      p.farFoot = { x: lerp(-4, 21, k) * s, y: lerp(-3, -5, k), toe: lerp(24, -14, k) }; p.nearFoot = { x: -4 * s, y: 0, toe: 0 };
      hands(p, [lerp(4, -8, k), 6], [lerp(6, 11, k), 2]); p.aim = -50; p.behind = false;
      return p;
    }
    case 'yield': {
      const p = base(); p.held = 'none'; kneel(p, b.down); p.lean = lerp(-2, 9, b.down); p.nod = lerp(-3, 12, b.down); p.blink = b.down > 0.6;
      hands(p, [lerp(-5, 9, b.down), lerp(-13, 10, b.down)], [lerp(10, 12, b.down), lerp(-13, 9, b.down)]);
      return p;
    }
    case 'cheer': return poseAt('cheer', b.frame, false);
  }
}
