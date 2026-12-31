import { makeRng } from '../../../../utils/rng';
import { PEN } from './tuning';

export type Side = -1 | 1;
export type Knight = 'pip' | 'bram';
export interface Dash { nose: Side; flick: boolean; bram: Side; straw: boolean }
export interface Pen {
  dashes: Dash[];
  turn: number;
  first?: Knight;
  winner?: Knight | 'pig';
  both?: boolean;
}

const sides = [-1, 1] as const;
export const way = (d: Dash): Side => d.flick ? d.nose === 1 ? -1 : 1 : d.nose;
export const canBlock = (s: Pen) => !s.winner && s.turn === 1 && (s.first === 'bram' || s.dashes[s.turn].straw);

export function start(seed: number): Pen {
  const rng = makeRng(seed ^ 0x8110);
  const dashes = Array.from({ length: PEN.runs }, (_, turn) => ({
    nose: rng.pick(sides), flick: !!rng.int(0, 1), bram: rng.pick(sides),
    straw: turn === 1 && rng.int(1, PEN.strawIn) === 1,
  }));
  return { dashes, turn: 0 };
}

export function play(s: Pen, call: number): Pen {
  if (s.winner) return s;
  // Spend the dive to get between Bram and the pig. She runs again in the open.
  if (call === PEN.block) return canBlock(s) ? { ...s, turn: s.turn + 1, first: 'pip' } : s;
  if (call !== PEN.left && call !== PEN.right) return s;
  const dash = s.dashes[s.turn], lane = way(dash), pip = sides[call] === lane;
  if (!s.turn) return { ...s, turn: 1, first: pip ? 'pip' : 'bram' };
  const bram = dash.bram === lane;
  const winner = pip && (!bram || s.first === 'pip') ? 'pip' : bram ? 'bram' : 'pig';
  return { ...s, turn: s.turn + 1, winner, both: pip && bram };
}
