// The charge in profile. Horse, rider, reins and the loose horse share the pass's
// distance clock. ms is motion time relative to contact, zero throughout the hold.
import { dressed } from '../../art/knights/arms';
import { drawKnight, kit, torsoAt, type Seat } from '../../art/knights/body';
import { Brush, type Vec } from '../../art/knights/brush';
import { CLIPS } from '../../art/knights/clips';
import { drawPennon, LANCE, lanceReach } from '../../art/knights/gear';
import { drawHorse, seatAt, stanceAt, turn } from '../../art/knights/horse';
import { ease, lerp } from '../../art/knights/looseKit';
import { GOLD, LEATHER, STEEL } from '../../art/knights/palette';
import { poseAt, type Pose } from '../../art/knights/pose';
import { other, type Outcome, type PassResult, type Side } from '../../match/joust';
import type { RiderAt } from './script';
import type { Cast } from './view';

export const MOUNT = { w: 224, h: 184, x: 84, y: 153 } as const;
const canvas = () => new Brush(MOUNT.w, MOUNT.h, MOUNT.x, MOUNT.y);
const rad = Math.PI / 180;
const kick = { miss: 0, glance: .23, shatter: .74, crack: .92, unhorse: 1 } satisfies Record<Outcome, number>;

function gait(cast: Cast, side: Side, r: RiderAt) {
  const knight = cast.figures[side], colours = dressed(cast.houses[side], knight.look.pattern);
  const { state, frame, step = 0 } = r;
  const { loopFrom, travel } = CLIPS[state];
  const wave = (frame - loopFrom + step / (travel.mounted || 1)) * Math.PI / 4;
  return { state, frame, step, knight, colours, wave, seat: seatAt(state, frame) };
}
type Gait = ReturnType<typeof gait>;

function steed(b: Brush, g: Gait, ms: number, slipping: boolean, hand?: Vec) {
  const { state, frame, step, knight, colours, wave } = g;
  const { emblem, saddle, made } = knight.look;
  drawHorse(b, knight.mount.coat, state, frame, { colours, emblem, ...(saddle && { saddle }), ...(made && { made }) }, false, step);

  // Repeat the horse's neck, nod and muzzle transforms to find the bit.
  const { pitch, y, nod } = stanceAt(state, frame, false, step);
  const neck = turn([16, -30], pitch, y);
  const [ox, oy] = b.p(0, 0);
  let bit: Vec = neck;
  b.at(...neck, nod + pitch * .65, () => b.at(9, -17, 32, () => {
    const [x, z] = b.p(9, 4);
    bit = [x - ox, z - oy];
  }));
  const release = slipping ? ease(ms, 36, 80) : 0, fall = ease(ms, 80, 188);
  const flutter = Math.sin(wave + 1.1);
  const loose: Vec = [-6 - 9 * fall, -50 + fall * (12 + 5 * flutter)];
  const end = hand ? [lerp(hand[0], loose[0], release), lerp(hand[1], loose[1], release)] : loose;
  const rein: number[] = [];
  for (let j = 0; j <= 16; j++) {
    const u = j / 16, sag = Math.sin(Math.PI * u);
    const slack = 7 + flutter + release * (4 + 4 * Math.sin(5 * u - wave));
    rein.push(lerp(bit[0], end[0], u) - 6 * sag, lerp(bit[1], end[1], u) + sag * slack);
  }
  b.line(LEATHER[0], ...rein);
  b.line(LEATHER[3], ...rein.map((p, i) => p - i % 2));
  b.stamp(null);
  b.ball(GOLD, ...bit, 1.6);
  b.stamp();
}

function riderPose(g: Gait, side: Side, ms: number, pass: PassResult): Pose {
  const near = side === 'left', fallen = pass.fallen === side;
  const own = pass.strikes[side].outcome, incoming = pass.strikes[other(side)].outcome;
  const { look } = g.knight;
  const style = look.fur && look.weapon === 'axe' ? 'bram' : look.head === 'cap' ? 'pip' : look.quiver ? 'cael' : 'standard';
  const launch = ease(ms, -2700, -2380), couch = ease(ms, near ? -2230 : -2440, near ? -620 : -870);
  const brace = ease(ms, -560, -150);
  const shock = kick[incoming] * ease(ms, 0, 52);
  const thrown = fallen ? ease(ms, 6, 90) : 0;
  const rally = fallen ? 0 : ease(ms, 42, incoming === 'glance' ? 178 : 302);
  const recoil = shock * (1 - rally);
  const rise = ease(ms, 0, 96);
  const bob = launch * Math.sin(g.wave - .7);
  const level = near ? -19 : 10;
  const reach = Math.sin(couch * Math.PI);
  // A missed point sweeps high before contact. A glancing one skips clear
  // afterwards. Neither loses its pennon or leaves a broken grip.
  const high = own === 'miss' ? ease(ms, -410, -45) : own === 'glance' ? ease(ms, 0, 112) : rise;
  const rest = fallen ? 0 : ease(ms, 270, 710);
  const aim = lerp(-94 + 4 * launch + (90 + level) * couch + bob * (2 - 1.5 * brace)
    - high * (near ? 47 : 64) + (own === 'miss' || own === 'glance' ? 0 : 31 * rally), -94, rest);
  return {
    ...poseAt('idle', 0, true),
    lean: lerp(9 * launch + 6 * couch + 4 * brace + 3 * bob - 26 * recoil - 48 * thrown - 11 * rally, 2, rest),
    hip: [(launch - 2 * shock - 5 * thrown) * (1 - rest), (-launch * (1 + bob) - 6 * thrown) * (1 - rest)],
    sink: .8 * bob + 1.4 * brace - 2 * recoil,
    head: [(1.3 * launch - 2.2 * recoil) * (1 - rest), (brace - 1.5 * thrown) * (1 - rest)],
    nod: (-3 * launch - 2 * bob - 9 * recoil - 25 * thrown) * (1 - rest),
    near: [lerp(-6 + 11 * couch + 11 * reach - 6 * recoil + 4 * thrown, -6, rest),
      lerp(9 + (near ? 1 : -4) * couch - 2 * reach + 1.3 * bob + (near ? -2 : 2) * rise, 9, rest)],
    far: [lerp(9 + 3 * launch + 2 * brace - 5 * recoil, 8, rest), lerp(3 - 7 * launch - 6 * couch - 2 * brace + 2 * recoil, 8, rest)],
    sway: Math.sin(ms * .017) - 2.4 * launch + .6 * bob,
    motion: { style, action: 'mounted', t: g.wave / (2 * Math.PI) },
    blink: ms > 0 && incoming !== 'miss' && (fallen || ms < 70),
    behind: aim > -85 && aim < -31,
    shout: style === 'bram' && ms > -2320 && ms < 150, aim,
    snapped: ms > 0 && own !== 'miss' && own !== 'glance',
    cracked: ms > 0 && incoming === 'crack',
  };
}

/** Cheap measurement for the director. No brush, texture or intermediate sprite. */
export function mountedPose(cast: Cast, side: Side, r: RiderAt, ms: number, pass: PassResult, tip?: Vec) {
  const g = gait(cast, side, r), { knight, colours } = g;
  const pose = riderPose(g, side, ms, pass);
  const lift = pass.fallen === side ? ease(ms, 0, 80) : 0;
  const seat: Seat = { ...g.seat, foot: [g.seat.foot[0] + lift, g.seat.foot[1] - 10 * lift] };
  const { farShoulder, nearShoulder, head, up, chest } = torsoAt(kit(knight, colours, true).f, pose, seat);
  const far: Vec = [farShoulder[0] + pose.far[0], farShoulder[1] + pose.far[1]];
  const guard: Vec = knight.look.shield ? [far[0] + 2, far[1]] : chest(0, -up + 6);
  const reach = lanceReach(LANCE.mounted, knight.look.lance);
  if (tip && ms < 80) {
    // Keep the wrist where it met the rival through the hold. After release,
    // let the grip unwind relative to the recoiling shoulder, even on a snap.
    const start = ms > 0 ? riderPose(g, side, 0, pass) : pose;
    const shoulder = ms > 0 ? torsoAt(kit(knight, colours, true).f, start, seat).nearShoulder : nearShoulder;
    const dx = tip[0] - shoulder[0] - start.near[0], dy = tip[1] - shoulder[1] - start.near[1];
    const angle = Math.atan2(dy, dx);
    const free = ease(ms, 0, 80);
    pose.aim = lerp(angle / rad, pose.aim, free);
    // Yield through the elbow first. Foreshorten any excess across the
    // barrier so a long lance against a buckler cannot dislocate a wrist.
    const give = Math.max(-10, Math.min(10, Math.hypot(dx, dy) - reach)) * (1 - free);
    pose.near = [pose.near[0] + give * Math.cos(angle), pose.near[1] + give * Math.sin(angle)];
  }
  const hand: Vec = [nearShoulder[0] + pose.near[0], nearShoulder[1] + pose.near[1]];
  if (!pose.snapped) {
    pose.tip = tip && ms <= 0 ? tip : [hand[0] + reach * Math.cos(pose.aim * rad), hand[1] + reach * Math.sin(pose.aim * rad)];
  }
  return { g, pose, seat, anchors: { shoulder: nearShoulder, hand, guard, far, head } };
}

export function mounted(cast: Cast, side: Side, r: RiderAt, ms: number, pass: PassResult, tip?: Vec) {
  const b = canvas(), { g, pose, seat, anchors: { far } } = mountedPose(cast, side, r, ms, pass, tip);
  const { knight, colours } = g;
  if (pose.tip) {
    const angle = pose.aim * rad, spread = ease(pose.aim, -75, -20);
    b.at(pose.tip[0] - 7 * Math.cos(angle), pose.tip[1] - 7 * Math.sin(angle), 8 * spread, () => {
      drawPennon(b, colours, 0, 0, pose.sway * .5 + 2.5 * spread);
    });
  }
  const anchors = drawKnight(b, knight, colours, pose, seat, () => steed(b, g, ms, pass.fallen === side, far));
  b.at(...anchors.hand, pose.aim, () => {
    for (const x of [-2, 0, 2]) b.line(STEEL[3], x, -2, x, 0);
    b.line(STEEL[1], -2, 1, 2, 1);
    b.dot(GOLD[4], 1, -3);
    b.stamp(null);
  });
  return { pixels: b.out, anchors, pose, seat };
}

export function empty(cast: Cast, side: Side, r: RiderAt, ms: number) {
  const b = canvas();
  steed(b, gait(cast, side, r), ms, true);
  return b.out;
}
