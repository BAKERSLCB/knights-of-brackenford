// Practice only. The book keeps each animal under its first id, even after it has been sold.
import type { Coat } from '../../../art/knights/roster';
import type { HabitId } from '../../../knights/armoury/horseWords';

export type Species = 'horse' | 'hound' | 'falcon';
export type Habit = HabitId | 'ducks' | 'boots' | 'bells' | 'shiny';
export type Lesson = 0 | 1;
export type Rider = 'torra' | 'cael';
export type Gear = 'bait' | 'net';
export type Pair = readonly [string, string];
export interface Animal {
  id: string;
  name: string;
  species: Species;
  coat: Coat;
  habit: Habit;
  gifts: readonly [number, number];
  /** Learned skills belong to the animal, never passed to its young. */
  lesson?: Lesson;
  parents?: Pair;
  born: number;
  young?: true;
  restsUntil: number;
  borrowed?: true;
  worth: number;
  sale?: { buyer: string; week: number; crowns: number };
}
export interface Yard {
  seed: number;
  week: number;
  crowns: number;
  stalls: number;
  pens: number;
  trips: number;
  wellIn: Readonly<Record<Rider, number>>;
  provisions: Readonly<Record<Gear, number>>;
  /** Only until its keeper chooses a name or lets it go. */
  pending?: Animal;
  animals: readonly Animal[];
}
