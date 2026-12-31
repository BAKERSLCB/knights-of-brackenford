// Draw the two hands from the saddle's actual position so the pull follows the gallop.
import { PULL, SHAFT } from '../archer';
import { drawKnight, kit, torsoAt } from '../body';
import { Brush } from '../brush';
import { drawHorse, seatAt } from '../horse';
import { CREAM, WOOD, livery, type HouseId } from '../palette';
import { poseAt } from '../pose';
import { KNIGHTS, type Coat, type Figure, type KnightId } from '../roster';

export function bowRider(who: KnightId, colour: HouseId, coat: Coat, frame: number, pull: number) {
  const b = new Brush(104, 116, 44, 110), c = livery(colour), f = frame + 2;
  const { shield: _shield, ...look } = KNIGHTS[who].look;
  const knight: Figure = { look: { ...look, quiver: true }, mount: { coat } };
  const p = poseAt('lanceCharge', f, true), seat = seatAt('lanceCharge', f);
  const released = pull < 0, tension = released ? 0 : pull / 3;
  p.held = 'none'; p.lean = 4 - tension * 7; p.far = [16, -4];
  p.motion = { style: 'cael', action: 'attack', t: released ? .64 : .25 + tension * .25 };
  const { nearShoulder, farShoulder } = torsoAt(kit(knight, c, true).f, p, seat);
  const draw = 5 + PULL * tension;
  p.near = [farShoulder[0] + p.far[0] - nearShoulder[0] - (released ? 26 : draw),
    farShoulder[1] + p.far[1] - nearShoulder[1] - (released ? 3 : 0)];
  const steed = () => drawHorse(b, coat, 'lanceCharge', f, { colours: c, emblem: look.emblem, harness: true });
  const { far } = drawKnight(b, knight, c, p, seat, steed);
  b.at(...far, 0, () => {
    const bend = 5 + 5 * tension;
    for (const sign of [-1, 1]) {
      b.limb(WOOD, [-bend, sign * 21], [-1, sign * 11], 1.4, 1.8);
      b.limb(WOOD, [-1, sign * 11], [0, 0], 1.8, 2);
    }
    b.stamp();
    b.line(CREAM[4], -bend, -21, -draw, 0, -bend, 21); b.stamp(WOOD[0]);
    if (!released) {
      const tip = SHAFT - draw;
      b.line(CREAM[4], -draw, 0, tip, 0);
      b.line(0xffc83a, -draw, -2, 5 - draw, 0, -draw, 2);
      b.line(0xfaffff, tip - 4, -2, tip, 0, tip - 4, 2); b.stamp();
    }
  });
  return b.out;
}
