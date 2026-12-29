// src/art/knights/road — pictures of everything that can be on the road to a stage. Start at scenes.ts.
import { livery } from '../palette';
import { filmOf, type Film } from '../quests';
import { ROAD_SCENES, type RoadCast, type RoadSceneId } from './scenes';

export { LOOP, type Mood, type RoadSceneId } from './scenes';
export const ROAD_SCENE_IDS = Object.keys(ROAD_SCENES) as readonly RoadSceneId[];
export const roadFilm = (scene: RoadSceneId, cast: Omit<RoadCast, 'c'>): Film => filmOf((s) => ROAD_SCENES[scene].paint(s, { ...cast, c: livery(cast.house) }));
/** The picture in words, before anything has been done about it. */
export const roadAlt = (scene: RoadSceneId, party: string): string => ROAD_SCENES[scene].says.split('{party}').join(party);
