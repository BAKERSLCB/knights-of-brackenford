// src/art/knights/chariots/crew.ts — the two people in a chariot: one drives, and one stands behind with whatever they were given.
//
// They are the real knights, in their own faces and the house's colours. Only their hands and what is in them are new.
import type { WeaponKind } from '../../../knights/chariots/types';
import type { PixelBuffer } from '../../pixel';
import { dressed } from '../arms';
import { drawKnight } from '../body';
import { Brush, type Vec } from '../brush';
import { drawShield, drawWeapon, trimmed } from '../gear';
import { CREAM, LEATHER, WOOD, type HouseId } from '../palette';
import { poseAt, type Pose } from '../pose';
import type { Figure } from '../roster';
import type { Size } from '../sprite';

export const CREW_SIZE: Size = { w: 172, h: 124, x: 78, y: 104 };
/** `drive` and `ready` go round and round, bouncing. `crack` is the reins, `haul` is standing on the brakes a chariot hasn't got, and `swing` is whatever they hold. */
export const CREW_ACTS = { drive: 4, crack: 4, haul: 2, ready: 4, swing: 6, struck: 3, cheer: 4 } as const;
export type CrewAct = keyof typeof CREW_ACTS;
/** Where whoever they are swinging at is on screen: up it, level or down it. */
export type Aim = -1 | 0 | 1;
export interface CrewSpec {
  act: CrewAct;
  frame: number;
  /** What is in their hands. Null for the driver, for empty hands, and for a net that has been thrown. */
  holds: { kind: WeaponKind; step?: 0 | 1 | 2 } | null;
  aim?: Aim;
}
/** How long each frame of something that happens once is held. */
export const SWING_HOLD = [90, 190, 70, 150, 150, 160] as const;

const JOG = [0, 1, 2, 1] as const, plant = (x: number, toe = 0) => ({ x, y: 0, toe });
interface Hold extends Partial<Pose> { near: Vec; far: Vec; aim: number }
/** Both feet wide on a floor that won't keep still. */
const stood = (f: number, more: Partial<Pose>): Pose => ({ ...poseAt('idle', 0, false), held: 'none', nearFoot: plant(-7), farFoot: plant(8), hip: [0, 1], sink: JOG[f % 4]! * 0.6, sway: -1.2 - JOG[f % 4]! * 0.4, blink: false, ...more });

const POLE: readonly Hold[] = [
  { near: [-4, 3], far: [6, 6], aim: -14, lean: -4 }, { near: [-10, 1], far: [3, 4], aim: -6, lean: -11, hip: [-3, 2] },
  { near: [13, 0], far: [10, 5], aim: 0, lean: 16, hip: [4, 2], shout: true }, { near: [15, 1], far: [11, 6], aim: 3, lean: 19, hip: [5, 2], shout: true },
  { near: [6, 3], far: [8, 6], aim: -6, lean: 8 }, { near: [0, 4], far: [6, 6], aim: -30, lean: 1 },
];
const AXE: readonly Hold[] = [
  { near: [-4, -4], far: [6, 4], aim: -130, lean: -5, behind: true }, { near: [-6, -9], far: [8, 2], aim: -165, lean: -14, behind: true, hip: [-3, 1] },
  { near: [11, -4], far: [-2, 7], aim: -20, lean: 14, hip: [4, 2], shout: true }, { near: [11, 6], far: [-5, 7], aim: 48, lean: 21, hip: [5, 3], shout: true },
  { near: [8, 8], far: [-3, 8], aim: 62, lean: 16, hip: [4, 3] }, { near: [4, 5], far: [4, 8], aim: -20, lean: 4 },
];
const NET: readonly Hold[] = [
  { near: [-2, -10], far: [7, 3], aim: -150, lean: -3 }, { near: [4, -13], far: [7, 3], aim: -30, lean: -8, shout: true },
  { near: [14, -7], far: [0, 5], aim: 0, lean: 14, shout: true }, { near: [15, -2], far: [-2, 6], aim: 0, lean: 17, shout: true },
  { near: [9, 4], far: [2, 8], aim: 0, lean: 7 }, { near: [2, 8], far: [6, 8], aim: 0, lean: 2 },
];
const BLOCK: readonly Hold[] = [
  { near: [2, 6], far: [8, 1], aim: 0, lean: 3 }, { near: [2, 6], far: [10, -2], aim: 0, lean: 6, sink: 4 }, { near: [0, 6], far: [4, -1], aim: 0, lean: -7, sink: 5, blink: true },
  { near: [0, 6], far: [5, 0], aim: 0, lean: -4, sink: 4, blink: true }, { near: [1, 6], far: [7, 2], aim: 0, lean: 1, sink: 2 }, { near: [2, 7], far: [7, 3], aim: 0, lean: 2 },
];
const FISTS: readonly Hold[] = NET.map((h) => ({ ...h, near: [h.near[0], h.near[1] - 2] }));
const READY: Readonly<Record<WeaponKind, Hold>> = {
  pole: { near: [2, 5], far: [8, 6], aim: -52, lean: 2 }, axe: { near: [0, 4], far: [8, 8], aim: -72, lean: 1 }, net: { near: [-3, 6], far: [8, 8], aim: -118, lean: 1 }, shield: { near: [1, 8], far: [7, 3], aim: 0, lean: 2 },
};

function pose({ act, frame: f, holds }: CrewSpec): Pose & { aim: number } {
  switch (act) {
    case 'drive': return { ...stood(f, { near: [12, 4 + JOG[f % 4]! * 0.5], far: [12, 2 + JOG[f % 4]! * 0.5], lean: 8 }), aim: 0 };
    // Up, up, and down.
    case 'crack': return { ...stood(f, ([{ near: [9, -4], far: [9, -5], lean: 3 }, { near: [6, -11], far: [7, -12], lean: -3, shout: true }, { near: [14, 4], far: [14, 2], lean: 14, shout: true }, { near: [13, 5], far: [12, 4], lean: 11 }] as const)[f % 4]!), aim: 0 };
    // Everything they have, backwards.
    case 'haul': return { ...stood(0, ([{ near: [3, 1], far: [4, -1], lean: -17, hip: [-4, 3], sink: 2, shout: true }, { near: [0, 0], far: [2, -2], lean: -23, hip: [-6, 4], sink: 3, shout: true }] as const)[f % 2]!), aim: 0 };
    case 'struck': return { ...stood(0, ([{ near: [-7, -5], far: [10, -7], lean: -20, hip: [-3, 1], shout: true }, { near: [-8, -2], far: [6, -4], lean: -25, hip: [-4, 2], shout: true, blink: true }, { near: [-5, 4], far: [7, 3], lean: -11, hip: [-2, 1], blink: true }] as const)[f % 3]!), aim: -40 };
    case 'cheer': return { ...stood(f, { near: [-3 + JOG[f % 4]!, -13 - JOG[f % 4]!], far: [6, -13 - JOG[(f + 2) % 4]!], lean: -3, shout: true, hip: [0, 1 - JOG[f % 4]!] }), aim: -80 };
    case 'ready': { const h = holds ? READY[holds.kind] : { near: [9, 5] as Vec, far: [10, 4] as Vec, aim: 0, lean: 4 }; return { ...stood(f, h), aim: h.aim + JOG[f % 4]! * 1.5 }; }
    case 'swing': { const all = holds?.kind === 'axe' ? AXE : holds?.kind === 'net' ? NET : holds?.kind === 'shield' ? BLOCK : holds ? POLE : FISTS, h = all[Math.min(all.length - 1, f)]!; return { ...stood(0, h), aim: h.aim }; }
  }
}

/** Somebody in a cart, facing right, with their feet at the origin. */
export function crewFrame(who: Figure, house: HouseId, spec: CrewSpec): PixelBuffer {
  const b = new Brush(CREW_SIZE.w, CREW_SIZE.h, CREW_SIZE.x, CREW_SIZE.y), { shield: _own, ...look } = who.look, c = dressed(house, look.pattern), { holds } = spec, step = holds?.step || undefined;
  const p = pose(spec), swings = spec.act === 'swing', tilt = p.aim + (swings && spec.frame >= 1 && spec.frame <= 4 ? (spec.aim ?? 0) * 26 : 0);
  const thrown = holds?.kind === 'net' && swings && spec.frame >= 2;
  const weapon = (at: Vec): void => b.at(at[0], at[1], tilt, () => {
    if (holds!.kind === 'pole') {
      b.limb(WOOD, [-22, 0], [46, 0], 1.7); b.stamp(); b.line(CREAM[3], 8, -1, 11, -1); b.line(CREAM[3], 20, -1, 23, -1); b.stamp(null); b.ball(LEATHER, 47, 0, 4.4, 4); b.stamp(); b.line(c.cloth[2], 42, -2, 42, 2); b.line(c.cloth[3], 43, -2, 43, 2); b.stamp(null);
      if (step) trimmed(b, c, step, [38, -1], [40, -2, 40, 2], ...(step === 2 ? [[-20, -2, -20, 2], [30, -2, 30, 2]] : []));
    } else if (holds!.kind === 'axe') { drawWeapon(b, 'axe', c); b.stamp(); if (step) trimmed(b, c, step, [18, -11], [13, -12, 18, -14, 23, -12], ...(step === 2 ? [[-7, -2, -7, 2], [9, -2, 9, 2]] : [])); }
    else { drawWeapon(b, 'net', c); b.stamp(); if (step) trimmed(b, c, step, [14, -8], [14, -9, 22, -5, 21, 6, 13, 10], ...(step === 2 ? [[4, -3, 5, 4]] : [])); }
  });
  const shows = holds && holds.kind !== 'shield' && !thrown, over = shows && !p.behind;
  // Behind their head first, so that a raised axe is on the far side of it.
  if (shows && p.behind) { const guess = new Brush(CREW_SIZE.w, CREW_SIZE.h, CREW_SIZE.x, CREW_SIZE.y), { hand } = drawKnight(guess, { ...who, look }, c, p); weapon(hand); }
  const { hand, far } = drawKnight(b, { ...who, look }, c, p, undefined, undefined, { showShield: holds?.kind === 'shield' ? 'separate' : false });
  if (over) { weapon(hand); b.ball(LEATHER, hand[0], hand[1], 2.6); b.stamp(); }
  if (holds?.kind === 'shield') b.at(far[0] + 3, far[1] + 2, p.lean * 0.4, () => { drawShield(b, 'tower', c, look.emblem, step); b.stamp(); });
  return b.out;
}
