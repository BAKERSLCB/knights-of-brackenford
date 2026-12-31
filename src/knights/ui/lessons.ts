// One dated line for the knight's page and the lists. The stat is already on the rider.
import { STAT_NAMES } from '../../art/knights/roster';
import { el } from '../../ui/dom';
import { seasonAt, turnOf, weekAt, type HouseKnight, type HouseState } from '../house';
import { statIcon } from './faces';

export function yardGain(house: HouseState, k: HouseKnight): HTMLElement[] {
  if (!k.lesson) return [];
  const { stat, turn, points } = k.lesson, ago = turnOf(house) - turn, date = { turn, short: house.short };
  const when = !ago ? 'this week' : ago === 1 ? 'last week' : `S${seasonAt(date)} W${weekAt(date)}`;
  return [el('small', { class: 'kn-label kh-lesson' }, statIcon(stat), el('span', { text: `${STAT_NAMES[stat]} +${points} ${when}` }))];
}
