import { crossing, fort } from '../../../../art/knights/fair/forts';
import { actor, box, clamp, ease, frames, marker, mix, shade, sparks, stamp, type Ctx } from '../players';
import type { Frame, Trial } from '../trial';
import { play, raid, start, type Castle, type Duty } from './rules';
import { CASTLE as T } from './tuning';
import { card } from './words';

const trim = '#ffdb74', wood = '#402437';
export function flag(c: Ctx, red: boolean, x: number, y: number, seconds: number): void {
  const dir = red ? -1 : 1;
  for (let i = 0; i < 33; i++) {
    const top = y + Math.sin(i / 5 - seconds * 6) * i / 18;
    const cut = Math.max(0, i - 24);
    box(c, wood, x + i * dir, top + cut, 1, 18 - 2 * cut);
    box(c, red ? '#df3546' : '#047681', x + i * dir, top + cut + 1, 1, 16 - cut * 2);
    box(c, trim, x + i * dir, top + cut + 1, 1, 1);
    const h = Math.max(0, 6 - Math.abs(12 - i));
    if (h) box(c, '#ffefad', x + i * dir, top + 9 - h, 1, 2 * h);
  }
}

// A team carries its timber low until the last scramble up the wall.
export function gear(c: Ctx, kind: Duty, x: number, y: number, facing: number, lift: number): void {
  c.save(); c.translate(x, y); c.scale(facing, 1);
  if (kind === 'ladder') {
    for (let i = -6; i < 36; i++) {
      const ox = i * (1 - lift * .55), oy = -i * (.27 + .83 * lift);
      for (const cross of [0, 7]) {
        const px = ox + cross * lift, py = oy + cross * (1 - lift * .6);
        box(c, wood, px, py, 4, 4); box(c, '#f4b863', px + 1, py + 1, 2, 2);
      }
      if (i % 5 === 0) for (let r = 2; r < 9; r++) box(c, '#b26b34', ox + r * lift, oy + r * (1 - lift * .6), 2, 2);
    }
  } else {
    box(c, wood, -11, -4, 40, 10); box(c, '#a85431', -10, -3, 38, 7);
    box(c, '#ffbd60', -10, -3, 37, 2); box(c, '#d98239', -4, 1, 22, 1);
    for (const [dx, w] of [[-8, 4], [13, 4], [23, 8]] as const) {
      box(c, '#202138', dx, -5, w, 11);
      box(c, '#7698ae', dx + 1, -4, w - 2, 8);
      box(c, '#e7efff', dx + 1, -4, w - 2, 2);
    }
  }
  c.restore();
}

const speed = (n: number) => Math.min(T.flag, n) * 16;
function paint(c: Ctx, { before, now, progress: p, seconds, calm }: Frame<Castle>): void {
  const bridge = frames.get('crossing', crossing);
  c.drawImage(bridge, 0, 0);
  const guard = now.last === 'guard', end = now.end;
  const saved = guard && p < 1, running = p > .08 && p < .65 && now.round !== before.round;
  const reach = ease((p - .08) / .57), grab = ease((p - .59) / .35);
  const opposing = raid(p < .86 || end ? before : now);
  const resisted = saved ? Math.sin(Math.PI * ease(p / .88)) * Math.min(202 - speed(now.them), 48) : 0;
  const teal = 106 + mix(speed(before.us), speed(now.us), reach);
  const red = 278 - mix(speed(before.them), speed(now.them), reach) - resisted;
  const clock = Math.floor(seconds * (running ? 17 : 6));
  for (const side of [false, true]) {
    const keep = frames.get(`keep-${side}`, () => fort(side));
    const shudder = !calm && (side ? now.us : now.them) >= T.flag && p > .55 && p < .8;
    const dx = shudder ? Math.round(Math.sin(88 * p) * 2) : 0;
    stamp(c, keep, { x: 0, y: 0 }, (side ? 384 : 0) + dx, 0, 1, side);
  }
  const pipX = mix(65, red - 20, saved ? Math.sin(Math.PI * ease(p / .88)) : 0);
  shade(c, pipX, 54, 11);
  actor(c, 'pip', 'lastlight-teal', pipX, 54, .42, saved ? 'slash' : 'idle', saved ? Math.floor(p * 9) : clock);
  if (saved) sparks(c, red - 12, 44, (p - .35) / .38, '#6ffff3');

  function crew(foe: boolean, pos: number, duty: Duty): void {
    const y = foe ? 59 : 86, dir = foe ? -1 : 1, wall = duty === 'ladder';
    const colour = foe ? 'lastlight-ruby' : 'lastlight-teal';
    const took = (foe ? now.them : now.us) >= T.flag;
    const victory = end?.won === (foe ? 'them' : 'us') && p > .76;
    const lift = wall && took ? ease((p - .45) / .38) : 0;
    const gait = running ? 'walk' : victory ? 'cheer' : 'idle';
    const scale = foe ? .43 : .52;
    const rear = pos - 34 * dir;
    shade(c, rear, y, 11);
    actor(c, foe ? 'iri' : wall ? 'torra' : 'cael', colour, rear, y, scale, gait, clock, foe);
    shade(c, pos, y, 13);
    actor(c, foe ? 'bram' : wall ? 'cael' : 'torra', colour, pos + 8 * dir * lift, y - 18 * lift, scale, gait, clock, foe);
    if (!took || grab < .8) gear(c, duty, pos, y - 11 - (clock % 2 && running ? 1 : 0), dir, lift);
    if (running && !calm) for (let i = 0; i < 6; i++) {
      const dust = (i / 6 + seconds * 2.6) % 1;
      box(c, '#ffd79c', rear - dir * (5 + dust * 16), y - 9 * dust, 3 - dust, 2 - dust);
    }
    if (took) sparks(c, pos + dir * 23, y - 19, clamp((p - .55) / .4));
  }
  const front = (now.last ?? now.captain) === 'ladder' ? 'ladder' : 'ram';
  crew(true, red, opposing.lane);
  crew(false, teal, front);
  if (!end && now.captain) {
    const captain = now.captain === 'guard' ? pipX : now.captain === front ? teal : teal - 34;
    marker(c, captain, now.captain === 'guard' ? 17 : 41, '#77ffde');
  }
  for (const stolenRed of [false, true]) {
    const t = (stolenRed ? now.us : now.them) >= T.flag ? grab : 0;
    const x = mix(stolenRed ? 349 : 35, stolenRed ? teal + 12 : red - 10, t);
    const y = mix(6, stolenRed ? 28 : 5, t) - 9 * Math.sin(t * Math.PI);
    if (t) box(c, wood, x, y, 2, 34);
    flag(c, stolenRed, x, y, seconds);
  }
}

export const trial: Trial<Castle> = {
  start, play, card, paint,
  sounds: (before, now) => !before.captain ? [[.08, 'horn']] : [
    [.08, 'drum'], [.25, 'stamp'], [.43, now.last === 'guard' ? 'clankHigh' : 'hoof'],
    [.6, now.last === 'ram' ? 'ram' : 'thud'], [.73, now.end ? 'horn' : 'settle'],
  ],
};
