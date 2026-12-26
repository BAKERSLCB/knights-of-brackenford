// Forecast and birth use the same cross. Nothing, including a horse's name or school marks, can re-roll a booking.
import { HORSES } from '../people/names';
import { branch } from '../people/roll';
import { STUD as T } from './tuning';
import { TRACKS, type Page } from './types';

/** The foal keeps one parent's gift and the other's habit. The build always follows its visible coat. */
export function cross(seed: number, due: number, dam: Page, sire: Page, taken: readonly string[]): Page {
  const rng = branch(seed, ['foal', due, dam.id, sire.id].join('/'));
  const [talent, manners] = rng.next() < 0.5 ? [dam, sire] : [sire, dam];
  const sex = rng.pick(['mare','stallion'] as const), coat = rng.pick([dam.coat, sire.coat]);
  const ability = { ...dam.ability };
  for (const k of TRACKS) {
    // Round an odd midpoint toward one parent. One aptitude can be passed on whole.
    ability[k] = Math.floor((dam.ability[k] + sire.ability[k] + rng.int(0, 1)) / 2);
  }
  ability[talent.gift] = talent.ability[talent.gift];
  const total = () => TRACKS.reduce((n, k) => n + ability[k], 0);
  const others = rng.shuffle(TRACKS.filter(k => k !== talent.gift));
  while (total() > T.total) {
    const strongest = ability[others[0]!] >= ability[others[1]!] ? others[0]! : others[1]!;
    ability[strongest]--;
  }
  const pool = HORSES.filter(n => !taken.includes(n) && n !== dam.name && n !== sire.name);
  const name = pool.length ? rng.pick(pool) : 'Little ' + due;
  return { id: 'foal-' + due, name, coat, sex, habit: manners.habit, gift: talent.gift, giftFrom: talent.id, ability, parents: [dam.id, sire.id], born: due, lessons: [], starts: 0, cups: 0 };
}
