import { catcher, runaway, type Act } from '../../../../art/knights/fair/catch';
import { neighbours, pen, pie } from '../../../../art/knights/fair/pigpen';
import type { PigPose } from '../../../../art/knights/iso/fieldProps';
import { downs, frames, mix, part, shadow, splash, tag, type Ctx } from '../track';
import type { Frame, Trial } from '../trial';
import { play, start, way, type Knight, type Pen } from './rules';
import { PEN } from './tuning';
import { card, names } from './words';

const centre = 192, ground = 76, contact = .59;
const arc = (t: number) => 4 * t * (1 - t);
const ease = (n: number, a: number, b: number) => {
  const t = part(n, a, b);
  return t * t * (3 - t * 2);
};
const pigAt = (s: Pen) => centre + (s.turn === 1 ? 29 * way(s.dashes[0]) : 0);
function knightAt(s: Pen, who: Knight) {
  const x = pigAt(s) + (who === 'pip' ? -1 : 1) * (s.first === who ? 64 : 117);
  return Math.max(73, Math.min(311, x));
}

function marks(ctx: Ctx, x: number, y: number): void {
  for (const edge of [true, false]) for (const dx of [-1, 0, 1]) {
    for (let i = 0; i < 7; i++) {
      const px = Math.round(x + dx * (.85 * i + 4)), py = Math.round(y - i + Math.abs(dx) * 3);
      if (edge) { ctx.fillStyle = '#5b3129'; ctx.fillRect(px - 1, py - 1, 4, 3); }
      else { ctx.fillStyle = '#ffe850'; ctx.fillRect(px, py, 2, 1); }
    }
  }
}

/** She goes a little way in the direction of the snout either way. Then the far ear tells. */
function runPig(ctx: Ctx, f: Frame<Pen>, p: number) {
  const { before, now, seconds } = f;
  const d = before.dashes[before.turn], dir = way(d), from = pigAt(before);
  const startle = ease(p, .04, .22), dash = ease(p, .27, contact), back = ease(p, contact, .87);
  const goal = centre + 61 * dir;
  let x = mix(from + 14 * d.nose * startle, goal, dash), y = ground;
  let facing = p >= .26 ? dir : d.nose;
  const read = !now.winner && p > .87 ? now.dashes[now.turn] : p < .16 ? d : null;
  let pose: PigPose = p > .27 && p < .53 ? 'hop' : 'stand';
  let held = false;
  y -= 5 * arc(startle) + (f.call === PEN.block ? 25 : 8) * arc(dash);
  if (p >= contact) {
    if (now.winner === 'pig') {
      x = mix(goal, centre + dir * 134, back);
      y -= 25 * arc(back) + 7 * back;
      pose = back < .88 ? 'hop' : 'root';
    } else if (now.winner) {
      facing = now.winner === 'pip' ? 1 : -1;
      held = true;
      y -= 12 * back + 4 * arc(back) + Math.round(1.5 * Math.sin(seconds * 7));
    } else {
      x = mix(goal, pigAt(now), back);
      y -= 7 * arc(back);
      facing = dir === 1 ? -1 : 1;
    }
  }
  if (read) facing = read.nose;
  const straw = !!read?.straw, flick = !!read?.flick && !straw;
  const beat = (read && !flick ? 0 : Math.floor(seconds * 9) % 2) as 0 | 1;
  const arms = held && now.winner !== 'pig' ? now.winner : undefined;
  const art = frames.get('grease' + pose + beat + facing + arms + straw, () => runaway(pose, beat, facing < 0, arms, straw));
  const xx = Math.round(x), yy = Math.round(y);
  if (!held) shadow(ctx, xx, ground - (now.winner === 'pig' && back === 1 ? 7 : 0), 16);
  ctx.drawImage(art, xx - 32, yy - 41, 64, 50);
  if (now.winner === 'pig' && dir === 1 && p > .78) {
    const toss = part(p, .78, .97);
    ctx.drawImage(frames.get('pilfered', pie), 338 + Math.round(5 * toss), 44 + Math.round(16 * toss - 11 * arc(toss)));
  }
  if (flick) marks(ctx, xx + 15 * facing, yy - 36 - 2 * beat);
}

function chase(ctx: Ctx, f: Frame<Pen>, p: number, who: Knight) {
  const { before, now, call, seconds } = f;
  const pip = who === 'pip', sign = pip ? 1 : -1, from = knightAt(before, who);
  let x = from, lift = 0, angle = 0, mud = 0, act: Act = 'watch';
  if (!now.winner) {
    const block = call === PEN.block;
    const intercept = block ? centre - sign * 28 : centre - sign * (now.first === who ? 74 : 55);
    const reach = ease(p, .15, .49);
    x = mix(mix(from, intercept, reach), knightAt(now, who), ease(p, .55, .92));
    if (p > .15 && p < .92) {
      act = p > .4 && p < .66 ? 'fence' : 'run';
      if (block && !pip) {
        angle = -.64 * arc(part(p, .47, .88));
        mud = part(p, .6, .93);
      }
    }
  } else {
    // The first dive has the shorter run. A late dive slides on through the catch.
    const d = before.dashes[before.turn], dive = pip ? call === PEN.left ? -1 : 1 : d.bram;
    const win = who === now.winner, delay = before.first === who ? 0 : .065;
    const at = win ? contact : contact + delay, takeoff = .34 + delay;
    const space = now.both ? 60 : 51;
    const landing = centre + 61 * dive - sign * (win ? 32 : space);
    const jump = part(p, takeoff, at), settle = ease(p, at, .88);
    const stride = Math.max(20, Math.abs(landing - from) * .5);
    const launch = landing - sign * stride;
    x = mix(mix(from, launch, ease(p, .1 + delay, takeoff)), landing, jump);
    if (p > .13 + delay) act = 'run';
    if (p >= takeoff) {
      lift = 13 * arc(jump);
      angle = (win ? .8 : 1.64) * ease(p, takeoff, at);
      act = 'fly';
    }
    if (p >= at) {
      if (win) {
        angle = 0;
        lift = -3 + 3 * settle + 3 * arc(settle);
        act = settle < .4 ? 'catch' : 'lift';
      } else {
        mud = part(p, at, at + .32);
        lift = -5 + 4 * arc(part(p, at, at + .14));
        x += sign * 4 * settle;
        act = 'flop';
      }
    }
  }
  const frame = act === 'watch' || act === 'run' ? Math.floor(seconds * (act === 'run' ? 16 : 6)) % 8 : 2;
  const img = frames.get('catch' + who + act + frame, () => catcher(pip, act, frame));
  x = Math.round(x);
  shadow(ctx, x, ground, act === 'flop' ? 27 : 16);
  // The hips follow the arc. Feet leave first, then the whole body pitches forward.
  ctx.save(); ctx.translate(x, ground - 18 - Math.round(lift));
  ctx.scale(sign * .88, .88); ctx.rotate(angle);
  ctx.drawImage(img, -46, -64); ctx.restore();
  if (act === 'flop') {
    ctx.fillStyle = '#5f3229'; ctx.fillRect(x - 21, ground, 50, 3);
    ctx.fillStyle = '#b7613b'; ctx.fillRect(x - 9, ground + 1, 23, 1);
  }
  splash(ctx, x + sign * 18, ground + 1, mud);
  tag(ctx, x - (pip ? 12 : 16), 88, names[who], pip ? '#ffdb6b' : '#ffb49e');
}

function paint(ctx: Ctx, f: Frame<Pen>) {
  const p = f.call === -1 ? 0 : f.progress;
  downs(ctx, 'fair', 0, pen);
  const cheer = p > .32 && (p < .83 || !!f.now.winner);
  ctx.drawImage(frames.get('crowd' + cheer, () => neighbours(cheer)), 0, 0, 384, 40);
  chase(ctx, f, p, 'bram'); chase(ctx, f, p, 'pip'); runPig(ctx, f, p);
}

export const trial: Trial<Pen> = {
  start, play, card, paint, duration: 1550,
  sounds(before, now, call) {
    const cue = before.dashes[before.turn].flick ? 'squeal' : 'yip';
    if (call === PEN.block) return [[.21, cue], [.48, 'glance'], [.6, 'splat']];
    if (!now.winner) return [[.2, cue], [.4, 'stamp'], [.61, 'stamp']];
    return [[.2, cue], [.37, 'miss'], [contact, 'splat'], [.76, now.winner === 'pig' ? 'squeal' : 'whoop']];
  },
};
