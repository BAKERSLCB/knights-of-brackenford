// src/labs/knights/pairs/state.ts — who is fighting whom, with what, on whose orders and which seed. No DOM.
import { KNIGHT_IDS, type HouseId } from '../../../art/knights';
import { fightPairs, IF_DOWN, PAIR, PAIR_ARMOURS, PAIR_WEAPONS, WAYS_TO_FIGHT, type Orders, type PairArmour, type PairFighter, type PairsFight, type PairWeapon, type Side } from '../../../knights/pairs';
import { makeRecruit } from '../../../knights/people';
import { makeRng } from '../../../utils/rng';
import { hiredId, personOf, type Person } from '../folk';
import { PAIRS_LAB_HASH } from '../route';

export const HOUSE: Readonly<Record<Side, HouseId>> = { left: 'lastlight-teal', right: 'dragon' };
export interface Slot { id: string; weapon: PairWeapon; armour: PairArmour }
export interface Bout { left: readonly Slot[]; right: readonly Slot[]; orders: Readonly<Record<Side, Orders>>; seed: number }

const FIRST: Omit<Bout, 'seed'> = {
  left: [{ id: 'torra', weapon: 'sword', armour: 'mail' }, { id: 'cael', weapon: 'spear', armour: 'light' }],
  right: [{ id: 'bram', weapon: 'axe', armour: 'light' }, { id: 'osric', weapon: 'mace', armour: 'plate' }],
  orders: { left: { way: 'both', down: 'fetch' }, right: { way: 'each', down: 'leave' } },
};
const oneOf = <T extends string>(all: readonly T[], x: string | undefined): x is T => (all as readonly (string | undefined)[]).includes(x);
const SIDES: readonly Side[] = ['left', 'right'];

/** The next seed along: a short number, easy to read out. */
export const nextSeed = (seed: number): number => makeRng(seed + 1).int(1, 99999);
/** Somebody nobody has met, for hire. */
export const stranger = (seed: number): string => hiredId(makeRecruit(seed));
export const someone = (id: string): Person => personOf(id)!;

/** Read `#pairslab?left=torra.sword.mail,cael.spear.light&right=bram.axe.light&orders=both.fetch~each.leave&seed=12`. Bad values are ignored. */
export function boutFromHash(hash: string, freshSeed: number): Bout {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), seed = q.get('seed') ?? '';
  const team = (side: Side): readonly Slot[] | null => {
    const all = (q.get(side) ?? '').split(',').filter(Boolean).map((s) => s.split('.'));
    if (!all.length || all.length > PAIR) return null;
    const slots = all.flatMap(([id, weapon, armour]): Slot[] => (id && personOf(id) && oneOf(PAIR_WEAPONS, weapon) && oneOf(PAIR_ARMOURS, armour) ? [{ id, weapon, armour }] : []));
    return slots.length === all.length ? slots : null;
  };
  const left = team('left') ?? FIRST.left, right = team('right') ?? FIRST.right, clash = new Set([...left, ...right].map((s) => s.id)).size < left.length + right.length;
  const told = (q.get('orders') ?? '').split('~').map((s) => s.split('.')), order = (i: number, side: Side): Orders => { const [way, down] = told[i] ?? []; return oneOf(WAYS_TO_FIGHT, way) && oneOf(IF_DOWN, down) ? { way, down } : FIRST.orders[side]; };
  return { ...(clash ? { left: FIRST.left, right: FIRST.right } : { left, right }), orders: { left: order(0, 'left'), right: order(1, 'right') }, seed: /^\d{1,9}$/.test(seed) ? Number(seed) : freshSeed };
}
export function hashFor(b: Bout): string {
  const team = (side: Side): string => b[side].map((s) => `${s.id}.${s.weapon}.${s.armour}`).join(',');
  return `${PAIRS_LAB_HASH}?left=${team('left')}&right=${team('right')}&orders=${SIDES.map((s) => `${b.orders[s].way}.${b.orders[s].down}`).join('~')}&seed=${b.seed}`;
}

export const figuresFor = (b: Bout): Record<string, Person> => Object.fromEntries([...b.left, ...b.right].map((s) => [s.id, someone(s.id)]));
export function fightFor(b: Bout): PairsFight {
  const team = (side: Side): PairFighter[] => b[side].map(({ id, weapon, armour }) => { const { name, stats } = someone(id); return { id, name, stats, house: HOUSE[side], weapon: { kind: weapon }, armour: { kind: armour } }; });
  return fightPairs({ seed: b.seed, left: { team: team('left'), orders: b.orders.left }, right: { team: team('right'), orders: b.orders.right } });
}
/** Everybody, everything and every order thrown in the air. Two different people never land in one place. */
export function shuffled(seed: number): Bout {
  const rng = makeRng(seed), pool: string[] = [...KNIGHT_IDS, stranger(seed * 3 + 1), stranger(seed * 3 + 2)];
  const slot = (): Slot => ({ id: pool.splice(rng.int(0, pool.length - 1), 1)[0]!, weapon: rng.pick(PAIR_WEAPONS), armour: rng.pick(PAIR_ARMOURS) }), order = (): Orders => ({ way: rng.pick(WAYS_TO_FIGHT), down: rng.pick(IF_DOWN) });
  return { left: [slot(), slot()], right: [slot(), slot()], orders: { left: order(), right: order() }, seed };
}
