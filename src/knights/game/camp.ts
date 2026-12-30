// src/knights/game/camp.ts — the evening before a stage in the house game: whether there is one, what every camp has brought, and what the
// one thing you do with it does. What there is to do, and every number, is in src/knights/camp/.
import { type HouseId } from '../../art/knights';
import { GEAR, SLOTS, type Kit, type Piece, type Slot } from '../../match/joust';
import { isHorse, kitWords, pieceName, thingIn } from '../armoury';
import { atTheTable, stillNot, tiesAmong } from '../bonds';
import { broughtBy, CAMP, CAMP_WORDS as SAY, choice, CHOICE_IDS, comesOf, doesText, planFor, type ChoiceId, type Does, type Evening, type Hint, type Picks, type Plan, type PlanText } from '../camp';
import { TRICK_WORDS as TRICK, type TrickId } from '../camp/underhand';
import { DEAL_WORDS as DEAL } from '../deals';
import { rivalPlacing } from '../melee';
import { ANSWER_TO, pairTold, theirCall, WAY_INFO } from '../pairs';
import { rivalPosts } from '../siege';
import { atHome, bonded, knightIn, turnOf, type HouseKnight } from '../house';
import { warm, houseName, lordAt } from '../neighbours';
import { branch } from '../people/roll';
import { FORMER_WORDS, habitIn } from '../rivals';
import { STYLES } from '../rivals/styles';
import { currentMelee, currentPairs, currentStorm, numbersOf, suitability, textOf, type CargoId, type Competition, type Entrant, type Offer, type RivalHouse, type Stop } from '../tourney';
import { whoComes } from './competitions';
import { dealsTonight, dealStory, ridesFromNext, strikeDeal, type Deal } from './deals';
import { rivalsOf } from './houses';
import { doTrick, inTheNight, tricksNow, watchedNow, wrongBow } from './underhand';
import { legsIn } from './legs';
import { asKnown } from './ready';
import { onTheRoad, partyNow, tired } from './road';
import { heldToday, stageNow } from './tour';
import type { Game } from './systems';

type Done = { ok: true; game: Game } | { ok: false; message: string };
const no = (message: string): Done => ({ ok: false, message });

/** Whether stages have evenings yet. */
const evenings = ({ house: { season, week } }: Pick<Game, 'house'>): boolean => season > 1 || week >= CAMP.from;

// ── What they brought ──────────────────────────────────────────────────────

/** Every rival house with what it has on its wagon at this week's stage, for the draw. */
export function asPacked(game: Game, houses: readonly RivalHouse[]): RivalHouse[] {
  const stop = evenings(game) ? stageNow(game) : null;
  return stop ? houses.map((h) => ({ ...h, riders: h.riders.filter((r) => !ridesFromNext(game, r.id)), brought: broughtBy(game.house.seed, stop, h.house, h.style) })) : [...houses];
}
/** The eight camps round the fire, yours first and then the host's. */
export interface Camp { house: HouseId; lord: string | null; cargo: readonly CargoId[]; yours: boolean; host: boolean }
export function camps(game: Game): Camp[] {
  const { house: { seed, colours }, stages: { trip } } = game, stop = stageNow(game);
  if (!stop) return [];
  const theirs = rivalsOf(game).map((h) => ({ house: h.house, lord: lordAt(game, h.house)?.name ?? null, cargo: broughtBy(seed, stop, h.house, h.style), yours: false, host: h.house === stop.host }));
  return [{ house: colours, lord: null, cargo: trip?.cargo ?? [], yours: true, host: stop.host === colours }, ...theirs.sort((a, b) => Number(b.host) - Number(a.host))];
}

// ── The evening ────────────────────────────────────────────────────────────

/** You are there, nothing has started, and you haven't done anything with the evening. */
export function campOpen(game: Game): boolean {
  const { stages: { trip }, competitions: { running } } = game, stop = stageNow(game);
  return !!trip && !!stop && trip.stage === stop.id && (trip.how === 'wagon' || trip.how === 'host') && evenings(game) && !trip.evening && !onTheRoad(game) && !running && !heldToday(game).length;
}
/** Everybody of yours who is there and on their feet. */
export const inCamp = (game: Pick<Game, 'stages' | 'house'>): HouseKnight[] => (game.stages.trip?.how === 'host' ? atHome(game.house) : partyNow(game).filter((k) => (game.house.hurt[k.id] ?? 0) <= turnOf(game.house)));

/** Somebody or something to spend it on. `id` is what `spendEvening` wants. */
export interface Target { id: string; other?: string }
/** Whom you could sit with: every two who aren't speaking, and then everybody young enough to be nervous. */
export const yourOwn = (game: Pick<Game, 'stages' | 'house'>): Target[] => { const here = inCamp(game); return [...tiesAmong(here).filter((t) => t.feeling === 'notSpeaking').map(({ a, b }) => ({ id: a.id, other: b.id })), ...here.filter((k) => (k.age ?? 99) < CAMP.nervous.under).map((k) => ({ id: k.id }))]; };
/** The horses that came: whichever belong to somebody who is here. */
const horsesHere = (game: Game): string[] => [...new Set(inCamp(game).flatMap((k) => { const t = thingIn(game.armoury, game.armoury.wearing[k.id]?.horse); return isHorse(t) ? [t.id] : []; }))];
const horseNames = (game: Game): string => { const all = horsesHere(game).map((id) => thingIn(game.armoury, id)!.horse!.name); return all.length ? `${all.length < 2 ? all[0] : `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`} ${all.length < 2 ? 'gets' : 'get'}` : ''; };
/** Nothing would go lame between two jousts anyway. */
const isSafe = ({ stages: { trip } }: Pick<Game, 'stages'>): boolean => !trip || trip.how === 'host' || trip.cargo.includes('horse') || !trip.cargo.includes('joust');

/** Somebody has laid you a place, and minds if you don't come: Lady Marrowfat, at her own stage. */
export const expectedBy = (game: Game): HouseId | null => { const host = stageNow(game)?.host; return host && host !== game.house.colours && game.neighbours.neighbours.some((n) => n.house === host && n.who === 'soup') ? host : null; };

/** Which houses you could do this with: any of them, but a host who has cooked for you already won't come to your own table. */
export const housesFor = (game: Game, id: ChoiceId): HouseId[] => { const lady = id === 'table' ? expectedBy(game) : null; return camps(game).filter((c) => !c.yours && c.house !== lady).map((c) => c.house); };

/** Why this can't be done tonight, or null. */
export function whyNotEvening(game: Game, id: ChoiceId): string | null {
  const { trip } = game.stages, stop = stageNow(game);
  if (!campOpen(game) || !trip || !stop) return SAY.no.none;
  if (id === 'dine') return stop.host ? null : SAY.no.host;
  if (id === 'table') return trip.cargo.includes('feast') ? null : SAY.no.supper;
  if (id === 'own') return yourOwn(game).length ? null : SAY.no.own;
  if (id === 'deal') { const { sell, buy, tempt } = dealsTonight(game); return sell || buy.length || tempt ? null : DEAL.no.nobody; }
  if (id === 'underhand') return tricksNow(game).length ? null : TRICK.no.none;
  if (id === 'horses') return isSafe(game) && !horsesHere(game).some((h) => thingIn(game.armoury, h)!.horse!.tired) ? SAY.no.horses : null;
  return null;
}
export interface Row {
  id: ChoiceId; label: string; pitch: string; why: string | null;
  picks: readonly Picks[];
  /** What it does, as far as it can be said before anybody is picked. */
  text: PlanText;
  /** The same for somebody nervous, where it is different. */
  alone?: PlanText;
}
/** Who is in the deal tent, and that going costs nothing but the evening. */
function inTheTent(game: Game, minds: string): PlanText { const { sell, buy, tempt } = dealsTonight(game); return { first: [DEAL.tent(sell?.knight.name, buy.length, !!tempt), minds].filter(Boolean).join(' '), maybe: [] }; }
/** Everything there is to do, said in full. */
export function eveningRows(game: Game): Row[] {
  const stop = stageNow(game), home = stop?.host === game.house.colours, lady = expectedBy(game);
  return CHOICE_IDS.map((id) => {
    const c = choice(id), own = id === 'own' ? yourOwn(game) : [], beside = home && id === 'dine', names = { house: id === 'dine' && stop?.host && !home ? houseName(game, stop.host) : undefined, horses: horseNames(game), safe: isSafe(game) }, minds = lady && id !== 'dine' ? SAY.does.dislikes(houseName(game, lady)) : '';
    const tell = (p: Plan): PlanText => { const t = doesText(p, names); return minds ? { ...t, first: [t.first === SAY.does.nothing ? '' : t.first, minds].filter(Boolean).join(' ') } : t; };
    return { id, label: beside ? SAY.beside.label : c.label, pitch: beside ? SAY.beside.pitch : c.pitch, why: whyNotEvening(game, id), picks: beside ? ['house', 'who'] : c.picks, text: id === 'deal' ? inTheTent(game, minds) : id === 'underhand' ? { first: [TRICK.range, watchedNow(game) ? TRICK.watched : '', TRICK.nobody, minds].filter(Boolean).join(' '), maybe: [{ good: false, text: TRICK.caught }] } : tell(planFor(id, own.length > 0 && !own.some((t) => t.other))), ...(own.some((t) => t.other) && own.some((t) => !t.other) ? { alone: tell(planFor('own', true)) } : {}) };
  });
}

/** Whom a house is sending to each event there is something to see before: its jouster, and the best of its side for a melee or the castle. Nobody knows who is sent to a secret. */
export interface Watchable { event: Offer; rider: Entrant; /** How many more there are in the side. */ more: number }
export const toWatch = (game: Game, house: HouseId, stop: Stop | null = stageNow(game)): Watchable[] => (stop?.events ?? []).flatMap((event) => {
  const numbers = numbersOf(event), { sport = 'joust' } = numbers;
  if (event.stage?.secret || !(sport === 'joust' || sport === 'melee' || sport === 'castle' || sport === 'pairs')) return [];
  const side = whoComes(game, event).filter((e) => e.house === house).sort((a, b) => suitability(numbers, b) - suitability(numbers, a));
  return side[0] ? [{ event, rider: side[0], more: side.length - 1 }] : [];
});

export interface EveningWith { /** The event you want to see somebody practise for. */ event?: string | undefined; /** Whose hand you are shaking. */ deal?: Deal | undefined; /** What is to be done in the dark. */ trick?: TrickId | undefined; who?: string | undefined; other?: string | undefined; house?: HouseId | undefined }
/** Do it. It is worked out and written down here, before anybody is told how it went. */
export function spendEvening(game: Game, id: ChoiceId, { who, other, house: asked, event, deal, trick }: EveningWith = {}): Done {
  const why = whyNotEvening(game, id), stop = stageNow(game), { trip } = game.stages;
  if (why || !stop || !trip) return no(why ?? SAY.no.none);
  const { seed, colours } = game.house, row = eveningRows(game).find((r) => r.id === id)!, house = row.picks.includes('house') ? asked : id === 'dine' ? stop.host ?? undefined : undefined;
  if (row.picks.includes('who') && !inCamp(game).some((k) => k.id === who)) return no(SAY.no.who);
  if (row.picks.includes('own') && !yourOwn(game).some((t) => t.id === who && t.other === other)) return no(SAY.no.own);
  if (row.picks.includes('house') && !housesFor(game, id).some((h) => h === house)) return no(SAY.no.house);
  const seen = row.picks.includes('event') && house ? toWatch(game, house).find((w) => w.event.id === event) : undefined;
  if (row.picks.includes('event') && !seen) return no(SAY.no.event);
  if (row.picks.includes('deal') && !deal) return no(DEAL.no.gone);
  const struck = row.picks.includes('deal') ? strikeDeal(game, deal!) : null;
  if (struck && !struck.ok) return struck;
  const dark = row.picks.includes('trick') ? (trick ? doTrick(game, trick, house, who) : { ok: false as const, message: TRICK.pick }) : null;
  if (dark && !dark.ok) return dark;
  const plan = planFor(id, !other), dice = branch(seed, `evening ${stop.id} ${id}`), came = comesOf(plan, dice.next()), lady = id === 'dine' ? null : expectedBy(game), does: Does[] = [plan.always, ...(came === undefined ? [] : [plan.maybe[came]!.does])];
  const theirs = rivalsOf(game).find((h) => h.house === house)?.riders ?? [], them = does.some((d) => d.tiresThem) && theirs.length ? dice.pick(theirs).id : undefined;
  const hint = does.some((d) => d.hint) ? hintFrom(game, stop, house!) : seen ? watching(game, seen, does.some((d) => d.acts)) : undefined;
  const evening: Evening = { did: id, ...(who ? { who } : {}), ...(other ? { other } : {}), ...(struck ? { house: struck.deal.house, deal: struck.deal } : house ? { house } : {}), ...(dark ? { trick: dark.trick } : {}), ...(came === undefined ? {} : { came }), ...(them ? { them } : {}), ...(hint ? { hint } : {}), ...(lady ? { refused: true as const } : {}) };
  let g: Game = { ...(struck?.game ?? dark?.game ?? game), stages: { ...game.stages, trip: { ...trip, evening } } };
  if (lady) g = { ...g, neighbours: warm(g.neighbours, lady, CAMP.refused) };
  for (const d of does) {
    if (d.feeling && house && house !== colours) g = { ...g, neighbours: warm(g.neighbours, house, d.feeling) };
    if (d.tires && who) g = tired(g, [who], d.tires);
    if (d.tiresThem && them) g = tired(g, [them], d.tiresThem);
    if (d.mends && who && other) g = { ...g, house: bonded(g.house, atTheTable(g.house.knights, { mended: [[who, other]], friends: null, quarrel: null }, turnOf(g.house), dice)) };
    if (d.worse && who && other) g = { ...g, house: { ...g.house, knights: stillNot(g.house.knights, [who, other], turnOf(g.house)) } };
    if (d.rests) { const here = new Set(horsesHere(g)), by = d.rests; g = { ...g, armoury: { ...g.armoury, things: g.armoury.things.map((t) => (here.has(t.id) && t.horse?.tired ? { ...t, horse: { ...t.horse, tired: Math.max(0, t.horse.tired - by) } } : t)) } }; }
  }
  // Everybody is asleep by now, except whoever isn't.
  const night = inTheNight(g, id === 'horses');
  return { ok: true, game: night.toYou ? { ...night.game, stages: { ...night.game.stages, trip: { ...night.game.stages.trip!, evening: { ...evening, toYou: night.toYou } } } } : g };
}
/** Nothing had been chosen when the first event began, so everybody went to bed. */
export function toBed(game: Game): Game { if (!campOpen(game)) return game; const done = spendEvening(game, 'early'); return done.ok ? done.game : game; }

/** One of yours as they are at this stage, with whatever last night did for them, or to them. */
export function steadied(game: Pick<Game, 'stages'>, offer: Offer, k: HouseKnight): HouseKnight['stats'] {
  const { trip } = game.stages, e = trip?.evening, by = e?.did === 'own' && !e.other && e.who === k.id && offer.stage?.id === trip!.stage ? planFor('own', true).always.piety ?? 0 : 0;
  const bow = wrongBow(game, offer, k.id), stats = by ? { ...k.stats, piety: Math.min(99, k.stats.piety + by) } : k.stats;
  return bow ? { ...stats, archery: Math.max(1, stats.archery - bow) } : stats;
}

// ── What you have been told ────────────────────────────────────────────────

/** What somebody lets slip over supper: the host's secret, or something about the champion of the house you ate with, or of the best of the others if that is the host. */
function hintFrom(game: Game, stop: Stop, from: HouseId): Hint | undefined {
  const secret = stop.events.find((o) => o.stage?.secret), joust = stop.events[stop.events.length - 1]!;
  if (secret && stop.host === from) return { what: 'secret', competition: secret.competition };
  const all = whoComes(game, joust), good = [...all].sort((a, b) => suitability(numbersOf(joust), b) - suitability(numbersOf(joust), a)), e = stop.host === from ? good.find((o) => o.house !== from) ?? good[0] : good.find((o) => o.house === from) ?? good[0];
  if (!e) return undefined;
  // Something you wouldn't have guessed, if there is anything.
  const guess = asKnown(game, rivalsOf(game)).flatMap((h) => h.riders).find((r) => r.id === e.id)?.kit, { kit } = e, slots = kit ? SLOTS.filter((s) => kit[s]) : [], news = slots.filter((s) => kit![s]!.kind !== guess?.[s]?.kind), dice = branch(game.house.seed, `hint ${stop.id}`);
  return slots.length ? { what: 'gear', rider: e.id, slot: dice.pick(news.length ? news : slots) } : { what: 'champion', rider: e.id };
}
/** What you see from behind a hedge. If they have seen you, one thing is not what they will bring. */
function watching(game: Game, { event, rider }: Watchable, acts: boolean): Hint {
  const { kit } = rider, dice = branch(game.house.seed, `watch ${event.id} ${rider.id}`), slots = kit ? SLOTS.filter((s) => kit[s]) : [], slot = slots.length ? dice.pick(slots) : null, base = { what: 'watched' as const, rider: rider.id, event: event.id, ...((numbersOf(event).sport ?? 'joust') === 'joust' ? {} : { side: true as const }) };
  if (!acts) return base;
  if (base.side || !slot) return { ...base, lie: 'orders' };
  const other = dice.pick((GEAR[slot] as readonly string[]).filter((k) => k !== kit![slot]!.kind));
  return { ...base, lie: { slot, piece: { ...kit![slot]!, kind: other } as Piece } };
}
/** Everything you have been told about this stage: last night, and in the week before it if you were in tents. */
const hintsOf = ({ stages: { trip } }: Pick<Game, 'stages'>): Hint[] => [trip?.evening?.hint, trip?.scouted].filter((h) => h !== undefined);
type Watched = Extract<Hint, { what: 'watched' }>;
const watchedOf = (game: Pick<Game, 'stages'>): Watched[] => hintsOf(game).filter((h): h is Watched => h.what === 'watched');
/** Whoever the host is sending to this event, as somebody who has been in the next field all week saw them. */
export function scouted(game: Game, event: string): Hint | undefined {
  const stop = stageNow(game), host = stop?.host, seen = host ? toWatch(game, host).find((w) => w.event.id === event) : undefined;
  return seen && watching(game, seen, branch(game.house.seed, `scout ${event}`).next() < CAMP.seen);
}
/** The parts of what a rival is bringing that you know for certain, in place of a guess. */
export function certainOf(game: Pick<Game, 'stages'>, rider: string): readonly Slot[] { const all = hintsOf(game); return all.some((h) => isRiding(h, rider)) ? SLOTS : all.flatMap((h) => (h.what === 'gear' && h.rider === rider ? [h.slot] : [])); }
/** Somebody watched getting ready for a joust, and not for a fight on foot. */
const isRiding = (hint: Hint | undefined, rider: string): hint is Watched => hint?.what === 'watched' && hint.rider === rider && !hint.side;
/** What they are taken to be bringing, with whatever is known for certain put right, and with whatever was put on for your benefit. */
export function putRightKit(game: Pick<Game, 'stages'>, rider: string, guess: Kit, real: Kit | undefined): Kit {
  const sure = certainOf(game, rider), seen = watchedOf(game).filter((h) => h.rider === rider), told = seen.length && seen.every((h) => typeof h.lie === 'object') ? seen[0]!.lie : null, lie = typeof told === 'object' ? told : null;
  return real && sure.length ? { ...guess, ...Object.fromEntries(sure.flatMap((s) => (real[s] ? [[s, lie?.slot === s ? lie.piece : real[s]]] : []))) } : guess;
}
/** What somebody you have been told about will have on in this week's joust, as far as you know. */
function toldKit(game: Game, rider: string): Kit | undefined {
  const stop = certainOf(game, rider).length ? stageNow(game) : null, kit = stop ? whoComes(game, stop.events[stop.events.length - 1]!).find((e) => e.id === rider)?.kit : undefined;
  return kit && putRightKit(game, rider, {}, kit);
}
/** Everything somebody you watched will have on, or null if you watched somebody else. */
export const watchedKit = (game: Game, rider: string): Kit | null => (watchedOf(game).some((h) => isRiding(h, rider)) ? toldKit(game, rider) ?? null : null);
/** Those parts by name, for a page: the pieces they will have on in this week's joust. */
export function certainPieces(game: Game, rider: string): string[] {
  const kit = toldKit(game, rider);
  return kit ? certainOf(game, rider).flatMap((s) => (kit[s] ? [pieceName(s, kit[s])] : [])) : [];
}
/** Whether this rival is somebody you watched, for this event. */
export const youWatched = (game: Pick<Game, 'stages'>, offer: Offer, rider: string): boolean => watchedOf(game).some((h) => h.event === offer.id && h.rider === rider);
/** How somebody you watched rides: like everybody in their house, unless they used to be yours and know how you do. */
export function habitSeen(game: Game, id: string): string {
  const home = watchedOf(game).some((h) => isRiding(h, id)) && rivalsOf(game).find((h) => h.riders.some((r) => r.id === id));
  if (!home) return '';
  const today = game.competitions.running?.entrants.find((e) => e.id === id), knows = today ? today.former?.knows : home.riders.find((r) => r.id === id)!.yours && habitIn(game.rivals.calls);
  return knows ? FORMER_WORDS.seen : STYLES[home.style].habit;
}

const placed = (places: readonly (keyof typeof SAY.places)[]): string => [...new Set(places)].map((p) => `${SAY.many[places.filter((o) => o === p).length]} ${SAY.places[p]}`).join(', ');
/** How the side you watched will line up against yours in the fight that is about to start, or null if you watched somebody else. */
export function ordersSeen(game: Pick<Game, 'stages'>, c: Competition): string | null {
  const hint = watchedOf(game).find((h) => h.side && h.event === c.offer.id);
  if (!hint) return null;
  const p = currentPairs(c);
  if (p) {
    if (!p.right.team.some((f) => f.id === hint.rider)) return null;
    const { way } = pairTold(theirCall(p));
    // Whatever they put on for the hedge would lose to the thing you'd be ready for.
    return SAY.orders(WAY_INFO[hint.lie ? ANSWER_TO[way] : way].name.toLowerCase());
  }
  const m = currentMelee(c), s = m ? null : currentStorm(c), fight = m ?? s;
  if (!fight?.theirs.some((f) => f.id === hint.rider)) return null;
  const line = (seed: number): string => placed(m ? rivalPlacing(m.theirs, seed) : rivalPosts(s!.theirs, seed)), real = placed(fight.against);
  // What they did for the hedge: the same people, in the first other way they would think of.
  const lie = hint.lie ? Array.from({ length: 40 }, (_, i) => line(fight.seed + i + 1)).find((l) => l !== real) : undefined;
  return SAY.orders(lie ?? real);
}
/** That they saw you, once it is over: until then nobody says a word. */
export function hadText(game: Game): string | null {
  const hint = watchedOf(game).find((h) => h.lie && heldToday(game).some((c) => c.offer.id === h.event));
  if (!hint) return null;
  const piece = typeof hint.lie === 'object' ? pieceName(hint.lie.slot, hint.lie.piece) : '';
  return `${planFor('watch').maybe[0]!.says.split('{them}').join(nameIn(game, hint.rider))} ${piece ? SAY.had.gear(lower(piece)) : SAY.had.orders}`;
}
const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
const nameIn = (game: Game, id: string): string => rivalsOf(game).flatMap((h) => h.riders).find((r) => r.id === id)?.name ?? 'Somebody';
/** What whoever watched the locals came back with, for this event or for any. */
export const scoutText = (game: Game, event?: string): string | null => { const seen = game.stages.trip?.scouted; return seen?.what === 'watched' && (!event || seen.event === event) ? hintText(game, seen) : null; };
/** What you were told, in words. */
export function hintText(game: Game, hint: Hint | undefined = game.stages.trip?.evening?.hint): string | null {
  if (!hint) return null;
  if (hint.what === 'secret') return SAY.hint.secret(textOf({ competition: hint.competition } as Offer).title);
  if (hint.what === 'watched' && hint.side) { const w = stageNow(game)?.events.find((o) => o.id === hint.event), house = rivalsOf(game).find((h) => h.riders.some((r) => r.id === hint.rider))?.house; return w && house ? SAY.hint.side(houseName(game, house), lower(textOf(w).title)) : null; }
  const stop = stageNow(game), joust = stop?.events[stop.events.length - 1], e = joust && whoComes(game, joust).find((r) => r.id === hint.rider);
  if (!e) return null;
  if (hint.what === 'watched') return SAY.hint.watched(e.name, houseName(game, e.house), lower(kitWords(toldKit(game, e.id)!)), habitSeen(game, e.id));
  const piece = hint.what === 'gear' ? e.kit?.[hint.slot] : undefined, name = piece && hint.what === 'gear' ? pieceName(hint.slot, piece) : '';
  return name ? SAY.hint.gear(e.name, houseName(game, e.house), lower(name)) : SAY.hint.champion(e.name, houseName(game, e.house), legsIn(game, e.id));
}
/** How the evening went, as it is told, and what it did. */
export function eveningStory(game: Game): { title: string; told: string; did: PlanText['maybe']; hint: string | null } | null {
  const e = game.stages.trip?.evening, stop = stageNow(game);
  if (!e || !stop) return null;
  const plan = planFor(e.did, !e.other), m = e.came === undefined || plan.maybe[e.came]?.does.acts ? undefined : plan.maybe[e.came], name = (id?: string): string => (id && knightIn(game.house, id)?.name) || 'Somebody', house = e.house ? houseName(game, e.house) : 'They';
  if (e.deal) { const { told, did } = dealStory(game, e.deal); return { title: choice(e.did).label, told, did: [...did, ...(e.refused && expectedBy(game) ? [{ good: false, text: SAY.does.dislikes(houseName(game, expectedBy(game)!)) }] : [])], hint: null }; }
  if (e.trick) { const { what, came, rider, other } = e.trick, lord = houseName(game, e.house!), { did } = TRICK; return { title: choice(e.did).label, told: TRICK.told[what][came].split('{who}').join(name(e.who)).split('{rider}').join(nameIn(game, rider)).split('{other}').join(other ? nameIn(game, other) : ''),
    did: [...(came === 'works' ? [{ good: true, text: did.works }, { good: true, text: TRICK[what].does(nameIn(game, rider), other && nameIn(game, other)) }] : came === 'nothing' ? [{ good: true, text: did.nothing }] : [did.caught(lord), did.renown, did.watched].map((text) => ({ good: false, text }))), ...(e.refused && expectedBy(game) ? [{ good: false, text: SAY.does.dislikes(houseName(game, expectedBy(game)!)) }] : [])], hint: null }; }
  const told = (m?.says ?? plan.says).split('{who}').join(name(e.who)).split('{other}').join(name(e.other)).split('{house}').join(house).split('{them}').join(e.hint && 'rider' in e.hint ? nameIn(game, e.hint.rider) : 'They'), names = { house, horses: horseNames(game), safe: false }, lady = e.refused ? expectedBy(game) : null;
  const did = [{ good: true, text: whatDid(plan.always, names) }, ...(m ? [{ good: !(m.does.tires || m.does.worse), text: whatDid(m.does, names) }] : []), ...(lady ? [{ good: false, text: SAY.does.dislikes(houseName(game, lady)) }] : [])].filter((d) => d.text);
  return { title: e.did === 'dine' && stop.host === game.house.colours ? SAY.beside.label : choice(e.did).label, told, did, hint: hintText(game) };
}
const whatDid = ({ hint: _, watches: __, ...d }: Does, names: Parameters<typeof doesText>[1]): string => { const { first } = doesText({ always: d, maybe: [], says: '' }, names); return first === SAY.does.nothing ? '' : first; };
