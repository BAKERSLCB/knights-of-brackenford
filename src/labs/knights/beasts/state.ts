// src/labs/knights/beasts/state.ts — who is facing what, with what, and which seed. No DOM.
import { KNIGHT_IDS, type HouseId } from '../../../art/knights';
import { BEAST_KINDS, BEAST_MOODS, faceBeast, HELPS, STANCES, type Beast, type BeastFight, type BeastPlan } from '../../../knights/beasts';
import { PAIR_ARMOURS, PAIR_WEAPONS, type PairArmour, type PairWeapon } from '../../../knights/pairs';
import { makeRng } from '../../../utils/rng';
import { personOf } from '../folk';
import { nextSeed, someone, stranger } from '../pairs/state';
import { BEAST_LAB_HASH } from '../route';

export { nextSeed, someone, stranger };
export const HUNT_HOUSE: HouseId = 'lastlight-teal';
export interface Hunt extends BeastPlan { who: string; weapon: PairWeapon; armour: PairArmour; beast: Beast; seed: number }
/** What can be chosen in the lab for how good it is. */
export const FIERCE = [45, 55, 65, 75, 85] as const;
const FIRST: Omit<Hunt, 'seed'> = { who: 'torra', weapon: 'spear', armour: 'mail', stance: 'stand', help: 'net', beast: { kind: 'boar', mood: 'hungry', fierce: 65 } };
const oneOf = <T extends string>(all: readonly T[], x: string | undefined): x is T => (all as readonly (string | undefined)[]).includes(x);

/** Read `#beastlab?who=torra&with=spear.mail.stand.net&beast=boar.hungry.65&seed=12`. Bad values are ignored. */
export function huntFromHash(hash: string, freshSeed: number): Hunt {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), who = q.get('who') ?? '', seed = q.get('seed') ?? '';
  const [weapon, armour, stance, help] = (q.get('with') ?? '').split('.'), [kind, mood, fierce] = (q.get('beast') ?? '').split('.');
  return {
    ...FIRST, ...(who && personOf(who) ? { who } : {}),
    ...(oneOf(PAIR_WEAPONS, weapon) && oneOf(PAIR_ARMOURS, armour) && oneOf(STANCES, stance) && oneOf(HELPS, help) ? { weapon, armour, stance, help } : {}),
    ...(oneOf(BEAST_KINDS, kind) && oneOf(BEAST_MOODS, mood) && /^\d{2}$/.test(fierce ?? '') ? { beast: { kind, mood, fierce: Number(fierce) } } : {}),
    seed: /^\d{1,9}$/.test(seed) ? Number(seed) : freshSeed,
  };
}
export const hashForHunt = ({ who, weapon, armour, stance, help, beast, seed }: Hunt): string => `${BEAST_LAB_HASH}?who=${who}&with=${weapon}.${armour}.${stance}.${help}&beast=${beast.kind}.${beast.mood}.${beast.fierce}&seed=${seed}`;

export function fightForHunt({ who: id, weapon, armour, stance, help, beast, seed }: Hunt): BeastFight {
  const { name, stats } = someone(id);
  return faceBeast({ seed, beast, who: { id, name, stats, house: HUNT_HOUSE, weapon: { kind: weapon }, armour: { kind: armour } }, plan: { stance, help } });
}
/** Anybody, anything and any beast. */
export function shuffledHunt(seed: number): Hunt {
  const rng = makeRng(seed);
  return {
    who: rng.pick([...KNIGHT_IDS, stranger(seed * 3 + 1)]), weapon: rng.pick(PAIR_WEAPONS), armour: rng.pick(PAIR_ARMOURS), stance: rng.pick(STANCES), help: rng.pick(HELPS),
    beast: { kind: rng.pick(BEAST_KINDS), mood: rng.pick(BEAST_MOODS), fierce: rng.pick(FIERCE) }, seed,
  };
}
