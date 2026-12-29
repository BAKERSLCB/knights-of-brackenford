// src/knights/chariots/houses.ts — what each lord or lady likes to turn up with, and what they turn up with this time.
import { CART_KINDS, PART_KINDS, type CartKind, type PartKind } from '../armoury/content';
import { branch } from '../people/roll';
import type { StyleId } from '../rivals/styles';
import type { Rng } from '../../utils/rng';
import { ORDERS_GIVEN, WEAPON_KINDS, type Build, type HorseKind, type Orders, type WeaponKind } from './types';

export const HORSE_KINDS = ['fast', 'steady', 'heavy'] as const satisfies readonly HorseKind[];

/** A Plain chariot with a matching pair. */
export const plainBuild = (cart: CartKind, horses: HorseKind, part: PartKind, weapon: WeaponKind, orders: Orders): Build =>
  ({ cart: { kind: cart }, horses: [{ kind: horses }, { kind: horses }], part: { kind: part }, weapon: { kind: weapon }, orders });

/** Lord Grubb's is what he brings when he has never seen yours. Lord Oddwick hasn't got one. */
export const USUAL: Readonly<Record<Exclude<StyleId, 'moon'>, Build>> = {
  soup: plainBuild('war', 'heavy', 'sides', 'shield', 'inside'),
  hedge: plainBuild('racer', 'steady', 'axle', 'pole', 'inside'),
  cows: plainBuild('racer', 'steady', 'axle', 'shield', 'save'),
  noon: plainBuild('light', 'fast', 'hubs', 'net', 'save'),
  bills: plainBuild('racer', 'fast', 'axle', 'pole', 'inside'),
  blunt: plainBuild('war', 'heavy', 'ram', 'axe', 'hunt'),
};

export const anyBuild = (rng: Rng): Build => plainBuild(rng.pick(CART_KINDS), rng.pick(HORSE_KINDS), rng.pick(PART_KINDS), rng.pick(WEAPON_KINDS), rng.pick(ORDERS_GIVEN));

/** Their usual with one thing changed, never the orders. Lord Grubb copies `yours` if he has seen it, and Lord Oddwick brings anything at all. */
export function turnout(seed: number, house: StyleId, yours?: Build): Build {
  const rng = branch(seed, `turnout ${house}`), any = anyBuild(rng), change = rng.pick(['cart', 'horses', 'part', 'weapon'] as const);
  if (house === 'moon') return any;
  if (house === 'hedge' && yours) return yours;
  return { ...USUAL[house], [change]: any[change] };
}
