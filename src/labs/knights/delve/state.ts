// src/labs/knights/delve/state.ts — which hole, who goes down it, and with what. No DOM.
import { KNIGHT_IDS, type HouseId } from '../../../art/knights';
import { DELVE_TUNING, THINGS, type Thing } from '../../../knights/delve';
import type { Kit, Packing } from '../../../knights/delve/screen';
import { PAIR_ARMOURS, PAIR_WEAPONS, type PairArmour, type PairWeapon } from '../../../knights/pairs';
import { nextSeed, someone } from '../pairs/state';
import { DELVE_LAB_HASH } from '../route';

export { nextSeed, someone };
export const DELVE_HOUSE: HouseId = 'lastlight-teal';
const FIRST: Omit<Packing, 'seed'> = { party: [{ who: 'torra', weapon: 'sword', armour: 'mail' }, { who: 'bram', weapon: 'axe', armour: 'plate' }, { who: 'pip', weapon: 'mace', armour: 'light' }], bag: ['net', 'bandages'] };
const oneOf = <T extends string>(all: readonly T[], x: string | undefined): x is T => (all as readonly (string | undefined)[]).includes(x);

/** Read `#delvelab?party=torra.sword.mail_bram.axe.plate_pip.mace.light&bag=net.bandages&seed=12`. Bad values are ignored. */
export function packingFromHash(hash: string, freshSeed: number): Packing {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), seed = q.get('seed') ?? '', bag = [...new Set((q.get('bag') ?? '').split('.'))].filter((x): x is Thing => oneOf(THINGS, x));
  const party = (q.get('party') ?? '').split('_').flatMap((x): Kit[] => { const [who, weapon, armour] = x.split('.') as [string, PairWeapon?, PairArmour?]; return oneOf(KNIGHT_IDS, who) && oneOf(PAIR_WEAPONS, weapon) && oneOf(PAIR_ARMOURS, armour) ? [{ who, weapon, armour }] : []; });
  return {
    party: party.length === DELVE_TUNING.party && new Set(party.map((k) => k.who)).size === party.length ? party : FIRST.party,
    bag: q.has('bag') && bag.length <= DELVE_TUNING.bag ? bag : FIRST.bag, seed: /^\d{1,9}$/.test(seed) ? Number(seed) : freshSeed,
  };
}
export const hashForPacking = ({ party, bag, seed }: Packing): string => `${DELVE_LAB_HASH}?party=${party.map((k) => `${k.who}.${k.weapon}.${k.armour}`).join('_')}&bag=${bag.join('.')}&seed=${seed}`;
