import { arm, cape, carried, dim, mountedGrip, quiver, skirt, torso, torsoAt, type Kit, type Seat } from './body';
import { Brush, joint, type Vec } from './brush';
import { drawHead } from './heads';
import { bareheaded } from './helmet';
import { GOLD, IRON, STEEL } from './palette';
import { drawFace } from './people/head';
import { drawPlume } from './plume';
import type { Pose } from './pose';
import { ease, lerp as mix } from './looseKit';

// Motion milliseconds after contact. The film clock supplies any hit hold and slow motion.
export const LIFT = 80, OFF = 155, LAND = 640;
export const SPILL_CENTRE = 73;

const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];
// Angles are absolute. The arms reach from the shoulders in screen space so
// the gloves can lag the torso. Each boot kicks on its own arc about the hip.
type Kick = [angle: number, reach: number, toe: number];
type PoseKey = [time: number, lean: number, nod: number, hand: Vec, guard: Vec, near: Kick, far: Kick];

export function unseat(k: Kit, t: number, { pose, seat }: { pose: Pose; seat: Seat }) {
  const b = new Brush(2 * SPILL_CENTRE, 2 * SPILL_CENTRE, SPILL_CENTRE, SPILL_CENTRE);
  const start = torsoAt(k.f, pose, seat);
  const x = seat.foot[0] - start.hip[0], y = seat.foot[1] - start.hip[1];
  const boot: Kick = [Math.atan2(y, x) * 180 / Math.PI, Math.hypot(x, y), 4];
  const keys: PoseKey[] = [
    [LIFT, start.lean, pose.nod + Math.round(start.lean / 5) * 2, pose.near, mountedGrip(pose, k.knight.look), boot, boot],
    [OFF, -51, -34, [-12, 10], [14, -10], [47, 18, -10], [16, 19, -45]],
    [255, -88, -70, [-5, 18], [4, -20], [-12, 13, -90], [-61, 19, -120]],
    [365, -119, -104, [13, 12], [-8, -16], [-84, 19, -145], [-32, 14, -75]],
    [462, -113, -90, [-6, 17], [9, -17], [-25, 14, -82], [-79, 19, -131]],
    [572, -80, -56, [15, 5], [6, -19], [-57, 18, -129], [-10, 17, -84]],
    [LAND, -90, -85, [16, -1], [16, 0], [19, 19, -71], [7, 19, -56]],
    [685, -71, -48, [9, 7], [6, -14], [-31, 16, -111], [-64, 18, -126]],
    [750, -90, -83, [15, -1], [14, 2], [19, 19, -69], [6, 19, -62]],
    [790, -86, -76, [15, -1], [15, 0], [5, 17, -92], [-7, 17, -92]],
    [840, -90, -81, [16, -1], [16, 2], [19, 19, -71], [7, 19, -73]],
    [990, -90, -81, [16, -1], [16, 2], [19, 19, -71], [7, 19, -73]],
    [1080, -61, -29, [7, 8], [12, 7], [32, 13, -53], [14, 17, -73]],
    [1190, -6, 24, [-7, 17], [12, 8], [34, 13, -48], [13, 19, -73]],
    [1290, -21, 6, [-6, 16], [12, 8], [32, 14, -47], [13, 19, -73]],
    [1500, -10, 16, [-8, 18], [12, 8], [32, 14, -47], [13, 19, -73]],
    [1580, -31, -8, [-4, 14], [16, -4], [12, 17, -81], [-8, 19, -102]],
    [1730, -7, 12, [-8, 18], [20, 1], [32, 14, -47], [13, 19, -73]],
    [1920, -13, 6, [-10, 0], [17, 5], [32, 14, -47], [13, 19, -73]],
    [2090, -17, 12, [-13, -13], [15, 8], [32, 14, -47], [13, 19, -73]],
    [2200, -16, 10, [-13, -10], [15, 8], [32, 14, -47], [13, 19, -73]],
  ];
  let i = 1;
  while (i < keys.length - 1 && t > keys[i][0]) i++;
  const a = keys[i - 1], z = keys[i], u = ease(t, a[0], z[0]);
  const extent = mix(1, k.f.arm / 8.5, ease(t, LIFT, OFF));
  const between = (p: Vec, q: Vec): Vec => [mix(p[0], q[0], u) * extent, mix(p[1], q[1], u) * extent];
  const release = ease(t, LIFT, OFF), lean = mix(a[1], z[1], u);
  const sink = mix(pose.sink, 0, release);
  const body = torsoAt(k.f, { ...pose, lean, sink, hip: [0, 0],
    head: [mix(pose.head[0], 0, release), mix(pose.head[1], -1, release)] },
    { hip: [0, 0], lean: 0, foot: [x, y] });
  const { nearShoulder, farShoulder, head } = body;
  // Glove and shoulder settle against the ground while the body rolls over.
  const contact = ease(t, LAND - 75, LAND);
  const shoulder: Vec = [nearShoulder[0], Math.min(nearShoulder[1], 24 - contact * 21)];
  const glove = add(nearShoulder, between(a[3], z[3]));
  const hand: Vec = [glove[0], Math.min(glove[1], 32 - contact * 26)];
  const far = add(farShoulder, between(a[4], z[4]));

  function kick(side: 5 | 6) {
    const near = side === 5, p = a[side], q = z[side];
    const angle = mix(p[0], q[0], u) * Math.PI / 180, reach = mix(p[1], q[1], u) * mix(1, k.f.leg / 9.4, release);
    const ankle: Vec = [reach * Math.cos(angle), reach * Math.sin(angle)];
    const knee = joint([0, 0], ankle, k.f.leg, k.f.leg, -1);
    const bend: Vec = [mix(7, knee[0], release), mix(5, knee[1], release)];
    const metal = near ? k.hose : dim(k.hose), r = k.f.legR;
    b.limb(metal, [0, 0], bend, r * 1.05, r);
    b.limb(metal, bend, ankle, r * .9, r * .78);
    b.stamp();
    b.ball(near ? STEEL : IRON, ...bend, r * .74, r * .67);
    b.stamp(IRON[0]);
    b.at(...ankle, mix(p[2], q[2], u), () => {
      b.limb(metal, [-1, 1], [7, 2], 3, 2.3);
      b.limb(metal, [0, 1], [0, -3], r * .86, r * .94);
      b.stamp();
      b.line(STEEL[2], -5, -3, 5, -3);
      b.line(STEEL[3], 3, 0, 7, 1);
      b.dot(GOLD[3], -1, -2);
      b.stamp(null);
    });
  }

  const sway = mix(pose.sway, -1, release);
  if (t > LIFT) kick(6);
  arm(b, k, farShoulder, far, true, 'unshielded');
  const float = release * (1 - contact);
  b.at(0, 0, lean * float, () => {
    const { cape: cloak, quiver: arrows, fur } = k.knight.look;
    const neck: Vec = [mix(body.neck[0], 0, float), mix(body.neck[1], -k.f.torso, float)];
    if (cloak || arrows || fur) cape(b, k, neck, [0, 0], sway - 1, arrows ? 6 : 9);
    if (arrows) quiver(b, neck);
  });
  b.at(0, 0, lean * release, () => {
    skirt(b, k, [0, 0], sway, 5);
  });
  kick(5);
  b.at(0, 0, lean, () => b.at(0, sink, 0, () => torso(b, k)));
  const mood = { sway, ...(k.knight.look.reaction && { reaction: k.knight.look.reaction }), blink: t <= LIFT ? pose.blink : t >= 620 && t < 1020 || t >= 1350 && t < 1400 || t >= 1800 && t < 1850,
    shout: t <= LIFT ? pose.shout : t < LAND || t >= 1530 && t < 1810 };
  const look = (t < OFF ? k.knight : bareheaded(k.knight)).look;
  b.at(Math.round(head[0]), Math.round(head[1]), mix(a[2], z[2], u), () => {
    if (look.face) {
      const face = t >= 1530 ? { ...look.face, temper: 'nervous' as const }
        : t < LAND ? { ...look.face, expression: 'bright' as const }
        : { ...look.face, expression: 'sleepy' as const };
      drawFace(b, face, look.metal, k.c, mood);
    } else drawHead(b, look.head, k.c, mood);
    if (look.plume) drawPlume(b, sway);
  });
  const pauldron = arm(b, k, shoulder, hand, false, 'weapon');
  carried(b, k.knight, [pauldron[0] - k.f.pauldron, pauldron[1]], body.chest(-k.f.wide * .8, 4));

  if (t >= 750 && t < 1330) {
    for (let n = 0; n < 3; n++) {
      const turn = (t - LAND) / 78 + n * 2 * Math.PI / 3;
      b.grid(['..g..', '.gwg.', 'gwwwg', '.gwg.', '..g..'], { g: GOLD[3], w: GOLD[4] },
        head[0] + 17 * Math.cos(turn), head[1] - 20 + 4 * Math.sin(turn));
      b.stamp(GOLD[0]);
    }
  }
  return { pixels: b.out, head, hand, guard: k.knight.look.shield ? add(far, [2, 0]) : body.chest(0, -body.up + 6) };
}
