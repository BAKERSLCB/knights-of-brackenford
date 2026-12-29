// The same shoulder targets drive both the close-up duel and the melee sprites.
// Times are milliseconds from the start of the duel. Right-facing, feet at (0,0).
import { FRAMES, kit, sidearmOf, torsoAt } from './body';
import type { Vec } from './brush';
import { poseAt, type Foot, type Pose } from './pose';
import { wrapFrame, type State } from './clips';
import { REACH } from './gear';
import { fieldMotion } from './movement';
import { livery } from './palette';
import type { Figure, Weapon } from './roster';

const boot = (x: number, y = 0, toe = 0): Foot => ({ x, y, toe });

// Keep each key relative to the last one. An empty key holds the entire pose,
// including both feet. Interpolate joint targets before the arm solver runs.
function track(keys: [number, Partial<Pose>][], scale = 1) {
  let pose = poseAt('idle', 0, false);
  const hand = ([x, y]: Vec): Vec => [x * scale, y * scale];
  const step = (foot: Foot): Foot => ({ ...foot, x: foot.x * scale });
  const frames = keys.map(([time, change]) => {
    pose = { ...pose, ...change };
    return { time, pose: { ...pose, near: hand(pose.near), far: hand(pose.far),
      nearFoot: step(pose.nearFoot), farFoot: step(pose.farFoot) } };
  });
  return (t: number): Pose => {
    const end = frames.findIndex(key => key.time > t);
    if (end < 1) return { ...frames[end === 0 ? 0 : frames.length - 1].pose };
    const { time: start, pose: a } = frames[end - 1];
    const { time: stop, pose: b } = frames[end];
    const u = (t - start) / (stop - start);
    const w = u + 0.52 * u * (1 - u) * (2 * u - 1);
    const mix = (x: number, y: number) => x + w * (y - x);
    const vec = (x: Vec, y: Vec): Vec => [mix(x[0], y[0]), mix(x[1], y[1])];
    const foot = (x: Foot, y: Foot) => boot(mix(x.x, y.x), mix(x.y, y.y), mix(x.toe, y.toe));
    return {
      ...a, hip: vec(a.hip, b.hip), head: vec(a.head, b.head),
      lean: mix(a.lean, b.lean), sink: mix(a.sink, b.sink), nod: mix(a.nod, b.nod),
      aim: mix(a.aim, b.aim), near: vec(a.near, b.near), far: vec(a.far, b.far),
      nearFoot: foot(a.nearFoot, b.nearFoot), farFoot: foot(a.farFoot, b.farFoot),
      sway: mix(a.sway, b.sway),
    };
  };
}

// Set the grip in stage coordinates at the bottom of the crouch. The lead
// boot stays just behind the haft so the hand has a clear path to the floor.
const crouch = { hip: [-1, 5] as Vec, lean: 26, sink: 2, head: [-3, 0] as Vec, nod: 4 };
// Grip height and angle at rest, measured from each weapon's painted edge.
const rest: Record<Weapon, [height: number, angle: number]> = {
  broadsword: [6, 10], longsword: [6, 10], shortsword: [5, 12], dagger: [4, 14],
  axe: [7, 0], mace: [7, 0], spear: [5, 3], net: [10, 0],
};

function fit(figure: Figure) {
  const { look } = figure, weapon = sidearmOf(look);
  const double = weapon === 'axe' && look.fur;
  const [height, angle] = double ? [7, -27] : rest[weapon];
  // Plate moves the socket, even though the arm itself stays the same length.
  const frame = kit(figure, livery('dragon')).f;
  const [x, y] = torsoAt(frame, { ...poseAt('idle', 0, false), ...crouch }).farShoulder;
  const scale = frame.arm / FRAMES.heavy.arm;
  const grip: Vec = [(18 - x) / scale, (-height - y) / scale];
  const compact = look.build === 'compact';
  // Only the double axe clears the back of the head. Keep long blades
  // upright and in sight, and draw a short blade low for a thrust.
  const thrust = weapon === 'dagger' || weapon === 'shortsword';
  type Grip = [x: number, y: number, angle: number];
  function windUp(axe: Grip, high: Grip, low: Grip): Pick<Pose, 'far' | 'aim'> {
    const [x, y, aim] = double ? axe : thrust ? low : high;
    return { far: [x, y], aim };
  }
  const chop = double ? -14 : compact ? -19 : -6;
  const lift = compact ? -26 : look.build === 'balanced' ? -9 : 1;

  const sample = track([
    [0, { nearFoot: boot(-9), farFoot: boot(9), lean: 3, near: [17, 10], far: [8, 4], aim: 1, sway: -.5 }],
    [225, { hip: [-2, 1], lean: 0, nod: -4, near: [15, 9], far: [9, 1], aim: -6, sway: .4 }],
    [480, { hip: [0, 0], lean: 5, nod: 1, near: [16, 10], far: [6, 4], aim: 3, sway: .7 }],
    [710, { hip: [2, 2], lean: 11, nod: -3, near: [18, 9], far: [5, 6], aim: 1, sway: -1 }],
    [850, { hip: [1, 2], lean: 9, nod: -8, near: [18, 10], far: [4, 5], aim: 7, sway: -.5 }],
    [935, {}],

    // The blow snaps the shoulders back. A shorter step catches the weight.
    [1025, { hip: [-4, 0], lean: -19, sink: -1, head: [-2, -1], nod: -16, far: [14, -4],
      nearFoot: boot(-15, -4, -13), farFoot: boot(14, 0, 14), sway: 2 }],
    [1110, { hip: [-3, 1], lean: -12, head: [0, 0], nod: -10, far: [15, 1],
      nearFoot: boot(-13), farFoot: boot(16, -3, 24), sway: 2.6 }],
    [1190, { hip: [-2, 4], lean: 4, sink: 2, head: [1, 1], nod: 8, far: [11, 9],
      nearFoot: boot(-9), farFoot: boot(9), sway: .6 }],
    [1350, { hip: [-1, 1], lean: 0, sink: 0, head: [-1, -1], nod: 2, far: [9, 6], sway: -.9 }],
    [1410, {}],
    [1540, { hip: [0, 2], lean: -6, sink: 1, head: [-3, 1], nod: 8, far: [13, -8], sway: .3 }],
    [1660, { head: [-3, 2], nod: 14, far: [14, -10], sway: .6 }],
    [1730, {}],
    [1850, { hip: [-1, 0], lean: 2, sink: 0, head: [1, 0], nod: 9, far: [11, 7], sway: -.4 }],
    [1960, { lean: 9, head: [1, 1], nod: 14, far: [6, 12], sway: -.7 }],
    [2150, { ...crouch, far: grip, aim: angle, sway: -1.6 }],
    [2220, {}],

    // Lift with the legs, roll the weapon behind the head and stamp into the chop.
    [2400, { hip: [1, 2], lean: 14, sink: 1, head: [-1, 0], nod: 2, far: [8, 8], aim: -13, sway: .4 }],
    [2600, { hip: [-1, 0], lean: 1, sink: 0, head: [1, 0], nod: -4, far: [14, 2], aim: -58, sway: .9 }],
    [2740, { hip: [-4, 1], lean: -10, sink: -1, nod: 4, ...windUp([12, -9, -107], [14, -7, -79], [11, 5, -17]), sway: 1.3 }],
    [2850, { lean: -14, head: [2, -1], nod: 9, ...windUp([8, -13, -144], [14, -12, -93], [8, 7, -7]),
      nearFoot: boot(-11), farFoot: boot(10, -5, -15), sway: 1.5 }],
    [2900, { hip: [-2, 1], lean: -10, ...windUp([10, -12, -146], [13, -13, -97], [8, 7, -6]),
      nearFoot: boot(-14, 0, 8), farFoot: boot(13, -4, -9) }],
    [2990, { hip: [3, 0], lean: 8, head: [-1, 0], nod: -3, ...windUp([14, -10, -86], [14, -10, -81], [13, 2, -13]),
      nearFoot: boot(-13, -2, 24), farFoot: boot(15), sway: -2.1 }],
    [3050, { hip: [5, 1], lean: 16, sink: 0, head: [-3, 0], nod: -7, far: [15, -4], aim: chop,
      nearFoot: boot(-10, 0, 24), farFoot: boot(14), sway: -2.8 }],
    [3140, {}],
    [3230, { hip: [6, 2], lean: 21, head: [-3, 1], nod: 5, far: [12, 1], aim: 16, sway: -.6 }],

    // Draw it back by the hip, then drive up under the helmet.
    [3420, { hip: [0, 1], lean: 6, head: [0, 0], nod: -1, far: [7, 8], aim: 12,
      nearFoot: boot(-7), farFoot: boot(14), sway: 1.3 }],
    [3540, { hip: [-4, 3], lean: -8, sink: 1, head: [2, 0], nod: 4, far: [2, 10], aim: 8,
      farFoot: boot(12, -3, -10), sway: .6 }],
    [3660, { hip: [-1, 4], lean: 3, head: [0, 1], nod: -6, far: [6, 7], aim: 7,
      nearFoot: boot(-15, 0, 16), farFoot: boot(17, -3, -8), sway: -.6 }],
    [3730, { hip: [3, 2], lean: 10, sink: 0, head: [-2, 0], nod: -8, far: [13, 1], aim: 16,
      nearFoot: boot(-14, -3, 24), farFoot: boot(16), sway: -1.2 }],
    [3790, { hip: [5, 0], lean: 11, head: [-2, -1], nod: -12, far: [14, compact ? -13 : -10], aim: lift,
      nearFoot: boot(-10, 0, 20), farFoot: boot(14), sway: -2 }],
    [3860, {}],
    [3960, { hip: [3, -1], lean: -1, sink: -2, head: [0, -1], nod: -10, far: double ? [12, -13] : [15, -10], aim: -57, sway: -1 }],
    [4120, { hip: [0, 0], lean: -6, sink: 0, head: [1, 0], nod: -5, far: [13, -7], aim: -78,
      nearFoot: boot(-10), farFoot: boot(12, -2, 7), sway: 1 }],
    [4330, { hip: [1, 2], lean: 8, sink: 1, head: [-1, 1], nod: 2, far: [11, 5], aim: -26,
      farFoot: boot(10), sway: -.8 }],
    [4580, { hip: [0, 1], lean: 5, sink: 0, head: [0, -1], nod: -6, far: [12, 2], aim: -48, sway: .5 }],
    [4820, { lean: 7, sink: 1, head: [1, 0], nod: -2, far: [12, 3], aim: -42, sway: -.4 }],
    [5000, { lean: 5, sink: 0, head: [0, -1], nod: -5, far: [12, 2], aim: -47, sway: .1 }],
  ], scale);

  // The second counter meets the rim of the helmet. Close the distance with
  // a step instead of stretching a short arm or enlarging a dagger.
  const hit = sample(3790);
  const palm = torsoAt(frame, hit).farShoulder[0] + hit.far[0];
  const tip = palm + REACH[weapon] * Math.cos(lift * Math.PI / 180);
  return { sample, step: double ? 0 : Math.max(0, Math.round(66 - tip)) };
}

const tracks = new WeakMap<Figure, ReturnType<typeof fit>>();
function fitted(figure: Figure) {
  let motion = tracks.get(figure);
  if (!motion) { motion = fit(figure); tracks.set(figure, motion); }
  return motion;
}

/** Additional travel in art pixels as the fighter steps in for the first counter. */
export const counterStep = (figure: Figure): number => fitted(figure).step;

export function fighterPose(figure: Figure, t: number): Pose {
  const p: Pose & { reaction?: 'victory' } = fitted(figure).sample(t);
  if (t >= 4400) p.reaction = 'victory';
  p.held = t >= 850 && t < 2150 ? 'none' : 'weapon';
  p.behind = !!figure.look.fur && figure.look.weapon === 'axe' && t >= 2725 && t < 2990;
  // A short weapon needs an extra shuffle. The rear boot advances first,
  // then the front as the wind-up peaks. Cancel the extra root travel
  // under each planted sole until that boot leaves the ground.
  if (t > 2580 && t < 3050) {
    const step = counterStep(figure);
    const travel = (start: number, end: number) => {
      const u = Math.max(0, Math.min(1, (t - start) / (end - start)));
      return u * u * (3 - 2 * u);
    };
    const root = travel(2580, 3020), shuffle = travel(2580, 2740);
    p.nearFoot.x += step * ((shuffle + travel(2900, 3050)) / 2 - root);
    p.nearFoot.y -= Math.min(4, step / 4) * Math.sin(Math.PI * shuffle);
    p.farFoot.x += step * (travel(2740, 2990) - root);
  }
  p.shout = (t >= 850 && t < 1325) || (t >= 2900 && t < 3275) || (t >= 3700 && t < 4050);
  p.blink = (t >= 935 && t < 1050) || (t >= 1750 && t < 1825) || (t >= 4200 && t < 4275);
  return p;
}

const flint = track([
  [0, { nearFoot: boot(-8), farFoot: boot(10), lean: 5, near: [16, 7], far: [7, 4], aim: -48 }],
  [220, { hip: [1, 2], lean: 8, nod: 4, near: [16, 8], far: [9, 2], aim: -28, sway: -.5 }],
  [425, { hip: [-2, 1], lean: -3, nod: -2, near: [5, -5], far: [12, 2], aim: -93, sway: .6 }],
  [585, { hip: [-4, 2], lean: -14, sink: -1, head: [2, 0], nod: 11, near: [-6, -11], far: [15, 0], aim: -151, sway: 1.5 }],
  [660, { hip: [-3, 1], lean: -11, near: [-5, -12], aim: -156, nearFoot: boot(-11), farFoot: boot(10, -5, -17) }],
  [760, { hip: [2, 0], lean: 7, head: [-1, -1], nod: 2, near: [9, -11], far: [1, 8], aim: -111,
    nearFoot: boot(-16, -2, 20), farFoot: boot(17, -2, -12), sway: -1.3 }],
  [810, { hip: [5, 1], lean: 15, sink: 0, head: [-2, 0], nod: -5, near: [17, -5], far: [-4, 9], aim: -62,
    nearFoot: boot(-13, -2, 29), farFoot: boot(15), sway: -2.5 }],
  [850, { hip: [6, 2], lean: 19, head: [-3, 0], nod: -6, near: [19.5, 6], far: [-6, 8], aim: -3,
    nearFoot: boot(-10, 0, 24), farFoot: boot(14), sway: -2.8 }],
  [935, {}],
  [1040, { hip: [6, 3], lean: 23, head: [-4, 1], nod: 5, near: [15, 11], aim: 48, sway: -.6 }],
  [1130, { hip: [4, 2], lean: 13, nod: 0, near: [11, 11], aim: 42, sway: 1.2 }],
  [1250, { hip: [0, 0], lean: 3, head: [0, 0], near: [12, 8], far: [6, 7], aim: 15,
    nearFoot: boot(-14, -3, -14), farFoot: boot(19, 0, 11), sway: 2 }],

  // Chin up and a point of the blade before the realisation that he's getting up.
  [1370, { hip: [-1, 1], lean: -5, nod: -7, near: [15, 8], far: [10, 5], aim: -15,
    nearFoot: boot(-9), farFoot: boot(10), sway: .8 }],
  [1590, { hip: [2, 0], lean: 7, head: [1, -1], nod: -10, near: [18, 6], far: [4, 10], aim: -8, sway: -.7 }],
  [1760, { hip: [0, 0], lean: -4, sink: -1, head: [0, -1], nod: -14, near: [16, 8], aim: -24, sway: .6 }],
  [1910, { hip: [1, 1], lean: 5, sink: 0, head: [0, 0], nod: 3, near: [17, 7], aim: -6, sway: 0 }],
  [2180, { hip: [2, 1], lean: 10, head: [1, 0], nod: 11, near: [9, 10], far: [6, 9], aim: 17, sway: -.8 }],
  [2430, { lean: 6, head: [0, 0], nod: 5, near: [4, 9], far: [1, 9], aim: 12, sway: .3 }],
  [2580, { hip: [-1, 0], lean: -4, nod: -5, near: [12, 8], far: [9, 3], aim: -21 }],
  [2720, { hip: [-3, -1], lean: -11, head: [1, 0], nod: -7, near: [14, 6], far: [12, -1], aim: -59,
    nearFoot: boot(-14, -3, -12), farFoot: boot(16, 0, 12), sway: 1.2 }],
  [2840, { hip: [-2, 2], lean: 2, sink: 1, nod: 0, near: [17, 4], far: [6, 6], aim: -40,
    nearFoot: boot(-10), farFoot: boot(13), sway: .4 }],
  [3050, { hip: [1, 2], lean: 6, sink: 0, head: [0, 0], nod: -5, near: [13, 8], far: [3, 6], aim: -23, sway: -.9 }],
  [3140, {}],
  [3250, { hip: [-5, 0], lean: -21, sink: -1, head: [-1, -1], nod: -13, near: [-5, 1], far: [14, -3], aim: -133,
    nearFoot: boot(-15, -4, -10), farFoot: boot(17, 0, 23), sway: 2.4 }],
  [3350, { hip: [-3, 4], lean: -9, sink: 2, head: [1, 1], nod: 3, near: [-10, 6], far: [12, 4], aim: -167,
    nearFoot: boot(-11), farFoot: boot(14, -3, 14), sway: 1 }],
  [3520, { hip: [-1, 2], lean: 11, sink: 1, nod: 11, near: [-8, 9], far: [4, 10], aim: -154,
    farFoot: boot(10), sway: -1.4 }],
  [3790, { hip: [0, 1], lean: 4, sink: 0, head: [0, 0], nod: -2, near: [-4, 7], far: [7, 5], aim: -128, sway: .1 }],
  [3860, {}],
  [3960, { hip: [-4, -3], lean: -26, sink: -2, head: [-1, -1], nod: -16, near: [-11, -4], far: [16, -5], aim: -165,
    nearFoot: boot(-14, -6, -20), farFoot: boot(15, -3, 22), sway: 2.8 }],
  [4080, { hip: [-3, 0], lean: -18, sink: 0, head: [0, 0], nod: -8, near: [-13, 3], far: [14, 1], aim: -193,
    nearFoot: boot(-16), farFoot: boot(17, -6, 28), sway: 1.8 }],
  [4180, { hip: [-2, 5], lean: 8, sink: 2, head: [1, 1], nod: 10, near: [-9, 10], far: [7, 11], aim: -200,
    nearFoot: boot(-11), farFoot: boot(13), sway: -.8 }],
  [4390, { hip: [-1, 4], lean: 13, head: [0, 1], nod: 13, near: [-6, 11], far: [5, 12], aim: -186, sway: -1.3 }],
  [4600, { hip: [-2, 2], lean: 2, sink: 0, head: [1, 0], nod: -5, near: [-6, 9], far: [9, 7], aim: -159, sway: .6 }],
  [5000, { hip: [-1, 2], lean: 5, sink: 1, head: [0, 0], nod: 2, near: [-5, 8], far: [8, 8], aim: -153, sway: -.5 }],
]);

export function opponentPose(t: number, target?: Figure): Pose {
  const p = flint(t);
  // Carry Torra's downswing further for a lower shoulder. Hold on contact.
  if (target && t > 760 && t < 1040) {
    const drop = { heavy: 0, nimble: 1, balanced: 7, compact: 17 }[target.look.build];
    p.aim += drop * Math.min(1, (t - 760) / 90, (1040 - t) / 105);
  }
  p.behind = (t >= 350 && t < 800) || (t >= 3175 && t < 3300);
  p.shout = (t >= 750 && t < 1100) || (t >= 1530 && t < 1810) || (t >= 3140 && t < 3390) || (t >= 3860 && t < 4200);
  p.blink = (t >= 3150 && t < 3330) || (t >= 3980 && t < 4190) || (t >= 4450 && t < 4525);
  return p;
}

// The existing slash clock lands on frame four. Reuse the pickup's first
// counter, starting and finishing in the new guard. Leave the result face
// to the contest, which knows who actually won.
const slash = [2600, 2740, 2880, 3000, 3050, 3230, 3420, 4330];

export function oneHanded(figure: Figure, state: State, frame: number, running = false, jolted = false): Pose {
  const f = wrapFrame(state, frame);
  const p = state === 'slash' ? fighterPose(figure, slash[f]) : poseAt(state, f, false);
  if (state !== 'slash') {
    // Retain each knight's gait and cloth drift. The free hand now carries
    // the weapon, even for an archer or a knight who usually raises a banner.
    fieldMotion(figure.look, state, f, p, running);
    const scale = FRAMES[figure.look.build].arm / FRAMES.heavy.arm;
    const swing = Math.cos(2 * Math.PI * f / 8);
    if (state === 'cheer') {
      p.far = [13 * scale, p.far[1] * scale];
      p.aim += 25;
    } else if (state === 'idle') {
      p.lean += 5;
      p.nearFoot = boot(-10 * scale);
      p.farFoot = boot(10 * scale);
      p.far = [12 * scale, (2 + p.sink) * scale];
      p.aim = -47 + 5 * p.sink;
    } else {
      p.far = [(11 + 3 * swing) * scale, (4 - 2 * swing) * scale];
      p.aim = (running ? -24 : -45) + 9 * swing;
    }
    p.held = 'weapon';
    p.behind = false;
  }
  if (jolted) {
    p.lean -= 27;
    p.head = [-2, 0];
    p.nod -= 10;
    p.far = [11, 2];
    p.aim = -62;
    p.behind = false;
    p.blink = true;
  }
  return p;
}
