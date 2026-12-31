// src/knights/game/delve.ts — the hole under Barrow Hill joins the game: who may go down and when, what they take from the armoury, and what
// comes of it. What happens down there is src/knights/delve/, and docs/knights/delve.md says why it is like this.
//
// A trip is saved before anything of it is shown, and settled in the same save that ends it, so one that is over but not paid for can't exist.
import { FIND_IDS, FINDS, isForFoot, footOf, footPiece, ready, takeOut, theFind, thingIn, worn, type FindId } from '../armoury';
import { BOOKS, HAND, DELVE_HOUSE_TUNING as T, DELVE_TUNING, fallen, FOES, gotThem, hardFor, levelOf, listen, meet, newLore, paysFor, renownFor, startFetch, startTrip, turnBack, WHY_NOT, type FloorLog, type Foe, type Lore, type Thing, TREASURES, type Treasure, type Trip } from '../delve';
import { atHome, change, dayOf, giveXp, hurt, knightIn, note, seasonAt, send, turnOf, weeksIn, type HouseKnight } from '../house';
import { guarding, hitting, OLD_FOOT, PAIR_ARMOURS, type FootKit, type FootPiece, type PairArmour, type PairFighter, type PairWeapon } from '../pairs';
import { asFitted } from '../people';
import { branch, chance } from '../people/roll';
import { legsCost, tireBy } from '../tourney';
import { setsFor } from './armoury';
import { broughtUp, fetched, fetchNow, gearOn, lastOrders, leftThere, mayLeave, putRight, remembered, whyNotFetch, type Below, type Grave } from './below';
import { atSmith, fitHand, isWall, payTreasure, seeWall, validHand, type Hand } from './hand';
import { depthWeek, homeDepth, validDepths, type Depths } from './depths';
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
  /** Separate from the haul. */
  treasure?: Treasure;
  /** Nobody had walked out from as deep. */
  record?: true;
  log: readonly FloorLog[];
  /** Whoever was left behind on it, and whoever it went back for, and got. */
  left?: string; fetch?: { id: string; got: boolean };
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
  /** Somebody left behind, and everybody nobody went back for, oldest first (below.ts). Missing in a save from before that could happen. */
  below?: Below | null; graves?: readonly Grave[];
  hand?: Hand;
  /** The public depth table starts in the second spring. No entries are inferred for an older house. */
  depths?: Depths;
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
  if (game.delve.below) return WHY_NOT.somebody(game.delve.below.who.name);
  if (season === house.season) return remembered(game).some((g) => seasonAt({ ...dayOf(game.house), turn: g.turn }) === game.house.season) ? WHY_NOT.quiet : WHY_NOT.season;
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
  const onFoot = asFitted('delve', k.stats, k.look), off = legsCost(legsIn(game, k.id)), stats = off ? Object.fromEntries(Object.entries(onFoot).map(([s, n]) => [s, Math.max(1, n - off)])) as HouseKnight['stats'] : onFoot;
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

/** Send these, in this, for the week. The start of any trip. */
function away(game: Game, { party, bag }: Pack, begin: (fighters: readonly PairFighter[], bag: readonly Thing[]) => Trip): Done {
  const ids = party.map((p) => p.who), own = party.flatMap(({ kit }) => [kit.weapon, kit.armour].flatMap((t) => (t.id ? [t.id] : [])));
  if (new Set(own).size !== own.length || !party.every(({ kit }) => isTheirs(game, 'weapon', kit.weapon) && isTheirs(game, 'armour', kit.armour))) return { ok: false, message: WHY_NOT.gear };
  const sent = send(game.house, ids, { kind: 'delve', id: 'delve', title: BOOKS.errand });
  if (!sent.ok) return sent;
  const now = begin(party.map((p) => asDelver(game, knightIn(game.house, p.who)!, p.kit)), bag);
  // What they usually wear is still what they usually wear.
  const on = Object.fromEntries(party.map(({ who, kit: { weapon, armour } }) => [who, { ...(weapon.id ? { weapon: weapon.id } : {}), ...(armour.id ? { armour: armour.id } : {}) }])), armoury = { ...takeOut(game.armoury, on, turnOf(game.house)), wearing: game.armoury.wearing };
  const gone: Game = { ...game, house: sent.house, armoury, delve: { ...game.delve, trip: { before: now, now } } };
  return { ok: true, game: sentSpent(gone, ids.filter((id) => legsIn(game, id) === 'spent'), 'delve') };
}
/** Down they go. They are gone for the week, and so is what they have on. It is the only trip this season. */
export function goDown(game: Game, pack: Pack): Done {
  const why = whyNotDown(game);
  if (why) return { ok: false, message: why };
  if (pack.party.length !== DELVE_TUNING.party) return { ok: false, message: WHY_NOT.few };
  const seed = seedOf(game), hard = hardFor(levelOf(game.house.knights)), lore = loreOf(game.delve), gone = away(game, pack, (party, bag) => startTrip({ seed, party, bag, hard, pays: paysFor(hard) }));
  if (!gone.ok) return gone;
  listen(lore, seed);
  return { ok: true, game: { ...gone.game, delve: { ...gone.game.delve, ...written(lore), season: game.house.season } } };
}
/** Back down for whoever was left: one, two or three of them. It isn't this season's trip, and it can be tried again. Another set of doors every time. */
export function goFetch(game: Game, pack: Pack): Done {
  const why = whyNotFetch(game), { below } = game.delve;
  if (why || !below) return { ok: false, message: why ?? WHY_NOT.early };
  if (!pack.party.length || pack.party.length > DELVE_TUNING.party) return { ok: false, message: WHY_NOT.alone };
  const { who, floor, foe, tell } = below, hard = hardFor(levelOf(game.house.knights.filter((k) => k.id !== who.id))) - T.fetch.easier;
  const gone = away(game, pack, (party, bag) => startFetch({ seed: fetchSeed(game), party, bag, hard, fetch: { who, floor, foe, tell } }));
  return gone.ok ? { ok: true, game: { ...gone.game, delve: { ...gone.game.delve, below: { ...below, tries: below.tries + 1 } } } } : gone;
}
/** The way back to them, this time. */
export const fetchSeed = ({ house, delve: { below } }: Pick<Game, 'house' | 'delve'>): number => branch(house.seed, `fetch ${turnOf(house)} ${below?.tries ?? 0}`).int(1, 2_000_000_000);

/** One thing they did down there. If that was the end of it, it is settled as well. */
export function step(game: Game, now: Trip): Game {
  const { trip } = game.delve;
  if (!trip) return game;
  // Only reachIn can mark something taken. Keep it on the trip through every later floor, including a fight.
  const wall = trip.now.wall;
  if (now.wall?.taken !== wall?.taken || (wall?.taken && (now.left || now.fetch || !now.party.some((p) => p.who.id === wall.who)))) return game;
  if (wall?.taken || (wall && now.at === 'stairs' && now.floor === wall.floor)) now = { ...now, wall };
  else if (now.wall) { const { wall: _, ...plain } = now; now = plain; }
  // Somebody is only ever left because the house could, and the player said so.
  const leaving = now.left && !trip.now.left ? mayLeave(game, trip.now) : null;
  if (now.left && !trip.now.left && leaving?.id !== now.left.who.id) return game;
  const lore = loreOf(game.delve);
  for (const { door } of now.log.slice(trip.now.log.length)) meet(lore, door.foe, door.tell);
  const on: Game = { ...game, delve: { ...game.delve, ...written(lore), trip: { before: now.at === 'doors' ? now : trip.before, now } } }, next = leaving ? leftThere(on, now.left!, leaving.until) : on;
  if (now.at === 'stairs' && trip.now.at !== 'stairs') return seeWall(next);
  return now.at !== 'over' ? next : now.fetch ? settleFetch(next, now) : settleTrip(payTreasure(next), now);
}

/** The weeks somebody who fell misses: by where it was, or the same for everybody when all of them did. */
const weeksFor = (t: Trip, id: string): number => (t.out === 'carried' ? T.hurt.carried : (t.log.find((l) => l.down.includes(id))?.floor ?? t.floor) > DELVE_TUNING.black ? T.hurt.below : T.hurt.above);
/** Up they come: what it paid, who is hurt, how tired they are and what has to be mended. Only ever once, because after it there is no trip. */
function settleTrip(game: Game, t: Trip): Game {
  if (!game.delve.trip || !t.out) return game;
  const { out } = t, turn = turnOf(game.house), home = out === 'home', { floor } = t, down = fallen(t).map((d) => d.who.id), wins = t.log.filter((l) => l.end === 'beaten').length;
  const crowns = home ? t.pile : 0, renown = home ? renownFor(floor) : 0, line = home ? BOOKS.home(floor) : BOOKS[out], record = home && floor > (game.delve.deepest?.floor ?? 0);
  // Somebody may have gone since they went down. They are paid nothing, and miss nobody.
  const party = t.party.flatMap(({ who }) => { const k = knightIn(game.house, who.id); return k ? [k] : []; });
  let { house } = game;
  // The first time is news however it went. After that it has to be.
  const how = t.left ? null : out === 'carried' ? 'carried' : !home ? null : record && floor >= T.news ? 'record' : floor > DELVE_TUNING.black ? 'below' : null, first = out !== 'back' && !game.delve.last, teller = party.find((k) => !down.includes(k.id)) ?? party[0];
  const told = (how || first) && teller ? { what: 'delved' as const, more: { knightId: teller.id, told: { name: teller.name, floor: String(floor), ...(how ? { how } : {}) } } } : { what: 'delve' as const, more: {} };
  house = crowns || renown ? change(house, { crowns, renown }, line, told.what, told.more) : note(house, { what: told.what, text: line, ...told.more });
  for (const { id } of party) house = giveXp(house, id, T.xp * wins, BOOKS.training, 'delve');
  const weeks: Record<string, number> = {};
  for (const id of down) {
    if (!knightIn(house, id)) continue;
    house = hurt(house, id, weeksFor(t, id), BOOKS.hurt);
    weeks[id] = Math.max(0, (house.hurt[id] ?? 0) - turn - 1);
  }
  const tiredness = { ...game.legs.tiredness, ...Object.fromEntries(party.map(({ id }) => [id, tireBy(game.legs.tiredness[id], down.includes(id) ? T.tires.fell : T.tires.each)])) };
  const { armoury } = worn(game.armoury, t.party.map(({ who: { id, name, weapon, armour } }) => ({ id, name, foot: { weapon, armour } })), { turn, at: BOOKS.at, won: home ? t.party.map((d) => d.who.id) : [], toll: { trodden: [], dented: down } });
  const settled: Game = { ...game, house, armoury, legs: { ...game.legs, tiredness } }, found = home && floor === DELVE_TUNING.floors ? oddThing(settled, t, party) : null;
  const last: LastTrip = { turn, out, floor, crowns, renown, party: t.party.map((d) => d.who.id), hurt: weeks, log: t.log, ...(t.wall?.taken ? { treasure: t.wall.what } : {}), ...(found ? { find: found.find } : {}), ...(record ? { record: true as const } : {}), ...(t.left ? { left: t.left.who.id } : {}) };
  return homeDepth({ ...(found?.game ?? settled), delve: { ...game.delve, trip: null, last, deepest: record ? { floor, season: house.season, names: t.party.map((d) => d.who.name) } : game.delve.deepest } }, t);
}

/** Up they come from going back for somebody, with them or without. It pays nothing and teaches nothing, and anybody still on their feet can go again. */
function settleFetch(game: Game, t: Trip): Game {
  const { below } = game.delve;
  if (!t.out || !t.fetch || !below) return { ...game, delve: { ...game.delve, trip: null } };
  const turn = turnOf(game.house), theirs = t.fetch.who.id, got = gotThem(t), went = t.party.filter((d) => d.who.id !== theirs), party = went.flatMap(({ who }) => { const k = knightIn(game.house, who.id); return k ? [k] : []; }), down = went.filter((d) => d.health <= 0).map((d) => d.who.id);
  let house: Game['house'] = got ? game.house : note(game.house, { what: 'delve', text: BOOKS.notYet(below.who.name) });
  const weeks: Record<string, number> = {};
  for (const { id } of party) if (down.includes(id)) { house = hurt(house, id, weeksFor(t, id), BOOKS.hurt); weeks[id] = Math.max(0, (house.hurt[id] ?? 0) - turn - 1); }
  // Home, and if it didn't work, free to turn round and go again.
  if (!got) house = { ...house, busy: Object.fromEntries(Object.entries(house.busy).filter(([id, b]) => b.kind !== 'delve' || !party.some((k) => k.id === id))) };
  const tiredness = { ...game.legs.tiredness, ...Object.fromEntries(party.map(({ id }) => [id, tireBy(game.legs.tiredness[id], down.includes(id) ? T.tires.fell : T.tires.each)])) };
  // Whoever was down there went down in theirs, and it wants mending now it is up again.
  const dented = [...down, ...(got ? [theirs] : [])], wore = got ? t.party : went;
  const { armoury: used } = worn(game.armoury, wore.map(({ who: { id, name, weapon, armour } }) => ({ id, name, foot: { weapon, armour } })), { turn, at: BOOKS.at, won: got ? went.map((d) => d.who.id) : [], toll: { trodden: [], dented } });
  // What they had on can go down again with them today.
  const on = went.flatMap((d) => gearOn(d.who)), armoury = got ? used : { ...used, things: used.things.map((x) => { if (!on.includes(x.id) || x.used !== turn) return x; const { used: _, ...here } = x; return here; }) };
  const last: LastTrip = { turn, out: t.out, floor: t.floor, crowns: 0, renown: 0, party: went.map((d) => d.who.id), hurt: weeks, log: t.log, fetch: { id: theirs, got } }, home: Game = { ...game, house, armoury, legs: { ...game.legs, tiredness }, delve: { ...game.delve, trip: null, last } };
  const led = [t.log[t.log.length - 1]?.front, ...party.map((k) => k.id)].find((id) => id !== undefined && id !== theirs && party.some((k) => k.id === id));
  return got ? fetched(home, below, led ?? party[0]?.id ?? theirs) : home;
}

/** At the very bottom there is sometimes something nobody has got. A house that has them all has seen everything the skeletons own. */
function oddThing(game: Game, t: Trip, party: readonly HouseKnight[]): { game: Game; find: FindId } | null {
  const dice = branch(t.seed, 'find'), lucky = chance(dice, T.find), left = FIND_IDS.filter((f) => !theFind(game.armoury, f)), finder = party.find((k) => k.id === t.log[t.log.length - 1]!.last) ?? party[0];
  if (!lucky || !left.length || !finder) return null;
  const find = dice.pick(left);
  return { find, game: bringHome(game, { find, name: `the ${FINDS[find].name}` }, finder) };
}

/** Whoever went back for somebody this week and didn't get them has had their week, even if they were free to go again until it ended. Anybody sent somewhere else since is still there. */
function wornOut(game: Game): Game {
  const { last } = game.delve, turn = turnOf(game.house);
  if (!last?.fetch || last.fetch.got || last.turn !== turn) return game;
  return { ...game, house: { ...game.house, busy: { ...game.house.busy, ...Object.fromEntries(last.party.filter((id) => knightIn(game.house, id) && !game.house.busy[id]).map((id) => [id, { kind: 'delve' as const, id: 'delve', title: BOOKS.errand, freeFrom: turn + 1 }])) } } };
}

/** What would happen to a trip under way if the week ended now, by where they are. */
export const ifLeft = ({ delve: { trip } }: Pick<Game, 'delve'>): 'stairs' | 'doors' | 'fight' | null => (!trip || trip.now.at === 'over' ? null : trip.now.at);


// ── Saving ─────────────────────────────────────────────────────────────────

const strings = (v: unknown): boolean => Array.isArray(v) && v.every((s) => typeof s === 'string');
const isKit = (p: unknown): boolean => isRecord(p) && typeof p.kind === 'string', isWho = (w: unknown): boolean => isRecord(w) && typeof w.id === 'string' && typeof w.name === 'string' && isRecord(w.stats) && isKit(w.weapon) && isKit(w.armour);
/** Somebody who was left. A creature this version has never heard of can't be behind a door. */
const isLeft = (l: unknown): boolean => isRecord(l) && isWho(l.who) && Number.isInteger(l.floor) && (l.floor as number) >= 1 && (l.floor as number) <= DELVE_TUNING.floors && (FOES as readonly unknown[]).includes(l.foe) && typeof l.tell === 'string';
/** Only what would stop it being opened, or the week being ended. One that is over is never saved, and a fight is only ever saved at its question: who they are is nobody's business here, and they may not live here any more. */
function isTrip(v: unknown): boolean {
  if (!isRecord(v)) return false;
  const delver = (d: unknown): boolean => isRecord(d) && Number.isFinite(d.health) && Number.isFinite(d.wind) && isWho(d.who);
  return (v.wall === undefined || isWall(v.wall)) && Number.isInteger(v.seed) && Array.isArray(v.party) && (v.fetch ? v.party.length > 0 && v.party.length <= DELVE_TUNING.party + 1 : v.party.length + (v.left ? 1 : 0) === DELVE_TUNING.party) && v.party.every(delver) && [v.left, v.fetch].every((l) => l === undefined || isLeft(l)) && Array.isArray(v.bag) && Array.isArray(v.log) && Number.isFinite(v.pile)
    && Number.isInteger(v.floor) && (v.floor as number) >= 1 && (v.floor as number) <= DELVE_TUNING.floors && ['doors', 'fight', 'stairs'].includes(v.at as string)
    && (v.at !== 'fight' || (isRecord(v.fight) && isRecord(v.fight.door) && (FOES as readonly unknown[]).includes(v.fight.door.foe) && v.fight.asked === 'now' && Array.isArray(v.fight.pack) && Array.isArray(v.fight.rounds) && typeof v.fight.front === 'string'))
    && [v.hard, v.pays].every((n) => n === undefined || Number.isFinite(n));
}
export function checkDelve(v: unknown): string | null {
  if (!isRecord(v)) return 'not an object';
  const { deepest, trip, last, below, graves } = v;
  return firstProblem(
    [Number.isInteger(v.season) && (v.season as number) >= 0, 'no telling when they last went down'], [strings(v.facts) && strings(v.tells) && strings(v.met), 'the notes are smudged'],
    [deepest === null || (isRecord(deepest) && Number.isInteger(deepest.floor) && Number.isInteger(deepest.season) && strings(deepest.names)), 'nobody remembers how deep'],
    [trip === null || (isRecord(trip) && isTrip(trip.before) && isTrip(trip.now)), 'three of them are lost under a hill'],
    [validHand(v.hand, trip), 'no telling what was in the wall'],
    [validDepths(v.depths), 'the golden shovel has two stories'],
    [last === null || (isRecord(last) && (last.treasure === undefined || TREASURES.some((t) => t === last.treasure)) && Number.isInteger(last.turn) && Number.isInteger(last.floor) && Array.isArray(last.log) && strings(last.party) && isRecord(last.hurt)), 'the last trip makes no sense'],
    [below === undefined || below === null || (isLeft(below) && isRecord(below) && [below.since, below.until, below.tries].every(Number.isInteger)), 'nobody can say who is down there'],
    [graves === undefined || (Array.isArray(graves) && graves.every((g) => isRecord(g) && typeof g.id === 'string' && typeof g.name === 'string' && typeof g.line === 'string' && Number.isInteger(g.turn))), 'the stone can’t be read'],
  );
}

export const delve: System<Game, 'delve'> = {
  id: 'delve',
  fresh: () => ({ season: 0, facts: [], tells: [], met: [], deepest: null, trip: null, last: null, below: null, graves: [] }),
  check: checkDelve,
  // First of all, so that they are home, hurt and paid before anybody trains, mends or asks for wages.
  steps: [{ id: 'delve', when: 'village', run: (game) => fitHand(broughtUp(wornOut(game.delve.trip ? step(game, turnBack(game.delve.trip.now)) : game)), 'hook') },
    { id: 'delve-depths', when: 'village', run: depthWeek },
    // Before anybody retires, leaves or is hired: if that empties the house, somebody comes the same night, as they always do.
    { id: 'delve-below', when: 'season', run: lastOrders }],
  morning: putRight,
  screens: [{
    id: 'delve', label: 'The hole', hello: 'delve', when: (game) => isOpen(game, 'delve'),
    notice: (game) => {
      const smith = atSmith(game);
      return smith ? HAND.needs(smith.name) : game.delve.below ? BOOKS.still(game.delve.below.who.name) : game.delve.trip ? BOOKS.under : whyNotDown(game) === null ? BOOKS.open : null;
    },
    // Not for merely being open: a dot every week at home would make it a duty.
    waiting: (game) => game.delve.trip !== null || !!atSmith(game) || fetchNow(game),
    load: () => import('../ui/screens/delve'),
  }],
};
