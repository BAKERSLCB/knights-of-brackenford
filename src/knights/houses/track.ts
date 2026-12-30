// src/knights/houses/track.ts — a rival house's chariot: what it likes, what it buys, and what it turns up with. The same carts at the
// same prices, broken and mended by the same rules as yours (src/knights/armoury/crew.ts), out of the house's own purse.
import { afterRace, CREW_WEAPONS, horseLegs, OLD_SET, ready, type Armoury, type Ended, type HorseNews, type Thing, type ThingSlot } from '../armoury';
import { turnout, USUAL } from '../chariots/houses';
import type { Build, Harnessed, Step, WeaponKind } from '../chariots/types';
import { seasonAt, type Day } from '../house/time';
import { branch } from '../people/roll';
import type { StyleId } from '../rivals/styles';
import type { RivalHouse } from '../tourney/field';
import type { HouseGear } from './types';

type Wanted = { slot: 'cart' | 'part' | 'weapon'; kind: string };
const SLOTS = ['cart', 'part', 'weapon'] as const;
const kindIn = (b: Build, slot: Wanted['slot']): string | undefined => b[slot]?.kind;
const isSold = (kind: string): boolean => (CREW_WEAPONS as readonly string[]).includes(kind);

/** What this house has settled on. Lord Grubb has what you had, if he has seen it, and Lord Oddwick changes his mind every season. */
export function likes(seed: number, style: StyleId, gear: Pick<HouseGear, 'track'>, d: Day): Build {
  if (style === 'moon') return turnout(branch(seed, `odd cart ${seasonAt(d)}`).int(0, 0x7fffffff), 'moon');
  return (style === 'hedge' && gear.track) || USUAL[style];
}
/** What they'd go out and buy: what they like, and then, once they have that, one other thing a season to surprise people with. */
export function trackWants({ armoury, track }: Pick<HouseGear, 'armoury' | 'track'>, style: StyleId, seed: number, d: Day): Wanted[] {
  const has = ({ slot, kind }: Wanted): boolean => armoury.things.some((t) => t.slot === slot && t.kind === kind);
  const lacks = (b: Build): Wanted[] => SLOTS.flatMap((slot) => { const kind = kindIn(b, slot); return kind && (slot !== 'weapon' || isSold(kind)) && !has({ slot, kind }) ? [{ slot, kind }] : []; });
  const first = lacks(likes(seed, style, { ...(track ? { track } : {}) }, d));
  return first.length ? first : lacks(turnout(branch(seed, `new cart ${seasonAt(d)}`).int(0, 0x7fffffff), style, track));
}
/** Theirs for a race, the plainest first: what the smith should look at. */
export const trackThings = (a: Armoury): Thing[] => a.things.filter((t) => t.slot === 'cart' || t.slot === 'part' || t.slot === 'weapon').sort((x, y) => x.step - y.step);

/**
 * What they turn up with at the event with this seed: as near to what they fancy today as they own. With no cart that can go they come in
 * something the carpenter knocked together, with nothing bolted on, because a heat needs four. `crew` is who is on it: nobody else's horse is taken.
 */
export function chariotNow({ armoury, track }: Pick<HouseGear, 'armoury' | 'track'>, { style }: Pick<RivalHouse, 'style'>, crew: readonly string[], { seed, event, turn, short }: Day & { seed: number; event: number }): Build {
  const fancy = turnout(event, style, track), usual = likes(seed, style, { ...(track ? { track } : {}) }, { turn, short });
  const own = (slot: ThingSlot): Thing[] => armoury.things.filter((t) => t.slot === slot && ready(t, turn));
  const pick = (slot: Wanted['slot'], from = own(slot)): Thing | undefined => from.filter((t) => t.kind === kindIn(fancy, slot))[0] ?? from.filter((t) => t.kind === kindIn(usual, slot))[0] ?? [...from].sort((x, y) => y.step - x.step)[0];
  const fitted = <K extends string>(t: Thing): { kind: K; step?: Step; id: string } => ({ kind: t.kind as K, ...(t.step ? { step: t.step } : {}), id: t.id });
  const cart = pick('cart'), part = cart && pick('part'), held = fancy.weapon?.kind === 'shield' ? undefined : pick('weapon', own('weapon').filter((t) => isSold(t.kind)));
  const others = new Set(Object.entries(armoury.wearing).flatMap(([id, w]) => (w.horse && !crew.includes(id) ? [w.horse] : [])));
  const stable = own('horse').filter((t) => !others.has(t.id) && horseLegs(t) !== 'tired'), pair: Harnessed[] = [];
  for (const { kind } of fancy.horses) {
    const horse = [...stable].sort((x, y) => Number(y.kind === kind) - Number(x.kind === kind) || y.step - x.step)[0];
    if (horse) stable.splice(stable.indexOf(horse), 1);
    pair.push(horse ? fitted(horse) : { kind: OLD_SET.horse.kind });
  }
  return { cart: cart ? fitted(cart) : { kind: 'light' }, horses: [pair[0]!, pair[1]!], part: part ? fitted(part) : null, weapon: held ? fitted<WeaponKind>(held) : { kind: 'shield' }, orders: fancy.orders };
}

/** A race is over: what it broke of theirs. `yours` is your chariot as they saw it, if you were there. */
export function trackAfter(gear: HouseGear, last: Ended, on: Day & { seed: number; at: string; wreck?: number | undefined }, yours?: Build): { gear: HouseGear; news: readonly HorseNews[] } {
  const out = new Set(last.who.build.horses.map((h) => h.id).concat(last.who.build.cart.id, last.who.build.part?.id, last.who.build.weapon?.id));
  const { armoury: { field: _, ...rest }, news } = afterRace(gear.armoury, last, { ...on, won: false });
  return { news, gear: { ...gear, ...(yours ? { track: seenAs(yours) } : {}), armoury: { ...rest, things: rest.things.map((t) => (out.has(t.id) ? { ...t, used: on.turn, outings: [] } : t)) } } };
}
/** The kinds and nothing else: nobody can see from the rail how well made it is. */
const seenAs = ({ cart, horses, part, weapon, orders }: Build): Build => ({ cart: { kind: cart.kind }, horses: [{ kind: horses[0].kind }, { kind: horses[1].kind }], part: part && { kind: part.kind }, weapon: weapon && { kind: weapon.kind }, orders });
