// src/knights/tourney/stage.ts — the season's tour: eight stages, each held at one house's place, and the Grand
// Tourney at the end. A stage is up to three ordinary competitions in one week, the joust always last. Every
// house sends one entry to each, and is paid in points.
//
// Who is at a stage comes from the houses themselves and not from a queue of riders, so this has a field of its
// own. What a stage does to your week (the wagon, who has ridden already) is in src/knights/stages/.
import { HOUSE_IDS, type HouseId } from '../../art/knights/palette';
import { anyBuild, asBehind, asDriver, turnout, type Build } from '../chariots';
import { beastFor, type GeraldCard } from '../beasts';
import { HORSE_TUNING } from '../armoury/tuning';
import { anyFoot } from '../pairs/foot';
import { PAIRS_DAY } from '../pairs/tuning';
import { PRACTISED } from '../pairs/words';
import { branch } from '../people/roll';
import type { StyleId } from '../rivals/styles';
import { HOLDING, PRACTISING, SHOOTING, UNPRACTISED, type CompetitionId } from './content';
import { drawFor, turnsUp, wanderer, type Rival, type RivalHouse } from './field';
import { placeOf, type GroundId, type HostPlace } from './ground';
import { LEGS, onTheirLegs, type Legs } from './legs';
import { numbersOf } from './offer';
import { STAGES } from '../stages/tuning';
import { rating, suitability, type SportId } from './sports';
import { TOUR as T, TOURNEY_TUNING } from './tuning';
import { TWIST_IDS } from './twists';
import type { Competition, Entrant, Offer, Standing } from './types';


/** Nobody does a second event on fresh legs. */
export const againToday = (legs: Legs | undefined, today: number | undefined): Legs | undefined => (today && LEGS.indexOf(legs ?? 'fresh') < LEGS.indexOf('tired') ? 'tired' : legs);
const asTheyStand = (r: Rival): Rival => { const legs = againToday(r.legs, r.today); return legs ? { ...r, legs } : r; };

/**
 * Who a rival house sends: whoever would be best on the legs they have. The best jouster is kept back for the
 * joust, unless there is nobody else. Whoever is looking for one of your knights who is in it goes first, however good
 * they are, and so does anybody who has left you and hasn't jousted you since. A house short of hands is lent some, who are no great help.
 */
function sends(offer: Offer, { house, riders }: RivalHouse, places: number, yours: HouseId, from: number, there: readonly Entrant[]): Entrant[] {
  const numbers = numbersOf(offer), able = riders.filter((r) => (r.today ?? 0) < T.most).map(asTheyStand), jousts = (numbers.sport ?? 'joust') === 'joust', dice = branch(offer.seed, `sends ${house}`);
  const best = jousts || able.length <= places + 1 ? null : able.reduce((a, b) => (rating(onTheirLegs(b)) > rating(onTheirLegs(a)) ? b : a));
  const looking = able.find((r) => r.seeks !== undefined && there.some((e) => e.id === r.seeks)) ?? (jousts && there.length ? able.find((r) => r.former?.first) : undefined);
  const chosen = able.filter((r) => r !== best && r !== looking).map((r) => ({ r, good: suitability(numbers, onTheirLegs(r)) + dice.next() * T.whim })).sort((a, b) => b.good - a.good).map(({ r }) => r), going = [...(looking ? [looking] : []), ...chosen].slice(0, places).map((r) => turnsUp(r, numbers.sport));
  while (going.length < places) going.push(wanderer(offer, from + going.length, yours, house, T.lent));
  return going;
}

/** Their best pair for a chariot, whoever holds the reins first. The best jouster stays out of it here as well, and whoever is looking for one of your crew is in it. */
export function crewOf(offer: Offer, { house, style, riders, chariot }: RivalHouse, yours: HouseId, from = 0, there: readonly Entrant[] = []): Entrant[] {
  const able = riders.filter((r) => (r.today ?? 0) < T.most).map(asTheyStand).map((r) => ({ r, e: turnsUp(r, 'chariots') })), dice = branch(offer.seed, `sends ${house}`);
  const best = able.length <= 2 ? null : able.reduce((a, b) => (rating(b.e) > rating(a.e) ? b : a)), looking = able.find(({ r }) => r.seeks !== undefined && there.some((e) => e.id === r.seeks))?.e, free = able.filter((x) => x !== best || x.e === looking).map((x) => ({ e: x.e, drives: asDriver(x.e) + dice.next() * T.reins, stands: asBehind(x.e) + dice.next() * T.reins }));
  const pairs = free.flatMap((a) => free.flatMap((b) => (a === b || (looking && a.e !== looking && b.e !== looking) ? [] : [{ crew: [a.e, b.e], good: a.drives + b.stands }]))).sort((a, b) => b.good - a.good);
  const crew = [...(pairs[0]?.crew ?? free.map((x) => x.e))]; while (crew.length < 2) crew.push(wanderer(offer, from + crew.length, yours, house, T.lent));
  return inChariot(crew, chariot ?? turnout(offer.seed, style));
}
/** The first of the two has the reins, and so the chariot. */
const inChariot = ([driver, behind]: readonly Entrant[], build: Build): Entrant[] => [{ ...driver!, chariot: { build } }, behind!];
/** In the order of the draw. */
function everybody(offer: Offer, ours: readonly Entrant[], theirs: readonly Entrant[][], entered: boolean, teams: boolean): Entrant[] {
  if (teams) return [...ours, ...branch(offer.seed, 'draw').shuffle(theirs).flat()];
  return entered ? drawFor(offer, ours, theirs.flat()) : drawFor(offer, [], [...ours, ...theirs.flat()]);
}
/** Nobody minds about somebody who isn't there. */
const inEarnest = (all: readonly Entrant[]): Entrant[] => all.map((e) => { const { after, ...calm } = e; return after === undefined || all.some((o) => o.id === after) ? e : calm; });
/** Somebody as they are against these: with a grudge, better if whoever it is with is one of them, and worse if not. */
export function facing(e: Entrant, them: readonly Entrant[]): Entrant {
  if (!e.after) return e;
  const by = them.some((o) => o.id === e.after) ? T.spite : -T.spite;
  return { ...e, stats: Object.fromEntries(Object.entries(e.stats).map(([s, n]) => [s, Math.max(1, Math.min(99, n + by))])) as unknown as Entrant['stats'] };
}

/** Two of a house can't both have the same axe. */
const oneEach = ([a, b]: readonly Entrant[], { riders }: RivalHouse): Entrant[] => { const has = a!.foot?.weapon.id, other = riders.find((r) => r.id === b!.id)?.footToo; return [a!, has && other && b!.foot?.weapon.id === has ? { ...b!, foot: other } : b!]; };
/** What the other houses are better at than on any other day, or worse. It goes on as they enter, so a day already begun stays as it was. */
const BETTER_AT: Readonly<Partial<Record<SportId, number>>> = { castle: T.holds, foot: T.practised, hats: T.shoots, ...Object.fromEntries(Object.entries(T.worse).map(([s, n]) => [s, -n])) };
/** What the page says about it before you choose who goes, or null where there is nothing to say. */
export function dayNote(offer: Offer): string | null {
  const { sport = 'joust' } = numbersOf(offer), by = sport === 'pairs' ? PAIRS_DAY.drilled : BETTER_AT[sport];
  if (!offer.stage || !by) return null;
  return by < 0 ? UNPRACTISED(-by) : sport === 'castle' ? HOLDING(by) : sport === 'pairs' ? PRACTISED(by) : sport === 'hats' ? SHOOTING(by) : PRACTISING(by);
}
/** What else a day is held to from the moment it is entered: how much pairs have practised, and how dangerous a wreck is for the horses. */
export function termsFor(offer: Offer): Pick<Competition, 'terms'> {
  const { sport } = numbersOf(offer);
  return sport === 'pairs' ? { terms: { drilled: PAIRS_DAY.drilled } } : sport === 'chariots' ? { terms: { wreck: HORSE_TUNING.wreck } } : {};
}
const betterBy = (points: number) => (e: Entrant): Entrant => ({ ...e, stats: Object.fromEntries(Object.entries(e.stats).map(([s, n]) => [s, Math.max(1, Math.min(99, n + points))])) as unknown as Entrant['stats'] });
/** Whether a house has the kit for this with it. One that nobody has asked has everything. */
const equipped = (offer: Offer, { brought }: RivalHouse): boolean => { const kit = STAGES.needs[numbersOf(offer).sport ?? 'joust']; return !brought || !kit || brought.includes(kit); };

/** Everybody at one event of a stage, in the order of the draw. Some locals make up the numbers for you if you stay out, and for any house without the kit, in colours nobody else has. */
export function stageDraw(offer: Offer, yours: readonly Entrant[], rivals: readonly RivalHouse[], house: HouseId): Entrant[] {
  const { riders, teams, races, sport } = numbersOf(offer), each = teams || races ? riders / (rivals.length + 1) : 1;
  const ours = [...yours], spare = HOUSE_IDS.filter((h) => h !== house && !rivals.some((r) => r.house === h)), colours = yours.length ? house : spare[0]!;
  while (ours.length < each) ours.push(wanderer(offer, ours.length, house, colours, yours.length ? T.lent : T.local));
  const locals = (crew: Entrant[]): Entrant[] => (races ? inChariot(crew, anyBuild(branch(offer.seed, `local chariot${crew === ours ? '' : ` ${crew[0]!.id}`}`))) : crew);
  if (races && !ours[0]!.chariot) ours.splice(0, 2, ...locals(ours));
  const absent = rivals.filter((h) => !equipped(offer, h));
  const theirs = rivals.map((h, i) => {
    const at = absent.indexOf(h), from = (i + 1) * each;
    if (at >= 0) return locals(Array.from({ length: each }, (_, n) => wanderer(offer, from + n, house, spare[at + 1]!, T.local)));
    const sent = races ? crewOf(offer, h, house, from, yours) : sends(offer, h, each, house, from, yours), better = BETTER_AT[sport ?? 'joust'];
    return sport === 'pairs' ? oneEach(sent, h) : better ? sent.map(betterBy(better)) : sent;
  });
  const all = inEarnest(everybody(offer, ours, theirs, yours.length > 0, teams === true || races === true));
  // Locals and anybody lent bring whatever was behind the door.
  return sport === 'foot' || sport === 'pairs' || sport === 'beasts' ? all.map((e) => (e.foot ? e : { ...e, foot: anyFoot(branch(offer.seed, `foot ${e.id}`)) })) : all;
}

/** The morning cup: whoever is youngest at each house that has somebody young enough, as many as there is room for, and locals. */
export function cupDraw(offer: Offer, yours: readonly Entrant[], rivals: readonly RivalHouse[], house: HouseId): Entrant[] {
  const { riders } = numbersOf(offer), sent = rivals.flatMap((h) => h.riders.filter((r) => r.age < T.cup.under && !r.today && r.legs !== 'spent').sort((a, b) => a.age - b.age || (a.id < b.id ? -1 : 1)).slice(0, 1));
  const theirs = branch(offer.seed, 'cup').shuffle(sent).slice(0, riders - yours.length).map((r) => turnsUp(r, numbersOf(offer).sport));
  while (theirs.length < riders - yours.length) theirs.push(wanderer(offer, theirs.length, house));
  return drawFor(offer, yours, theirs);
}

/** Three wins take it, and one defeat ends it. */
export const isKnockout = (o: Offer): boolean => { const { shape, teams } = numbersOf(o); return shape === 'knockout' || teams === true; };
/** What finishing here is worth to a house. */
export function pointsAt(offer: Offer, place: number): number {
  if (!offer.stage) return 0;
  return ((isKnockout(offer) ? T.knockout : T.ranked)[place - 1] ?? 0) * (offer.stage.host ? 1 : T.double);
}
export type HousePoints = Readonly<Partial<Record<HouseId, number>>>;
/** What each house took from a finished event, the locals included. */
export function housePoints(c: Pick<Competition, 'offer' | 'entrants'>, places: readonly Standing[]): HousePoints {
  return Object.fromEntries(c.entrants.map((e) => [e.house, pointsAt(c.offer, places.find((p) => p.id === e.id)!.place)]));
}

// ── The calendar ───────────────────────────────────────────────────────────

/** What each house holds at its own place besides the joust. `last` copies whatever you held last time, and `odd` is one of the odd contests. */
type Pick_ = CompetitionId | 'odd' | 'secret';
const ODD: readonly CompetitionId[] = ['pies', 'dragons', 'poetry', 'hats'];
const LIKES: Readonly<Record<StyleId, readonly Pick_[] | 'last'>> = {
  soup: ['popinjay', 'pairs'], hedge: 'last', cows: ['castle', 'foot'], noon: ['popinjay', 'foot'], bills: ['chariots', 'beasts'], moon: ['odd', 'secret'], blunt: ['chariots', 'beasts'],
};
/** Nobody's first season has chariots, pairs or beasts in it, so these three hold something else until the next one. */
const LIKES_FIRST: Readonly<Partial<Record<StyleId, readonly Pick_[]>>> = { soup: ['popinjay', 'melee'], bills: ['popinjay', 'castle'], blunt: ['melee', 'castle'] };
/** What you hold if you never choose, and what a copycat copies before there is anything to copy. */
export const USUAL: readonly CompetitionId[] = ['popinjay', 'melee'];
/** What can be held besides the joust. */
export const HOST_EVENTS: readonly CompetitionId[] = ['popinjay', 'melee', 'castle', ...ODD, 'chariots', 'foot', 'beasts', 'pairs'];

export interface Tour {
  yours: HouseId;
  rivals: readonly { house: HouseId; style: StyleId }[];
  /** What you held last season, if you did. */
  copied?: readonly CompetitionId[];
  /** What it was held on. */
  copiedGround?: GroundId;
  /** The week you chose for yours. Otherwise it is drawn. */
  week?: number;
  /** Whoever has your stage this season, if you have lost it. */
  stead?: HouseId;
  /** One booking at Lady Blunt's own stage. Never on a second date she hosts in your stead. */
  gerald?: GeraldCard;
}

/** What they have caught for this stage. */
const caughtFor = (seed: number, id: string): NonNullable<Offer['beast']> => { const { kind, mood } = beastFor(branch(seed, `${id} beast`).int(0, 0x7fffffff), 0); return { kind, mood }; };
/** One stage as offers, in the order they are held. `place` is what the host's own place is like: firm, and nothing odd, unless it says. */
export function stageOffers(seed: number, season: number, week: number, host: HouseId | null, events: readonly CompetitionId[], secret = -1, { ground, quirk }: HostPlace = {}): Offer[] {
  const id = `s${season}-w${week}`;
  return events.map((competition, i) => ({
    id: `${id}-${competition}`, competition, season, week, seed: branch(seed, `${id} ${competition}`).int(0, 0x7fffffff),
    stage: { id, host, no: i + 1, of: events.length, ...(i === secret ? { secret: true as const } : {}), ...(quirk ? { quirk } : {}) }, ...(ground && ground !== 'firm' ? { ground } : {}),
    ...(competition === 'beasts' ? { beast: caughtFor(seed, id) } : {}),
  }));
}

/** The weeks your own stage could be. */
export const yourWeeks: readonly number[] = T.weeks.slice(T.yoursAfter);
/** A whole season, all known on its first day but Lord Oddwick's secret. The hosts come in a new order every year. */
export function tourCalendar(seed: number, season: number, { yours, rivals, copied = USUAL, copiedGround, week: chosen, stead, gerald }: Tour): Offer[] {
  const dice = branch(seed, `tour ${season}`), styleOf = new Map(rivals.map((r) => [r.house, r.style]));
  const liked = (host: HouseId): { events: CompetitionId[]; secret: number } => {
    const style = styleOf.get(host), own = branch(seed, `events ${season} ${host}`), like = style ? (season === 1 && LIKES_FIRST[style]) || LIKES[style] : USUAL, picks = like === 'last' ? copied : like, deck = own.shuffle(ODD);
    return { events: picks.map((p) => (p === 'odd' || p === 'secret' ? deck.pop()! : p)), secret: picks.indexOf('secret') };
  };
  const place = (host: HouseId): HostPlace => { const style = styleOf.get(host); return style ? placeOf(style, { seed, season, host }, copiedGround) : {}; };
  if (season === 1) {
    const { weeks, grand, opening } = T.first, order = dice.shuffle(rivals.map((r) => r.house)), used = new Set<HouseId>(), out: Offer[] = [];
    for (const [w, competition] of Object.entries(opening)) out.push({ id: `s1-w${w}-${competition}`, competition, season, week: Number(w), seed: dice.int(0, 0x7fffffff) });
    for (const [w, events] of Object.entries(weeks)) {
      // Whoever is asked first that would hold it anyway. Nobody's first stage is a surprise.
      const plain = order.filter((h) => !used.has(h) && styleOf.get(h) !== 'moon'), host = plain.find((h) => (events ?? []).every((e) => liked(h).events.includes(e))) ?? plain[0]!;
      used.add(host); out.push(...stageOffers(seed, 1, Number(w), host, [...(events ?? liked(host).events), 'lists'], -1, place(host)));
    }
    return [...out, ...stageOffers(seed, 1, grand, null, T.grandEvents)];
  }
  const hosts = dice.shuffle(rivals.map((r) => r.house)), drawn = dice.int(T.yoursAfter, hosts.length), at = chosen !== undefined && yourWeeks.includes(chosen) ? T.weeks.indexOf(chosen) : drawn;
  const order = [...hosts.slice(0, at), stead ?? yours, ...hosts.slice(at)];
  const stages = T.weeks.flatMap((week, i) => {
    const host = order[i]!, { events, secret } = liked(host), offers = stageOffers(seed, season, week, host, [...events, 'lists'], secret, place(host));
    if (gerald && i !== at && styleOf.get(host) === 'blunt') {
      const pen = offers.find((o) => o.competition === 'beasts');
      if (pen) pen.beast = { kind: 'bear', mood: 'scarred', gerald };
    }
    return offers;
  });
  return withTwists([...stages, ...stageOffers(seed, season, T.grand, null, T.grandEvents)], seed, season);
}
/** Some jousts have a twist of the day. None comes twice until all have been. */
function withTwists(offers: readonly Offer[], seed: number, season: number): Offer[] {
  const dice = branch(seed, `twists ${season}`), jousts = offers.filter((o) => o.competition === 'lists' || o.competition === 'grand'), deck = dice.shuffle(TWIST_IDS);
  const dealt = new Map(dice.shuffle(jousts).slice(0, Math.round(jousts.length * TOURNEY_TUNING.twists.share)).map((o, i) => [o.id, deck[i % deck.length]!]));
  return offers.map((o) => { const twist = dealt.get(o.id); return twist ? { ...o, twist } : o; });
}

/** One stage of the season's calendar. */
export interface Stop { id: string; week: number; host: HouseId | null; events: readonly Offer[] }
/** The stages on a calendar, in order. None, in a season from before there were any. */
export function stopsOn(calendar: readonly Offer[]): Stop[] {
  const stops = new Map<string, Stop & { events: Offer[] }>();
  for (const o of calendar) if (o.stage) { const { id, host } = o.stage, s = stops.get(id); if (s) s.events.push(o); else stops.set(id, { id, week: o.week, host, events: [o] }); }
  return [...stops.values()].map((s) => ({ ...s, events: [...s.events].sort((a, b) => a.stage!.no - b.stage!.no) })).sort((a, b) => a.week - b.week);
}
