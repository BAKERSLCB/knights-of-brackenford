// src/knights/ui/depthTable.ts — the same board in Rivals and at the hill. Keep last year's names
// and faces even if a house changed hands the night the shovel was awarded.
import type { HouseId } from '../../art/knights';
import { shovelArt } from '../../art/knights/delve';
import { el } from '../../ui/dom';
import { ordinal } from '../../utils/ordinal';
import { DELVE_TUNING, SHOVEL as W } from '../delve';
import { deepestOf, depthScore, depthsOf, depthsOpen, eightHouses, houseThen, isOpen, lordThen, OPENS, type DepthYear, type Game } from '../game';
import { startOf, weekAt, weeksIn } from '../house';
import { toCanvas } from '../joust/canvas';
import { dressed, face } from './faces';
import { lordLook, tableFace } from './lordFaces';
import type { RivalPart } from './rivalParts';
import { list } from './words';

export const DEPTH_CSS = `
.kh .kh-depths { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); align-items: start; gap: 12px; overflow-wrap: anywhere; }
.kh .kh-shovel { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 8px; align-items: center; background: linear-gradient(135deg, #412b24, #281e2a); border-color: #916d3d; }
.kh .kh-shovel > canvas { width: 58px; height: auto; image-rendering: pixelated; }
.kh .kh-shovel h2 { color: var(--kn-gold); font-size: var(--kn-text-title); }
.kh .kh-shovel p, .kh .kh-depth-rules { font-size: var(--kn-text-small); line-height: 1.35; }
.kh .kh-shovel > p { grid-column: 1 / -1; border-top: 1px solid #916d3d; padding-top: 6px; color: #ffe9b7; }
.kh .kh-depth-rules { margin-top: 8px; display: grid; gap: 6px; }
.kh .kh-depth-list { container: depth / inline-size; display: grid; gap: 4px; }
.kh .kh-depth-list + .kh-depth-list { margin-top: 16px; }
.kh .kh-depth-list h3 { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 8px; }
.kh .kh-depth-list h3 span { color: var(--kn-gold); }
.kh .kh-depth-list ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 3px; }
.kh .kh-depth-list li { display: grid; grid-template-columns: 2rem 32px minmax(0, 1fr) auto; gap: 7px; align-items: center; padding: 3px 8px 3px 14px; background: var(--kn-panel); border-radius: 6px; font-size: var(--kn-text-small); }
.kh .kh-depth-list .is-mine { background: var(--kn-raised); outline: 1px solid var(--kn-gold); }
.kh .kh-depth-list .is-first b, .kh .kh-depth-list .is-mine strong { color: var(--kn-gold); }
.kh .kh-depth-list strong { font-size: var(--kn-text-body); }
.kh .kh-depth-list small { display: inline-block; }
.kh .kh-deep { display: flex; gap: 7px; align-items: center; }
.kh .kh-deep > span { display: flex; gap: 3px; align-items: end; }
.kh .kh-deep i { width: 5px; height: 12px; border-radius: 1px; background: var(--kn-line); }
.kh .kh-deep i.is-lit { background: var(--kn-gold); box-shadow: inset 0 3px 0 #fff4b8, inset 0 -3px 0 #b4732b; }
@container depth (max-width: 355px) {
  .kh .kh-depth-list li { grid-template-columns: 1.65rem 28px minmax(0, 1fr) auto; gap: 4px; padding-right: 6px; }
  .kh .kh-depth-list .kh-face { width: 28px !important; height: 28px !important; }
  .kh .kh-depth-list strong { font-size: var(--kn-text-small); }
  .kh .kh-depth-list small { display: block; max-width: 7rem; }
  .kh .kh-deep > span { display: none; }
}
@container kn-page (max-width: 590px) {
  .kh .kh-depths { gap: 8px; grid-template-columns: minmax(0, 3fr) minmax(0, 5fr); }
  .kh .kh-shovel { gap: 5px; padding: 6px; }
  .kh .kh-shovel > canvas { width: 40px; }
  .kh .kh-shovel h2 { font-size: var(--kn-text-name); }
}
`;

export function shovel(): HTMLCanvasElement {
  const art = toCanvas(shovelArt());
  art.setAttribute('aria-hidden', 'true');
  return art;
}

/** A provisional place at the exit. The winter award is deliberately later. */
export function chalked(game: Game): string {
  const { now, best } = depthsOf(game), ours = game.house.colours;
  const trip = now.trips.find((r) => r.house === ours);
  if (!trip || trip.out === 'left') return '';
  if (trip.out !== 'home') return W.noMark(trip.floor);
  const leaders = deepestOf(now);
  const record = best?.season === now.season && best.house === ours;
  return W.result(trip.floor, record ? 'record' : !leaders.some((r) => r.house === ours) ? 'home' : leaders.length > 1 ? 'tie' : 'lead');
}

/** Even a book opened in week one might be missing a trip taken on an older build. */
export function blankDepth(game: Game, year: DepthYear, mine: boolean): string {
  if (year.season < game.house.season) return W.blank;
  if (mine && game.delve.trip && !game.delve.trip.now.fetch) return W.under;
  return year.from > 1 || (mine && game.delve.season === year.season) ? W.blank : W.pending;
}

/** The goatherd chalks up equal places. A lost party's last floor is shown separately from a score. */
function sheet(game: Game, year: DepthYear, closed: boolean): HTMLElement {
  const turn = startOf(game.house, year.season), yours = game.house.colours;
  const rows = eightHouses(game).map((house) => {
    const trip = year.trips.find((t) => t.house === house);
    return { house, trip, floor: depthScore(trip) };
  }).sort((a, b) => b.floor - a.floor);
  const lead = rows[0]!.floor;
  const label = closed ? W.wonLast : lead ? W.lead(lead, rows[1]?.floor === lead) : W.empty;
  const entries = rows.map(({ house, trip, floor }) => {
    const mine = house === yours, name = houseThen(game, house, turn);
    const picture = mine ? tableFace(game, house) : face(lordLook(lordThen(game, house, turn)), house, 32);
    const place = floor && 1 + rows.findIndex((r) => r.floor === floor);
    const result = trip?.out === 'home'
      ? el('div', { class: 'kh-deep' }, el('span', { attrs: { 'aria-hidden': 'true' } }, ...Array.from({ length: DELVE_TUNING.floors }, (_, i) => el('i', { class: i < floor ? 'is-lit' : '' }))), el('b', { text: W.floor(floor) }))
      : el('small', { text: trip ? `${W.noScore[trip.out]} · ${W.floor(trip.floor)}` : blankDepth(game, year, mine) });
    return dressed(el('li', { class: `kh-flag${mine ? ' is-mine' : ''}${place === 1 ? ' is-first' : ''}` },
      el('span', { text: place ? ordinal(place) : '–' }), picture,
      el('div', {}, el('strong', { text: name }), ' ', el('small', { text: [mine && W.yours, trip && W.week(trip.week)].filter(Boolean).join(' · ') })), result), house);
  });
  return el('section', { class: 'kh-depth-list' },
    el('h3', {}, W.book(year.season), el('span', { text: label })),
    ...(year.from > 1 ? [el('small', { text: W.from(year.from) })] : []),
    el('ol', { attrs: { 'aria-label': W.book(year.season) } }, ...entries));
}

export function depthTable(game: Game): HTMLElement {
  const { now, winter, best } = depthsOf(game), holders = deepestOf(winter);
  const opens = isOpen(game, 'delve') ? [] : [W.opens(weekAt({ short: game.house.short, turn: OPENS.delve }))];
  const name = (id: HouseId, year: number) => houseThen(game, id, startOf(game.house, year));
  const held = !winter ? W.first : holders.length ? W.holds(list(holders.map((h) => name(h.house, winter.season))), holders[0]!.floor, holders.length > 1)
    : `${W.shed} · ${winter.trips.length || winter.from > 1 ? W.lost : W.nobody}`;
  return el('section', { class: 'kh-depths', attrs: { 'aria-label': W.table } }, el('style', { text: DEPTH_CSS }),
    el('div', {}, el('div', { class: 'kn-card kh-shovel' }, shovel(), el('div', {}, el('h2', { text: W.title }), el('p', { text: held })),
      ...(best ? [el('p', { text: W.best(name(best.house, best.season), best.floor, best.season) })] : [])),
    el('div', { class: 'kh-depth-rules' }, el('strong', { text: W.clock(weeksIn(game.house)) }), ...[...opens, W.rules, W.home, W.skip].map((text) => el('p', { text })))),
    el('div', {}, sheet(game, now, false), ...(winter ? [sheet(game, winter, true)] : [])));
}

export const depthPage: RivalPart = { page: { id: 'depths', label: W.title, when: depthsOpen, draw: (desk) => [depthTable(desk.game())] } };
