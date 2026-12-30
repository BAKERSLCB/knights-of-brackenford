// src/knights/armoury/crew.ts — a chariot out of the house's own things: a cart, a pair of horses, what is bolted on and what the knight
// behind holds. What they take, why something can't go, and what a race does to it. Pure, and the same for your house and a rival's.
//
// The dice for a wreck come from the event's own seed and which side of the pole a horse was on, never from the horse, so closing the game
// changes nothing.
import type { Build, Harnessed, Orders, WeaponKind } from '../chariots/types';
import type { Day } from '../house/time';
import { branch } from '../people/roll';
import { tireBy, tiringOf } from '../tourney/legs';
import { nameOf, OLD_SET, thingIn, whyNotUse } from './armoury';
import { horseLegs, inLastSeason, isHorse, knowsRider, loseHorse, putHorse, type HorseNews, type HorseThing } from './horses';
import { NOTES } from './horseWords';
import { ARMOURY_TUNING as T, HORSE_TUNING } from './tuning';
import type { Armoury, Bill, Cost, Crew, Damage, Outing, Step, Thing } from './types';

/** The big shield out of the old set. There is always one, and nothing happens to it. */
export const OLD_SHIELD = 'old';
/** What the knight behind can do something with. The other weapons are too short to reach anybody. */
export const CREW_WEAPONS = ['pole', 'axe', 'net'] as const;
const isIn = (kinds: readonly string[], kind: string): boolean => kinds.includes(kind);
/** Whether this can go in the hands of whoever stands behind: a pole, an axe, a net, or a big shield. */
export const isHeld = ({ slot, kind }: Pick<Thing, 'slot' | 'kind'>): boolean => (slot === 'weapon' && isIn(CREW_WEAPONS, kind)) || (slot === 'shield' && kind === OLD_SET.shield.kind);
type Place = 'cart' | 'horses' | 'part' | 'held';
const FITS: Readonly<Record<Place, (t: Thing) => boolean>> = { cart: (t) => t.slot === 'cart', horses: isHorse, part: (t) => t.slot === 'part', held: isHeld };

/** Everything in the house that could go in one place on a chariot, with why it can't today, or null if it can. */
export const fitsIn = (a: Armoury, place: Place, turn: number): { thing: Thing; why: string | null }[] => a.things.filter(FITS[place]).map((thing) => ({ thing, why: whyNotUse(thing, turn) }));

/** Every thing of the house's that a crew has with it. */
export const crewThings = ({ cart, horses, part, held }: Crew): string[] => [cart, ...horses, part, held].filter((id): id is string => !!id && id !== OLD_SHIELD);
/** And the same, read off a chariot that has been entered. */
export const builtOf = ({ cart, horses, part, weapon }: Build): string[] => [cart, ...horses, part, weapon].flatMap((x) => x?.id ?? []);

/** Why these can't go out together today, or null. */
export function whyNotCrew(a: Armoury, crew: Crew, turn: number): string | null {
  const { cart, horses, part, held } = crew;
  if (horses[0] && horses[0] === horses[1]) return 'That is one horse';
  for (const [place, id] of [['cart', cart], ['horses', horses[0]], ['horses', horses[1]], ['part', part], ['held', held === OLD_SHIELD ? undefined : held]] as const) {
    if (!id) continue;
    const t = thingIn(a, id), why = t && whyNotUse(t, turn);
    if (!t || !FITS[place](t)) return 'That isn’t in the armoury';
    if (why) return `${nameOf(t)}: ${why.charAt(0).toLowerCase()}${why.slice(1)}`;
  }
  return null;
}

/**
 * What they'd take if nobody said: whatever went last time, and the best made of anything that can't. Where there was nothing,
 * something bought since goes on. A Tired horse stays at home, and so
 * does one that somebody rides if there is another. The village lends a horse, but nobody lends a cart, so without one this is null.
 */
export function crewFor(a: Armoury, turn: number): Crew | null {
  const last = a.crew, ready = (place: Place): Thing[] => fitsIn(a, place, turn).filter((x) => !x.why).map((x) => x.thing).sort((x, y) => y.step - x.step);
  const again = (place: Place, id: string | null | undefined): Thing | undefined => ready(place).find((t) => t.id === id);
  const cart = again('cart', last?.cart) ?? ready('cart')[0];
  if (!cart) return null;
  const ridden = new Set(Object.values(a.wearing).map((w) => w.horse)), rested = ready('horses').filter((t) => horseLegs(t) !== 'tired');
  const pair = [...rested].sort((x, y) => Number(last?.horses.includes(y.id) ?? false) - Number(last?.horses.includes(x.id) ?? false) || Number(ridden.has(x.id)) - Number(ridden.has(y.id)));
  const since = (place: Place): Thing | undefined => ready(place).find((t) => t.slot !== 'shield' && (a.crewAt === undefined ? t.used === undefined : Number(t.id.slice('thing-'.length)) >= a.crewAt));
  const part = last && !last.part ? since('part') : again('part', last?.part) ?? ready('part')[0];
  const held = last?.held === OLD_SHIELD ? since('held') : again('held', last?.held) ?? ready('held').find((t) => t.slot === 'weapon');
  return { cart: cart.id, horses: [pair[0]?.id ?? null, pair[1]?.id ?? null], ...(part ? { part: part.id } : {}), held: held?.id ?? OLD_SHIELD };
}

/** The chariot these add up to, as a race reads it. Ask `whyNotCrew` first. */
export function buildOf(a: Armoury, { cart, horses, part, held }: Crew, orders: Orders): Build {
  const fitted = <K extends string>(id: string): { kind: K; step?: Step; id: string } => { const t = thingIn(a, id)!; return { kind: t.kind as K, ...(t.step ? { step: t.step } : {}), id }; };
  const pulls = (id: string | null): Harnessed => (id ? { ...fitted<Harnessed['kind']>(id), ...(isWorn(thingIn(a, id)!) ? { tired: true as const } : {}) } : { kind: OLD_SET.horse.kind });
  const inHand = !held ? null : held === OLD_SHIELD ? { kind: 'shield' as const } : thingIn(a, held)!.slot === 'shield' ? { ...fitted(held), kind: 'shield' as const } : fitted<WeaponKind>(held);
  return { cart: fitted(cart), horses: [pulls(horses[0]), pulls(horses[1])], part: part ? fitted(part) : null, weapon: inHand, orders };
}
const isWorn = (t: Thing): boolean => horseLegs(t) === 'tired' || horseLegs(t) === 'spent';

/** They have gone, with all of this. None of it can go anywhere else this week that it couldn't go twice, and it's what they take next time. */
export function harness(a: Armoury, crew: Crew, turn: number): Armoury {
  const out = new Set(crewThings(crew));
  return { ...a, crew, crewAt: a.next, things: a.things.map((t) => (out.has(t.id) ? { ...t, used: turn } : t)) };
}

/** What to be told before this horse is harnessed. The same two warnings as before a joust, for what can happen to it here. */
export function pullNotes(t: Thing | undefined, d: Day): string[] {
  if (!isHorse(t)) return [];
  const tired = isWorn(t), old = inLastSeason(t.horse, d);
  return tired && old ? [NOTES.pullsTiredAndOld(t.horse.name)] : tired ? [NOTES.pullsTired(t.horse.name)] : old ? [NOTES.pullsOld(t.horse.name)] : [];
}

/** The chance that this horse dies if its cart is wrecked. `wreck` is for a day that was entered when it was something else. */
export const wreckKills = (t: HorseThing, d: Day, wreck: number = HORSE_TUNING.wreck): number => wreck * (isWorn(t) ? HORSE_TUNING.dies.tired / HORSE_TUNING.dies.rested : 1) * (inLastSeason(t.horse, d) ? HORSE_TUNING.lastSeason : 1);

/** The chance that one of these horses dies if the cart is wrecked. The village's own never do. */
export const wreckRisk = (horses: readonly (Thing | undefined)[], d: Day): number => 1 - horses.reduce((safe, t) => safe * (isHorse(t) ? 1 - wreckKills(t, d) : 1), 1);

/** A chariot as it ended a race: who was on it, what it was made of, and what was left. A race's own `Cart` is one. */
export interface Ended { who: { id: string; driver: { id: string; name: string }; behind: { name: string }; build: Build }; hull: number; full: number; alone: boolean; /** When it was wrecked, or null. */ out: number | null }
export interface Raced { armoury: Armoury; bill: Bill; news: readonly HorseNews[] }
/**
 * The race is over: what it broke, what became of the horses, and the bill, worked out once. `last` is the chariot as it ended the last race
 * it was in, heat or final: anything patched up on the day has been seen to. `seed` is the event's.
 */
export function afterRace(start: Armoury, last: Ended, { seed, at, won, wreck: kills, turn, short }: Day & { seed: number; at: string; won: boolean; /** The day's own chance for each horse in a wreck. What it is now, if it doesn't say. */ wreck?: number | undefined }): Raced {
  const { build, driver, behind } = last.who, wrecked = last.out !== null, lost = 1 - last.hull / last.full, bill: Cost[] = [], news: HorseNews[] = [];
  let a = start;
  const home = (id: string | undefined, what: Cost['what'], broke: Damage | null, mend: number): void => {
    const t = thingIn(a, id);
    if (!t) return;
    if (broke) bill.push({ what, rider: what === 'held' ? behind.name : driver.name, thing: nameOf(t), crowns: mend, ...(broke === 'lost' ? { lost: true as const } : broke === 'dropped' ? { dropped: true as const } : {}) });
    const outing: Outing = { turn, rider: what === 'held' ? behind.name : driver.name, at, won, ...(broke ? { broke } : {}) };
    a = { ...a, things: broke === 'lost' ? a.things.filter((o) => o !== t) : a.things.map((o) => (o !== t ? o : { ...t, ...(broke === 'dropped' ? { step: (t.step - 1) as Step } : {}), ...(mend ? { mend: (t.mend ?? 0) + mend } : {}), outings: [...t.outings, outing].slice(-T.remembers) })) };
  };
  /** A Plain one is only firewood. */
  const wreck = (id: string | undefined): Damage => (thingIn(a, id)?.step ? 'dropped' : 'lost');
  const { cart: C, part, held } = T.mend, dented = lost >= C.from;
  if (wrecked) { const cart = wreck(build.cart.id), bolted = wreck(build.part?.id); home(build.cart.id, 'cart', cart, cart === 'lost' ? 0 : C.wreck); home(build.part?.id, 'part', bolted, bolted === 'lost' ? 0 : part); }
  else { home(build.cart.id, 'cart', dented ? 'damaged' : null, dented ? Math.round(C.least + C.whole * lost) : 0); home(build.part?.id, 'part', null, 0); }
  // Whatever they were holding when they were thrown out has been driven over.
  const dropped = last.alone || wrecked;
  home(build.weapon?.id, 'held', dropped ? 'damaged' : null, dropped ? held : 0);

  const dice = branch(seed, `cart ${last.who.id}`), rolls = build.horses.map(() => dice.next());
  let dead = false;
  build.horses.forEach(({ id }, i) => {
    const t = thingIn(a, id);
    if (!isHorse(t)) return;
    const { horse } = t, tired = isWorn(t), old = inLastSeason(horse, { turn, short }), about = { horse: horse.name, coat: horse.coat, rider: { id: driver.id, name: driver.name }, at };
    // One of the two at most.
    if (wrecked && !dead && rolls[i]! < wreckKills(t, { turn, short }, kills)) {
      dead = true;
      news.push({ ...about, what: 'died', pulling: true, knew: Object.keys(horse.together ?? {}).filter((o) => knowsRider(t, o)), ...(tired || old ? { risked: tired && old ? 'both' as const : tired ? 'tired' as const : 'old' as const } : {}) });
      a = loseHorse(a, t, turn, true);
      return;
    }
    // It gets to know whoever has the reins.
    const now = { ...horse, together: { ...horse.together, [driver.id]: (horse.together?.[driver.id] ?? 0) + 1 }, tired: tireBy(horse.tired, tiringOf('joust')) };
    a = putHorse(a, t, { outings: [...t.outings, { turn, rider: driver.name, at, won }].slice(-T.remembers) }, now);
    if (knowsRider({ horse: now }, driver.id) && !knowsRider(t, driver.id)) news.push({ ...about, what: 'knows' });
  });
  return { armoury: a, bill, news };
}
