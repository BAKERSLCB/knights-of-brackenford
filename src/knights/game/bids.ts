// src/knights/game/bids.ts — houses that want one of yours, and what you hear when you ask about one of theirs. Both come to the morning
// court (matters/bids.ts), in the weeks of a fair. Who wants whom, and for how much, is src/knights/deals/, the same as in the deal tent.
import { isHouseId, type HouseId } from '../../art/knights';
import { captainOf } from '../captain';
import { COURT } from '../court';
import { afterDark, answerFor, ASK_WORDS as SAY, DEALS, NO_IDS, haggled, offerFor, roughly, unhappy, type Haggled, type NoId } from '../deals';
import { atHome, bedsIn, dayOf, overallOf, seasonAt, turnOf, weekFor } from '../house';
import { inFair, HOUSES_TUNING } from '../houses';
import { loyaltyWord, newLoyalty, type AmbitionId } from '../loyalty';
import { letterOf } from '../neighbours';
import { weeklyWage } from '../people';
import { branch } from '../people/roll';
import { diceFor } from '../quests/dice';
import { feudOf } from '../rivals';
import type { Rival, RivalHouse } from '../tourney';
import { retiring } from './ageing';
import { couldGo, tentOf } from './deals';
import { rivalsOf } from './houses';
import { camped } from './onward';
import { isOpen } from './opening';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

/** One house's offer for one of yours. It is good until the week ends. */
export interface Bid { id: string; house: HouseId; crowns: number; /** What they would pay if you asked and they agreed. */ more: number; turn: number; /** What came of asking. You can ask once. */ asked?: Haggled }
export type AskedAnswer = { crowns: number } | { no: NoId | 'them' };
/** The rider you have sent somebody to ask about. `answer` is there once they are back. */
export interface Asked { id: string; house: HouseId; turn: number; answer?: AskedAnswer }
export interface BidsState {
  open: readonly Bid[];
  /** The turn each house last made you a bid. */
  made: Readonly<Partial<Record<HouseId, number>>>;
  asked: Asked | null;
}

// ── Bids for yours ─────────────────────────────────────────────────────────

const thisSeason = ({ house }: Pick<Game, 'house'>, turn: number): boolean => seasonAt({ ...dayOf(house), turn }) === house.season;
/** Letters waiting for an answer that offer to buy somebody. */
const offers = (game: Pick<Game, 'neighbours'>) => game.neighbours.post.filter((p) => p.offer);
/** Houses that have made you their one offer this season, at court or by letter. */
export const bidders = (game: Pick<Game, 'bids' | 'house' | 'neighbours'>): ReadonlySet<HouseId> => new Set([
  ...Object.entries(game.bids.made).flatMap(([h, turn]) => (thisSeason(game, turn) ? [h as HouseId] : [])),
  ...game.neighbours.neighbours.filter((n) => Object.entries(game.neighbours.past).some(([id, p]) => { const l = letterOf(id as Parameters<typeof letterOf>[0]); return l?.offer && l.from === n.who && p && thisSeason(game, p.turn); })).map((n) => n.house),
]);
export const bidFor = (game: Pick<Game, 'bids'>, id: string): Bid | undefined => game.bids.open.find((b) => b.id === id);

/** This morning's bids. */
function newBids(game: Game): Bid[] {
  const { house } = game, turn = turnOf(house), dice = diceFor(house.seed, turn, 'bids'), out: Bid[] = [], T = DEALS.bids;
  if (turn < HOUSES_TUNING.starts || !isOpen(game, 'court') || !inFair(house) || camped(game)) return out;
  // Nobody bids for somebody who is already waiting to see you about something else, or has a letter about them.
  const busy = new Set([...game.court.waiting.map((v) => v.who), ...offers(game).map((p) => p.offer!.knightId)]), yours = couldGo(game, atHome(house)).filter((k) => !busy.has(k.id));
  for (const odds of [T.comes, T.another]) {
    // There has to be a place for them, and one over for whoever else can't wait.
    if (dice.next() >= odds || out.length + offers(game).length >= T.most || game.court.waiting.length + out.length >= COURT.most - 1) break;
    const t = tentOf(game, `court ${turn}`), found = offerFor({ ...t, spent: new Set([...t.spent ?? [], ...out.map((b) => b.house)]) }, yours.filter((k) => !out.some((b) => b.id === k.id)));
    if (!found) break;
    out.push({ ...found, turn });
  }
  return out;
}

/** The bid is over, whatever came of it. */
export const settled = (game: Game, id: string): Game => ({ ...game, bids: { ...game.bids, open: game.bids.open.filter((b) => b.id !== id) } });
/** What they would say if you asked this house for more. It is the same however often you look. */
export const wouldSay = (game: Pick<Game, 'house'>, b: Bid): Haggled => haggled(branch(game.house.seed, `bid ${b.turn} ${b.house} ${b.id}`).next());
/** Ask for more. They pay it, or they don't, or they walk off and take the offer with them. */
export function askMore(game: Game, id: string): Game {
  const b = bidFor(game, id), how = b && wouldSay(game, b);
  if (!b || b.asked) return game;
  return how === 'walked' ? settled(game, id) : { ...game, bids: { ...game.bids, open: game.bids.open.map((o) => (o === b ? { ...b, asked: how!, crowns: how === 'more' ? b.more : b.crowns } : o)) } };
}

// ── Asking about theirs ────────────────────────────────────────────────────

const riderAt = (game: Game, id: string): { h: RivalHouse; r: Rival } | null => { for (const h of rivalsOf(game)) { const r = h.riders.find((o) => o.id === id); if (r) return { h, r }; } return null; };

/** What they want most, once they are yours. They want the same thing before. */
const wants = (r: Rival, turn: number): AmbitionId => newLoyalty(r, 'hired', r.seed, turn).wants;
/** Whether your house has what they want. */
function has(game: Game, h: RivalHouse, r: Rival, want: AmbitionId): boolean {
  const { knights } = game.house, best = (all: readonly number[]): number => [...all].sort((a, b) => b - a).slice(0, HOUSES_TUNING.squad.counts).reduce((n, x) => n + x, 0);
  switch (want) {
    case 'glory': return best(knights.map(overallOf)) >= best(h.riders.map((o) => o.overall));
    case 'money': return knights.every((k) => k.wage < r.wage);
    case 'name': return knights.every((k) => k.order !== r.order || overallOf(k) <= r.overall);
    case 'company': return knights.reduce((n, k) => n + k.loyalty.now, 0) / Math.max(1, knights.length) >= 60;
    case 'captaincy': return !captainOf(knights);
    case 'pupil': return game.pages.here.length > 0;
  }
}
/** Whether this rider would come to you, and why, whatever weighs most first. */
export function wouldJoin(game: Game, id: string): { yes: boolean; why: string[] } {
  const at = riderAt(game, id), W = SAY.why, C = DEALS.comes;
  if (!at) return { yes: false, why: [] };
  const { h, r } = at, want = wants(r, turnOf(game.house)), good = has(game, h, r, want), captain = captainOf(game.house.knights), word = captain && loyaltyWord(captain.loyalty.now);
  const parted = game.memory.facts.some((f) => (f.what === 'sold' || f.what === 'letGo' || f.what === 'broke') && f.to.house === game.house.colours && f.to.people.includes(id));
  const all: [number, string][] = [
    [good ? C.wants : C.not, W[good ? 'wants' : 'not'][want]],
    ...(r.wage < weeklyWage(r.overall, r.traits) * DEALS.underpaid ? [[C.paid, W.paid] as [number, string]] : []),
    ...(captain && (word === 'loyal' || word === 'devoted') ? [[C.captain, W.captain(captain.name)] as [number, string]] : captain && (word === 'restless' || word === 'leaving') ? [[C.sour, W.sour(captain.name)] as [number, string]] : []),
    ...(feudOf(game.rivals, id) >= 2 ? [[C.feud, W.feud] as [number, string]] : []), ...(parted ? [[C.sold, W.sold] as [number, string]] : []), ...(game.house.owed > 0 ? [[C.owing, W.owing] as [number, string]] : []),
  ];
  return { yes: all.reduce((n, [by]) => n + by, 0) >= C.least, why: all.sort(([a], [b]) => Math.abs(b) - Math.abs(a)).map(([, text]) => text) };
}
/** Whether they would listen if you went to them behind their lord's back. Somebody who can't leave listens too, and never comes, so that nobody learns why. */
export const wouldListen = (game: Game, id: string): boolean => { const at = riderAt(game, id); return at !== null && at.h.riders.length > HOUSES_TUNING.riders.least && unhappy(at.h, at.r) !== null; };

/** Whether there is anything on a rider's card about buying them yet. */
export const askingOpen = (game: Game): boolean => turnOf(game.house) >= HOUSES_TUNING.starts && isOpen(game, 'court');
/** Why nobody can be sent to ask about a rider today, or null. */
export function whyNotAsk(game: Game): string | null {
  const { house, bids: now } = game, next = HOUSES_TUNING.fairs.map(([from]) => weekFor(house, from)).find((w) => w > house.week), W = SAY.whyNot;
  if (!askingOpen(game)) return W.early;
  if (now.asked) return W.out;
  if (!inFair(house)) return next ? W.fair(next) : W.nextFair;
  return house.owed > 0 ? W.owing : house.knights.length >= bedsIn(house) ? W.full : null;
}
/** About what they would cost. */
export const wouldCost = (game: Game, id: string): number => { const at = riderAt(game, id); return at ? roughly(tentOf(game), at.h, at.r) : 0; };
/** And what they would cost behind their lord's back. */
export const costsAfterDark = (game: Game, id: string): number => { const at = riderAt(game, id); return at ? afterDark(tentOf(game), at.r) : 0; };
/** Send Perkin to ask. You hear at the next court. */
export function askAbout(game: Game, id: string): { ok: true; game: Game } | { ok: false; message: string } {
  const why = whyNotAsk(game), at = riderAt(game, id);
  if (why || !at) return { ok: false, message: why ?? 'They have gone.' };
  return { ok: true, game: { ...game, bids: { ...game.bids, asked: { id, house: at.h.house, turn: turnOf(game.house) } } } };
}
/** Forget about them. */
export const heard = (game: Game): Game => ({ ...game, bids: { ...game.bids, asked: null } });

/** What Perkin has been told. Null if the rider has gone somewhere else in the meantime. */
function answered(game: Game, a: Asked): Asked | null {
  const at = riderAt(game, a.id);
  if (!at || at.h.house !== a.house) return null;
  const said = answerFor(tentOf(game), at.h, at.r, retiring(game, a.id));
  return { ...a, answer: 'crowns' in said && !wouldJoin(game, a.id).yes ? { no: 'them' } : said };
}

const isBid = (b: unknown): boolean => isRecord(b) && typeof b.id === 'string' && typeof b.house === 'string' && isHouseId(b.house) && [b.crowns, b.more, b.turn].every((n) => Number.isInteger(n) && (n as number) > 0);
const isAnswer = (a: unknown): boolean => a === undefined || (isRecord(a) && (Number.isInteger(a.crowns) || a.no === 'them' || NO_IDS.some((id) => id === a.no)));

export const bids: System<Game, 'bids'> = {
  id: 'bids',
  fresh: () => ({ open: [], made: {}, asked: null }),
  check: (v) => (isRecord(v) ? firstProblem([Array.isArray(v.open) && v.open.every(isBid), 'a bid makes no sense'], [isRecord(v.made) && Object.values(v.made).every(Number.isInteger), 'nobody knows who has made a bid'],
    [v.asked === null || (isRecord(v.asked) && typeof v.asked.id === 'string' && Number.isInteger(v.asked.turn) && isAnswer(v.asked.answer)), 'nobody knows who was asked about']) : 'not an object'),
  // Before the court's, so that whoever has an offer is there with it.
  morning: (game) => {
    const open = newBids(game), { asked } = game.bids;
    // Perkin comes to you at home, however long that takes.
    return { ...game, bids: { open, made: { ...game.bids.made, ...Object.fromEntries(open.map((b) => [b.house, b.turn])) }, asked: asked && !camped(game) ? answered(game, asked) : asked } };
  },
};
