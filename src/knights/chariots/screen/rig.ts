// src/knights/chariots/screen/rig.ts — what one chariot looks like, for anybody drawing one: the race, a page, or a postcard.
import type { Coat, Figure } from '../../../art/knights';
import type { CartLook, HorseLook } from '../../../art/knights/chariots';
import type { Build, HorseKind } from '../types';
import type { Colours } from './ground';

/** Everything about one chariot that is only for looking at. */
export interface Drawn extends Colours { driver: Figure; behind: Figure; build: Build; /** Of the two horses, if anybody knows them. */ coats?: readonly [Coat | undefined, Coat | undefined] }
/** The same, with what to call it. */
export interface Rig extends Drawn { name: string }
/** Which coats go with which kind of horse, for one that hasn't a name. */
const COATS: Readonly<Record<HorseKind, readonly Coat[]>> = { fast: ['white', 'grey', 'chestnut'], steady: ['dun', 'palomino', 'roan'], heavy: ['black', 'bay'] };

/** A chariot, as the pictures of one want it. */
export const lookOf = ({ house, pattern, badge, build: { cart, part } }: Drawn): CartLook => ({ house, badge, ...(pattern ? { pattern } : {}), cart: { kind: cart.kind, step: cart.step ?? 0 }, part: part ? { kind: part.kind, step: part.step ?? 0 } : null });
/** And its two horses, the far one first. */
export function coatsOf({ house, pattern, badge, coats, build: { horses } }: Drawn, i: number = 0): [HorseLook, HorseLook] {
  const one = (n: 0 | 1): HorseLook => { const h = horses[n], any = COATS[h.kind]; return { house, badge, ...(pattern ? { pattern } : {}), coat: coats?.[n] ?? any[(i + (h.kind === horses[0].kind ? 0 : n)) % any.length]!, step: h.step ?? 0 }; };
  return [one(0), one(1)];
}
