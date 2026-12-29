// src/art/knights/trouble — pictures of raids and uprisings. Start at scenes.ts.
import { livery } from '../palette';
import { filmOf, type Film } from '../quests';
import { gate, raid, type GateMood, type Loot, type RaidMood, type TroubleCast } from './scenes';

export { LOOP } from '../road';
export type { GateMood, RaidMood } from './scenes';
type Cast = Omit<TroubleCast, 'c'>;
export const raidFilm = (loot: Loot, mood: RaidMood, cast: Cast): Film => filmOf((s) => raid(s, { ...cast, c: livery(cast.house) }, loot, mood));
export const gateFilm = (mood: GateMood, cast: Cast): Film => filmOf((s) => gate(s, { ...cast, c: livery(cast.house) }, mood));
/** The pictures in words. */
export const RAID_ALT: Readonly<Record<RaidMood, string>> = {
  now: 'Night. Three men in hoods with torches, and your people with pitchforks facing them.', good: 'Three men in hoods running away. They are being chased by geese.',
  bad: 'Three men in hoods, looking pleased with themselves. Your side is sitting down.', hid: 'Three men in hoods in an empty yard, with a wheelbarrow and somebody\u2019s trousers. Sheep are peeping out of the chapel.',
};
export const GATE_ALT: Readonly<Record<GateMood, string>> = {
  now: 'A crowd with pitchforks at your gate, and a banner that says ENOUGH.', good: 'The gate is open, and everybody is singing.', bad: 'A cheerful crowd, walking away with your grain.', shut: 'A shut gate at dusk, a crowd in front of it, and a turnip being pushed underneath.',
};
