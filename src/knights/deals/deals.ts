// src/knights/deals/deals.ts — who would buy one of yours, who is for sale, who is listening, and what for. Pure, and it never changes a house:
// src/knights/game/deals.ts does that. The deal tent asks, and so do bids at the morning court and whoever you send to ask about a rider.
import type { HouseId } from '../../art/knights/palette';
import { billOf, carries } from '../houses/houses';
import { HOUSES_TUNING as H, MANNERS, PLANS } from '../houses/tuning';
import type { HousesState } from '../houses/types';
import { fancies, worthOf } from '../houses/week';
import type { Feeling } from '../neighbours';
import { learns, weeklyWage } from '../people';
import { branch } from '../people/roll';
import type { Rival, RivalHouse } from '../tourney/field';
import { DEALS as T } from './tuning';

const five = (crowns: number): number => Math.max(5, Math.round(crowns / 5) * 5);
export const priceOf = (worth: number, share: number): number => five(worth * share);

/** What there is to know about the day: an evening in the deal tent, or a morning at court. */
export interface Tent {
  seed: number;
  /** One for each evening or morning, such as the stage's id. */
  when: string;
  season: number;
  houses: HousesState;
  /** Whoever nobody can buy: anybody in their last season, and anybody who has to stay where they are. */
  stays: ReadonlySet<string>;
  feels(house: HouseId): Feeling;
  /** Whoever wears the gold plume. */
  plumed(id: string): boolean;
  /** Whether they have won two morning cups this season. */
  known(id: string): boolean;
  /** Houses that have made you their one bid of the season. */
  spent?: ReadonlySet<HouseId>;
}
/** One of yours, as they'd look riding for somebody else. */
export type Offered = Pick<Rival, 'id' | 'stats' | 'ceilings' | 'order' | 'overall' | 'age' | 'traits'>;

const seasonsLeft = ({ houses, season }: Tent, id: string): number => Math.max(1, (houses.until[id] ?? season) - season + 1);
const worth = (t: Tent, r: Offered, left: number): number => worthOf(r, left, t.plumed(r.id), t.known(r.id));
const byDice = <R extends { id: string }>(t: Tent, label: string, all: readonly R[]): R[] => branch(t.seed, `${label} ${t.when}`).shuffle([...all].sort((a, b) => (a.id < b.id ? -1 : 1)));

// ── For one of yours ───────────────────────────────────────────────────────

export interface Offer { id: string; house: HouseId; crowns: number; /** What they'd pay if you asked for more and got it. */ more: number }
/** The one house that wants one of yours most, has a bed and can pay for them. A house in a feud with you wouldn't take one as a present. */
export function offerFor(t: Tent, yours: readonly (Offered & { left: number })[]): Offer | null {
  const all = t.houses.houses.flatMap((h) => {
    const b = t.houses.books[h.house]!, m = MANNERS[h.style], p = PLANS[b.plan], worst = Math.min(...h.riders.map((r) => fancies(r, h.style, b.plan)));
    if (h.riders.length >= H.riders.most || t.feels(h.house) === 'feud' || t.spent?.has(h.house)) return [];
    return yours.flatMap((k) => {
      const likes = fancies(k, h.style, b.plan) - worst, crowns = priceOf(worth(t, k, k.left), Math.min(1, m.pays * p.pays) * T.pays * T.offers[t.feels(h.house)]), more = five(crowns * (1 + T.more.by));
      return likes > 0 && b.purse >= more && carries(b.purse - more, billOf(h) + weeklyWage(k.overall, k.traits)) ? [{ id: k.id, house: h.house, crowns, more, likes }] : [];
    });
  }).sort((a, b) => b.likes - a.likes);
  // One of the few they'd like best, so it isn't your champion every time.
  const best = all.slice(0, 5);
  if (!best.length) return null;
  const { likes: _, ...offer } = branch(t.seed, `offer ${t.when}`).pick(best);
  return offer;
}
export type Haggled = 'more' | 'less' | 'walked';
export const haggled = (roll: number): Haggled => (roll < T.more.pays ? 'more' : roll < 1 - T.more.walks ? 'less' : 'walked');

// ── Behind your back ───────────────────────────────────────────────────────

/** Whether this house would like them, has a bed, and could pay the wage. */
function wouldTake(t: Tent, h: RivalHouse, k: Offered): boolean {
  const { purse, plan } = t.houses.books[h.house]!, worst = Math.min(...h.riders.map((r) => fancies(r, h.style, plan)));
  return h.riders.length < H.riders.most && fancies(k, h.style, plan) > worst && carries(purse, billOf(h) + weeklyWage(k.overall, k.traits));
}
/** The house that starts talking to this knight this week, or null. Friends never do, and whoever has been crossed is keenest. */
export function poacher(t: Tent, k: Offered, crossed: ReadonlySet<HouseId>, roll: number, pick: number): HouseId | null {
  const P = T.poach, all = t.houses.houses.flatMap((h) => { const keen = P.feels[t.feels(h.house)] * (crossed.has(h.house) ? P.crossed : 1); return keen && wouldTake(t, h, k) ? [{ house: h.house, keen }] : []; }), sum = all.reduce((n, o) => n + o.keen, 0);
  if (roll >= Math.min(P.most, P.each * sum)) return null;
  let at = pick * sum;
  return (all.find((o) => (at -= o.keen) < 0) ?? all[0])?.house ?? null;
}
/** What it would pay to have them today and not at the end of the season, or 0. */
export function poachedFor(t: Tent, house: HouseId, k: Offered): number {
  const h = t.houses.houses.find((o) => o.house === house), crowns = priceOf(worth(t, k, 1), T.poach.pays);
  return h && wouldTake(t, h, k) && t.houses.books[house]!.purse >= crowns ? crowns : 0;
}

// ── One of theirs ──────────────────────────────────────────────────────────

export interface ForSale { id: string; house: HouseId; crowns: number; /** Seasons left on their contract, this one included. */ left: number }
const canGo = (t: Tent, h: RivalHouse): Rival[] => (h.riders.length > H.riders.least ? h.riders.filter((r) => !t.stays.has(r.id)) : []);

/** Whom this house would sell this week, whoever was asking: the same people it would sell to each other. */
export function wouldSell(t: Tent, h: RivalHouse): Rival[] {
  const b = t.houses.books[h.house]!, m = MANNERS[h.style], free = canGo(t, h), top = h.riders.reduce((a, r) => (r.overall > a.overall ? r : a)), worst = [...free].sort((x, y) => fancies(x, h.style, b.plan) - fancies(y, h.style, b.plan))[0];
  if (b.purse + (H.purse.income - billOf(h)) * H.worries < 0) return free;
  const all = m.youngest ? free.filter((r) => r.age >= m.youngest!) : b.plan === 'sell' ? free : b.plan === 'again' ? free.filter((r) => !learns(r.age)) : h.riders.length > m.wants && worst ? [worst] : [];
  return m.keepsBest ? all.filter((r) => r !== top) : all;
}
/** What a house asks, as a share of what somebody is worth: whoever runs it, what it is after, and what it thinks of you. */
const askedBy = (t: Tent, h: RivalHouse): number => Math.max(1, MANNERS[h.style].asks * PLANS[t.houses.books[h.house]!.plan].asks) * T.asks[t.feels(h.house)];
/** Up to two riders, from two houses. */
export const forSale = (t: Tent): ForSale[] => byDice(t, 'for sale', t.houses.houses.flatMap((h) => {
  const all = wouldSell(t, h), r = all.length ? byDice(t, `sells ${h.house}`, all)[0]! : null;
  if (!r) return [];
  const left = seasonsLeft(t, r.id);
  return [{ id: r.id, house: h.house, left, crowns: priceOf(worth(t, r, left), askedBy(t, h)) }];
})).slice(0, T.forSale);

/** Why a house won't sell: too few riders, its best, its season, or because. */
export const NO_IDS = ['few', 'best', 'glory', 'keeps', 'last'] as const;
export type NoId = (typeof NO_IDS)[number];
/** What a house says when you ask about one of its riders: a price, or no and why. `leaving` is anybody who has told everybody this is their last season. */
export function answerFor(t: Tent, h: RivalHouse, r: Rival, leaving: boolean): { crowns: number } | { no: NoId } {
  if (leaving) return { no: 'last' };
  // Whoever has to stay for a reason nobody may know gets the answer that anybody might.
  if (t.stays.has(r.id)) return { no: 'keeps' };
  if (h.riders.length <= H.riders.least) return { no: 'few' };
  const selling = wouldSell(t, h).includes(r), squad = [...h.riders].sort((a, b) => b.overall - a.overall), price = priceOf(worth(t, r, seasonsLeft(t, r.id)), askedBy(t, h) * (selling ? 1 : T.ask.settled));
  if (selling) return { crowns: price };
  if (MANNERS[h.style].keepsBest && squad[0] === r) return { no: 'best' };
  if (t.houses.books[h.house]!.plan === 'glory' && squad.indexOf(r) < H.squad.counts) return { no: 'glory' };
  return branch(t.seed, `keeps ${t.season} ${r.id}`).next() < T.ask.keeps ? { no: 'keeps' } : { crowns: price };
}
/** About what somebody would cost, for the page. It doesn't say whether they are for sale. */
export const roughly = (t: Tent, h: RivalHouse, r: Rival): number => Math.max(T.ask.roughly, Math.round((worth(t, r, seasonsLeft(t, r.id)) * askedBy(t, h)) / T.ask.roughly) * T.ask.roughly);

export type Unhappy = 'paid' | 'bench';
/** Why somebody would listen, or null for anybody who is happy where they are. */
export function unhappy(h: RivalHouse, r: Rival): Unhappy | null {
  if (r.wage < weeklyWage(r.overall, r.traits) * T.underpaid) return 'paid';
  const squad = [...h.riders].sort((a, b) => b.overall - a.overall);
  return h.riders.length > H.riders.least + 1 && squad.indexOf(r) >= H.riders.least + 1 ? 'bench' : null;
}
/** What somebody costs if they come behind their lord's back. */
export const afterDark = (t: Tent, r: Rival): number => priceOf(worth(t, r, seasonsLeft(t, r.id)), T.tempt.price);
export interface Tempted extends ForSale { why: Unhappy }
/** One rider who would listen, though their house isn't selling. */
export function listening(t: Tent, not: readonly string[] = []): Tempted | null {
  const all = t.houses.houses.flatMap((h) => canGo(t, h).filter((r) => !not.includes(r.id)).flatMap((r) => { const why = unhappy(h, r), left = seasonsLeft(t, r.id); return why ? [{ id: r.id, house: h.house, left, crowns: afterDark(t, r), why }] : []; }));
  return byDice(t, 'listening', all)[0] ?? null;
}

// ── What was done ──────────────────────────────────────────────────────────

export const DEAL_KINDS = ['sell', 'more', 'buy', 'tempt'] as const;
export type DealKind = (typeof DEAL_KINDS)[number];
/** One deal, as it is kept: `went` is whether anybody changed hands. */
export interface Struck { what: DealKind; id: string; name: string; house: HouseId; crowns: number; went: boolean; /** You asked for more. */ how?: Haggled }
const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
export const isStruck = (v: unknown): boolean => isRecord(v) && DEAL_KINDS.some((k) => k === v.what) && [v.id, v.name, v.house].every((s) => typeof s === 'string') && Number.isFinite(v.crowns) && typeof v.went === 'boolean';
/** What you are about to shake on. */
export interface Deal { what: DealKind; id: string }
