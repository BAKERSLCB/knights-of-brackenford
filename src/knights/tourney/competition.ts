// src/knights/tourney/competition.ts — a competition from the entry desk to the prize-giving.
//
// Every step takes a competition and returns a new one. The bout being ridden is never stored: it is
// ridden again from its dice and your calls so far, so reloading can't change a pass you have called.
// What is being played is up to the sport (sports.ts), so nothing here knows how to joust or eat a pie.
import type { HouseId } from '../../art/knights/palette';
import { tellsTrue, withAsk, type Call, type JoustMatch } from '../../match/joust';
import type { Popinjay, Stand } from '../archery';
import { CONTEST_IDS, type Contest, type Move } from '../contest';
import type { Muster } from '../melee';
import type { FootDay, PairsDay } from '../pairs';
import { addWays, type Ways } from '../people/moves';
import type { Storm } from '../siege';
import { branch, chance } from '../people/roll';
import type { PenDay } from './beasts';
import { barred, drawFor, fieldFor, isPassing, type RivalHouse } from './field';
import { cupDraw, facing, housePoints, stageDraw, termsFor } from './stage';
import { legsHurt, onTheirLegs } from './legs';
import { lessonOf } from './lesson';
import { firstEver, numbersOf } from './offer';
import { CHARIOT_TUNING } from '../chariots';
import { blowsIn, nextRace, racePlaces, raceTold, ranFrom } from './races';
import { knockout, RUNNING, type Pairing } from './shapes';
import { sportOf, type FieldResult, type FieldSport, type PairSport, type RaceDay, type SportId, type SPORTS } from './sports';
import { bagOf, blindDay, pointless, smithless, squiresJob, wearOf } from './tent';
import { PLACE_NUMBERS, TOUR, TOURNEY_TUNING as T, type CompetitionNumbers } from './tuning';
import type { Bout, Competition, CompetitionResult, Entrant, JoustRecord, Offer, Prize, Spare, Standing, TentJob, Tie, Wear } from './types';

/** What the entry desk asks about the house. */
export interface Applicant { house: HouseId; crowns: number; renown: number; /** Nobody asks these knights their class, or how good they are. */ disguised?: boolean }
export type Entry = { ok: true; fee: number; competition: Competition } | { ok: false; message: string };

/** Why these knights can't enter, or null if they can. Only offer knights who are at home, fit and not riding elsewhere this week. */
export function refusal(offer: Offer, who: Applicant, knights: readonly Pick<Entrant, 'id' | 'name' | 'order' | 'stats'>[]): string | null {
  const numbers = numbersOf(offer), [fewest, most] = numbers.enter;
  if ((numbers.renown ?? 0) > who.renown) return `Your house needs ${numbers.renown} renown to be asked`;
  if (!who.disguised) for (const k of knights) { const why = barred(numbers, k); if (why) return why; }
  if (new Set(knights.map((k) => k.id)).size < knights.length) return 'A knight can only enter once';
  if (knights.length < fewest) return fewest === 1 ? 'Choose a knight' : `Choose ${fewest} knights`;
  if (knights.length > most) return most === 1 ? 'Only one knight can enter' : `No more than ${most} knights can enter`;
  return knights.length * numbers.fee > who.crowns ? `It costs ${knights.length * numbers.fee} crowns to enter` : null;
}

export function enter(offer: Offer, who: Applicant, knights: readonly Entrant[], rivals: readonly RivalHouse[]): Entry {
  const message = refusal(offer, who, knights);
  if (message) return { ok: false, message };
  const { riders, fee } = numbersOf(offer);
  const yours = knights.map((k) => onTheirLegs({ ...k, house: who.house }));
  if (offer.cup) return { ok: true, fee: 0, competition: { offer, entrants: cupDraw(offer, yours, rivals, who.house), mine: yours.map((k) => k.id), bouts: [], calls: [] } };
  if (offer.stage) return { ok: true, fee: 0, competition: { offer, entrants: stageDraw(offer, yours, rivals, who.house), mine: yours.map((k) => k.id), bouts: [], calls: [], ...termsFor(offer) } };
  const others = fieldFor(offer, rivals, riders - yours.length, who.house);
  return { ok: true, fee: fee * yours.length, competition: { offer, entrants: drawFor(offer, yours, others), mine: yours.map((k) => k.id), bouts: [], calls: [] } };
}

const rowOf = (c: Competition): CompetitionNumbers => numbersOf(c.offer);
const sportIn = (c: Competition): SportId => rowOf(c).sport ?? 'joust';
/** The sport, when it is one that is played in twos. */
const pairSport = (c: Competition): PairSport | null => { const s = sportOf(rowOf(c)); return s.kind === 'pair' ? s : null; };
/** How the bouts run, or null when everybody is in the same one. */
const shapeOf = (c: Competition): (typeof RUNNING)['knockout'] | null => { const { shape } = rowOf(c); return shape === 'contest' ? null : RUNNING[shape]; };
const drawOf = (c: Competition): string[] => c.entrants.map((e) => e.id);
const find = (c: Competition, id: string): Entrant => c.entrants.find((e) => e.id === id)!;

/** The houses in a knockout between houses, in the order of the draw. */
const housesIn = (c: Competition): HouseId[] => [...new Set(c.entrants.map((e) => e.house))];
const teamOf = (c: Competition, house: string): Entrant[] => c.entrants.filter((e) => e.house === house);
export interface NextTie { label: string; left: HouseId; right: HouseId; yours: boolean }
/** The next fight between two houses, with yours always on the left. Null once it is over, and in anything that isn't one of those. */
export function nextTie(c: Competition): NextTie | null {
  const pair = rowOf(c).teams ? (knockout.next(housesIn(c), c.ties ?? []) as Omit<NextTie, 'yours'> | null) : null, ours = c.mine.length ? find(c, c.mine[0]!).house : null;
  if (!pair) return null;
  return pair.right === ours ? { ...pair, left: pair.right, right: pair.left, yours: true } : { ...pair, yours: pair.left === ours };
}

/** Who else is still to meet in this round of a knockout, riders or houses. */
export function laterToday(c: Competition): Pairing[] {
  const { shape, teams } = rowOf(c);
  return teams ? knockout.later(housesIn(c), c.ties ?? []) : shape === 'knockout' ? knockout.later(drawOf(c), c.bouts) : [];
}

/** Whoever of these two has no horse to ride. */
const unhorsed = (c: Competition, p: Pick<Pairing, 'left' | 'right'>): string | undefined => c.bouts.find((b) => b.lame && (b.lame === p.left || b.lame === p.right))?.lame;

/** `yours` is a bout you make the calls in. Two of your own knights settle it between themselves. */
export interface NextJoust extends Pairing { yours: boolean }
/** The next bout of two, whatever the sport, with your knight always on the left. Null once it is all over, and always in a `contest`. */
export function nextJoust(c: Competition): NextJoust | null {
  const pair = shapeOf(c)?.next(drawOf(c), c.bouts, sportOf(rowOf(c)).noun);
  if (!pair) return null;
  const left = c.mine.includes(pair.left), right = c.mine.includes(pair.right);
  // Nobody makes a call from a horse that can't walk.
  if (unhorsed(c, pair)) return { ...pair, yours: false };
  return right && !left ? { ...pair, left: pair.right, right: pair.left, yours: true } : { ...pair, yours: left !== right };
}

/** A bout as it stands: check `sport` to know what kind of match it is. */
export type LiveBout = { [K in SportId]: { sport: K; match: ReturnType<(typeof SPORTS)[K]['start']> } }[SportId];
const live = (c: Competition, match: unknown): LiveBout => ({ sport: sportIn(c), match }) as LiveBout;

const seedFor = (c: Competition, bout: string): number => branch(c.offer.seed, bout).int(0, 0x7fffffff);
/** A new house's first joust, on whichever dice come first with a rival who means what they show. They have names of their own, so nothing else is thrown again. */
function plainly(c: Competition, start: (seed: number) => JoustMatch): JoustMatch {
  let m = start(seedFor(c, 'joust 0'));
  for (let i = 1; i <= 40 && !tellsTrue(m, 'right'); i++) m = start(seedFor(c, `joust 0 again ${i}`));
  return m;
}
/** Played again from its dice and the calls so far. */
function replay(c: Competition, p: Pairing | null): unknown {
  const sport = sportOf(rowOf(c)), tie = nextTie(c), race = nextRace(c);
  if (rowOf(c).races) { if (!race) throw new Error('Everybody has raced'); return c.calls.reduce((m, call) => sport.play(m, call), sport.start(race.seed, [], c)); }
  if (rowOf(c).teams && !tie) throw new Error('Everybody has fought');
  const against = (a: readonly Entrant[], b: readonly Entrant[]): Entrant[] => [...a.map((e) => facing(e, b)), ...b.map((e) => facing(e, a))];
  const met = (p: Pairing) => (seed: number): unknown => sport.start(seed, against([find(c, p.left)], [find(c, p.right)]), c);
  const start = tie ? sport.start(seedFor(c, `tie ${c.ties?.length ?? 0}`), against(teamOf(c, tie.left), teamOf(c, tie.right)), c) : !p ? sport.start(seedFor(c, 'contest'), c.entrants, c)
    : firstEver(c.offer) && sportIn(c) === 'joust' && !c.bouts.length ? plainly(c, met(p) as (seed: number) => JoustMatch) : met(p)(seedFor(c, `${sportIn(c)} ${c.bouts.length}`));
  let m = start;
  for (const call of c.calls) {
    const next = sport.play(m, call);
    // Calls are only kept for a bout nobody has won yet. If the joust's numbers have changed since, and one of these would win it now, that pass is asked for again.
    if (p && pairSport(c)?.result(next)) break;
    m = next;
  }
  return m;
}

/** The bout you make the calls in, as it stands. In a `contest` it is still there once it is over, to be looked at, but not in a knockout between houses. */
export function currentBout(c: Competition): LiveBout | null {
  if (rowOf(c).teams || rowOf(c).races) return (nextTie(c) ?? nextRace(c))?.yours ? live(c, replay(c, null)) : null;
  if (!shapeOf(c)) return live(c, replay(c, null));
  const next = nextJoust(c);
  return next?.yours ? live(c, replay(c, next)) : null;
}
/** The joust you are riding, as it stands. */
export function currentJoust(c: Competition): JoustMatch | null {
  const bout = sportIn(c) === 'joust' ? currentBout(c) : null;
  return bout?.sport === 'joust' ? bout.match : null;
}
/** The odd contest as it stands, or null if this isn't one. Everyone but your knight chooses for themselves. */
export function currentContest(c: Competition): Contest | null {
  const id = sportIn(c);
  return (CONTEST_IDS as readonly string[]).includes(id) ? (currentBout(c)!.match as Contest) : null;
}
/** The Popinjay as it stands, and which archer is yours. Null if this isn't one. */
export function currentPopinjay(c: Competition): { me: string; game: Popinjay } | null {
  const bout = sportIn(c) === 'popinjay' ? currentBout(c) : null;
  return bout?.sport === 'popinjay' ? bout.match : null;
}

/** The fight on foot you are next in, before it has been fought. Null if this isn't one. */
export function currentFoot(c: Competition): FootDay | null {
  const bout = sportIn(c) === 'foot' ? currentBout(c) : null;
  return bout?.sport === 'foot' ? bout.match : null;
}

/** The fight between two pairs you are next in, before it has been fought. Null if this isn't one. */
export function currentPairs(c: Competition): PairsDay | null {
  const bout = sportIn(c) === 'pairs' ? currentBout(c) : null;
  return bout?.sport === 'pairs' ? bout.match : null;
}

/** The beast pen, before the gate opens or after. Null if this isn't one. */
export function currentPen(c: Competition): PenDay | null {
  const bout = sportIn(c) === 'beasts' ? currentBout(c) : null;
  return bout?.sport === 'beasts' ? bout.match : null;
}

/** The melee as it stands, or null if this isn't one. Until your four are placed, nobody has fought. */
export function currentMelee(c: Competition): Muster | null {
  const bout = sportIn(c) === 'melee' ? currentBout(c) : null;
  return bout?.sport === 'melee' ? bout.match : null;
}

/** The siege of the wooden castle as it stands, or null if this isn't one. Until you have given out the jobs, nobody has knocked. */
export function currentStorm(c: Competition): Storm | null {
  const bout = sportIn(c) === 'castle' ? currentBout(c) : null;
  return bout?.sport === 'castle' ? bout.match : null;
}

export const isOver = (c: Competition): boolean => (rowOf(c).teams ? nextTie(c) === null : rowOf(c).races ? nextRace(c) === null : shapeOf(c) ? nextJoust(c) === null : sportOf(rowOf(c)).result(replay(c, null)) !== null);

/** For the herald: falling off in sudden death, then falling off at the first attempt, then the biggest thrashing. First wins ties. */
export function betterFall(match: JoustMatch, was?: JoustMatch): boolean {
  if (!was) return true;
  const shame = (m: JoustMatch): number => m.passes[m.passes.length - 1]!.suddenDeath ? 2 : m.passes.length === 1 ? 1 : 0;
  const gap = (m: JoustMatch): number => Math.abs(m.score.left - m.score.right);
  return shame(match) === shame(was) ? gap(match) > gap(was) : shame(match) > shame(was);
}

/** The competition with this match played as far as it has got. A finished bout of two is written down, and its calls and the tent before it forgotten. */
function kept(c: Competition, p: Pairing | null, match: unknown): Competition {
  const race = nextRace(c), ran = race && (match as RaceDay).race;
  if (race && ran) return { ...c, races: [...(c.races ?? []), ranFrom(race.label, ran)], calls: [] };
  const tie = nextTie(c), fought = tie && (sportOf(rowOf(c)).result(match) as FieldResult | null);
  if (tie && fought) {
    const first = teamOf(c, tie.left)[0]!.id, won = fought.places.find((x) => x.id === first)!.place === 1;
    const did = tie.yours ? { did: Object.fromEntries(Object.entries(fought.feats ?? {}).filter(([id]) => c.mine.includes(id))) } : {};
    const { aid, ...after } = fought.after ?? {}, done: Tie = { label: tie.label, left: tie.left, right: tie.right, winner: won ? tie.left : tie.right, score: fought.standing!, ...did, ...after, ...(aid && tie.yours ? { aid } : {}) };
    return { ...c, ties: [...(c.ties ?? []), done], calls: [] };
  }
  const sport = pairSport(c), done = p && sport?.result(match);
  if (!p || !done) return { ...c, calls: sportOf(rowOf(c)).callsOf(match) };
  const bout: Bout = { label: p.label, left: p.left, right: p.right, winner: p[done.winner], by: done.by, score: done.score, fallen: done.fallen && p[done.fallen], ...(done.way ? { way: done.way } : {}), ...done.after, ...(c.tent?.job === 'swap' ? { swapped: c.tent.knight } : {}) };
  const { tent: _done, ...rest } = c, lesson = sportIn(c) === 'joust' && c.mine.includes(bout.winner === bout.left ? bout.right : bout.left) ? lessonOf(match as JoustMatch) : null;
  if (lesson) bout.lesson = lesson;
  const after: Competition = { ...rest, bouts: [...c.bouts, bout], calls: [] };
  if (bout.fallen && c.mine.includes(bout.fallen) && sportIn(c) === 'joust' && betterFall(match as JoustMatch, c.fall?.match)) {
    after.fall = { at: c.bouts.length, match: match as JoustMatch };
  }
  return goneLame(after, bout) ? { ...after, bouts: [...c.bouts, { ...bout, lame: bout.winner }] } : after;
}

/** Away from home with nothing else to ride, a win can cost you the next joust. Only if there is one. */
function goneLame(c: Competition, { winner }: Bout): boolean {
  if (!c.camp || c.camp.includes('horse') || !c.mine.includes(winner) || sportIn(c) !== 'joust' || !nextJoust(c)) return false;
  return chance(branch(c.offer.seed, `lame ${c.bouts.length}`), TOUR.lame);
}

/** Your knight's tent before their next joust. */
export interface Tent {
  knight: Entrant;
  rival: Entrant;
  /** "Semi-final". */
  label: string;
  /** How each of them came back from their last joust, before any job is done. */
  wear: Wear;
  rivalWear: Wear;
  /** What your knight could swap in, if they packed anything. */
  bag: Spare | null;
  /** What the rival's squire is doing about it. */
  rivalJob: TentJob | null;
  /** The job already chosen. It can be changed until the first call. */
  chosen: TentJob | null;
  /** The job that gets done if you never choose. */
  squire: TentJob | null;
  /** Nobody brought the smith, so what is broken stays broken. */
  noSmith?: true;
  /** Nobody can see anything today, so there is no use in spying. */
  blind?: true;
}
/** The tent, if you have a job to choose: your knight has ridden today, is up next, and has not been called yet. */
export function tentNow(c: Competition): Tent | null {
  const next = nextJoust(c);
  if (sportIn(c) !== 'joust' || !next?.yours || c.calls.length || !c.bouts.some((b) => b.left === next.left || b.right === next.left)) return null;
  const wear = wearOf(c, next.left), rivalWear = wearOf(c, next.right), noSmith = smithless(c, next.left);
  return { ...(noSmith ? { noSmith } : {}), ...(blindDay(c) ? { blind: true } : {}), knight: find(c, next.left), rival: find(c, next.right), label: next.label, wear, rivalWear, bag: bagOf(c, next.left), rivalJob: squiresJob(rivalWear), chosen: c.tent?.job ?? null, squire: squiresJob(wear, noSmith) };
}
/** Spend the time on this. Save what comes back. If you never choose, the squire does the most pressing repair. */
export function chooseJob(c: Competition, job: TentJob): Competition {
  const tent = tentNow(c);
  if (!tent) throw new Error('There is no time for that now');
  const why = pointless(job, tent.wear, tent.bag, tent.noSmith, tent.blind);
  if (why) throw new Error(why);
  return { ...c, tent: { knight: tent.knight.id, job } };
}

/** Make your call, whatever the sport, and play on until your next one. Save what comes back before showing `bout`. */
export function playCall(c: Competition, call: string): { competition: Competition; bout: LiveBout } {
  const before = currentBout(c), sport = sportOf(rowOf(c));
  if (!before || sport.result(before.match)) throw new Error('None of your knights has a call to make now');
  if (!(sport.isCall?.(call) ?? sport.calls.includes(call))) throw new Error(`"${call}" is not a call in this one`);
  const match = sport.play(before.match, call);
  return { competition: kept(c, nextJoust(c), match), bout: live(c, match) };
}
/** `playCall` for a joust. Give `move` the id of something `askable` offers to spend it on this pass. Save what comes back before showing `joust`. */
export function makeCall(c: Competition, call: Call, move?: string): { competition: Competition; joust: JoustMatch } {
  if (sportIn(c) !== 'joust') throw new Error('This is not a joust');
  const { competition, bout } = playCall(c, withAsk(call, move));
  return { competition, joust: bout.match as JoustMatch };
}
/** `playCall` for an odd contest. Save what comes back before showing `contest`. */
export function makeMove(c: Competition, move: Move): { competition: Competition; contest: Contest } {
  const { competition, bout } = playCall(c, move);
  return { competition, contest: bout.match as Contest };
}
/** `playCall` for the Popinjay. Save what comes back before showing `game`. */
export function makeShot(c: Competition, stand: Stand): { competition: Competition; game: Popinjay } {
  const { competition, bout } = playCall(c, stand);
  if (bout.sport !== 'popinjay') throw new Error('This is not a Popinjay');
  return { competition, game: bout.match.game };
}

function playOn(c: Competition, p: Pairing | null): Competition {
  const sport = sportOf(rowOf(c)), lame = p && unhorsed(c, p);
  if (p && lame) return { ...c, bouts: [...c.bouts, { label: p.label, left: p.left, right: p.right, winner: lame === p.left ? p.right : p.left, by: 'walkover', score: { left: 0, right: 0 }, fallen: null }], calls: [] };
  let match = replay(c, p);
  while (!sport.result(match)) match = sport.play(match);
  return kept(c, p, match);
}
/** Let the next bout, or the rest of the one you are in, be ridden without you. In a `contest`, as far as your knight's next turn. */
export function rideNext(c: Competition): Competition {
  if (isOver(c)) return c;
  if (rowOf(c).teams || rowOf(c).races) return playOn(c, null);
  if (shapeOf(c)) return playOn(c, nextJoust(c));
  return kept(c, null, sportOf(rowOf(c)).play(replay(c, null)));
}
/** Ride everyone else's bouts until it is your turn, or it is over. */
export function skipToMine(c: Competition): Competition {
  let at = c;
  const next = (): { yours: boolean } | null => nextJoust(at) ?? nextTie(at) ?? nextRace(at);
  for (let n = next(); n && !n.yours; n = next()) at = rideNext(at);
  return at;
}
/** Ride all of it without you. */
export function rideOut(c: Competition): Competition {
  if (!shapeOf(c) && !rowOf(c).teams && !rowOf(c).races) return playOn(c, null);
  let at = c;
  while (!isOver(at)) at = rideNext(at);
  return at;
}

export function prizeFor(offer: Offer, place: number): Prize | null {
  return numbersOf(offer).prizes.find((p) => place <= p.place) ?? null;
}

/** Where everybody finished, yours or not, in no order. Holding a bridge only places whoever held it. */
export function placings(c: Competition): readonly Standing[] {
  if (!isOver(c)) throw new Error('This competition is still going');
  const sport = sportOf(rowOf(c));
  if (rowOf(c).teams) return tiePlaces(c);
  if (rowOf(c).races) return racePlaces(c);
  return sport.kind === 'field' ? sport.result(replay(c, null))!.places : shapeOf(c)!.places(drawOf(c), c.bouts);
}

/** A house is placed, and everybody who fought for it with it. */
function tiePlaces(c: Competition): Standing[] {
  const by = new Map(knockout.places(housesIn(c), c.ties ?? []).map((p) => [p.id, p.place]));
  return c.entrants.map((e) => ({ id: e.id, place: by.get(e.house)! })).sort((a, b) => a.place - b.place);
}
/** All the fights of a day as one, for whoever learns from them. */
function tieResult(c: Competition): FieldResult {
  const did: Record<string, { turns: number; mishaps: number }> = Object.fromEntries(c.mine.map((id) => [id, { turns: 0, mishaps: 0 }]));
  for (const t of c.ties ?? []) for (const [id, f] of Object.entries(t.did ?? {})) did[id] = { turns: did[id]!.turns + f.turns, mishaps: did[id]!.mishaps + f.mishaps };
  return { places: tiePlaces(c), did, hurt: (sportOf(rowOf(c)) as FieldSport).hurt ?? 0 };
}

interface Tally { places: readonly Standing[]; record: Record<string, JoustRecord>; xp: Record<string, number>; hurts: { knightId: string; weeks: number }[] }
/** Everybody in one bout. */
function fieldTally(c: Competition, { places, did, hurt }: FieldResult): Tally {
  const record: Tally['record'] = {}, xp: Tally['xp'] = {}, hurts: Tally['hurts'] = [];
  let mishap = 0;
  for (const id of c.mine) {
    const { turns, mishaps } = did[id]!, won = places.some((p) => p.id === id && p.place === 1);
    record[id] = { ridden: 0, won: 0, unhorsings: 0 };
    xp[id] = turns * T.contestXp.round + (won ? T.contestXp.won : 0);
    if (Array.from({ length: mishaps }, () => chance(branch(c.offer.seed, `mishap ${mishap++}`), hurt * legsHurt(find(c, id).legs))).some(Boolean)) hurts.push({ knightId: id, weeks: 1 });
  }
  return { places, record, xp, hurts };
}

/** A day of chariots. Going over the side can hurt, whoever's fault it was, and nobody has ever died of it. */
function raceTally(c: Competition): Tally {
  const tally = fieldTally(c, raceTold(c)), { chance: odds, weeks } = CHARIOT_TUNING.hurt, worst = new Map<string, number>();
  blowsIn(c).forEach(({ what, on }, i) => on.people.forEach(({ id }, seat) => {
    const dice = branch(c.offer.seed, `over the side ${i} ${seat}`), hurt = chance(dice, odds[what] * legsHurt(find(c, id).legs)), long = dice.int(...weeks);
    if (hurt && c.mine.includes(id)) worst.set(id, Math.max(worst.get(id) ?? 0, long));
  }));
  return { ...tally, hurts: [...worst].map(([knightId, w]) => ({ knightId, weeks: w })) };
}

/** What sharing a chariot came to. Winning makes up for anything that fell off on the way. */
function sharedCart(c: Competition, won: boolean): Pick<CompetitionResult, 'shared'> {
  const crashed = blowsIn(c).some(({ what, on }) => what === 'wrecked' && on.people.length > 1 && on.people.every((e) => c.mine.includes(e.id)));
  return won || crashed ? { shared: { ids: c.mine, how: won ? 'won' : 'crashed' } } : {};
}

/** The same for a pair on foot. Being left there to be kicked is remembered over anything else that day. */
function sharedFight(c: Competition, won: boolean): Pick<CompetitionResult, 'shared'> {
  const aid = (c.ties ?? []).flatMap((t) => (t.aid ? [t.aid.how] : [])), how = aid.includes('left') ? 'left' : aid.includes('fetched') ? 'fetched' : won ? 'pairWon' : null;
  return how ? { shared: { ids: c.mine, how } } : {};
}

function pairTally(c: Competition): Tally {
  const record: Tally['record'] = {}, xp: Tally['xp'] = {}, hurts: Tally['hurts'] = [], jousting = sportIn(c) === 'joust', { padded } = rowOf(c);
  for (const id of c.mine) {
    const rode = c.bouts.filter((b) => b.left === id || b.right === id), won = rode.filter((b) => b.winner === id);
    const unhorsings = won.filter((b) => b.fallen).length;
    record[id] = jousting ? { ridden: rode.length, won: won.length, unhorsings } : { ridden: 0, won: 0, unhorsings: 0 };
    xp[id] = rode.length * T.xp.ridden + won.length * T.xp.won + unhorsings * T.xp.unhorsing;
    let weeks = 0;
    c.bouts.forEach((b, i) => {
      if (padded || b.fallen !== id) return;
      const dice = branch(c.offer.seed, `fall ${i}`);
      if (chance(dice, T.hurt.chance * legsHurt(find(c, id).legs))) weeks = Math.max(weeks, dice.int(...T.hurt.weeks));
    });
    if (weeks) hurts.push({ knightId: id, weeks });
  }
  return { places: shapeOf(c)!.places(drawOf(c), c.bouts), record, xp, hurts };
}
/** A rough crowd makes some hurts worse. */
const jostled = ({ offer }: Competition, hurts: Tally['hurts']): Tally['hurts'] => (offer.stage?.quirk !== 'rough' ? hurts : hurts.map((h) => (chance(branch(offer.seed, `crowd ${h.knightId}`), PLACE_NUMBERS.rough.chance) ? { ...h, weeks: h.weeks + PLACE_NUMBERS.rough.weeks } : h)));

/** How everybody won their jousts. Somebody passing through is somebody else next time, so only people you will meet again are in here. */
function waysIn(c: Competition): Record<string, Ways> {
  const ways: Record<string, Ways> = {};
  for (const { winner, way } of c.bouts) if (way && !isPassing({ id: winner })) ways[winner] = addWays(ways[winner] ?? {}, { [way]: 1 });
  return ways;
}

/** The prize-giving. The same competition always gives the same result, so the house can check `id` and apply it once. */
export function settle(c: Competition): CompetitionResult {
  if (!isOver(c)) throw new Error('This competition is still going');
  const sport = sportOf(rowOf(c)), { places, record, xp, hurts } = rowOf(c).races ? raceTally(c) : sport.kind === 'field' ? fieldTally(c, rowOf(c).teams ? tieResult(c) : sport.result(replay(c, null))!) : pairTally(c);
  const finishes = places.filter((s) => c.mine.includes(s.id)).sort((a, b) => a.place - b.place)
    .map(({ id, place }) => ({ knightId: id, place, for: prizeFor(c.offer, place)?.for ?? (rowOf(c).shape === 'bridge' ? 'Held off nobody' : 'Went home early') }));
  // A house rides as one, so it is paid as one.
  const paid = (rowOf(c).asHouse ? finishes.slice(0, 1) : finishes).map((f) => prizeFor(c.offer, f.place));
  const total = (what: 'crowns' | 'renown'): number => paid.reduce((n, p) => n + (p?.[what] ?? 0), 0);
  return { id: c.offer.id, competition: c.offer.competition, week: c.offer.week, crowns: total('crowns'), renown: total('renown'), xp, hurts: jostled(c, hurts), record, ways: waysIn(c), finishes, ...(rowOf(c).races ? sharedCart(c, finishes[0]?.place === 1) : sportIn(c) === 'pairs' ? sharedFight(c, finishes[0]?.place === 1) : {}) };
}

export interface Outlook {
  /** The chance that one of these knights finishes first. */
  win: number;
  /** What it brings in on average, after the fee. */
  crowns: number;
  renown: number;
  /** The chance that somebody comes home hurt. */
  hurt: number;
  /** Points for the house on average, at a stage of the tour. */
  points: number;
  /** In a knockout or on a bridge: who the first of these knights meets first, and the chance of getting past them. */
  first?: { name: string; win: number };
}
/** An honest guess before you enter: the same riders, over and over, with other dice than the real ones. */
export function outlook(competition: Competition, tries = 200): Outlook {
  const { offer, mine } = competition, { tent: _none, ties: _ties, races: _races, ...entered } = competition, fresh = { ...entered, bouts: [], calls: [] }, sum = { win: 0, crowns: 0, renown: 0, hurt: 0, points: 0 }, house = find(competition, mine[0]!).house, { shape } = rowOf(competition), them = (b: Bout): string => (b.left === mine[0] ? b.right : b.left);
  let past = 0, first: string | undefined;
  for (let i = 0; i < tries; i++) {
    const over = rideOut({ ...fresh, offer: { ...offer, seed: branch(offer.seed, `outlook ${i}`).int(0, 0x7fffffff) } }), r = settle(over);
    if (offer.stage) sum.points += housePoints(over, placings(over))[house] ?? 0;
    sum.win += r.finishes[0]!.place === 1 ? 1 : 0; sum.crowns += r.crowns; sum.renown += r.renown; sum.hurt += r.hurts.length ? 1 : 0;
    // The draw is the same every time, so it is always the same rival.
    const met = shape === 'knockout' || shape === 'bridge' ? over.bouts.find((b) => b.left === mine[0] || b.right === mine[0]) : undefined;
    if (met) { first = them(met); past += met.winner === mine[0] ? 1 : 0; }
  }
  const fee = numbersOf(offer).fee * mine.length;
  return { win: sum.win / tries, crowns: sum.crowns / tries - fee, renown: sum.renown / tries, hurt: sum.hurt / tries, points: sum.points / tries, ...(first ? { first: { name: find(competition, first).name, win: past / tries } } : {}) };
}
