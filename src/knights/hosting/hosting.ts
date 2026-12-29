// src/knights/hosting/hosting.ts — a tourney at your own place, once a season: what you choose, who comes,
// and the count afterwards. The riding is an ordinary competition (src/knights/tourney/) on your calendar.
// Pure. src/knights/game/hosting.ts joins it to the house.
import type { Figure, HouseId } from '../../art/knights';
import { branch, chance } from '../people/roll';
import { COMPETITION_NUMBERS, sportOf, SPORTS, TOURNEY_TUNING, type CompetitionId, type Offer, type Prize, type TiltId } from '../tourney';
import { EVENTS, EXTRA_TEXT, FAME, GATE_TEXT, GROUND_TEXT, PURSE_TEXT, type EventId, type ExtraId, type GateId, type PurseId, type StarFrom, type TwistChoice, type YourGround } from './content';
import { EXTRAS, GATES, GROUND_COSTS, HOSTING as H, PURSES } from './tuning';

/** What you choose. */
export interface Plan { event: EventId; /** On the tour: what goes before the joust, in order. */ events?: readonly CompetitionId[]; /** Only a joust can have one. */ twist?: TwistChoice; purse: PurseId; gate: GateId; extra: ExtraId; /** There is a guest wing, so more people can stay for it. */ room?: true;
  /** What the joust is ridden on. Firm if it isn't here. */ ground?: YourGround;
  /** What a proper supper costs you, or bread and cheese if it isn't here. */ supper?: number;
  /** How many there is room for. As many as like, on an invitation from before anybody counted. */ seats?: number; /** There are stables and kitchens. */ kitchens?: true; /** It is the last stage before the Grand Tourney. */ late?: true;
  /** What you have done to help your own. All fair if it isn't here. */ tilts?: readonly TiltId[] }
/** One you have paid for and are waiting to hold. */
export interface Booked extends Plan { offerId: string; season: number; week: number }

export interface Champion extends Figure { name: string; house: HouseId; mine: boolean }
/** One that has been held, with everything it came to. */
export interface Held extends Plan {
  season: number; week: number; title: string;
  crowd: number;
  /** How many there was no room for. */
  away?: number;
  /** Crowns: from the gate, from the stall, and lost to whatever went wrong. */
  gateMoney: number; stall: number; damage: number;
  /** What your own knights won back out of the purse, and all it cost to put on. */
  won: number; cost: number;
  mishap: boolean;
  /** Renown for holding it. What your knights won by riding is not in here. */
  renown: number;
  stars: number;
  /** The tourney's name before and after. */
  fame: readonly [from: number, to: number];
  champion: Champion;
  /** Somebody noticed what you had done to help your own. */
  caught?: true;
  /** The houses who think less of you for a bad one. */
  cooler?: readonly HouseId[];
}
export interface Hosting {
  /** What people think of your tourney, from 0 to 5. */
  fame: number;
  booked: Booked | null;
  /** Oldest first. */
  held: readonly Held[];
  /** The last season you were asked to choose your week, and did, or said that you didn't mind. */
  chose?: number;
}
export const newHosting = (): Hosting => ({ fame: 0, booked: null, held: [] });

export const costOf = ({ purse, extra, supper = 0, ground = 'firm' }: Pick<Plan, 'purse' | 'extra' | 'supper' | 'ground'>): number => PURSES[purse].crowns + EXTRAS[extra].cost + supper + (GROUND_COSTS[ground] ?? 0);

/** The next week it could be held, or null if there is none left this season. */
export function nextDay(week: number): number | null {
  const { weeks, backbone } = TOURNEY_TUNING.season;
  for (let w = week + H.notice; w <= weeks; w++) if (!backbone[w]) return w;
  return null;
}

/** Heads who would like to come, before the weather has its say. */
export function crowdFor({ purse, gate, extra, room, late }: Plan, renown: number, fame: number): number {
  const { base, each, most } = H.crowd, known = base + each * Math.min(renown, most);
  return known * (1 + H.crowd.fame * fame) * PURSES[purse].draw * GATES[gate].come[purse] * EXTRAS[extra].draw * (room ? H.crowd.wing : 1) * (late ? H.crowd.late : 1);
}
/** How many of those get in, and how many go home again. */
export function letIn({ seats = Infinity }: Pick<Plan, 'seats'>, heads: number): { crowd: number; away: number } { const crowd = Math.min(heads, seats); return { crowd, away: heads - crowd }; }
/** How far it has been tilted, all told. */
export const tiltOf = ({ tilts = [] }: Pick<Plan, 'tilts'>): number => tilts.reduce((n, t) => n + (H.tilt.goes[t] ?? 0), 0);
/** The chance that somebody notices. */
export const noticed = (plan: Pick<Plan, 'tilts'>): number => H.tilt.seen[Math.min(tiltOf(plan), H.tilt.seen.length - 1)]!;
/** Whether the herald is coming to watch the next one, because of what happened at the last. */
export const watched = (held: readonly Held[]): boolean => held[held.length - 1]?.caught === true;
export interface Star { from: StarFrom; n: number }
/** Where every star comes from, and what loses one. `away` is the share of the crowd turned away. */
export function starsFrom({ purse, gate, extra, kitchens, supper }: Plan, mishap: boolean, away = 0, caught = false): Star[] {
  const all: Star[] = [{ from: 'purse', n: PURSES[purse].stars }, { from: 'gate', n: GATES[gate].stars }, { from: 'extra', n: mishap ? -1 : EXTRAS[extra].stars },
    { from: 'kitchens', n: kitchens ? H.stars.kitchens : 0 }, { from: 'supper', n: supper === undefined ? 0 : H.stars.supper }, { from: 'away', n: away >= H.stars.awayFrom ? -H.stars.away : 0 }, { from: 'caught', n: caught ? -H.tilt.stars : 0 }];
  return all.filter((s) => s.n !== 0);
}
/** Being caught comes off whatever the day was worth, however good it was. */
export const starsFor = (plan: Plan, mishap: boolean, away = 0, caught = false): number => Math.max(1, Math.min(H.stars.most, starsFrom(plan, mishap, away).reduce((sum, s) => sum + s.n, 0)) - (caught ? H.tilt.stars : 0));
export type Grade = 'good' | 'ordinary' | 'bad';
/** What sort of show it was. Only a stage of the tour, where somebody counted heads, leads to anything. */
export const gradeOf = ({ seats, stars }: { seats?: number; stars: number }): Grade => (seats === undefined ? 'ordinary' : stars >= H.after.good ? 'good' : stars <= H.after.bad ? 'bad' : 'ordinary');
/** The one you held that season, if you did. */
export const showIn = (held: readonly Held[], season: number): Held | undefined => held.find((h) => h.season === season);
/** Whether two bad ones running have cost you your stage this season. It is yours again the year after. */
export const lostStage = (held: readonly Held[], season: number): boolean => [season - 1, season - 2].every((s) => { const h = showIn(held, s); return !!h && gradeOf(h) === 'bad'; });
/** What a bad show does to the gate and to your name. */
const spoiled = (plan: Plan, stars: number): { gate: number; renown: number } => (gradeOf({ ...plan, stars }) === 'bad' ? { gate: 1 - H.after.refund, renown: -H.after.renown } : { gate: 1, renown: 0 });
/** A better show than its name lifts the name a step. A worse one drops it a step. */
export const fameAfter = (fame: number, stars: number): number => fame + Math.sign(stars - fame);

export interface Forecast { cost: number; crowd: number; /** How many there would be no room for. */ away: number; takings: number; renown: number; stars: number; /** Where they come from. */ from: Star[]; /** The chance the extra goes wrong. */ mishap: number }
/** What to expect if nothing goes wrong and one of theirs wins. */
export function forecast(plan: Plan, renown: number, fame: number, talked = 0): Forecast {
  const heads = Math.round(crowdFor(plan, renown, fame)), { crowd, away } = letIn(plan, heads), { spend, renown: extra, mishap } = EXTRAS[plan.extra], stars = starsFor(plan, false, away / heads), bad = spoiled(plan, stars);
  return {
    cost: costOf(plan), crowd, away, takings: Math.round(crowd * GATES[plan.gate].each * bad.gate) + Math.round(crowd * spend), mishap, stars, from: starsFrom(plan, false, away / heads),
    renown: Math.round(crowd / H.headsPerRenown) + extra + Math.round(PURSES[plan.purse].renown * H.generous) + talked + bad.renown,
  };
}

/** Whether a twist would do anything. They only bend jousts. */
export const canTwist = (event: EventId): boolean => sportOf(COMPETITION_NUMBERS[event]) === SPORTS.joust;

/** What each place pays, in the words of the competition it borrows. */
export function prizesFor(event: EventId, purse: PurseId): Prize[] {
  const { shape, prizes } = COMPETITION_NUMBERS[event], { crowns, renown } = PURSES[purse], shares = H.shares[shape === 'knockout' || shape === 'bridge' ? shape : 'other'];
  return prizes.map(({ place, for: what }, i) => ({ place, for: what, crowns: Math.floor(crowns * shares[i]!), renown: Math.round((renown * shares[i]!) / shares[0]!) }));
}

/** The competition to put on the calendar. */
export function offerFor(plan: Plan, house: { seed: number; name: string; season: number }, week: number): Offer {
  const { title, pitch } = EVENTS[plan.event], { twist = 'none' } = plan, id = `s${house.season}-w${week}-hosted-${plan.event}`;
  return {
    id, competition: plan.event, season: house.season, week, seed: branch(house.seed, id).int(0, 0x7fffffff), ...(twist !== 'none' && canTwist(plan.event) ? { twist } : {}),
    hosted: { title: title.replace('{house}', house.name), pitch, level: PURSES[plan.purse].level, prizes: prizesFor(plan.event, plan.purse) },
  };
}

/** What choosing this makes of the joust at your own stage of the tour. */
export const hostedTerms = (plan: Plan, houseName: string): NonNullable<Offer['hosted']> => ({ title: EVENTS[plan.event].title.replace('{house}', houseName), pitch: EVENTS[plan.event].pitch, level: PURSES[plan.purse].level, prizes: prizesFor(plan.event, plan.purse), ...(plan.tilts?.length ? { tilts: plan.tilts } : {}) });

/** The count, once the last rider has gone home. The same day always comes to the same. `won` is what your own knights took out of the purse. */
export function countUp(plan: Booked, offer: Pick<Offer, 'seed' | 'hosted'>, renown: number, fame: number, champion: Champion, won: number, /** Renown from whoever talks about it afterwards. */ talked = 0): Held {
  const { spend, renown: extra, mishap: risk, bad: wrong } = EXTRAS[plan.extra], { weather } = H.crowd, day = branch(offer.seed, 'the day');
  const mishap = chance(branch(offer.seed, 'mishap at the show'), risk), heads = Math.round(crowdFor(plan, renown, fame) * (1 - weather + day.next() * 2 * weather)), { crowd, away } = letIn(plan, heads);
  const gate = Math.round(crowd * GATES[plan.gate].each), caught = chance(branch(offer.seed, 'somebody notices'), noticed(plan)), stars = starsFor(plan, mishap, away / heads, caught), bad = spoiled(plan, stars);
  const { tilts, event, events, purse, gate: price, extra: attraction, season, week, supper, kitchens, seats, ground } = plan;
  return {
    event, ...(events ? { events } : {}), purse, gate: price, extra: attraction, season, week, title: offer.hosted?.title ?? '', ...(ground ? { ground } : {}), ...(tilts?.length ? { tilts } : {}), ...(caught ? { caught } : {}), ...(supper === undefined ? {} : { supper }), ...(kitchens ? { kitchens } : {}), ...(seats === undefined ? {} : { seats }), crowd, ...(away ? { away } : {}), mishap, stars, won, cost: costOf(plan), champion, fame: [fame, fameAfter(fame, stars)],
    gateMoney: Math.round(gate * bad.gate * (1 - (mishap ? wrong.refund ?? 0 : 0))), stall: mishap ? 0 : Math.round(crowd * spend), damage: mishap ? wrong.crowns ?? 0 : 0,
    renown: Math.max(0, Math.round(crowd / H.headsPerRenown) + (mishap ? -(wrong.renown ?? 0) : extra) + (champion.mine ? 0 : Math.round(PURSES[plan.purse].renown * H.generous))) + talked + bad.renown - (caught ? H.tilt.renown : 0),
  };
}

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
/** What is wrong with a saved one, or null. */
export function checkHosting(v: unknown): string | null {
  const isPlan = (p: unknown): boolean => isRecord(p) && String(p.event) in EVENTS && String(p.purse) in PURSE_TEXT && String(p.gate) in GATE_TEXT && String(p.extra) in EXTRA_TEXT && Number.isInteger(p.season) && Number.isInteger(p.week)
    && (p.tilts === undefined || (Array.isArray(p.tilts) && p.tilts.every((t) => typeof t === 'string'))) && (p.ground === undefined || String(p.ground) in GROUND_TEXT) && ['supper', 'seats', 'away'].every((n) => p[n] === undefined || (Number.isInteger(p[n]) && (p[n] as number) >= 0));
  if (!isRecord(v)) return 'not an object';
  if (!Number.isInteger(v.fame) || (v.fame as number) < 0 || (v.fame as number) >= FAME.length) return 'no name for it';
  if (v.chose !== undefined && !Number.isInteger(v.chose)) return 'the week was chosen in no season';
  if (v.booked !== null && !(isPlan(v.booked) && typeof (v.booked as Record<string, unknown>).offerId === 'string')) return 'the one that is booked makes no sense';
  const numbers = ['crowd', 'gateMoney', 'stall', 'damage', 'won', 'cost', 'renown', 'stars'];
  const good = (h: unknown): boolean => isPlan(h) && isRecord(h) && numbers.every((n) => Number.isFinite(h[n])) && Array.isArray(h.fame) && isRecord(h.champion) && isRecord(h.champion.look) && typeof h.champion.name === 'string';
  return Array.isArray(v.held) && v.held.every(good) ? null : 'a past one makes no sense';
}
