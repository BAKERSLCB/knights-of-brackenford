// src/knights/game/hand.ts — something in the wall of Barrow Hill. Looking costs nothing. Only reachIn takes a hand,
// only payTreasure (on the way out) pays, and the smith cannot see to the same knight twice.
import { FITTINGS, type Fitting } from '../../art/knights/roster';
import { DELVE_HOUSE_TUNING, DELVE_TUNING, fallen, HAND, isBelow, TREASURES, type Treasure, type Trip, type Wall } from '../delve';
import { change, giveXp, knightIn, overallOf, remember, type HouseKnight } from '../house';
import { WEIGHTS } from '../memory';
import { fittedStats } from '../people';
import { branch, chance } from '../people/roll';
import { ours, putOnRecord } from './memory';
import { isRecord } from './system';
import type { Game } from './systems';

const T = DELVE_HOUSE_TUNING.wall;

export interface Hand {
  /** Last season they saw the wall, even if they walked past it. */
  season: number;
  taken: readonly Treasure[];
  /** At home, waiting for the smith. */
  choose?: string;
}

/** Who actually led the party through this door. Swapping in the fight cannot pass the price to somebody else. */
function eligible(game: Game, t: Trip): HouseKnight | null {
  if (t.at !== 'stairs' || !isBelow(t) || t.left || t.fetch || game.delve.below || fallen(t).length) return null;
  const won = t.log[t.log.length - 1];
  if (!won || won.floor !== t.floor || won.end !== 'beaten') return null;
  const d = t.party.find((p) => p.who.id === won.front), k = d && knightIn(game.house, d.who.id);
  return k && d && d.health > T.health && k.age !== undefined && k.age >= T.age && !k.look.fitted && !k.look.bandaged ? k : null;
}

/** Called once on winning a floor. Bandaging on the stairs doesn't make a wall appear. */
export function seeWall(game: Game): Game {
  const { delve, house } = game, { hand, trip } = delve, t = trip?.now, taken = hand?.taken ?? [], what = TREASURES[taken.length];
  if (!trip || !t || t.wall || !what || hand?.season === house.season || hand?.choose) return game;
  if (hand && (t.floor !== DELVE_TUNING.black + 1 || !chance(branch(t.seed, 'wall'), T.chance))) return game;
  const k = eligible(game, t);
  if (!k) return game;
  const wall = { floor: t.floor, who: k.id, what };
  return { ...game, delve: { ...delve, hand: { season: house.season, taken }, trip: { ...trip, now: { ...t, wall } } } };
}

/** A stale card, a different knight, a fetch or an old season can never authorise a trade. */
export function wallIn(game: Game): Wall | null {
  const { trip, hand } = game.delve, t = trip?.now, w = t?.wall;
  return t && w && !w.taken && w.floor === t.floor && hand && hand.season === game.house.season && !hand.choose
    && w.what === TREASURES[hand.taken.length] && w.who === eligible(game, t)?.id ? w : null;
}

/** Leaving it on the stairs spends this season's offer, but leaves the same treasure in the wall. */
export function passWall(game: Game, offer: Wall): Game {
  const { delve } = game, { trip } = delve;
  if (!trip || !offer || offer !== wallIn(game)) return game;
  const { wall: _, ...now } = trip.now;
  return { ...game, delve: { ...delve, trip: { ...trip, now } } };
}

/** The price and the treasure are committed together. A still-open card cannot spend them again. */
export function reachIn(game: Game, offer: Wall): Game {
  const { trip, hand } = game.delve;
  if (!trip || !hand || !offer || offer !== wallIn(game)) return game;
  const { who, what } = offer, t = trip.now;
  const party = t.party.map((d) => d.who.id === who ? { ...d, health: d.health - T.health } : d);
  const knights = game.house.knights.map((k) => k.id === who ? { ...k, look: { ...k.look, bandaged: true as const } } : k);
  return { ...game, house: { ...game.house, knights }, delve: { ...game.delve, hand: { ...hand, taken: [...hand.taken, what] },
    trip: { ...trip, now: { ...t, party, wall: { ...offer, taken: true } } } } };
}

/** They have paid already. The reward is separate from the pile, even if nobody walks out with it. */
export function payTreasure(game: Game): Game {
  const { trip, hand } = game.delve, w = trip?.now.wall;
  if (!w?.taken || !hand || hand.choose) return game;
  const { who, what } = w, name = trip!.now.party.find((d) => d.who.id === who)!.who.name;
  const house = change(game.house, T[what], HAND.book(name, what), 'hand', { knightId: who, told: { name, treasure: HAND.prize[what] } });
  return { ...game, house, delve: { ...game.delve, hand: { ...hand, choose: who } } };
}

export function atSmith({ house, delve: { hand, trip } }: Pick<Game, 'house' | 'delve'>): HouseKnight | null {
  const k = hand?.choose && !trip && knightIn(house, hand.choose);
  return k && k.look.bandaged && !k.look.fitted ? k : null;
}

/** If the week ends first they get a hook. This can only finish a trade that the player already made. */
export function fitHand(game: Game, fitted: Fitting): Game {
  const k = atSmith(game), { hand } = game.delve;
  if (!k || !hand || !FITTINGS.includes(fitted)) return game;
  const { id, look: { bandaged: _, ...look } } = k, stats = fittedStats(k.stats), ceilings = fittedStats(k.ceilings);
  const changed = remember(game.house, id, [fitted], (knight) => ({ ...knight, look: { ...look, fitted }, stats, ceilings }));
  const house = giveXp(changed, id, T.xp, HAND.training, 'fitting');
  // Losing defence is not ageing. A veteran can still have a good season left in them.
  const { best } = game.ageing, fall = overallOf(k) - overallOf({ stats, order: k.order });
  const ageing = fall > 0 && best[id] !== undefined ? { ...game.ageing, best: { ...best, [id]: best[id]! - fall } } : game.ageing;
  const ready: Game = { ...game, house, ageing, delve: { ...game.delve, hand: { season: hand.season, taken: hand.taken } } };
  return putOnRecord(ready, [{ what: 'fitted', by: ours(game), to: ours(game, id), about: fitted, weight: WEIGHTS.fitted }]);
}

export function isWall(v: unknown): boolean {
  return isRecord(v) && typeof v.who === 'string' && TREASURES.some((t) => t === v.what) && Number.isInteger(v.floor)
    && (v.floor as number) > DELVE_TUNING.black && (v.floor as number) <= DELVE_TUNING.floors && (v.taken === undefined || v.taken === true);
}

/** The list must be a prefix of the three treasures. An active trade needs the same treasure and knight on its trip. */
export function validHand(v: unknown, trip: unknown): boolean {
  const t = isRecord(trip) && isRecord(trip.now) ? trip.now : null, w = t?.wall;
  if (v === undefined) return w === undefined;
  if (!isRecord(v) || !Number.isInteger(v.season) || (v.season as number) < 1 || !Array.isArray(v.taken) || v.taken.length > TREASURES.length || !v.taken.every((x, i) => x === TREASURES[i])) return false;
  if (v.choose !== undefined) return typeof v.choose === 'string' && !!v.choose && !t && !!v.taken.length;
  if (w === undefined) return true;
  return !!t && !t.left && !t.fetch && isRecord(w) && isWall(w) && w.what === TREASURES[v.taken.length - (w.taken ? 1 : 0)]
    && Array.isArray(t.party) && t.party.some((d) => isRecord(d) && isRecord(d.who) && d.who.id === w.who);
}
