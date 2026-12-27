// Light strides and the draw-hand flourish. The competition owns live bow and arrow positions.
import type { Brush, Vec } from '../brush';
import { CREAM, GOLD, WOOD } from '../palette';
import type { Foot, Pose } from '../pose';

const TAU = 2 * Math.PI;
function ease(t: number, start: number, end: number) {
  const u = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

// A short plant leaves both feet in the air on the run. The back heel folds
// first, then the knee comes through and the toe lifts just before contact.
function step(t: number, run: boolean): Foot {
  const plant = run ? 0.34 : 0.54,
    span = run ? 10 : 7;
  if (t < plant) {
    const u = t / plant;
    return { x: span * (1 - 2 * u), y: 0, toe: ease(u, 0.66, 1) * (run ? 32 : 18) };
  }
  const u = (t - plant) / (1 - plant),
    lift = Math.sin(Math.PI * u);
  return {
    x: span * (2 * ease(u, 0.08, 0.94) - 1) - (run ? 4 : 1.5) * Math.sin(TAU * u),
    y: -(run ? 9 : 4) * lift * (1 + 0.27 * Math.cos(Math.PI * u)),
    toe: (run ? 32 : 18) * (1 - ease(u, 0.25, 0.75)) - 15 * Math.sin(Math.PI * ease(u, 0.52, 1)),
  };
}

export function animate(action: string, t: number, p: Pose): void {
  const wave = Math.sin(TAU * t),
    breath = 0.5 - 0.5 * Math.cos(TAU * t);
  p.held = 'none';
  p.behind = false;
  p.blink = t > 0.78 && t < 0.82;
  p.sink = breath;
  p.lean = 3 + wave;
  p.nod = -3 + 2 * wave;
  p.hip = [wave, 0];
  p.nearFoot = { x: -6, y: 0, toe: 0 };
  p.farFoot = { x: 7, y: 0, toe: 0 };
  p.near = [-4, 10 - breath];
  p.far = [12, 5 - breath];
  p.aim = -21 + 3 * wave;
  p.sway = 0.7 * wave;
  if (action === 'walk' || action === 'run') {
    const run = action === 'run';
    const swing = Math.cos(TAU * t + (run ? 0.52 : 0)),
      load = Math.sin(2 * TAU * t);
    p.nearFoot = step(t, run);
    p.farFoot = step((t + 0.5) % 1, run);
    p.hip = [0, run ? 2.1 * load - 0.5 : 0.85 * Math.cos(2 * TAU * t)];
    p.sink = 0;
    p.lean = (run ? 16 : 6) + load * 1.8;
    p.nod = run ? -7 : -3;
    p.head = [0, -p.hip[1] * 0.38];
    p.near = [2 - (run ? 10 : 7) * swing, (run ? 5 : 10) + 2 * swing];
    p.far = [10 + 3 * swing, (run ? 2 : 6) - swing * 2 - load];
    p.aim = (run ? -53 : -36) + swing * 7;
    p.sway = (run ? -2 : -0.8) + 0.6 * load;
    p.blink = false;
  } else if (action === 'victory' || action === 'defeat') {
    // A wink along the bow, or a disbelieving slump and a second look.
    const win = action === 'victory',
      rise = ease(t, 0.06, 0.24) - ease(t, 0.55, 0.94);
    const glance = ease(t, 0.42, 0.58) - ease(t, 0.65, 0.88);
    p.lean += rise * (win ? 8 : -11);
    p.nod += rise * (win ? -8 : 22) - 9 * glance;
    p.near = [-4 - 3 * rise, 10 - (win ? 16 : 5) * rise];
    p.far = [12 + (win ? 3 : -1) * rise, 5 - (win ? 10 : -4) * rise];
    p.aim += (win ? 11 : -32) * rise;
    p.sink += (win ? -1 : 3) * rise;
    p.head = [win ? -2 * rise : 0, 0];
    p.sway -= rise;
    p.blink = false;
  } else {
    const check = ease(t, 0.2, 0.36) - ease(t, 0.48, 0.69);
    p.near = [-4 - 5 * check, 10 - breath - 17 * check];
    p.nod -= 4 * check;
  }
}

export function carryBow(b: Brush, grip: Vec, aim: number) {
  b.at(...grip, -aim, () => {
    for (const sign of [-1, 1]) {
      const mid: Vec = [-1, sign * 10.5];
      b.limb(WOOD, [-5, sign * 21], mid, 1.1, 1.5);
      b.limb(WOOD, mid, [0.5, 0], 1.5, 1.8);
    }
    b.stamp();
    b.line(GOLD[3], 0, -4, 1, -4);
    b.line(GOLD[2], 0, 4, 1, 4);
    b.stamp(null);
    b.line(CREAM[3], -5, -21, -5, 21);
    b.stamp(WOOD[0]);
  });
}
