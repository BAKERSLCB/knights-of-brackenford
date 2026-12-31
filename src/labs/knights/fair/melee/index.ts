import { bareheaded, helmetFrame, HELMET_SIZE, KNIGHTS, type KnightId } from '../../../../art/knights';
import { lists } from '../../../../art/knights/fair/lists';
import { actor, box, clamp, ease, frames, marker, mix, shade, sparks, stamp, tumble, type Ctx } from '../players';
import type { Frame, Trial } from '../trial';
import { line, play, remaining, start, type Ring } from './rules';
import { card } from './words';

interface Spot { x: number; y: number; scale: number; left: boolean }
const cloth = (id: KnightId) => id === 'pip' ? 'lastlight-teal' : KNIGHTS[id].house;
function places(s: Ring): Map<KnightId, Spot> {
  const marks = new Map<KnightId, Spot>();
  if (s.end) {
    const pipWon = s.end.champion === 'pip';
    marks.set(s.end.champion, { x: pipWon ? 192 : 233, y: 87, scale: .9, left: !pipWon });
    if (!pipWon) marks.set('pip', { x: 140, y: 89, scale: .71, left: false });
    return marks;
  }
  const { foe, others } = line(s), gap = 33 + others.length * 2;
  marks.set('pip', { x: 192 - gap, y: 88, scale: .72, left: false });
  marks.set(foe.id, { x: 192 + gap, y: 88, scale: .69, left: true });
  const middle = Math.ceil(others.length / 2) - 1;
  others.forEach(({ id }, i) => {
    const centre = 192 + (Math.floor(i / 2) * 2 - middle) * 62;
    marks.set(id, { x: centre + (i % 2 ? 22 : -22), y: 46, scale: .42, left: i % 2 === 1 });
  });
  return marks;
}

function lostHelm(c: Ctx, id: KnightId, spot: Spot, phase: number): void {
  const { x, y, scale, left } = spot, k = clamp(phase);
  if (!k || bareheaded(id) === KNIGHTS[id]) return;
  const spin = Math.floor(k * 15);
  const art = frames.get(`helm-${id}-${spin}`, () => helmetFrame(id, cloth(id), spin));
  const fall = clamp(k / .68), bounce = Math.sin(clamp((k - .68) / .32) * Math.PI) * 8;
  const height = 10 + (1 - fall) * (31 + 62 * fall) + bounce;
  stamp(c, art, HELMET_SIZE, x + (left ? 1 : -1) * k * 58 * scale, y - height * scale, scale, left);
}
function guard(c: Ctx, x: number, y: number, n: number, own: boolean): void {
  box(c, '#201622', x - 8, y - 1, 17, 5);
  for (let i = 0; i < n; i++) box(c, own ? '#72ffda' : '#ff8667', x - 7 + i * 8, y, 7, 3);
}

function paint(c: Ctx, { before, now, call, progress: p, seconds, calm }: Frame<Ring>): void {
  c.drawImage(frames.get('fair-lists', lists), 0, 0);
  const origin = places(before), finish = places(now);
  const engage = ease(p / .38), fly = clamp((p - .41) / .4), change = ease((p - .72) / .28);
  const clock = Math.floor(seconds * 6), first = line(before);
  const prey = now.end ? undefined : line(now).prey.id;
  const up = remaining(before);
  const actors = up.map(({ id }) => {
    const a = origin.get(id)!, b = finish.get(id), stroke = now.blows.find((hit) => hit.from === id);
    const hit = now.blows.find((blow) => blow.to === id);
    const guardNow = now.field.find((f) => f.id === id)!.guard;
    const out = guardNow === 0;
    const target = stroke ? origin.get(stroke.to)! : id === first.foe.id && first.plan !== 'rest' ? origin.get('pip') : null;
    const forward = target ? Math.sign(target.x - a.x) : a.left ? -1 : 1;
    const leap = target && Math.abs(target.y - a.y) > 12;
    const travel = (target ? (target.x - a.x) * (leap ? .91 : .35) : 0) * engage;
    const x = a.x + travel + (hit ? -forward * (out ? 34 : 9) * ease(fly) : 0);
    const y = leap ? mix(a.y, target.y + 5, engage) : a.y;
    const scale = b ? a.scale + (b.scale - a.scale) * change : a.scale;
    return { id, a, b, stroke, hit, out, guardNow, scale, x: b && !out ? mix(x, b.x, change) : x,
      y: b && !out ? mix(y, b.y, change) : y, left: b && change > .5 ? b.left : forward < 0 };
  }).sort((a, b) => a.y - b.y);

  for (const { id, a, b, stroke, hit, out, guardNow, x, y, left, scale } of actors) {
    const home = cloth(id), isPip = id === 'pip';
    if (!b && !out && change > .6) continue;
    c.save();
    if (!b && out) c.globalAlpha = now.end ? 1 : 1 - change;
    shade(c, x, y, scale * 21);
    if (out && fly) {
      tumble(c, id, home, x, y, scale, fly, left, true);
      lostHelm(c, id, a, fly);
    } else {
      const striking = stroke && p >= .2 && p < .68;
      const celebrating = now.end?.champion === id && p >= .88;
      const running = p < .3 || (change > 0 && change < 1);
      const pose = celebrating ? 'cheer' : striking ? 'slash' : running ? 'walk' : 'idle';
      actor(c, id, home, x, y, scale, pose, striking ? Math.min(7, (p - .2) * 16) : running ? seconds * 16 : clock, left);
      if (!now.end && p === 1) {
        guard(c, x, y + 1, guardNow, isPip);
        if (isPip) marker(c, x - 28, y - 32, '#72ffda');
        else if (prey === id && now.wind >= 2 && y < 60) marker(c, x - 16, y - 18, '#ffcf5b');
      }
      if (isPip && call === 1 && p > .25 && p < .56) {
        for (let i = -10; i <= 10; i++) box(c, '#91fff1', x + 16 - i * i * .04, y - 25 + i, 2, 1);
      }
    }
    if (hit && !calm) sparks(c, x + (left ? -8 : 8), y - scale * 34, (p - .37) / .29);
    c.restore();
  }
}

export const trial: Trial<Ring> = {
  start, play, card, paint, duration: 1650,
  sounds: (before, now, call) => {
    const out = remaining(now).length < remaining(before).length;
    return [[.1, 'stamp'], [.36, call === 1 ? 'clankHigh' : 'clankLow'], [.43, 'clankMid'],
      [.69, out ? 'thud' : 'miss'], [.84, out ? 'helmet' : 'settle']];
  },
}
