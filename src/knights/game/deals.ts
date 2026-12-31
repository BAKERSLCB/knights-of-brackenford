// src/knights/game/deals.ts — the deal tent in the house game: who would buy one of yours tonight, who is for sale, who is listening, and
// what happens when hands are shaken. Who and how much is src/knights/deals/. It is one of the things to do with an evening (camp.ts), and
// the morning court sells, buys and tempts by the same rules (bids.ts).
import type { Length } from '../contracts';
import { DEAL_WORDS as SAY, DEALS, forSale, haggled, listening, offerFor, type Deal, type ForSale, type Haggled, type Offer, type Offered, type Struck, type Tempted, type Tent } from '../deals';
import { HOUSES_TUNING, takeOut } from '../houses';
import { bedsIn, dayOf, knightIn, letGo, endOf, hire, HOUSE, overallOf, seasonAt, turnOf, aboveGround, type HouseKnight } from '../house';
import { loyaltyWord } from '../loyalty';
import { WEIGHTS } from '../memory';
import { feelingOf, warm, houseName } from '../neighbours';
import { AGEING, trait, weeklyWage, type Recruit } from '../people';
import { branch } from '../people/roll';
import type { HouseId } from '../../art/knights';
import type { Rival } from '../tourney';
import { retiring } from './ageing';
import { inCamp } from './camp';
import { bidders } from './bids';
import { between, rippleText, type Ripple } from './captain';
import { farewell, rivalsOf, staying } from './houses';
import { ours, putOnRecord, sellKnight } from './memory';
import { isKnown } from './cup';
import { hasPlume } from './plume';
import { brokenBySale, takesPlaceOf, tookPlace } from './promises';
import { stageNow } from './tour';
import type { Game } from './systems';

export type { Deal } from '../deals';
type Done = { ok: true; game: Game; deal: Struck } | { ok: false; message: string };
const no = (message: string): { ok: false; message: string } => ({ ok: false, message });

/** Knights change hands from the week the houses start trading among themselves. */
export const dealsOpen = ({ house }: Pick<Game, 'house'>): boolean => turnOf(house) >= HOUSES_TUNING.starts;

/** The day as src/knights/deals/ wants it. `when` is the evening, or the morning. */
export function tentOf(game: Game, when = stageNow(game)?.id ?? ''): Tent {
  return {
    seed: game.house.seed, when, season: game.house.season, houses: game.houses, stays: staying(game), plumed: (id) => hasPlume(game, id), known: (id) => isKnown(game, id), spent: bidders(game),
    feels: (house) => { const n = game.neighbours.neighbours.find((o) => o.house === house); return n ? feelingOf(n) : 'civil'; },
  };
}
/** Whoever of these a house could have: staying in the game, and yours long enough that you aren't just passing them on. Your first four always have been. */
export function couldGo(game: Game, from: readonly HouseKnight[] = inCamp(game)): (Offered & { left: number })[] {
  const day = dayOf(game.house), season = (turn: number): number => seasonAt({ ...day, turn });
  return aboveGround(game.house).length <= HOUSE.fewest ? [] : from.filter((k) => !retiring(game, k.id) && !k.contract.over && !k.contract.met && (k.joined <= 1 || game.house.season - season(k.joined) >= DEALS.settled))
    .map((k) => ({ id: k.id, stats: k.stats, ceilings: k.ceilings, order: k.order, overall: overallOf(k), age: k.age ?? AGEING.unknown, traits: k.traits, left: season(k.contract.until) - game.house.season + 1 }));
}

export interface ToSell extends Offer { knight: HouseKnight }
export interface ToBuy extends ForSale { rider: Rival; wage: number }
export interface ToTempt extends Tempted { rider: Rival; wage: number }
export interface DealsTonight { sell: ToSell | null; buy: readonly ToBuy[]; tempt: ToTempt | null }
/** Everything there is in the tent tonight. It is the same however often you look. */
export function dealsTonight(game: Game): DealsTonight {
  if (!dealsOpen(game) || !stageNow(game)) return { sell: null, buy: [], tempt: null };
  const t = tentOf(game), offer = offerFor(t, couldGo(game)), sale = forSale(t), heard = listening(t, sale.map((s) => s.id)), riders = rivalsOf(game).flatMap((h) => h.riders), rider = (id: string): Rival => riders.find((r) => r.id === id)!;
  return {
    sell: offer && { ...offer, knight: game.house.knights.find((k) => k.id === offer.id)! },
    buy: sale.map((s) => ({ ...s, rider: rider(s.id), wage: rider(s.id).wage })),
    // Nobody crosses a field in the dark for the wage they are cross about.
    tempt: heard && { ...heard, rider: rider(heard.id), wage: Math.max(rider(heard.id).wage, weeklyWage(rider(heard.id).overall, rider(heard.id).traits)) },
  };
}

/** Why this can't be done, or null. */
export function whyNotDeal(game: Game, { what, id }: Deal): string | null {
  const { sell, buy, tempt } = dealsTonight(game), { house } = game;
  if (what === 'sell' || what === 'more') return sell?.id === id ? null : SAY.no.gone;
  const theirs = what === 'buy' ? buy.find((b) => b.id === id) : tempt?.id === id ? tempt : undefined;
  if (!theirs) return SAY.no.gone;
  return house.owed > 0 ? SAY.no.owing : house.knights.length >= bedsIn(house) ? SAY.no.full : house.crowns < theirs.crowns ? SAY.no.poor(theirs.crowns) : null;
}

/** One of theirs is yours: the same person, with everything they did for you if they have been here before. */
export function takeOver(game: Game, { id, rider, crowns, left, wage }: Pick<ToBuy, 'id' | 'rider' | 'crowns' | 'left' | 'wage'>, paid: boolean): Game | null {
  const { house } = game, out = takeOut(game.houses, id, turnOf(house), house.season, paid ? crowns : 0), ways = game.competitions.rivalWays?.[id];
  const came = out && hire(house, { ...rider, fee: crowns, wage } as Recruit, Math.min(3, left) as Length);
  if (!out || !came?.ok) return null;
  const { yours } = rider, was = yours && { record: yours.record, ...(yours.deeds ? { deeds: yours.deeds } : {}), ...(yours.finds ? { finds: yours.finds } : {}), ...(yours.namesAnswered ? { namesAnswered: yours.namesAnswered } : {}) };
  const knights = came.house.knights.map((k) => (k.id === id ? { ...k, ...was, ...(rider.move ? { move: rider.move } : {}), ...(ways ? { ways } : {}), contract: { signed: turnOf(house), until: endOf(house, house.season + left - 1) } } : k));
  return tookPlace(game, farewell({ ...game, house: { ...came.house, knights }, houses: out.state }, [rider]).game, rider);
}

/** Shake on it. `sure` is for working out what it would mean before you do: the sale goes through, and whoever is tempted comes. */
export function strikeDeal(game: Game, deal: Deal, sure = false): Done {
  const why = whyNotDeal(game, deal), { sell, buy, tempt } = dealsTonight(game), { what, id } = deal;
  if (why) return no(why);
  const roll = branch(game.house.seed, `deal ${stageNow(game)!.id} ${what} ${id}`).next();
  if (sell && (what === 'sell' || what === 'more')) {
    const how: Haggled | undefined = what === 'more' && !sure ? haggled(roll) : undefined, crowns = how === 'more' ? sell.more : sell.crowns, struck: Struck = { what, id, name: sell.knight.name, house: sell.house, crowns, went: how !== 'walked', ...(how ? { how } : {}) };
    if (!struck.went) return { ok: true, game, deal: struck };
    const sold = sellKnight(game, id, sell.house, crowns, SAY.diary.sold(sell.knight.name, houseName(game, sell.house)));
    return sold.ok ? { ...sold, deal: struck } : sold;
  }
  const theirs = what === 'buy' ? buy.find((b) => b.id === id)! : tempt!, { rider, house, crowns } = theirs, went = what === 'buy' || sure || roll < DEALS.tempt.works, came = went ? takeOver(game, theirs, what === 'buy') : game;
  if (!came) return no(SAY.no.gone);
  const struck: Struck = { what, id, name: rider.name, house, crowns: went ? crowns : 0, went };
  if (what === 'buy') return { ok: true, deal: struck, game: came };
  return { ok: true, deal: struck, game: heardOf(came, house, id, went) };
}
/** Whatever comes of going to somebody else's rider in the dark, their lord hears, and never forgets. */
function heardOf(game: Game, house: HouseId, id: string, went: boolean): Game {
  const crossed: Game = { ...game, neighbours: warm(game.neighbours, house, DEALS.tempt.feeling) };
  return putOnRecord(crossed, [{ what: 'tempted', by: ours(game), to: { house, people: [id] }, ...(went ? { about: 'came' } : {}), weight: WEIGHTS.tempted }], crossed);
}

// ── At the morning court ───────────────────────────────────────────────────

/** A deal somebody at court has brought you. `crowns` is the price: what you are paid, or what you pay. */
export type Handshake = { what: 'sell'; id: string; house: HouseId; crowns: number } | { what: 'buy' | 'tempt'; id: string; crowns: number };

function wanted(game: Game, { id, crowns, what }: Handshake): ToBuy | null {
  const rider = rivalsOf(game).flatMap((h) => h.riders).find((r) => r.id === id);
  return rider ? { id, rider, house: rider.house, crowns, left: Math.max(1, (game.houses.until[id] ?? game.house.season) - game.house.season + 1), wage: what === 'tempt' ? Math.max(rider.wage, weeklyWage(rider.overall, rider.traits)) : rider.wage } : null;
}
/** Whether somebody comes when you ask them after dark. It is the same however often you look. */
export const comesAfterDark = (game: Game, id: string): boolean => !staying(game).has(id) && branch(game.house.seed, `court tempt ${turnOf(game.house)} ${id}`).next() < DEALS.tempt.works;

/** Why you can't shake on this, or null. */
export function whyNotShake(game: Game, deal: Handshake): string | null {
  const { house } = game;
  // They have to be here to be sold: nobody hands over somebody who is out on a quest.
  if (deal.what === 'sell') { const gone = letGo(house, deal.id); return gone.ok ? null : gone.message; }
  return !wanted(game, deal) ? SAY.no.gone : house.owed > 0 ? SAY.no.owing : house.knights.length >= bedsIn(house) ? SAY.no.full : house.crowns < deal.crowns ? SAY.no.poor(deal.crowns) : null;
}
/** Shake on it. `sure` is for working out what it would mean first: whoever is asked after dark comes. */
export function shake(game: Game, deal: Handshake, sure = false): Game {
  if (whyNotShake(game, deal)) return game;
  if (deal.what === 'sell') {
    const sold = sellKnight(game, deal.id, deal.house, deal.crowns, SAY.diary.sold(knightIn(game.house, deal.id)!.name, houseName(game, deal.house)));
    return sold.ok ? sold.game : game;
  }
  const theirs = wanted(game, deal)!, went = deal.what === 'buy' || sure || comesAfterDark(game, deal.id), came = went ? takeOver(game, theirs, deal.what === 'buy') ?? game : game;
  return deal.what === 'buy' ? came : heardOf(came, theirs.house, deal.id, went);
}
/** What it does, for the button: the crowns, who comes or goes, and everybody else who would feel it. */
export function shakeText(game: Game, deal: Handshake): string[] {
  const felt = rippleText(between(game, shake(game, deal, true))).replace(/\.$/, ''), end = felt ? [felt] : [], C = SAY.court;
  if (deal.what === 'sell') { const { name } = knightIn(game.house, deal.id)!; return [C.paid(deal.crowns), C.leaves(name), ...(brokenBySale(game, deal.id) ? [C.breaksWord] : []), ...end]; }
  const theirs = wanted(game, deal);
  if (!theirs) return [];
  const placed = takesPlaceOf(game, theirs.rider).map((o) => o.name), terms = C.terms(theirs.rider.name, theirs.wage, theirs.left);
  return [...(deal.what === 'buy' ? [C.pay(deal.crowns)] : []), terms, ...(placed.length ? [C.breaksPlace(placed.join(' and '))] : []), ...end];
}

/** What everybody else in the house would feel about it, if it goes through. */
export const ifDealt = (game: Game, deal: Deal): Ripple[] => { const done = strikeDeal(game, deal, true); return done.ok ? between(game, done.game) : []; };
/** Whoever has changed houses tonight. They ride for the new one from the next stage, and for nobody tomorrow. */
export const ridesFromNext = ({ stages: { trip } }: Pick<Game, 'stages'>, id: string): boolean => trip?.evening?.deal?.went === true && trip.evening.deal.id === id;

/** How it went, in words, once it is done. */
export function dealStory(game: Pick<Game, 'neighbours'>, { what, name, house, crowns, went, how }: Struck): { told: string; did: { good: boolean; text: string }[] } {
  const lord = houseName(game, house), { did } = SAY, says = what === 'tempt' ? (went ? 'came' : 'stayed') : how ?? (what === 'buy' ? 'buy' : 'sell'), minds = what === 'tempt' ? [{ good: false, text: did.minds(lord) }] : [];
  const told = SAY.told[says].split('{house}').join(lord).split('{name}').join(name);
  if (!went) return { told, did: [{ good: true, text: did.nothing }, ...minds] };
  return { told, did: [...(what === 'sell' || what === 'more' ? [{ good: true, text: did.paid(crowns) }, { good: true, text: did.gone(name, lord) }] : [{ good: true, text: did.came(name) }, { good: true, text: did.cost(crowns) }]), ...minds] };
}

export interface DealText { about: string; terms: string; thinks: string; breaks: string | null }
/** What there is to know about somebody before you shake on it. */
export function dealText(game: Game, deal: Deal): DealText | null {
  const { sell, buy, tempt } = dealsTonight(game), k = sell?.id === deal.id ? sell.knight : undefined, theirs = buy.find((b) => b.id === deal.id) ?? (tempt?.id === deal.id ? tempt : undefined), of = k ?? theirs?.rider;
  if (!of) return null;
  const { order, traits } = of, left = theirs?.left ?? seasonAt({ ...dayOf(game.house), turn: k!.contract.until }) - game.house.season + 1, placed = theirs ? takesPlaceOf(game, theirs.rider).map((o) => o.name) : [];
  return {
    about: SAY.about(order.charAt(0).toUpperCase() + order.slice(1), of.age ?? AGEING.unknown, overallOf(of), traits[0] ? trait(traits[0]).name : ''),
    terms: SAY.terms(theirs?.wage ?? k!.wage, left), thinks: k ? SAY.thinks[loyaltyWord(k.loyalty.now)](k.name) : tempt?.id === deal.id && deal.what === 'tempt' ? `${SAY.unhappy[tempt.why]}.` : '',
    breaks: k ? (brokenBySale(game, k.id) ? SAY.breaksWord(k.name) : null) : placed.length ? SAY.breaksPlace(placed.join(' and ')) : null,
  };
}
