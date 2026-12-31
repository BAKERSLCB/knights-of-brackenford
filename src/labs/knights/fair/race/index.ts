import { rider } from '../../../../art/knights/fair/riding';
import { fence, ford, grandstand, paddock, post } from '../../../../art/knights/fair/steeple';
import type { HouseId } from '../../../../art/knights/palette';
import type { Coat, KnightId } from '../../../../art/knights/roster';
import { horseFrame, SIZES } from '../../../../art/knights/sprite';
import { downs, frames, mix, part, shadow, splash, tag, type Ctx } from '../track';
import type { Frame, Trial } from '../trial';
import { lead, play, start, type Leg, type Race } from './rules';
import { MOUNTS, type Mount } from './tuning';
import { card, names } from './words';

const coats: Record<Mount, Coat> = { fast: 'grey', steady: 'dun', heavy: 'bay' };
const knights: KnightId[] = ['pip', 'torra', 'bram'];
const silks: HouseId[] = ['lastlight-azure', 'lastlight-ruby', 'emerald'];
const lanes = [89, 36, 62], colors = ['#ffdb6b', '#ffb49e', '#a5f3e1'];

function chooseHorse(ctx: Ctx, seconds: number): void {
  downs(ctx, 'morning', 0, paddock);
  const { x, y } = SIZES.mounted;
  MOUNTS.forEach((m, i) => {
    const at = 70 + 121 * i, f = (Math.floor(seconds * 5) + i * 2) % 8;
    const horse = frames.get('choose-' + m + f, () => horseFrame(coats[m], 'idle', f));
    shadow(ctx, at, 79, 31);
    ctx.drawImage(horse, at - x, 79 - y);
  });
}

function obstacle(ctx: Ctx, leg: Leg, x: number, lane: number): void {
  if (x < -36 || x > 420) return;
  const y = lanes[lane];
  switch (leg.kind) {
    case 'fence': ctx.drawImage(frames.get('rail' + leg.tricky, () => fence(leg.tricky)), x - 17, y - 21); break;
    case 'ford': ctx.drawImage(frames.get('water' + leg.tricky, () => ford(leg.tricky)), x - 33, y - 12); break;
    case 'bend': ctx.drawImage(frames.get('turn', () => post(false)), x - 14, y - 25, 18, 18); break;
    case 'sprint':
      ctx.fillStyle = '#fff8c4'; ctx.fillRect(x, y - 12, 3, 24);
      if (lane === 1) ctx.drawImage(frames.get('flag', () => post(true)), x - 9, 2, 21, 23);
      break;
  }
}

/** Positions are measured back from the leader. Compress the gap at the back to keep all three in view. */
function position(s: Race, index: number): number {
  const gap = lead(s) - s.riders[index].lengths;
  const ahead = s.leg === s.course.length ? 220 : 209;
  return 71 + (ahead - 71) / (1 + .31 * gap);
}

function paint(ctx: Ctx, frame: Frame<Race>): void {
  const { before, now, progress: p, seconds } = frame;
  if (!now.riders.length) { chooseHorse(ctx, seconds); return; }
  const startLine = now.leg === 0, finished = now.leg === now.course.length;
  const stretch = now.course[now.leg - 1], next = now.course[now.leg];
  const distance = 352, roll = startLine ? 0 : finished ? 91 : distance;
  const shift = Math.round(p * roll), at = 292 - shift;
  const travel = Math.max(0, now.leg - 1) * distance + shift;
  downs(ctx, 'morning', travel);
  if (finished || next?.kind === 'sprint') {
    const up = finished && p > .8;
    ctx.drawImage(frames.get('stands' + up, () => grandstand(up)), at + (finished ? 0 : distance) + 42, 0, 139, 32);
  }
  for (const i of [1, 2, 0]) {
    const r = now.riders[i], y = lanes[i];
    if (stretch) obstacle(ctx, stretch, at, i);
    if (next) obstacle(ctx, next, startLine ? at : at + distance, i);
    const from = startLine ? -26 : position(before, i);
    const t = startLine ? part(p, 0, .8) : part(p, .12, .89);
    const x = Math.round(mix(from, position(now, i), t * t * (3 - 2 * t)));
    const d = x - at, over = stretch?.kind === 'fence' || (stretch?.kind === 'ford' && r.pace === 2);
    const u = part(d, -36, 33);
    const hit = r.stumbled && (finished ? p > .35 && p < .72 : d > -14 && d < 60);
    const jump = over ? (i === 1 ? 8 : 18) * 4 * u * (1 - u) * (r.stumbled ? .36 : 1) : 0;
    const victory = finished && p === 1;
    const action = victory ? r.lengths === lead(now) ? 'win' : 'lose' : hit ? 'stumble' : 'gallop';
    const beat = victory ? 3 : (Math.floor((travel + x + 32) / 7) + 3 * i) % 8;
    const scale = i === 0 ? .36 : i === 1 ? .30 : .32;
    const coat = i === 1 ? 'white' : i === 2 ? 'black' : coats[r.mount];
    const sprite = frames.get('chase' + i + action + coat + beat, () => rider(knights[i], silks[i], coat, action, beat));
    shadow(ctx, x, y, Math.round(38 * scale));
    ctx.save(); ctx.translate(x, y - Math.round(jump));
    if (jump) ctx.rotate((u - .5) * .45);
    ctx.drawImage(sprite, -44 * scale, -110 * scale, 104 * scale, 116 * scale); ctx.restore();
    if (finished && hit) splash(ctx, x - 8, y, part(p, .35, .72));
    else if (hit || stretch?.kind === 'ford' && r.pace !== 2) splash(ctx, at, y, part(d, -12, 48), !stretch.tricky && stretch.kind === 'ford');
    if (p < 1 && !jump && !hit) {
      ctx.fillStyle = '#ffe7a6';
      for (let j = 0; j < 6; j++) ctx.fillRect(x - 10 - (shift + j * 9) % 21, y - ((j + shift) % 6), 2, 1);
    }
    const lengths = p < .9 && !startLine ? before.riders[i].lengths : r.lengths;
    tag(ctx, 3, y - 5, names[i] + '  ' + lengths, colors[i]);
  }
}

export const trial: Trial<Race> = {
  start, play, card, paint, duration: 1540,
  sounds(before, now) {
    if (!before.riders.length) return [[0, 'horn'], [.35, 'hoof'], [.48, 'hoof']];
    const r = now.riders[0], kind = before.course[before.leg].kind;
    const sound = kind === 'ford' && (r.stumbled || r.pace !== 2) ? 'splat' :
      r.stumbled ? kind === 'fence' ? 'crack' : 'glance' : 'hoof';
    return [[.04, 'hoof'], [.16, 'hoof'], [.28, 'hoof'], [.45, sound], [.62, 'hoof'], [.75, 'hoof'], [.84, 'hoof']];
  },
};
