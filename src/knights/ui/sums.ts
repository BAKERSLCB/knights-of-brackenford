// src/knights/ui/sums.ts — the title sums on the stage page: one line from the steward about what your house needs.
import { el } from '../../ui/dom';
import { titleSums, type Game, type TitleSums } from '../game';
import { SUMS_WORDS as SAY, type Aim } from '../stages';
import { cap } from '../stages/sumsWords';
import { isKnockout, type Offer } from '../tourney';
import { houseNamed } from './houseNames';
import { list } from './words';

/** Whether the host has said what this one is. */
const isSecret = ({ stages: { trip } }: Pick<Game, 'stages'>, { stage }: Offer): boolean => !!stage?.secret && (trip?.stage !== stage.id || trip.how === 'home');

function aimsText(aims: readonly Aim[], named: (id: string) => string, knockout: (id: string) => boolean): string[] {
  const wins = aims.filter((a) => a.place === 1), rest = aims.filter((a) => a.place > 1);
  return [...(wins.length > 2 ? [SAY.winAll] : wins.length ? [SAY.win(list(wins.map((a) => named(a.id))))] : []), ...rest.map((a) => (knockout(a.id) ? (a.place === 2 ? SAY.final : SAY.semi) : a.place === 2 ? SAY.second : SAY.third)(named(a.id)))];
}
/** "Win the castle and you go top." With more than one thing to do, there is a comma before the last of it. */
const sentence = (does: readonly string[], then: string): string => cap(does.length < 2 ? `${does.join('')}${does.length ? ' and ' : ''}${then}.` : `${does.join(', ')}, and ${then}.`);

/** The sums in one line. */
export function sumsText(game: Game, { need, events, cheer, champion, instead }: TitleSums): string {
  const at = (id: string): Offer => events.find((o) => o.id === id)!, named = (id: string): string => (isSecret(game, at(id)) ? SAY.secret : SAY.the(at(id).competition)), knockout = (id: string): boolean => isKnockout(at(id));
  const goal = 'season' in need && need.season ? SAY.season : 'stay' in need && need.stay ? SAY.stay : SAY.top, last = events.length === 1 ? SAY.draws : SAY.odder, aims = 'aims' in need ? aimsText(need.aims, named, knockout) : [];
  switch (need.what) {
    case 'safe': return need.season ? SAY.safe.season : SAY.safe.top;
    case 'do': return sentence(aims, goal);
    case 'ahead': return [sentence([SAY.ahead(houseNamed(need.of), named(need.id), knockout(need.id))], goal), ...(events.length === 1 ? [SAY.draws] : [])].join(' ');
    case 'hold': { const them = houseNamed(need.of), { final, semi, points } = SAY.keep, only = knockout(events[0]!.id); return `${sentence([...aims, only && need.place === 3 ? final(them) : only && need.place === 5 ? semi(them) : points(them, need.most)], goal)} ${last}`; }
    case 'hope': return `${cap([...aims, SAY.hope(need.others.length > 2 ? SAY.others(need.others.length) : list(need.others.map(houseNamed)))].join(' and '))}. ${last}`;
    case 'later': return SAY.later(need.behind, need.left);
    case 'out': return [cheer ? SAY.out.cheer(houseNamed(cheer)) : champion ? SAY.out.champion(houseNamed(champion)) : SAY.out.plain, insteadText(instead!)].join(' ');
  }
}
function insteadText(i: NonNullable<TitleSums['instead']>): string {
  switch (i.what) {
    case 'place': return i.sure ? SAY.place.yours(i.place, i.crowns) : i.holds ? SAY.place.take(i.place, i.crowns, houseNamed(i.holds)) : SAY.place.hold(i.place, i.crowns);
    case 'plume': return SAY.plume(i.name);
    case 'pass': return SAY.pass(houseNamed(i.house));
    case 'stay': return SAY.stay_(houseNamed(i.house));
    case 'lunch': return SAY.lunch;
  }
}
/** The line itself, or nothing until the season is nearly over. */
export const sumsLine = (game: Game): HTMLElement[] => { const sums = titleSums(game); return sums ? [el('p', { class: 'kh-sums', text: sumsText(game, sums) })] : []; };
