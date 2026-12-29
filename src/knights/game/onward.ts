// src/knights/game/onward.ts — going straight on from one stage to the next and spending the week between them in tents: who may, who does,
// what it will mean, and what the week takes at its end. The rules every trip has are in road.ts, and every number is STAGES.tents.
import type { ConcernId } from '../road';
import { change, knightIn, note, turnOf, whereabouts, type HouseKnight, type HouseState } from '../house';
import { WEIGHTS } from '../memory';
import { tiringRoad } from '../road';
import { ONWARD_WORDS as SAY, STAGES, type Trip } from '../stages';
import { legsFor, restedBy, tireBy, textOf, type CargoId, type Legs, type Stop } from '../tourney';
import { ours, putOnRecord } from './memory';
import { backHome, concernThisWeek, howFar, mindedBy, neverArrived, onTheRoad, partyNow, roadFor, type Watch } from './road';
import { kitFor, nextUp, roadTo, stageNow, tourOf } from './tour';
import type { Game } from './systems';

const { tents: T } = STAGES;
type Done = { ok: true; game: Game } | { ok: false; message: string };

/** In tents by the next host, this week or in the week of the stage itself. */
export const camped = ({ stages: { trip } }: Pick<Game, 'stages'>): boolean => trip?.camped === true;
/** The stage they are camped beside, in the week before it. Null in every other week. */
export const tentsBy = (game: Pick<Game, 'stages' | 'competitions' | 'house'>): Stop | null => (camped(game) && !stageNow(game) ? roadTo(game) : null);

/** The stage you could go straight on to, or null: there has to be one in two weeks, and it can't be yours. */
export function nextStop(game: Pick<Game, 'competitions' | 'house'>): Stop | null {
  const { season, week, colours } = game.house;
  return season > 1 || week >= T.from ? tourOf(game).find((s) => s.week === week + 2 && s.host !== colours) ?? null : null;
}
/** Whether to go home or straight on is a question today: you came with the wagon, it is all over, and there is somewhere to go. */
export function canGoOn(game: Game): boolean {
  const { trip } = game.stages, stop = stageNow(game);
  return !!stop && trip?.stage === stop.id && trip.how === 'wagon' && !onTheRoad(game) && !nextUp(game) && !game.competitions.running && partyNow(game).length > 0 && nextStop(game) !== null;
}
/** Whoever is going on, as things stand. */
export const goingOn = ({ stages: { trip }, house }: Pick<Game, 'stages' | 'house'>): string[] => (trip?.on ?? []).filter((id) => knightIn(house, id));
/** These go on and the rest go home. Nobody at all is everybody going home. It can be changed until the week ends. */
export function goOn(game: Game, ids: readonly string[]): Done {
  const { trip } = game.stages, party = partyNow(game).map((k) => k.id);
  if (!trip || !canGoOn(game)) return { ok: false, message: SAY.no.none };
  if (!ids.every((id) => party.includes(id))) return { ok: false, message: SAY.no.home };
  const { on: _, ...rest } = trip;
  return { ok: true, game: { ...game, stages: { ...game.stages, trip: ids.length ? { ...rest, on: party.filter((id) => ids.includes(id)) } : rest } } };
}

/** What is still on the wagon after a stage: the supper has been eaten and the stall has sold out. */
export const leftOver = (cargo: readonly CargoId[]): CargoId[] => cargo.filter((c) => c !== 'feast' && c !== 'goods');

// ── What it will mean ──────────────────────────────────────────────────────

const later = (h: HouseState): HouseState => ({ ...h, week: h.week + 1 });
export interface Onward {
  stop: Stop; cargo: readonly CargoId[];
  /** Events they haven't the kit for. A secret says nothing. */
  cannot: readonly string[];
  supper: number;
  /** What needs watching at home while they are in tents, and who would do it. */
  home: { id: ConcernId; watch: Watch } | null;
  /** Nobody at all would be at home. */
  empty: boolean;
  /** Whether hurt knights mend as they would at home. */
  healer: boolean;
}
export function onwardFor(game: Game, ids: readonly string[]): Onward | null {
  const stop = nextStop(game), { trip } = game.stages;
  if (!stop || !trip) return null;
  const cargo = leftOver(trip.cargo), next = later(game.house), id = concernThisWeek({ ...game, house: next }), free = next.knights.filter((k) => !ids.includes(k.id) && whereabouts(next, k.id).at === 'home');
  return {
    stop, cargo, supper: T.supper * ids.length, healer: cargo.includes('healer'), empty: !free.length,
    cannot: stop.events.filter((o) => { const kit = kitFor(o); return !o.stage!.secret && kit && !cargo.includes(kit); }).map((o) => textOf(o).title),
    home: id ? { id, watch: mindedBy({ ...game, house: next }, id, ids) } : null,
  };
}
/** How somebody would be on the morning of the next stage: by way of home and the road, or straight from a tent. Neither trains, and nothing happens on the way. */
export function legsBy(game: Game, id: string, stop: Stop): { home: Legs; tents: Legs } {
  const k = knightIn(game.house, id), now = game.legs.tiredness[id];
  return { home: legsFor(tireBy(restedBy(now, k?.age), tiringRoad(howFar(game, stop)))), tents: legsFor(restedBy(now, k?.age, T.less)) };
}

// ── The week in tents ──────────────────────────────────────────────────────

/** Put them in tents for this week and the stage's, whether they are hurt or not. */
const pitch = (h: HouseState, ids: readonly string[], stop: Stop, title: string): HouseState => ({ ...h, busy: { ...h.busy, ...Object.fromEntries(ids.map((id) => [id, { kind: 'competition' as const, id: stop.id, title, freeFrom: turnOf(h) + 2 }])) } });

/** The trip a new week begins with. Whoever went on is in tents by the next host, and stays in them until that stage is over. */
export function wakeInTents(game: Game, was: Trip | null, title: (stop: Stop) => string): Game {
  const here = stageNow(game), none = { ...game, stages: { ...game.stages, trip: null } }, concern = concernThisWeek(game), home = concern ? { home: { concern } } : {};
  if (was?.camped && was.how === 'wagon' && here?.id === was.stage) {
    const { home: _, ...trip } = was;
    return { ...game, stages: { ...game.stages, trip: { ...trip, ...home } } };
  }
  const ids = (was?.on ?? []).filter((id) => knightIn(game.house, id)), stop = tourOf(game).find((s) => s.week === game.house.week + 1);
  if (!ids.length || !stop || here || stop.host === game.house.colours) return none;
  const cargo = leftOver(was!.cargo), turn = turnOf(game.house), slow = cargo.includes('healer') ? [] : ids.filter((id) => (game.house.hurt[id] ?? 0) > turn);
  const hurt = slow.length ? { ...game.house.hurt, ...Object.fromEntries(slow.map((id) => [id, game.house.hurt[id]! + T.slower])) } : game.house.hurt;
  return { ...game, house: { ...pitch(game.house, ids, stop, title(stop)), hurt }, stages: { ...game.stages, trip: { stage: stop.id, how: 'wagon', cargo, party: ids, camped: true, road: roadFor(game, stop, cargo), ...home } } };
}

/** The end of it: supper is paid for and the land has been minded, or they never got there and are home again. */
export function endOfTents(game: Game, place: string): Game {
  const stop = tentsBy(game), party = game.stages.trip?.party ?? [];
  if (!stop) return game;
  const g = neverArrived(game, place);
  if (g !== game) return { ...g, house: { ...g.house, busy: Object.fromEntries(Object.entries(g.house.busy).filter(([id, b]) => !(party.includes(id) && b.id === stop.id))) } };
  const cost = Math.min(g.house.crowns, T.supper * partyNow(g).length);
  return backHome(cost ? { ...g, house: change(g.house, { crowns: -cost }, SAY.supper) } : g);
}

/** How long the house has stood empty, and what that comes to when it has been long enough. */
export function countEmpty(game: Game): Game {
  const { empty: was = 0, ...stages } = game.stages, anybody = game.house.knights.some((k) => whereabouts(game.house, k.id).at !== 'busy');
  if (anybody) return was ? { ...game, stages } : game;
  const g: Game = { ...game, stages: { ...stages, empty: was + 1 } }, here = game.families.here.map((s) => s.id);
  if ((was + 1) % T.empty) return g;
  const seen = { ...g, house: note(g.house, { what: 'news', text: SAY.empty(was + 1, here.length > 0) }) };
  return here.length ? putOnRecord(seen, [{ what: 'unminded', by: ours(seen), to: ours(seen, ...here), weight: WEIGHTS.unminded }]) : seen;
}
/** Whoever is in tents this week and could do something with it. */
export const inTents = (game: Game): HouseKnight[] => (tentsBy(game) && !onTheRoad(game) ? partyNow(game).filter((k) => (game.house.hurt[k.id] ?? 0) <= turnOf(game.house)) : []);
