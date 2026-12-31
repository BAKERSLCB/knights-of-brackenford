// src/knights/game/pages.ts — pages in the house game: a child who asks, whoever you give them to, the day they can ride, and the one
// retired knight who stays to coach. What a week does for somebody is src/knights/pages/, with the numbers and the words.
import { STAT_IDS } from '../../art/knights';
import { taughtBy } from '../captain';
import { mainWeeks } from '../court';
import { atHome, bedsIn, change, dayOf, endOf, giveStat, hiredKnight, knightIn, note, startOf, turnOf, WAGES, weekFor, aboveGround, downTheHole, type HouseKnight, type Moment } from '../house';
import { BOOKS } from '../delve';
import { FAMILIES, GROWING_WORDS } from '../families';
import { hasRoom } from '../keep';
import { LOYALTY } from '../loyalty';
import { canCoach, COACH, coachOf, grown, isGood, makeChild, PAGE_WORDS as W, PAGES, teacherOf, weekWith, type Coach, type Page, type PagesState, type Raised, type Teacher } from '../pages';
import { learns, trait, type Recruit } from '../people';
import { diceFor } from '../quests/dice';
import { remembered } from './below';
import { retiring } from './ageing';
import { isOpen } from './opening';
import { keepWord } from './promises';
import { grewUpAs, hasAsked, nextToAsk, pageIdOf } from './souls';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

type Done = { ok: true; game: Game } | { ok: false; message: string };
const set = (game: Game, change: Partial<PagesState>): Game => ({ ...game, pages: { ...game.pages, ...change } });
const news = (game: Game, text: string, knightId?: string): Game => ({ ...game, house: note(game.house, { what: 'news', text, ...(knightId ? { knightId } : {}) }) });
const no = (message: string): Done => ({ ok: false, message });

// ── Beds, and who teaches whom ─────────────────────────────────────────────

export const pageBeds = (game: Pick<Game, 'keep'>): number => PAGES.beds + (hasRoom(game.keep, 'pages') ? PAGES.loft : 0);
export const pageIn = (game: Pick<Game, 'pages'>, id: string): Page | undefined => game.pages.here.find((p) => p.who.id === id);
/** The pages and the coach eat too. */
export const pageMouths = ({ pages }: Pick<Game, 'pages'>): number => pages.here.length + (pages.coach ? 1 : 0);

/** Anybody here by this id who could teach, or null. */
export function teacherIn(game: Pick<Game, 'house' | 'pages'>, id: string | null): Teacher | null {
  const { coach } = game.pages, k = id === null ? undefined : knightIn(game.house, id);
  return k ? teacherOf(k) : coach && coach.id === id ? coach : null;
}
/** Whom this one is teaching. Nobody teaches two. */
export const pageOf = (game: Pick<Game, 'pages'>, teacher: string): Page | undefined => game.pages.here.find((p) => p.teacher === teacher);
/** Everybody who could take on a page today: those who have said they want one, or been promised one, then the best at what they do. */
export function teachersFree(game: Game): Teacher[] {
  const keen = (id: string): number => { const k = knightIn(game.house, id); return k ? Number(k.promise?.id === 'pupil') * 2 + Number(k.loyalty.wants === 'pupil') : 0; };
  return [...aboveGround(game.house).map((k) => k.id), ...(game.pages.coach ? [game.pages.coach.id] : [])].filter((id) => !pageOf(game, id)).map((id) => teacherIn(game, id)!)
    .sort((a, b) => keen(b.id) - keen(a.id) || b.best - a.best);
}

/** Give a page to somebody to teach, or to nobody. */
export function giveTo(game: Game, pageId: string, teacher: string | null): Done {
  if (!pageIn(game, pageId)) return no(W.refuses.noPage);
  if (teacher !== null && !teacherIn(game, teacher)) return no(W.refuses.stranger);
  if (teacher !== null && downTheHole(game.house, teacher)) return no(BOOKS.errand);
  const has = teacher === null ? undefined : pageOf(game, teacher);
  if (has && has.who.id !== pageId) return no(W.refuses.teaches(has.who.name));
  const given = set(game, { here: game.pages.here.map((p) => (p.who.id === pageId ? { ...p, teacher } : p)) });
  return { ok: true, game: teacher === null ? given : keepWord(given, teacher, 'pupil') };
}
/** The child at court gets a bed, and somebody to learn from if you say who. */
export function takeInPage(game: Game, teacher: string | null): Game {
  const { asking, here } = game.pages;
  if (!asking || here.length >= pageBeds(game)) return game;
  const come = set(game, { asking: null, here: [...here, { who: asking, xp: 0, teacher: null, lessons: [], since: turnOf(game.house) }] }), given = teacher === null ? null : giveTo(come, asking.id, teacher);
  return given?.ok ? given.game : come;
}
export const turnAwayPage = (game: Game): Game => set(game, { asking: null });
export const sendHome = (game: Game, pageId: string): Game => set(game, { here: game.pages.here.filter((p) => p.who.id !== pageId) });

/** The last turn of the season they turn sixteen as it ends. They can ride from the next one. */
export const ridesAfter = (game: Pick<Game, 'house'>, { who }: Page): number => endOf(game.house, game.house.season + Math.max(0, PAGES.rides - who.age - 1));
export const oldEnough = ({ who }: Page): boolean => who.age >= PAGES.rides;

// ── Everybody who grew up here ─────────────────────────────────────────────

export const raisedHere = (game: Pick<Game, 'pages'>, id: string): Raised | undefined => game.pages.raised.find((r) => r.id === id);
/** Those of this teacher's who ride now, or did. */
export const pupilsOf = (game: Pick<Game, 'pages'>, teacher: string): Raised[] => game.pages.raised.filter((r) => r.by?.id === teacher);
/** Whether somebody they taught is good now, which is all some knights want. */
export const raisedWell = (game: Pick<Game, 'house' | 'pages'>, { id }: Pick<HouseKnight, 'id'>): boolean => pupilsOf(game, id).some((r) => { const k = knightIn(game.house, r.id); return k !== undefined && isGood(k); });

/** They can ride, and there is a bed: one of yours from the first week they do. */
function rides(game: Game, p: Page, from: number): Game {
  const { house } = game, { who, by, trait: got } = grown(p, diceFor(house.seed, from, `page:rides:${p.who.id}`)), joined = hiredKnight(who, { ...dayOf(house), turn: from }, PAGES.signs, 'raised');
  const knights = by ? taughtBy([...house.knights, joined], joined.id, by.id, from) : [...house.knights, joined];
  const raised: Raised = { id: joined.id, name: joined.name, by: by && { id: by.id, name: by.name }, turn: from, ...(got ? { trait: got } : {}) };
  const next = set({ ...game, house: { ...house, knights } }, { here: game.pages.here.filter((o) => o !== p), raised: [...game.pages.raised, raised] });
  const home = grewUpAs(joined.id);
  return { ...next, house: note(next.house, { what: 'knighted', knightId: joined.id, text: home ? W.ridesHome(joined.title, FAMILIES[home.family].name, by?.name ?? null) : W.rides(joined.name, by?.name ?? null, got && trait(got).name) }) };
}

// ── The coach ──────────────────────────────────────────────────────────────

/** Why this knight can't be asked to stay as coach, or null. */
export function whyNotCoach(game: Game, id: string): string | null {
  const k = knightIn(game.house, id);
  if (!k) return W.refuses.stranger;
  if (downTheHole(game.house, id)) return BOOKS.errand;
  if (!retiring(game, id)) return W.refuses.notRetiring(k.name);
  if (k.loyalty.now < LOYALTY.from.content) return W.refuses.sour(k.name);
  return game.brings.old.some((o) => o.id === id) ? W.refuses.cottage(k.name) : null;
}
/** What they would be like as a coach, if they stopped today. */
export const asCoach = (game: Game, k: HouseKnight): Coach => coachOf(k, turnOf(game.house));
/** They will stay when they stop. Whoever was going to instead is going home after all. */
export function stayAsCoach(game: Game, id: string): Done {
  const message = whyNotCoach(game, id);
  return message ? no(message) : { ok: true, game: set(game, { staying: asCoach(game, knightIn(game.house, id)!) }) };
}
export const letCoachGo = (game: Game): Game => (game.pages.coach ? news(set(game, { coach: null, pupil: null }), W.coachGoes(game.pages.coach.name)) : game);
export const chooseCoached = (game: Game, id: string | null): Game => set(game, { pupil: id !== null && knightIn(game.house, id) ? id : null });

/** Whom the coach sees this week: whoever you chose, or else whoever at home has the most left to learn from them. */
export function coachedNow(game: Game): HouseKnight | null {
  const { coach, pupil } = game.pages;
  if (!coach?.paid || game.house.owed) return null;
  const could = atHome(game.house).filter((k) => learns(k.age) && canCoach(coach, k)), room = (k: HouseKnight): number => Math.min(k.ceilings[coach.stat], coach.best) - k.stats[coach.stat];
  return could.find((k) => k.id === pupil) ?? [...could].sort((a, b) => room(b) - room(a))[0] ?? null;
}

// ── The week ───────────────────────────────────────────────────────────────

function lessons(start: Game, { turn }: Moment): Game {
  let game = start;
  const { house, pages: { coach } } = game, k = coachedNow(game), home = new Set(atHome(house).map((o) => o.id));
  if (k && coach) game = { ...game, house: giveStat(house, k.id, coach.stat, Math.min(COACH.points, coach.best - k.stats[coach.stat]), W.lesson(coach.name)) };
  // Nobody teaches a house that owes them money.
  if (house.owed) return game;
  return set(game, { here: game.pages.here.map((p) => {
    const by = p.teacher !== null && (home.has(p.teacher) || coach?.id === p.teacher) ? teacherIn(start, p.teacher) : null;
    return weekWith(p, by, diceFor(house.seed, turn, `page:${p.who.id}`));
  }) });
}

/** After everybody else has been paid, if there is anything left. */
function payCoach(game: Game): Game {
  const { house, pages: { coach } } = game;
  if (!coach) return game;
  const paid = !house.owed && house.crowns - WAGES.leave >= coach.pay;
  const next = set(game, { coach: { ...coach, paid } });
  return paid ? { ...next, house: change(house, { crowns: -coach.pay }, W.coachPay(coach.name), 'wages') } : news(next, W.coachUnpaid(coach.name));
}

/** Whoever has stopped riding becomes the coach. Anybody who left some other way doesn't. */
function newCoach(game: Game, turn: number): Game {
  const { staying, coach } = game.pages, k = staying && knightIn(game.house, staying.id);
  if (!staying) return game;
  // As good as they are on their last day, not on the day they said so.
  if (k) return set(game, { staying: { ...asCoach(game, k), since: staying.since } });
  const retired = game.house.diary.lines.some((l) => l.what === 'retired' && l.knightId === staying.id);
  return retired ? news(set(coach ? letCoachGo(game) : game, { staying: null, coach: { ...staying, since: turn + 1 } }), W.coach(staying.name)) : set(game, { staying: null });
}

/** Birthdays, whoever has a bed to ride from, and whoever has lost their teacher. */
function weekOver(start: Game, { turn, lastOfSeason }: Moment): Game {
  let game = newCoach(set(start, { asking: null }), turn);
  if (lastOfSeason) game = set(game, { here: game.pages.here.map((p) => ({ ...p, who: { ...p.who, age: p.who.age + 1 } })) });
  for (const p of game.pages.here.filter(oldEnough)) {
    // Anybody a quest promised a bed was here first.
    if (game.house.knights.length + game.house.waiting.length < bedsIn(game.house)) game = rides(game, p, turn + 1);
    else if (lastOfSeason) game = news(game, W.noBed(p.who.name));
  }
  const lost = game.pages.here.filter((p) => p.teacher !== null && !teacherIn(game, p.teacher));
  if (!lost.length) return game;
  const told = lost.reduce((g, p) => news(g, W.lost(p.who.name, p.lessons.find((l) => l.id === p.teacher)?.name ?? null)), game);
  return set(told, { here: game.pages.here.map((p) => (lost.includes(p) ? { ...p, teacher: null } : p)) });
}

/** The turns a child comes to ask this season. Never the week of a main event, which has enough in it. */
function asksOn(game: Game): number[] {
  const { house } = game, loft = hasRoom(game.keep, 'pages'), main = mainWeeks(house);
  return PAGES.asks.flatMap(({ week, chance }) => {
    if (!loft && diceFor(house.seed, startOf(house, house.season), `page:asks:${week}`).next() >= chance) return [];
    let on = weekFor(house, week);
    while (main.includes(on)) on++;
    return [startOf(house, house.season) + on - 1];
  });
}
function morning(game: Game): Game {
  const { house, houses, pages } = game, turn = turnOf(house);
  if (house.turnedOut || !isOpen(game, 'pages') || pages.here.length >= pageBeds(game) || !asksOn(game).includes(turn)) return game;
  // Somebody from your own land comes before a stranger. The dice fall the same either way.
  const own = nextToAsk(game), next = own ? hasAsked(game, own.id) : game;
  return set(next, { asking: makeChild(diceFor(house.seed, turn, 'page:who'), [...house.knights, ...house.waiting, ...remembered(game).map(({ name, byname, figure }) => ({ name, ...(byname ? { byname } : {}), look: figure?.look ?? {}, mount: figure?.mount ?? {} } as HouseKnight)), ...houses.houses.flatMap((h) => h.riders)], pages.here.map((p) => p.who), own ? { ...own.soul.grows!, id: pageIdOf(own.id), age: own.age, skin: own.soul.look.skin ?? 'fair', long: own.soul.look.long === true, background: `${GROWING_WORDS.of(FAMILIES[own.family])} ${own.soul.job}.` } : undefined) });
}

// ── Saving ─────────────────────────────────────────────────────────────────

const isTurn = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 0;
const isWords = (v: unknown): boolean => Array.isArray(v) && v.every((t) => typeof t === 'string');
const isStats = (v: unknown): boolean => isRecord(v) && STAT_IDS.every((s) => Number.isFinite(v[s]));
const isIdOrNull = (v: unknown): boolean => v === null || typeof v === 'string';
const isChild = (v: unknown): v is Recruit => isRecord(v) && typeof v.id === 'string' && typeof v.name === 'string' && typeof v.title === 'string' && Number.isInteger(v.age) && isStats(v.stats) && isStats(v.ceilings) && isRecord(v.look) && isRecord(v.mount) && isWords(v.traits);
const isLessons = (v: unknown): boolean => isRecord(v) && typeof v.id === 'string' && typeof v.name === 'string' && isTurn(v.weeks) && isWords(v.traits);
const isPage = (v: unknown): boolean => isRecord(v) && isChild(v.who) && Number.isFinite(v.xp) && isIdOrNull(v.teacher) && Array.isArray(v.lessons) && v.lessons.every(isLessons) && isTurn(v.since);
const isCoach = (v: unknown): boolean => v === null || (isRecord(v) && typeof v.id === 'string' && typeof v.name === 'string' && typeof v.title === 'string' && isRecord(v.figure) && isWords(v.traits) && STAT_IDS.some((s) => s === v.stat) && Number.isFinite(v.best) && Number.isFinite(v.pay) && isTurn(v.since) && typeof v.paid === 'boolean');
const isRaised = (v: unknown): boolean => isRecord(v) && typeof v.id === 'string' && typeof v.name === 'string' && (v.by === null || (isRecord(v.by) && typeof v.by.id === 'string' && typeof v.by.name === 'string')) && isTurn(v.turn) && (v.trait === undefined || typeof v.trait === 'string');

/** A page with nobody to learn from, while somebody could teach them. */
const idle = (game: Game): Page | undefined => (teachersFree(game).length ? game.pages.here.find((p) => p.teacher === null) : undefined);

export const pages: System<Game, 'pages'> = {
  id: 'pages',
  fresh: () => ({ here: [], asking: null, coach: null, staying: null, pupil: null, raised: [] }),
  check: (v) => (isRecord(v) ? firstProblem([Array.isArray(v.here) && v.here.every(isPage), 'a page makes no sense'], [v.asking === null || isChild(v.asking), 'nobody knows who is asking'],
    [isCoach(v.coach) && isCoach(v.staying) && isIdOrNull(v.pupil), 'the coach makes no sense'], [Array.isArray(v.raised) && v.raised.every(isRaised), 'nobody knows who grew up here']) : 'not an object'),
  steps: [{ id: 'pages-lessons', when: 'training', run: lessons }, { id: 'pages-coach', when: 'wages', run: payCoach }, { id: 'pages', when: 'season', run: weekOver }],
  morning,
  screens: [{ id: 'pages', label: 'Pages and coach', when: (game) => isOpen(game, 'pages'), hello: 'pages',
    notice: (game) => { const p = idle(game); return p ? W.notice(p.who.name) : null; }, load: () => import('../ui/screens/pages') }],
};
