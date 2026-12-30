// src/knights/rivals/talk.ts — what is said before a joust: the record between you, and what they think of it.
import { branch } from '../people/roll';
import type { Temper } from '../../art/knights/people/face';
import type { Entrant, Offer } from '../tourney';
import type { HouseOf } from '../houses';
import { isPassing } from '../tourney/field';
import { numbersOf } from '../tourney/offer';
import { CARTS, GRUDGE_WORDS, SETTLED, STRANGERS, TAUNTS, type Standing } from './content';
import { FORMER_TAUNTS, FORMER_WORDS } from './formerWords';
import { grudgeBetween } from './grudges';
import { asOf, feudOf, grudgePays, metHouse, recordOf, settlingPays } from './ledger';
import { STYLES } from './styles';
import { temperOf } from './temper';
import { RIVALS_TUNING as T } from './tuning';
import type { FeudLevel, RivalLedger, RivalRecord } from './types';

/** What you know of how a house rides. It has a name once you know it properly, and is only a rumour until then. */
export interface Riding { name: string | null; text: string }

export interface FightingTalk {
  feud: FeudLevel;
  /** "Third time this season. You have won none of them." */
  record: string;
  /** What the rival has to say. */
  taunt: string;
  /** How their house rides, as far as you have found out: nothing, then a rumour, then the plain habit. */
  riding: Riding | null;
  /** The face they say it with. Draw `inTemper(rival, temper)`; null is how they usually look. */
  temper: Temper | null;
  /** Extra renown for winning this one, in A Matter of Honour or when a grudge has come along from another stage. */
  renown: number;
  /** They used to be yours: what each of you knows about the other, and that they asked for this. */
  former?: { about: string; tells: string; pays: number };
  /** It is a grudge, so it is over after this whoever wins. */
  last?: true;
}

const ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
const NUMBERS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const count = (n: number): string => NUMBERS[n] ?? String(n);

/** How the jousts before this one went. */
function wins(won: number, met: number): string {
  if (met === 1) return won ? 'You won the last one.' : 'You lost the last one.';
  if (met === 2 && won !== 1) return won ? 'You have won both.' : 'You have won neither.';
  return won === met ? 'You have won all of them.' : `You have won ${count(won)} of them.`;
}

function recordLine({ met, won, metNow, wonNow, cart }: RivalRecord): string {
  if (!met) return cart ? 'You have never jousted.' : 'You have never met.';
  if (metNow) return `${ORDINALS[metNow] ?? 'Yet another'} time this season. ${wins(wonNow, metNow)}`;
  return met === 1 ? `You met once, in another season. ${won ? 'You won.' : 'You lost.'}` : `First time this season, but you have met ${met === 2 ? 'twice' : `${count(met)} times`} before. ${wins(won, met)}`;
}

/** The last time either of you left a chariot because of the other, or nothing. */
export function cartLine({ cart }: RivalRecord, season: number): string {
  return cart ? CARTS[cart.what][cart.yours ? 'yours' : 'theirs'].split('{knight}').join(cart.knight).replace('{when}', cart.season === season ? `in week ${cart.week}` : cart.season === season - 1 ? 'last season' : `in season ${cart.season}`) : '';
}

/** What you have found out about how this rival's house rides, or null if that is nothing yet. */
export function ridingOf(ledger: RivalLedger, { id, style }: Pick<Entrant, 'id' | 'style'>, houseOf: HouseOf): Riding | null {
  const met = metHouse(ledger, id, houseOf);
  if (!style || met < T.learn.rumour) return null;
  return met < T.learn.habit ? { name: null, text: STYLES[style].rumour } : { name: STYLES[style].name, text: STYLES[style].habit };
}

/** Before a joust against this rival, or null if they are nobody you could know. The same joust always gets the same words. `yours` is who they are
 * up against, for a grudge between the two of them. A grudge has the first word, even with somebody who used to be yours. */
export function fightingTalk(ledger: RivalLedger, offer: Offer, rival: Pick<Entrant, 'id' | 'name' | 'style' | 'former'>, houseOf: HouseOf, yours?: Pick<Entrant, 'id' | 'name'>, /** How they came to leave you, if they did. */ left = ''): FightingTalk | null {
  if (isPassing(rival) || offer.competition === 'stranger') return null;
  const now = asOf(ledger, offer.season), r = recordOf(now, rival.id), feud = feudOf(now, rival.id);
  const standing: Standing = r.won * 2 > r.met ? 'behind' : r.won * 2 < r.met ? 'ahead' : 'level';
  const lines = feud ? TAUNTS[feud][standing] : r.settled ? SETTLED : STRANGERS;
  // Somebody who knows how you ride goes by that, so how their house rides would only mislead. Nor does it say anything about a fight on foot.
  const { former } = rival, onFoot = numbersOf(offer).sport === 'foot', riding = former?.knows || onFoot ? null : ridingOf(now, rival, houseOf), known = former && { former: { about: `${former.first && offer.stage ? `${FORMER_WORDS.asked} ` : ''}${onFoot ? FORMER_WORDS.onFoot(rival.name) : former.knows ? FORMER_WORDS.knows(rival.name, former.knows.call, former.knows.times, former.knows.of) : FORMER_WORDS.mixed(rival.name)}`, tells: onFoot ? '' : FORMER_WORDS.tells, pays: r.repaid ? 0 : former.renown ?? 0 } };
  const grudge = offer.stage && yours ? grudgeBetween(now, offer.stage.id, yours.id, rival.id) : null;
  if (grudge) {
    const mine = grudge.mine, line = branch(offer.seed, `grudge ${rival.id}`).pick(GRUDGE_WORDS.taunts[mine ? 'yours' : 'theirs']).replace(/{rival}/g, rival.name).replace(/{knight}/g, yours!.name);
    const why = mine ? GRUDGE_WORDS.why[grudge.why](rival.name, yours!.name) : GRUDGE_WORDS.why[grudge.why](yours!.name, rival.name);
    return { feud, record: `${why} ${recordLine(r)}`, taunt: line, riding, temper: temperOf(now, offer, rival), renown: grudgePays(now, offer.stage!.id, yours!.id, rival.id)!, last: true, ...known };
  }
  const own = former && FORMER_TAUNTS[former.how][former.first ? 'first' : 'again'];
  const taunt = branch(offer.seed, `taunt ${rival.id}`).pick(own ?? lines).replace(/{rival}/g, rival.name).replace(/{knight}/g, yours?.name ?? 'your knight');
  return { ...known, feud, record: left ? `${left}${r.met ? ` ${recordLine(r)}` : ''}` : r.cart ? `${recordLine(r)} ${cartLine(r, offer.season)}` : recordLine(r), taunt, riding, temper: temperOf(now, offer, rival), renown: offer.competition === 'grudge' && !offer.claim ? settlingPays(now, rival.id) : 0 };
}
