import type { Vec } from './brush';
import { combatAnchors, combatEdge } from './combatArt';
import { combatPose, type Exchange } from './combatPose';
import type { Figure, Shield } from './roster';

// Horizontal distance from shield boss to rim at mid-height in drawShield.
const radius: Record<Shield, number> = { tower: 9, kite: 8, heater: 8, round: 8, buckler: 7 };

function rim(figure: Figure, [x, y]: Vec): Vec {
  return [x + (figure.look.shield ? radius[figure.look.shield] : 0), y];
}

/** Both poses face right locally. Mirror the defender at the meeting point,
 * so their reach adds to the attacker's. Distances are in native art pixels. */
export function measureExchange(attacker: Figure, defender: Figure, move: Exchange): { reach: number; contact: Vec } {
  const blow = combatAnchors(attacker, combatPose(attacker, move, true, 0));
  const pose = combatPose(defender, move, false, 0);
  const reply = combatAnchors(defender, pose);
  const contact = move === 'bash' ? rim(attacker, blow.guard) : blow.edge;
  // Meet the front of the face or collar, a little inside the outline.
  let target = reply.head[0] + 10;
  if (move === 'block') target = rim(defender, reply.guard)[0];
  if (move === 'parry') {
    // Cross the shaft even when an axe blade sits off-centre.
    target = reply.hand[0] + .7 * combatEdge(defender)[0] * Math.cos(pose.aim * Math.PI / 180);
  }
  if (move === 'duck') {
    // A short blade can miss by more. Leave room for both helmets as they lean in.
    target = reply.head[0] + Math.max(6, 36 + blow.head[0] - contact[0]);
  }
  return { reach: Math.round(contact[0] + target), contact };
}
