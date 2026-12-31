// Both players face right until the screen mirrors them. Time is relative to
// the meeting of the two weapons (or the instant a missed cut passes overhead).
import { FRAMES, sidearmOf } from './body';
import { combatAnchors, combatEdge } from './combatArt';
import { ease, hop, lerp } from './looseKit';
import { poseAt, type Foot, type Pose } from './pose';
import type { Figure } from './roster';

export type Exchange = 'strike' | 'block' | 'parry' | 'duck' | 'bash';

// Hand positions are relative to each shoulder, in the heavy rig's proportions.
// Animate the grip first. The collar, elbow and gauntlet follow in solveArm.
type Key = [ms: number, hipX: number, hipY: number, lean: number,
  gripX: number, gripY: number, aim: number, offX: number, offY: number,
  nod: number, sway: number, sink?: number];

const chop: Key[] = [
  [-250, 0,3,11, 2,10,17, 7,1, -6,1],
  [-200, -3,2,-8, -10,4,-56, 9,-4, 0,3],
  [-150, -3,0,-15, -10,-11,-132, 8,-5, 4,1],
  [-100, -2,0,-12, -7,-16,-139, 7,-4, 4,0],
  [-50, 2,0,7, 7,-17,-101, 0,-3, 0,-2],
  [-25, 4,1,14, 15,-9,-57, -4,0, -1,-4],
  [0, 5,2,19, 17,5,-12, -5,4, 1,-5],
  [100, 5,4,21, 14,2,-18, -6,5, 3,-3],
  [175, 3,2,13, 11,0,-29, -2,4, -3,2],
  [275, 1,1,6, 10,10,4, 6,6, -4,1],
];

const thrust: Key[] = [
  [-200, -2,3,0, -4,3,5, 1,6, -2,1],
  [-100, 0,3,8, 4,2,0, -4,8, -5,-2],
  [-50, 3,2,15, 9,0,-6, -7,6, -4,-4],
  [0, 5,1,18, 18,0,-7, -9,6, -4,-4],
  [125, 3,1,12, 12,-6,-41, -2,2, -4,2],
  [200, 0,0,-3, 1,-8,-72, 5,1, -2,1],
  [300, 0,2,1, 4,6,-12, 7,1, 1,0],
];

// A rising cut under the helmet. The blade follows the wrist up past contact.
const cut: Key[] = [
  [-200, -2,4,-4, -2,9,36, 4,2, -5,1],
  [-125, -1,5,4, 3,10,32, 0,5, -5,0],
  [-75, 2,3,13, 6,6,13, -4,6, -6,-3],
  [-25, 3,1,14, 10,0,-16, -6,7, -7,-4],
  [0, 5,0,18, 18,-5,-24, -8,7, -7,-4],
  [125, 4,-1,13, 11,-14,-62, -7,4, -9,-3],
  [200, 2,0,2, 1,-14,-106, -2,2, -6,0],
  [275, 0,2,-4, -3,-5,-94, 4,1, -3,1],
  [325, 0,1,1, 10,6,-17, 6,0, -1,-2],
];

// Carry the missed blow across the viewer's side of the body. The shoulder
// rolls down, then the hips come back while the heavy blade is still trailing.
const sweep: Key[] = [
  [-250, 0,2,9, 3,11,4, 8,3, -7,0],
  [-200, -2,4,-5, -8,5,-37, 9,0, -1,2],
  [-150, -3,3,-14, -12,-5,-105, 10,-5, 5,3],
  [-100, -3,2,-12, -11,-11,-137, 9,-5, 5,1],
  [-75, 0,0,0, -4,-14,-126, 6,-4, 1,-2],
  [-50, 3,-1,11, 10,-17,-87, 0,-3, -3,-5],
  [-25, 4,-1,17, 15,-17,-68, -2,-1, -4,-6],
  [0, 5,-1,21, 16,-16,-52, -4,0, -4,-6,-5],
  [25, 5,-1,23, 8,-18,-34, -6,1, -4,-5,-4],
  [50, 5,-1,24, -7,-17,-10, -8,3, -3,-4,-2],
  [75, 5,0,26, -11,-13,18, -9,5, -2,-4],
  [100, 4,1,28, -10,-10,44, -8,6, 1,-4],
  [125, 3,2,30, -13,-6,81, -5,5, 5,-2],
  [150, 2,4,31, -11,-3,119, -3,3, 8,1,1],
  [200, 1,4,26, -10,1,141, -2,2, 9,3,1],
  [225, 0,4,19, -11,0,131, -1,4, 6,2],
  [275, 0,3,9, -11,-7,76, 1,6, -2,-1],
  [325, 0,2,4, -12,0,29, 3,6, -6,-1],
];

const shove: Key[] = [
  [-225, -2,5,-6, -6,4,31, 4,-3, -3,0],
  [-125, -2,4,0, -6,6,29, 5,-3, -7,1],
  [-50, 1,3,11, -4,7,19, 4,-3, -6,-2],
  [0, 5,2,19, -5,8,22, 9,-5, -6,-5],
  [125, 5,3,21, -3,8,20, 10,-4, -3,-2],
  [250, 2,1,9, 4,10,12, 6,0, -4,2],
];

const brace: Key[] = [
  [-200, -1,3,-1, 0,9,19, 7,-2, -5,2],
  [-100, 0,4,5, -3,8,32, 7,-6, -7,0],
  [0, 0,3,3, -2,9,30, 5,-2, -6,-1],
  [125, -3,5,-13, -5,7,34, 3,-1, -1,3,2],
  [200, -3,2,-9, -7,4,34, 8,-2, 1,3],
  [275, -1,4,2, -4,7,28, 5,2, 2,-2],
];

const parry: Key[] = [
  [-175, -2,3,-5, 7,9,9, 7,1, 1,2],
  [-75, -1,2,0, 13,9,2, 5,2, -1,0],
  [0, 0,1,5, 16,9,-36, -4,5, -4,-2],
  [125, -2,0,-10, 11,-1,-50, 7,6, 0,3],
  [200, -3,2,-15, 6,-3,-71, 9,-3, 4,2],
  [300, 0,2,1, 7,8,-13, 6,1, -3,-1],
];

const duck: Key[] = [
  [-200, 0,2,3, 3,9,11, 6,0, -5,0],
  [-125, 0,3,2, 1,7,18, 5,0, -6,0],
  [-50, 0,8,25, 4,5,13, 0,0, 6,4,4],
  [0, 1,9,35, 6,4,7, -4,0, 11,4,5],
  [100, 1,9,37, 4,5,6, -5,1, 14,2,5],
  [200, 0,8,18, -3,3,18, -2,0, 4,-1,3],
  [275, -2,5,-6, -6,4,31, 4,-3, -3,0],
];

const recoil: Key[] = [
  [-150, 0,1,5, -4,9,14, 1,5, -1,1],
  [0, 0,0,0, -6,10,10, 1,5, -1,0],
  [125, -4,0,-23, -6,4,14, 10,-1, -8,4],
  [200, -3,1,-16, -13,4,15, 14,-3, -4,2],
  [275, -2,5,-4, -10,3,16, 9,4, 3,-2,1],
  [325, 0,2,3, -7,6,13, 4,2, 0,-1],
];

function action(figure: Figure, move: Exchange, attacking: boolean) {
  const weapon = sidearmOf(figure.look);
  if (!attacking) return { block: brace, parry, duck, strike: recoil, bash: recoil }[move];
  if (move === 'bash') return shove;
  if (move === 'duck') return sweep;
  if (weapon === 'axe' || weapon === 'mace') return chop;
  if (weapon === 'dagger' || weapon === 'shortsword' || weapon === 'spear' || move === 'parry') return thrust;
  return move === 'strike' ? cut : chop;
}

function sample(keys: Key[], t: number, guard: Key, contact: (k: Key) => Key) {
  const i = keys.findIndex(k => k[0] > t);
  const fit = (k: Key) => k[0] === 0 ? contact(k) : k;
  const a = i === 0 ? guard : fit(keys[i < 0 ? keys.length - 1 : i - 1]);
  const b = fit(keys[i] ?? guard);
  // Start the release at the end of the hold. A miss has no hold.
  const start = a[0] === 0 && keys !== sweep && keys !== duck && t > 0 ? 50 : a[0];
  const u = (t - start) / ((i < 0 ? 375 : b[0]) - start);
  const w = u + .55 * u * (1 - u) * (2 * u - 1);
  return (j: number) => lerp(a[j] ?? 0, b[j] ?? 0, w);
}

function feet(t: number, scale: number, attacking: boolean, stagger: boolean) {
  // A boot can only change its horizontal position while it is in the air.
  const step = (start: number, end: number, back: number, down: number, x: number, dx: number): Foot => {
    const p = ease(t, start, end) - ease(t, back, down);
    const toe = Math.sign(dx) * (t < back ? 1 : -1) * 22 * Math.sin(2 * Math.PI * p);
    return { x: (x + p * dx) * scale, y: -hop(p, 5 * scale) || 0, toe: p === 0 || p === 1 ? 0 : toe };
  };
  const heel = attacking ? 19 * (ease(t, -125, 0) - ease(t, 50, 150)) : 0;
  const nearFoot = stagger ? step(50, 150, 175, 225, -9, -5) : { x: -9 * scale, y: 0, toe: heel };
  const farFoot = step(attacking ? -175 : -250, attacking ? -25 : -100, 225, 350, 9, 5);
  return { nearFoot, farFoot };
}

// Fit the contact key *before* interpolating, so changing armour, weapon or
// build never causes the wrist to jump at the end of a swing.
function lineUp(figure: Figure, k: Key, move: Exchange, attacking: boolean, scale: number): Key {
  if (move === 'duck' || (!attacking && (move === 'strike' || move === 'bash'))) return k;
  const key: Key = [...k];
  const weapon = sidearmOf(figure.look);
  if (attacking && move !== 'bash') {
    // A single axe cuts with its top corner. A double axe leads with the lower one.
    if (weapon === 'axe' && move !== 'strike') key[6] = figure.look.fur ? -22 : 4;
    if (move === 'strike') {
      // Short blades come up under the chin. Keep the fist below the eyes.
      if (weapon === 'dagger' || weapon === 'shortsword') {
        key[4] = 20;
        key[6] = figure.look.build === 'compact' ? -45 : -31;
      } else if (weapon === 'axe') key[6] = figure.look.fur ? -42 : -9;
      else if (weapon === 'mace') key[6] = -32;
    }
  }
  const pose: Pose = {
    ...poseAt('idle', 0, false), hip: [key[1], key[2]], lean: key[3], aim: key[6],
    near: [key[4] * scale, key[5] * scale], far: [key[7] * scale, key[8] * scale],
  };
  const { guard, edge, hand } = combatAnchors(figure, pose);
  if ((move === 'block' && !attacking) || move === 'bash') {
    // Bring the boss past the visor, especially on a squire with a buckler.
    const small = figure.look.shield === 'buckler' || figure.look.shield === 'round';
    key[7] += small ? 6 : 2;
    key[8] += (-30 - guard[1]) / scale;
  } else {
    // A parry turns the shaft across the blow about two thirds of the way up.
    const cross = hand[1] + .7 * combatEdge(figure)[0] * Math.sin(pose.aim * Math.PI / 180);
    key[5] += ((move === 'strike' ? -39 : -30) - (attacking ? edge[1] : cross)) / scale;
  }
  return key;
}

// A low guard on a short rig can put the point below the boots. Check both
// corners as the double axe rolls over and the outside flange on a mace.
function clearGround(figure: Figure, pose: Pose) {
  if (pose.aim <= 0) return;
  const { hand, edge } = combatAnchors(figure, pose);
  const a = pose.aim * Math.PI / 180, s = Math.sin(a), c = Math.abs(Math.cos(a));
  let bottom = edge[1];
  if (figure.look.weapon === 'axe') {
    bottom = figure.look.fur
      ? hand[1] + Math.max(30 * s + 12 * c, 26 * s + 15 * c)
      : Math.max(edge[1] + .5, hand[1] + 20 * s + 7 * c);
  }
  if (figure.look.weapon === 'mace') bottom = Math.max(bottom, hand[1] + 22 * s + 6 * c);
  if (bottom > -2) pose.near = [pose.near[0], pose.near[1] - bottom - 2];
}

export function combatPose(figure: Figure, move: Exchange, attacking: boolean, ms: number): Pose {
  const { look } = figure;
  const t = move !== 'duck' && ms >= 0 && ms <= 50 ? 0 : Math.max(-300, Math.min(ms, 375));
  const keys = action(figure, move, attacking);
  const heavy = look.weapon === 'axe' || look.weapon === 'mace';
  const scale = FRAMES[look.build].arm / FRAMES.heavy.arm;
  // Without a shield the fitting would be hidden behind the axe in guard.
  const lift = look.fitted && !look.shield;
  const guard: Key = [-300, 0,0,4, heavy ? 14 : 6,8,heavy ? 2 : 8, lift ? 10 : 5, lift ? -6 : look.shield ? 1 : 6, -4,0];
  const n = sample(keys, t, guard, k => lineUp(figure, k, move, attacking, scale));
  const { nearFoot, farFoot } = feet(t, scale, attacking, keys === recoil);
  const bob = (nearFoot.y + farFoot.y) * (heavy ? .22 : .16);
  const lean = n(3), rad = lean * Math.PI / 180;
  // Fold the neck once the hips reach the knees. Draw horns back from the blade.
  const tuck = Math.max(0, n(2) - 4);
  // Pull the chin behind the leading pauldron as the blade comes down.
  const pull = keys === duck ? tuck * ease(t, 0, 40) : 0;
  const aim = n(6);
  const pose: Pose = {
    hip: [n(1), n(2) + bob - tuck], lean, sink: n(11),
    head: [tuck * Math.sin(rad) - pull - Math.max(0, lean) * (look.fur ? .21 : .12), tuck * Math.cos(rad)],
    near: [n(4) * scale, n(5) * scale], far: [n(7) * scale, n(8) * scale],
    aim, nod: n(9), sway: n(10), nearFoot, farFoot, held: look.unarmed ? 'none' : 'weapon',
    behind: keys !== sweep && aim < -63,
    blink: keys === recoil && t > 50 && t < 175,
    shout: attacking && t >= -100 && t < 150,
    motion: {
      style: heavy ? 'bram' : look.build === 'compact' ? 'pip' : 'standard',
      action: 'attack', t: t === 375 ? 0 : .5 + t / (t < 0 ? 600 : 750),
    },
  };
  clearGround(figure, pose);
  return pose;
}
