import { makeRng } from '../../../../utils/rng';
import { HUNT as H } from './tuning';

export interface Hunt {
  seed: number;
  leg: number;
  pip: number;
  torra: number;
  net: boolean;
  blocked?: boolean;
  last?: 'tracks' | 'shortcut' | 'brambles' | 'net' | 'block';
  finish?: { winner: 'pip' | 'torra' | 'boar'; effort: number; reach: number };
}
export function start(seed: number): Hunt { return { seed, leg: 0, pip: 0, torra: 0, net: false }; }

/** Each fork, and the boar's last turn, were fixed before we set out. */
export function fork(s: Hunt) {
  const rng = makeRng(s.seed ^ (s.leg + 1) * 0x70727);
  return { pace: rng.pick(H.pace), chance: rng.pick(H.chance), roll: rng.int(1, 100) };
}
export function turn(s: Hunt) {
  const rng = makeRng(s.seed ^ 0x57a6), tell = rng.pick(['charge', 'bolt', 'swerve'] as const);
  const reach = rng.pick(H.rivalReach), rival = s.torra + reach;
  // Closest hunter gets the ribbon on equal reach. Torra starts on the inside.
  const needed = Math.max(H.ribbon, rival + Number(s.torra >= s.pip));
  const outOfReach = s.pip + Math.max(...H.reach[tell].slice(0, s.net ? 3 : 2)) < needed;
  return { tell, reach, rival, needed, outOfReach };
}
export function canBlock(s: Hunt): boolean {
  return !s.blocked && fork(s).pace > H.block && s.torra <= s.pip + 1;
}
export function play(s: Hunt, call: number): Hunt {
  if (s.finish || !Number.isInteger(call) || call < 0 || call > 3) return s;
  if (s.leg < H.legs) {
    const { pace, chance, roll } = fork(s);
    if (call === 3) {
      if (!canBlock(s)) return s;
      return { ...s, leg: s.leg + 1, last: 'block', blocked: true,
        pip: s.pip + H.block, torra: s.torra + Math.max(0, pace - H.slow) };
    }
    if (call === 2 && s.net) return s;
    const stride = call === 0 ? H.track : call === 2 ? H.prepare : roll <= chance ? H.cut : 0;
    return { ...s, leg: s.leg + 1, pip: s.pip + stride, torra: s.torra + pace, net: s.net || call === 2,
      last: call === 0 ? 'tracks' : call === 2 ? 'net' : stride ? 'shortcut' : 'brambles' };
  }
  if (call === 2 && !s.net) return s;
  const { tell, rival, needed, outOfReach } = turn(s);
  if (call === 3 && !outOfReach) return s;
  const lunge = makeRng(s.seed ^ 0xa7be).int(1, H.outOf) <= H.desperate;
  const effort = call === 3 ? (lunge ? needed - s.pip : 0) : H.reach[tell][call]!;
  const reach = s.pip + effort;
  const winner = reach >= needed ? 'pip' : rival >= H.ribbon ? 'torra' : 'boar';
  return { ...s, finish: { winner, effort, reach } };
}
