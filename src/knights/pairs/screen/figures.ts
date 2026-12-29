// src/knights/pairs/screen/figures.ts — somebody as they look with what they are fighting in: their own
// face and hat, that weapon, that armour. Whoever has a sword has a shield, and nobody else does.
import type { Figure, Look } from '../../../art/knights/roster';
import type { PairFighter } from '../types';

const SWORDS: readonly Look['weapon'][] = ['broadsword', 'longsword', 'shortsword'];

export function kitted<F extends Figure>(who: F, { weapon, armour }: Pick<PairFighter, 'weapon' | 'armour'>): F {
  const { shield, unarmed: _, ...look } = who.look, sword = weapon.kind === 'sword';
  return {
    ...who,
    look: {
      ...look, raises: 'weapon', armour: armour.kind, ...(armour.step ? { made: { armour: armour.step } } : { made: {} }),
      weapon: weapon.kind === 'sword' ? (SWORDS.includes(look.weapon) ? look.weapon : 'longsword') : weapon.kind,
      ...(sword ? { shield: shield ?? 'heater' } : {}),
    },
  };
}
