// src/knights/houses/foot.ts — what a rival house fights with on foot: what it likes, what it buys, and what somebody turns up with. It is the
// house's own armour, and a weapon at the price you would pay.
import type { Kit } from '../../match/joust';
import { footPiece, isForFoot, ready, type Armoury, type Thing } from '../armoury';
import { FOOT_HABITS, OLD_FOOT } from '../pairs/foot';
import { FOOT_TUNING } from '../pairs/tuning';
import { PAIR_WEAPONS, type FootKit, type PairWeapon } from '../pairs/types';
import { seasonAt, type Day } from '../house/time';
import { branch, chance } from '../people/roll';
import type { StyleId } from '../rivals/styles';

/** What this house's people are given to fight with. Lord Oddwick has a new idea every season. */
export const footTaste = (seed: number, style: StyleId, d: Day): PairWeapon => FOOT_HABITS[style]?.weapon ?? branch(seed, `odd weapon ${seasonAt(d)}`).pick(PAIR_WEAPONS);
/** What they would go out and buy: what they like, and then one other thing a season to surprise people with. */
export function footWants({ things }: Pick<Armoury, 'things'>, style: StyleId, seed: number, d: Day): { slot: 'weapon'; kind: PairWeapon }[] {
  const lacks = (kind: PairWeapon): boolean => !things.some((t) => t.slot === 'weapon' && t.kind === kind), first = footTaste(seed, style, d);
  return [first, branch(seed, `new weapon ${style} ${seasonAt(d)}`).pick(PAIR_WEAPONS.filter((w) => w !== first))].filter(lacks).slice(0, 1).map((kind) => ({ slot: 'weapon', kind }));
}
/** What this one would fight with if they were sent: what the house likes more often than not, or something else it owns. `taken` is what somebody beside them has. */
export function footNow({ things }: Pick<Armoury, 'things'>, style: StyleId, kit: Kit | undefined, who: string, { seed, turn, short }: Day & { seed: number }, taken: readonly string[] = []): FootKit {
  const own = things.filter((t) => isForFoot(t) && ready(t, turn) && !taken.includes(t.id)), dice = branch(seed, `foot ${who} ${turn}`), taste = footTaste(seed, style, { turn, short }), best = (all: readonly Thing[]): Thing | undefined => [...all].sort((a, b) => b.step - a.step)[0];
  const usual = best(own.filter((t) => t.kind === taste)), other = best(own.filter((t) => t.kind !== taste)), loyal = chance(dice, FOOT_TUNING.loyal), weapon = loyal ? usual ?? (taste === OLD_FOOT.weapon.kind ? undefined : other) : other ?? usual;
  return { weapon: weapon ? footPiece(weapon) : OLD_FOOT.weapon, armour: kit?.armour ? { kind: kit.armour.kind, ...(kit.armour.step ? { step: kit.armour.step } : {}), ...(kit.armour.id ? { id: kit.armour.id } : {}) } : OLD_FOOT.armour };
}
