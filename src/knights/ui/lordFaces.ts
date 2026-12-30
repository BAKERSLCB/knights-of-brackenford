// src/knights/ui/lordFaces.ts — what every lord and lady looks like. Each gets a face from the same dice as everybody else, and keeps it.
import { makeRecruit, type Order } from '../people';
import type { HouseId } from '../../art/knights';
import { neighbourAt, type LordId, type NeighboursState } from '../neighbours';
import { face } from './faces';

type Likeness = ReturnType<typeof makeRecruit>;
const LORD_FACES: Readonly<Record<LordId, readonly [seed: number, order: Order]>> = {
  soup: [147, 'Cleric'], hedge: [1108, 'Archer'], cows: [2114, 'Squire'], noon: [3153, 'Paladin'], bills: [4118, 'Templar'], moon: [5134, 'Cleric'], blunt: [6136, 'Berserker'],
  crust: [8147, 'Squire'], stile: [9108, 'Templar'], goats: [10114, 'Berserker'], dawn: [11153, 'Cleric'], dice: [12118, 'Archer'], rock: [13134, 'Paladin'], lovely: [14136, 'Squire'],
};
const lordly = new Map<string, Likeness>();
/** Somebody drawn from these dice, always the same. */
export function likenessOf([seed, order]: readonly [number, Order]): Likeness {
  const key = `${seed}/${order}`, known = lordly.get(key) ?? makeRecruit(seed, { order });
  lordly.set(key, known);
  return known;
}
export const lordLook = (who: LordId): Likeness => likenessOf(LORD_FACES[who]);
/** Whoever runs this house, or null if it is yours. */
export const lordFace = ({ neighbours }: { neighbours: NeighboursState }, house: HouseId, size: number): HTMLElement | null => { const n = neighbourAt(neighbours, house); return n ? face(lordLook(n.who), house, size) : null; };
