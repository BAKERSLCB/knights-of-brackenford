// src/knights/game/delve.ts — the hole under Barrow Hill joins the game: who may go down and when, what they take from the armoury, and what
// comes of it. What happens down there is src/knights/delve/, and docs/knights/delve.md says why it is like this.
//
// A trip is saved before anything of it is shown, and settled in the same save that ends it, so one that is over but not paid for can't exist.
import { FIND_IDS, FINDS, isForFoot, footOf, footPiece, ready, takeOut, theFind, thingIn, worn, type FindId } from '../armoury';
import { BOOKS, DELVE_HOUSE_TUNING as T, DELVE_TUNING, fallen, FOES, hardFor, levelOf, listen, meet, newLore, paysFor, renownFor, startTrip, turnBack, WHY_NOT, type FloorLog, type Foe, type Lore, type Thing, type Trip } from '../delve';
import { atHome, change, giveXp, hurt, knightIn, note, send, turnOf, weeksIn, type HouseKnight } from '../house';
import { guarding, hitting, OLD_FOOT, PAIR_ARMOURS, type FootKit, type FootPiece, type PairArmour, type PairFighter, type PairWeapon } from '../pairs';
import { branch, chance } from '../people/roll';
import { legsCost, tireBy } from '../tourney';
import { setsFor } from './armoury';
import { bringHome } from './finds';
import { legsIn } from './legs';
import { sentSpent } from './memory';
import { tentsBy } from './onward';
import { isOpen } from './opening';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';
import { stageNow } from './tour';

/** `before` is the trip as this floor's doors were reached, so that what happened behind one can be shown again. */
export interface TripNow { before: Trip; now: Trip }
/** How the last one went: for the end of it, the lanterns on the mound and the Crier. */
export interface LastTrip {
  turn: number; out: 'home' | 'carried' | 'back';
  /** The last floor they were on. */
  floor: number;
  crowns: number; renown: number; party: readonly string[];
  /** Weeks each of them misses, by who they are. */
  hurt: Readonly<Record<string, number>>;
  find?: FindId;
  /** Nobody had walked out from as deep. */
  record?: true;
  log: readonly FloorLog[];
}
export interface DelveState {
  /** The season they last went down, or 0. */
  season: number;
  /** What is known for good (delve/lore.ts), as lists, because a save can't hold a Set. Names this version doesn't know are kept. */
  facts: readonly string[]; tells: readonly string[]; met: readonly string[];
  /** The deepest anybody has walked out from. */
  deepest: { floor: number; season: number; names: readonly string[] } | null;
  trip: TripNow | null;
  last: LastTrip | null;
}

/** Everything the house knows about what is down there. It belongs to the house, so three new knights know it too. A copy: change it freely. */
export function loreOf({ facts, tells, met }: Pick<DelveState, 'facts' | 'tells' | 'met'>): Lore {
  const lore = newLore();
  for (const f of facts) lore.facts.add(f as `${Foe}.weapon`);
  for (const t of tells) lore.tells.add(t);
  for (const m of met) lore.met.add(m as Foe);
  return lore;
}
const written = ({ facts, tells, met }: Lore): Pick<DelveState, 'facts' | 'tells' | 'met'> => ({ facts: [...facts], tells: [...tells], met: [...met] });

// ── When, and who ──────────────────────────────────────────────────────────

/** A week with nothing on: no stage, nobody in tents waiting for one, and nothing else on the calendar. */
export const isHomeWeek = (game: Game): boolean => !stageNow(game) && !tentsBy(game) && !game.competitions.calendar.some((o) => o.week === game.house.week);
/** Why nobody can go down this week, or null. */
export function whyNotDown(game: Game): string | null {
  const { house, delve: { season, trip } } = game;
  if (!isOpen(game, 'delve')) return WHY_NOT.early;
  if (trip) return WHY_NOT.under;
  if (season === house.season) return WHY_NOT.season;
  if (house.turnedOut) return WHY_NOT.barn;
  if (!isHomeWeek(game)) return WHY_NOT.away;
  if (game.competitions.running) return WHY_NOT.running;
  return atHome(house).length < DELVE_TUNING.party ? WHY_NOT.few : null;
}
/** The Grand Tourney is next, so anybody who is hurt misses it. */
export const lastChance = ({ house }: Pick<Game, 'house'>): boolean => house.week === weeksIn(house) - 1;
/** The same hole all season, however often they pack for it. */
export const seedOf = ({ house: { seed, season } }: Pick<Game, 'house'>): number => branch(seed, `hole ${season}`).int(1, 2_000_000_000);

// ── What they take ─────────────────────────────────────────────────────────

export interface Packed { who: string; kit: FootKit }
export interface Pack { party: readonly Packed[]; bag: readonly Thing[] }

/** How good they are at it today, for putting them in order. */
const goodAt = (k: Pick<HouseKnight, 'stats'>): number => (hitting(k) + guarding(k)) / 2;
/** One of yours as the hole meets them, with whatever tired legs take off. */
export function asDelver(game: Game, k: HouseKnight, { weapon, armour }: FootKit): PairFighter {
  const off = legsCost(legsIn(game, k.id)), stats = off ? Object.fromEntries(Object.entries(k.stats).map(([s, n]) => [s, Math.max(1, n - off)])) as HouseKnight['stats'] : k.stats;
  return { id: k.id, name: k.name, house: game.house.colours, stats, weapon, armour };
}

/** Everything somebody could take of one sort, best made first within each kind, and then the old one, which nobody ever runs out of. */
export function piecesFor(game: Pick<Game, 'armoury' | 'house'>, what: 'weapon', taken?: readonly string[]): FootPiece<PairWeapon>[];
export function piecesFor(game: Pick<Game, 'armoury' | 'house'>, what: 'armour', taken?: readonly string[]): FootPiece<PairArmour>[];
export function piecesFor({ armoury, house }: Pick<Game, 'armoury' | 'house'>, what: 'weapon' | 'armour', taken: readonly string[] = []): FootPiece<string>[] {
  const turn = turnOf(house), all = armoury.things.filter((t) => t.slot === what && (what === 'armour' ? (PAIR_ARMOURS as readonly string[]).includes(t.kind) : isForFoot(t)) && !taken.includes(t.id) && ready(t, turn));
  const best = all.filter((t) => !all.some((o) => o.kind === t.kind && (o.step > t.step || (o.step === t.step && all.indexOf(o) < all.indexOf(t)))));
  const old = OLD_FOOT[what];
  // Nobody would choose the old one over the same thing made properly.
  return [...best.map((t) => footPiece<string>(t)), ...(best.some((t) => t.kind === old.kind) ? [] : [old])];
}

/** The best three who are at home, not tired if it can be helped, in what they last fought in, or else in something the others haven't got. */
export function packFor(game: Game): Pack {
  const tired = (k: HouseKnight): number => legsCost(legsIn(game, k.id)), party = [...atHome(game.house)].sort((a, b) => tired(a) - tired(b) || goodAt(b) - goodAt(a)).slice(0, DELVE_TUNING.party);
  const usual = setsFor(game, party.map((k) => k.id)), out: Packed[] = [], theirs = party.flatMap((k) => { const { weapon, armour } = usual[k.id]!; return [weapon, armour].flatMap((id) => (id ? [id] : [])); });
  for (const { id } of party) {
    const kit = footOf(game.armoury, usual[id]), taken = [...theirs, ...out.flatMap(({ kit: k }) => [k.weapon.id, k.armour.id].flatMap((x) => (x ? [x] : [])))];
    const other = <K extends string>(now: FootPiece<K>, all: readonly FootPiece<K>[], had: readonly string[]): FootPiece<K> => (now.id ? now : all.find((p) => p.id && !had.includes(p.kind)) ?? all.find((p) => p.id) ?? now);
    out.push({ who: id, kit: { weapon: other(kit.weapon, piecesFor(game, 'weapon', taken), out.map((o) => o.kit.weapon.kind)), armour: other(kit.armour, piecesFor(game, 'armour', taken), out.map((o) => o.kit.armour.kind)) } });
  }
  return { party: out, bag: [] };
}

// ── Down ───────────────────────────────────────────────────────────────────

type Done = { ok: true; game: Game } | { ok: false; message: string };
/** Whether this really is something the house can send, as it is in the armoury this minute. */
function isTheirs({ armoury, house }: Game, what: 'weapon' | 'armour', { id, kind, step = 0 }: FootPiece<string>): boolean {
  if (id === undefined) return kind === OLD_FOOT[what].kind && !step;
  const t = thingIn(armoury, id);
  return !!t && t.slot === what && t.kind === kind && t.step === step && ready(t, turnOf(house));
}

/** Down they go. They are gone for the week, and so is what they have on. It is the only trip this season. */
export function goDown(game: Game, { party, bag }: Pack): Done {
  const why = whyNotDown(game), ids = party.map((p) => p.who), things = party.flatMap(({ kit }) => [kit.weapon, kit.armour]), own = things.flatMap((t) => (t.id ? [t.id] : []));
  if (why) return { ok: false, message: why };
  if (ids.length !== DELVE_TUNING.party) return { ok: false, message: WHY_NOT.few };
  if (new Set(own).size !== own.length || !party.every(({ kit }) => isTheirs(game, 'weapon', kit.weapon) && isTheirs(game, 'armour', kit.armour))) return { ok: false, message: WHY_NOT.gear };
  const sent = send(game.house, ids, { kind: 'delve', id: 'delve', title: BOOKS.errand });
  if (!sent.ok) return sent;
  const seed = seedOf(game), hard = hardFor(levelOf(game.house.knights)), lore = loreOf(game.delve), now = startTrip({ seed, party: party.map((p) => asDelver(game, knightIn(game.house, p.who)!, p.kit)), bag, hard, pays: paysFor(hard) });
  listen(lore, seed);
  // What they usually wear is still what they usually wear.
  const on = Object.fromEntries(party.map(({ who, kit: { weapon, armour } }) => [who, { ...(weapon.id ? { weapon: weapon.id } : {}), ...(armour.id ? { armour: armour.id } : {}) }])), armoury = { ...takeOut(game.armoury, on, turnOf(game.house)), wearing: game.armoury.wearing };
  const gone: Game = { ...game, house: sent.house, armoury, delve: { ...game.delve, ...written(lore), season: game.house.season, trip: { before: now, now } } };
  return { ok: true, game: sentSpent(gone, ids.filter((id) => legsIn(game, id) === 'spent'), 'delve') };
}

/** One thing they did down there. If that was the end of it, it is settled as well. */
export function step(game: Game, now: Trip): Game {
  const { trip } = game.delve;
  if (!trip) return game;
  const lore = loreOf(game.delve);
  for (const { door } of now.log.slice(trip.now.log.length)) meet(lore, door.foe, door.tell);
  const next: Game = { ...game, delve: { ...game.delve, ...written(lore), trip: { before: now.at === 'doors' ? now : trip.before, now } } };
  return now.at === 'over' ? settleTrip(next, now) : next;
}

/** Up they come: what it paid, who is hurt, how tired they are and what has to be mended. Only ever once, because after it there is no trip. */
function settleTrip(game: Game, t: Trip): Game {
  if (!game.delve.trip || !t.out) return game;
  const { out } = t, turn = turnOf(game.house), home = out === 'home', { floor } = t, down = fallen(t).map((d) => d.who.id), wins = t.log.filter((l) => l.end === 'beaten').length;
  const crowns = home ? t.pile : 0, renown = home ? renownFor(floor) : 0, line = home ? BOOKS.home(floor) : BOOKS[out], record = home && floor > (game.delve.deepest?.floor ?? 0);
  // Somebody may have gone since they went down. They are paid nothing, and miss nobody.
  const party = t.party.flatMap(({ who }) => { const k = knightIn(game.house, who.id); return k ? [k] : []; });
  let { house } = game;
  // The first time is news however it went. After that it has to be.
  const how = out === 'carried' ? 'carried' : !home ? null : record && floor >= T.news ? 'record' : floor > DELVE_TUNING.black ? 'below' : null, first = out !== 'back' && !game.delve.last, teller = party.find((k) => !down.includes(k.id)) ?? party[0];
  const told = (how || first) && teller ? { what: 'delved' as const, more: { knightId: teller.id, told: { name: teller.name, floor: String(floor), ...(how ? { how } : {}) } } } : { what: 'delve' as const, more: {} };
  house = crowns || renown ? change(house, { crowns, renown }, line, told.what, told.more) : note(house, { what: told.what, text: line, ...told.more });
  for (const { id } of party) house = giveXp(house, id, T.xp * wins, BOOKS.training, 'delve');
  const weeks: Record<string, number> = {};
  for (const id of down) {
    if (!knightIn(house, id)) continue;
    const fell = t.log.find((l) => l.down.includes(id))?.floor ?? floor;
    house = hurt(house, id, out === 'carried' ? T.hurt.carried : fell > DELVE_TUNING.black ? T.hurt.below : T.hurt.above, BOOKS.hurt);
    weeks[id] = Math.max(0, (house.hurt[id] ?? 0) - turn - 1);
  }
  const tiredness = { ...game.legs.tiredness, ...Object.fromEntries(party.map(({ id }) => [id, tireBy(game.legs.tiredness[id], down.includes(id) ? T.tires.fell : T.tires.each)])) };
  const { armoury } = worn(game.armoury, t.party.map(({ who: { id, name, weapon, armour } }) => ({ id, name, foot: { weapon, armour } })), { turn, at: BOOKS.at, won: home ? t.party.map((d) => d.who.id) : [], toll: { trodden: [], dented: down } });
  const settled: Game = { ...game, house, armoury, legs: { ...game.legs, tiredness } }, found = home && floor === DELVE_TUNING.floors ? oddThing(settled, t, party) : null;
  const last: LastTrip = { turn, out, floor, crowns, renown, party: t.party.map((d) => d.who.id), hurt: weeks, log: t.log, ...(found ? { find: found.find } : {}), ...(record ? { record: true as const } : {}) };
  return { ...(found?.game ?? settled), delve: { ...game.delve, trip: null, last, deepest: record ? { floor, season: house.season, names: t.party.map((d) => d.who.name) } : game.delve.deepest } };
}

/** At the very bottom there is sometimes something nobody has got. A house that has them all has seen everything the skeletons own. */
function oddThing(game: Game, t: Trip, party: readonly HouseKnight[]): { game: Game; find: FindId } | null {
  const dice = branch(t.seed, 'find'), lucky = chance(dice, T.find), left = FIND_IDS.filter((f) => !theFind(game.armoury, f)), finder = party.find((k) => k.id === t.log[t.log.length - 1]!.last) ?? party[0];
  if (!lucky || !left.length || !finder) return null;
  const find = dice.pick(left);
  return { find, game: bringHome(game, { find, name: `the ${FINDS[find].name}` }, finder) };
}

/** What would happen to a trip under way if the week ended now, by where they are. */
export const ifLeft = ({ delve: { trip } }: Pick<Game, 'delve'>): 'stairs' | 'doors' | 'fight' | null => (!trip || trip.now.at === 'over' ? null : trip.now.at);


// ── Saving ─────────────────────────────────────────────────────────────────

const strings = (v: unknown): boolean => Array.isArray(v) && v.every((s) => typeof s === 'string');
/** Only what would stop it being opened, or the week being ended. One that is over is never saved, and a fight is only ever saved at its question: who they are is nobody's business here, and they may not live here any more. */
function isTrip(v: unknown): boolean {
  if (!isRecord(v)) return false;
  const kit = (p: unknown): boolean => isRecord(p) && typeof p.kind === 'string', delver = (d: unknown): boolean => isRecord(d) && Number.isFinite(d.health) && Number.isFinite(d.wind) && isRecord(d.who) && typeof d.who.id === 'string' && isRecord(d.who.stats) && kit(d.who.weapon) && kit(d.who.armour);
  return Number.isInteger(v.seed) && Array.isArray(v.party) && v.party.length === DELVE_TUNING.party && v.party.every(delver) && Array.isArray(v.bag) && Array.isArray(v.log) && Number.isFinite(v.pile)
    && Number.isInteger(v.floor) && (v.floor as number) >= 1 && (v.floor as number) <= DELVE_TUNING.floors && ['doors', 'fight', 'stairs'].includes(v.at as string)
    && (v.at !== 'fight' || (isRecord(v.fight) && isRecord(v.fight.door) && (FOES as readonly unknown[]).includes(v.fight.door.foe) && v.fight.asked === 'now' && Array.isArray(v.fight.pack) && Array.isArray(v.fight.rounds) && typeof v.fight.front === 'string'))
    && [v.hard, v.pays].every((n) => n === undefined || Number.isFinite(n));
}
export function checkDelve(v: unknown): string | null {
  if (!isRecord(v)) return 'not an object';
  const { deepest, trip, last } = v;
  return firstProblem(
    [Number.isInteger(v.season) && (v.season as number) >= 0, 'no telling when they last went down'], [strings(v.facts) && strings(v.tells) && strings(v.met), 'the notes are smudged'],
    [deepest === null || (isRecord(deepest) && Number.isInteger(deepest.floor) && Number.isInteger(deepest.season) && strings(deepest.names)), 'nobody remembers how deep'],
    [trip === null || (isRecord(trip) && isTrip(trip.before) && isTrip(trip.now)), 'three of them are lost under a hill'],
    [last === null || (isRecord(last) && Number.isInteger(last.turn) && Number.isInteger(last.floor) && Array.isArray(last.log) && strings(last.party) && isRecord(last.hurt)), 'the last trip makes no sense'],
  );
}

export const delve: System<Game, 'delve'> = {
  id: 'delve',
  fresh: () => ({ season: 0, facts: [], tells: [], met: [], deepest: null, trip: null, last: null }),
  check: checkDelve,
  // First of all, so that they are home, hurt and paid before anybody trains, mends or asks for wages.
  steps: [{ id: 'delve', when: 'village', run: (game) => (game.delve.trip ? step(game, turnBack(game.delve.trip.now)) : game) }],
  screens: [{
    id: 'delve', label: 'The hole', hello: 'delve', when: (game) => isOpen(game, 'delve'),
    notice: (game) => (game.delve.trip ? BOOKS.under : whyNotDown(game) === null ? BOOKS.open : null),
    // Not for merely being open: a dot every week at home would make it a duty.
    waiting: (game) => game.delve.trip !== null,
    load: () => import('../ui/screens/delve'),
  }],
};
