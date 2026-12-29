// src/knights/game/hosting.ts — your own tourney in the house game: sending the invitations, opening the
// gates, and counting up. The riding is a competition on the calendar like any other, so your knights enter it
// from there. Its rules are in src/knights/hosting/.
import { houseName, warm } from '../neighbours';
import type { HouseId } from '../../art/knights';
import { change, note, spend, turnOf } from '../house';
import { checkHosting, costOf, gradeOf, lostStage, countUp, EVENT_IDS, HOSTING, hostedTerms, newHosting, nextDay, offerFor, PURSES, WORDS, type Booked, type Champion, type EventId, type Held, type Hosting, type Plan, watched } from '../hosting';
import { SITE_TEXT, type SiteId } from '../grounds';
import { HOST_EVENTS, placings, rideWithout, stageOffers, textOf, yourWeeks, type Competition, type CompetitionId } from '../tourney';
import { SEAT_WORDS } from '../seat';
import { playedIt, showRenown, feastCost } from './brings';
import { larder } from './estate';
import { ours, putOnRecord } from './memory';
import { WEIGHTS } from '../memory';
import { canHold, siteReady, stillNeeds } from './grounds';
import { hasRoom } from '../keep';
import { onTour, yourStage } from './tour';
import { drawAgain, finishedIn, offerIn, playable, riderIn, ridersNow } from './competitions';
import { isOpen } from './opening';
import { standsIn, wentWell } from './shows';
import { hasSaid } from './steward';
import type { System } from './system';
import type { Game } from './systems';

type Done = { ok: true; game: Game } | { ok: false; message: string };
const fill = (text: string, words: Readonly<Record<string, string | number>>): string => text.replace(/\{(\w+)\}/g, (all, w: string) => String(words[w] ?? all));

/** What can be held: whatever there is a screen to play it on. */
export const eventsToHold = (): EventId[] => EVENT_IDS.filter((id) => id !== 'lists' && playable(id));
/** What is usually held at your own stage, or whatever you have asked for. */
export const yourEvents = (game: Game): CompetitionId[] => yourStage(game)?.events.filter((o) => o.stage!.no < o.stage!.of).map((o) => o.competition) ?? [];

/** The turn your own stage falls on, for asking what will be up by then. */
const theDay = (game: Game): number | undefined => { const stop = yourStage(game); return stop ? turnOf({ ...game.house, week: stop.week }) : undefined; };
/** Everything that could go before the joust at your stage, given what there is to hold it on by then. */
export const heldHere = (game: Game): CompetitionId[] => { const on = theDay(game); return HOST_EVENTS.filter((e) => playable(e) && canHold(game, e, on)); };
/** What is held if nobody says otherwise: the first two you have somewhere for, or anything that only needs a barn. */
export const plainEvents = (game: Game): CompetitionId[] => heldHere(game).slice(0, 2);
/** The plan, with what your place gives it on the day: room, kitchens and beds, and what a supper costs here. */
export function atYours(game: Game, { supper, seats: _, kitchens: __, room: ___, late: ____, ...plan }: Plan): Plan {
  if (!onTour(game)) return plan;
  const on = theDay(game), up = (id: SiteId): boolean => siteReady(game, id, on), { seats } = HOSTING;
  return { ...plan, ...(hasRoom(game.keep, 'guests') ? { room: true as const } : {}), ...(up('kitchens') ? { kitchens: true as const } : {}), ...(supper === undefined ? {} : { supper: feastCost(game, HOSTING.supper.crowns) }), ...(yourStage(game)?.week === yourWeeks[yourWeeks.length - 1] ? { late: true as const } : {}), seats: up('grandstand') ? seats.grandstand : up('stands') ? seats.stands : seats.grass };
}
/** One that is booked, with whatever has gone up since the invitations went. Anything sent before anybody counted heads has room for them all. */
export const onTheDay = (game: Game, booked: Booked): Booked => (booked.seats === undefined ? booked : { ...booked, ...atYours(game, booked), ...(booked.supper === undefined ? {} : { supper: booked.supper }) });
/** What a proper supper would leave in the store, against what the winter needs. */
export function afterSupper(game: Game): { left: number; needs: number; coming: number; short: number } {
  const { store, needs, coming } = larder(game), left = store - HOSTING.supper.sacks;
  return { left, needs, coming, short: Math.max(0, needs - left - coming) };
}

/** Why you have no stage this season, and who has it. */
function noStage(game: Game): string {
  const { hosting: { held }, house } = game;
  return house.season < 2 ? WORDS.no.tour : fill(lostStage(held, house.season) ? WORDS.no.lost : WORDS.no.nowhere, { place: houseName(game, standsIn(game)) });
}

/** The week it could be in, if last season's show was good enough for you to choose. Only on the season's first morning, before anybody has been invited to anything. */
export const mayChoose = (game: Game): readonly number[] => { const { house, hosting } = game; return house.week === 1 && !house.turnedOut && wentWell(game) && yourStage(game) && !hosting.booked && hosting.chose !== house.season ? yourWeeks : []; };
/** Have it in this week, or say that you don't mind. */
export function chooseWeek(game: Game, week: number | null): Game {
  if (week !== null && !mayChoose(game).includes(week)) return game;
  const now = { ...game, hosting: { ...game.hosting, chose: game.house.season } };
  return week === null || week === yourStage(game)!.week ? now : settlePlain({ ...now, competitions: { ...game.competitions, calendar: drawAgain(game, { week }) } });
}

/** With nowhere to hold it by the end of the week before, your stage goes to somebody who has. Whatever you paid for it comes back. */
export function goesElsewhere(game: Game): Game {
  const stop = yourStage(game), { house, hosting, competitions, estate } = game, { booked } = hosting;
  if (!stop || !isOpen(game, 'hosting') || stop.week !== house.week + 1 || !stillNeeds(game, turnOf(house) + 1).length) return game;
  const stead = standsIn(game), theirs = drawAgain(game, { week: stop.week, stead }).filter((o) => o.week === stop.week), news = note(house, { what: 'news', text: fill(WORDS.after.moved, { place: houseName(game, stead) }) });
  return {
    ...game, house: booked ? change(news, { crowns: costOf(booked) }, WORDS.after.back) : news, hosting: { ...hosting, booked: null }, ...(booked?.supper === undefined ? {} : { estate: { ...estate, store: estate.store + HOSTING.supper.sacks } }),
    competitions: { ...competitions, calendar: [...competitions.calendar.filter((o) => o.week < stop.week), ...theirs, ...competitions.calendar.filter((o) => o.week >= stop.week && o.stage?.id !== stop.id)] },
  };
}
/** Whether your stage has nowhere to go, for a warning in the last two weeks that anything can be done about it. */
export const nowhereYet = (game: Game): boolean => { const stop = yourStage(game), { week } = game.house; return !!stop && !game.house.turnedOut && isOpen(game, 'hosting') && stop.week > week && stop.week <= week + 2 && stillNeeds(game, theDay(game)).length > 0; };

/** The houses who feel it, and how much: all of them after a good show, and the least fond after a bad one. */
export function whoMinds(game: Game, stars: number, seats?: number): { houses: HouseId[]; by: number } {
  const grade = gradeOf({ stars, ...(seats === undefined ? {} : { seats }) }), { warmer, cooler, houses } = HOSTING.after, all = [...game.neighbours.neighbours].sort((a, b) => a.feeling - b.feeling).map((n) => n.house);
  return grade === 'good' ? { houses: all, by: warmer } : grade === 'bad' ? { houses: all.slice(0, houses), by: cooler } : { houses: [], by: 0 };
}

/** Why there can't be one now, whatever you chose, or null. */
export function whyNoTourney(game: Game): string | null {
  const { house, hosting } = game;
  if (house.turnedOut) return SEAT_WORDS.no.keep;
  if (onTour(game)) {
    // Every house has one, whoever has heard of it. The word has to go out before the day does.
    const stop = yourStage(game);
    return !stop ? noStage(game) : hosting.booked || hosting.held.some((h) => h.season === house.season) ? WORDS.no.again : stop.week <= house.week ? WORDS.no.done : null;
  }
  if (house.renown < HOSTING.renown) return fill(WORDS.no.unknown, { n: HOSTING.renown });
  if (hosting.booked || hosting.held.some((h) => h.season === house.season)) return WORDS.no.again;
  return nextDay(house.week) === null ? WORDS.no.late : null;
}
/** Why not this one, or null. */
export function whyNotHold(game: Game, plan: Plan): string | null {
  const why = whyNoTourney(game), short = costOf(atYours(game, plan)) - game.house.crowns;
  if (why) return why;
  if (!playable(plan.event)) return WORDS.no.event;
  const on = theDay(game), missing = onTour(game) ? stillNeeds(game, on) : [];
  if (missing.length) return fill(WORDS.no.sites, { what: missing.map((id) => (id === 'field' ? 'a ' : '') + SITE_TEXT[id].name.toLowerCase()).join(' and ') });
  if (onTour(game) && (plan.event !== 'lists' || plan.events?.length !== 2 || new Set(plan.events).size !== 2 || !plan.events.every((e) => HOST_EVENTS.includes(e)))) return WORDS.no.two;
  if (onTour(game) && !plan.events!.every((e) => canHold(game, e, on))) return WORDS.no.site;
  if (plan.supper !== undefined) {
    if (!onTour(game) || !siteReady(game, 'kitchens', on)) return WORDS.no.kitchens;
    const sacks = -afterSupper(game).left;
    if (sacks > 0) return fill(WORDS.no.sacks, { n: sacks });
  }
  if (plan.tilts?.length && (!onTour(game) || watched(game.hosting.held))) return WORDS.no.watched;
  if (PURSES[plan.purse].fame > game.hosting.fame) return WORDS.no.famous;
  return short > 0 ? fill(WORDS.no.poor, { n: short }) : null;
}

/** Pay for it, purse and all, and put it on the calendar. */
export function sendInvitations(game: Game, plan: Plan): Done {
  const message = whyNotHold(game, plan);
  if (message) return { ok: false, message };
  if (onTour(game)) return sendForTheTour(game, plan);
  const { house, competitions } = game, week = nextDay(house.week)!, offer = offerFor(plan, house, week), paid = spend(house, costOf(plan), fill(WORDS.paid, { title: textOf(offer).title }));
  if (!paid.ok) return paid;
  // First in its week, being the main event.
  const at = competitions.calendar.findIndex((o) => o.week >= week), calendar = [...competitions.calendar.slice(0, at), offer, ...competitions.calendar.slice(at)];
  const { event, purse, gate, extra } = plan;
  return { ok: true, game: { ...game, house: paid.house, competitions: { ...competitions, calendar }, hosting: { ...game.hosting, booked: { event, purse, gate, extra, offerId: offer.id, season: house.season, week } } } };
}

/** Your own stage, as you would like it: the calendar has it already, with whatever is usual. */
function sendForTheTour(game: Game, asked: Plan): Done {
  const plan = atYours(game, asked), { house, competitions, estate } = game, { week, id } = yourStage(game)!, { twist: chosen, ...rest } = plan, twist = chosen ?? 'none';
  const offers = stageOffers(house.seed, house.season, week, house.colours, [...plan.events!, 'lists'], -1, plan.ground ? { ground: plan.ground } : {}).map((o) => (o.competition === 'lists' ? { ...o, ...(twist !== 'none' ? { twist } : {}), hosted: hostedTerms(plan, house.name) } : o)), joust = offers[offers.length - 1]!;
  const paid = spend(house, costOf(plan), fill(WORDS.paid, { title: textOf(joust).title }));
  if (!paid.ok) return paid;
  const calendar = [...competitions.calendar.filter((o) => o.week < week), ...offers, ...competitions.calendar.filter((o) => o.week >= week && o.stage?.id !== id)];
  return { ok: true, game: { ...game, house: paid.house, ...(plan.supper === undefined ? {} : { estate: { ...estate, store: estate.store - HOSTING.supper.sacks } }), competitions: { ...competitions, calendar }, hosting: { ...game.hosting, booked: { ...rest, offerId: joust.id, season: house.season, week } } } };
}

/** Until the invitations go, your stage is put down for whatever there is to hold it on. The joust stays as it was drawn. */
export function settlePlain(game: Game): Game {
  const stop = yourStage(game), { house, competitions, hosting } = game;
  if (!stop || !isOpen(game, 'hosting') || hosting.booked || stop.week < house.week || hosting.held.some((h) => h.season === house.season) || (stop.week === house.week && game.stages.trip)) return game;
  const events = plainEvents(game), now = yourEvents(game);
  if (events.length !== 2 || events.every((e) => now.includes(e))) return game;
  const offers = [...stageOffers(house.seed, house.season, stop.week, house.colours, [...events, 'lists']).slice(0, 2), stop.events[stop.events.length - 1]!];
  return { ...game, competitions: { ...competitions, calendar: [...competitions.calendar.filter((o) => o.week < stop.week), ...offers, ...competitions.calendar.filter((o) => o.week >= stop.week && o.stage?.id !== stop.id)] } };
}

/** Whoever won it. On a bridge that nobody held to the end, that is whoever knocked the last holder off. */
function championOf(game: Game, c: Competition): Champion {
  const first = placings(c).find((p) => p.place === 1)?.id ?? c.bouts[c.bouts.length - 1]!.winner, { name, house, look, mount } = riderIn(game, c, first);
  return { name, house, look, mount, mine: c.mine.includes(first) };
}

/** Hold it, if it is this week and hasn't been, and count up. If none of yours rode, it goes ahead without them. */
export function holdTourney(game: Game): { game: Game; held: Held } | null {
  const { hosting, house, competitions } = game, { booked } = hosting, offer = booked && offerIn(game, booked.offerId);
  if (!booked || !offer || booked.week !== house.week || booked.season !== house.season || competitions.running?.offer.id === offer.id) return null;
  // At a stage it goes ahead with the rest of the day.
  const mine = [...competitions.ridden, ...game.stages.missed].find((c) => c.offer.id === offer.id), c = mine ?? (offer.stage ? null : rideWithout(offer, ridersNow(game), house.colours));
  if (!c) return null;
  // With none of yours in it there was nobody to help, and nothing for anybody to notice.
  const { tilts, ...fair } = onTheDay(game, booked), { title } = textOf(offer), counted = countUp(c.mine.length && tilts ? { ...fair, tilts } : fair, offer, house.renown, hosting.fame, championOf(game, c), finishedIn(game, offer.id)?.crowns ?? 0, showRenown(game)), { champion, crowd, gateMoney, stall, damage, renown } = counted;
  let h = note(house, { what: 'news', text: fill(champion.mine ? WORDS.mine : WORDS.theirs, { name: champion.name }) });
  h = change(h, { crowns: gateMoney, renown }, fill(WORDS.gate, { title, n: crowd }));
  if (stall) h = change(h, { crowns: stall }, fill(WORDS.stall, { title }));
  if (damage) h = change(h, { crowns: -damage }, fill(WORDS.damage, { title }));
  const over = finishedIn(game, offer.id) ? competitions.finished : [...competitions.finished, { id: offer.id, week: offer.week, crowns: 0, renown: 0, hurts: [], finishes: [] }];
  const { houses, by } = whoMinds(game, counted.stars, counted.seats), held: Held = by < 0 ? { ...counted, cooler: houses } : counted;
  if (houses.length) h = note(h, { what: 'news', text: by > 0 ? WORDS.after.good_ : fill(WORDS.after.bad_, { who: houses.map((o) => houseName(game, o)).join(' and ') }) });
  if (held.caught) h = note(h, { what: 'news', text: fill(WORDS.tilt.news, { title }) }, { what: 'scandal', text: fill(WORDS.tilt.crier, { title }) });
  const felt = houses.reduce((n, o) => warm(n, o, by), game.neighbours), all = game.neighbours.neighbours.map((n) => n.house);
  const next = playedIt({ ...game, neighbours: held.caught ? all.reduce((n, o) => warm(n, o, HOSTING.tilt.feeling), felt) : felt, house: h, competitions: { ...competitions, finished: over }, hosting: { ...hosting, fame: held.fame[1], booked: null, held: [...hosting.held, held].slice(-HOSTING.kept) } });
  return { held, game: held.caught ? putOnRecord(next, all.map((o) => ({ what: 'scandal', by: ours(game), to: { house: o, people: [] }, weight: WEIGHTS.scandal }))) : next };
}

export const hosting: System<Game, 'hosting'> = {
  id: 'hosting',
  fresh: (): Hosting => newHosting(),
  check: checkHosting,
  // After the competitions' own step, which finishes anything you walked out of. It has to happen this week or not at all.
  steps: [{ id: 'hosting', when: 'competitions', run: (game) => holdTourney(game)?.game ?? game }, { id: 'nowhere', when: 'season', run: goesElsewhere }],
  screens: [{ id: 'hosting', label: 'Host a tourney', at: 'keep', when: (game) => isOpen(game, 'hosting'), hello: 'host',
    notice: (game) => (mayChoose(game).length ? WORDS.week.title : isOpen(game, 'hosting') && !hasSaid(game, 'host') && hasSaid(game, 'grounds') && !whyNoTourney(game) ? 'Hold a tourney' : null), load: () => import('../ui/screens/hosting') }],
};
