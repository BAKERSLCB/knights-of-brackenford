import { enter, type Entry } from './round';
import { trial as hunt } from './hunt';
import { trial as race } from './race';
import { trial as melee } from './melee';
import { trial as archery } from './archery';
import { trial as castle } from './castle';
import { trial as pig } from './pig';

export const trials: Entry[] = [
  enter('hunt', hunt), enter('melee', melee), enter('race', race),
  enter('archery', archery), enter('castle', castle), enter('pig', pig),
];
