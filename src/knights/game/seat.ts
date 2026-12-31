// src/knights/game/seat.ts — losing your own house. It goes the way the rival houses do (falls.ts), only slower: a bad season needs two
// things to go wrong, and it takes three bad ones running, so there are two whole seasons of warnings. Then another house has your keep
// and your land. You have a barn, your most loyal knights and whichever family came too, and everything you left is kept as it was.
// One joust a season can win it back, against somebody who gets softer every season, and in the end your liege gives it back anyway.
import { isHouseId, type HouseId } from '../../art/knights/palette';
import { STEP_IDS, type StepId } from '../falls';
import { isFamilyId, FAMILIES, FAMILY_WORDS, type FamilyId } from '../families';
import { change, dayOf, note, seasonAt, turnOf, walkOut, type HouseKnight } from '../house';
import { ROOM_IDS } from '../keep';
import { plotsOf } from '../land';
import { WEIGHTS } from '../memory';
import { houseName, warm } from '../neighbours';
import { branch } from '../people/roll';
import { IN_YOUR_HANDS, SEAT as T, SEAT_WORDS as W, SLIP_IDS, type Away, type SeatState, type SlipId } from '../seat';
import type { Competition, Offer } from '../tourney';
import { closeService } from './hall';
import { ours, putOnRecord } from './memory';
import { moodOf } from './moods';
import { firstProblem, isRecord, type System } from './system';
import { seasonTable } from './tour';
import { troubleIn } from './troubled';
import type { Game } from './systems';

const set = (game: Game, by: Partial<SeatState>): Game => ({ ...game, seat: { ...game.seat, ...by } });
const news = (game: Game, text: string): Game => ({ ...game, house: note(game.house, { what: 'news', text }) });
const listed = (all: readonly string[]): string => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`);
/** What went wrong for you, in words: "you owed wages for weeks and you came last of the eight". */
export const slipsText = (why: readonly SlipId[]): string => listed(why.map((s) => W.slip[s]));
const seasonOf = (game: Pick<Game, 'house'>, turn: number): number => seasonAt({ ...dayOf(game.house), turn });

/** How many seasons it is since you had the keep. */
const seasonsOut = (game: Pick<Game, 'seat' | 'house'>): number => (game.seat.away ? game.house.season - seasonOf(game, game.seat.away.turn) : 0);

/** Everything that has gone wrong for you so far this season. */
export function slipsNow(game: Game): SlipId[] {
  const { season, colours } = game.house, { theirs } = game.claims, trouble = troubleIn(game, season);
  const table = game.stages.past.find((p) => p.season === season)?.table ?? seasonTable(game), last = table[table.length - 1];
  const has: Readonly<Record<SlipId, boolean>> = {
    owed: game.seat.owing >= T.owing, last: last?.house === colours && table.some((r) => r.points > 0),
    land: !!theirs && seasonOf(game, theirs.heard) === season && (theirs.ended === 'lost' || theirs.ended === 'gave'), raided: trouble.raids > 0, risen: trouble.uprisings > 0,
  };
  return SLIP_IDS.filter((id) => has[id]);
}
/** The first season you could lose the keep at the end of. */
export const safeUntil = (game: Pick<Game, 'house' | 'seat'>): number => Math.max(T.from, game.seat.back ? seasonOf(game, game.seat.back.turn) + T.rests : 0);
const worse = (step: StepId): StepId => STEP_IDS[Math.min(STEP_IDS.length - 1, STEP_IDS.indexOf(step) + 1)]!;
/** Enough went wrong, and some of it was in your own hands. Bad luck alone never costs anybody a keep. */
export const badSeason = (why: readonly SlipId[]): boolean => why.length >= T.bad && why.some((id) => IN_YOUR_HANDS.includes(id));

/** Your season is added up. */
function reckon(game: Game): Game {
  const { step, away } = game.seat, { season } = game.house;
  if (away) return seasonsOut(game) >= T.gives ? comeHome(game, 'given') : set(game, { owing: 0 });
  const why = slipsNow(game), bad = badSeason(why), said = slipsText(why), next = bad ? worse(step) : 'steady';
  if (bad && step === 'shaky' && season >= safeUntil(game)) return turnedOut(game, why);
  const now = set(game, { step: next, why: bad ? why : [], owing: 0 });
  if (bad) return news(now, next === step ? W.news.holds(said) : next === 'shaky' ? W.news.shaky(said) : W.news.stretched(said));
  return next === step ? now : news(now, W.news.up);
}

// ── Out ────────────────────────────────────────────────────────────────────

/** Whoever would move in: the house that likes you least, and of those the richest. */
const wouldMoveIn = ({ neighbours: { neighbours }, houses: { books } }: Game): HouseId => [...neighbours].sort((a, b) => a.feeling - b.feeling || (books[b.house]?.purse ?? 0) - (books[a.house]?.purse ?? 0))[0]!.house;
/** The knights who would go with you, the most loyal first. Nobody who has packed already, unless there is nobody else. */
export const wouldFollow = ({ house }: Pick<Game, 'house'>): HouseKnight[] => [...house.knights].sort((a, b) => Number(!!a.contract.over) - Number(!!b.contract.over) || b.loyalty.now - a.loyalty.now).slice(0, T.knights);
/** The family who would: the fondest of you, if anybody is fond at all. Hobb won't leave his acre. */
export function familyFollows(game: Game): FamilyId | null {
  const fond = game.families.here.map((s) => s.id).filter((id) => id !== 'hobb' && ['settled', 'devoted'].includes(moodOf(game, id).word)).sort((a, b) => moodOf(game, b).now - moodOf(game, a).now);
  return fond[0] ?? null;
}

/** You lose the keep. Nothing in it is lost: it waits. */
export function turnedOut(start: Game, why: readonly SlipId[]): Game {
  const turn = turnOf(start.house), house = wouldMoveIn(start), with_ = wouldFollow(start), goes = start.house.knights.filter((k) => !with_.includes(k)), family = familyFollows(start), was = start.families.here.find((s) => s.id === family);
  let game = goes.reduce<Game>((g, k, i) => ({ ...g, house: walkOut(g.house, k.id, W.walked[i % W.walked.length]!(k.title)), contracts: { free: [...g.contracts.free, { knight: k, since: turn }] } }), news(start, W.news.out(houseName(start, house), slipsText(why))));
  const away: Away = { house, turn, families: start.families.here.filter((s) => s.id !== family), rooms: start.keep.rooms, came: family && was ? { id: family, plot: was.plot } : null, tried: [] };
  const { crowns, renown } = game.house, { runs: _, ...village } = game.village;
  const purse = change({ ...game.house, owed: 0, turnedOut: true }, { crowns: Math.max(0, T.pocket - crowns), renown: Math.max(T.renown, -renown) }, 'What was in the bag');
  game = {
    ...game, house: purse, village, keep: { ...game.keep, rooms: [] },
    families: { ...game.families, here: was ? [{ id: was.id, since: was.since, plot: null }] : [] },
    claims: { ...game.claims, theirs: null }, trouble: { ...game.trouble, raid: null, uprising: null, anger: 0 },
    seat: { ...game.seat, step: 'steady', why: [], owing: 0, away, back: null },
  };
  if (with_.length) game = news(game, W.news.came(listed(with_.map((k) => k.name))));
  if (family) game = news(game, W.news.family(FAMILY_WORDS.up(FAMILIES[family].name)));
  // Walk-outs here are part of losing the keep. Preserve each page without charging loyalty for a second departure.
  return putOnRecord(closeService(game, start, goes, 'left'), [
    { what: 'seatLost', by: { house, people: [] }, to: ours(game), weight: WEIGHTS.seatLost },
    ...(with_.length || family ? [{ what: 'cameAlong' as const, by: ours(game), to: ours(game, ...with_.map((k) => k.id), ...(family ? [family] : [])), weight: WEIGHTS.cameAlong }] : []),
  ]);
}

// ── Back ───────────────────────────────────────────────────────────────────

/** Why your champion can't ride for the keep this week, or null. */
export function whyNotRide(game: Game): string | null {
  const { away } = game.seat, { season, week } = game.house, no = W.away.no;
  if (!away) return no.week(T.joust.week);
  if (!seasonsOut(game)) return no.season(season + 1, T.joust.week);
  if (week < T.joust.week) return no.week(T.joust.week);
  return away.tried.includes(season) ? no.done : game.competitions.running ? no.running : null;
}
/** How much worse their champion is than they were. */
export const softerBy = (game: Pick<Game, 'seat' | 'house'>): number => T.joust.softer * seasonsOut(game);
/** The last season you can be out for: your liege gives it back as this one ends. */
export const givenBack = (game: Pick<Game, 'seat' | 'house'>): number => (game.seat.away ? seasonOf(game, game.seat.away.turn) + T.gives : 0);
/** The joust for your keep, or null if it can't be ridden now. */
export function seatOffer(game: Game): Offer | null {
  const { away } = game.seat, { seed, season, week } = game.house;
  if (!away || !seasonsOut(game) || week < T.joust.week || away.tried.includes(season)) return null;
  const id = `s${season}-w${week}-seat`;
  return { id, competition: 'grudge', season, week, seed: branch(seed, id).int(0, 0x7fffffff), claim: { house: away.house, by: 'you', seat: true, title: W.joust.title, pitch: W.joust.pitch(houseName(game, away.house)), fee: 0, prizes: [{ place: 1, for: W.joust.prize, crowns: 0, renown: T.joust.renown }] } };
}
/** The joust for the keep is over. `finish` calls this. */
export function seatRidden(game: Game, c: Competition): Game {
  const { away } = game.seat, { season } = game.house;
  if (!away || away.tried.includes(season)) return game;
  return c.bouts.some((b) => b.winner === c.mine[0]) ? comeHome(game, 'won') : news(set(game, { away: { ...away, tried: [...away.tried, season] } }), W.news.lost(houseName(game, away.house)));
}
/** Everything as you left it, and everybody who waited. */
export function comeHome(start: Game, how: 'won' | 'given'): Game {
  const { away } = start.seat;
  if (!away) return start;
  const { turnedOut: _, ...house } = start.house, turn = turnOf(house), yours = plotsOf(house.land, 'you');
  // Whoever came with you gets their own cottage back. Anybody you met since keeps their place in the barn.
  const here = start.families.here.map((s) => (away.came?.id === s.id && away.came.plot && yours.includes(away.came.plot) ? { ...s, plot: away.came.plot, settled: turn } : s));
  const home: Game = {
    ...start, house, families: { ...start.families, here: [...away.families, ...here.filter((s) => !away.families.some((o) => o.id === s.id))] },
    keep: { ...start.keep, rooms: [...away.rooms] }, neighbours: how === 'won' ? warm(start.neighbours, away.house, -2) : start.neighbours,
    seat: { step: 'steady', why: [], owing: 0, away: null, back: { turn, how } },
  };
  return putOnRecord(news(home, W.news[how](houseName(home, away.house))), [{ what: 'seatBack', by: ours(home), to: { house: away.house, people: [] }, weight: WEIGHTS.seatBack }]);
}
/** What the joust for the keep came to, for its prize-giving. */
export function seatCameTo(game: Game, { offer: { claim }, bouts, mine: [me] }: Competition): { won: boolean; says: string; renown: number } | null {
  if (!claim?.seat) return null;
  const won = bouts.some((b) => b.winner === me);
  return { won, says: W.ended[won ? 'won' : 'lost'](houseName(game, claim.house)), renown: 0 };
}

const isTurn = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 1;
const isAway = (v: unknown): boolean => v === null || (isRecord(v) && isHouseId(v.house) && isTurn(v.turn) && Array.isArray(v.families) && v.families.every((s) => isRecord(s) && isFamilyId(s.id)) && Array.isArray(v.rooms) && v.rooms.every((r) => ROOM_IDS.some((id) => id === r))
  && (v.came === null || (isRecord(v.came) && isFamilyId(v.came.id))) && Array.isArray(v.tried) && v.tried.every(isTurn));

export const seat: System<Game, 'seat'> = {
  id: 'seat',
  fresh: () => ({ step: 'steady', why: [], owing: 0, away: null, back: null }),
  check: (v) => (isRecord(v) ? firstProblem([STEP_IDS.some((s) => s === v.step) && Array.isArray(v.why) && v.why.every((w) => SLIP_IDS.some((s) => s === w)), 'you are standing on nothing'], [Number.isInteger(v.owing) && (v.owing as number) >= 0, 'nobody knows how often you owed wages'],
    [isAway(v.away), 'nobody knows who has your keep'], [v.back === null || (isRecord(v.back) && isTurn(v.back.turn)), 'nobody knows how you got home']) : 'not an object'),
  steps: [
    { id: 'seat-owing', when: 'wages', run: (game) => (game.house.owed && !game.seat.away ? set(game, { owing: game.seat.owing + 1 }) : game) },
    { id: 'seat', when: 'season', run: (game, { lastOfSeason }) => (lastOfSeason ? reckon(game) : game) },
  ],
  screens: [{
    id: 'seat', label: W.title.home, load: () => import('../ui/screens/seat'),
    notice: (game) => (game.competitions.running ? null : game.seat.away ? (whyNotRide(game) ? W.notice.away : W.notice.ride) : game.seat.step === 'shaky' ? W.notice.shaky : null),
  }],
};
