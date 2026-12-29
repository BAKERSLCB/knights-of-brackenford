// Close combat faces right. The screen mirrors the whole figure and its contact points together.
import type { PixelBuffer } from '../pixel';
import { dressed } from './arms';
import { drawKnight, FRAMES, gloveMaterial, gripsAt, kit, sidearm, sidearmOf, torsoAt } from './body';
import { Brush, type Vec } from './brush';
import { REACH } from './gear';
import { livery, type HouseId } from './palette';
import type { Pose } from './pose';
import type { Figure } from './roster';

export const COMBAT_SIZE = { w: 168, h: 124, x: 84, y: 108 } as const;

/** Leading edge in the grip's frame. Use the blade corner of each axe, clear of the haft. */
export function combatEdge({ look }: Figure): Vec {
  const weapon = sidearmOf(look);
  switch (weapon) {
    case 'axe': return look.fur ? [30, 12] : [25, -9];
    case 'mace': return [25, 0];
    case 'spear': return [44, 0];
    case 'net': return [22, 0];
    default: return [REACH[weapon], 0];
  }
}

export function combatAnchors(figure: Figure, pose: Pose) {
  // Only the cut of the armour matters here. Plate moves both shoulder sockets.
  const body = torsoAt(kit(figure, livery('dragon')).f, pose);
  const { near: hand, guard } = gripsAt(body, pose, figure.look);
  const [x, y] = combatEdge(figure);
  const angle = pose.aim * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
  const edge: Vec = [hand[0] + x * c - y * s, hand[1] + x * s + y * c];
  return { head: body.head, hand, guard, edge };
}

export function combatArt(figure: Figure, house: HouseId, pose: Pose): PixelBuffer {
  const { w, h, x, y } = COMBAT_SIZE;
  const b = new Brush(w, h, x, y);
  const colours = dressed(house, figure.look.pattern);
  const front = pose.held === 'weapon' && !pose.behind;
  const { hand } = drawKnight(b, figure, colours, front ? { ...pose, held: 'none' } : pose,
    undefined, undefined, { showShield: true });
  if (front) {
    const k = kit(figure, colours), shell = gloveMaterial(k);
    const r = k.f.armR, scale = r / FRAMES.heavy.armR;
    // Through the follow-through the haft crosses the wrist and elbow. Only
    // the knuckles wrap round it, turning with the grip rather than the cuff.
    b.at(...hand, pose.aim, () => {
      sidearm(b, k);
      b.ball(shell, 0, 0, r * .94, r);
      b.stamp();
      b.line(shell[4], -2 * scale, -2 * scale, scale, -3 * scale, 2 * scale, -2 * scale);
      b.line(shell[1], -scale, scale, 2 * scale, scale);
      b.stamp(null);
    });
  }
  return b.out;
}
