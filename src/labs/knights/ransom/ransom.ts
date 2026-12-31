// One borrowed chair at supper. This lab has no Game, save, contracts or campaign rewards.
import type { HouseId, KnightId } from '../../../art/knights';
import { dayOf, endOf, seasonAt, weekAt, type Day } from '../../../knights/house';
import type { Melee, Side } from '../../../knights/melee';
import { TOUR } from '../../../knights/tourney';
import { other } from '../../../match/joust';
import { captured, winnerOf, type Capture } from './record';
import { AGES, COLOURS, FOUR, RANSOM as T, type Case } from './tuning';

export type Decision = 'ask' | 'silly' | 'horse' | 'free' | 'pay' | 'less' | 'mercy' | 'agree' | 'wait' | 'next';
type Deadline = 'limit' | 'stage' | 'grand' | 'winter' | 'transfer' | 'retire';
export type Reply =
  | { kind: 'refused'; why: 'tooMuch' | 'noMoney' | 'noHorse' | 'noMercy' }
  | { kind: 'counter'; why: 'reserve' | 'meet'; amount: number };
export type End = Deadline | 'paid' | 'horse' | 'free' | 'mercy' | 'noSupper';
export interface Receipt { when: number; end: End; amount: number; horse?: Horse }
/** These are spare horses. Nobody trades a knight's own mount. */
export type Horse = 'hazel' | 'damson';
export interface Purse { crowns: number; horses: readonly Horse[] }
export interface Stay extends Capture {
  you: Side;
  /** Captured at the end of a stage. A departure comes before the next stage's entries. */
  first: Day; now: Day; until: number; due: Deadline;
  purses: Readonly<Record<Side, Purse>>;
  reply: Reply | null;
  /** Once signed, nobody can make a second deal. */
  receipt: Receipt | null;
  suppers: number; away: number; missed: number;
  /** A previously arranged move or retirement takes effect after the knight's return. */
  left: 'transfer' | 'retire' | null;
  thanks: boolean;
}

export function dateFor(test: Case): Day {
  const week = test === 'eve' ? T.eve : test === 'grand' || test === 'retire' ? T.grand : T.week;
  return dayOf({ season: T.season, week, short: T.shortYears });
}
export const ageOf = (side: Side, test: Case): number => test === 'young' ? T.age - 1 : AGES[side];
/** Return before the Grand. A melee at the Grand itself cannot keep anyone into the next season. */
export function deadline(first: Day, test: Case): Pick<Stay, 'until' | 'due'> {
  const grand = endOf(first, seasonAt(first)), limit = first.turn + T.nights;
  if (test === 'transfer' || test === 'retire') return { until: first.turn + 1, due: test };
  if (first.turn === grand) return { until: grand + 1, due: 'winter' };
  if (test === 'stage') {
    // Paired trial. Release before either house could enter another stage.
    const next = TOUR.weeks.find((week) => week > weekAt(first));
    if (next && first.turn + next - weekAt(first) <= limit) return { until: first.turn + next - weekAt(first), due: 'stage' };
  }
  if (limit >= grand) return { until: grand, due: 'grand' };
  return { until: limit, due: 'limit' };
}

export function afterMelee(m: Melee, you: Side, test: Case): Stay | null {
  if (!m.verdict) return null;
  const taken = captured(m, ageOf(other(winnerOf(m)), test));
  if (!taken) return null;
  const first = dateFor(test), purse = (side: Side): Purse => {
    const home = taken.home === side;
    const crowns = home ? test === 'broke' ? 0 : test === 'short' ? T.short : T.purse : test === 'empty' ? 0 : T.purse;
    return { crowns, horses: home && test === 'broke' ? [] : [side === 'left' ? 'hazel' : 'damson'] };
  };
  const g: Stay = { ...taken, you, first, now: first, ...deadline(first, test), purses: { left: purse('left'), right: purse('right') },
    reply: null, receipt: null, suppers: 0, away: 0, missed: 0, left: null, thanks: false };
  return g.purses[g.keeper].crowns < T.supper ? settle(g, 'noSupper') : g;
}

export const spare = (g: Stay): Horse | undefined => g.purses[g.home].horses[0];
export const gift = (g: Stay): boolean => g.receipt?.end === 'free' || g.receipt?.end === 'mercy';
export const nextDue = (g: Stay): boolean => !!g.receipt && ((gift(g) && !g.thanks) || ((g.due === 'transfer' || g.due === 'retire') && !g.left));
export const net = (g: Stay, side: Side): number => side === g.keeper ? (g.receipt?.amount ?? 0) - T.supper * g.suppers : -(g.receipt?.amount ?? 0);

/** A captive still belongs to their own house. Never add them to the other roster or offer them for sale. */
export function ownerOf(g: Stay, id: KnightId): HouseId | null {
  if (id === g.captain && g.left) return g.left === 'transfer' ? 'emerald' : null;
  return FOUR.left.some((k) => k === id) ? COLOURS.left : COLOURS.right;
}
export function available(g: Stay, side: Side): readonly KnightId[] {
  return FOUR[side].filter((id) => ownerOf(g, id) === COLOURS[side] && (id !== g.captain || !!g.receipt));
}
export const captainedBy = (g: Stay, side: Side): KnightId => available(g, side)[0]!;
export const canTransfer = (g: Stay, id: KnightId): boolean => id !== g.captain || (!!g.receipt && !g.left && g.due !== 'retire' && g.due !== 'transfer');

/** Every return, including a deadline, comes through here. Check property again before moving it. */
function settle(g: Stay, end: End, amount = 0): Stay {
  const { home, keeper, purses } = g, from = purses[home], to = purses[keeper], horse = end === 'horse' ? spare(g) : undefined;
  if (g.receipt || amount < 0 || amount > from.crowns || (end === 'horse' && !horse)) return g;
  return { ...g, reply: null, receipt: { when: g.now.turn, end, amount, ...(horse ? { horse } : {}) }, purses: {
    ...purses, [home]: { crowns: from.crowns - amount, horses: horse ? from.horses.filter((h) => h !== horse) : from.horses },
    [keeper]: { crowns: to.crowns + amount, horses: horse ? [...to.horses, horse] : to.horses },
  } };
}

const booked = (d: Day): boolean => TOUR.weeks.includes(weekAt(d)) || d.turn === endOf(d, seasonAt(d));
export const missesOnWait = (g: Stay): boolean => !g.receipt && g.now.turn + 1 < g.until && booked({ ...g.now, turn: g.now.turn + 1 });

/** Pay for this supper. Return them before sales, farewells and any starts the next morning. */
function morning(g: Stay): Stay {
  if (g.receipt && !nextDue(g)) return g;
  const { keeper, purses } = g, host = purses[keeper], now = { ...g.now, turn: g.now.turn + 1 };
  if (!g.receipt && host.crowns < T.supper) return settle(g, 'noSupper');
  let up: Stay = { ...g, now, reply: null, thanks: gift(g) };
  if (!g.receipt) {
    up = { ...up, suppers: g.suppers + 1, purses: { ...purses, [keeper]: { ...host, crowns: host.crowns - T.supper } } };
    if (now.turn >= g.until) up = settle(up, g.due);
    else {
      // The lab books one start per stage for a captain. A week at home costs no starts.
      const starts = booked(now);
      up = { ...up, away: up.away + 1, missed: up.missed + Number(starts) };
    }
  }
  if (now.turn >= g.until && (g.due === 'retire' || g.due === 'transfer')) up = { ...up, left: g.due };
  return up;
}

/** One offer each week. Walking away from a counter costs another supper. */
export function choices(g: Stay): readonly Decision[] {
  if (g.receipt) return nextDue(g) ? ['next'] : [];
  const keeping = g.you === g.keeper;
  if (g.reply) return [...(g.reply.kind === 'counter' ? ['agree' as const] : []), ...(keeping ? ['free' as const] : []), 'wait'];
  return keeping ? ['ask', 'silly', 'horse', 'free', 'wait'] : ['pay', 'less', 'horse', 'mercy', 'wait'];
}
export function allowed(g: Stay, action: Decision): boolean {
  if (!choices(g).includes(action)) return false;
  const purse = g.purses[g.home].crowns;
  switch (action) {
    case 'horse': return g.you === g.keeper || !!spare(g);
    case 'pay': return purse >= T.fair;
    case 'less': return purse >= T.lower;
    default: return true;
  }
}

/** No rerolls. Each answer follows from a purse, a spare horse or the bill for the next supper. */
export function decide(g: Stay, action: Decision): Stay {
  if (!allowed(g, action)) return g;
  const purse = g.purses[g.home].crowns, spend = Math.max(0, purse - T.reserve);
  const reply = (letter: Reply): Stay => ({ ...g, reply: letter });
  switch (action) {
    case 'ask':
      if (spend >= T.fair) return settle(g, 'paid', T.fair);
      return spend ? reply({ kind: 'counter', why: 'reserve', amount: spend }) : reply({ kind: 'refused', why: 'noMoney' });
    case 'silly': return reply({ kind: 'refused', why: 'tooMuch' });
    case 'horse': return spare(g) ? settle(g, 'horse') : reply({ kind: 'refused', why: 'noHorse' });
    case 'free': return settle(g, 'free');
    case 'pay': return settle(g, 'paid', T.fair);
    case 'less': return g.now.turn + 1 >= g.until ? settle(g, 'paid', T.half) : reply({ kind: 'counter', why: 'meet', amount: T.lower });
    case 'mercy': return purse || spare(g) ? reply({ kind: 'refused', why: 'noMercy' }) : settle(g, 'mercy');
    case 'agree': return g.reply?.kind === 'counter' ? settle(g, 'paid', g.reply.amount) : g;
    case 'wait': case 'next': return morning(g);
  }
}
