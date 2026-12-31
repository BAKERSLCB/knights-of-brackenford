import { makeRng } from '../../../../utils/rng';
import { CASTLE as T } from './tuning';

export type Duty = (typeof T.duties)[number];
export interface Castle {
  seed: number;
  captain?: Duty;
  round: number;
  us: number;
  them: number;
  recalls: number;
  last?: Duty;
  end?: { won: 'us' | 'them' | 'level'; took: 'both' | 'red' | 'teal' | 'neither' };
}
export function start(seed: number): Castle {
  return { seed, round: 0, us: 0, them: 0, recalls: T.defence };
}
/** The banners are equally far away. Their guards choose one lane and their raiders use another crew. */
export function raid(s: Castle) {
  const rng = makeRng(s.seed ^ Math.imul(1 + s.round, 0x37996));
  return { guarded: rng.pick(['ram', 'ladder'] as const), lane: rng.pick(['ram', 'ladder'] as const), push: rng.pick(T.raid) };
}
export function gain(s: Castle, duty: Duty): number {
  if (duty === 'guard') return T.shove;
  const strength = raid(s).guarded === duty ? T.resisted : T.ready;
  return Math.max(1, strength + (duty === s.captain ? T.captain : 0) - (duty === s.last ? T.tired : 0));
}
export function play(s: Castle, call: number): Castle {
  const duty = T.duties[call];
  if (s.end || !duty) return s;
  if (!s.captain) return { ...s, captain: duty, recalls: s.recalls + Number(duty === 'guard') };
  if (duty === 'guard' && !s.recalls) return s;
  const us = s.us + gain(s, duty), them = s.them + (duty === 'guard' ? 0 : raid(s).push);
  const next: Castle = { ...s, round: s.round + 1, us, them, last: duty, recalls: s.recalls - Number(duty === 'guard') };
  if (Math.max(us, them) >= T.flag || next.round === T.bell) {
    next.end = {
      won: us > them ? 'us' : them > us ? 'them' : 'level',
      took: us >= T.flag ? (them >= T.flag ? 'both' : 'red') : them >= T.flag ? 'teal' : 'neither',
    };
  }
  return next;
}
