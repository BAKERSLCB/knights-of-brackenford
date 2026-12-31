// The house's book. Write the result when it is paid, and the likeness when somebody leaves.
// The normal record on a knight is still the authority for a lifetime of jousts, including old saves.
import { isHouseId, STAT_IDS, type Figure, type HouseId } from '../../art/knights';
import { hang, HALL_WORDS, HOOKS, inService, RECENT_RIVALS, total, type Entry, type HallState, type Likeness, type Parted, type SeasonRow } from '../hall';
import { knightIn, seasonAt, turnOf, type HouseKnight, type JoustRecord } from '../house';
import { ORDERS } from '../people';
import { questDef } from '../quests';
import { isPassing, textOf, type Competition, type CompetitionResult } from '../tourney';
import { asSeen } from './hats';
import { isRecord, type System } from './system';
import type { Game } from './systems';

export type { HallState } from '../hall';

type Sitter = Figure & Pick<HouseKnight, 'name' | 'title' | 'byname'>;
function portrait({ name, title, byname, look, mount, traits }: Sitter, colours: HouseId, record: JoustRecord): Likeness {
  return { name, title, ...(byname && { byname }), colours, figure: { look, mount, ...(traits && { traits }) }, record };
}

/** Recover only what is still written down. A season total does not tell us who won it. */
export function earlierHall(game: Game): Game {
  const { house, hall } = game, { colours } = house, book = { ...hall.book };
  for (const { riders } of game.houses.houses) for (const r of riders) {
    if (r.yours && !knightIn(house, r.id)) book[r.id] = { years: [], departed: { ...portrait(r, colours, r.yours.record), turn: r.yours.since, how: 'left' } };
  }
  for (const { knight, since } of game.contracts.free) {
    if (!knightIn(house, knight.id)) book[knight.id] = { years: [], departed: { ...portrait(knight, colours, knight.record), turn: since, how: 'left' } };
  }
  // The coach and the cottage remember a face, even when nobody still has the tournament cards.
  function retired({ id, name, title, figure }: { id: string; name: string; title: string; figure: Figure }, turn: number): void {
    if (turn > 0 && !knightIn(house, id)) book[id] = { years: [], departed: {
      name, title, colours, turn, how: 'retired', ...(figure?.look && figure.mount && { figure }),
    } };
  }
  if (game.pages.coach) retired(game.pages.coach, game.pages.coach.since - 1);
  for (const k of game.brings.old) if (k.from === null && k.since !== null) retired(k, k.since);
  // A newly saved supper can still have last night's retirees sitting at the table.
  for (const { knight: k } of game.longTable.night?.nominees ?? []) {
    if (!knightIn(house, k.id) && house.lastWeek?.lines.some((l) => l.what === 'retired' && l.knightId === k.id)) {
      book[k.id] = { years: [], departed: { ...portrait(k, colours, k.record), how: 'retired', turn: turnOf(house) - 1 } };
    }
  }
  for (const { id, name, title, byname, turn, figure, line } of game.delve.graves ?? []) {
    const usable = figure?.look && figure.mount;
    book[id] = { years: [], departed: { name, title: title || name, ...(byname && { byname }), turn, ...(usable && { figure }), colours, line, how: 'lost' } };
  }
  return Object.keys(book).length ? { ...game, hall: { ...hall, book } } : game;
}

/** This is part of finish(). No morning or screen can count the same card again. */
export function enterResult(game: Game, c: Competition, result: CompetitionResult): Game {
  const { house, hall } = game, book = { ...hall.book };
  for (const { knightId: id, place } of result.finishes) {
    const earned = result.record[id];
    if (!earned || !knightIn(house, id)) continue;
    const bouts = earned.ridden ? c.bouts.filter((b) => b.left === id || b.right === id) : [];
    const falls = bouts.filter((b) => b.fallen === id).length;
    // Walkovers stay in the official tally. Nobody met the other knight in the lists.
    const foes = bouts.filter((b) => b.by !== 'walkover').map((b) => b.left === id ? b.right : b.left).filter((foe) => !c.mine.includes(foe) && !isPassing({ id: foe }));
    const rivals = [...new Set([...foes.reverse(), ...book[id]?.rivals ?? []])].slice(0, RECENT_RIVALS);
    const year = inService(book[id], house.season, (row) => ({
      ...row, starts: row.starts + 1, firsts: row.firsts + Number(place === 1),
      ridden: row.ridden + earned.ridden, won: row.won + earned.won, unhorsings: row.unhorsings + earned.unhorsings, falls: row.falls + falls,
      ...(place === 1 && result.competition === 'grand' ? { grand: true as const } : {}),
      ...(place === 1 && (!row.tale || result.competition === 'grand') ? { tale: HALL_WORDS.won(textOf(c.offer).title) } : {}),
    }));
    book[id] = rivals.length ? { ...year, rivals } : year;
  }
  return { ...game, hall: { ...hall, book } };
}

/** Give even a quiet season its line. Read the diary while it is still open, before retirement. */
function writeWeek(game: Game): Game {
  const { house, quests, hall } = game, { rides: _, ...kept } = hall, book = { ...hall.book };
  const champions = house.diary.lines.some((l) => l.what === 'champions');
  for (const { id } of house.knights) {
    const plume = house.diary.lines.some((l) => l.what === 'plumeWon' && l.knightId === id);
    const deed = quests.news.find((n) => n.kind === 'returned' && n.success && n.party.some((k) => k.id === id));
    const tale = deed?.kind === 'returned' ? questDef(deed.questId).title : undefined;
    book[id] = inService(book[id], house.season, plume || champions || tale ? (row) => ({
      ...row, ...(plume && { plume: true as const }), ...(champions && row.starts ? { champions: true as const } : {}),
      ...(tale && !row.tale ? { tale: HALL_WORDS.completed(tale) } : {}),
    }) : undefined);
  }
  return { ...game, hall: { ...kept, book } };
}

/** Run only for people who actually left. An overdue knight still on an errand has no farewell yet. */
export function closeService(now: Game, before: Game, gone: readonly HouseKnight[], how: Parted): Game {
  if (!gone.length) return now;
  const { house } = before, { hall } = now, book = { ...hall.book }, rides = { ...hall.rides };
  for (const k of gone) {
    const { id, order, stats, move } = k, sitter = portrait(asSeen(before, k), house.colours, k.record);
    const line = how === 'lost' && now.delve.graves?.find((g) => g.id === id)?.line;
    const { years } = inService(book[id], house.season);
    book[id] = { years, ...(how !== 'lost' && book[id]?.rivals && { rivals: book[id].rivals }), departed: { ...sitter, turn: turnOf(house), how, ...(line && { line }) } };
    if (how === 'retired') rides[id] = { order, stats, ...(move && { move }) };
  }
  return { ...now, hall: { ...hall, book, ...(Object.keys(rides).length && { rides }) } };
}

export interface CareerPage extends Likeness {
  id: string;
  years: readonly SeasonRow[];
  counted: SeasonRow;
  /** The house can vote after the knight has already retired. */
  awards: readonly number[];
  departed?: Pick<NonNullable<Entry['departed']>, 'how' | 'turn' | 'line'>;
  /** Lifetime totals survive, but some individual results or seasons are missing. */
  partial: boolean;
}

/** Live knights are drawn from the roster. This also covers a signing before the week has turned. */
export function careerPage(game: Game, id: string): CareerPage | null {
  const { house, hall } = game, k = knightIn(house, id), filed = hall.book[id], departed = k ? undefined : filed?.departed;
  const sitter = k ? portrait(asSeen(game, k), house.colours, k.record) : departed;
  const honours = game.longTable.honours.filter((h) => h.id === id), awards = honours.map((h) => h.season);
  if (!sitter) {
    // An older award may be the only evidence of their service. Don't invent a face or a departure.
    const name = honours[0]?.name;
    return name ? { id, name, title: name, colours: house.colours, years: [], counted: total([]), awards, partial: true } : null;
  }
  const years = k ? inService(filed, house.season).years : filed!.years;
  const counted = total(years), first = years[0]?.season;
  const partial = !first || (hall.since > 1 && first <= seasonAt({ short: house.short, turn: hall.since }))
    || !!sitter.record && counted.ridden !== sitter.record.ridden;
  if (!departed) return { ...sitter, id, years, counted, awards, partial };
  const { turn, how, line, ...likeness } = departed;
  return { ...likeness, id, years, counted, awards, departed: { turn, how, ...(line && { line }) }, partial };
}
export function careers(game: Game): CareerPage[] {
  const ids = new Set([...game.house.knights.map((k) => k.id), ...Object.keys(game.hall.book), ...game.longTable.honours.map((h) => h.id)]);
  return [...ids].flatMap((id) => careerPage(game, id) ?? []);
}

/** Hang, replace or take down. The book itself is shared untouched. */
export function setPortrait(game: Game, id: string, replace?: string): Game {
  if (!careerPage(game, id)) return game;
  const { hall } = game, wall = hang(hall.wall, id, replace);
  return wall === hall.wall ? game : { ...game, hall: { ...hall, wall } };
}
export function takeDown(game: Game, id: string): Game {
  const { hall } = game;
  return hall.wall.includes(id) ? { ...game, hall: { ...hall, wall: hall.wall.filter((o) => o !== id) } } : game;
}

const count = (n: unknown) => Number.isSafeInteger(n) && (n as number) >= 0;
const turn = (n: unknown) => count(n) && n !== 0;
const words = (ids: unknown): ids is string[] => Array.isArray(ids) && ids.every((id) => typeof id === 'string' && !!id) && new Set(ids).size === ids.length;
const record = (v: unknown): v is Record<string, unknown> => isRecord(v) && count(v.ridden) && count(v.won) && count(v.unhorsings) && Number(v.won) <= Number(v.ridden) && Number(v.unhorsings) <= Number(v.won);
function soundEntry(v: unknown): boolean {
  if (!isRecord(v) || !Array.isArray(v.years) || !v.years.every((r, i, rows) => record(r) && turn(r.season) && (!i || Number(r.season) > rows[i - 1].season) &&
      count(r.starts) && count(r.firsts) && Number(r.firsts) <= Number(r.starts) && count(r.falls) && Number(r.falls) <= Number(r.ridden)
      && [r.plume, r.champions, r.grand].every((f) => f === undefined || f === true) && (r.tale === undefined || typeof r.tale === 'string'))) return false;
  if (v.rivals !== undefined && (!words(v.rivals) || v.rivals.length > RECENT_RIVALS)) return false;
  const d = v.departed;
  return d === undefined || (isRecord(d) && turn(d.turn) && ['retired', 'sold', 'left', 'lost'].includes(String(d.how)) &&
    typeof d.name === 'string' && typeof d.title === 'string' && (d.byname === undefined || typeof d.byname === 'string') &&
    (d.line === undefined || typeof d.line === 'string') && typeof d.colours === 'string' && isHouseId(d.colours)
    && ((d.figure === undefined && (d.how === 'lost' || d.how === 'retired')) || (isRecord(d.figure) && isRecord(d.figure.look) && isRecord(d.figure.mount) && (d.figure.traits === undefined || Array.isArray(d.figure.traits))))
    && (d.record === undefined || record(d.record)));
}

export const hall: System<Game, 'hall'> = {
  id: 'hall',
  fresh: (house): HallState => ({ since: turnOf(house), book: {}, wall: [] }),
  check(v) {
    if (!isRecord(v) || !turn(v.since) || !isRecord(v.book) || !Object.values(v.book).every(soundEntry)) return 'a career is unreadable';
    if (!words(v.wall) || v.wall.length > HOOKS) return 'two portraits on one hook';
    if (v.rides !== undefined && (!isRecord(v.rides) || !Object.values(v.rides).every((r) => isRecord(r) && ORDERS.some((o) => o === r.order)
      && (r.move === undefined || typeof r.move === 'string') && isRecord(r.stats) && STAT_IDS.every((s) => Number.isFinite((r.stats as Record<string, unknown>)[s]))))) return 'a farewell has lost a rider';
    return null;
  },
  steps: [{ id: 'hall', when: 'season', run: writeWeek }],
  screens: [{ id: 'hall', label: 'Hall of Legends', load: () => import('../ui/screens/hall') }],
};
