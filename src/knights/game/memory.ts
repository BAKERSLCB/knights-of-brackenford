// src/knights/game/memory.ts — what the house game writes in the long memory: main events, wages, exhaustion, promises, wishes
// granted, and knights who go. Writing a fact is also the only thing that moves a knight's loyalty, so every change has a reason.
// The record itself, and how to ask it things, is src/knights/memory/. What each fact does to loyalty is src/knights/loyalty/.
import { houseThen } from './falls';
import { isHouseId, type HouseId } from '../../art/knights';
import { feelingBetween } from '../bonds';
import { admirersOf, captainOf, lookUp, shared } from '../captain';
import { atHome, bonded, change, knightIn, letGo, note, startOf, turnOf, whereabouts, downTheHole, type HouseKnight, type Line, type WeekStep } from '../house';
import { BOOKS } from '../delve';
import { afterFacts, AMBITIONS, because, granted, LOYALTY, loyaltyWord, NEXT, TURNED, type AmbitionId } from '../loyalty';
import { involving, MAIN_EVENTS, newMemory, record, tell, type Us, WEIGHTS, type Fact, type Party } from '../memory';
import { answerLetter, type Answered, type LetterId } from '../neighbours';
import { FAMILIES, FAMILY_IDS } from '../families';
import { EARNED_NAMES } from '../people';
import { blowsIn, isPassing, type Competition, type CompetitionResult, type Offer } from '../tourney';
import { canEnter, finishedIn, onThisWeek, ratedFor, whyNot } from './competitions';
import { closeService } from './hall';
import { joinRivals, rivalsOf } from './houses';
import { heavy } from './legs';
import { brokenNews, brokenWord } from './promises';
import { raisedWell } from './pages';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

/** Your house, or these people in it. A family on your land goes in by its own id. */
export const ours = ({ house }: Game, ...people: string[]): Party => ({ house: house.colours, people });
const FAMILY_NAMES = FAMILY_IDS.map((id) => ({ id, name: FAMILIES[id].name }));
const say = (text: string, k: Pick<HouseKnight, 'name'>): string => text.split('{name}').join(k.name);

/**
 * Write these down, and let everybody they happened to feel it. Anything that ought to move a knight's loyalty goes through here:
 * give the fact a row in src/knights/loyalty/tuning.ts. `were` is the game with everybody still in it, for when one has just gone: whoever
 * looked up to them feels that too. Then whatever moved the captain, or somebody's hero, reaches whoever feels it with them.
 * With `died` they mourn as they would for anybody, but nobody left them, so nothing is written against whoever has gone.
 */
export function putOnRecord(game: Game, facts: readonly Omit<Fact, 'turn'>[], were: Game = game, { died = false } = {}): Game {
  const { house } = game, turn = turnOf(house), gone = were.house.knights === house.knights ? [] : were.house.knights.filter((k) => !knightIn(house, k.id));
  // A sale, release, walk-out or loss below. The long memory may forget it, the book of service must keep it.
  if (gone.length) game = closeService(game, were, gone, died ? 'lost' : facts.some((f) => f.what === 'sold') ? 'sold' : 'left');
  if (!facts.length) return game;
  const missed = gone.flatMap((k): Omit<Fact, 'turn'>[] => {
    const left = admirersOf(k.id, were.house.knights).filter((o) => knightIn(house, o.id)).map((o) => o.id);
    return left.length && !died ? [{ what: 'heroLeft', by: ours(game, k.id), to: ours(game, ...left), weight: WEIGHTS.heroLeft }] : [];
  });
  const move = (knights: readonly HouseKnight[], by: readonly Omit<Fact, 'turn'>[]): HouseKnight[] => {
    const dated = by.map((f) => ({ turn, ...f }));
    return knights.map((k) => { const loyalty = afterFacts(k.loyalty, k.id, dated, house.colours); return loyalty === k.loyalty ? k : { ...k, loyalty }; });
  };
  const first = [...facts, ...missed], mourning = house.knights.map((k) => (k.hero && gone.some((o) => o.id === k.hero!.id) ? { ...k, hero: { ...k.hero, gone: turn } } : k)), moved = move(mourning, first);
  const { knights: told, felt } = shared(moved, Object.fromEntries(moved.map((k, i) => [k.id, k.loyalty.now - house.knights[i]!.loyalty.now])));
  const then = felt.map(({ from, to, as, points }): Omit<Fact, 'turn'> => ({ what: 'felt', by: ours(game, from), to: ours(game, ...to), about: as, weight: Math.sign(points), points }));
  const knights = move(told, then), lines = knights.flatMap((k, i): Line[] => {
    const was = house.knights[i]!.loyalty.now, word = loyaltyWord(k.loyalty.now), text = TURNED[word];
    return text && k.loyalty.now < was && word !== loyaltyWord(was) ? [{ what: 'news', knightId: k.id, text: say(text, k) }] : [];
  });
  return { ...game, house: note({ ...house, knights }, ...lines), memory: record(game.memory, turn, [...first, ...then], [...FAMILY_NAMES, ...rivalsOf(game).flatMap((h) => h.riders), ...were.house.knights]) };
}

/** Whose house it is, and what every house was called when, for telling anything in the long memory. */
export const usIn = (game: Pick<Game, 'house' | 'falls' | 'neighbours'>): Us => ({ ...game.house, called: (house, turn) => houseThen(game, house, turn) });

export interface Reason { text: string; points: number; /** It was about what they wanted most, so it counted twice. */ double: boolean }
/** Why this knight is as loyal as they are, whatever moved it most first. */
export const whyLoyal = (game: Game, k: HouseKnight): Reason[] => because(game.memory, k.id, k.loyalty, game.house.colours)
  .map(({ fact, points, double }) => ({ text: tell(game.memory, fact, usIn(game), k.id), points, double }));

/** What this matters as a main event, or undefined if it isn't one. One held at your own place never is. */
const mainEvent = (o: Offer): (typeof MAIN_EVENTS)[Offer['competition']] => (o.hosted ? undefined : MAIN_EVENTS[o.competition]);

/** These knights were sent out Spent, whatever it was to. */
export const sentSpent = (game: Game, ids: readonly string[], about: string): Game =>
  (ids.length ? putOnRecord(game, [{ what: 'spent', by: ours(game), to: ours(game, ...ids), about, weight: WEIGHTS.spent }]) : game);

/** You gave this knight your word, and kept it or broke it. */
export const gaveWord = (game: Game, id: string, what: 'kept' | 'broke'): Game => putOnRecord(game, [{ what, by: ours(game), to: ours(game, id), weight: WEIGHTS[what] }]);

/** How your knights did at a main event, one fact each, and who was too tired to be at any. `finish` calls this once it has paid them. */
export function rememberResult(before: Game, { offer, entrants, mine }: Pick<Competition, 'offer' | 'entrants' | 'mine'>, { finishes }: Pick<CompetitionResult, 'finishes'>): Game {
  const main = mainEvent(offer), game = sentSpent(before, entrants.filter((e) => e.legs === 'spent' && mine.includes(e.id)).map((e) => e.id), offer.competition);
  return main ? putOnRecord(game, finishes.filter((f) => main[f.place === 1 ? 'won' : 'lost']).map(({ knightId, place }) => {
    const what = place === 1 ? 'won' : 'lost';
    return { what, by: ours(game, knightId), to: ours(game), about: offer.competition, weight: main[what] };
  })) : game;
}

/** Everybody who went over the side of a chariot because of somebody else, if either of them was yours. Both crews remember it. `finish` calls this too. */
export function rememberCrashes(game: Game, c: Competition): Game {
  return putOnRecord(game, blowsIn(c).flatMap(({ what, on, by }): Omit<Fact, 'turn'>[] => (by && by.house !== on.house && [on.people[0]!, by.who].some((e) => c.mine.includes(e.id)) && ![on.people[0]!, by.who].some(isPassing)
    ? [{ what, by: { house: by.house, people: [by.who.id] }, to: { house: on.house, people: on.people.map((e) => e.id) }, about: c.offer.competition, weight: WEIGHTS[what] }] : [])));
}
/** What one of yours did for the other when they fought as a pair, once for each time. `finish` calls this too. */
export function rememberPair(game: Game, c: Competition): Game {
  return putOnRecord(game, (c.ties ?? []).flatMap((t): Omit<Fact, 'turn'>[] => {
    if (!t.aid) return [];
    const { by, on, how } = t.aid, about = c.offer.competition;
    return how === 'fetched' ? [{ what: 'wentBack', by: ours(game, by), to: ours(game, on), about, weight: WEIGHTS.wentBack }] : [{ what: 'leftThere', by: ours(game), to: ours(game, on), other: ours(game, by), about, weight: WEIGHTS.leftThere }];
  }));
}
/** The last time this knight went over the side because of somebody, in words, or null. */
export function crashOf(game: Game, id: string): string | null {
  const f = involving(game.memory, { person: id }).filter((x) => (x.what === 'thrown' || x.what === 'wrecked') && x.to.people.includes(id)).pop();
  return f ? tell(game.memory, f, usIn(game), id) : null;
}

/** The house before these knights set off, because who has a place in the Grand Tourney depends on who was there to take it. */
function beforeThey(went: readonly string[], game: Game): Game {
  const without = <T>(from: Readonly<Record<string, T>>): Record<string, T> => Object.fromEntries(Object.entries(from).filter(([id]) => !went.includes(id)));
  // At a stage of the tour, whoever was brought and only watched could have gone too, and so could whoever was left minding the land.
  const { trip } = game.stages, watched = Object.keys(game.house.busy).filter((id) => trip && game.house.busy[id]!.id === trip.stage), { party: _, ...open } = trip ?? {};
  return { ...game, stages: { ...game.stages, trip: trip && (open as typeof trip) }, house: { ...game.house, busy: Object.fromEntries(Object.entries(without(game.house.busy)).filter(([id]) => !watched.includes(id))), hurt: without(game.house.hurt) } };
}

/**
 * Whoever could have ridden in the main event and sat at home with nothing on. It counts when nobody was sent too, unless the house
 * couldn't have entered. Knights who were hurt, away, tired, uninvited or riding in something else weren't left out, and nor was
 * anybody who isn't among the few best for it.
 */
const leftOut: WeekStep<Game> = {
  // The memory is first in SYSTEMS, so this comes before the village's takings or anybody coming home can change who could have gone.
  id: 'memory-left-out', when: 'village', run: (game) => onThisWeek(game).reduce((g, offer) => {
    const main = mainEvent(offer), { running } = g.competitions;
    if (!main?.leftOut) return g;
    const went = running?.offer.id === offer.id ? running.mine : finishedIn(g, offer.id)?.finishes.map((f) => f.knightId);
    if (!went && !canEnter({ ...g, competitions: { ...g.competitions, running: null } }, offer)) return g;
    const then = beforeThey(went ?? [], g), rode = new Set([...g.competitions.ridden, ...(running ? [running] : [])].flatMap((c) => c.mine));
    const could = atHome(then.house).filter(({ id }) => (went?.includes(id) || (!rode.has(id) && !heavy(g.legs, id).legs)) && whyNot(then, offer, id) === null);
    // On rested legs, or whoever has just ridden would look worse for it.
    const rested = { ...then, legs: { tiredness: {} } }, best = could.sort((a, b) => ratedFor(rested, offer, b) - ratedFor(rested, offer, a)).slice(0, LOYALTY.goodEnough).map((k) => k.id);
    const sat = best.filter((id) => !went?.includes(id) && atHome(then.house).some((k) => k.id === id));
    return sat.length ? putOnRecord(g, [{ what: 'leftOut', by: ours(g), to: ours(g, ...sat), ...(went ? { other: ours(g, ...went) } : {}), about: offer.competition, weight: main.leftOut }]) : g;
  }, game),
};

/** A week that ended with wages owing, for everybody who was owed them. */
const unpaid: WeekStep<Game> = {
  id: 'memory-unpaid', when: 'wages', run: (game) => (game.house.owed ? putOnRecord(game, [{ what: 'unpaid', by: ours(game), to: ours(game, ...game.house.knights.map((k) => k.id)), weight: WEIGHTS.unpaid }]) : game),
};

/** Everybody who has been here for all of a season, as it ends. */
const served: WeekStep<Game> = {
  id: 'memory-served', when: 'season', run: (game, { lastOfSeason }) => {
    const stayed = lastOfSeason ? game.house.knights.filter((k) => k.joined <= startOf(game.house, game.house.season)).map((k) => k.id) : [];
    return stayed.length ? putOnRecord(game, [{ what: 'served', by: ours(game, ...stayed), to: ours(game), weight: WEIGHTS.served }]) : game;
  },
};

// ── What they want most ────────────────────────────────────────────────────

/** Things that are so or not so, whenever you look. Nobody can start to want one that is so already. */
const STANDING: Readonly<Partial<Record<AmbitionId, (game: Game, k: HouseKnight) => boolean>>> = {
  money: ({ house }, k) => house.knights.length > 1 && house.knights.every((o) => o === k || o.wage < k.wage),
  captaincy: ({ house }, k) => captainOf(house.knights) === k,
  pupil: raisedWell,
  name: (_, k) => EARNED_NAMES.some((n) => n.name === k.byname && k.namesAnswered?.includes(n.id)),
};
/** Things that happen, looked for as the week they happened in ends. */
const HAPPENS: Readonly<Partial<Record<AmbitionId, (game: Game, k: HouseKnight) => boolean>>> = {
  glory: ({ memory: m, house }, k) => m.facts.some((f) => f.turn === turnOf(house) && f.what === 'won' && f.about === 'grand' && f.by.people.includes(k.id)),
  company: ({ competitions: c, quests: q, house }, k) => [...c.ridden.map((r) => r.mine), ...q.out.map((e) => e.party.map((p) => p.id)), ...q.news.flatMap((n) => (n.kind === 'returned' ? [n.party.map((p) => p.id)] : []))]
    .some((went) => went.includes(k.id) && went.some((id) => { const o = knightIn(house, id); return o !== undefined && feelingBetween(k, o) === 'friends'; })),
};

/** Anybody who has got what they wanted says so, is yours a good deal more for it, and wants something else. */
const wishes: WeekStep<Game> = {
  id: 'memory-wishes', when: 'season', run: (start, { turn }) => start.house.knights.reduce((game, { id }) => {
    const k = knightIn(game.house, id)!, { wants } = k.loyalty;
    if (downTheHole(game.house, id) || !(STANDING[wants] ?? HAPPENS[wants])?.(game, k)) return game;
    const told = putOnRecord(game, [{ what: 'wish', by: ours(game, id), to: ours(game), about: wants, weight: WEIGHTS.wish }]), now = knightIn(told.house, id)!;
    const loyalty = granted(now, told.house.seed, turn, (Object.keys(STANDING) as AmbitionId[]).filter((a) => STANDING[a]!(told, now)));
    const house = { ...told.house, knights: told.house.knights.map((o) => (o === now ? { ...now, loyalty } : o)) };
    return { ...told, house: note(house, { what: 'news', knightId: id, text: `${say(AMBITIONS[wants].got, k)} ${NEXT(AMBITIONS[loyalty.wants].short)}` }) };
  }, start),
};

/** Who looks up to whom, a week on. It changes nobody's loyalty by itself. Anybody down the hole stays as they were, and nobody starts or stops looking up to them while they are there. */
const heroes: WeekStep<Game> = { id: 'memory-heroes', when: 'season', run: (game, { turn }) => {
  const { house } = game, down = (id: string | undefined): boolean => id !== undefined && downTheHole(house, id), now = lookUp(house.knights, turn);
  const as = now.knights.map((k, i) => { const was = house.knights[i]!; return down(k.id) || (k.hero?.id !== was.hero?.id && (down(k.hero?.id) || down(was.hero?.id))) ? was : k; });
  return { ...game, house: bonded(house, { knights: as, lines: now.lines.filter((l) => as.find((k) => k.id === l.knightId) === now.knights.find((k) => k.id === l.knightId)) }) };
} };

// ── Knights who go ─────────────────────────────────────────────────────────

/** Write down that a knight has gone, and that you had said they could stay, if you had. `were` is the game with them still in it. */
function wentAway(gone: Game, were: Game, id: string, fact: Omit<Fact, 'turn'>): Game {
  const k = knightIn(were.house, id), promised = k?.promise?.id === 'stay' ? k : null, next = putOnRecord(gone, [fact, ...(promised ? brokenWord(were, promised) : [])], were);
  return promised ? { ...next, house: note(next.house, { what: 'news', knightId: id, text: brokenNews(promised) }) } : next;
}

/** Send a knight on their way, and remember that you did. Screens use this, never `letGo`. */
export function sendAway(game: Game, id: string): { ok: true; game: Game } | { ok: false; message: string } {
  const gone = letGo(game.house, id);
  const knight = knightIn(game.house, id)!;
  // They look for another house, like anybody whose contract has run out, so you will meet most of them again.
  return gone.ok ? { ok: true, game: wentAway({ ...game, house: gone.house, contracts: { free: [...game.contracts.free, { knight, since: turnOf(game.house) }] } }, game, id, { what: 'letGo', by: ours(game), to: ours(game, id), weight: WEIGHTS.letGo }) } : gone;
}

/** Sell a knight to this house, there and then, wherever they are. The deal tent uses this, and so should anybody else who takes a bid. */
export function sellKnight(game: Game, id: string, to: HouseId, crowns: number, text: string): { ok: true; game: Game } | { ok: false; message: string } {
  const at = whereabouts(game.house, id);
  if (at.at === 'busy' && at.errand.kind === 'below') return { ok: false, message: `${BOOKS.errand}.` };
  if (at.at === 'busy' && at.errand.kind === 'delve') return { ok: false, message: 'They’re down the hole. Nobody can shake hands on it.' };
  // At a stage they are busy being there, and a sale is the one thing that gets them out of it.
  const { [id]: _, ...busy } = game.house.busy, k = knightIn(game.house, id), gone = letGo({ ...game.house, busy }, id);
  if (!gone.ok || !k) return gone.ok ? { ok: false, message: 'They don’t live here any more.' } : gone;
  const joined = joinRivals({ ...game, house: change(gone.house, { crowns }, text) }, k, to, crowns);
  return joined ? { ok: true, game: wentAway(joined.game, game, id, { what: 'sold', by: ours(game), to: ours(game, id), other: { house: to, people: [] }, weight: WEIGHTS.sold }) } : { ok: false, message: 'They have nowhere to put them.' };
}

/** Let a knight go after somebody they looked up to, because they asked to. They stay if they can't leave today. */
export function letFollow(game: Game, id: string, after: readonly string[]): Game {
  const gone = letGo(game.house, id), knight = knightIn(game.house, id);
  // They look for a house of their own, like anybody whose contract has run out (contracts.ts).
  return gone.ok && knight ? putOnRecord({ ...game, house: gone.house, contracts: { free: [...game.contracts.free, { knight, since: turnOf(game.house) }] } }, [{ what: 'followed', by: ours(game, id), to: ours(game, ...after), weight: WEIGHTS.followed }], game) : game;
}

/** Answer a neighbour's letter, and remember it if that sold them a knight. Screens use this, never `answerLetter`. */
export function answerPost(game: Game, letter: LetterId, choice: number): Answered<Game> {
  const post = game.neighbours.post.find((p) => p.letter === letter), done = answerLetter(game, letter, choice), id = post?.offer?.knightId, sold = id ? knightIn(game.house, id) : undefined;
  if (!done.ok || !post || !id || !sold || knightIn(done.game.house, id)) return done;
  // They really go there, and you will meet them again.
  return { ...done, game: wentAway(joinRivals(done.game, sold, post.house, post.offer!.crowns)?.game ?? done.game, game, id, { what: 'sold', by: ours(game), to: ours(game, id), other: { house: post.house, people: [] }, weight: WEIGHTS.sold }) };
}

const isParty = (p: unknown): boolean => isRecord(p) && isHouseId(p.house) && Array.isArray(p.people) && p.people.every((id) => typeof id === 'string');
// A kind this version doesn't know is left alone: it may be from a newer one.
const isFact = (f: unknown): boolean => isRecord(f) && typeof f.what === 'string' && Number.isInteger(f.turn) && (f.turn as number) >= 1 && isParty(f.by) && isParty(f.to)
  && (f.other === undefined || isParty(f.other)) && (f.points === undefined || Number.isInteger(f.points)) && (f.about === undefined || typeof f.about === 'string') && (f.knows === undefined || (Array.isArray(f.knows) && f.knows.every(isParty)))
  && Number.isInteger(f.weight) && f.weight !== 0 && Math.abs(f.weight as number) <= 3;

export const memory: System<Game, 'memory'> = {
  id: 'memory',
  fresh: newMemory,
  check: (v) => (isRecord(v) ? firstProblem([Array.isArray(v.facts) && v.facts.every(isFact), 'something remembered makes no sense'], [isRecord(v.names) && Object.values(v.names).every((n) => typeof n === 'string'), 'names have been forgotten']) : 'not an object'),
  steps: [leftOut, unpaid, served, wishes, heroes],
};
