// src/knights/ui/tourTable.ts — how the tour is told on a screen: the houses' table, what each event was and how it went.
import { HOUSES, type HouseId } from '../../art/knights';
import { el } from '../../ui/dom';
import { ordinal } from '../../utils/ordinal';
import { heldToday, seasonTable, type Game } from '../game';
import { STAGE_WORDS as SAY, type EventResult } from '../stages';
import { numbersOf, placings, textOf, type Competition, type Offer } from '../tourney';
import { dressed } from './faces';
import { plural } from './words';

/** The houses in order. `note` goes after a name. */
export function houseTable(yours: HouseId, rows: readonly { house: HouseId; points: number; note?: string }[]): HTMLElement {
  return el('ol', { class: 'kh-race kh-tour' }, ...rows.map((r, i) => dressed(el('li', { class: `kh-flag${r.house === yours ? ' is-mine' : ''}` }, el('span', { text: rows[0]?.points ? ordinal(i + 1) : '–' }),
    el('div', {}, el('strong', { text: HOUSES[r.house].name }), ...(r.house === yours ? [' ', el('small', { text: 'yours' })] : []), ...(r.note ? [' ', el('small', { text: r.note })] : [])), el('span', { text: plural(r.points, 'point') })), r.house)));
}
/** The season so far. */
export const seasonHouses = (game: Game): HTMLElement => houseTable(game.house.colours, seasonTable(game).map((r) => ({ ...r, ...(r.stages ? { note: SAY.best_(r.stages) } : {}) })));

/** The last of it, for anybody who wasn't watching. */
export function finalText(c: Competition): string {
  const tie = c.ties?.[c.ties.length - 1], places = placings(c), at = (place: number): string => { const id = places.find((p) => p.place === place)?.id; return c.entrants.find((e) => e.id === id)?.name ?? ''; };
  if (tie) { const won = tie.winner === tie.left, lost = won ? tie.right : tie.left; return SAY.final.houses(HOUSES[tie.winner].name, HOUSES[lost].name, won ? tie.score.left : tie.score.right); }
  const bout = numbersOf(c.offer).shape === 'knockout' ? c.bouts[c.bouts.length - 1] : undefined;
  if (!bout) return SAY.final.ranked(at(1), at(2));
  const won = bout.winner === bout.left, { left, right } = bout.score;
  return bout.by === 'walkover' ? SAY.final.walkover(at(1), at(2)) : bout.fallen === (won ? bout.right : bout.left) ? SAY.final.fell(at(1), at(2)) : SAY.final.joust(at(1), at(2), won ? left : right, won ? right : left);
}

/** One line for each event of a stage. A secret stays one until you are there. */
export function eventRow(game: Game, offer: Offer, { result, next, there }: { result?: EventResult | undefined; next: boolean; there: boolean }): HTMLElement {
  const secret = offer.stage?.secret && !there && !result, held = heldToday(game).find((c) => c.offer.id === offer.id), text = secret ? SAY.secret : textOf(offer), mine = result?.points[game.house.colours] ?? 0;
  const row = el('li', { class: `kh-event${next ? ' is-next' : ''}${result ? ' is-over' : ''}` }, el('div', {}, el('b', { text: text.title }), el('small', { text: result ? (held ? finalText(held) : SAY.final.won(result.name ?? HOUSES[result.house].name)) : text.pitch })),
    el('span', { class: 'kh-event-points', text: result ? plural(mine, 'point') : next ? SAY.next : '' }));
  return result ? dressed(row, result.house) : row;
}
