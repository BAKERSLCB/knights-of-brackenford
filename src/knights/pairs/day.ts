// src/knights/pairs/day.ts — two of a house at an event for pairs: what they are told, how each house likes to do it, and one fight of the day
// from the four of them to the finish. The tour asks for this and nothing else in here (src/knights/tourney/sports.ts).
import type { Feeling } from '../bonds';
import type { Rng } from '../../utils/rng';
import { branch, chance } from '../people/roll';
import type { StyleId } from '../rivals/styles';
import { OLD_FOOT, type FootEntrant } from './foot';
import { fightPairs, startPairs } from './pairs';
import { FOOT_TUNING, PAIRS_DAY } from './tuning';
import { IF_DOWN, WAYS_TO_FIGHT, type IfDown, type PairFighter, type PairsFight, type PairsSide, type Side, type WayToFight } from './types';

/** What your two are told before each fight: how to go about it, and what to do when one of them goes down. */
export const PAIR_CALLS = WAYS_TO_FIGHT.flatMap((way) => IF_DOWN.map((down) => `${way}.${down}` as const));
export type PairCall = (typeof PAIR_CALLS)[number];
export const pairCall = (way: WayToFight, down: IfDown): PairCall => `${way}.${down}`;
export function pairTold(call: PairCall): { way: WayToFight; down: IfDown } { const [way, down] = call.split('.') as [WayToFight, IfDown]; return { way, down }; }

/** What each lord or lady's pairs are taught. Nobody taught Lord Oddwick's (`moon`). None of them throws it in: that loses seven fights in ten. */
export const PAIR_HABITS: Readonly<Partial<Record<StyleId, { way: WayToFight; down: IfDown }>>> = {
  soup: { way: 'backs', down: 'fetch' }, hedge: { way: 'each', down: 'leave' }, cows: { way: 'both', down: 'fetch' },
  noon: { way: 'backs', down: 'leave' }, bills: { way: 'each', down: 'fetch' }, blunt: { way: 'both', down: 'leave' },
};
/** What beats each way of fighting. */
export const ANSWER_TO: Readonly<Record<WayToFight, WayToFight>> = { both: 'backs', backs: 'each', each: 'both' };

export interface PairSide { team: readonly FootEntrant[]; /** How the two of them get on. */ feeling?: Feeling | null }
/** One fight of the day. `call` is what yours were told, once they have been. */
export interface PairsDay { seed: number; left: PairSide; right: PairSide; /** How many points better anybody from another house fights. What it is now, if it doesn't say. */ drilled?: number; fight: PairsFight | null; call: PairCall | null }

const styleOf = ({ team }: PairSide): StyleId | undefined => team.find((e) => e.style)?.style;
/** What two people do with nobody to tell them: their house's habit more often than not, or, with no habit, whatever beats what the others are known for. */
function ownCall(us: PairSide, them: PairSide, dice: Rng): PairCall {
  const style = styleOf(us), habit = style && PAIR_HABITS[style], keeps = chance(dice, FOOT_TUNING.loyal), any = pairCall(dice.pick(WAYS_TO_FIGHT), dice.pick(IF_DOWN)), foe = styleOf(them), theirs = foe && PAIR_HABITS[foe]?.way;
  return style ? (habit ? pairCall(keeps ? habit.way : pairTold(any).way, habit.down) : any) : theirs ? pairCall(ANSWER_TO[theirs], 'fetch') : any;
}
/** What the ones on the right have made up their minds to do, for somebody who has watched them. */
export const theirCall = ({ seed, left, right }: Pick<PairsDay, 'seed' | 'left' | 'right'>): PairCall => ownCall(right, left, branch(seed, 'right decides'));

const better = (stats: FootEntrant['stats'], by: number): FootEntrant['stats'] => Object.fromEntries(Object.entries(stats).map(([s, n]) => [s, Math.min(99, n + by)])) as FootEntrant['stats'];
const fighter = (by: number) => ({ id, name, house, stats, style, foot = OLD_FOOT, hurt }: FootEntrant): PairFighter => ({ id, name, house, stats: style ? better(stats, by) : stats, ...foot, ...(hurt ? { hurt } : {}) });
const sideOf = ({ team, feeling }: PairSide, call: PairCall, by: number = PAIRS_DAY.drilled): PairsSide => ({ team: team.map(fighter(by)), orders: pairTold(call), ...(feeling ? { feeling } : {}) });
/** Tell the two on the left, or let them decide, and fight it to the finish. */
export function fightDay(d: PairsDay, call?: PairCall): PairsDay {
  const { seed, left, right } = d, said = call ?? ownCall(left, right, branch(seed, 'left decides'));
  return { ...d, call: said, fight: fightPairs({ seed, left: sideOf(left, said, d.drilled), right: sideOf(right, theirCall(d), d.drilled) }) };
}
/** What each of the four has left before it starts, out of what they would have fresh, by id. */
export function pairsComeIn({ seed, left, right, drilled }: PairsDay): Record<string, { full: number; health: number }> {
  return Object.fromEntries(startPairs({ seed, left: sideOf(left, 'each.yield', drilled), right: sideOf(right, 'each.yield', drilled) }).men.map(({ who, full, health }) => [who.id, { full, health }]));
}

/** The worst or the best one of a pair did for the other: went back and got them up, or left them there to be kicked. */
export interface Aid { by: string; on: string; how: 'fetched' | 'left' }
export function aidIn({ men }: PairsFight, side: Side): Aid | null {
  const two = men.filter((m) => m.side === side), other = (id: string): string | undefined => two.find((m) => m.who.id !== id)?.who.id;
  // Somebody who has already been dragged up once has nothing to complain about.
  const kicked = two.find((m) => m.kicked && !m.fetchedBy && other(m.who.id)), up = two.find((m) => m.fetchedBy);
  return kicked ? { by: other(kicked.who.id)!, on: kicked.who.id, how: 'left' } : up ? { by: up.fetchedBy!, on: up.who.id, how: 'fetched' } : null;
}
/** What one fight taught everybody in it, counted in turns. */
export const lessonsIn = ({ exchanges }: PairsFight): number => Math.ceil(exchanges.length / PAIRS_DAY.perTurn);
