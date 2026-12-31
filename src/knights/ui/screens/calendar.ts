// src/knights/ui/screens/calendar.ts — the season on one sheet: what is on this week, big enough to tap, and everything after it.
import { el } from '../../../ui/dom';
import { canEnter, feeFor, finishedIn, knightOfSeason, latest, onThisWeek, onTour, placeName, prizesFor, metAnybody, stageNow, tableAt, titles, tourOf, type Desk, type Game, type OpenScreen } from '../../game';
import { weeksIn } from '../../house';
import { STAGE_WORDS, TABLE_WORDS } from '../../stages';
import { textOf, twistOf, type Offer, type Stop } from '../../tourney';
import { crowns } from '../faces';
import { groundNote, groundWords } from '../ground';
import { button, screen, toned } from '../parts';
import { jousters, seasonHouses } from '../tourTable';
import { twistNote } from '../twist';
import { howItWent, isBig, list, plural, shapeOf, whoFor } from '../words';
import { caseButton } from './stranger';
import { houseNamed } from '../houseNames';
import { boastLinks } from '../boast';

export function offerCard(desk: Desk<Game>, offer: Offer): HTMLElement {
  const game = desk.game(), { title, pitch } = textOf(offer), fee = feeFor(game, offer), prizes = prizesFor(game, offer);
  const over = finishedIn(game, offer.id), { running } = game.competitions, mine = running?.offer.id === offer.id;
  const go = mine ? button('Carry on', () => desk.go('contest')) : button('Look closer', () => desk.go('entry', offer.id), { note: canEnter(game, offer) ? '' : 'Nobody can enter just now' });
  return el('article', { class: `kn-card kn-paper kh-offer${isBig(offer) ? ' is-big' : ''}` },
    el('h2', { text: title }), el('p', { text: pitch }), ...(over ? [] : twistNote(offer)),
    el('p', { class: 'kn-soft', text: [shapeOf(offer), whoFor(offer)].filter(Boolean).join('. ') }),
    el('div', { class: 'kh-row' }, ...(over ? [toned(over.finishes[0]?.place === 1 ? 'good' : 'mixed', howItWent(game, over)), ...(offer.competition === 'stranger' ? [caseButton(desk, 'calendar')] : [])]
      : [el('span', {}, 'First prize ', prizes[0]!.crowns ? crowns(prizes[0]!.crowns) : `${prizes[0]!.renown} renown`), el('span', {}, ...(fee ? ['Fee ', crowns(fee)] : ['Free to enter'])), go.node])));
}

/** What is on at a stage, as anybody could tell you before the day. */
const whatsOn = (game: Game, { id, events }: Stop): string => list(events.map((o) => (o.stage!.secret && !game.stages.results.some((r) => r.id === id && r.done) ? STAGE_WORDS.week.secret : textOf(o).title)));
/** This week of the tour, whether it is a stage or a week at home. */
function tourCard(desk: Desk<Game>): HTMLElement {
  const game = desk.game(), stop = stageNow(game), next = tourOf(game).find((s) => s.week > game.house.week);
  return el('article', { class: `kn-card kn-paper kh-offer${stop ? ' is-big' : ''}` }, el('h2', { text: stop ? placeName(game, stop) : STAGE_WORDS.week.title }),
    el('p', { text: stop ? `${whatsOn(game, stop)}.` : next ? STAGE_WORDS.week.next(next.week - game.house.week, placeName(game, next)) : STAGE_WORDS.week.none }), ...(stop ?? next ? groundNote(game, (stop ?? next)!) : []), el('div', { class: 'kh-row' }, button('Look closer', () => desk.go('stage')).node));
}

export function open(desk: Desk<Game>): OpenScreen {
  const game = desk.game(), { house, competitions: { calendar } } = game, tour = onTour(game), stops = tourOf(game), won = titles(game), plain = onThisWeek(game).filter((o) => !o.stage);
  const knight = knightOfSeason(game, house.season - 1);
  const weeks = Array.from({ length: weeksIn(house) }, (_, i) => i + 1).map((week) => {
    const stop = stops.find((s) => s.week === week), on = calendar.filter((o) => o.week === week && !o.stage), now = week === house.week, big = stop ? !stop.host || stop.host === house.colours : on.some(isBig);
    const best = stop && game.stages.results.find((r) => r.id === stop.id && r.done);
    return el('li', { class: `kh-week${now ? ' is-now' : ''}${big ? ' is-big' : ''}${week < house.week ? ' is-gone' : ''}`, attrs: now ? { 'aria-current': 'date' } : {} },
      el('h3', { text: now ? `Week ${week}, now` : `Week ${week}` }),
      ...(stop ? [el('p', {}, el('b', { text: placeName(game, stop) }), el('small', { text: best ? tableAt(game, best)[0]!.house === house.colours ? 'You were the best house' : `Best house: ${houseNamed(tableAt(game, best)[0]!.house)}` : whatsOn(game, stop) }), ...(best ? [] : [el('small', { class: 'kn-soft', text: groundWords(game, stop) })]))] : tour && !on.length ? [el('small', { text: 'At home' })] : []),
      ...on.map((o) => { const f = finishedIn(game, o.id), twist = twistOf(o); return el('p', {}, textOf(o).title, ...(f ? [el('small', { text: ` ${howItWent(game, f)}` })] : twist ? [el('small', { text: ` ${twist.title}` })] : [])); }));
  });
  const node = screen({
    title: `Season ${house.season}`, status: [crowns(house.crowns), el('span', { text: `Week ${house.week} of ${weeksIn(house)}` }), ...(metAnybody(game) ? [button('Your rivals', () => desk.go('rivals')).node] : [])],
    body: [el('h2', { text: 'On this week' }), el('div', { class: 'kh-offers' }, ...plain.map((o) => offerCard(desk, o)), ...(tour && (stageNow(game) || !plain.length) ? [tourCard(desk)] : [])),
      ...boastLinks(desk),
      ...(tour ? [el('h2', { class: 'kh-gap', text: STAGE_WORDS.page.table }), ...(won ? [el('p', { text: `Your house has won ${plural(won, 'season')}.` })] : []), seasonHouses(game), jousters(game), ...(knight ? [el('p', { text: TABLE_WORDS.roll(knight.name, knight.season) })] : [])] : []), el('h2', { class: 'kh-gap', text: 'The whole season' }), el('ol', { class: 'kh-weeks' }, ...weeks)],
    left: latest(game) ? [button('This week’s Crier', () => desk.go('crier')).node] : [],
  });
  return { node };
}
