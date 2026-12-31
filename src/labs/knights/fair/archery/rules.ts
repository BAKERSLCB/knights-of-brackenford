import { makeRng } from '../../../../utils/rng';
import { HIT_CHANCE, SHOOT, TARGETS, type Target } from './tuning';

export interface Mark { target: Target; gust: boolean; rival: number }
export interface Archer { pace: number; hits: number; hit: boolean }
export interface Run { seed: number; course: Mark[]; shot: number; you: Archer; iri: Archer }

export const score = (r: Archer) => r.pace + r.hits * SHOOT.hit;
export const gap = (s: Run) => score(s.you) - score(s.iri);
export const chance = (m: Mark, pace: number) => Math.max(SHOOT.floor, HIT_CHANCE[m.target][pace] - (m.gust ? SHOOT.gust[pace] : 0));

export function start(seed: number): Run {
  const rng = makeRng(seed ^ 0x53d67);
  const course = rng.shuffle(TARGETS).map(target => ({
    target, gust: rng.int(0, 2) === 0,
    rival: target === 'wheel' || target === 'roundel' ? rng.pick([1, 2, 2]) :
      target === 'bell' ? rng.pick([1, 1, 2]) : rng.pick([0, 0, 1]),
  }));
  const archer = () => ({ pace: 0, hits: 0, hit: false });
  return { seed, course, shot: 0, you: archer(), iri: archer() };
}

export function play(s: Run, call: number): Run {
  const m = s.course[s.shot];
  if (!m || !Number.isInteger(call) || call < 0 || call >= SHOOT.pace.length) return s;
  // One roll each per mark. Waiting changes the chance, never the draw or Iri's aim.
  const loose = (r: Archer, pace: number, salt: number) => {
    const roll = makeRng(s.seed ^ ((s.shot + 1) * 0xa45b) ^ salt).int(1, 100);
    const hit = roll <= chance(m, pace);
    return { pace: r.pace + pace, hits: r.hits + Number(hit), hit };
  };
  return { ...s, shot: s.shot + 1, you: loose(s.you, call, 0x2025), iri: loose(s.iri, m.rival, 0x2018) };
}
