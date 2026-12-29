// The real pass supplies the result. Solve the painting once, in the two
// riders' local coordinates, so replay and scrubbing use the very same marks.
import type { Vec } from '../../art/knights/brush';
import { LANCE, lanceReach } from '../../art/knights/gear';
import { ease, lerp } from '../../art/knights/looseKit';
import { other, SIDES, type Side } from '../../match/joust';
import { LANE } from './backdrop';
import type { Contacts } from './impact';
import { mountedPose } from './mounted';
import { facing, riderAt, type RiderAt, type Script } from './script';
import type { Cast } from './view';

export function crossing(cast: Cast, script: Script) {
  const { pass, contact } = script;
  function measure(side: Side) {
    const rider = riderAt(script, side, contact);
    const { anchors } = mountedPose(cast, side, rider, 0, pass);
    const { lance, shield } = cast.figures[side].look;
    const reach = lanceReach(LANCE.mounted, lance);
    // With no shield, catch the leading edge of the breastplate.
    const mark: Vec = [anchors.guard[0] + (shield ? 0 : 6), anchors.guard[1] - (shield ? 3 : 2)];
    return { rider, ...anchors, mark, reach, shield };
  }
  const pair = { left: measure('left'), right: measure('right') };
  const live = SIDES.filter(side => pass.strikes[side].outcome !== 'miss');
  function span(side: Side): number {
    const { hand, reach } = pair[side], to = other(side), { mark } = pair[to];
    const dy = LANE[to] + mark[1] - LANE[side] - hand[1];
    return hand[0] + Math.sqrt(Math.max(0, reach ** 2 - dy ** 2)) + mark[0];
  }
  // Translate each whole lane by a constant, leaving travel, hoof plants
  // and their sound cues intact. Split unequal reaches between the two grips.
  const gap = live.length ? live.reduce((sum, side) => sum + span(side), 0) / live.length : 86;
  const separation = pair.right.rider.x - pair.left.rider.x;
  const offset = Math.round((Math.max(66, gap) - separation) / 2);
  const along = (side: Side, x: number) => x - facing(side) * offset;
  const hits: Contacts = {};
  for (const side of live) {
    const outcome = pass.strikes[side].outcome;
    if (outcome === 'miss') continue;
    const to = other(side), { mark, head, shield } = pair[to];
    const dir = facing(side), from = Math.round(along(side, pair[side].rider.x));
    // A shorter shaft meets the near lip, the longer one slides across it.
    const adjust = shield ? Math.max(-3, Math.min(3, span(side) - gap)) : 0;
    const x = Math.round(along(to, pair[to].rider.x)) + dir * Math.round(adjust - mark[0]);
    const y = Math.round(LANE[to] + mark[1]);
    hits[side] = { x, y, outcome, floor: LANE[to], tip: [(x - from) * dir, y - LANE[side]], head: [-dir * head[0], head[1]] };
  }

  function aim(side: Side, r: RiderAt, ms: number): Vec | undefined {
    const hit = hits[side];
    if (!hit || ms < -420 || ms > 80) return;
    if (ms >= 0) return hit.tip;
    const { anchors: { hand }, pose } = mountedPose(cast, side, r, ms, pass);
    const dx = hit.tip[0] - hand[0], dy = hit.tip[1] - hand[1];
    const a = lerp(pose.aim * Math.PI / 180, Math.atan2(dy, dx), ease(ms, -420, -80));
    const len = lerp(pair[side].reach, Math.hypot(dx, dy), ease(ms, -180, 0));
    return [hand[0] + Math.cos(a) * len, hand[1] + Math.sin(a) * len];
  }
  return { hits, along, aim };
}
