// src/knights/game/falls.ts — rival houses that fall. A bad season takes a house down a step and a good one takes it back up, and the
// news says so every time. A shaky house with one more bad season changes hands: the same seat, colours and riding habit, with a new
// lord, a new name and nearly all new riders. So there are always seven. The numbers and words are src/knights/falls/.
import { isHouseId, type HouseId } from '../../art/knights/palette';
import { FALLS as T, FALLS_WORDS as W, STEP_IDS, WOE_IDS, type Fallen, type FallsState, type Standing, type WoeId } from '../falls';
import { change, dayOf, note, seasonAt, seasonsSince, spend, topUpLand, turnOf } from '../house';
import { scatter } from '../houses';
import { LAND, plotsOf } from '../land';
import { heirTo, houseName, lordAt, lordOf, neighbourAt, warm, type LordId } from '../neighbours';
import { landFrom } from './claims';
import { farewell, rivalsOf } from './houses';
import type { Recruit } from '../people';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

type Done = { ok: true; game: Game } | { ok: false; message: string };
const set = (game: Game, by: Partial<FallsState>): Game => ({ ...game, falls: { ...game.falls, ...by } });
const news = (game: Game, text: string): Game => ({ ...game, house: note(game.house, { what: 'news', text }) });
const STEADY: Standing = { step: 'steady', why: [] };

/** How a house is standing. */
export const standingOf = ({ falls }: Pick<Game, 'falls'>, house: HouseId): Standing => falls.at[house] ?? STEADY;
/** What went wrong for them, in words: "couldn't pay their riders and came near the bottom of the seven". */
export const woesText = (why: readonly WoeId[]): string => why.map((w) => W.woe[w]).join(' and ');
/** The last time this house changed hands, or null. */
export const fallOf = ({ falls }: Pick<Game, 'falls'>, house: HouseId): Fallen | null => falls.fell.find((f) => f.house === house) ?? null;
/** What this house was called on that turn. Whatever happened before it fell happened to the old one. */
export const houseThen = (game: Pick<Game, 'falls' | 'neighbours'> & Partial<Pick<Game, 'house'>>, house: HouseId, turn: number): string => { const f = fallOf(game, house); return f && turn <= f.turn ? nameUnder(f.who, house) : houseName(game, house); };
/** Who had this house on that turn. */
export const lordThen = (game: Pick<Game, 'falls' | 'neighbours'> & Partial<Pick<Game, 'house'>>, house: HouseId, turn: number): LordId => { const f = fallOf(game, house); return f && turn <= f.turn ? f.who : neighbourAt(game.neighbours, house)!.who; };
const nameUnder = (who: LordId, house: HouseId): string => houseName({ neighbours: { neighbours: [{ house, who, feeling: 0 }] } }, house);

/** Something went badly wrong for a house this season. Raids and wars call this. One is enough to make the season a bad one, and it never brings a house down by itself. */
export const troubleFor = (game: Game, house: HouseId, why: WoeId = 'trouble'): Game => (game.falls.woes.some((w) => w.house === house && w.why === why) ? game : set(game, { woes: [...game.falls.woes, { house, why }] }));

// ── The end of a season ────────────────────────────────────────────────────

/** Everything that went wrong for a house this season. */
export function woesOf(game: Game, house: HouseId): WoeId[] {
  const { season, week } = game.house, began = turnOf(game.house) - week + 1, table = game.stages.past.find((p) => p.season === season)?.table.filter((r) => r.house !== game.house.colours) ?? [], { mine } = game.claims;
  const has: Readonly<Record<WoeId, boolean>> = {
    broke: game.houses.moves.some((m) => m.what === 'broke' && m.house === house && m.turn >= began), last: table.slice(-T.bottom).some((r) => r.house === house),
    land: mine?.season === season && mine.won && mine.house === house, trouble: false,
  };
  return WOE_IDS.filter((id) => has[id] || game.falls.woes.some((w) => w.house === house && w.why === id));
}
/** Whether a house could change hands as this season ends: not too soon, not too close to the last one, and never twice. */
export function canFall(game: Game, house: HouseId): boolean {
  const { season } = game.house, last = game.falls.fell[game.falls.fell.length - 1], n = neighbourAt(game.neighbours, house);
  return season >= T.from && (!last || season - seasonAt({ ...dayOf(game.house), turn: last.turn }) >= T.apart) && n !== undefined && heirTo(n.who) !== null;
}
const down = ({ step }: Standing): Standing['step'] => STEP_IDS[Math.min(STEP_IDS.length - 1, STEP_IDS.indexOf(step) + 1)]!;
const up = ({ step }: Standing): Standing['step'] => STEP_IDS[Math.max(0, STEP_IDS.indexOf(step) - 1)]!;

/** Every house's season is added up. At most one falls: the one with the most gone wrong. */
function reckon(start: Game): Game {
  const { season } = start.house, at: Partial<Record<HouseId, Standing>> = {};
  let game = start;
  const all = rivalsOf(start).map(({ house }) => ({ house, was: standingOf(start, house), why: woesOf(start, house), helped: start.falls.lent.some((l) => l.house === house && l.season === season) })).map((h) => ({ ...h, bad: h.why.length > (h.helped ? 1 : 0) }));
  const falls = all.filter((h) => h.bad && h.was.step === 'shaky' && canFall(start, h.house)).sort((a, b) => b.why.length - a.why.length)[0]?.house;
  for (const { house, was, why, bad } of all) {
    if (house === falls) continue;
    const step = bad ? down(was) : up(was), name = houseName(start, house), said = woesText(why);
    if (step !== 'steady') at[house] = { step, why: bad ? why : [] };
    if (bad) game = news(game, step === was.step ? W.news.holds(name, said) : step === 'shaky' ? W.news.shaky(name, said) : W.news.stretched(name, said));
    else if (step !== was.step) game = news(game, W.news.up(name, step));
  }
  // Last season's loans come back, or don't.
  const due = start.falls.lent.filter((l) => l.season < season);
  for (const { house } of due) game = house === falls ? news(game, W.lend.gone(houseName(start, house))) : { ...game, house: change(game.house, { crowns: T.loan.back }, W.lend.back(houseName(start, house))) };
  game = set(game, { at, woes: [], lent: start.falls.lent.filter((l) => l.season >= season && l.house !== falls) });
  return falls ? topple(game, falls) : game;
}

// ── The fall ───────────────────────────────────────────────────────────────

/** Whether it was your doing: you took land from them lately. */
export const pushedBy = ({ claims, house: h }: Pick<Game, 'claims' | 'house'>, house: HouseId): boolean => claims.took.some((t) => t.house === house && seasonsSince(t.turn, dayOf(h)) < T.pushed);

/** A house changes hands. One rider stays with the new lord, the best of the rest comes to your gate, and the others look for work. */
export function topple(start: Game, house: HouseId): Game {
  const turn = turnOf(start.house), old = neighbourAt(start.neighbours, house)!, heir = heirTo(old.who), was = houseName(start, house), pushed = pushedBy(start, house);
  if (!heir) return start;
  // The letters on your table from them are from nobody now.
  let game: Game = { ...start, neighbours: { ...start.neighbours, neighbours: start.neighbours.neighbours.map((n) => (n.house === house ? { house, who: heir, feeling: 0 } : n)), post: start.neighbours.post.filter((p) => p.house !== house) } };
  game = set(game, { fell: [...game.falls.fell, { house, turn, who: old.who, pushed }] });
  game = { ...game, house: note(game.house, { what: 'fell', text: W.fell.line(was, lordOf(old.who).name, houseName(game, house), lordOf(heir).name) }) };

  let gained = 0;
  if (pushed && !game.house.turnedOut) while (gained < T.gains && plotsOf(game.house.land, 'you').length < LAND.start.length + LAND.order.length) { const next = landFrom(game, house, 'fall'); if (!next) break; game = next; gained++; }
  if (gained) game = news(game, W.fell.pushed(gained));
  game = { ...game, house: topUpLand(game.house, house, T.plots) };

  // Nobody takes on somebody who is stopping, and whoever is under the Masked Stranger's mask can't be sent anywhere.
  const riders = rivalsOf(game).find((h) => h.house === house)!.riders, { who: masked } = game.stranger, { notices } = game.ageing, best = [...riders].filter((r) => r.id !== masked && !(r.id in notices)).sort((a, b) => b.overall - a.overall);
  // Anybody who used to be yours finds another house instead, and takes what happened between you with them: the board would forget it.
  const asks = best.length > 1 ? best.find((r) => r.look.face && !r.yours) ?? null : null, stays = riders.find((r) => r.id === masked) ?? best.find((r) => r !== asks) ?? riders[0]!;
  const { state, gone } = scatter(game.houses, house, { stays: stays.id, asks: asks?.id ?? null, purse: T.purse }, turn, game.house.season);
  game = farewell({ ...game, houses: state }, gone).game;
  if (!asks?.look.face) return game;
  const { style: __, yours: ___, move: ____, look, ...rest } = asks, recruit: Recruit = { ...rest, look: { ...look, face: asks.look.face } };
  return news({ ...game, hiring: { ...game.hiring, candidates: [...game.hiring.candidates, { recruit, weeksLeft: T.waits + 1, since: turn + 1 }] } }, W.fell.asks(asks.title, was));
}

// ── What you can do about it ───────────────────────────────────────────────

/** Why you can't lend to this house, or null. */
export function whyNotLend(game: Game, house: HouseId): string | null {
  if (standingOf(game, house).step === 'steady') return W.lend.no.fine;
  if (game.falls.lent.some((l) => l.house === house && l.season === game.house.season)) return W.lend.no.done;
  return game.house.crowns < T.loan.crowns ? `${T.loan.crowns} crowns, and you have ${game.house.crowns}` : null;
}
/** Lend a house enough to get through one thing going wrong. */
export function lendTo(game: Game, house: HouseId): Done {
  const message = whyNotLend(game, house);
  if (message) return { ok: false, message };
  const paid = spend(game.house, T.loan.crowns, W.lend.paid(houseName(game, house)));
  if (!paid.ok) return paid;
  const { books } = game.houses, b = books[house]!;
  const lent = set({ ...game, house: paid.house, neighbours: warm(game.neighbours, house, T.loan.feeling), houses: { ...game.houses, books: { ...books, [house]: { ...b, purse: b.purse + T.loan.crowns } } } }, { lent: [...game.falls.lent, { house, season: game.house.season, crowns: T.loan.crowns }] });
  return { ok: true, game: news(lent, W.lend.news(lordAt(game, house)!.name)) };
}

// ── Whoever lost it ────────────────────────────────────────────────────────

/** Somebody who has lost their house and hasn't been to see you yet, once it is time. */
export function exileNow(game: Pick<Game, 'falls' | 'house'>): Fallen | null {
  const now = turnOf(game.house);
  return game.falls.fell.find((f) => !f.came && now - f.turn >= T.exile.from && now - f.turn <= T.exile.until) ?? null;
}
/** Whoever came last, or is here now. */
export const lastExile = (game: Pick<Game, 'falls' | 'house'>): Fallen | null => exileNow(game) ?? [...game.falls.fell].reverse().find((f) => f.came) ?? null;
export const exileCame = (game: Game): Game => { const f = exileNow(game); return f ? set(game, { fell: game.falls.fell.map((o) => (o === f ? { ...o, came: true as const } : o)) }) : game; };
/** What they lost, by its old name. */
export const lostBy = ({ who, house }: Fallen): string => nameUnder(who, house);

const isHouse = (v: unknown): boolean => typeof v === 'string' && isHouseId(v), isCount = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 0, isWoe = (v: unknown): boolean => WOE_IDS.some((w) => w === v);
export const falls: System<Game, 'falls'> = {
  id: 'falls',
  // An older save starts with everybody steady.
  fresh: () => ({ at: {}, woes: [], lent: [], fell: [] }),
  check: (v) => (isRecord(v) ? firstProblem(
    [isRecord(v.at) && Object.entries(v.at).every(([id, s]) => isHouse(id) && isRecord(s) && STEP_IDS.some((o) => o === s.step) && Array.isArray(s.why) && s.why.every(isWoe)), 'a house is standing on nothing'],
    [Array.isArray(v.woes) && v.woes.every((w) => isRecord(w) && isHouse(w.house) && isWoe(w.why)), 'some trouble belongs to nobody'],
    [Array.isArray(v.lent) && v.lent.every((l) => isRecord(l) && isHouse(l.house) && isCount(l.season) && isCount(l.crowns)), 'a loan makes no sense'],
    [Array.isArray(v.fell) && v.fell.every((f) => isRecord(f) && isHouse(f.house) && isCount(f.turn) && typeof f.who === 'string' && lordOf(f.who as LordId) !== undefined && typeof f.pushed === 'boolean'), 'a fallen house makes no sense'],
  ) : 'not an object'),
  steps: [{ id: 'falls', when: 'season', run: (game, { lastOfSeason }) => (lastOfSeason ? reckon(game) : game) }],
};
