// Quest scenes travel with the quest board. Keep their paintings out of the first joust and its postcards.
import { postcardAlt, postcardArt, sceneFor } from '../../art/knights/quests';
import type { Game, Homecoming } from '../game';
import { nameList, questDef } from '../quests';
import { momentButton } from './index';
import { questFigures, writtenUp, type Moment } from './moments';

/** Somebody home from a quest, however it went. A disaster is the better card. */
export function questMoment(game: Game, news: Homecoming): Moment {
  const { questId, success, party } = news, { title, kind } = questDef(questId), ending = success ? 'won' : 'lost' as const, scene = sceneFor({ id: questId, kind });
  // They came home as last week ended, so that is the week it belongs to.
  const { season, week } = game.house.lastWeek ?? game.house;
  const story = writtenUp(game, week, season, { quests: [news] });
  const who = questFigures(game, party, ending), house = game.house.colours;
  return { headline: story.headline, under: story.under, art: { kind: 'quest', paint: () => postcardArt({ scene, ending, house, who }) }, alt: postcardAlt(scene, ending, nameList(party.map((k) => k.name))), occasion: title, season, week, about: story.knightId };
}

export const questPostcard = (game: Game, news: Homecoming): HTMLElement => momentButton(game, questMoment(game, news));
