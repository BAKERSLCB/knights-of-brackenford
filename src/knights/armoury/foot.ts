// src/knights/armoury/foot.ts — what somebody takes to a fight on foot out of a house's armoury, and what comes back. The same for yours and
// a rival's. What each thing does in the fight is src/knights/pairs/.
import { OLD_FOOT } from '../pairs/foot';
import { PAIR_WEAPONS, type FootKit, type FootPiece } from '../pairs/types';
import type { Competition } from '../tourney/types';
import { nameOf, thingIn } from './armoury';
import { ARMOURY_TUNING as T } from './tuning';
import type { Armoury, Bill, Cost, Outing, Thing, Wearing } from './types';

/** Whether it is for fighting with on foot. Poles and nets are for chariots. */
export const isForFoot = ({ slot, kind }: Pick<Thing, 'slot' | 'kind'>): boolean => slot === 'weapon' && (PAIR_WEAPONS as readonly string[]).includes(kind);
/** One of the house's things, as a fight reads it. */
export const footPiece = <K extends string>({ id, kind, step }: Pick<Thing, 'id' | 'kind' | 'step'>): FootPiece<K> => ({ kind: kind as K, ...(step ? { step } : {}), id });
/** What they fight in: the old sword and the old coat where there is nothing else. */
export function footOf(a: Armoury, on: Wearing = {}): FootKit {
  const weapon = thingIn(a, on.weapon), armour = thingIn(a, on.armour);
  return { weapon: weapon && isForFoot(weapon) ? footPiece(weapon) : OLD_FOOT.weapon, armour: armour ? footPiece(armour) : OLD_FOOT.armour };
}
/** A set in words: "Great axe, plate". */
export const footWords = ({ weapon, armour }: FootKit): string => [nameOf({ slot: 'weapon', kind: weapon.kind, step: weapon.step ?? 0 }), nameOf({ slot: 'armour', kind: armour.kind, step: armour.step ?? 0 }).toLowerCase()].join(', ');

/** What a day did to people's things, by who they are: a weapon `trodden` on, and armour `dented`. */
export interface FootToll { trodden: readonly string[]; dented: readonly string[] }
const tollOf = ({ bouts, ties = [] }: Pick<Competition, 'bouts' | 'ties'>): FootToll => ({ trodden: [...bouts.flatMap((b) => (b.fallen ? [b.fallen] : [])), ...ties.flatMap((t) => t.floored ?? [])], dented: [...bouts, ...ties].flatMap((b) => b.dented ?? []) });
/** Everybody home: a bad hit dents good armour, and whoever ends up on the floor has their weapon trodden on. Nothing is ever lost. */
export const afterFoot = (a: Armoury, c: Competition, { turn, at, won, mine = c.mine, toll = tollOf(c) }: { turn: number; at: string; won: readonly string[]; mine?: readonly string[]; /** For a day with no bouts in it. */ toll?: FootToll }): { armoury: Armoury; bill: Bill } =>
  worn(a, c.entrants.flatMap(({ id, name, foot }) => (foot && mine.includes(id) ? [{ id, name, foot }] : [])), { turn, at, won, toll });
/** The same for anywhere else somebody has been in it: another outing for each thing, and what it did to them. Anything the house has parted with since is left out. */
export function worn(a: Armoury, wearers: readonly { id: string; name: string; foot: FootKit }[], { turn, at, won, toll }: { turn: number; at: string; won: readonly string[]; toll: FootToll }): { armoury: Armoury; bill: Bill } {
  const bill: Cost[] = [];
  let { things } = a;
  for (const { id, name: rider, foot: { weapon, armour } } of wearers) {
    for (const [piece, hurt, crowns, what] of [[weapon, toll.trodden.includes(id), T.mend.held, 'trodden'], [armour, toll.dented.includes(id), T.mend.armour[armour.kind], 'dented']] as const) {
      const thing = things.find((t) => t.id === piece.id), broke = hurt && crowns > 0;
      if (!thing) continue;
      if (broke) bill.push({ what, rider, thing: nameOf(thing), crowns });
      const outing: Outing = { turn, rider, at, won: won.includes(id), ...(broke ? { broke: 'damaged' as const } : {}) };
      things = things.map((t) => (t !== thing ? t : { ...t, ...(broke ? { mend: (t.mend ?? 0) + crowns } : {}), outings: [...t.outings, outing].slice(-T.remembers) }));
    }
  }
  return { armoury: things === a.things ? a : { ...a, things }, bill };
}
