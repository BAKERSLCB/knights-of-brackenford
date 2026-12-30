// src/knights/pairs/foot.ts — somebody at an event on foot: what they came with, how their house likes to fight, and one fight of the day
// from the two of them to the finish. The tour asks for this and nothing else in here (src/knights/tourney/sports.ts).
import type { HouseId } from '../../art/knights/palette';
import type { StatId } from '../../art/knights/roster';
import type { Rng } from '../../utils/rng';
import { branch, chance } from '../people/roll';
import type { StyleId } from '../rivals/styles';
import { fightPairs, startPairs } from './pairs';
import { FOOT_TUNING } from './tuning';
import { PAIR_ARMOURS, PAIR_WEAPONS, STANCES, type FootKit, type Orders, type PairArmour, type PairsFight, type PairWeapon, type Side, type Stance } from './types';

/** What the house lends anybody who has nothing of their own. It never breaks. */
export const OLD_FOOT: FootKit = { weapon: { kind: 'sword' }, armour: { kind: 'light' } };

/** What your knight is told before each fight: how to go about it, and whether to stop when they're nearly done. */
export const SOLO_CALLS = STANCES.flatMap((s) => [`${s}.on`, `${s}.yield`] as const);
export type SoloCall = (typeof SOLO_CALLS)[number];
export const soloCall = (stance: Stance, yields: boolean): SoloCall => `${stance}.${yields ? 'yield' : 'on'}`;
export function told(call: SoloCall): { stance: Stance; yields: boolean } { const [stance, down] = call.split('.') as [Stance, 'on' | 'yield']; return { stance, yields: down === 'yield' }; }
const ordersFor = (call: SoloCall): Orders => { const { stance, yields } = told(call); return { way: 'each', down: yields ? 'yield' : 'leave', stance }; };

/** How each lord or lady's people are taught to fight, and what they buy for it. Nobody taught Lord Oddwick's (`moon`). */
export const FOOT_HABITS: Readonly<Partial<Record<StyleId, { stance: Stance; weapon: PairWeapon }>>> = {
  soup: { stance: 'wear', weapon: 'mace' }, hedge: { stance: 'wait', weapon: 'sword' }, cows: { stance: 'rush', weapon: 'spear' },
  noon: { stance: 'wait', weapon: 'sword' }, bills: { stance: 'wear', weapon: 'spear' }, blunt: { stance: 'rush', weapon: 'axe' },
};
/** What beats each way of fighting. */
export const ANSWER: Readonly<Record<Stance, Stance>> = { rush: 'wait', wait: 'wear', wear: 'rush' };

/** Somebody nobody has dressed: a stranger, or a local with their own ideas. */
export const anyFoot = (dice: Rng): FootKit => ({ weapon: { kind: dice.pick(PAIR_WEAPONS) }, armour: { kind: dice.pick(PAIR_ARMOURS as readonly PairArmour[]) } });

export interface FootEntrant { id: string; name: string; house: HouseId; stats: Readonly<Record<StatId, number>>; style?: StyleId; foot?: FootKit; /** What the last fight today left them with. */ hurt?: number }
/** One fight of the day. `calls` is what each was told, once they have been. */
export interface FootDay { seed: number; left: FootEntrant; right: FootEntrant; fight: PairsFight | null; call: SoloCall | null }

/** What somebody does with nobody to tell them: their house's habit more often than not, or, for one with no house habit, whatever beats what the other one is known for. */
function ownCall({ style }: FootEntrant, foe: FootEntrant, dice: Rng): SoloCall {
  const habit = style && FOOT_HABITS[style]?.stance, keeps = chance(dice, FOOT_TUNING.loyal), any = dice.pick(STANCES), theirs = foe.style && FOOT_HABITS[foe.style]?.stance;
  return soloCall(style ? (habit && keeps ? habit : any) : theirs ? ANSWER[theirs] : any, false);
}
const sideOf = ({ id, name, house, stats, foot = OLD_FOOT, hurt }: FootEntrant, call: SoloCall): { team: [Parameters<typeof fightPairs>[0]['left']['team'][number]]; orders: Orders } => ({ team: [{ id, name, house, stats, ...foot, ...(hurt ? { hurt } : {}) }], orders: ordersFor(call) });
/** Tell the one on the left, or let them decide, and fight it to the finish. */
export function fightFoot(d: FootDay, call?: SoloCall): FootDay {
  const { seed, left, right } = d, said = { left: call ?? ownCall(left, right, branch(seed, 'left decides')), right: ownCall(right, left, branch(seed, 'right decides')) };
  return { ...d, call: said.left, fight: fightPairs({ seed, left: sideOf(left, said.left), right: sideOf(right, said.right) }) };
}
/** What each of them has left before it starts, out of what they would have fresh. */
export function comesIn({ seed, left, right }: FootDay): Record<Side, { full: number; health: number }> {
  const [l, r] = startPairs({ seed, left: sideOf(left, 'wait.on'), right: sideOf(right, 'wait.on') }).men, of = ({ full, health }: NonNullable<typeof l>): { full: number; health: number } => ({ full, health });
  return { left: of(l!), right: of(r!) };
}
