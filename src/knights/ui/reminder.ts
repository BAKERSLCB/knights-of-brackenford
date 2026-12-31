// A few words from the steward on coming back to this house. Only the clock knows
// how long we were away. The result, the sick list and the next job are still today's.
import { el, hintScroll } from '../../ui/dom';
import { counted } from '../../utils/count';
import { ordinal } from '../../utils/ordinal';
import { ESTATE_WORDS } from '../estate';
import {
  atLongTable, atRisk, atSmith, campOpen, homeThisWeek, legsIn, mayBoast, offerIn, onTheRoad, placeName, SCREENS, seasonEnd, seasonTable, stageNow, tourOf, undone, unread,
  type Finished, type Game, type Notice,
} from '../game';
import { knightIn, seasonAt, turnOf, weekAt } from '../house';
import { questDef } from '../quests';
import { textOf } from '../tourney';
import { button, iconButton, toned } from './parts';
import { listSome } from './words';

/** Draft: an overnight break. No date boundaries, so midnight by itself means nothing. */
const AWAY_MS = 8 * 60 * 60 * 1000;

interface Reminder { result: string; care: string; next: Notice; when: string }

function rideResult(game: Game, last: Finished): string {
  const finish = last.finishes?.[0];
  if (!finish || !Number.isInteger(finish.place) || typeof last.id !== 'string') return '';
  const offer = offerIn(game, last.id), name = knightIn(game.house, finish.knightId)?.name;
  if (!offer || !name) return '';
  const title = textOf(offer).title.replace(/^The /, 'the ');
  return finish.place === 1 ? `${name} won ${title}.` : `${name} came ${ordinal(finish.place)} in ${title}.`;
}

function lastResult(game: Game): string {
  const { house, competitions, stages, delve } = game, turn = turnOf(house);
  const last = competitions.finished[competitions.finished.length - 1], ride = last ? rideResult(game, last) : '';
  // A result already in this week's books is newer than news that came on Monday.
  if (last?.week === house.week && ride) return ride;
  if (delve.last && (delve.last.turn === turn || delve.last.turn === turn - 1)) {
    const { fetch, floor, crowns } = delve.last, found = fetch?.got && knightIn(house, fetch.id);
    return found ? `${found.name} came home from Barrow Hill.` : `Barrow Hill · Floor ${floor}, ${counted(crowns, 'crown')}.`;
  }
  const [news] = homeThisWeek(game);
  if (news?.party.length) {
    const who = listSome(news.party.map((k) => k.name), 3);
    if (news.questId === 'gooseHunt') return news.success ? `${who} brought the goose home.` : `${who} came back without the goose.`;
    return `${questDef(news.questId).title} · ${who} ${news.success ? 'succeeded' : 'failed'}.`;
  }
  if (last?.week === house.week - 1 && ride) return ride;
  // Before anybody scores the house is first by default. Don't report that as a lead.
  if (stages.results.some((r) => r.events.length)) {
    const row = seasonTable(game).find((r) => r.house === house.colours)!;
    return `${house.name} is ${ordinal(row.place)} with ${counted(row.points, 'point')}.`;
  }
  const year = seasonEnd(game, house.season - 1);
  return year ? `Last season · ${ordinal(year.place)} with ${counted(year.points, 'point')}.` : ride;
}

/** Only those still here, and the actual date after treatment, even across winter. */
function careFor(game: Game): string {
  const { house } = game, turn = turnOf(house), hurt = house.knights.filter((k) => house.hurt[k.id] > turn);
  if (hurt.length > 1) return `${listSome(hurt.map((k) => k.name), 3)} are hurt.`;
  if (hurt.length) {
    const k = hurt[0], back = { short: house.short, turn: house.hurt[k.id] };
    return `${k.name} is hurt. Fit in week ${weekAt(back)}${seasonAt(back) > house.season ? ' next season' : ''}.`;
  }
  const spent = house.knights.filter((k) => legsIn(game, k.id) === 'spent');
  if (spent.length) return `${listSome(spent.map((k) => k.name), 3)} ${spent.length === 1 ? 'needs' : 'need'} a rest.`;
  return house.owed ? `${counted(house.owed, 'crown')} in unpaid wages.` : '';
}

function nextJob(game: Game): Pick<Reminder, 'next' | 'when'> {
  const due = undone(game)[0];
  if (due) {
    const { screen, about, what } = due;
    const stage = screen === 'stage' && stageNow(game);
    if (stage) return { next: { screen, text: game.stages.trip ? 'Back to the stage' : 'Plan this week' }, when: placeName(game, stage) };
    // A whole row of signatures can be due. Leave the long list on its own page.
    const text = what.length > 44 ? SCREENS.find((s) => s.id === screen)!.label : what;
    return { next: { screen, text, ...(about && { about }) }, when: 'Before the week ends' };
  }
  if (mayBoast(game)) return { next: { text: 'Read the predictions', screen: 'boast' }, when: 'This week only' };
  const stop = tourOf(game).find((s) => s.week > game.house.week);
  if (stop) return {
    next: { screen: stageNow(game) ? 'calendar' : 'stage', text: `Plan for week ${stop.week}` },
    when: placeName(game, stop),
  };
  return { next: { screen: 'calendar', text: 'See the calendar' }, when: `Season ${game.house.season} · Week ${game.house.week}` };
}

export function reminderFor(game: Game, then: number | undefined, now: number): Reminder | null {
  if (!then || then < 0 || !Number.isSafeInteger(then) || !Number.isSafeInteger(now) || now - then < AWAY_MS) return null;
  if (turnOf(game.house) <= 4 || unread(game) || atLongTable(game) || game.house.lastWeek?.lines.some((line) => line.what === 'lostBelow')) return null;
  if (game.delve.below || game.delve.trip || atSmith(game) || game.competitions.running || onTheRoad(game) || campOpen(game)) return null;
  const risk = atRisk(game);
  if (risk) return { result: '', care: `${ESTATE_WORDS.riskNotice(risk.name)}.`, next: { screen: 'land', text: 'See the grain' }, when: 'Before the week ends' };
  return { result: lastResult(game), care: careFor(game), ...nextJob(game) };
}

export function reminderCard({ result, care, next, when }: Reminder, portrait: HTMLElement, go: (screen: string, about?: string) => void, close: () => void): HTMLElement {
  const words = el('div', { class: 'kh-return-words' }, ...(result ? [el('p', { text: result })] : []), ...(care ? [toned('bad', care)] : []));
  const brief = el('div', { class: 'kh-return-brief' }, portrait, words);
  if (result || care) hintScroll(brief);
  const action = button(next.text, () => { close(); go(next.screen, next.about); }, { note: when });
  return el('div', { class: 'kh-reminder', attrs: { 'aria-label': 'Where you left off', role: 'group' } },
    ...(result || care ? [brief] : []),
    el('div', {}, action.node, iconButton('✕', 'Dismiss reminder', close)));
}
