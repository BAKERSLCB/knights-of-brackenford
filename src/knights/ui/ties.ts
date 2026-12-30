// src/knights/ui/ties.ts — a knockout between houses, drawn as a column for each round: used while you are in one, and when it is over.
import { type HouseId } from '../../art/knights';
import { el } from '../../ui/dom';
import { laterToday, nextTie, type Competition } from '../tourney';
import { dressed } from './faces';
import { shortlyNamed } from './houseNames';

function side(c: Competition, house: HouseId, winner?: HouseId, score?: number): HTMLElement {
  const mine = c.mine.length > 0 && c.entrants.find((e) => e.id === c.mine[0])!.house === house;
  return dressed(el('p', { class: `kh-side kh-flag${mine ? ' is-mine' : ''}${winner === undefined ? '' : winner === house ? ' is-through' : ' is-out'}` }, el('span', {}, el('span', { class: 'kh-called', text: shortlyNamed(house) }), ...(mine ? [el('small', { text: 'yours' })] : [])),
    ...(score === undefined ? [] : [el('b', { text: `${score} standing` })]), ...(winner === undefined ? [] : [el('span', { class: 'kn-spoken', text: winner === house ? 'won' : 'lost' })])), house);
}

export function tieBoard(c: Competition): HTMLElement {
  const ties = c.ties ?? [], next = nextTie(c), rounds = [...new Set([...ties.map((t) => t.label), ...(next ? [next.label] : [])])];
  return el('div', { class: 'kh-board' }, ...rounds.map((label) => el('section', {}, el('h3', { text: label }),
    ...ties.filter((t) => t.label === label).map((t) => el('div', { class: 'kh-bout' }, side(c, t.left, t.winner, t.score.left), side(c, t.right, t.winner, t.score.right))),
    ...(next?.label === label ? [el('div', { class: 'kh-bout is-next' }, side(c, next.left), side(c, next.right)), ...laterToday(c).map((p) => el('div', { class: 'kh-bout' }, side(c, p.left as HouseId), side(c, p.right as HouseId)))] : []))));
}
