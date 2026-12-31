// src/knights/tourney/sports.ts — what is played at a competition. A shape says who meets whom; a sport
// says what happens when they do. Everything the rest of this folder knows about jousting is in here.
//
// To add one, write its rules in a folder of their own, describe them here, and name it in a row of
// tuning.ts. The calendar, the entry desk, the draw, the prizes and reloading then work as they are.
import { STAT_IDS } from '../../art/knights/roster';
import { CALLS, fullCallOf, isCall, isSplit, OUTCOMES, other, ridePass, SIDES, startJoust, type FullCall, type Jouster, type JoustMatch, type Side } from '../../match/joust';
import { findEffects } from '../armoury/finds';
import { asArcher, marksmanship, shoot, skipTo, STANDS, startPopinjay, type Popinjay, type Stand } from '../archery';
import { asBehind, asDriver, ORDERS_GIVEN, runRace, type Entrant as Crew, type Orders, type Race } from '../chariots';
import { BEASTS_TUNING } from '../beasts';
import { CONTEST_NUMBERS, contestOver, mishapsOf, MOVES, playRound, ranking, startContest, type Contest, type ContestId, type Move } from '../contest';
import { MELEE_TUNING, muster, MUSTER_CALLS, musterCall, musterCalls, TEAM, type Muster } from '../melee';
import { aidIn, fightDay, fightFoot, FOOT_TUNING, lessonsIn, PAIR, PAIR_CALLS, PAIRS_DAY, SOLO_CALLS, stillHurt, type FootDay, type PairCall, type PairsDay, type PairsFight, type SoloCall } from '../pairs';
import { HOOK, joustEffects, moveEffects, wayWon, type Way } from '../people';
import { SIEGE_TUNING, siegecraft, storm, STORM_CALLS, stormCall, stormCalls, TEAM as STORMERS, type Storm } from '../siege';
import { BEAST_CALLS, openGate, penDay, type BeastCall, type PenDay } from './beasts';
import { lineUp } from './races';
import { formerEffects } from '../rivals/former';
import { styleEffects } from '../rivals/styles';
import { isFinal, kitOn, lasting, outOfTheTent } from './tent';
import { groundEffects, groundOf, sunEffects, type GroundId } from './ground';
import { tiltEffects } from './tilt';
import { twistEffects } from './twists';
import type { Bout, Competition, Entrant, Feat, Offer, Standing, Tie, Toll } from './types';

type Rated = Pick<Entrant, 'stats'>;

interface Rules<M, C extends string> {
  /** What one bout is called: "Joust 2 of 6". */
  noun: string;
  /** What you can call. The first rider's calls are the only ones a save keeps. */
  calls: readonly C[];
  /** Whether this is a call, if there are more than `calls` lists: a joust's can carry a signature move. */
  isCall?(call: string): boolean;
  /** How good a rider is at this, from 0 to 100. The field, the entry rules and the order of the bridge go by it. */
  rating(rider: Rated): number;
  /** Ready for the first rider's first call. The match is plain data, and the same seed gives the same one. */
  start(seed: number, riders: readonly Entrant[]): M;
  /** Take the first rider's call, then play on until they must choose again or it is over. With no call, they choose for themselves. */
  play(m: M, call?: C): M;
  /** Every call the first rider has made, their own choices included. Playing them again from the start gives this match. */
  callsOf(m: M): readonly C[];
}

/** Two riders, one winner. Runs in every shape but `contest`. */
export interface PairSport<M = unknown, C extends string = string> extends Rules<M, C> {
  kind: 'pair';
  /** `today` is the competition so far, for a sport where the day itself or an earlier bout matters. */
  start(seed: number, riders: readonly Entrant[], today?: Competition): M;
  /** Null until it is over. */
  result(m: M): PairResult | null;
}
export interface PairResult {
  winner: 'left' | 'right';
  /** How, in the sport's own words: "unhorsing". */
  by: string;
  score: Readonly<{ left: number; right: number }>;
  /** Who came off worst and might be hurt, if anyone did. */
  fallen: 'left' | 'right' | null;
  /** How the winner did it, in a joust: what earns a signature move. */
  way?: Way;
  /** What goes down with the bout for the rest of the day. */
  after?: Pick<Bout, 'used' | 'worn' | 'toll' | 'early' | 'sore' | 'dented'>;
}

/** Everybody in one bout. Runs in the `contest` shape, with your knights first: a side is everyone in the same colours. */
export interface FieldSport<M = unknown, C extends string = string> extends Rules<M, C> {
  kind: 'field';
  /** `today` is for a sport that runs more than once in a day. */
  start(seed: number, riders: readonly Entrant[], today?: Competition): M;
  /** The chance that each mishap means a week in the infirmary, for one that houses can fight more than once in a day. */
  hurt?: number;
  /** Null until it is over. */
  result(m: M): FieldResult | null;
}
export interface FieldResult {
  /** Everyone, best first. */
  places: readonly Standing[];
  /** For each of your knights at least: the turns they took, which is what they learn from, and the times it went wrong. */
  did: Readonly<Record<string, { turns: number; mishaps: number }>>;
  /** The chance that each mishap means a week in the infirmary. */
  hurt: number;
  /** In a fight between two sides: how many of each were still on their feet, and what your side did. */
  standing?: Readonly<{ left: number; right: number }>;
  feats?: Readonly<Record<string, Feat>>;
  /** What goes down with the fight for the rest of the day. */
  after?: Pick<Tie, 'by' | 'sore' | 'dented' | 'floored' | 'aid'>;
}
export type Sport<M = unknown, C extends string = string> = PairSport<M, C> | FieldSport<M, C>;

/** A rider as the joust knows them, on this day and with this much already spent. `final` is the last joust of a knockout. Archery stays at home. */
export function asJouster(rider: Entrant, day: Partial<Pick<Offer, 'week' | 'twist' | 'ground' | 'stage'>> = {}, used: readonly string[] = [], final = false): Jouster {
  const { id, name, house, stats: s, traits = [], move, style, kit } = rider;
  // The move goes first: a knight who has asked for it shouldn't use up Iron Seat on the same lance.
  const effects = [...moveEffects(move), ...(rider.fitted === 'hook' ? [HOOK] : []), ...joustEffects(traits, day.week), ...twistEffects(day, rider), ...groundEffects(day, rider), ...sunEffects(day, final), ...styleEffects(style), ...findEffects(kit)];
  return {
    id, name, house, stats: { strength: s.strength, speed: s.speed, defense: s.defense, melee: s.melee, nerve: s.piety },
    ...(effects.length ? { effects } : {}), ...(kit ? { kit } : {}), ...(used.length ? { start: { used } } : {}),
  };
}
/** What a rider has already spent today. Each bout carries the whole list, so the last one has it all. */
const usedBy = (today: Competition | undefined, id: string): readonly string[] => [...(today?.bouts ?? [])].reverse().find((b) => b.used?.[id])?.used![id] ?? [];
const breaks = (o: (typeof OUTCOMES)[number]): boolean => OUTCOMES.indexOf(o) >= OUTCOMES.indexOf('shatter');
/** What a joust did to what they brought. */
function tollOf(m: JoustMatch, side: Side): Toll {
  const now = m.condition[side], hits = m.passes.map((p) => p.strikes[other(side)].outcome);
  return {
    lances: m.passes.filter((p) => breaks(p.strikes[side].outcome)).length, ...(isSplit(now) ? { split: true as const } : {}), ...(now.held ? { held: true as const } : {}),
    ...(hits.some((h) => h === 'crack' || h === 'unhorse') ? { dented: true as const } : {}),
  };
}
/** What each of them has spent, and the state their kit is in. */
function joustAfter(m: JoustMatch): NonNullable<PairResult['after']> {
  const used = SIDES.flatMap((side) => { const spent = m.condition[side].used?.filter((id) => id !== HOOK.id && lasting(id)); return spent?.length ? [[m.riders[side].id, spent] as const] : []; });
  const worn = SIDES.flatMap((side) => { const { cracks, spurs } = m.condition[side]; return cracks || spurs ? [[m.riders[side].id, { cracks, spurs }] as const] : []; });
  const toll = m.riders.left.kit ? { toll: Object.fromEntries(SIDES.map((side) => [m.riders[side].id, tollOf(m, side)])) } : {};
  return { ...(used.length ? { used: Object.fromEntries(used) } : {}), ...(worn.length ? { worn: Object.fromEntries(worn) } : {}), ...toll, ...(m.passes.length === 1 && m.passes[0]!.fallen ? { early: true as const } : {}) };
}

/** How good a jouster is, in one number: the average of the five stats the joust reads. */
export function rating({ stats: s }: Rated): number {
  return Math.round((s.strength + s.speed + s.defense + s.melee + s.piety) / 5);
}

const joust: PairSport<JoustMatch, FullCall> = {
  kind: 'pair', noun: 'joust', calls: CALLS, rating,
  isCall: (call) => isCall(call.split('+')[0]),
  start: (seed, [left, right], today) => {
    // Gear against none would be no contest, so an entrant from before there was any takes it off both.
    const geared = left!.kit !== undefined && right!.kit !== undefined;
    const ready = ({ kit: came, ...entrant }: Entrant): Jouster => {
      const foe = entrant.id === left!.id ? right!.id : left!.id, knew = today?.mine.includes(foe) ? entrant.former : undefined;
      // Somebody who knows how you ride goes by that, whatever their new house usually does.
      const { style, ...own } = entrant, rider: Entrant = knew?.knows || !style ? own : entrant;
      const kit = today ? kitOn(today, rider.id) : came, jouster = asJouster(geared ? { ...rider, kit: kit! } : rider, today?.offer, usedBy(today, rider.id), today !== undefined && isFinal(today));
      if (!today) return jouster;
      const helped = [...tiltEffects(today, rider.id, foe), ...(knew ? formerEffects(knew, today.watched === rider.id || today.scouted === rider.id) : [])], tipped = helped.length ? { ...jouster, effects: [...(jouster.effects ?? []), ...helped] } : jouster;
      return outOfTheTent(today, { left: left!.id, right: right!.id }, tipped);
    };
    return startJoust({ seed, left: ready(left!), right: ready(right!) });
  },
  play: (m, left) => ridePass(m, left ? { left } : {}),
  callsOf: (m) => m.passes.map((p) => fullCallOf(p, 'left')),
  result: (m) => m.verdict && { winner: m.verdict.winner, by: m.verdict.by, score: m.score, fallen: m.passes[m.passes.length - 1]!.fallen, way: wayWon(m)!, after: joustAfter(m) },
};

/** Once your knight is out there is nothing left to choose, so the rest is played to the end. */
function toYourTurn(c: Contest): Contest {
  let at = c;
  while (at.standings[at.riders[0]!.id]!.out && !contestOver(at)) at = playRound(at);
  return at;
}
const myTurns = (c: Contest): Contest['rounds'][number]['turns'] => c.rounds.flatMap((r) => r.turns.filter((t) => t.id === c.riders[0]!.id));
const odd = (id: ContestId): FieldSport<Contest, Move> => ({
  kind: 'field', noun: 'round', calls: MOVES,
  // The average of the stats its three moves use.
  rating: ({ stats }) => Math.round(MOVES.reduce((n, m) => n + stats[CONTEST_NUMBERS[id].moves[m].stat], 0) / MOVES.length),
  start: (seed, riders) => startContest(id, seed, riders),
  play: (c, move) => toYourTurn(playRound(c, move ? { [c.riders[0]!.id]: move } : {})),
  callsOf: (c) => myTurns(c).map((t) => t.move),
  result: (c) => (contestOver(c) ? { places: ranking(c), did: { [c.riders[0]!.id]: { turns: myTurns(c).length, mishaps: mishapsOf(c, c.riders[0]!.id) } }, hurt: CONTEST_NUMBERS[id].hurt } : null),
});

/** Four of yours against four of one other house. The first call is where yours stand, then there is one for every beat. */
const melee: FieldSport<Muster> = {
  kind: 'field', noun: 'beat', calls: MUSTER_CALLS, hurt: MELEE_TUNING.calendar.hurt,
  // Every stat is worth about the same in a melee.
  rating: ({ stats }) => Math.round(STAT_IDS.reduce((n, s) => n + stats[s], 0) / STAT_IDS.length),
  start: (seed, riders) => muster(seed, riders.slice(0, TEAM), riders.slice(TEAM)),
  play: musterCall,
  callsOf: musterCalls,
  result({ yours, melee: m }) {
    if (!m?.verdict) return null;
    const { winner } = m.verdict, { beatsPerTurn, hurt } = MELEE_TUNING.calendar, turns = Math.ceil(m.beats.length / beatsPerTurn);
    const floored = (id: string): number => m.beats.reduce((n, b) => n + b.blows.filter((x) => x.on === id && x.floored).length, 0);
    return {
      places: m.men.map((k) => ({ id: k.who.id, place: k.side === winner ? 1 : 2 })).sort((a, b) => a.place - b.place),
      did: Object.fromEntries(yours.map(({ id }) => [id, { turns, mishaps: floored(id) }])), hurt,
      standing: { left: m.men.filter((k) => k.side === 'left' && k.wind > 0).length, right: m.men.filter((k) => k.side === 'right' && k.wind > 0).length },
      feats: Object.fromEntries(m.men.filter((k) => k.side === 'left').map((k) => [k.who.id, { turns, mishaps: floored(k.who.id), floored: k.floored, tended: k.tended, up: k.wind > 0 }])),
    };
  },
};

/** Five of yours storm a wooden castle and five of one other house hold it. The first call is who does what, then there is one for every beat. */
const castle: FieldSport<Storm> = {
  kind: 'field', noun: 'beat', calls: STORM_CALLS, hurt: SIEGE_TUNING.calendar.hurt,
  // There is a job for everybody, so a knight is as much use as the job they do best.
  rating: ({ stats }) => Math.round(siegecraft({ stats })),
  start: (seed, riders) => storm(seed, riders.slice(0, STORMERS), riders.slice(STORMERS)),
  play: stormCall,
  callsOf: stormCalls,
  result({ yours, siege }) {
    if (!siege?.verdict) return null;
    const { winner } = siege.verdict, { beatsPerTurn, hurt } = SIEGE_TUNING.calendar, turns = Math.ceil(siege.beats.length / beatsPerTurn);
    const floored = (id: string): number => siege.beats.reduce((n, b) => n + b.blows.filter((x) => x.on === id && x.floored).length, 0);
    return {
      places: siege.men.map((k) => ({ id: k.who.id, place: k.camp === winner ? 1 : 2 })).sort((a, b) => a.place - b.place),
      did: Object.fromEntries(yours.map(({ id }) => [id, { turns, mishaps: floored(id) }])), hurt,
      standing: { left: siege.men.filter((k) => k.camp === 'storm' && k.wind > 0).length, right: siege.men.filter((k) => k.camp !== 'storm' && k.wind > 0).length },
      feats: Object.fromEntries(siege.men.filter((k) => k.camp === 'storm').map((k) => [k.who.id, { turns, mishaps: floored(k.who.id), floored: k.floored, tended: k.tended, up: k.wind > 0 }])),
    };
  },
};

/** One chariot race, before it is run or after. There is one call in it, which is what your crew are told. */
export interface RaceDay { seed: number; ground: GroundId; crews: readonly Crew[]; final: boolean; /** Your house, if it is in this one. */ me: string | null; race: Race | null }
const chariots: FieldSport<RaceDay, Orders> = {
  kind: 'field', noun: 'race', calls: ORDERS_GIVEN,
  // There are two jobs, so a knight is as much use as the one they do best.
  rating: ({ stats }) => Math.round(Math.max(asDriver({ stats }), asBehind({ stats }))),
  start: (seed, _riders, today) => { if (!today) throw new Error('Chariots race all day'); return { seed, race: null, ground: groundOf(today.offer), ...lineUp(today) }; },
  play: (m, orders) => {
    const crews = orders ? m.crews.map((c) => (c.id === m.me ? { ...c, build: { ...c.build, orders } } : c)) : m.crews;
    return { ...m, crews, race: runRace({ seed: m.seed, entrants: crews, ground: m.ground, final: m.final }) };
  },
  callsOf: ({ race, crews, me }) => (race ? crews.filter((c) => c.id === me).map((c) => c.build.orders) : []),
  // Places go to houses, and it takes both of them: see races.ts.
  result: ({ race }) => race && { places: race.places!.flatMap((i, n) => { const { driver, behind } = race.carts[i]!.who; return [{ id: driver.id, place: n + 1 }, { id: behind.id, place: n + 1 }]; }), did: {}, hurt: 0 },
};

/** What the last fight today left somebody with, once whoever is looking after them has had a go. Yours have a healer if the wagon did. */
function soreIn(today: Competition | undefined, id: string): number {
  const sore = [...(today?.bouts ?? []), ...(today?.ties ?? [])].reverse().find((b) => b.sore?.[id] !== undefined)?.sore![id] ?? 0, healer = !!today?.mine.includes(id) && (!today.camp || today.camp.includes('healer'));
  return stillHurt({ full: sore, health: 0 }, healer);
}
/** Somebody as they come to a fight on foot, sore from the last one. */
const onFoot = ({ id, name, house, stats, style, foot: kit }: Entrant, today: Competition | undefined): FootDay['left'] => { const hurt = soreIn(today, id); return { id, name, house, stats, ...(style ? { style } : {}), ...(kit ? { foot: kit } : {}), ...(hurt ? { hurt } : {}) }; };
/** What a fight on foot leaves behind it: how sore everybody is, and whose armour needs the smith. */
function footAfter({ men, exchanges }: PairsFight): { sore: Record<string, number>; dented: string[] } {
  const hard = exchanges.flatMap((x) => x.blows).filter((b) => b.hurt >= FOOT_TUNING.dents);
  return { sore: Object.fromEntries(men.map((m) => [m.who.id, m.full - m.health])), dented: men.filter((m) => m.who.armour.kind !== 'light' && hard.some((b) => b.on === m.who.id)).map((m) => m.who.id) };
}
/** Hitting, and not being hit. */
const onFootRating = ({ stats: s }: Rated): number => (s.strength + s.melee + s.defense + s.speed) / 4;
/** One against one on foot. There is one call, which is what they are told, and then it is up to them. */
const foot: PairSport<FootDay, SoloCall> = {
  kind: 'pair', noun: 'fight', calls: SOLO_CALLS,
  rating: (rider) => Math.round(onFootRating(rider)),
  start: (seed, [left, right], today) => ({ seed, left: onFoot(left!, today), right: onFoot(right!, today), fight: null, call: null }),
  play: fightFoot,
  callsOf: ({ call }) => (call ? [call] : []),
  result: ({ fight }) => {
    if (!fight?.verdict) return null;
    const { men, verdict: { winner, by } } = fight, [left, right] = men;
    return {
      winner, by, score: { left: left!.health, right: right!.health }, fallen: by === 'floored' ? other(winner) : null,
      after: footAfter(fight),
    };
  },
};

/** Two against two on foot, house against house. One call again: what the two of them are told. */
const pairs: FieldSport<PairsDay, PairCall> = {
  kind: 'field', noun: 'fight', calls: PAIR_CALLS, hurt: PAIRS_DAY.hurt,
  // The same as for one, and a little for the nerve to go back for somebody.
  rating: (rider) => Math.round(onFootRating(rider) * 0.85 + rider.stats.piety * 0.15),
  start: (seed, riders, today) => {
    const side = (two: readonly Entrant[]): PairsDay['left'] => ({ team: two.map((e) => onFoot(e, today)), ...(two[0]!.beside ? { feeling: two[0]!.beside } : {}) });
    return { seed, left: side(riders.slice(0, PAIR)), right: side(riders.slice(PAIR)), drilled: today ? today.terms?.drilled ?? PAIRS_DAY.before : PAIRS_DAY.drilled, fight: null, call: null };
  },
  play: fightDay,
  callsOf: ({ call }) => (call ? [call] : []),
  result: ({ fight }) => {
    if (!fight?.verdict) return null;
    const { men, verdict: { winner, by } } = fight, turns = lessonsIn(fight), aid = aidIn(fight, 'left'), up = (side: Side): number => men.filter((m) => m.side === side && m.health > 0).length;
    const feats = Object.fromEntries(men.filter((m) => m.side === 'left').map((m) => [m.who.id, { turns, mishaps: m.falls + (m.kicked ? 1 : 0), floored: m.floored, tended: men.filter((o) => o.fetchedBy === m.who.id).length, up: m.health > 0 }]));
    return {
      places: men.map((m) => ({ id: m.who.id, place: m.side === winner ? 1 : 2 })).sort((a, b) => a.place - b.place), did: feats, hurt: PAIRS_DAY.hurt, standing: { left: up('left'), right: up('right') }, feats,
      after: { by, ...footAfter(fight), floored: men.filter((m) => m.health <= 0).map((m) => m.who.id), ...(aid ? { aid } : {}) },
    };
  },
};

/** One knight from each house, alone with the same beast. There is one call, which is what yours is told, and then the gate opens. */
const beasts: FieldSport<PenDay, BeastCall> = {
  kind: 'field', noun: 'fight', calls: BEAST_CALLS,
  rating: foot.rating,
  start: (seed, _riders, today) => { if (!today) throw new Error('Nobody knows which beast'); return penDay(seed, today); },
  play: openGate,
  callsOf: ({ call }) => (call ? [call] : []),
  result: ({ places, me }) => {
    if (!places) return null;
    const { turns, hurt } = BEASTS_TUNING.tour, mine = places.find((p) => p.id === me);
    return { places, did: mine ? { [mine.id]: { turns, mishaps: mine.mauled ? 1 : 0 } } : {}, hurt };
  },
};

/** Archers take turns in an order of their own, so this remembers which of them is yours. */
interface MyPopinjay { me: string; game: Popinjay }
const myShots = ({ me, game }: MyPopinjay): Popinjay['shots'] => game.shots.filter((s) => s.archer === me);
const popinjay: FieldSport<MyPopinjay, Stand> = {
  kind: 'field', noun: 'arrow', calls: STANDS,
  rating: ({ stats }) => marksmanship(stats),
  start: (seed, riders) => ({ me: riders[0]!.id, game: skipTo(startPopinjay({ seed, archers: riders.map(asArcher) }), riders[0]!.id) }),
  play: ({ me, game }, stand) => ({ me, game: skipTo(shoot(game, stand), me) }),
  callsOf: (m) => myShots(m).map((s) => s.stand),
  // Nobody was ever hurt by missing a wooden parrot.
  result: (m) => m.game.verdict && { places: m.game.verdict.places, did: { [m.me]: { turns: myShots(m).length, mishaps: 0 } }, hurt: 0 },
};

export const SPORTS = { joust, pies: odd('pies'), dragons: odd('dragons'), poetry: odd('poetry'), hats: odd('hats'), popinjay, melee, castle, chariots, foot, pairs, beasts };
export type SportId = keyof typeof SPORTS;
export const SPORT_IDS = Object.keys(SPORTS) as SportId[];

/** The sport of a row. Jousting unless it says otherwise. */
export const sportOf = (row: { sport?: SportId }): Sport => SPORTS[row.sport ?? 'joust'] as Sport;

/** How good a rider is at this one. */
export const suitability = (row: { sport?: SportId }, rider: Rated): number => sportOf(row).rating(rider);
