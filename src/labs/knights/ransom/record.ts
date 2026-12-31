// The record comes from the same four-a-side rules as the tour. No result is picked in advance.
import { KNIGHTS, type KnightId } from '../../../art/knights';
import { muster, musterCall, standing, TEAM, type Fighter, type Melee, type Muster, type Side } from '../../../knights/melee';
import type { Order } from '../../../knights/people';
import { other } from '../../../match/joust';
import { COLOURS, FOUR, RANSOM as T, SIDES } from './tuning';

export function team(side: Side): Fighter[] {
  return FOUR[side].map((id) => {
    const { name, order, stats } = KNIGHTS[id];
    return { house: COLOURS[side], id, name, order: order as Order, stats };
  });
}

export const lineUp = (seed: number, player: Side = 'left'): Muster => muster(seed, team(player), team(other(player)));
/** Leave the calls to the two captains. The interactive version plays the calls the player actually made. */
export function record(start: Muster): Melee {
  let m = start;
  while (!m.melee?.verdict) m = musterCall(m);
  return m.melee;
}

/** The melee screen puts the player on the left. In the hall, sides always refer to the houses in FOUR. */
export const winnerOf = (m: Melee): Side => m.men.find((p) => p.side === m.verdict!.winner)?.who.house === COLOURS.left ? 'left' : 'right';
export const upright = (m: Melee, side: Side): number => standing(m.men).filter((p) => p.who.house === COLOURS[side]).length;

export interface Capture { keeper: Side; home: Side; captain: KnightId; age: number }
/** A rout, with a losing captain on the ground. Never a judges' or a banner win, a draw, or somebody missing. */
export function captured(m: Melee, age: number): Capture | null {
  if (!Number.isInteger(age) || age < T.age || !m.beats.length || m.verdict?.by !== 'last standing') return null;
  const keeper = winnerOf(m), home = other(keeper);
  if (standing(m.men, m.verdict.winner).length < T.standing || standing(m.men, other(m.verdict.winner)).length) return null;
  const side = (s: Side) => s === keeper ? m.verdict!.winner : other(m.verdict!.winner);
  if (m.men.length !== 2 * TEAM || !SIDES.every((s) => FOUR[s].every((id) => m.men.some((p) => p.side === side(s) && p.who.id === id && p.who.house === COLOURS[s])))) return null;
  const captain = FOUR[home][0];
  if (!m.beats[m.beats.length - 1]!.blows.some((b) => b.landed && b.floored && b.on === captain && FOUR[keeper].some((id) => b.by === id))) return null;
  return { keeper, home, captain, age };
}
