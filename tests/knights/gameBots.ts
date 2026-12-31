// The whole house game played by itself for many seasons, everything joined, by houses that play in
// different ways. Used to see whether the money, the renown and the winning still make sense once every
// system adds up. For the tables, run (about a second for each house, and GAME_PLANS=family,plain picks some):
//   GAME_SURVEY=32 GAME_SEASONS=10 npx vite-node tests/knights/gameBots.ts
// For the odds of fetching somebody left down the hole, on paper and then by real houses in every week they could (about 20 seconds a house):
//   GAME_FETCHES=8 npx vite-node tests/knights/gameBots.ts
// A long one can be split and run at once: GAME_FROM=16 starts at the seventeenth house.
// The figures Release 1 is judged on have a command of their own, in releaseBots.ts.
import type { DuesId } from '../../src/knights/estate';
import { VILLAGE_H, VILLAGE_W } from '../../src/art/knights/village/layout';
import type { BuildingId } from '../../src/art/knights/village/catalogue';
import * as G from '../../src/knights/game';
import { leftThere } from '../../src/knights/game/below';
import { takeOn } from '../../src/knights/game/hiring';
import type { Game } from '../../src/knights/game';
import { lengthsFor, type Length } from '../../src/knights/contracts';
import { captainOf } from '../../src/knights/captain';
import { isRestless } from '../../src/knights/loyalty';
import { answerName, atHome, buildAt, knightIn, nameOffers, overallOf, timeOfYear, turnOf, villageOf, wageBill, weeksIn, whereabouts, type HouseKnight, type HouseState } from '../../src/knights/house';
import { promiseIn, type PromiseId } from '../../src/knights/promises';
import { plotsOf } from '../../src/knights/land';
import { bestFirst, chanceFor, questDef } from '../../src/knights/quests';
import { currentJoust, groundOf, numbersOf, rating, suitability, TOUR, COMPETITION_NUMBERS, TILT_IDS, type CargoId, type Competition, type Legs, type Offer, type CompetitionId } from '../../src/knights/tourney';
import { counterTo, tellOf, type Call } from '../../src/match/joust';
import { suggestSpot, TRADES } from '../../src/knights/village';
import { learns, reachOf, type Recruit } from '../../src/knights/people';
import type { LodgerId } from '../../src/knights/lodgers';
import type { RoomId } from '../../src/knights/keep';
import { SPREAD_IDS, SPREADS } from '../../src/knights/feast';
import { EXTRAS, forecast, GATES, gradeOf, HOSTING, PURSES, watched, type ExtraId, type GateId, type Plan as Show, type PurseId } from '../../src/knights/hosting';
import { spaceFor, STAGES } from '../../src/knights/stages';
import { makeRng } from '../../src/utils/rng';
import { DELVE_TUNING, FOES, hardFor, leave, levelOf, TELLS, type Thing, type Trip } from '../../src/knights/delve';
import { armed, bestTwo, dressed, harnessed, kindsWorn, shop } from './armouryBots';
import { FAMILY_WORDS, isFamilyId } from '../../src/knights/families';
import type { SiteId } from '../../src/knights/grounds';
import { careful } from './feastBots';
import { WORTH_IT } from './liegeBots';
import { evening, type CampPlan } from './campBots';
import { answerDeal, askAround, type FairPlan } from './fairBots';
import { backup, inTheField, onward, type OnwardPlan } from './onwardBots';
import { getThere } from './roadBots';
import { guard } from './troubleBots';
import { bagFor, BLIND, fetches, gettingUp, playOut, THINKS } from './delvePlay';

/** Who a house looks for at the gate, and which of them it takes first. */
interface Hiring { wants(r: Recruit): boolean; worth(r: Pick<Recruit, 'overall' | 'potential' | 'age'>): number; /** Send the worst away for somebody clearly better, once the house is full. */ swaps: boolean; /** Send the worst away while there are more than they want. Quests bring home knights nobody asked for. */ trims: boolean }
const HIRING = {
  /** Anybody, by how good they are and how good they could be, less a little for every year they have already faded. */
  anyone: { wants: () => true, worth: (r) => (r.overall + r.potential) / 2 - Math.max(0, r.age - 38), swaps: true, trims: false },
  /** The same, without a thought for their age. */
  whoever: { wants: () => true, worth: (r) => (r.overall + r.potential) / 2, swaps: true, trims: false },
  /** Beginners, for how good they could be. They stay for good. */
  young: { wants: (r) => r.tier === 'prospect', worth: (r) => r.potential, swaps: false, trims: false },
  /** Only the best there are, for how good they are today. */
  stars: { wants: (r) => r.tier === 'star', worth: (r) => r.overall, swaps: true, trims: true },
  /** Grown knights with some years left in them. They stay for good. */
  veterans: { wants: (r) => r.age >= 28 && r.age <= 40, worth: (r) => r.overall, swaps: false, trims: true },
} as const satisfies Readonly<Record<string, Hiring>>;
type Taste = keyof typeof HIRING;

export interface Plan {
  /** Whether anybody young goes in for the morning cup. Left out, they do. */
  cup?: false;
  /** Weeks of wages always kept back before anything is bought. */
  keep: number;
  /** The most knights they want. */
  most: number;
  /** Who they take on. */
  hires: Taste;
  /** Enter a competition if the best knight for it is no further than this below the company. */
  dare: number;
  quests: boolean;
  builds: boolean;
  /** Rooms for the keep, in the order they are bought. */
  rooms: readonly RoomId[];
  /** Which lodgers are let in: all, none, or these. */
  lodgers: 'all' | 'none' | readonly LodgerId[];
  /** What the liege is told. */
  liege: 'obey' | 'ignore' | 'choosy';
  /** A tourney of their own each season: the best they can afford, or a cheap one that pays for itself. */
  hosts: 'best' | 'cheap' | 'anyhow' | 'never';
  /** Helping their own at it: not at all, as far as is good manners, or as far as it goes. */
  tilts: 'none' | 'manners' | 'all';
  /** A feast each season: the best food they can afford, and guests seated with care. */
  feasts: boolean;
  /** What people at the morning court are told: whatever is worth most, or nothing at all. */
  court: 'answers' | 'ignores';
  /** Children who ask to be pages are taken in and given to the best knight free to teach them, and a bed is kept for each. Otherwise they are sent home. */
  pages: boolean;
  /** Sign knights again when their contracts run out, if they are worth it. Otherwise nobody ever asks them. */
  signs: boolean;
  /** Promises: made when they can be kept, and then kept; made to anybody who asks and forgotten; or never made. */
  word: 'keeps' | 'forgets' | 'never';
  /** Make the calls by answering the rival's tell. Otherwise the knights ride for themselves. */
  calls: boolean;
  /** Buy horses and gear, have them mended and made better, and dress riders for whoever is coming. Otherwise they never open the Armoury. `bold` rides a Tired horse sooner than borrow one. */
  armoury: 'shops' | 'bold' | 'never';
  /** Look after their knights: choose a captain, rest anybody Spent, from quests too, and let a name stick when it is what somebody wants most. */
  kind: boolean;
  /** What families pay, asked for as soon as it can be. `minded` takes heavy dues until a family is Grumbling, then goes back to fair. */
  dues: DuesId | 'minded';
  /** Buys the grain a winter is short of before the price goes up, holds a harvest supper when there is plenty, and talks round a family who mean to leave. */
  feeds: boolean;
  /** The families: `welcomes` them and hears them out; `neglects` them, which takes in and houses everybody and then never answers another thing they ask; or `ignores` them, which never answers one, so only Hobb lives there. */
  land: 'welcomes' | 'neglects' | 'ignores';
  /** The evening before a stage: does whatever is worth most, or is always in bed early. Without it they never look at the camp. */
  camp?: CampPlan | undefined;
  /** Bids at court, and asking about other houses' riders: what is worth it, every one there is, or never. */
  fairs: FairPlan;
  /** Once a stage is over: goes straight on to the next when it is worth it, always, or never. */
  onward?: OnwardPlan | undefined;
  /** Other houses' land: never claimed, claimed while nobody is wary, or claimed whenever there is a reason and a chance. Everybody defends their own. */
  claims: 'never' | 'calm' | 'all';
  /**
   * Down the hole once a season, with four or more at home and none of the best three tired: reading the clues, not bothering to, or never. None of those
   * ever leaves anybody. `leaves` reads them, leaves whoever it may, and goes back as often as it can the week it can. `abandons` leaves them and never goes back.
   */
  delves: 'reads' | 'blind' | 'never' | 'leaves' | 'abandons' | 'trades';
}
const SENSIBLE: Plan = { keep: 4, most: 12, hires: 'anyone', dare: 8, quests: true, builds: true, rooms: ['maps', 'guests', 'hall', 'library'], lodgers: 'all', liege: 'choosy', hosts: 'best', tilts: 'manners', feasts: true, court: 'answers', pages: true, signs: true, word: 'keeps', calls: true, armoury: 'shops', kind: true, dues: 'fair', feeds: true, land: 'welcomes', camp: 'reads', fairs: 'reads', onward: 'reads', claims: 'calm', delves: 'reads' };
export const PLANS = {
  sensible: SENSIBLE,
  /** Like sensible, but takes each treasure offered. Crown gets a hook, rings an iron hand, cat a ladle. */
  trades: { ...SENSIBLE, delves: 'trades' },
  /** The same, but the knights choose their own calls. */
  handsOff: { ...SENSIBLE, calls: false },
  /** The same, but promises anybody anything and never thinks of it again. */
  liar: { ...SENSIBLE, word: 'forgets' },
  /** The same, but never promises anything. */
  silent: { ...SENSIBLE, word: 'never' },
  /** The same, but never opens the Armoury: the old set and the first two horses, for ever. */
  unarmed: { ...SENSIBLE, armoury: 'never' },
  /** The same, but sends horses out Tired. */
  bold: { ...SENSIBLE, armoury: 'bold' },
  /** The same, on light dues, on heavy ones, and on heavy ones for as long as nobody minds. */
  light: { ...SENSIBLE, dues: 'light' }, heavy: { ...SENSIBLE, dues: 'heavy' }, minded: { ...SENSIBLE, dues: 'minded' },
  /** The same, with every family taken in and then forgotten, and with none. */
  neglects: { ...SENSIBLE, land: 'neglects', feeds: false },
  /** Heavy dues, and never a word to anybody. If this house has no uprising, nobody will. */
  cruel: { ...SENSIBLE, dues: 'heavy', land: 'neglects', feeds: false },
  ignores: { ...SENSIBLE, claims: 'never', land: 'ignores', feeds: false },
  /** The same, and in bed by nine at every stage. */
  asleep: { ...SENSIBLE, camp: 'early' },
  /** Goes straight on every time it can, or home every time. */
  nomad: { ...SENSIBLE, onward: 'always' }, homely: { ...SENSIBLE, onward: 'never' },
  /** Buys and sells whenever there is a deal to be had. */
  trader: { ...SENSIBLE, camp: 'trades', fairs: 'trades' },
  /** Never sells anybody at court, and never asks about anybody. */
  settled: { ...SENSIBLE, fairs: 'never' },
  /** Does something underhand at every stage. */
  low: { ...SENSIBLE, camp: 'low' },
  /** Goes after somebody else's rider every time one would listen. */
  tempter: { ...SENSIBLE, camp: 'tempts', fairs: 'tempts' },
  /** The same, but never claims anybody's land, or claims all of it that can be had. */
  content: { ...SENSIBLE, claims: 'never' }, grabs: { ...SENSIBLE, claims: 'all' },
  /** Never hires. */
  family: { ...SENSIBLE, most: 4, pages: false },
  /** Half a house: six good ones. */
  six: { ...SENSIBLE, most: 6, pages: false },
  /** Only rides. */
  rider: { ...SENSIBLE, quests: false },
  /** Hardly rides: quests and the village. */
  quester: { ...SENSIBLE, dare: -4 },
  /** Keeps nothing back. */
  spender: { ...SENSIBLE, keep: 0.5, dare: 16 },
  /** Holds a small tourney every season, for the money. */
  penny: { ...SENSIBLE, hosts: 'cheap' }, anyhow: { ...SENSIBLE, hosts: 'anyhow' },
  /** The same, with their own stage all fair, or tilted as far as it goes whenever nobody is watching. */
  fair: { ...SENSIBLE, tilts: 'none' }, crooked: { ...SENSIBLE, tilts: 'all' },
  /** The same, but never goes down the hole, or goes and pays no heed to what is written on the doors. */
  upstairs: { ...SENSIBLE, delves: 'never' }, careless: { ...SENSIBLE, delves: 'blind' },
  /** The same, but whoever can be left down there is, and then fetched, or isn't. */
  leaves: { ...SENSIBLE, delves: 'leaves' }, abandons: { ...SENSIBLE, delves: 'abandons' },
  /** Never has anybody round. */
  away: { ...SENSIBLE, hosts: 'never' },
  private: { ...SENSIBLE, hosts: 'never', feasts: false },
  /** The three ways to run a house that Release 1 has to keep about level. Raises its own: beginners, kept for good. */
  raise: { ...SENSIBLE, fairs: 'never', camp: 'keeps', hires: 'young', rooms: ['library', 'pages', 'maps', 'guests', 'hall'] },
  /** Buys stars, and sends the weakest away to make room. */
  stars: { ...SENSIBLE, most: 8, hires: 'stars', pages: false },
  /** Keeps six veterans. */
  veterans: { ...SENSIBLE, most: 6, hires: 'veterans', pages: false },
  /** Plays the first screens and never opens the others. */
  plain: { ...SENSIBLE, hires: 'whoever', quests: false, rooms: [], lodgers: 'none', liege: 'ignore', hosts: 'never', tilts: 'none', feasts: false, court: 'ignores', pages: false, signs: false, word: 'never', armoury: 'never', kind: false, dues: 'fair', feeds: false, land: 'ignores', claims: 'never', cup: false, fairs: 'never', camp: undefined, onward: undefined, delves: 'never' },
} as const satisfies Readonly<Record<string, Plan>>;

/** Promised a place in the Grand Tourney this week, by a house that means it. */
const promisedGrand = (game: Game, plan: Plan, id: string): boolean => plan.word === 'keeps' && knightIn(game.house, id)?.promise?.id === 'grand' && knightIn(game.house, id)!.promise!.until === turnOf(game.house);
type Done = { ok: true; game: Game } | { ok: false };
/** Do it if it can be done. */
const did = (game: Game, done: Done): Game => (done.ok ? done.game : game);

/** The last week of cheap grain. */
const CHEAP = 8;
const NEXT: readonly BuildingId[] = ['sparringRing', 'market', 'mill', 'armoury', 'smithy', 'tiltyard', 'stables', 'archeryButts', 'fletcher', 'tavern', 'messHall', 'chapel', 'infirmary', 'statue', 'banner', 'garden'];
const spare = (h: HouseState, keep: number, more = 0): number => h.crowns - keep * (wageBill(h) + more);
const potential = (k: Pick<HouseKnight, 'stats' | 'ceilings' | 'order' | 'age'>): number => overallOf({ ...k, stats: reachOf(k) });

/** Somebody looking on, for a survey of its own. */
export interface Watch { /** Each Monday, first thing. What it gives back is the game that is played. */ week(g: Game): Game; /** Once each competition is over. */ after(c: Competition): void }
/** What each rider last wore to a joust, and how often that changed. */
interface Sets { last: Record<string, string>; changed: number; of: number }

export interface Rode { /** Which one it was. Everybody you send to the same one shares it. */ event: string; /** Whether it was a joust. */ joust: boolean; competition: string; season: number; place: number; crowns: number; renown: number; fee: number; by: string; order: string; traits: readonly string[]; rating: number; level: number; won: number; ridden: number; /** On what sort of legs they set out. */ legs: Legs }
/** Somebody who has left. `lost` is a house that didn't choose it. `retired` is somebody who was too old, which counts as neither. */
export interface Gone { id: string; season: number; lost: boolean; retired?: true }
/** A joust one of yours rode against somebody who used to be. */
export interface Met { id: string; season: number }
/** The other rider in each joust between one of yours and somebody who has left. */
export const formerIn = ({ mine, bouts }: Pick<Competition, 'mine' | 'bouts'>, gone: readonly Gone[]): string[] => bouts.flatMap(({ left, right }) => [[left, right], [right, left]] as const)
  .filter(([yours, theirs]) => mine.includes(yours) && !mine.includes(theirs) && gone.some((g) => g.id === theirs)).map(([, theirs]) => theirs);

/** Below this chance of winning, land isn't worth asking for. */
const WORTH_ASKING = 0.35;
/** A joust for land this week, and whoever has the best chance in it. */
function landJousts(game: Game, plan: Plan): { offer: Offer; id: string }[] {
  const ours = G.defence(game), asks = plan.claims === 'all' || (plan.claims === 'calm' && !G.waryNow(game));
  const all = ours ? [ours] : asks && spare(game.house, 2) > 50 ? G.claimOffers(game) : [];
  const best = all.filter((o) => G.canEnter(game, o)).flatMap((offer) => atHome(game.house).filter((k) => G.whyNot(game, offer, k.id) === null).sort((a, b) => rating(b) - rating(a)).slice(0, 2).map((k) => ({ offer, id: k.id, win: G.chances(game, offer, [k.id], 40)?.win ?? 0 }))).sort((a, b) => b.win - a.win)[0];
  return best && (ours || best.win >= WORTH_ASKING) ? [best] : [];
}

function ride(game: Game, plan: Plan, rode: Rode[], gone: readonly Gone[], met: Met[], sets: Sets, watch?: Watch): Game {
  const saved = (o: Offer, id: string): boolean => o.competition !== 'grand' && promisedGrand(game, plan, id);
  // Dearest first, counting a point of renown as six crowns, as the quest and contest bots do.
  const top = (o: Offer): number => { const p = numbersOf(o).prizes[0]!; return p.crowns + 6 * p.renown; };
  for (const { offer, id } of landJousts(game, plan)) game = one(game, offer, [id]);
  if (G.stageNow(game)) return tour(game, plan, (g, o, ids) => one(g, o, ids));
  for (const offer of [...G.onThisWeek(game)].sort((a, b) => top(b) - top(a))) game = one(game, offer);
  return game;

  /** Enter one event, with whoever is best for it, or with these. */
  function one(game: Game, offer: Offer, chosen?: readonly string[]): Game {
    if (!G.canEnter(game, offer)) return game;
    const n = numbersOf(offer), [fewest, most] = G.seatsFor(game, offer);
    const able = chosen ? chosen.map((id) => knightIn(game.house, id)!) : atHome(game.house).filter((k) => G.whyNot(game, offer, k.id) === null && !saved(offer, k.id) && (promisedGrand(game, plan, k.id) || (G.ratedFor(game, offer, k) >= n.level - plan.dare && !(plan.kind && G.legsIn(game, k.id) === 'spent'))))
      .sort((a, b) => Number(promisedGrand(game, plan, b.id)) - Number(promisedGrand(game, plan, a.id)) || G.ratedFor(game, offer, b) - G.ratedFor(game, offer, a)).slice(0, most);
    let ids = able.map((k) => k.id);
    while (ids.length > fewest && G.whyNotEnter(game, offer, ids)) ids = ids.slice(0, -1);
    if (ids.length < fewest) return game;
    const before = game.house, setOut = Object.fromEntries(ids.map((id) => [id, G.legsIn(game, id)])), joust = G.wantsGear(offer), asked = joust && plan.armoury !== 'never' && G.armouryOpen(game) ? dressed(game, ids, G.othersAt(game, offer, ids).map((r) => r.id), plan.armoury === 'bold', groundOf(offer)) : G.isOnFoot(offer) && plan.armoury !== 'never' && G.armouryOpen(game) ? armed(game, offer, ids) : {}, wears = joust ? kindsWorn(game, ids, asked) : {}, racing = n.races ? harnessed(game, offer, ids) ?? undefined : undefined, went = G.enterCompetition(game, offer.id, ids, asked, racing);
    if (!went.ok) return game;
    for (const [id, now] of Object.entries(wears)) { const was = sets.last[id]; sets.last[id] = now; if (was !== undefined) { sets.of++; if (was !== now) sets.changed++; } }
    const fee = before.crowns - went.game.house.crowns;
    game = went.game;
    for (let i = 0; !G.isOver(game.competitions.running!); i++) {
      if (i > 400) throw new Error(`${offer.competition} never ends`);
      if (G.sportFor(offer.competition) !== 'joust') { game = G.leaveThemToIt(game); continue; }
      const next = G.nextJoust(game.competitions.running!), joust = next?.yours && plan.calls ? currentJoust(game.competitions.running!) : null;
      if (joust) {
        const tell = tellOf(joust, 'right');
        // Good players answer the tell three times in four. Nobody is perfect.
        game = G.rideCall(game, tell && (offer.seed + i) % 4 ? counterTo(tell.suggests) : (['high', 'brace', 'spur'] as Call[])[(offer.seed + i) % 3]!).game;
      } else game = G.leaveThemToIt(game);
    }
    met.push(...formerIn(game.competitions.running!, gone).map((id) => ({ id, season: before.season })));
    watch?.after(game.competitions.running!);
    const { game: over, result } = G.finish(game);
    game = over;
    // Four beginners before breakfast say nothing about how good a house is.
    if (offer.cup) return game;
    for (const f of result.finishes) {
      const k = able.find((o) => o.id === f.knightId)!, r = result.record[k.id];
      rode.push({ event: `${turnOf(before)}-${offer.id}`, joust, competition: offer.competition, season: before.season, place: f.place, crowns: result.crowns / result.finishes.length, renown: result.renown / result.finishes.length, fee: fee / ids.length, by: k.id, order: k.order, traits: k.traits, rating: suitability(n, k), level: n.level, won: r?.won ?? 0, ridden: r?.ridden ?? 0, legs: setOut[k.id]! });
    }
    return game;
  }
}

/** A stage of the tour: what goes on the wagon, and who does what. */
function tour(game: Game, plan: Plan, enter: (g: Game, o: Offer, ids: readonly string[]) => Game): Game {
  const stop = G.stageNow(game)!, home = stop.host === game.house.colours, fit = atHome(game.house).filter((k) => !plan.kind || G.legsIn(game, k.id) !== 'spent');
  const needs = new Set<CargoId>(['joust']), known = stop.events.filter((o) => !o.stage!.secret);
  for (const o of known) { const kit = numbersOf(o).races && G.whyNoChariot(game) ? null : G.kitFor(o); if (kit) needs.add(kit); }
  const cargo = [...needs];
  // With nobody else's supper to go to, they bring their own.
  for (const c of [...(plan.camp && (home || !stop.host) ? ['feast' as const] : []), 'horse', 'healer', 'smith', 'goods', 'bows'] as const) if (!cargo.includes(c) && spaceFor([...cargo, c]) <= STAGES.wagon) cargo.push(c);
  const how = home ? 'host' : plan.dare < 0 || fit.length < 2 ? (fit.length ? 'alone' : 'home') : 'wagon';
  // Whoever is best for what is on, of those with legs left, and somebody to mind the land.
  const rested = { ...game, house: { ...game.house, knights: fit } }, party = how === 'wagon' || how === 'alone' ? G.bestParty(rested, stop, how, cargo) : undefined;
  game = did(game, G.setOff(game, how, cargo, party));
  // A joust on the road is for somebody who isn't saving their legs for the one that counts.
  const fight = G.onTheRoad(game) ? G.roadOffer(game) : null, rider = fight && [...G.partyNow(game)].filter((k) => G.whyNot(game, fight, k.id) === null).sort((a, b) => rating(b) - rating(a))[1];
  // Nor is it for somebody who is going to lose it.
  if (fight && rider && (fight.competition === 'stranger' || (G.chances(game, fight, [rider.id], 30)?.win ?? 0) >= 0.2)) game = enter(game, fight, [rider.id]);
  game = getThere(game);
  if (G.camped(game)) game = backup(game);
  if (plan.camp) game = evening(game, plan.camp);
  // Whoever could be best one day learns most from the morning cup, unless they are needed fresh for something that counts.
  const cup = plan.cup === false ? null : G.cupOffer(game), wanted = new Set([...(home ? game.house.knights : G.partyNow(game))].sort((a, b) => rating(b) - rating(a)).slice(0, Math.max(...stop.events.map((o) => numbersOf(o).enter[1]))).map((k) => k.id));
  const [youth] = G.cupRiders(game).filter((k) => !wanted.has(k.id) && G.legsAfter(game, k.id, 'joust', TOUR.cup.tires) === 'fresh').sort((a, b) => potential(b) - potential(a));
  if (cup && youth) game = enter(game, cup, [youth.id]);
  for (let o = G.nextUp(game); o; o = G.nextUp(game)) {
    const offer = o, able = game.house.knights.filter((k) => G.whyNot(game, offer, k.id) === null && (!plan.kind || G.legsIn(game, k.id) !== 'spent' || promisedGrand(game, plan, k.id)));
    const best = [...able].sort((a, b) => Number(promisedGrand(game, plan, b.id)) - Number(promisedGrand(game, plan, a.id)) || rating(b) - rating(a))[0], [fewest, most] = G.seatsFor(game, offer);
    const ranked = able.sort((a, b) => G.ratedFor(game, offer, b) - G.ratedFor(game, offer, a)), others = ranked.filter((k) => k !== best);
    const going = offer.stage!.no === offer.stage!.of ? [best] : others.length >= fewest ? others : ranked, ids = numbersOf(offer).races ? [...G.bestCrew(game, offer, others.length >= 2 ? others : ranked) ?? []] : G.isPairs(offer) ? bestTwo(game, offer, others.length >= 2 ? others : ranked) : going.filter((k) => k !== undefined).slice(0, most).map((k) => k.id);
    const after = ids.length >= fewest ? enter(game, offer, ids) : game;
    game = after === game ? G.sitOut(game) : after;
  }
  return plan.onward && !game.delve.below ? onward(game, plan.onward) : game;
}

export function barrow(game: Game, plan: Plan): Game {
  if (plan.delves === 'never' || G.whyNotDown(game) || G.lastChance(game) || atHome(game.house).length < 4) return game;
  const pack = G.packFor(game), seed = G.seedOf(game);
  if (pack.party.some((p) => G.legsIn(game, p.who) === 'tired' || G.legsIn(game, p.who) === 'spent')) return game;
  const gone = G.goDown(game, { ...pack, bag: bagFor(seed) }); if (!gone.ok) return game;
  const { now } = gone.game.delve.trip!, leaves = plan.delves === 'leaves' || plan.delves === 'abandons', reads = leaves || plan.delves === 'reads';
  if (plan.delves === 'reads' || plan.delves === 'trades') {
    // Play the same doors and spend no dice on inspecting the wall. A trade, if made, costs health before deciding to go on.
    let under = gone.game;
    const visit = (stairs: Trip, doors: Trip): Trip => {
      if (under.delve.trip!.now.floor !== doors.floor) under = G.step(under, doors);
      under = G.step(under, stairs);
      const offer = G.wallIn(under);
      if (offer && plan.delves === 'trades') under = G.reachIn(under, offer);
      return under.delve.trip!.now;
    };
    const { trip } = playOut(now, THINKS, undefined, G.loreOf(under.delve), undefined, visit);
    const home = G.step(under, trip);
    return trip.wall?.taken ? G.fitHand(home, ({ crown: 'hook', rings: 'iron', cat: 'ladle' } as const)[trip.wall.what]) : home;
  }
  let at: Trip | null = null;
  const { trip } = playOut(now, reads ? THINKS : BLIND, undefined, reads ? G.loreOf(gone.game.delve) : null, leaves ? (stairs) => { const may = G.mayLeave(gone.game, stairs); if (may) at = stairs; return may?.id ?? null; } : undefined);
  // It is only ever done on the stairs, by somebody who said so, so the house has to see them there first.
  return G.step(at && trip.left ? G.step(G.step(gone.game, at), leave(at, trip.left.who.id)) : gone.game, trip);
}
/** Whoever is best and least tired, with whoever is first dressed for what is known to be there, and the one thing that stops it. */
function packToFetch(game: Game): G.Pack {
  const pack = G.packFor(game), { foe } = game.delve.below!, { weapon, armour, stops } = DELVE_TUNING.foes[foe], [first, ...others] = pack.party, taken = others.flatMap(({ kit }) => [kit.weapon.id, kit.armour.id].flatMap((id) => (id ? [id] : [])));
  const right = { weapon: G.piecesFor(game, 'weapon', taken).find((p) => p.kind === weapon.good) ?? first!.kit.weapon, armour: G.piecesFor(game, 'armour', taken).find((p) => p.kind === armour.good) ?? first!.kit.armour }, [stop = 'net'] = Object.keys(stops) as Thing[];
  return { party: [{ ...first!, kit: right }, ...others], bag: [stop, 'bandages'] };
}
/** Back for whoever is down there, first thing in the week it can be done, for as long as anybody can stand. */
function fetchThem(start: Game, plan: Pick<Plan, 'delves'>, tries: Fetching[]): Game {
  let game = start;
  while (plan.delves === 'leaves' && game.delve.below && !G.whyNotFetch(game)) {
    const pack = packToFetch(game), { tries: before } = game.delve.below, gone = G.goFetch(game, pack); if (!gone.ok) throw new Error(gone.message);
    game = G.step(gone.game, playOut(gone.game.delve.trip!.now, THINKS, undefined, G.loreOf(gone.game.delve)).trip);
    tries.push({ season: game.house.season, floor: gone.game.delve.below!.floor, many: pack.party.length, first: !before, got: !game.delve.below });
  }
  return game;
}

/** One of the best three at home, down there since last week as far as anybody knows, and the house going back for them: to try the odds without waiting for somebody to be left. Null in a week it couldn't happen. The game it was tried in goes on without it. */
export function suppose(game: Game, dice = makeRng(turnOf(game.house) * 7919 + game.house.seed)): Fetching[] | null {
  if (game.delve.below || game.delve.trip || !G.isOpen(game, 'delve') || !G.isHomeWeek(game) || atHome(game.house).length < 4) return null;
  const { who, kit } = dice.pick(G.packFor(game).party), foe = dice.pick(FOES), tries: Fetching[] = [];
  fetchThem(leftThere(game, { who: G.asDelver(game, knightIn(game.house, who)!, kit), floor: dice.pick([DELVE_TUNING.black + 1, DELVE_TUNING.floors]), foe, tell: TELLS.find((t) => t.of[0] === foe)!.id }, turnOf(game.house)), { delves: 'leaves' }, tries);
  return tries;
}

function quest(game: Game, plan: Plan): Game {
  if (!G.boardIsUp(game)) return game;
  for (const { id, questId } of game.quests.offers) {
    const [fewest] = questDef(questId).party, free = bestFirst(questId, atHome(game.house).filter((k) => (!plan.kind || G.legsIn(game, k.id) !== 'spent') && (plan.word !== 'keeps' || G.wouldBreak(game, k.id, { quest: questId, weeks: questDef(questId).weeks }) === null))), party = free.slice(0, fewest);
    if (free.length < fewest + 1 || chanceFor(questId, party) < 0.6) continue;
    game = did(game, G.sendParty(game, id, party.map((k) => k.id)));
  }
  // Whoever is well rested trains hard in a week at home.
  if (!G.stageNow(game)) for (const k of [...atHome(game.house), ...G.inTents(game)]) if (G.legsIn(game, k.id) === 'fresh' && learns(k.age) && ['rest', 'drill'].includes(G.doingNow(game, k.id).what)) game = G.drillThem(game, k.id, true);
  return game;
}

/** What the last season brought in is what a wage bill has to be paid from. */
const incomeOf = (house: HouseState): number => (house.seasons[house.seasons.length - 1]?.earned ?? house.tally.earned * (weeksIn(house) / house.week)) / weeksIn(house.seasons.length ? { ...house, season: house.season - 1 } : house);

/** Talk to everybody whose contract is ending, best first. `unwanted` is anybody they would rather let go. */
function sign(game: Game, plan: Plan, unwanted: Set<string>): Game {
  if (!plan.signs) return game;
  const all = game.house.knights.map((k) => overallOf(k)), { swaps }: Hiring = HIRING[plan.hires], full = game.house.knights.length >= plan.most;
  return G.contractsEnding(game).reduce((g, { id }, i) => {
    const k = knightIn(g.house, id)!;
    // Nobody they could easily better, once there is somebody at every table.
    if (swaps && plan.most > 4 && full && potential(k) < mean(all) - 6) { unwanted.add(id); return g; }
    unwanted.delete(id);
    const longest = (k.age ?? 0) < 28 ? 3 : (k.age ?? 0) < 35 ? 2 : 1, seasons = ([...lengthsFor(k.age)].reverse().find((n) => n <= longest) ?? 1) as Length;
    const word = G.promisesFor(g, id).filter((p) => swears(g, plan, id, p)).sort((a, b) => G.promiseWorth(g, id, b) - G.promiseWorth(g, id, a))[0];
    for (const n of [seasons, 1] as const) {
      const t = G.termsFor(g, k, n, i > 1, word);
      if (!t || wageBill(g.house) - k.wage + t.wage > Math.max(incomeOf(g.house) * 0.9, wageBill(g.house)) || spare(g.house, 3) < t.fee) continue;
      const done = G.signAgain(g, id, n, i > 1, word);
      if (done.ok) return done.game;
    }
    return g;
  }, game);
}

function grow(game: Game, plan: Plan): Game {
  const { house } = game;
  if (!G.isOpen(game, 'hiring')) return game;
  const income = incomeOf(house);
  const { wants, worth, swaps, trims }: Hiring = HIRING[plan.hires], as = (k: Pick<HouseKnight, 'stats' | 'ceilings' | 'order' | 'age'>): number => worth({ overall: overallOf(k), potential: potential(k), age: k.age ?? 0 });
  const suits = game.hiring.candidates.map((c) => c.recruit).filter((r) => wants(r) && (plan.word !== 'keeps' || !G.takesPlaceOf(game, r).length) && wageBill(house) + r.wage <= Math.max(income * 0.9, wageBill(house)) && spare(house, plan.keep, r.wage) >= r.fee);
  const best = suits.sort((a, b) => as(b) - as(a))[0];
  if (best && house.knights.length + (plan.pages && G.isOpen(game, 'pages') ? G.pageBeds(game) : 0) < Math.min(plan.most, 12)) return did(game, takeOn(game, best.id));
  // A full house swaps its worst for somebody clearly better.
  const weakest = atHome(house).filter((k) => plan.word !== 'keeps' || !G.brokenBySale(game, k.id)).sort((a, b) => as(a) - as(b))[0], worst = plan.most > 4 && swaps ? weakest : undefined;
  if (trims && weakest && house.knights.length > plan.most) { const gone = G.sendAway(game, weakest.id); return gone.ok ? gone.game : game; }
  if (best && worst && as(best) > as(worst) + 10) {
    const gone = G.sendAway(game, worst.id);
    if (gone.ok) return did(gone.game, takeOn(gone.game, best.id));
  }
  return game;
}

/** What a house that holds its own stage wants built, in order. It comes before the rest of the town, because the day comes round whether there is a town or not. */
const SHOWGROUND: readonly SiteId[] = ['field', 'lists', 'butts'];
/** And what a house with everything else it wanted puts up after that. */
const EXTRA_SITES: readonly SiteId[] = ['kitchens', 'ring', 'stands', 'castle', 'grandstand'];
const wanted = (game: Game, plan: Plan): SiteId | undefined => (plan.hosts === 'never' || !G.isOpen(game, 'hosting') ? undefined : SHOWGROUND.find((s) => !game.grounds.built[s] && !(s === 'field' && !G.openGrazing(game).length)));
function groundwork(game: Game, plan: Plan): Game {
  const id = wanted(game, plan), done = id && spare(game.house, plan.keep) >= G.groundsPrice(game, id) && G.buildSite(game, id);
  return done && done.ok ? groundwork(done.game, plan) : game;
}
function buy(start: Game, plan: Plan): Game {
  const game = groundwork(start, plan);
  if (wanted(game, plan)) return game;
  const up = game.village.buildings, id = plan.builds ? NEXT.find((b) => !up.some((o) => o.id === b)) : undefined;
  if (id) {
    if (spare(game.house, plan.keep) < TRADES[id].cost) return game;
    const from = up[up.length - 1] ?? { gx: VILLAGE_W >> 1, gy: VILLAGE_H >> 1 }, spot = suggestSpot(villageOf(game), id, { x: from.gx, y: from.gy }), done = spot && buildAt(game, id, spot.x, spot.y);
    return done?.ok ? done.game : game;
  }
  if (!G.isOpen(game, 'rooms')) return game;
  const room = plan.rooms.find((r) => !game.keep.rooms.includes(r)), done = room && G.buildRoom(game, room);
  return done && done.ok && spare(done.game.house, plan.keep) >= 0 ? done.game : game;
}

/** What goes before the joust: whatever their own knights would do best at, against the best of everybody else. A house has its fancies too. */
export function bestEvents(game: Game): CompetitionId[] {
  const fancy = makeRng(game.house.seed + game.house.season), rivals = G.rivalsOf(game), best = (e: CompetitionId, all: readonly Parameters<typeof suitability>[1][]): number => Math.max(0, ...all.map((k) => suitability(COMPETITION_NUMBERS[e], k)));
  const worth = new Map(G.heldHere(game).map((e) => [e, best(e, game.house.knights) - rivals.reduce((n, h) => n + best(e, h.riders), 0) / rivals.length + fancy.next() * 6]));
  return [...worth.keys()].sort((a, b) => worth.get(b)! - worth.get(a)!).slice(0, 2);
}
/** What a good show is worth to them besides, and what a bad one costs. */
const AFTER = { good: 150, ordinary: 0, bad: -80 } as const;
/** What a day would be worth to them, in crowns: a point of renown is six, and a star is fifty. A quarter of the prize is won back. */
function bestShow(game: Game, plan: Plan): Show | undefined {
  const tour = G.onTour(game), ids = <T extends string>(o: Readonly<Record<T, unknown>>): T[] => Object.keys(o) as T[], events = tour ? (plan.hosts === 'anyhow' ? makeRng(game.house.seed + game.house.season).shuffle(G.heldHere(game)).slice(0, 2) : bestEvents(game)) : undefined, purses = ids<PurseId>(PURSES), fed = tour && !!G.atYours(game, { event: 'lists', purse: 'handshake', gate: 'fair', extra: 'none' }).kitchens && G.afterSupper(game).left >= 0, grain = HOSTING.supper.sacks * G.larder(game).price;
  // The ground for whichever horses they have, heavy ones first.
  const horses = game.armoury.things.filter((t) => t.slot === 'horse').map((t) => t.kind as string), ground = !tour || plan.hosts === 'cheap' ? {} : horses.includes('heavy') ? { ground: 'soft' as const } : horses.includes('fast') ? { ground: 'fast' as const } : {};
  const tilts = !tour || plan.tilts === 'none' || watched(game.hosting.held) ? {} : { tilts: plan.tilts === 'all' ? TILT_IDS : ['draw' as const] };
  const all = (plan.hosts === 'cheap' ? purses.slice(0, 1) : purses).flatMap((purse) => ids<GateId>(GATES).flatMap((gate) => ids<ExtraId>(EXTRAS).flatMap((extra) => (fed ? [false, true] : [false]).map((sup): Show => ({ ...(events ? { event: 'lists', events } : { event: 'pies' }), purse, gate, extra, ...ground, ...tilts, ...(sup ? { supper: HOSTING.supper.crowns } : {}) })))));
  if (plan.hosts === 'anyhow') { const dice = makeRng(game.house.seed * 31 + game.house.season), can = all.filter((s) => !G.whyNotHold(game, s) && spare(game.house, plan.keep) >= forecast(G.atYours(game, s), 0, 0).cost); return can[Math.floor(dice.next() * can.length)]; }
  const worth = (s: Show): number => { const f = forecast(G.atYours(game, s), game.house.renown, game.hosting.fame); return f.takings - f.cost + PURSES[s.purse].crowns / 4 + 6 * f.renown + 50 * f.stars - 100 * f.mishap + (AFTER[gradeOf({ ...G.atYours(game, s), stars: f.stars })]) - (s.supper === undefined ? 0 : grain); };
  return all.filter((s) => !G.whyNotHold(game, s) && spare(game.house, plan.keep) >= forecast(G.atYours(game, s), 0, 0).cost).map((s) => ({ s, w: worth(s) })).filter(({ w }) => plan.hosts === 'cheap' || w > 0).sort((a, b) => b.w - a.w)[0]?.s;
}

/** Once the town is built: a tourney of their own, then a feast. */
function entertain(game: Game, plan: Plan): Game {
  const town = !NEXT.some((b) => !game.village.buildings.some((o) => o.id === b));
  if (plan.hosts !== 'never' && G.isOpen(game, 'hosting') && !G.whyNoTourney(game)) {
    const next = EXTRA_SITES.find((s) => !game.grounds.built[s]), done = next && (next === 'kitchens' || town) && spare(game.house, plan.keep) >= (next === 'kitchens' ? 1 : 3) * G.groundsPrice(game, next) && G.buildSite(game, next);
    if (done && done.ok) game = done.game;
    // A proper supper wants sacks, and in spring there may not be enough left to put on a plate.
    const lack = HOSTING.supper.sacks - game.estate.store, stocked = lack > 0 ? G.buyGrain(game, lack) : null, fed = stocked?.ok ? stocked.game : game, feast = bestShow(fed, plan), one = feast?.supper === undefined ? bestShow(game, plan) : feast;
    if (one?.supper !== undefined) game = fed;
    if (one) game = did(game, G.sendInvitations(game, one));
  }
  if (!town || !plan.feasts || !G.isOpen(game, 'feast') || G.whyNoFeast(game)) return game;
  const food = [...SPREAD_IDS].reverse().find((f) => spare(game.house, plan.keep) >= SPREADS[f].cost);
  return food ? did(game, G.ringBell(careful(game, food, makeRng(game.house.seed + turnOf(game.house)), 120))) : game;
}

/** What an answer is worth to a house that means well: a point of renown is six crowns, a week of somebody's time is twenty, and being remembered kindly is fifteen. */
const worthSaying = (a: G.Answer): number => (a.promise ? 40 : 0) + (a.crowns ?? 0) + 6 * (a.renown ?? 0) - 20 * (a.away?.who.length ?? 0) + (a.marks ?? []).reduce((n, m) => n + m.who.length * (m.did === 'granted' ? 15 : -15), 0) - (a.leaves ? 200 : 0);
/** Whether they would say it: somebody who means to keep it only promises the Grand Tourney to one of their best two, or whoever has a place in it, and never promises to replace a captain. */
function swears(game: Game, plan: Plan, who: string, id: PromiseId): boolean {
  if (plan.word !== 'keeps') return plan.word === 'forgets';
  if (id === 'captain') return !captainOf(game.house.knights);
  if (id === 'pupil') return plan.pages && game.pages.here.length > 0;
  const best = [...game.house.knights].sort((a, b) => rating(b) - rating(a)).slice(0, 2).some((k) => k.id === who);
  return id !== 'grand' || (!game.house.knights.some((k) => k.promise?.id === 'grand') && (best || G.raceIn(game).some((r) => r.id === who && r.through)));
}
/** What a family comes to court about before it has a home. */
const ARRIVING: readonly string[] = ['askWork', 'askShelter', 'askPlot'];
function holdCourt(game: Game, plan: Plan): Game {
  if (plan.court === 'ignores') return game;
  return G.atCourt(game).reduce((g, v) => {
    if (!G.waitingAtCourt(g).includes(v) || (isFamilyId(v.who) && plan.land !== 'welcomes' && !(plan.land === 'neglects' && ARRIVING.includes(v.matter)))) return g;
    if (v.matter === 'bid' || v.matter === 'askedAbout' || v.matter === 'whisper') return answerDeal(g, v, plan.fairs, (id) => swears(g, plan, v.who, id));
    // A family is worth more than what it costs to talk them round, unless this is a house that means its heavy dues.
    const keeps = (a: G.Answer): number => (plan.hosts !== 'never' && G.openGrazing(g).some((p) => G.isLastField(g, p) && a.say === FAMILY_WORDS.plot(p)) ? -200 : 0);
    const value = (a: G.Answer): number => (v.matter === 'askPage' && !plan.pages && a.also === G.turnAwayPage ? 100 : 0) + worthSaying(a) + keeps(a) - (v.matter !== 'askLeave' ? 0 : plan.dues === 'heavy' ? (a.marks ? 100 : 0) : plan.feeds && !a.marks ? 100 : 0);
    const can = G.sceneAt(g, v).answers.map((a, i) => ({ a, i })).filter(({ a }) => G.cantSay(g, a, v.who) === null && (!a.promise || swears(g, plan, v.who, a.promise)) && (!a.crowns || a.crowns > 0 || spare(g.house, plan.keep) + a.crowns >= 0)).sort((x, y) => value(y.a) - value(x.a))[0];
    return can ? did(g, G.answerAtCourt(g, v, can.i)) : g;
  }, game);
}

/** The dues, and enough to eat. */
function tend(game: Game, plan: Plan): Game {
  if (!G.isOpen(game, 'court')) return game;
  const sour = game.families.here.some((s) => ['grumbling', 'furious'].includes(G.moodOf(game, s.id).word)), dues = plan.dues === 'minded' ? (sour ? 'fair' : 'heavy') : plan.dues;
  if (dues !== game.estate.dues) game = did(game, G.setDues(game, dues));
  if (!plan.feeds) return game;
  if (G.atRisk(game)) game = did(game, G.halfBread(game));
  const { short, price, needs, store } = G.larder(game), sacks = Math.min(short, Math.floor(Math.max(0, spare(game.house, 1)) / price));
  if (sacks && timeOfYear(game.house) >= CHEAP) game = did(game, G.buyGrain(game, sacks));
  return store >= needs + G.mouthsIn(game) ? did(game, G.harvestSupper(game)) : game;
}

function chores(start: Game, plan: Plan): Game {
  let game = groundwork(start, plan);
  const decree = G.mustAnswer(game) ? G.decreeNow(game) : null;
  if (decree) game = did(game, G.answerLiege(game, plan.liege === 'choosy' ? (WORTH_IT.includes(decree.id) ? 'obey' : 'ignore') : plan.liege));
  for (const { id } of game.lodgers.gate) {
    const wanted = plan.lodgers === 'all' || (plan.lodgers !== 'none' && plan.lodgers.includes(id));
    game = did(game, wanted ? G.takeIn(game, id) : G.sendOn(game, id));
  }
  game = askAround(guard(holdCourt(tend(game, plan), plan), plan.feeds), plan.fairs);
  for (const k of game.house.knights) if (whereabouts(game.house, k.id).at === 'hurt') game = did(game, G.askDuty(game, k.id, { job: 'tavern' }));
  if (plan.word === 'keeps') for (const k of game.house.knights) if (k.promise?.id === 'raise') game = did(game, G.giveRaise(game, k.id));
  for (const [i, p] of game.pages.here.entries()) if (p.teacher === null || (!i && G.teachersFree(game).some((t) => knightIn(game.house, t.id)?.promise?.id === 'pupil'))) { const [t] = G.teachersFree(game); if (t) game = did(game, G.giveTo(game, p.who.id, t.id)); }
  // Somebody has to lead: whoever wants to most, or else the best of them. Nobody is ever replaced.
  if (plan.kind && G.isOpen(game, 'knights') && !captainOf(game.house.knights)) {
    const [first] = [...game.house.knights].sort((a, b) => Number(b.promise?.id === 'captain') - Number(a.promise?.id === 'captain') || Number(b.loyalty.wants === 'captaincy') - Number(a.loyalty.wants === 'captaincy') || overallOf(b) - overallOf(a));
    if (first) game = did(game, G.makeCaptain(game, first.id));
  }
  if (plan.kind) for (const n of nameOffers(game.house)) if (knightIn(game.house, n.knightId)!.loyalty.wants === 'name') { const done = answerName(game.house, n.knightId, n.id, true); if (done.ok) game = { ...game, house: done.house }; }
  return game;
}

export interface Season { /** Where the house ended in the season's table, how many points it had, and how many stages it was the best at. */ place: number; points: number; stages: number; /** Loyalty, on average. */ loyalty: number; /** The share of the house that is Restless or worse, out of 1. */ restless: number; /** Knights who have ever got what they wanted, each time counted. */ wishes: number; knights: number; bill: number; crowns: number; overall: number; best: number; renown: number; rooms: number; buildings: number; earned: number; /** Families with a home, Hobb's too, and how many of them are Settled or better. */ homes: number; happy: number; /** Plots held. */ plots: number; ledger: Record<string, number> }
/** One go at fetching somebody: how many went, whether it was the first go at it, and whether they got them. */
export interface Fetching { season: number; floor: number; many: number; first: boolean; got: boolean }
export interface Career { game: Game; /** Times back for somebody left down the hole. Whoever wasn't fetched is in `game.delve.graves`. */ fetches: Fetching[]; /** How many were left, and how many the skeletons brought up. */ left: number; broughtUp: number; /** Every trip down the hole. */ delves: (NonNullable<Game['delve']['last']> & { season: number; hard: number; offered?: boolean })[]; /** Times it could have gone straight on, and did. */ onward: { asked: number; went: number }; /** Promises given, and what came of them. `unwarned` broke as a week ended without `aboutToBreak` saying so first. */ /** What was done with each evening before a stage. */ evenings: Record<string, number>; word: { promised: number; kept: number; broke: number; couldnt: number; unwarned: number }; /** How many came to court each week, from the first week anybody can. */ court: number[]; seasons: Season[]; /** Weeks played. */ weeks: number; owing: number; /** Jousting events after a rider's first, and how many they went to in something different. */ sets: { changed: number; of: number }; rode: Rode[]; gone: Gone[]; met: Met[]; /** For everybody whose contract ran out: how many weeks their page had said that it would, the last one included. */ warned: number[] }


/** Where a crown came from or went, from the line in the diary. */
function source(text: string, what: string): string {
  if (what === 'wages') return 'wages';
  if (what === 'joined') return 'hiring';
  if (what === 'result') return 'prizes';
  return text.replace(/^Entry: .*/, 'entry fees').replace(/[0-9]+/g, '#').slice(0, 40);
}

export function play(seed: number, seasons: number, plan: Plan, start: (g: Game) => Game = (g) => g, /** Something done to the house each Monday, to try a rule out. */ each: (h: HouseState) => HouseState = (h) => h, watch?: Watch): Career {
  let game = start(G.newGame({ seed, name: 'Bot', colours: 'lastlight-teal' })), ledger: Record<string, number> = {};
  const unwanted = new Set<string>(), sets: Sets = { last: {}, changed: 0, of: 0 };
  const out: Career = { game, fetches: [], left: 0, broughtUp: 0, delves: [], evenings: {}, onward: { asked: 0, went: 0 }, word: { promised: 0, kept: 0, broke: 0, couldnt: 0, unwarned: 0 }, court: [], seasons: [], weeks: 0, owing: 0, sets, rode: [], gone: [], met: [], warned: [] };
  const ending: Record<string, number> = {};
  const leaving = (from: Game, to: Game, lost: boolean): void => { for (const { id } of from.house.knights) if (!to.house.knights.some((k) => k.id === id)) out.gone.push(lost && G.retiring(from, id) && !to.house.lastWeek?.lines.some((l) => l.what === 'left' && l.knightId === id) ? { id, season: from.house.season, lost: false, retired: true } : { id, season: from.house.season, lost: lost && !unwanted.has(id) && to.stages.trip?.evening?.deal?.id !== id && !to.memory.facts.some((f) => f.what === 'sold' && f.turn === turnOf(from.house) && f.to.people.includes(id)) }); };
  for (; game.house.season <= seasons; out.weeks++) {
    const [week] = [...G.mayChoose(game)].reverse(); if (week) game = G.chooseWeek(game, week);
    const monday = game;
    for (const k of G.contractsEnding(game)) ending[k.id] ??= turnOf(game.house);
    // Somebody who has signed again starts afresh.
    for (const id of Object.keys(ending)) if (!game.house.knights.some((k) => k.id === id && (k.contract.over || G.inTalks(game, k)))) delete ending[id];
    if (watch) game = watch.week(game);
    game = fetchThem(game, plan, out.fetches);
    game = chores({ ...game, house: each(game.house) }, plan);
    if (plan.armoury !== 'never') game = shop(game, plan);
    if (!G.stageNow(game)) game = inTheField(getThere(game));
    game = ride(game, plan, out.rode, out.gone, out.met, sets, watch);
    const night = game.stages.trip?.evening?.did;
    if (G.canGoOn(game)) { out.onward.asked++; if (G.goingOn(game).length) out.onward.went++; }
    if (night) out.evenings[night] = (out.evenings[night] ?? 0) + 1;
    const under = game.delve.last; game = barrow(game, plan); if (game.delve.below?.since === turnOf(game.house)) out.left++;
    if (game.delve.last && game.delve.last !== under) out.delves.push({ season: game.house.season, ...game.delve.last, hard: hardFor(levelOf(game.house.knights)), offered: game.delve.hand?.season === game.house.season });
    if (plan.quests) game = quest(game, plan);
    game = sign(game, plan, unwanted);
    leaving(monday, game, true);
    // Only here does a house send anybody away itself. Whoever goes in the rest of the week is lost.
    const grown = grow(game, plan);
    leaving(game, grown, false);
    const friday = entertain(buy(grown, plan), plan), due = G.aboutToBreak(friday).map((k) => k.id);
    game = G.nextWeek(friday);
    const said = game.memory.facts.filter((f) => f.turn === turnOf(friday.house) && promiseIn(f.about) !== undefined);
    for (const f of said) if (f.what === 'promised' || f.what === 'kept' || f.what === 'broke' || f.what === 'couldnt') out.word[f.what]++;
    out.word.unwarned += said.filter((f) => f.what === 'broke' && !due.includes(f.to.people[0]!) && !friday.memory.facts.includes(f)).length;
    leaving(grown, game, true);
    for (const l of game.house.lastWeek!.lines) if (l.what === 'left' && l.knightId && grown.house.knights.some((k) => k.id === l.knightId)) out.warned.push(turnOf(game.house) - (ending[l.knightId] ?? turnOf(game.house)));
    if (G.isOpen(game, 'court')) out.court.push(G.atCourt(game).length);
    const { house } = game;
    out.broughtUp += house.lastWeek!.lines.filter((l) => l.what === 'fetched' && l.told?.how === 'broughtUp').length;
    for (const l of house.lastWeek!.lines) if (l.crowns) { const s = source(l.text, l.what); ledger[s] = (ledger[s] ?? 0) + l.crowns; }
    out.owing += house.owed ? 1 : 0;
    if (house.week !== 1) continue;
    const all = house.knights.map(overallOf), homed = game.families.here.filter((s) => G.homeOf(game, s.id));
    const table = game.stages.past[game.stages.past.length - 1]!.table;
    out.seasons.push({ place: table.findIndex((r) => r.house === house.colours) + 1, points: table.find((r) => r.house === house.colours)!.points, stages: friday.stages.results.filter((r) => G.tableAt(friday, r)[0]!.house === house.colours).length, loyalty: mean(house.knights.map((k) => k.loyalty.now)), restless: mean(house.knights.map((k) => Number(isRestless(k.loyalty)))), wishes: game.memory.facts.filter((f) => f.what === 'wish').length, knights: all.length, bill: wageBill(house), crowns: house.crowns, renown: house.renown, overall: all.reduce((a, b) => a + b, 0) / all.length, best: Math.max(...house.knights.map(rating)), rooms: game.keep.rooms.length, buildings: game.village.buildings.length, earned: house.seasons[house.seasons.length - 1]!.earned, homes: homed.length, happy: homed.filter((s) => ['settled', 'devoted'].includes(G.moodOf(game, s.id).word)).length, plots: plotsOf(house.land, 'you').length, ledger });
    ledger = {};
  }
  return { ...out, game };
}

/** Competitions each knight entered, by season: the busiest one's, and the average for everybody there at the season's end. */
export function rides({ rode, seasons }: Pick<Career, 'rode' | 'seasons'>): { busiest: number; average: number }[] {
  return seasons.map(({ knights }, y) => {
    const each: Record<string, number> = {};
    for (const r of rode) if (r.season === y + 1) each[r.by] = (each[r.by] ?? 0) + 1;
    const all = Object.values(each);
    return { busiest: Math.max(0, ...all), average: all.reduce((a, b) => a + b, 0) / knights };
  });
}

export const middle = (all: readonly number[], at = 0.5): number => [...all].sort((a, b) => a - b)[Math.min(all.length - 1, Math.floor(all.length * at))]!;
export const mean = (all: readonly number[]): number => all.reduce((n, x) => n + x, 0) / Math.max(1, all.length);

const asked = Number(process.env['GAME_SURVEY'] ?? 0);
if (asked) {
  const years = Number(process.env['GAME_SEASONS'] ?? 10), first = Number(process.env['GAME_FROM'] ?? 0), only = process.env['GAME_PLANS']?.split(',');
  for (const [name, plan] of Object.entries(PLANS).filter(([n]) => !only || only.includes(n))) {
    const all = Array.from({ length: asked }, (_, i) => play((i + first) * 7919 + 1, years, plan)), rode = all.flatMap((c) => c.rode);
    const trips = all.flatMap((c) => c.delves);
    for (const [from, to] of [[2, 2], [3, 3], [4, 7], [8, 10]] as const) { const then = trips.filter((t) => t.season >= from && t.season <= to); if (then.length) console.log(`the hole, seasons ${from} to ${to}: ${then.length} trips of ${asked * (Math.min(to, years) - from + 1)}, hard ${mean(then.map((t) => t.hard)).toFixed(1)}, ${mean(then.map((t) => t.crowns)).toFixed(0)} crowns, floor ${mean(then.map((t) => t.floor)).toFixed(1)}, carried ${Math.round(100 * mean(then.map((t) => Number(t.out === 'carried'))))}%, below ${Math.round(100 * mean(then.map((t) => Number(t.floor > 4))))}%, hurt ${mean(then.map((t) => Object.keys(t.hurt).length)).toFixed(2)}, renown ${mean(then.map((t) => t.renown)).toFixed(1)}`); }
    const back = all.flatMap((c) => c.fetches), firsts = back.filter((f) => f.first), got = (of: readonly Fetching[]): string => `${of.filter((f) => f.got).length} of ${of.length}`, sum = (of: (c: Career) => number): number => all.reduce((n, c) => n + of(c), 0);
    if (trips.length) console.log(`the hole, left behind: ${sum((c) => c.left)} left, fetched at the first try ${got(firsts)}, tries that worked ${got(back)}, brought up by skeletons ${sum((c) => c.broughtUp)}, did not come back up ${sum((c) => G.remembered(c.game).length)}`);
    const jousts = rode.reduce((n, r) => n + r.ridden, 0), won = rode.reduce((n, r) => n + r.won, 0);
    console.log(`\n${name}: owes wages ${(100 * mean(all.map((c) => c.owing / c.weeks))).toFixed(1)}% of weeks, wins ${Math.round((100 * won) / jousts)}% of jousts, ${(rode.length / asked / years).toFixed(0)} entries a season`);
    console.log(['season', 'knights', 'overall', 'week of wages', 'crowns 10/50/90%', 'weeks in hand', 'renown', 'rooms', 'first places', 'won the Grand', 'titles', 'place', 'points'].map((h) => h.padStart(17)).join(''));
    for (let y = 0; y < years; y++) {
      const at = (of: (s: Season) => number, p = 0.5): number => Math.round(middle(all.map((c) => of(c.seasons[y]!)), p)), then = rode.filter((r) => r.season === y + 1);
      console.log([y + 1, at((s) => s.knights), at((s) => s.overall), at((s) => s.bill), [0.1, 0.5, 0.9].map((p) => at((s) => s.crowns, p)).join('/'), at((s) => s.crowns / s.bill), at((s) => s.renown), mean(all.map((c) => c.seasons[y]!.rooms)).toFixed(1),
        `${Math.round(100 * mean(then.map((r) => Number(r.place === 1))))}%`, `${Math.round((100 * then.filter((r) => r.competition === 'grand' && r.place === 1).length) / asked)}%`, `${Math.round(100 * mean(all.map((c) => Number(c.seasons[y]!.place === 1))))}%`, mean(all.map((c) => c.seasons[y]!.place)).toFixed(1), mean(all.map((c) => c.seasons[y]!.points)).toFixed(0)].map((v) => String(v).padStart(17)).join(''));
    }
  }
}

const odds = Number(process.env['GAME_FETCHES'] ?? 0);
if (odds) {
  const pc = (n: number): string => `${Math.round(100 * n)}%`, levels = [55, 66, 78], deep = [DELVE_TUNING.black + 1, DELVE_TUNING.floors], first = Number(process.env['GAME_FROM'] ?? 0);
  for (const floor of deep) for (const level of levels) console.log(`on paper, floor ${floor}, a house of ${level}: ${([3, 2, 1] as const).map((many) => `${many} of them ${pc(fetches(1500, many, level, { floor }))}`).join(', ')}`);
  for (const many of [3, 2, 1] as const) { const all = deep.flatMap((floor) => levels.map((level) => gettingUp(1500, many, level, floor))), sum = (of: 'asked' | 'saved' | 'ruined'): number => all.reduce((n, g) => n + g[of], 0); console.log(`getting up, ${many} of them: asked in ${pc(sum('asked') / (1500 * all.length))}, and of those it won one that holding lost ${pc(sum('saved') / sum('asked'))}, and lost one that holding won ${pc(sum('ruined') / sum('asked'))}`); }
  const weeks: Fetching[][] = [];
  for (let i = 0; i < odds; i++) play((i + first) * 7919 + 1, 10, PLANS.sensible, undefined, undefined, { after: () => {}, week: (g) => { const t = suppose(g); if (t) weeks.push(t); return g; } });
  for (const floor of deep) for (const [from, to] of [[2, 3], [4, 7], [8, 10]] as const) {
    const all = weeks.filter((w) => w[0] && w[0].floor === floor && w[0].season >= from && w[0].season <= to), share = (of: (w: Fetching[]) => boolean): string => pc(mean(all.map((w) => Number(of(w)))));
    console.log(`real houses, floor ${floor}, seasons ${from} to ${to}: ${all.length} weeks, first try ${share((w) => w[0]!.got)}, by the end of the week ${share((w) => w[w.length - 1]!.got)}, ${mean(all.map((w) => w.length)).toFixed(2)} tries`);
  }
}
