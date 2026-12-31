// src/knights/game/undone.ts — what is lost if the week ends now. Next week asks about these first (src/knights/ui/undone.ts).
// Only what can't be done next week, and only what the player can still do something about: a warning that turns up every
// week is one nobody reads. What can wait stays on the village's notice.
import { atHome, turnOf, weeksIn } from '../house';
import { eatenIn } from '../estate';
import { PURSES } from '../hosting';
import { PLOT_NAMES } from '../land';
import { LODGER_TEXT } from '../lodgers';
import { letterOf, LETTERS_TUNING, lordOf } from '../neighbours';
import { SEAT_WORDS } from '../seat';
import { textOf } from '../tourney';
import { seatOffer } from './seat';
import { againstYou, defence } from './claims';
import { canEnter, onThisWeek } from './competitions';
import { contractsEnding, whyNoTalk } from './contracts';
import { nameAt, waitingAtCourt } from './court';
import { BOOKS, FETCH, HAND, gotThem, lastFloor, turnBack } from '../delve';
import { fetchNow, nobodyStands } from './below';
import { atSmith } from './hand';
import { ifLeft } from './delve';
import { atRisk, eatingGrain, larder } from './estate';
import { nowhereYet, whyNoTourney } from './hosting';
import { mustAnswer } from './liege';
import { oathOn } from './oaths';
import { isOpen } from './opening';
import { aboutToBreak } from './promises';
import { mail } from './quests';
import { onTheRoad } from './road';
import { placeName } from './stages';
import { nextUp, roadTo, stageNow, whyNotStage, yourStage } from './tour';
import { atTheGate } from './uprising';
import type { Game } from './systems';
import { houseName } from '../neighbours';

export interface Undone { /** What is waiting, in a few words. */ what: string; /** What happens to it if the week ends. */ cost: string; /** The screen that sees to it, and what that screen is told. */ screen: string; about?: string }

const names = (all: readonly string[]): string => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`);
const W = {
  stairs: 'They come home with what they\u2019ve got.', doors: 'They come home without the crowns.', fight: 'They fight on without you.',
  toThem: (who: string) => `You are on the way down to ${who}`, without: (who: string) => `They come home without ${who}.`, withThem: (who: string) => `You are bringing ${who} home`, home: (who: string) => `They come home with ${who}.`, unless: 'They die as the week ends, unless this fight is won.',
  running: (title: string) => `You are halfway through ${title}`, finish: 'They finish it without you.',
  setOff: (place: string) => `Nobody has set off for ${place}`, noPoints: 'It is held without you, for no points.',
  gates: 'Your own gates are still shut', guests: 'They compete on your lawn without you.',
  onRoad: (place: string) => `You are still on the way to ${place}`, neverThere: 'They never get there, and it is held without you.', turnsBack: 'They give up and come home, and have to set off again.',
  land: (house: string) => `${house} are here for your land`, theirs: (plot: string) => `${plot} goes to them.`,
  events: (n: number, place: string) => `${n === 1 ? '1 event' : `${n} events`} to go at ${place}`, goAhead: (n: number) => `${n === 1 ? 'It goes' : 'They go'} ahead without you.`,
  offer: (title: string) => `${title} is on this week`, invite: 'Your invitations haven\u2019t gone out', gateMoney: 'It is your stage next week, and there would be no gate money.',
  nowhere: 'There is nowhere to hold your stage', moves: (n: number) => `${n === 1 ? 'It is next week, so it' : 'It'} goes to another house if there is no field and no lists by then.`,
  word: (who: string) => `Your word to ${who}`, oath: (who: string) => `Your oath to ${who}`, breaks: 'It breaks as the week ends.',
  court: (who: string) => `At court: ${who}`, goHome: 'Home without an answer, and that won\u2019t be forgotten.',
  contract: (who: string) => `Nothing signed with ${who}`, walks: (n: number) => `The season is ending, and ${n === 1 ? 'they' : 'some of them'} may walk out.`,
  liege: 'Your liege wants a yes or a no', no: 'He takes silence for a no.', letter: (who: string) => `A letter from ${who}`, stops: (n: number) => (n === 1 ? 'Stops waiting for your answer, and thinks less of you.' : 'They stop waiting for your answers, and think less of you.'),
  road: (who: string) => `A letter from the road, from ${who}`, carryOn: 'They carry on without your advice.',
  starving: (who: string) => `${who} is starving`, dies: 'They die as the week ends.',
  people: 'Your people are at the gate', help: 'They help themselves to your barn, and nobody forgets it.',
  grain: 'There isn\u2019t enough grain for this week', hungry: 'Every family goes hungry.', gate: (who: string) => `At the gate: ${who}`, givesUp: 'Gives up and leaves.',
} as const;

function competing(game: Game): Undone[] {
  const { competitions: { running, ridden }, stages: { trip } } = game, stop = stageNow(game), land = defence(game);
  if (running) return [{ what: W.running(textOf(running.offer).title), cost: W.finish, screen: 'contest' }];
  if (land && canEnter(game, land)) return [{ what: W.land(houseName(game, land.claim!.house)), cost: W.theirs(PLOT_NAMES[againstYou(game)!.plot]), screen: 'claims' }];
  if (!stop) {
    const seat = seatOffer(game), keep: Undone[] = game.house.week === weeksIn(game.house) && seat && canEnter(game, seat) ? [{ what: SEAT_WORDS.undone.what, cost: SEAT_WORDS.undone.cost, screen: 'seat' }] : [];
    if (onTheRoad(game)) return [...keep, { what: W.onRoad(placeName(game, roadTo(game)!)), cost: W.turnsBack, screen: 'road' }];
    if (keep.length) return keep;
    // In a season from before the tour, one a week is plenty: the others were never meant for you as well.
    const offer = ridden.length ? undefined : onThisWeek(game).find((o) => canEnter(game, o));
    return offer ? [{ what: W.offer(textOf(offer).title), cost: W.goAhead(1), screen: 'entry', about: offer.id }] : [];
  }
  const place = placeName(game, stop);
  if (!trip) {
    if (stop.host === game.house.colours) return [{ what: W.gates, cost: W.guests, screen: 'stage' }];
    return atHome(game.house).length ? [{ what: W.setOff(place), cost: W.noPoints, screen: 'stage' }] : [];
  }
  if (onTheRoad(game)) return [{ what: W.onRoad(place), cost: W.neverThere, screen: 'road' }];
  const next = nextUp(game), left = next ? stop.events.slice(stop.events.findIndex((o) => o.id === next.id)).filter((o) => !whyNotStage(game, o)).length : 0;
  return left ? [{ what: W.events(left, place), cost: W.goAhead(left), screen: 'stage' }] : [];
}

function people(game: Game): Undone[] {
  const { house } = game, turn = turnOf(house), word = aboutToBreak(game), oath = house.knights.filter((k) => oathOn(game, k)?.now === 'atRisk');
  const court = waitingAtCourt(game).filter((v) => v.until <= turn).map((v) => nameAt(game, v));
  const unsigned = house.week === weeksIn(house) ? contractsEnding(game).filter((k) => !whyNoTalk(game, k)) : [];
  return [
    ...(word.length ? [{ what: W.word(names(word.map((k) => k.name))), cost: W.breaks, screen: 'knights', about: word[0]!.id }] : []),
    ...(oath.length ? [{ what: W.oath(names(oath.map((k) => k.name))), cost: W.breaks, screen: 'knights', about: oath[0]!.id }] : []),
    ...(court.length ? [{ what: W.court(names(court)), cost: W.goHome, screen: 'court' }] : []),
    ...(unsigned.length ? [{ what: W.contract(names(unsigned.map((k) => k.name))), cost: W.walks(unsigned.length), screen: 'contract', about: unsigned[0]!.id }] : []),
  ];
}

function post(game: Game): Undone[] {
  const stale = game.neighbours.post.filter((p) => p.turn + LETTERS_TUNING.open <= turnOf(game.house) + 1), road = mail(game);
  return [
    ...(mustAnswer(game) ? [{ what: W.liege, cost: W.no, screen: 'liege' }] : []),
    ...(stale.length && isOpen(game, 'post') ? [{ what: W.letter(names(stale.map((p) => lordOf(letterOf(p.letter).from).name))), cost: W.stops(stale.length), screen: 'letters', about: stale[0]!.house }] : []),
    ...(road.length ? [{ what: W.road(names(road.flatMap(({ trip }) => trip.party.map((p) => p.name)))), cost: W.carryOn, screen: 'quests', about: `out-${road[0]!.trip.offer.id}` }] : []),
  ];
}

function home(game: Game): Undone[] {
  const { house, estate, lodgers: { gate } } = game, l = larder(game), short = eatenIn(eatingGrain(game), house) - estate.store, leaving = gate.find((g) => g.until <= turnOf(house));
  const hungry = l.winter && short > 0 && isOpen(game, 'court') && estate.harvest?.season === house.season && estate.short !== house.season && house.crowns >= short * l.price;
  const stage = yourStage(game), nowhere = nowhereYet(game), invite = !nowhere && isOpen(game, 'hosting') && stage?.week === house.week + 1 && !whyNoTourney(game) && house.crowns >= PURSES.handshake.crowns;
  const risk = atRisk(game);
  return [
    ...(risk ? [{ what: W.starving(risk.name), cost: W.dies, screen: 'land' }] : []),
    ...(atTheGate(game) ? [{ what: W.people, cost: W.help, screen: 'uprising' }] : []),
    ...(hungry ? [{ what: W.grain, cost: W.hungry, screen: 'land' }] : []),
    ...(nowhere ? [{ what: W.nowhere, cost: W.moves(stage!.week - house.week), screen: 'grounds' }] : []),
    ...(invite ? [{ what: W.invite, cost: W.gateMoney, screen: 'hosting' }] : []),
    ...(leaving ? [{ what: W.gate(LODGER_TEXT[leaving.id].short), cost: W.givesUp, screen: 'lodgers' }] : []),
  ];
}

/** Whoever is under Barrow Hill, and what becomes of them. Somebody who was left there comes first, in the week they can be fetched: nothing else on the list is as much. */
function below(game: Game): Undone[] {
  const at = ifLeft(game), { trip, below: left } = game.delve, now = trip?.now, going = now?.fetch?.who.name, screen = 'delve';
  const smith = atSmith(game);
  if (smith) return [{ what: HAND.needs(smith.name), cost: HAND.fallback, screen }];
  // From the stairs beside them, they are as good as home.
  if (at === 'stairs' && now && going && gotThem(turnBack(now))) return [{ what: W.withThem(going), cost: W.home(going), screen }];
  if (at && now?.wall?.taken) {
    const out = at === 'doors' ? 'They keep the treasure and lose the haul.' : W[at];
    return [{ what: BOOKS.under, cost: `${out} ${HAND.fallback}`, screen }];
  }
  const last = at === 'fight' && now?.fetch && now.floor === lastFloor(now);
  return [
    ...(left && fetchNow(game) ? [{ what: BOOKS.still(left.who.name), cost: last ? W.unless : nobodyStands(game) ? FETCH.stands : W.dies, screen }] : []),
    ...(!at ? [] : going ? [{ what: W.toThem(going), cost: at === 'fight' ? W.fight : W.without(going), screen }] : [{ what: BOOKS.under, cost: W[at], screen }]),
  ];
}

/** Everything the end of this week would take away, whatever you are in the middle of first. */
export const undone = (game: Game): Undone[] => [...below(game), ...competing(game), ...people(game), ...post(game), ...home(game)];
