import { ARROW_RADIUS, arrowArt } from '../../../../art/knights/archer';
import { bowRider } from '../../../../art/knights/fair/bow';
import { rider } from '../../../../art/knights/fair/riding';
import { bell, belfry, roundel, shutters, wheel } from '../../../../art/knights/fair/targets';
import type { KnightSound } from '../../../../knights/sound/presets';
import { downs, frames, mix, part, shadow, tag, type Ctx } from '../track';
import type { Frame, Trial } from '../trial';
import { gap, play, score, start, type Run } from './rules';
import { SHOOT, type Target } from './tuning';
import { card, impact, lane } from './words';

const firstMark = 329, runUp = 106, travel = 368, flight = .245;
const loose = (you: boolean, pace: number) => (you ? .26 : .11) + (2 - pace) * .056;
function ease(p: number, a: number, b: number) {
  const t = part(p, a, b);
  return t * t * (3 - t * 2);
}

function target(ctx: Ctx, type: Target, x: number, y: number, seconds: number, exposure: number) {
  const ox = x - 24, oy = y - 36;
  shadow(ctx, x, y, 17);
  if (type === 'bell') {
    ctx.drawImage(frames.get('belfry', belfry), ox, oy);
    const angle = .57 * Math.sin(seconds * 6);
    ctx.save(); ctx.translate(x, oy + 5); ctx.rotate(angle);
    ctx.drawImage(frames.get('bell', bell), -12, 0); ctx.restore();
    return [x - 14 * Math.sin(angle), oy + 5 + 14 * Math.cos(angle)];
  }
  if (type === 'wheel') {
    const turn = Math.floor(seconds * 12) % 8, closing = Math.round(7 * exposure);
    ctx.drawImage(frames.get('wheel' + turn + closing, () => wheel(turn, closing)), ox, oy);
  } else if (type === 'shutter') {
    const open = 2 + Math.round(exposure * 6);
    ctx.drawImage(frames.get('gate' + open, () => shutters(open)), ox, oy);
  } else ctx.drawImage(frames.get('roundel', roundel), ox, oy);
  return [x, oy + 18];
}

/** Follow the tip all the way to the mark. A low miss sticks in the dirt in front of it. */
function arrow(ctx: Ctx, from: number, y: number, mark: number[], hit: boolean, p: number, land: number): void {
  const u = part(p, land - flight, land);
  if (!u) return;
  const end = hit ? mark[0] : mark[0] - 27, bottom = hit ? mark[1] : y + 1;
  const rise = 8, x = mix(from, end, u), high = mix(y - 26, bottom, u) - 4 * rise * u * (1 - u);
  const slope = (bottom - y + 26 + 4 * rise * (2 * u - 1)) / Math.max(1, firstMark - runUp * land - (hit ? 0 : 27) - from);
  const angle = 3 * Math.round(Math.atan(slope) * 60 / Math.PI);
  const shaft = frames.get('shaft' + angle, () => arrowArt(angle));
  const r = ARROW_RADIUS * mix(.51, .92, Math.min(u * 3, 1));
  if (u < 1) {
    ctx.fillStyle = '#fff8a1';
    for (let i = 0; i < 5; i++) ctx.fillRect(Math.round(x - 22 - 6 * i), Math.round(high - slope * (22 + 6 * i)), 5 - i, 1);
  }
  ctx.drawImage(shaft, x - r, high - r, r * 2, r * 2);
  const pop = part(p, land, land + .22);
  if (pop <= 0 || pop >= 1) return;
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * i / 6, d = pop * (i % 2 ? 25 : 17);
    const lift = hit ? d * Math.sin(a) : (i % 5 + 1) * 11 * pop * (1 - pop);
    ctx.fillStyle = hit ? i % 2 ? '#ffed40' : '#ffffff' : i % 2 ? '#5b352b' : '#ffc464';
    ctx.fillRect(Math.round(x + Math.cos(a) * d), Math.round(high - lift), i % 2 + 2, 2);
  }
}

function paint(ctx: Ctx, f: Frame<Run>): void {
  const { before, now, call, seconds } = f, p = call === -1 ? 0 : f.progress;
  const m = before.course[before.shot], next = now.course[now.shot];
  const roll = next ? ease(p, .78, 1) : 0, shift = Math.round(mix(runUp * p, travel, roll));
  const scroll = before.shot * travel + shift;
  downs(ctx, 'sunset', scroll);
  const wind = (roll < .5 ? m : next).gust;
  if (wind) {
    ctx.fillStyle = '#fff2c38f';
    for (let j = 0; j < 17; j++) ctx.fillRect(384 - Math.round((j * 147 + seconds * 172) % 400), 5 + 5 * j, 9 + j % 17, 1);
  }
  // Iri shoots first. Each pace gain and each hit moves the field independently.
  const gained = (you: boolean, t: number) => {
    const pace = you ? call : m.rival, hit = you ? now.you.hit : now.iri.hit;
    const at = loose(you, pace) + flight;
    return ease(t, .08, .48) * pace + (hit ? SHOOT.hit * ease(t, at, at + .23) : 0);
  };
  for (const you of [false, true]) {
    const y = you ? 84 : 40, r = you ? now.you : now.iri;
    const release = loose(you, you ? call : m.rival), land = release + flight;
    const ahead = (t: number) => gap(before) + gained(true, t) - gained(false, t);
    const position = (t: number) => 115 + (you ? 1 : -1) * Math.max(-55, Math.min(55, 8 * ahead(t)));
    const x = Math.round(position(p)), at = firstMark - shift;
    const still = p === 1 && !next;
    if (at > -24) {
      const exposure = ease(Math.min(p, land), loose(you, 2) + flight - .025, loose(you, 0) + flight);
      const mark = target(ctx, m.target, at, y, still ? 0 : seconds, exposure);
      if (p >= release) arrow(ctx, position(release) + 12, y, mark, r.hit, p, land);
    }
    if (next && at + travel < 408) target(ctx, next.target, at + travel, y, seconds, 0);
    const who = you ? 'cael' : 'iri', silk = you ? 'lastlight-azure' : 'lastlight-ruby', coat = you ? 'dun' : 'grey';
    const won = gap(now) * (you ? 1 : -1) > 0;
    const pull = p < release ? 1 + Math.round(2 * part(p, 0, release)) : roll > .65 ? 1 : -1;
    const step = (Math.floor(scroll / 7 + seconds * 8) + (you ? 3 : 0)) % 8;
    const sprite = still ? frames.get('end' + who + won, () => rider(who, silk, coat, won ? 'win' : 'lose', 3)) :
      frames.get('bow' + who + pull + step, () => bowRider(who, silk, coat, step, pull));
    shadow(ctx, x, y, 15);
    ctx.drawImage(sprite, x - 19, y - 47, 45, 50);
    const n = score(you ? before.you : before.iri) + Math.round(gained(you, p));
    tag(ctx, 3, y - 7, lane(you, n), you ? '#ffdb6b' : '#ffb49e');
    if (p >= land && roll < .5) tag(ctx, 328, y - 17, impact(r.hit), r.hit ? '#80ffbd' : '#ffb49e');
  }
}

export const trial: Trial<Run> = {
  start, play, card, paint, duration: 1780,
  sounds(before, now, call) {
    const m = before.course[before.shot];
    const cues: [number, KnightSound][] = [[.01, 'hoof'], [.74, 'hoof'], [.85, 'hoof'], [.94, 'hoof']];
    for (const you of [false, true]) {
      const at = loose(you, you ? call : m.rival), hit = you ? now.you.hit : now.iri.hit;
      cues.push([at, 'bowstring'], [at + flight, hit ? m.target === 'bell' ? 'clankHigh' : 'clankMid' : 'miss']);
    }
    return cues.sort((a, b) => a[0] - b[0]);
  },
};
