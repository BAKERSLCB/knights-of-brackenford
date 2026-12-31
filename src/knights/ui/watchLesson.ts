// The village notice can give up its spot to one rider. Its clock, the work and who earns
// what are still the village's own. In particular a paused village stays paused.
import { building, STAT_NAMES } from '../../art/knights';
import type { VillageStage } from '../../labs/knights/villageStage';
import { el } from '../../ui/dom';
import { asSeen, type Game } from '../game';
import { knightIn, turnOf, villageOf, weekPart } from '../house';
import { nameOf, YARD_FOR } from '../village';
import { face, statIcon } from './faces';
import { iconButton, toned } from './parts';

export function watchLesson(game: Game, id: string, stage: VillageStage, stop: () => void) {
  const pupil = knightIn(game.house, id);
  if (!pupil?.priority) return null;
  const stat = pupil.priority, yard = YARD_FOR[stat], name = nameOf(yard).toLowerCase();
  stage.selected = { kind: 'knight', id, name: pupil.name };
  const from = villageOf(game).residents.find((o) => o.id === id);
  if (from) stage.reveal(from.x + 0.5, from.y + 0.5, true);
  const status = el('div', { class: 'kh-notice', attrs: { role: 'status' } });
  const head = el('div', { class: 'kh-who' }, face(asSeen(game, pupil), game.house.colours, 44),
    el('div', { class: 'kh-training-who' }, el('h2', { text: pupil.name }), el('small', { text: nameOf(yard) })), iconButton('✕', 'Stop watching', stop));
  let last = '', seen = -1;
  return { node: el('div', { class: 'kh-notice kh-watching' }, head, status), update(g: Game, paused: boolean): void {
    const r = g.village.residents.find((o) => o.id === id), d = r?.doing;
    const at = d?.kind === 'walk' ? d.to : d?.kind === 'use' ? d.at : null, place = g.village.buildings.find((p) => p.uid === at);
    // Once as they set off, then leave the camera alone so the player can still look around.
    if (place?.id === yard && seen !== place.uid) {
      const { w, h } = building(yard);
      stage.reveal(place.gx + w / 2, place.gy + h / 2, true); seen = place.uid;
    }
    const k = knightIn(g.house, id);
    if (!k) return;
    const took = k.lesson, points = took?.stat === stat && took.turn === turnOf(g.house) ? took.points : 0;
    const line = weekPart(g) >= 1 ? 'Done for the week.' : place?.id === yard && d?.kind === 'use' ? `At the ${name}`
      : paused ? 'Paused. Tap 1× or 3×.' : place ? `${d?.kind === 'walk' ? 'Off to' : 'At'} the ${nameOf(place.id).toLowerCase()}` : 'Between jobs';
    const resume = paused && !points && d?.kind === 'use' && place?.id === yard;
    const score = `${STAT_NAMES[stat]} ${k.stats[stat]}`, now = line + score + points + resume;
    if (now === last) return;
    last = now;
    status.replaceChildren(el('p', { text: line }), el('b', { class: 'kn-label' }, statIcon(stat), score),
      ...(points ? [toned('good', `+${points} at the ${name}`)] : []),
      ...(resume ? [el('small', { text: 'Paused. Tap 1× or 3×.' })] : []));
  } };
}
