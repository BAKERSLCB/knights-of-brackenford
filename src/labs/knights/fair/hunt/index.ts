import { BEAST_SIZE, BEAST_STILL, beastArt } from '../../../../art/knights/beasts';
import { oaks, wood } from '../../../../art/knights/fair/land';
import { actor, box, clamp, ease, frames, marker, mix, shade, sparks, stamp, tumble, type Ctx } from '../players';
import type { Frame, Trial } from '../trial';
import { play, start, turn, type Hunt } from './rules';
import { HUNT } from './tuning';
import { card } from './words';

function layer(c: Ctx, near: boolean, scroll: number): void {
  const art = frames.get(`oak-${near}`, () => oaks(near)), x = -Math.round(scroll) % 384;
  c.drawImage(art, x, 0); c.drawImage(art, x + 384, 0);
}
export function ribbon(c: Ctx, x: number, y: number): void {
  box(c, '#942341', x - 4, y - 3, 9, 6);
  box(c, '#f33c51', x - 3, y - 2, 7, 4);
  box(c, '#ffdc47', x - 1, y - 1, 3, 3);
  for (let k = 1; k < 8; k++) for (const d of [-1, 1]) box(c, '#f83751', x + d * k * .65, y + k, 2, 1);
}
function paint(c: Ctx, { before, now, progress: p, call, seconds, calm }: Frame<Hunt>): void {
  const end = now.finish, moving = p < 1, lunge = end ? ease(p / .57) : 0, fly = end ? clamp((p - .55) / .45) : 0;
  const scroll = before.leg * 56 + (end ? 0 : ease(p) * (now.leg - before.leg) * 56);
  c.drawImage(frames.get('hunt-land', wood), 0, 0);
  layer(c, false, scroll);
  if (!calm) for (let k = 0; k < 14; k++) {
    const leaf = (k * 8 + seconds * 8) % 94;
    box(c, k % 2 ? '#fcb535' : '#fb772a', 384 - ((k * 131 + seconds * 12 + scroll) % 393) + Math.sin(leaf / 4) * 4, leaf, 3, 1);
  }
  const bend = ease(p), px = 106 + mix(13 * before.pip, 13 * now.pip, bend);
  const tx = 106 + mix(13 * before.torra, 13 * now.torra, bend);
  const winner = end?.winner, stumble = now.last === 'brambles' && !end && p > .45 && p < .88;
  const dive = end && call === 3 ? Math.sin(lunge * Math.PI) : 0;
  const pipX = mix(px, 246, lunge) - (winner === 'pip' ? 46 * ease(fly) : 0) - (stumble ? 9 : 0) - (winner === 'pip' ? 0 : 45 * ease(fly));
  const cross = !end && now.last === 'block' ? Math.sin(Math.PI * p) : 0;
  const torraX = mix(tx, 268, lunge) - 12 * cross + (winner === 'pip' ? 12 * ease(fly) : 0), stride = Math.floor(seconds * (moving ? 15 : 6));
  shade(c, torraX, 44, 13); shade(c, pipX, 87, 17);
  actor(c, 'torra', 'lastlight-ruby', torraX, 44, .52,
    winner === 'torra' && fly > .15 ? 'cheer' : moving && fly === 0 ? 'walk' : 'idle', stride);
  const mood = turn(now).tell, reveal = now.leg === HUNT.legs && (end || p > .78);
  const charge = reveal && mood === 'charge', running = moving && fly < .25;
  const bx = mix(303, 272, lunge) + mix(0, 74, ease(fly)), by = 79 - (end && mood === 'swerve' ? Math.sin(Math.PI * p) * 10 : 0);
  const gait = stride % 8, boar = frames.get(`boar-${gait}-${running}-${charge}`, () => beastArt('boar', {
    ...BEAST_STILL, gait: gait / 8, amp: running ? 1 : 0, jaw: charge ? .8 : 0, nod: charge ? 16 : -4,
    y: running ? -Math.abs(Math.sin(gait * Math.PI / 4)) * 3 : 0, tail: gait % 4,
  }));
  shade(c, bx, by, 24);
  stamp(c, boar, BEAST_SIZE, bx, by, .72, charge && fly < .15);
  if (!winner || fly < .1 || winner === 'boar') ribbon(c, bx - 6, by - 36);
  else ribbon(c, winner === 'pip' ? pipX + 14 : torraX + 12, winner === 'pip' ? 30 : 17);
  if (fly && winner !== 'pip') tumble(c, 'pip', 'lastlight-teal', pipX, 87, .7, fly, false);
  else actor(c, 'pip', 'lastlight-teal', pipX, 87 - 25 * dive - 16 * cross, .72, winner === 'pip' && fly ? 'cheer' : moving ? 'walk' : 'idle', stride, false, now.net);
  if (!end) marker(c, pipX - 20, 63, '#72ffda');
  if (cross) sparks(c, torraX - 6, 45, p, '#ce7841');
  if (stumble) sparks(c, pipX + 8, 71, (p - .45) / .43, '#fb793a');
  if (end && call === 2 && p < .74) {
    const span = Math.round(13 * lunge);
    for (let dy = -span; dy <= span; dy++) for (let dx = -span; dx <= span; dx++) {
      if (Math.abs(dx) + Math.abs(dy) <= span && (dx + dy) % 4 === 0) box(c, '#ffecae', mix(pipX, bx, lunge) + dx, 52 + dy, 1, 1);
    }
  }
  if (!calm && fly) sparks(c, 258, 55, fly);
  layer(c, true, scroll * 2);
}

export const trial: Trial<Hunt> = {
  start, play, card, paint,
  sounds: (_, now) => now.finish ? [[.1, 'growl'], [.53, now.finish.winner === 'pip' ? 'squeal' : 'thud']]
    : [[.08, 'hoof'], [.22, 'hoof'], [.46, now.last === 'brambles' ? 'splat' : 'hoof'], [.8, now.leg === HUNT.legs ? 'growl' : 'hoof']],
}
