// Woodland scent, open skies. Use the same gains on the training page and on a real trail in the lab.
import { YARD as T } from './tuning';
import type { Animal } from './types';
import { skill } from './yard';

export const PLACES = ['wood', 'marsh'] as const;
export type Place = (typeof PLACES)[number];
export type Gear = 'bait' | 'net';
export const placeName = { wood: 'King’s Wood', marsh: 'Misty Marsh' } as const;

export function help(a: Animal | undefined, place: Place, gear: Gear): number {
  if (!a || a.species === 'horse' || a.young || a.sale) return 0;
  const favoured = a.species === 'hound' ? place === 'wood' : place === 'marsh';
  const timid = place === 'marsh' ? a.habit === 'ducks' : a.habit === 'bells';
  const { perGift, homeGround, fear } = T.companion;
  return Math.max(0, skill(a, gear === 'bait' ? 0 : 1) * perGift + (favoured ? homeGround : 0) - (timid ? fear : 0));
}
