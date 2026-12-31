// An on-foot fight. Keep the original shoulder and grip anchors even after the
// cut so loose equipment can start at exactly the same point on a replay.
import { dressed } from './arms';
import { FRAMES, armTrim, drawKnight, gauntlet, kit, pauldron, sidearm, torsoAt, type Anchors, type Kit } from './body';
import type { Brush, Vec } from './brush';
import { drawShield } from './gear';
import { FUR, type HouseId, type Ramp } from './palette';
import type { Pose } from './pose';
import type { Figure } from './roster';
import { solveArm } from './shoulders';

export type ArmState = 'whole' | 'lost' | 'rearmed';
const red: Ramp = [0x350f20, 0x760e27, 0xba142b, 0xf02c31, 0xff8a60];

/** Local origin at the grip, point along +x, just as when held. */
export function drawSidearm(b: Brush, figure: Figure, house: HouseId): void {
  sidearm(b, kit(figure, dressed(house, figure.look.pattern)));
}

/** Local origin at the centre of the shield. */
export function drawDroppedShield(b: Brush, figure: Figure, house: HouseId): void {
  const { shield, pattern, emblem, made } = figure.look;
  if (shield) drawShield(b, shield, dressed(house, pattern), emblem, made?.shield);
}

function joints(k: Kit, pose: Pose, socket: Vec, hand: Vec, far: boolean) {
  const { style, action, t } = pose.motion ?? { style: 'standard', action: '', t: 0 };
  return solveArm(style, action, t, k.f, socket, hand, far);
}

/** Origin at the near shoulder socket. Freeze the elbow and grip at the instant of impact. */
export function drawSeveredArm(b: Brush, figure: Figure, house: HouseId, pose: Pose): void {
  const k = kit(figure, dressed(house, figure.look.pattern));
  const { pivot, elbow } = joints(k, pose, [0, 0], pose.near, false);
  const r = k.f.armR;
  b.limb(k.sleeve, pivot, elbow, r, r * 0.95);
  b.limb(k.sleeve, elbow, pose.near, r * 0.95, r * 0.9);
  b.stamp();
  gauntlet(b, k, elbow, pose.near, false, 'weapon');
  armTrim(b, k, undefined, [elbow, pose.near]);
  const angle = Math.atan2(elbow[1] - pivot[1], elbow[0] - pivot[0]) * 180 / Math.PI;
  const s = r / FRAMES.heavy.armR;
  b.at(...pivot, angle, () => {
    b.poly(red, (x, y) => y > 2 * s ? 1 : x < -3 * s ? 3 : 2,
      s, -4 * s, -3 * s, -5 * s, -4 * s, -3 * s, -7 * s, -3 * s, -5 * s, 0, -6 * s, 3 * s, -2 * s, 5 * s, s, 4 * s, -s, 2 * s, s, 0);
    b.stamp(red[0]);
    b.line(red[4], -4 * s, -2 * s, -3 * s, -3 * s, -2 * s, -3 * s);
    b.line(red[1], -3 * s, s, 2 * s, 2 * s, 4 * s, 2 * s);
    b.stamp(null);
  });
}

function damagedShoulder(b: Brush, k: Kit, socket: Vec, lean: number): Vec {
  // The mantle settles with the chest, independent of the missing hand.
  pauldron(b, k, socket, lean * 0.55, false);
  armTrim(b, k, socket);
  return socket;
}

function wound(b: Brush, k: Kit, socket: Vec, lean: number): void {
  // Keep the cut just under the armour. Fur hangs low on every build.
  const s = k.f.armR / FRAMES.heavy.armR;
  const drop = k.cap === FUR ? FRAMES.heavy.pauldron : k.f.pauldron;
  b.at(...socket, lean * 0.55, () => b.at(0, drop - FRAMES.heavy.pauldron * s, 0, () => {
    b.poly(red, (x, y) => y > 10 * s ? 1 : x < -4 * s ? 3 : 2,
      -9 * s, 7 * s, -6 * s, 5 * s, -4 * s, 6 * s, -2 * s, 4 * s, s, 6 * s, 3 * s, 5 * s, 3 * s, 9 * s,
      0, 10 * s, -s, 13 * s, -3 * s, 10 * s, -6 * s, 11 * s, -7 * s, 14 * s, -8 * s, 10 * s);
    b.stamp(red[0]);
    b.line(red[1], -6 * s, 8 * s, -2 * s, 9 * s, s, 7 * s);
    b.line(red[4], -8 * s, 7 * s, -6 * s, 6 * s, -5 * s, 6 * s);
    b.dot(red[4], -2 * s, 6 * s);
    b.line(red[3], -7 * s, 10 * s, -7 * s, 12 * s);
    b.stamp(null);
  }));
}

export function drawFighter(b: Brush, figure: Figure, house: HouseId, pose: Pose, state: ArmState): Anchors {
  const colours = dressed(house, figure.look.pattern);
  if (state === 'whole') {
    // Even archers and squires enter this fight with their sidearm ready.
    return drawKnight(b, figure, colours, { ...pose, held: 'weapon' }, undefined, undefined, { showShield: true });
  }

  const k = kit(figure, colours);
  const { farShoulder } = torsoAt(k.f, pose);
  const far: Vec = [farShoulder[0] + pose.far[0], farShoulder[1] + pose.far[1]];
  function weapon() {
    if (state === 'rearmed') b.at(...far, pose.aim, () => sidearm(b, k));
  }
  if (pose.behind) weapon();
  const anchors = drawKnight(b, figure, colours, { ...pose, held: 'none' }, undefined, undefined, {
    showShield: false,
    nearArm: (brush, kit, socket) => damagedShoulder(brush, kit, socket, pose.lean),
  });
  // The lower edge must still read below a recruit's shoulder badge.
  wound(b, k, anchors.shoulder, pose.lean);
  if (!pose.behind) {
    // Bring the forearm across the chest. Keep the shoulder behind the jaw.
    const { elbow } = joints(k, pose, farShoulder, far, true);
    b.limb(k.sleeve, elbow, far, k.f.armR * 0.95, k.f.armR * 0.9);
    b.stamp();
    weapon();
    gauntlet(b, k, elbow, far, false, 'unshielded');
  }
  return anchors;
}
