// src/knights/game/onward.ts — going straight on from one stage to the next and spending the week between them in tents: who may, who does,
// what it will mean, and what the week takes at its end. The rules every trip has are in road.ts, and every number is STAGES.tents.
import { WHY_NOT } from '../delve';
import type { ConcernId } from '../road';
import { atHome, downTheHole, giveXp, TRAINING, trainingRate, change, knightIn, note, send, turnOf, whereabouts, type HouseKnight, type HouseState } from '../house';
import { WEIGHTS } from '../memory';
import { tiringRoad } from '../road';
import { ONWARD_WORDS as SAY, STAGES, type Trip } from '../stages';
import { legsFor, restedBy, tireBy, textOf, type CargoId, type Legs, type Stop } from '../tourney';
import { warm } from '../neighbours';
import { COUNTRY, isFarOff, previewQuest, questDef, sendQuest, type Offer as QuestOffer, type QuestPreview } from '../quests';
import { scouted, toWatch, type Watchable } from './camp';
import { soupAt } from './legs';
import { ours, putOnRecord } from './memory';
import { homeThisWeek } from './quests';
import { backHome, concernThisWeek, howFar, mindedBy, neverArrived, onTheRoad, partyNow, roadFor, tired, type Watch } from './road';
import { heldToday, kitFor, nextUp, roadTo, stageNow, tourOf } from './tour';
import { raidComing } from './troubled';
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
/** Why nobody can, though there is somewhere to go, or null: the week in between is the one somebody has to be fetched in. */
export const whyNotOn = ({ delve: { below } }: Pick<Game, 'delve'>): string | null => (below ? WHY_NOT.down(below.who.name) : null);
/** Whoever is going on, as things stand. */
export const goingOn = ({ stages: { trip }, house }: Pick<Game, 'stages' | 'house'>): string[] => (trip?.on ?? []).filter((id) => knightIn(house, id));
/** These go on and the rest go home. Nobody at all is everybody going home. It can be changed until the week ends. */
export function goOn(game: Game, ids: readonly string[]): Done {
  const { trip } = game.stages, party = partyNow(game).map((k) => k.id);
  if (!trip || !canGoOn(game)) return { ok: false, message: SAY.no.none };
  if (!ids.every((id) => party.includes(id))) return { ok: false, message: SAY.no.home };
  const why = whyNotOn(game);
  if (ids.length && why) return { ok: false, message: why };
  const { on: _, ...rest } = trip;
  return { ok: true, game: { ...game, stages: { ...game.stages, trip: ids.length ? { ...rest, on: party.filter((id) => ids.includes(id)) } : rest } } };
}

/** What is still on the wagon after a stage: the supper has been eaten. The stall fills up again from whatever the locals can't sell each other. */
export const leftOver = (cargo: readonly CargoId[]): CargoId[] => cargo.filter((c) => c !== 'feast');

// ── What it will mean ──────────────────────────────────────────────────────

const later = (h: HouseState): HouseState => ({ ...h, week: h.week + 1 });
export interface Onward {
  stop: Stop; cargo: readonly CargoId[];
  /** Extra rest at home with this party in tents. */
  soup: number;
  /** Events they haven't the kit for. A secret says nothing. */
  cannot: readonly string[];
  supper: number;
  /** Crowns for odd jobs, if nobody finds anything better to do. */
  jobs: number;
  /** What needs watching at home while they are in tents, and who would do it. */
  home: { id: ConcernId; watch: Watch } | null;
  /** Raiders are expected that week or the next. */
  raid: boolean;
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
    stop, cargo, soup: soupAt(next, (who) => ids.includes(who)), supper: T.supper * ids.length, jobs: T.jobs * ids.filter((k) => (next.hurt[k] ?? 0) <= turnOf(next)).length, healer: cargo.includes('healer'), empty: !free.length, raid: [1, 2].includes((raidComing(game)?.turn ?? 0) - turnOf(game.house)),
    cannot: stop.events.filter((o) => { const kit = kitFor(o); return !o.stage!.secret && kit && !cargo.includes(kit); }).map((o) => textOf(o).title),
    home: id ? { id, watch: mindedBy({ ...game, house: next }, id, ids) } : null,
  };
}
/** How somebody would be on the morning of the next stage: by way of home and the road, or straight from a tent. Neither trains, and nothing happens on the way. */
export function legsBy(game: Game, id: string, stop: Stop, on: readonly string[] = goingOn(game)): { home: Legs; tents: Legs } {
  const k = knightIn(game.house, id), now = game.legs.tiredness[id], next = later(game.house);
  // For their own trip home a cook brings the ladle, even if they are currently down for a tent.
  const soup = whereabouts(next, id).at === 'home' ? soupAt(next, (who) => who !== id && on.includes(who)) : 0;
  return { home: legsFor(tireBy(restedBy(now, k?.age, -soup), tiringRoad(howFar(game, stop)))), tents: legsFor(restedBy(now, k?.age, T.less)) };
}

// ── The week in tents ──────────────────────────────────────────────────────

/** Put them in tents for this week and the stage's, whether they are hurt or not. Nobody is in a tent and down a hole. */
const pitch = (h: HouseState, ids: readonly string[], stop: Stop, title: string, weeks = 2): HouseState => ({ ...h, busy: { ...h.busy, ...Object.fromEntries(ids.filter((id) => !downTheHole(h, id)).map((id) => [id, { kind: 'competition' as const, id: stop.id, title, freeFrom: turnOf(h) + weeks }])) } });

/** The trip a new week begins with. Whoever went on is in tents by the next host, and stays in them until that stage is over. */
export function wakeInTents(game: Game, was: Trip | null, title: (stop: Stop) => string): Game {
  const here = stageNow(game), none = { ...game, stages: { ...game.stages, trip: null } }, concern = concernThisWeek(game), home = concern ? { home: { concern } } : {};
  if (was?.camped && was.how === 'wagon' && here?.id === was.stage) {
    const { home: _, ...trip } = was, { week } = was, party = (was.party ?? []).filter((id) => knightIn(game.house, id));
    // Anybody who was on a quest is back in camp, on their feet or not, and the host has heard how it went.
    const g: Game = { ...game, house: pitch(game.house, party, here, title(here), 1), neighbours: here.host ? warm(game.neighbours, here.host, homeThisWeek(game).filter((n) => isFarOff(n.questId)).reduce((n, r) => n + (r.success ? T.heard : -T.heard), 0)) : game.neighbours, stages: { ...game.stages, trip: { ...trip, ...home } } };
    const seen = week?.scout && party.includes(week.scout.who) ? scouted(g, week.scout.event) : undefined;
    return seen ? { ...g, stages: { ...g.stages, trip: { ...g.stages.trip!, scouted: seen } } } : g;
  }
  const ids = (was?.on ?? []).filter((id) => knightIn(game.house, id)), stop = tourOf(game).find((s) => s.week === game.house.week + 1);
  if (!ids.length || !stop || here || stop.host === game.house.colours || whyNotOn(game)) return none;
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
  const paid = jobsNow(g), fed = cost ? change(g.house, { crowns: -cost }, SAY.supper) : g.house;
  return setOut(backHome({ ...g, house: paid ? change(fed, { crowns: paid }, SAY.jobs) : fed }));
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

/** What the locals will pay for odd jobs this week: so much for everybody who is on their feet and not on a quest or watching anybody. Training hard leaves the evenings. */
export const jobsNow = (game: Game): number => T.jobs * aboutCamp(game).length;
/** Whoever is in camp all week. */
const aboutCamp = (game: Game): HouseKnight[] => inTents(game).filter((k) => ['rest', 'drill'].includes(doingNow(game, k.id).what));
/** They practise behind the tents, and learn as much as in a week at home. */
export const practise = (game: Game): HouseState => aboutCamp(game).reduce((h, k) => giveXp(h, k.id, Math.round(TRAINING.week * trainingRate(game.house, k.id)), SAY.practised, 'training'), game.house);

// ── Sending for somebody ───────────────────────────────────────────────────

/** Whoever could still come from home to meet the wagon: anybody free, until the first event starts. */
export function couldCome(game: Game): HouseKnight[] {
  const { trip } = game.stages, stop = stageNow(game);
  return stop && camped(game) && trip?.stage === stop.id && !heldToday(game).length && !game.competitions.running ? atHome(game.house) : [];
}
/** They ride over by themselves, tired by the road like anybody else, and nobody has time to stop for anything on it. */
export function sendFor(game: Game, ids: readonly string[], title: string): Done {
  const { trip } = game.stages, stop = stageNow(game), free = couldCome(game);
  if (!trip || !stop || !ids.length || !ids.every((id) => free.some((k) => k.id === id))) return { ok: false, message: SAY.no.free };
  const sent = send(game.house, ids, { kind: 'competition', id: stop.id, title });
  return sent.ok ? { ok: true, game: tired({ ...game, house: sent.house, stages: { ...game.stages, trip: { ...trip, party: [...(trip.party ?? []), ...ids] } } }, ids, tiringRoad(howFar(game, stop))) } : sent;
}

// ── What there is to do ────────────────────────────────────────────────────

/** The two quests in the host's country, as if they were on the board. They are about the old lord or lady, so there are none once the house has changed hands. */
export function farOffers(game: Pick<Game, 'stages' | 'competitions' | 'house' | 'neighbours' | 'quests'>): QuestOffer[] {
  const stop = tentsBy(game), lord = stop?.host ? game.neighbours.neighbours.find((n) => n.house === stop.host)?.who : undefined, { week } = game.quests;
  return lord && lord in COUNTRY ? COUNTRY[lord as keyof typeof COUNTRY].map((questId) => ({ id: `${questId}-${week}`, questId, since: week, lastWeek: week })) : [];
}
export type Doing = { what: 'rest' } | { what: 'drill' } | { what: 'quest'; id: string } | { what: 'scout'; event: string };
/** What somebody in tents is doing with the week. */
export function doingNow({ stages: { trip, drill } }: Pick<Game, 'stages'>, id: string): Doing {
  const quest = Object.entries(trip?.week?.quests ?? {}).find(([, ids]) => ids.includes(id)), scout = trip?.week?.scout;
  return quest ? { what: 'quest', id: quest[0] } : scout?.who === id ? { what: 'scout', event: scout.event } : drill.includes(id) ? { what: 'drill' } : { what: 'rest' };
}
/** Events the host is sending somebody to that there is anything to see before. */
export const toScout = (game: Game): Watchable[] => { const stop = tentsBy(game); return stop?.host ? toWatch(game, stop.host, stop) : []; };
/** The best chance these would have at one of them, and everything else the page says. */
export function farOuting(game: Game, offerId: string, ids: readonly string[]): QuestPreview | null {
  const seen = previewQuest({ ...game.quests, offers: farOffers(game) }, game.house.knights, offerId, ids);
  return seen.ok ? seen.preview : null;
}
/** Why somebody can't do this with the week, or null. */
export function whyNotDo(game: Game, id: string, d: Doing): string | null {
  if (!inTents(game).some((k) => k.id === id)) return SAY.no.home;
  if (d.what === 'scout') return toScout(game).some((w) => w.event.id === d.event) ? null : SAY.no.nothing;
  if (d.what !== 'quest') return null;
  const offer = farOffers(game).find((o) => o.id === d.id);
  if (!offer) return SAY.no.nothing;
  const [, most] = questDef(offer.questId).party, on = (game.stages.trip?.week?.quests[d.id] ?? []).filter((o) => o !== id);
  return on.length >= most ? SAY.no.full(most) : null;
}
/** Tell them what to do with the week. It can be changed until the week ends, and nothing happens before then. */
export function doWith(game: Game, id: string, d: Doing): Done {
  const { trip } = game.stages, why = whyNotDo(game, id, d);
  if (why || !trip) return { ok: false, message: why ?? SAY.no.home };
  const quests = Object.fromEntries(Object.entries(trip.week?.quests ?? {}).map(([q, ids]) => [q, ids.filter((o) => o !== id)] as const).filter(([, ids]) => ids.length)), was = trip.week?.scout;
  if (d.what === 'quest') quests[d.id] = [...(quests[d.id] ?? []), id];
  const scout = d.what === 'scout' ? { who: id, event: d.event } : was?.who === id ? undefined : was, { week: _, ...rest } = trip, busy = Object.keys(quests).length > 0 || scout;
  return { ok: true, game: { ...game, stages: { ...game.stages, drill: [...game.stages.drill.filter((o) => o !== id), ...(d.what === 'drill' ? [id] : [])], trip: { ...rest, ...(busy ? { week: { quests, ...(scout ? { scout } : {}) } } : {}) } } } };
}
/** The week is nearly over, so whoever is on a quest has been on it, and comes back with everybody else who was. */
function setOut(game: Game): Game {
  const offers = farOffers(game), free = new Set(inTents(game).map((k) => k.id));
  return Object.entries(game.stages.trip?.week?.quests ?? {}).reduce((g, [offerId, ids]) => {
    const offer = offers.find((o) => o.id === offerId), going = ids.filter((id) => free.has(id)), sent = sendQuest({ ...g.quests, offers: offers }, g.house.knights, offerId, going);
    if (!offer || !sent.ok) return g;
    const errand = { kind: 'quest' as const, id: offerId, title: questDef(offer.questId).title, freeFrom: turnOf(g.house) + 1 };
    return { ...g, quests: { ...sent.state, offers: g.quests.offers }, house: { ...g.house, busy: { ...g.house.busy, ...Object.fromEntries(going.map((id) => [id, errand])) } } };
  }, game);
}
/** Whoever is watching the locals has the week for nothing else: they neither rest nor train. */
export const scouting = (game: Pick<Game, 'stages'>): string[] => { const who = game.stages.trip?.week?.scout?.who; return who ? [who] : []; };
