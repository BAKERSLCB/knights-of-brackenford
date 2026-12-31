import { drawKnight } from '../body';
import { Brush } from '../brush';
import { pig, type PigPose } from '../iso/fieldProps';
import { fieldMotion } from '../movement';
import { LEATHER, STEEL, livery } from '../palette';
import { poseAt } from '../pose';
import { KNIGHTS } from '../roster';

export type Act = 'watch' | 'run' | 'fence' | 'fly' | 'flop' | 'catch' | 'lift';
export function catcher(pip: boolean, act: Act, frame: number) {
  const b = new Brush(104, 96, 46, 84), c = livery(pip ? 'lastlight-azure' : 'lastlight-ruby');
  const { look: { shield: _shield, ...look }, mount } = KNIGHTS[pip ? 'pip' : 'bram'];
  const state = act === 'run' ? 'walk' : 'idle';
  const p = poseAt(state, frame, false);
  if (act === 'watch' || act === 'run') {
    fieldMotion(look, state, frame, p, act === 'run');
    if (act === 'watch') {
      p.lean += 14; p.sink += 2; p.nod -= 10;
      p.far = [14, 3]; p.near = [14, 9];
    } else p.near = [8 + Math.sin(frame * Math.PI / 4) * 11, 8];
  } else if (act === 'fence') {
    p.sink = 4; p.lean = 20; p.near = [19, -2]; p.far = [16, -5];
    p.farFoot = { ...p.farFoot, x: 13 }; p.nearFoot = { ...p.nearFoot, x: -14 };
  } else if (act === 'fly' || act === 'flop') {
    p.near = [5, -17]; p.far = [5, -19]; p.sway = -3;
    p.nearFoot = { x: -9, y: -3, toe: 30 }; p.farFoot = { x: 6, y: 1, toe: 21 };
    p.blink = act === 'flop'; p.shout = !p.blink; p.nod = -24;
    if (p.blink) look.reaction = 'defeat';
  } else {
    p.lean = act === 'catch' ? 37 : -8;
    p.sink = act === 'catch' ? 6 : 0;
    p.near = [22, 6]; p.far = [16, 5];
    p.shout = true; look.reaction = 'victory';
  }
  p.held = 'none';
  const { head } = drawKnight(b, { look, mount }, c, p);
  if (act === 'flop') {
    for (const [dx, dy, r] of [[3, 6, 6], [7, -1, 3], [2, -8, 2], [-9, 4, 2]]) {
      b.ball(LEATHER, head[0] + dx, head[1] + dy, r, r + 1);
    }
    b.stamp(null);
  }
  return b.out;
}

/** The same pig that watched the Pig Fair Tilt. At last she gets to play. */
export function runaway(pose: PigPose, beat: 0 | 1, left: boolean, caught: 'pip' | 'bram' | undefined, straw: boolean) {
  const b = new Brush(56, 44, 28, 36), s = left ? -1 : 1;
  b.out.blit(pig(pose, beat, left).buf, 2, 0);
  if (caught) {
    b.limb(caught === 'pip' ? LEATHER : STEEL, [-26 * s, -6], [-9 * s, -6], 2.8, 3.4);
    b.ball(LEATHER, -7 * s, -8, 3.4, 3.4);
    b.ball(LEATHER, -8 * s, -12, 2, 2.6);
    b.stamp();
  } else if (straw) {
    for (let i = 0; i < 14; i++) {
      const x = 3 + i, y = -26 + i % 4;
      b.line(0x8c5137, s * x, y + 2, s * (x + 5), y - 3);
      b.line(i % 2 ? 0xffdf63 : 0xfff3b6, s * x, y + 1, s * (x + 5), y - 4);
    }
    b.stamp();
  }
  return b.out;
}
