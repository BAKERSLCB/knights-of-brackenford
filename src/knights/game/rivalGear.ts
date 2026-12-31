// src/knights/game/rivalGear.ts — the seven rival houses' things in the house game: what they ride in this week, what an event does to
// it, and what has changed since you last looked. The rules are in src/knights/houses/gear.ts, and their week in game/houses.ts.
import type { HouseId } from '../../art/knights';
import { afterFoot, EMPTY, HORSE_TUNING, type Armoury, type Ended, type HorseNews } from '../armoury';
import type { Build } from '../chariots/types';
import { dayOf, turnOf } from '../house';
import { chariotNow, footNow, gearAfter, kitsNow, likes, trackAfter, watched, type Books, type Got } from '../houses';
import { lastCart, numbersOf, textOf, type Competition, type Offer, type RivalHouse } from '../tourney';
import { footToll, isOnFoot } from './armoury';
import { rivalHorsesDied } from './horses';
import { settleFall } from './longTable';
import { houseOfRider, rivalsOf } from './houses';
import type { Game } from './systems';

/** What the rivals ride with this week, out of what each house owns. */
export const rivalsGeared = (game: Pick<Game, 'house' | 'houses'>, houses: readonly RivalHouse[]): RivalHouse[] => houses.map((h) => {
  const kits = kitsNow(game.houses.books[h.house]!.gear, h.riders, turnOf(game.house));
  const { armoury } = game.houses.books[h.house]!.gear, at = { ...dayOf(game.house), seed: game.house.seed };
  // Each has the pick of the weapons, and something else in mind for when two of them go together.
  return { ...h, riders: h.riders.map((r) => { const foot = footNow(armoury, h.style, kits[r.id], r.id, at), { id } = foot.weapon; return { ...r, kit: kits[r.id]!, foot, ...(id ? { footToo: footNow(armoury, h.style, kits[r.id], r.id, at, [id]) } : {}) }; }) };
});

/** Everything the house this rival rides for owns. Nothing, for somebody passing through. */
export const theirThings = (game: Pick<Game, 'houses'>, riderId: string): Armoury => { const house = houseOfRider(game, riderId); return house ? game.houses.books[house]!.gear.armoury : EMPTY; };

/** An event is over, yours or one ridden without you: every house with somebody in it sees to what broke, pays for its lances, and remembers what your riders brought. */
export function afterThem(game: Game, c: Competition): Game {
  if (numbersOf(c.offer).races) {
    const yours = c.entrants.find((e) => c.mine.includes(e.id) && e.chariot)?.chariot?.build;
    return rivalsOf(game).reduce((g, { house }) => { const last = lastCart(c, house); return last ? rivalRaced(g, house, last, c.offer, yours, c.terms?.wreck ?? HORSE_TUNING.wreckBefore) : g; }, game);
  }
  const sport = numbersOf(c.offer).sport ?? 'joust';
  if (isOnFoot(c.offer)) return rivalsFought(game, c);
  if (sport !== 'joust') return game;
  const turn = turnOf(game.house), there = new Map<HouseId, string[]>(), died: HorseNews[] = [], yours = c.entrants.filter((e) => c.mine.includes(e.id));
  for (const { id } of c.entrants) { const house = c.mine.includes(id) ? null : houseOfRider(game, id); if (house) there.set(house, [...(there.get(house) ?? []), id]); }
  if (!there.size) return game;
  const books: Partial<Record<HouseId, Books>> = { ...game.houses.books };
  for (const [house, ids] of there) { const b = books[house]!, { gear, crowns, news } = gearAfter(watched(b.gear, yours, turn), c, ids, dayOf(game.house)); books[house] = { ...b, purse: Math.max(0, b.purse - crowns), gear }; died.push(...news); }
  if (died.some((n) => n.what === 'died')) game = settleFall(game, true);
  return rivalHorsesDied({ ...game, houses: { ...game.houses, books } }, c, died);
}

/** A day on foot is over for everybody who came: what was bent goes to their own smith. */
function rivalsFought(game: Game, c: Competition): Game {
  const turn = turnOf(game.house), books: Partial<Record<HouseId, Books>> = { ...game.houses.books }, toll = footToll(c);
  for (const { id, foot } of c.entrants) {
    const house = c.mine.includes(id) ? null : houseOfRider(game, id), b = house && books[house];
    if (!house || !b || !foot) continue;
    const { armoury } = afterFoot(b.gear.armoury, c, { turn, at: '', won: [], mine: [id], ...toll }), out = [foot.weapon.id, foot.armour.id];
    books[house] = { ...b, gear: { ...b.gear, armoury: { ...armoury, things: armoury.things.map((t) => (out.includes(t.id) ? { ...t, used: turn, outings: [] } : t)) } } };
  }
  return { ...game, houses: { ...game.houses, books } };
}

/** What this house turns up in for a race: `crew` is whoever it is sending, by id. */
export const rivalChariot = (game: Pick<Game, 'house' | 'houses'>, h: RivalHouse, crew: readonly string[], offer: Offer): Build => chariotNow(game.houses.books[h.house]!.gear, h, crew, { ...dayOf(game.house), seed: game.house.seed, event: offer.seed });
/** What everybody expects them to turn up in. Null for Lord Oddwick, who doesn't know either. */
export const rivalUsual = (game: Pick<Game, 'house' | 'houses'>, h: Pick<RivalHouse, 'house' | 'style'>): Build | null => (h.style === 'moon' ? null : likes(game.house.seed, h.style, game.houses.books[h.house]!.gear, dayOf(game.house)));
/** The day is over for this house's chariot. `last` is it as it ended the last race it was in, and `yours` is what you brought, if you did. */
export function rivalRaced(game: Game, house: HouseId, last: Ended, offer: Offer, yours?: Build, wreck?: number): Game {
  const b = game.houses.books[house]!, { gear } = trackAfter(b.gear, last, { ...dayOf(game.house), seed: offer.seed, at: textOf(offer).title, wreck }, yours);
  return { ...game, houses: { ...game.houses, books: { ...game.houses.books, [house]: { ...b, gear } } } };
}

/** What this rider's house has bought or had made better since that turn, the latest last. Nobody would tell you which of them it is for. */
export const gotSince = (game: Pick<Game, 'houses'>, riderId: string, turn: number): readonly Got[] => { const house = houseOfRider(game, riderId); return house ? game.houses.books[house]!.gear.got.filter((g) => g.turn >= turn) : []; };
