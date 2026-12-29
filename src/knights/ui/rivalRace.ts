// src/knights/ui/rivalRace.ts — the race to the Grand Tourney, as a page beside the houses: who would ride if the season ended now.
import { HOUSES } from '../../art/knights';
import { el } from '../../ui/dom';
import { ordinal } from '../../utils/ordinal';
import { bestJousters, hasPlume, onTour, raceIn, type Game, type RaceRow } from '../game';
import { weeksIn } from '../house';
import { pointsShort, TOURNEY_TUNING } from '../tourney';
import { STAGE_WORDS } from '../stages';
import { dressed } from './faces';
import { toned } from './parts';
import type { RivalPart } from './rivalParts';
import { plural } from './words';

const { places } = TOURNEY_TUNING.circuit;

/** Everyone with a point, and all of yours, split at the line. */
export function raceRows(game: Game): { through: RaceRow[]; rest: RaceRow[] } {
  const seen = raceIn(game).filter((r) => r.yours || r.points > 0);
  return { through: seen.filter((r) => r.through), rest: seen.filter((r) => !r.through) };
}
/** What the line across the table says. */
export function lineText(through: number): string {
  const hero = 'One more place is kept for a local hero.';
  return through < places ? `${plural(places - through, 'place')} still empty. ${hero}` : `Only the first ${places} ride. ${hero}`;
}

function row(game: Game, r: RaceRow): HTMLElement {
  const short = r.yours ? pointsShort(raceIn(game), r.id) : 0;
  return dressed(el('li', { class: `kh-flag${r.yours ? ' is-mine' : ''}` }, el('span', { text: r.points ? ordinal(r.place) : '–' }),
    el('div', {}, el('strong', { text: r.name }), ' ', el('small', { text: r.yours ? (short ? `Yours, ${plural(short, 'point')} short of a place` : 'Yours, and in') : HOUSES[r.house].name })),
    el('span', { text: plural(r.points, 'point') })), r.house);
}

/** How they are doing: among the season's jousters on the tour, and in the race before there was one. */
function standing(game: Game, id: string): string | null {
  if (onTour(game)) { const j = bestJousters(game).find((o) => o.id === id); return j ? STAGE_WORDS.plume.rates(ordinal(j.place), plural(j.points, 'point')) : null; }
  const r = raceIn(game).find((o) => o.id === id);
  return r?.points ? `${ordinal(r.place)} in the race, with ${plural(r.points, 'point')}.` : null;
}

export const race: RivalPart = {
  rider: (game, { id }) => {
    const now = standing(game, id), plume = hasPlume(game, id);
    return now || plume ? el('div', {}, ...(plume ? [el('p', {}, toned('good', STAGE_WORDS.plume.wears))] : []), ...(now ? [el('p', { class: 'kn-soft', text: now })] : [])) : null;
  },
  // Only a season from before the tour has a race. The tour's own tables are on the stage page and the calendar (tourTable.ts).
  page: { id: 'race', label: 'The race', when: (game) => !onTour(game), draw: (desk) => {
    const game = desk.game(), { through, rest } = raceRows(game), rows = (list: RaceRow[]): HTMLElement[] => list.map((r) => row(game, r));
    return [
      el('p', { text: `The Grand Tourney is in week ${weeksIn(game.house)}. Every competition gives its riders points, and the table is added up as each week ends.` }),
      el('ol', { class: 'kh-race' }, ...rows(through), el('li', { class: 'kh-line', text: lineText(through.length) }), ...rows(rest)),
    ];
  } },
};
