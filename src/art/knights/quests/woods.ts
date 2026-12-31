// The humming thing has two habits. The arrow either parts its cord or angers it.
// Draw the same party and the same ending at any time, including after a skip.
import { noise2, type PixelBuffer } from '../../pixel';
import { ARCHER_SIZE, archerFrame, ARROW_RADIUS, arrowArt, bowPose, DRAWN } from '../archer';
import { FALL_SIZE, fallFrame, LANDED } from '../fall';
import { livery, type HouseId } from '../palette';
import { poseAt } from '../pose';
import { withReaction } from '../reaction';
import type { Figure } from '../roster';
import { beat } from './beat';
import { goose } from './beasts';
import { place } from './cast';
import { beast, boot, eyes, trunk } from './monster';
import { note } from './props';
import type { Scene } from './scene';
import { Stage } from './stage';

/** A clearing seen by moonlight. Only this layer is expensive, and it holds still. */
function clearing(s: Stage): void {
  const { b } = s;
  s.sky([0x332550, 0x534985, 0xdc8591, 0xffc183, 0xffda8d], 0, 122);
  b.ball([0xf8b880, 0xffdaa2, 0xffebba, 0xfff4cd, 0xfff6e0], 86, 35, 21); b.stamp(null);
  s.hill(0x936181, 87, 11, 7);
  for (const [row, count, w, tint] of [[0, 36, 1.2, 0x775075], [1, 20, 2.5, 0x4c4269], [2, 10, 4, 0x292745]] as const) {
    for (let i = 0; i < count; i++) {
      const x = Math.round((i + noise2(i, row, 23)) * 256 / count);
      if (x > 51 && x < 119) continue;
      const tip = x + (noise2(row, i, 71) - 0.5) * 20;
      s.out.fillPoly([{ x: x - w, y: 120 }, { x: tip - 1, y: 0 }, { x: tip + 1, y: 0 }, { x: x + w, y: 120 }], tint);
      for (let j = 1; j < 5; j++) s.out.line(tip + (x - tip) * j / 6, j * 20, x + (j % 2 ? -12 : 12), j * 20 - 15, tint);
    }
    s.mist(0xffbe96, 88 + row * 7, row + 18, 0.14);
  }
  s.ground([0x172436, 0x223344, 0x324b48, 0x597556, 0xc9c273], s.hill(0, 108, 3, 5), 73);
  trunk(s, 28, 113, 7, 2); trunk(s, 244, 128, 13, 3); trunk(s, 4, 137, 12, 5);
  s.dark(0x171128, 0.52, [{ x: 86, y: 44, r: 108 }, { x: 116, y: 125, r: 130 }]);
  for (const [x, y, turn] of [[16, 147, 12], [196, 152, -55], [221, 150, 25], [142, 135, -23]] as const) boot(s, x, y, turn);
  for (let i = 0; i < 34; i++) {
    const x = Math.floor(noise2(i, 6, 42) * 256), y = x % 3 ? 159 : 120;
    s.out.line(x, y, x - 2, y - 5, 0x0e2033); s.out.line(x, y, x + 3, y - 3, 0x142637);
  }
}

const ramp = (ms: number, from: number, to: number): number => Math.max(0, Math.min(1, (ms - from) / (to - from)));
const smooth = (n: number): number => n * n * (3 - 2 * n);
const arc = (t: number): number => 4 * t * (1 - t);
export const SHOT = 2100, STRIKE = 2500, END = 5400;

/** The knot on the far side of the branch. The arrow always leaves the real bow tip. */
function shoot(s: Stage, figure: Figure, house: HouseId, x: number, y: number, ms: number, bird: boolean, won: boolean): void {
  const target = bird ? [159, 101] as const : [179, 102] as const, loose = ms >= SHOT;
  const draw = loose ? 0 : DRAWN * smooth(ramp(ms, 1100, 1940)), aim = 7;
  const spec = { house, aim, draw: DRAWN, nocked: true, action: 'draw' } as const;
  const raise = smooth(ramp(ms, 650, 1260)), lower = smooth(ramp(ms, STRIKE + 100, STRIKE + 640));
  const body = archerFrame(figure, { ...spec, draw, aim: aim - 34 * (1 - raise + lower), nocked: !loose,
    action: lower ? 'lower' : loose ? 'follow' : 'draw', ...(ms < 780 ? { stride: Math.floor(ms / 95) } : {}) });
  s.shadow(x, y, 15);
  s.out.blit(body, Math.round(x) - ARCHER_SIZE.x, y - ARCHER_SIZE.y);
  if (!loose || ms > STRIKE + 80) return;
  const { tip } = bowPose(figure, spec), t = ramp(ms, SHOT, STRIKE);
  const endX = target[0] + (!won && !bird ? 38 : 0), endY = target[1] + (won ? 0 : bird ? 5 : 26);
  const dx = endX - (x + tip[0]), dy = endY - (y + tip[1]);
  const arrow = arrowArt(Math.atan2(dy - 14 * (1 - 2 * t), dx) * 180 / Math.PI);
  s.out.blit(arrow, Math.round(x + tip[0] + t * dx) - ARROW_RADIUS, Math.round(y + tip[1] + t * dy - 3.5 * arc(t)) - ARROW_RADIUS);
}

/** The figures land in order, with the one nearest the beast taking the first tumble. */
function party(s: Stage, who: readonly Figure[], house: HouseId, ms: number, bird: boolean, won: boolean): void {
  for (let i = who.length - 1; i >= 0; i--) {
    const k = who[i]!, local = Math.max(0, ms - i * 90), advance = ramp(local, 0, 780);
    const x = Math.round(108 - i * (who.length > 3 ? 29 : 39) - (1 - advance) * 19), y = [144, 132, 151, 132][i]!;
    if (!won && local >= 3010) {
      const t = ramp(local, 3010, 3440), f = t < 1 ? Math.floor(t * LANDED) : Math.min(9, LANDED + Math.floor((local - 3440) / 95));
      const fall = fallFrame(withReaction(k, 'defeat'), house, f), cx = Math.max(28, x - Math.round(9 * t));
      s.shadow(cx, y, 20);
      s.out.blit(fall, cx - FALL_SIZE.x, Math.round(y - 34 + 21 * t - 17 * arc(t)) - FALL_SIZE.y);
    } else if (won && local >= 3320) {
      const step = Math.min(5, Math.floor((local - 3320) / 125));
      place(s, withReaction(k, 'victory'), house, { x, y, pose: 'cheer' }, poseAt('cheer', step, false));
    } else if (i === 0) shoot(s, k, house, x, y, ms, bird, won);
    else {
      const onWay = advance < 1, acting = local > 2230 && local < 2770;
      const pose = onWay ? poseAt('walk', Math.floor(local / 95), false) : acting ? poseAt('slash', Math.floor((local - 2230) / 95), false) : poseAt('idle', Math.floor(local / 140), false);
      place(s, k, house, { x, y, pose: 'ready' }, pose);
    }
  }
}

function clash(s: Stage, ms: number, bird: boolean, won: boolean): void {
  const { b } = s, hit = ms >= STRIKE, run = smooth(ramp(ms, 3030, 5250));
  const recoil = beat(ms, STRIKE, 2780, 3190), lunge = beat(ms, 2540, 3030, 3960);
  const x = Math.round(203 - 10 * smooth(ramp(ms, 400, 1430)) + (won ? recoil * 14 + run * 120 : -lunge * 42));
  const y = Math.round(127 - 2 * Math.sin(ms / 290) - (won ? recoil * 15 + Math.abs(Math.sin(run * 16)) * 7 : 14 * arc(ramp(ms, 2660, 3030))));
  const mood = !hit ? 'lurking' : won ? 'fleeing' : 'grinning';
  s.shadow(x, 132, 39);
  beast(s, x, y, mood, won ? Math.sin(run * 16) : -lunge, !won && hit ? lunge : 0);
  eyes(s, x, y, mood);
  if (!hit) {
    for (let i = 0; i < 3; i++) {
      const n = (ms / 1520 + i / 3) % 1;
      note(s, 147 - 41 * n, 64 - 55 * n);
    }
  }
  if (bird && (!hit || !won)) {
    const end = x - 44 - lunge * 21, hand = y - 20 - lunge * 24;
    b.line(0x211326, end, hand + 1, 158, 103, 169, 125);
    b.line(0xffcc7c, end, hand, 159, 102, 170, 124);
    b.ball([0x663913, 0xab5522, 0xc8792b, 0xffc254, 0xffeb9b], 159, 102, 4, 4); b.stamp();
  }
  if (hit && ms < 2820) {
    const t = ramp(ms, STRIKE, 2820), ox = bird ? 159 : won ? 179 : 217, oy = bird ? 102 : won ? 102 : 128;
    for (let j = 0; j < 9; j++) {
      const a = 2 * Math.PI * j / 9, dx = Math.cos(a), dy = Math.sin(a);
      s.out.line(ox + dx * t * 24, oy + dy * t * 24, ox + dx * (12 + 12 * t), oy + dy * (12 + 12 * t), j % 2 ? 0xffba58 : 0xfffae3);
    }
  }
  if (won && !bird && hit) {
    for (let j = 0; j < 11; j++) {
      const t = ramp(ms - j * 105, STRIKE, 3550);
      if (t > 0) boot(s, 191 - t * (35 + 75 * noise2(1, j, 55)), 75 + t * (63 + j % 4 * 6) - 54 * arc(t), 515 * t + j * 80);
    }
  }
}

/** Render a bounded moment against a pre-painted background. A replay never touches the game. */
export function woodFilm(who: readonly Figure[], house: HouseId, bird: boolean, won: boolean): (ms: number) => PixelBuffer {
  const s = new Stage(), { b } = s, c = livery(house);
  clearing(s);
  const background = s.out.data.slice();
  return (ms) => {
    s.out.data.set(background);
    for (let j = 0; j < 20; j++) {
      const x = noise2(5, j, 10) * 256 + Math.sin(j + ms / 900) * 6, y = noise2(2, j, 10) * 128 + Math.cos(j * 20 + ms / 500) * 3;
      s.out.set(Math.round(x), Math.round(y), 0xffeb89, 0.55 + 0.45 * Math.sin(j + ms / 230));
    }
    clash(s, ms, bird, won);
    party(s, who, house, ms, bird, won);
    if (bird) {
      const free = won && ms >= STRIKE, hop = free ? beat(ms, STRIKE, 2900, 3260) : 0;
      const chase = free ? smooth(ramp(ms, STRIKE, 3570)) : 0, run = free ? smooth(ramp(ms, 3660, 4810)) : 0;
      const x = Math.round(169 + chase * 41 - run * 73), y = Math.round(137 - hop * 55 + 12 * run - Math.abs(Math.sin(run * 11)) * 6);
      s.shadow(x, 140 + run * 10, 9);
      goose(b, x, y, hop > 0 || ms > 4600 || ms % 820 < 250, !free || run > 0, free ? c : undefined, true);
      if (ms > 4540 && won) note(s, x - 14, y - 32);
    }
    return s.out;
  };
}

export const rescue: Scene = {
  says: {
    away: '{party} in the woods, watching a goose tethered to a humming monster.',
    won: '{party} cheering. The goose has chased the beast out of the woods.',
    lost: '{party} flat on the ground. The monster is still holding the cord.',
  },
  paint(s, { who, house, ending }) {
    const at = woodFilm(who, house, true, ending === 'won');
    s.out.blit(at(ending === 'away' ? 1300 : END), 0, 0);
  },
};
