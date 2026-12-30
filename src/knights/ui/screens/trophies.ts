// src/knights/ui/screens/trophies.ts — all seven silly trophies: who has each, and how you have done over it.
import { el } from '../../../ui/dom';
import { houseOfTrophy, ownerOf, type Desk, type Game, type OpenScreen } from '../../game';
import { hasAll, TROPHIES, TROPHY_IDS, TROPHY_WORDS as SAY, trophyRecord, wearOf, type TrophyId } from '../../trophies';
import { dressed } from '../faces';
import { lordFace } from '../lordFaces';
import { screen } from '../parts';
import { trophyPicture, trophyPile } from '../trophies';

export function open(desk: Desk<Game>): OpenScreen {
  const game = desk.game(), { trophies } = game, all = hasAll(trophies);
  function card(id: TrophyId): HTMLElement {
    const { yours, won, lost, ...r } = trophyRecord(trophies, id), house = houseOfTrophy(game, id), { name, what } = TROPHIES[id];
    const node = el('li', { class: `kn-card kh-trophy-card kh-flag${yours ? ' is-yours' : ''}` }, trophyPicture(id, 2.5), ...(yours || !house ? [] : [lordFace(game, house, 32)!]),
      el('h2', { text: name }), el('b', { text: yours ? SAY.you : ownerOf(game, id) }), el('small', { text: won + lost ? SAY.record(won, lost, wearOf(r)) : what }));
    return yours ? dressed(node, game.house.colours) : house ? dressed(node, house) : node;
  }
  return { node: screen({ title: SAY.title, body: [el('ul', { class: `kh-trophies${all ? ' is-all' : ''}` },
    ...(all ? [el('li', { class: 'kn-card kn-paper kh-trophy-all' }, trophyPile(), el('p', { text: SAY.all }))] : []),
    ...TROPHY_IDS.map(card), ...(all ? [] : [el('li', { class: 'kh-trophy-how' }, el('p', { class: 'kn-soft', text: SAY.how }), ...(trophies.all === undefined ? [] : [el('p', { text: SAY.once })]))]))] }) };
}
