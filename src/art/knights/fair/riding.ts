// Race without a lance. The rider shares the steed's saddle on every frame.
import { drawKnight } from '../body';
import { Brush } from '../brush';
import { drawHorse, seatAt, stanceAt, turn } from '../horse';
import { LEATHER, livery, type HouseId } from '../palette';
import { poseAt } from '../pose';
import { KNIGHTS, type Coat, type KnightId } from '../roster';

export type Action = 'wait' | 'gallop' | 'stumble' | 'win' | 'lose';

export function rider(who: KnightId, colour: HouseId, coat: Coat, action: Action, frame: number) {
  const b = new Brush(104, 116, 44, 110), c = livery(colour);
  const moving = action === 'gallop' || action === 'stumble';
  const state = moving ? 'lanceCharge' : action === 'win' ? 'cheer' : 'idle';
  const f = moving ? frame + 2 : frame, p = poseAt(state, f, true);
  const { shield: _shield, ...look } = KNIGHTS[who].look;
  if (action === 'win' || action === 'lose') look.reaction = action === 'win' ? 'victory' : 'defeat';
  p.held = 'none';
  if (action !== 'win') p.near = [13, 8];
  if (action === 'stumble') { p.lean = -8; p.head = [-2, 2]; p.blink = true; p.near = [4, 6]; }
  if (action === 'lose') { p.lean += 6; p.nod += 12; }
  const seat = seatAt(state, f);
  const steed = () => drawHorse(b, coat, state, f, { colours: c, emblem: look.emblem, harness: true });
  const reins = drawKnight(b, { look, mount: { coat } }, c, p, seat, steed);
  const stance = stanceAt(state, f);
  const [x, y] = turn([31, -39 + stance.nod * .22], stance.pitch, stance.y);
  b.line(LEATHER[0], ...reins.far, x - 4, y + 3, x, y);
  b.line(LEATHER[3], ...reins.far, x - 4, y + 2, x, y - 1);
  b.stamp(null);
  return b.out;
}
