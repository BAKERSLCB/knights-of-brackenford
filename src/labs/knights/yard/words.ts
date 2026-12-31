import { HABITS } from '../../../knights/armoury/horseWords';
import { COAT_KIND } from '../../../knights/armoury/tuning';
import type { Animal, Habit, Species } from './types';

export const HABIT: Record<Habit, string> = {
  ...HABITS, ducks: 'Terrified of ducks. Less help in the marsh.', boots: 'Buries boots. Sometimes in pairs.',
  bells: 'Hates bells. Less help near the wood chapel.', shiny: 'Pecks at the shiniest helmet.',
};
export const KIND = { heavy: 'Heavy', steady: 'Steady', fast: 'Fast' } as const;
export const kind = (a: Animal): string => a.species === 'horse' ? KIND[COAT_KIND[a.coat]] + ' horse' : a.species === 'hound' ? 'Hound' : 'Falcon';
export const FAMILY = {
  horse: {
    shelter: 'stalls', book: 'Stud book', baby: 'foal', names: ['Pickle', 'Bucket', 'Porridge', 'Socks', 'Dandelion'],
    skills: ['Pace', 'Balance'], lessons: ['Race along the hedge', 'Weave through poles'],
    buyer: 'Lady Strake', offer: '“There’s room on my wagon. Mind you, we ride against you in spring.”',
  },
  hound: {
    shelter: 'pens', book: 'Animal book', baby: 'pup', names: ['Muffin', 'Crumpet', 'Pancake', 'Tart'],
    skills: ['Scent', 'Patience'], lessons: ['Find hidden bait', 'Sit by a net'],
    buyer: 'Lord Grubb', offer: '“A fine nose. Mine can’t find their own tails.”',
  },
  falcon: {
    shelter: 'pens', book: 'Animal book', baby: 'chick', names: ['Swoop', 'Ruffle', 'Nettle', 'Button'],
    skills: ['Sight', 'Recall'], lessons: ['Spot bait on a perch', 'Return to the net'],
    buyer: 'Lady Blunt', offer: '“The mice have taken the keep. Send help.”',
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
