import { enter, type Entry } from './round';
import { trial as hunt } from './hunt';
import { trial as race } from './race';
import { trial as melee } from './melee';

export const trials: Entry[] = [enter('hunt', hunt), enter('melee', melee), enter('race', race)];
