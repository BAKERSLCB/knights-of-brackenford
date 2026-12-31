import { HABITS } from '../../../knights/armoury/horseWords';
import { COAT_KIND } from '../../../knights/armoury/tuning';
import type { Animal, Habit, Species } from './types';

export const HABIT: Record<Habit, string> = { ...HABITS };
export const KIND = { heavy: 'Heavy', steady: 'Steady', fast: 'Fast' } as const;
export const kind = (a: Animal): string => KIND[COAT_KIND[a.coat]] + ' horse';
export const FAMILY = {
  horse: {
    shelter: 'stalls', book: 'Stud book', baby: 'foal', names: ['Pickle', 'Bucket', 'Porridge', 'Socks', 'Dandelion'],
    skills: ['Pace', 'Balance'], lessons: ['Race along the hedge', 'Weave through poles'],
    buyer: 'Lady Strake', offer: '“There’s room on my wagon. Mind you, we ride against you in spring.”',
  },
} as const;
export const titleOf = (species: Species) => FAMILY[species].book;

export const WHY = {
  gone: 'Already sold', missing: 'Away from home', borrowed: 'On loan from the village',
  young: 'Needs a lesson first', resting: (until: number) => 'Resting until week ' + until,
  same: 'Already picked', kin: 'Too closely related', species: 'Choose the same kind',
  room: 'No room for a youngster', poor: 'Too few crowns', unnamed: 'Choose a name.',
  duplicate: 'That name is in the book already.', long: 'Choose a shorter name.',
} as const;
